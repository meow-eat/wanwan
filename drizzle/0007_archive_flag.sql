ALTER TABLE "group_members" ADD COLUMN "left_with_group" boolean DEFAULT false NOT NULL;--> statement-breakpoint

-- Who was in a group when it was deleted is now a flag, not "left_at = archived_at": a member who
-- left in the same instant the last one archived the group would have looked like they were there.
-- Deleting a group also revokes its invite links. (docs/decisions/008-leave-delete-restore.md)
UPDATE group_members m SET left_with_group = true
FROM groups g
WHERE g.id = m.group_id AND g.status = 'archived' AND m.left_at = g.archived_at;--> statement-breakpoint

CREATE OR REPLACE FUNCTION app_can_read_archive(p_group_id uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp
AS $$
	SELECT EXISTS (
		SELECT 1 FROM group_members m
		JOIN groups g ON g.id = m.group_id
		WHERE m.group_id = p_group_id AND m.user_id = app_current_user_id()
			AND g.status = 'archived' AND m.left_with_group
	)
$$;--> statement-breakpoint

CREATE OR REPLACE FUNCTION app_leave_group(p_group_id uuid, p_now timestamptz, p_purge_after timestamptz)
RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp
AS $$
DECLARE
	v_user uuid := app_current_user_id();
	v_owner uuid;
	v_next uuid;
BEGIN
	SELECT owner_id INTO v_owner FROM groups
		WHERE id = p_group_id AND status = 'active' AND kind = 'friends' FOR UPDATE;
	IF v_user IS NULL OR NOT FOUND THEN
		RETURN NULL;
	END IF;
	PERFORM 1 FROM group_members
		WHERE group_id = p_group_id AND user_id = v_user AND left_at IS NULL FOR UPDATE;
	IF NOT FOUND THEN
		RETURN NULL;
	END IF;
	IF v_owner <> v_user THEN
		UPDATE group_members SET left_at = p_now WHERE group_id = p_group_id AND user_id = v_user;
		RETURN 'left';
	END IF;

	SELECT user_id INTO v_next FROM group_members
		WHERE group_id = p_group_id AND left_at IS NULL AND user_id <> v_user
		ORDER BY joined_at, user_id LIMIT 1;
	IF v_next IS NULL THEN
		-- The last member keeps the owner role, so they can restore the group.
		UPDATE group_members SET left_at = p_now, left_with_group = true
			WHERE group_id = p_group_id AND user_id = v_user;
		UPDATE groups SET status = 'archived', archived_at = p_now, purge_after = p_purge_after,
			updated_at = p_now WHERE id = p_group_id;
		UPDATE group_invites SET revoked_at = p_now
			WHERE group_id = p_group_id AND revoked_at IS NULL;
		RETURN 'archived';
	END IF;

	-- The old owner goes first: group_members_one_owner allows one current owner.
	UPDATE group_members SET left_at = p_now, role = 'member'
		WHERE group_id = p_group_id AND user_id = v_user;
	UPDATE group_members SET role = 'owner' WHERE group_id = p_group_id AND user_id = v_next;
	UPDATE groups SET owner_id = v_next, updated_at = p_now WHERE id = p_group_id;
	RETURN 'left';
END
$$;--> statement-breakpoint

CREATE OR REPLACE FUNCTION app_delete_group(p_group_id uuid, p_now timestamptz, p_purge_after timestamptz)
RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp
AS $$
DECLARE
	v_user uuid := app_current_user_id();
BEGIN
	PERFORM 1 FROM groups
		WHERE id = p_group_id AND status = 'active' AND kind = 'friends' AND owner_id = v_user
		FOR UPDATE;
	IF v_user IS NULL OR NOT FOUND OR NOT app_is_member(p_group_id) THEN
		RETURN false;
	END IF;
	-- left_with_group is how restore knows who was in the group.
	UPDATE group_members SET left_at = p_now, left_with_group = true
		WHERE group_id = p_group_id AND left_at IS NULL;
	UPDATE groups SET status = 'archived', archived_at = p_now, purge_after = p_purge_after,
		updated_at = p_now WHERE id = p_group_id;
	UPDATE group_invites SET revoked_at = p_now WHERE group_id = p_group_id AND revoked_at IS NULL;
	RETURN true;
END
$$;--> statement-breakpoint

-- Restoring clears the flag for everyone, also for members who stay out because they are at the
-- limit: otherwise the flag would still be set the next time the group is archived.
CREATE OR REPLACE FUNCTION app_restore_group(p_group_id uuid, p_now timestamptz, p_max_groups integer)
RETURNS TABLE (outcome text, skipped integer)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp
AS $$
DECLARE
	v_user uuid := app_current_user_id();
	v_candidates integer;
	v_restored integer;
BEGIN
	PERFORM 1 FROM groups
		WHERE id = p_group_id AND status = 'archived' AND kind = 'friends' AND owner_id = v_user
			AND purge_after > p_now
		FOR UPDATE;
	IF v_user IS NULL OR NOT FOUND THEN
		RETURN QUERY SELECT NULL::text, 0;
		RETURN;
	END IF;
	PERFORM 1 FROM group_members
		WHERE group_id = p_group_id AND user_id = v_user AND left_with_group;
	IF NOT FOUND THEN
		RETURN QUERY SELECT NULL::text, 0;
		RETURN;
	END IF;

	-- The same lock createGroup takes, in id order, so a count below cannot go stale.
	PERFORM 1 FROM users
		WHERE id IN (SELECT user_id FROM group_members
			WHERE group_id = p_group_id AND left_with_group)
		ORDER BY id FOR UPDATE;

	IF (SELECT count(*) FROM group_members m JOIN groups g ON g.id = m.group_id
		WHERE m.user_id = v_user AND m.left_at IS NULL AND g.status = 'active') >= p_max_groups THEN
		RETURN QUERY SELECT 'limit'::text, 0;
		RETURN;
	END IF;

	SELECT count(*) INTO v_candidates FROM group_members
		WHERE group_id = p_group_id AND left_with_group;
	UPDATE group_members r SET left_at = NULL
		WHERE r.group_id = p_group_id AND r.left_with_group
			AND (SELECT count(*) FROM group_members m JOIN groups g ON g.id = m.group_id
				WHERE m.user_id = r.user_id AND m.left_at IS NULL AND g.status = 'active')
				< p_max_groups;
	GET DIAGNOSTICS v_restored = ROW_COUNT;
	UPDATE group_members SET left_with_group = false
		WHERE group_id = p_group_id AND left_with_group;
	UPDATE groups SET status = 'active', archived_at = NULL, purge_after = NULL, updated_at = p_now
		WHERE id = p_group_id;
	RETURN QUERY SELECT 'restored'::text, v_candidates - v_restored;
END
$$;
