-- My person: a duo group, joined by a single-use link (docs/decisions/009-my-person.md).

-- One open duo membership per user, checked by the database so no code path can skip it. The user
-- row is locked first, so two writers for the same user take turns. A pending duo (the link was
-- made, nobody joined yet) is an open membership too.
CREATE FUNCTION app_guard_one_duo() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp
AS $$
BEGIN
	IF NEW.left_at IS NOT NULL THEN
		RETURN NEW;
	END IF;
	IF NOT EXISTS (SELECT 1 FROM groups g WHERE g.id = NEW.group_id AND g.kind = 'duo') THEN
		RETURN NEW;
	END IF;
	PERFORM 1 FROM users u WHERE u.id = NEW.user_id FOR UPDATE;
	IF EXISTS (
		SELECT 1 FROM group_members m JOIN groups g ON g.id = m.group_id
		WHERE m.user_id = NEW.user_id AND m.left_at IS NULL AND g.kind = 'duo'
			AND m.group_id <> NEW.group_id
	) THEN
		RAISE EXCEPTION 'only one person at a time' USING ERRCODE = 'unique_violation';
	END IF;
	RETURN NEW;
END
$$;--> statement-breakpoint
CREATE TRIGGER group_members_one_duo BEFORE INSERT OR UPDATE OF left_at ON group_members
	FOR EACH ROW EXECUTE FUNCTION app_guard_one_duo();--> statement-breakpoint

