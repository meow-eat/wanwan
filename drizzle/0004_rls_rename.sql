-- Only the owner renames a group (docs/decisions/005-row-level-security.md). A trigger, not the
-- policy, so other columns of `groups` can have their own rule later.
CREATE FUNCTION app_guard_group_update() RETURNS trigger
LANGUAGE plpgsql SET search_path = public, pg_temp
AS $$
BEGIN
	IF current_user = 'wanwan_app' AND NEW.name IS DISTINCT FROM OLD.name
		AND NOT app_is_owner(OLD.id) THEN
		RAISE EXCEPTION 'only the owner renames a group' USING ERRCODE = 'insufficient_privilege';
	END IF;
	RETURN NEW;
END
$$;--> statement-breakpoint
CREATE TRIGGER groups_guard BEFORE UPDATE ON groups
	FOR EACH ROW EXECUTE FUNCTION app_guard_group_update();
