-- Accepting a duo link also locks the inviter's user row (migration 0009 did not). The inviter's
-- group limit is counted here, and creating a group counts it under that same lock, so without it
-- the two could both pass the limit. Both users are locked in id order, in one statement, so two
-- people accepting each other's links cannot deadlock. The lock order is users, then groups.

-- The one person in a duo that is waiting for its link to be used. NULL when the group is not an
-- active duo or does not have exactly one person, so a full duo never gives an arbitrary member.
CREATE FUNCTION app_duo_inviter(p_group_id uuid) RETURNS uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp
AS $$
	SELECT (array_agg(m.user_id))[1] FROM group_members m JOIN groups g ON g.id = m.group_id
	WHERE m.group_id = p_group_id AND m.left_at IS NULL AND g.status = 'active' AND g.kind = 'duo'
	HAVING count(*) = 1
$$;--> statement-breakpoint

CREATE OR REPLACE FUNCTION app_join_duo(p_invite_id uuid, p_now timestamptz, p_max_groups integer)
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
	SELECT * INTO v_invite FROM group_invites i WHERE i.id = p_invite_id;
	-- Who made the link is read before any lock, so both people can be locked together. It is read
	-- again under the lock below: a changed answer means the link no longer works.
	v_inviter := app_duo_inviter(v_invite.group_id);
	PERFORM 1 FROM users u WHERE u.id IN (v_user, v_inviter) ORDER BY u.id FOR UPDATE;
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

	-- The count below is still needed: a duo with two people is a pair, not a link to use.
	IF v_inviter IS DISTINCT FROM app_duo_inviter(v_invite.group_id)
		OR v_inviter IS NULL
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

	-- The inviter gets this duo too (new or restored), so their limit holds as well. The service
	-- answers like an unusable link, so the answer does not reveal how many groups the inviter has;
	-- it is a separate outcome only so that the accepter is not counted as guessing tokens.
	IF app_active_group_count(v_inviter, v_invite.group_id) >= p_max_groups THEN
		RETURN QUERY SELECT 'inviter_limit'::text, NULL::uuid;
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
		-- Taken after the other group locks, which is safe: restoring needs both people, and both
		-- are locked above, so no other restore or unpair of this pair can be holding it. A job that
		-- purges archived groups must lock the users first too (or delete without waiting).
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
$$;
