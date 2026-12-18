-- Review of PR #15 (docs/decisions/008-leave-delete-restore.md).

-- "Now" for the policies below. scoped() sets it from the injected clock, so a test can move time;
-- without it the real clock is used. It is set the same way as app.user_id.
CREATE FUNCTION app_current_now() RETURNS timestamptz
LANGUAGE sql STABLE
RETURN coalesce(nullif(current_setting('app.now', true), '')::timestamptz, now());--> statement-breakpoint

-- An archive is readable until purge_after, even before a purge job has removed it.
CREATE OR REPLACE FUNCTION app_can_read_archive(p_group_id uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp
AS $$
	SELECT EXISTS (
		SELECT 1 FROM group_members m
		JOIN groups g ON g.id = m.group_id
		WHERE m.group_id = p_group_id AND m.user_id = app_current_user_id()
			AND g.status = 'archived' AND m.left_with_group
			AND g.purge_after > app_current_now()
	)
$$;--> statement-breakpoint

-- Same as 0007 except the lock order. Every path that takes both locks takes the users first, then
-- the group (createGroup and app_join_invite do), otherwise a restore and a join to the same group
-- can wait for each other. The people to lock are read before the group is locked: nothing but a
-- restore changes who is flagged in an archive, and a second restore finds the group active.
CREATE OR REPLACE FUNCTION app_restore_group(p_group_id uuid, p_now timestamptz, p_max_groups integer)
RETURNS TABLE (outcome text, skipped integer)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp
AS $$
DECLARE
	v_user uuid := app_current_user_id();
	v_ids uuid[];
	v_candidates integer;
	v_restored integer;
BEGIN
	SELECT coalesce(array_agg(user_id ORDER BY user_id), '{}') INTO v_ids
		FROM group_members WHERE group_id = p_group_id AND left_with_group;
	PERFORM 1 FROM users WHERE id = ANY (v_ids) ORDER BY id FOR UPDATE;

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
