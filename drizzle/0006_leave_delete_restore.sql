-- Leaving, deleting and restoring a group (docs/decisions/008-leave-delete-restore.md).
-- The app role cannot write owner_id, role or the archive columns, so these changes go through
-- SECURITY DEFINER functions. Each one checks who is asking and takes the group lock first, so
-- two requests for the same group take turns.

-- A former member may read the archive of a group that was archived while they were in it.
-- left_at = archived_at is what tells "was in it at deletion" from "left earlier".
CREATE FUNCTION app_can_read_archive(p_group_id uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp
AS $$
	SELECT EXISTS (
		SELECT 1 FROM group_members m
		JOIN groups g ON g.id = m.group_id
		WHERE m.group_id = p_group_id AND m.user_id = app_current_user_id()
			AND g.status = 'archived' AND m.left_at = g.archived_at
	)
$$;--> statement-breakpoint

ALTER POLICY groups_select ON groups USING (
	app_is_member(id)
	OR app_can_read_archive(id)
	OR (owner_id = app_current_user_id() AND NOT app_group_has_members(id))
);--> statement-breakpoint
ALTER POLICY group_members_select ON group_members
	USING (app_is_member(group_id) OR app_can_read_archive(group_id));--> statement-breakpoint

-- NULL when the caller is not a current member of an active friends group. 'left' or 'archived'
-- otherwise. A leaving owner hands the group to the member who has been in it longest; the last
-- member to leave archives it.
CREATE FUNCTION app_leave_group(p_group_id uuid, p_now timestamptz, p_purge_after timestamptz)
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
		UPDATE group_members SET left_at = p_now WHERE group_id = p_group_id AND user_id = v_user;
		UPDATE groups SET status = 'archived', archived_at = p_now, purge_after = p_purge_after,
			updated_at = p_now WHERE id = p_group_id;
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

-- False unless the caller owns an active friends group they are still in.
CREATE FUNCTION app_delete_group(p_group_id uuid, p_now timestamptz, p_purge_after timestamptz)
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
	-- Everyone gets the same left_at: it is how restore knows who was in the group.
	UPDATE group_members SET left_at = p_now WHERE group_id = p_group_id AND left_at IS NULL;
	UPDATE groups SET status = 'archived', archived_at = p_now, purge_after = p_purge_after,
		updated_at = p_now WHERE id = p_group_id;
	RETURN true;
END
$$;--> statement-breakpoint

-- outcome is NULL when the caller may not restore it (not the owner, not archived, or past
-- purge_after), 'limit' when the owner is already in p_max_groups groups, else 'restored'.
-- Members who are at the limit now stay out; `skipped` counts them.
CREATE FUNCTION app_restore_group(p_group_id uuid, p_now timestamptz, p_max_groups integer)
RETURNS TABLE (outcome text, skipped integer)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp
AS $$
DECLARE
	v_user uuid := app_current_user_id();
	v_archived_at timestamptz;
	v_candidates integer;
	v_restored integer;
BEGIN
	SELECT archived_at INTO v_archived_at FROM groups
		WHERE id = p_group_id AND status = 'archived' AND kind = 'friends' AND owner_id = v_user
			AND purge_after > p_now
		FOR UPDATE;
	IF v_user IS NULL OR NOT FOUND THEN
		RETURN QUERY SELECT NULL::text, 0;
		RETURN;
	END IF;
	PERFORM 1 FROM group_members
		WHERE group_id = p_group_id AND user_id = v_user AND left_at = v_archived_at;
	IF NOT FOUND THEN
		RETURN QUERY SELECT NULL::text, 0;
		RETURN;
	END IF;

	-- The same lock createGroup takes, in id order, so a count below cannot go stale.
	PERFORM 1 FROM users
		WHERE id IN (SELECT user_id FROM group_members
			WHERE group_id = p_group_id AND left_at = v_archived_at)
		ORDER BY id FOR UPDATE;

	IF (SELECT count(*) FROM group_members m JOIN groups g ON g.id = m.group_id
		WHERE m.user_id = v_user AND m.left_at IS NULL AND g.status = 'active') >= p_max_groups THEN
		RETURN QUERY SELECT 'limit'::text, 0;
		RETURN;
	END IF;

	SELECT count(*) INTO v_candidates FROM group_members
		WHERE group_id = p_group_id AND left_at = v_archived_at;
	UPDATE group_members r SET left_at = NULL
		WHERE r.group_id = p_group_id AND r.left_at = v_archived_at
			AND (SELECT count(*) FROM group_members m JOIN groups g ON g.id = m.group_id
				WHERE m.user_id = r.user_id AND m.left_at IS NULL AND g.status = 'active')
				< p_max_groups;
	GET DIAGNOSTICS v_restored = ROW_COUNT;
	UPDATE groups SET status = 'active', archived_at = NULL, purge_after = NULL, updated_at = p_now
		WHERE id = p_group_id;
	RETURN QUERY SELECT 'restored'::text, v_candidates - v_restored;
END
$$;
