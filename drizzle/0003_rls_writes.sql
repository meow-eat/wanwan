-- Narrows what the app role may write (docs/decisions/005-row-level-security.md).

-- A row policy cannot say which columns change, so ids, owner_id, role and the archive columns are
-- not writable at all. Moving ownership or archiving needs a SECURITY DEFINER function (#5).
REVOKE UPDATE ON groups, group_members FROM wanwan_app;--> statement-breakpoint
GRANT UPDATE (name, base_currency, primary_special_day_id, updated_at) ON groups TO wanwan_app;--> statement-breakpoint
GRANT UPDATE (color, partner_nickname, left_at) ON group_members TO wanwan_app;--> statement-breakpoint

-- What depends on the old value. SECURITY DEFINER functions run as the table owner and pass.
CREATE FUNCTION app_guard_member_update() RETURNS trigger
LANGUAGE plpgsql SET search_path = public, pg_temp
AS $$
BEGIN
	IF current_user <> 'wanwan_app' THEN
		RETURN NEW;
	END IF;
	IF OLD.left_at IS NOT NULL AND NEW.left_at IS DISTINCT FROM OLD.left_at THEN
		RAISE EXCEPTION 'a member who left cannot be brought back by an update'
			USING ERRCODE = 'insufficient_privilege';
	END IF;
	IF OLD.user_id IS DISTINCT FROM app_current_user_id()
		AND (NEW.color IS DISTINCT FROM OLD.color
			OR NEW.partner_nickname IS DISTINCT FROM OLD.partner_nickname) THEN
		RAISE EXCEPTION 'only the member changes their own settings'
			USING ERRCODE = 'insufficient_privilege';
	END IF;
	RETURN NEW;
END
$$;--> statement-breakpoint
CREATE TRIGGER group_members_guard BEFORE UPDATE ON group_members
	FOR EACH ROW EXECUTE FUNCTION app_guard_member_update();--> statement-breakpoint

-- The creator's row is the owner's row, so role and groups.owner_id start out in agreement.
ALTER POLICY group_members_insert ON group_members WITH CHECK (
	user_id = app_current_user_id()
	AND role = 'owner'
	AND NOT app_group_has_members(group_id)
	AND EXISTS (SELECT 1 FROM groups g WHERE g.id = group_id AND g.owner_id = app_current_user_id())
);
