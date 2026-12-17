-- Row level security for shared data (docs/decisions/005-row-level-security.md).

-- The role the app connects as. It gets LOGIN and a password from scripts/migrate.ts, because a
-- password does not belong in a migration. Roles are shared by the whole cluster, hence the check.
DO $$
BEGIN
	IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'wanwan_app') THEN
		CREATE ROLE wanwan_app NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;
	END IF;
END
$$;--> statement-breakpoint
GRANT USAGE ON SCHEMA public TO wanwan_app;--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO wanwan_app;--> statement-breakpoint
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO wanwan_app;--> statement-breakpoint
-- Tables added by later migrations.
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO wanwan_app;--> statement-breakpoint
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT USAGE, SELECT ON SEQUENCES TO wanwan_app;--> statement-breakpoint

-- NULL when no user is set, so every comparison below is false.
CREATE FUNCTION app_current_user_id() RETURNS uuid
LANGUAGE sql STABLE
RETURN nullif(current_setting('app.user_id', true), '')::uuid;--> statement-breakpoint

-- SECURITY DEFINER: these read group_members without its own policy, which would otherwise recurse.
CREATE FUNCTION app_is_member(p_group_id uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp
AS $$
	SELECT EXISTS (
		SELECT 1 FROM group_members
		WHERE group_id = p_group_id AND user_id = app_current_user_id() AND left_at IS NULL
	)
$$;--> statement-breakpoint
CREATE FUNCTION app_is_owner(p_group_id uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp
AS $$
	SELECT app_is_member(p_group_id) AND EXISTS (
		SELECT 1 FROM groups WHERE id = p_group_id AND owner_id = app_current_user_id()
	)
$$;--> statement-breakpoint
CREATE FUNCTION app_group_has_members(p_group_id uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp
AS $$
	SELECT EXISTS (SELECT 1 FROM group_members WHERE group_id = p_group_id)
$$;--> statement-breakpoint

-- The only way to read a group without being in it: what an invite link may show.
CREATE FUNCTION app_invite_preview(p_token_hash text, p_now timestamptz)
RETURNS TABLE (group_name text, inviter_nickname text, member_count integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp
AS $$
	SELECT g.name, u.nickname,
		(SELECT count(*)::integer FROM group_members m WHERE m.group_id = g.id AND m.left_at IS NULL)
	FROM group_invites i
	JOIN groups g ON g.id = i.group_id
	JOIN users u ON u.id = i.created_by
	WHERE i.token_hash = p_token_hash
		AND i.revoked_at IS NULL
		AND (i.expires_at IS NULL OR i.expires_at > p_now)
		AND (i.max_uses IS NULL OR i.used_count < i.max_uses)
		AND g.status = 'active'
$$;--> statement-breakpoint

ALTER TABLE groups ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE group_members ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE group_invites ENABLE ROW LEVEL SECURITY;--> statement-breakpoint

-- The second condition lets the creator read a new group back before their membership row exists.
CREATE POLICY groups_select ON groups FOR SELECT USING (
	app_is_member(id)
	OR (owner_id = app_current_user_id() AND NOT app_group_has_members(id))
);--> statement-breakpoint
CREATE POLICY groups_insert ON groups FOR INSERT
	WITH CHECK (owner_id = app_current_user_id());--> statement-breakpoint
CREATE POLICY groups_update ON groups FOR UPDATE
	USING (app_is_member(id)) WITH CHECK (app_is_member(id));--> statement-breakpoint

CREATE POLICY group_members_select ON group_members FOR SELECT USING (app_is_member(group_id));--> statement-breakpoint
-- Only the first row of a group you just created. Joining by invite gets its own rule with #4.
CREATE POLICY group_members_insert ON group_members FOR INSERT WITH CHECK (
	user_id = app_current_user_id()
	AND NOT app_group_has_members(group_id)
	AND EXISTS (SELECT 1 FROM groups g WHERE g.id = group_id AND g.owner_id = app_current_user_id())
);--> statement-breakpoint
CREATE POLICY group_members_update ON group_members FOR UPDATE
	USING (app_is_member(group_id) AND (user_id = app_current_user_id() OR app_is_owner(group_id)))
	WITH CHECK (user_id = app_current_user_id() OR app_is_owner(group_id));--> statement-breakpoint

CREATE POLICY group_invites_owner ON group_invites FOR ALL
	USING (app_is_owner(group_id))
	WITH CHECK (app_is_owner(group_id) AND created_by = app_current_user_id());