-- The preview also says what kind of group the link is for, so the page can word it.
DROP FUNCTION app_invite_preview(text, timestamptz);--> statement-breakpoint
CREATE FUNCTION app_invite_preview(p_token_hash text, p_now timestamptz)
RETURNS TABLE (
	group_name text, inviter_nickname text, member_count integer, member_group_id uuid, kind text
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp
AS $$
	SELECT g.name, u.nickname,
		(SELECT count(*)::integer FROM group_members m WHERE m.group_id = g.id AND m.left_at IS NULL),
		CASE WHEN app_is_member(g.id) THEN g.id END,
		g.kind::text
	FROM group_invites i
	JOIN groups g ON g.id = i.group_id
	JOIN users u ON u.id = i.created_by
	WHERE i.token_hash = p_token_hash
		AND i.revoked_at IS NULL
		AND (i.expires_at IS NULL OR i.expires_at > p_now)
		AND (i.max_uses IS NULL OR i.used_count < i.max_uses)
		AND g.status = 'active'
$$;--> statement-breakpoint

-- Active groups that count toward the per-user limit. A duo whose link nobody has used yet is
-- hidden from every list, so it must not count: the user could not remove it to make room.
CREATE FUNCTION app_active_group_count(p_user uuid, p_except uuid) RETURNS integer
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp
AS $$
	SELECT count(*)::integer FROM group_members m JOIN groups g ON g.id = m.group_id
	WHERE m.user_id = p_user AND m.left_at IS NULL AND g.status = 'active'
		AND g.id IS DISTINCT FROM p_except
		AND (g.kind <> 'duo' OR (SELECT count(*) FROM group_members x
			WHERE x.group_id = g.id AND x.left_at IS NULL) >= 2)
$$;--> statement-breakpoint

-- Accepting a duo link. Locks: the user, then the link's group and the user's own pending duo (if
-- any), in id order. Two people accepting each other's links therefore take turns instead of
-- deadlocking, and the second one finds the first already paired. Outcomes add own_link and
-- has_person to the ones of app_join_invite.
CREATE FUNCTION app_join_duo(p_invite_id uuid, p_now timestamptz, p_max_groups integer)
RETURNS TABLE (outcome text, group_id uuid)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp
AS $$
DECLARE
	v_user uuid := app_current_user_id();
	v_invite group_invites%ROWTYPE;
	v_mine uuid;
	v_inviter uuid;
	v_restore uuid;
BEGIN
	PERFORM 1 FROM users u WHERE u.id = v_user FOR UPDATE;
	SELECT * INTO v_invite FROM group_invites i WHERE i.id = p_invite_id;
	SELECT m.group_id INTO v_mine
	FROM group_members m JOIN groups g ON g.id = m.group_id
	WHERE m.user_id = v_user AND m.left_at IS NULL AND g.kind = 'duo';

	PERFORM 1 FROM groups g WHERE g.id IN (v_invite.group_id, v_mine) ORDER BY g.id FOR UPDATE;
	-- Read again under the lock: the link may just have been revoked, used or deleted.
	SELECT * INTO v_invite FROM group_invites i WHERE i.id = p_invite_id FOR UPDATE;
	IF NOT FOUND THEN
		RETURN QUERY SELECT 'unavailable'::text, NULL::uuid;
		RETURN;
	END IF;

	IF v_invite.group_id = v_mine THEN
		IF (SELECT count(*) FROM group_members m
			WHERE m.group_id = v_mine AND m.left_at IS NULL) >= 2 THEN
			RETURN QUERY SELECT 'already_member'::text, v_mine;
		ELSE
			RETURN QUERY SELECT 'own_link'::text, NULL::uuid;
		END IF;
		RETURN;
	END IF;

	SELECT m.user_id INTO v_inviter
	FROM group_members m JOIN groups g ON g.id = m.group_id
	WHERE m.group_id = v_invite.group_id AND m.left_at IS NULL AND g.status = 'active'
		AND g.kind = 'duo';
	IF v_inviter IS NULL
		OR v_invite.revoked_at IS NOT NULL
		OR (v_invite.expires_at IS NOT NULL AND v_invite.expires_at <= p_now)
		OR (v_invite.max_uses IS NOT NULL AND v_invite.used_count >= v_invite.max_uses)
		OR (SELECT count(*) FROM group_members m
			WHERE m.group_id = v_invite.group_id AND m.left_at IS NULL) <> 1 THEN
		RETURN QUERY SELECT 'unavailable'::text, NULL::uuid;
		RETURN;
	END IF;

	IF v_mine IS NOT NULL AND (SELECT count(*) FROM group_members m
		WHERE m.group_id = v_mine AND m.left_at IS NULL) >= 2 THEN
		RETURN QUERY SELECT 'has_person'::text, NULL::uuid;
		RETURN;
	END IF;

	-- Joining replaces the user's own pending duo, so that one does not count.
	IF app_active_group_count(v_user, v_mine) >= p_max_groups THEN
		RETURN QUERY SELECT 'group_limit'::text, NULL::uuid;
		RETURN;
	END IF;

	-- The inviter gets this duo too (new or restored), so their limit holds as well. The link
	-- simply stops working: the accepter did nothing wrong, and the answer does not reveal how
	-- many groups the inviter has.
	IF app_active_group_count(v_inviter, v_invite.group_id) >= p_max_groups THEN
		RETURN QUERY SELECT 'unavailable'::text, NULL::uuid;
		RETURN;
	END IF;

	-- A pending duo never held any data, so it is deleted (its link goes with it).
	IF v_mine IS NOT NULL THEN
		DELETE FROM groups g WHERE g.id = v_mine;
	END IF;

	-- The same two people again, still inside the keep period: bring the old group back.
	SELECT g.id INTO v_restore FROM groups g
	WHERE g.kind = 'duo' AND g.status = 'archived' AND g.purge_after > p_now
		AND EXISTS (SELECT 1 FROM group_members m WHERE m.group_id = g.id AND m.user_id = v_user)
		AND EXISTS (SELECT 1 FROM group_members m WHERE m.group_id = g.id AND m.user_id = v_inviter)
	ORDER BY g.archived_at DESC LIMIT 1;
	IF v_restore IS NOT NULL THEN
		PERFORM 1 FROM groups g WHERE g.id = v_restore FOR UPDATE;
		-- The new group is not needed; the inviter's open membership has to go before the old one opens.
		DELETE FROM groups g WHERE g.id = v_invite.group_id;
		-- Only the rows that the unpair closed come back; they share the archive time.
		UPDATE group_members m SET left_at = NULL
		WHERE m.group_id = v_restore
			AND m.left_at = (SELECT g.archived_at FROM groups g WHERE g.id = v_restore);
		UPDATE groups g
		SET status = 'active', archived_at = NULL, purge_after = NULL, updated_at = p_now
		WHERE g.id = v_restore;
		RETURN QUERY SELECT 'joined'::text, v_restore;
		RETURN;
	END IF;

	INSERT INTO group_members (group_id, user_id, role, joined_at)
	VALUES (v_invite.group_id, v_user, 'member', p_now);
	UPDATE group_invites i SET used_count = i.used_count + 1 WHERE i.id = v_invite.id;
	RETURN QUERY SELECT 'joined'::text, v_invite.group_id;
END
$$;--> statement-breakpoint

-- app_join_invite sends duo links to app_join_duo before it locks anything itself.
CREATE OR REPLACE FUNCTION app_join_invite(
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

	IF EXISTS (SELECT 1 FROM groups g WHERE g.id = v_invite.group_id AND g.kind = 'duo') THEN
		RETURN QUERY SELECT * FROM app_join_duo(v_invite.id, p_now, p_max_groups);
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

	IF app_active_group_count(v_user, NULL) >= p_max_groups THEN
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
$$;--> statement-breakpoint

-- Removing my person: the duo is archived and both people leave it. The archive columns are not
-- writable by the app role (migration 0003), so this is the only way to do it. Pass the purge date
-- in, so the number of days stays in config.ts.
CREATE FUNCTION app_unpair_duo(p_group_id uuid, p_now timestamptz, p_purge_after timestamptz)
RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp
AS $$
DECLARE
	v_user uuid := app_current_user_id();
BEGIN
	IF v_user IS NULL THEN
		RAISE EXCEPTION 'no user' USING ERRCODE = 'insufficient_privilege';
	END IF;
	PERFORM 1 FROM users u WHERE u.id = v_user FOR UPDATE;
	PERFORM 1 FROM groups g
	WHERE g.id = p_group_id AND g.kind = 'duo' AND g.status = 'active' FOR UPDATE;
	IF NOT FOUND OR NOT app_is_member(p_group_id) THEN
		RETURN false;
	END IF;
	-- A duo that nobody joined yet is cancelled by revoking its link, not removed.
	IF (SELECT count(*) FROM group_members m
		WHERE m.group_id = p_group_id AND m.left_at IS NULL) <> 2 THEN
		RETURN false;
	END IF;
	UPDATE groups g
	SET status = 'archived', archived_at = p_now, purge_after = p_purge_after, updated_at = p_now
	WHERE g.id = p_group_id;
	UPDATE group_members m SET left_at = p_now WHERE m.group_id = p_group_id AND m.left_at IS NULL;
	RETURN true;
END
$$;
