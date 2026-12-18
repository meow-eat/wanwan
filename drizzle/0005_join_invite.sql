-- Joining by invite link (docs/decisions/006-join-invite.md).

-- The preview also says which group the viewer is already in, so the join page can send a member
-- straight to it. app_is_member() reads the user set by scoped(); a visitor has none and gets NULL.
DROP FUNCTION app_invite_preview(text, timestamptz);--> statement-breakpoint
CREATE FUNCTION app_invite_preview(p_token_hash text, p_now timestamptz)
RETURNS TABLE (group_name text, inviter_nickname text, member_count integer, member_group_id uuid)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp
AS $$
	SELECT g.name, u.nickname,
		(SELECT count(*)::integer FROM group_members m WHERE m.group_id = g.id AND m.left_at IS NULL),
		CASE WHEN app_is_member(g.id) THEN g.id END
	FROM group_invites i
	JOIN groups g ON g.id = i.group_id
	JOIN users u ON u.id = i.created_by
	WHERE i.token_hash = p_token_hash
		AND i.revoked_at IS NULL
		AND (i.expires_at IS NULL OR i.expires_at > p_now)
		AND (i.max_uses IS NULL OR i.used_count < i.max_uses)
		AND g.status = 'active'
$$;--> statement-breakpoint

-- The only way to become a member without being the creator. One function, so the checks and the
-- insert share one transaction and one lock: the user row, then the group row, always in that
-- order. The group lock is what keeps two simultaneous joins from passing the member limit.
-- Outcomes: joined, already_member, full, group_limit, unavailable (unknown, expired, revoked,
-- used up and archived look the same).
CREATE FUNCTION app_join_invite(
	p_token_hash text, p_now timestamptz, p_max_members integer, p_max_groups integer
) RETURNS TABLE (outcome text, group_id uuid)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp
AS $$
DECLARE
	v_user uuid := app_current_user_id();
	v_invite group_invites%ROWTYPE;
	v_left timestamptz;
	v_is_row boolean;
BEGIN
	IF v_user IS NULL THEN
		RAISE EXCEPTION 'no user' USING ERRCODE = 'insufficient_privilege';
	END IF;

	SELECT * INTO v_invite FROM group_invites WHERE token_hash = p_token_hash;
	IF NOT FOUND THEN
		RETURN QUERY SELECT 'unavailable'::text, NULL::uuid;
		RETURN;
	END IF;

	PERFORM 1 FROM users WHERE id = v_user FOR UPDATE;
	PERFORM 1 FROM groups g WHERE g.id = v_invite.group_id AND g.status = 'active' FOR UPDATE;
	IF NOT FOUND THEN
		RETURN QUERY SELECT 'unavailable'::text, NULL::uuid;
		RETURN;
	END IF;
	-- Read again under the lock: a revoke or another join may have just changed it.
	SELECT * INTO v_invite FROM group_invites WHERE id = v_invite.id FOR UPDATE;

	SELECT m.left_at, true INTO v_left, v_is_row
	FROM group_members m WHERE m.group_id = v_invite.group_id AND m.user_id = v_user;
	IF v_is_row AND v_left IS NULL THEN
		RETURN QUERY SELECT 'already_member'::text, v_invite.group_id;
		RETURN;
	END IF;

	IF v_invite.revoked_at IS NOT NULL
		OR (v_invite.expires_at IS NOT NULL AND v_invite.expires_at <= p_now)
		OR (v_invite.max_uses IS NOT NULL AND v_invite.used_count >= v_invite.max_uses) THEN
		RETURN QUERY SELECT 'unavailable'::text, NULL::uuid;
		RETURN;
	END IF;

	IF (SELECT count(*) FROM group_members m
		WHERE m.group_id = v_invite.group_id AND m.left_at IS NULL) >= p_max_members THEN
		RETURN QUERY SELECT 'full'::text, NULL::uuid;
		RETURN;
	END IF;

	IF (SELECT count(*) FROM group_members m JOIN groups g ON g.id = m.group_id
		WHERE m.user_id = v_user AND m.left_at IS NULL AND g.status = 'active') >= p_max_groups THEN
		RETURN QUERY SELECT 'group_limit'::text, NULL::uuid;
		RETURN;
	END IF;

	-- A member who left keeps their row (it is the history), so joining again reactivates it.
	IF v_is_row THEN
		UPDATE group_members m SET left_at = NULL
		WHERE m.group_id = v_invite.group_id AND m.user_id = v_user;
	ELSE
		INSERT INTO group_members (group_id, user_id, role, joined_at)
		VALUES (v_invite.group_id, v_user, 'member', p_now);
	END IF;
	UPDATE group_invites SET used_count = used_count + 1 WHERE id = v_invite.id;
	RETURN QUERY SELECT 'joined'::text, v_invite.group_id;
END
$$;
