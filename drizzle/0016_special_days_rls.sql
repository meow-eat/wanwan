-- Row level security for special days (docs/decisions/015-special-days.md, 005).
-- A day is one person's (owner_id) or a duo's (group_id): a birthday or other day belongs to the
-- person, an anniversary to the duo. 0015 keeps the two apart.

-- A current member of a duo that is still active. A removed duo is archived and its members have
-- left, so its anniversaries are unreadable until the same two people pair again (009).
CREATE FUNCTION app_is_active_duo_member(p_group_id uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp
AS $$
	SELECT app_is_member(p_group_id)
		AND EXISTS (
			SELECT 1 FROM groups WHERE id = p_group_id AND kind = 'duo' AND status = 'active'
		)
$$;--> statement-breakpoint

ALTER TABLE special_days ENABLE ROW LEVEL SECURITY;--> statement-breakpoint

-- Both people of a duo read, add, change and delete its anniversaries; nobody else sees one.
CREATE POLICY special_days_select ON special_days FOR SELECT USING (
	owner_id = app_current_user_id()
	OR (group_id IS NOT NULL AND app_is_active_duo_member(group_id))
);--> statement-breakpoint
CREATE POLICY special_days_insert ON special_days FOR INSERT WITH CHECK (
	created_by = app_current_user_id()
	AND (owner_id = app_current_user_id()
		OR (group_id IS NOT NULL AND app_is_active_duo_member(group_id)))
);--> statement-breakpoint
CREATE POLICY special_days_update ON special_days FOR UPDATE
	USING (owner_id = app_current_user_id()
		OR (group_id IS NOT NULL AND app_is_active_duo_member(group_id)))
	WITH CHECK (owner_id = app_current_user_id()
		OR (group_id IS NOT NULL AND app_is_active_duo_member(group_id)));--> statement-breakpoint
CREATE POLICY special_days_delete ON special_days FOR DELETE USING (
	owner_id = app_current_user_id()
	OR (group_id IS NOT NULL AND app_is_active_duo_member(group_id))
);--> statement-breakpoint

-- What a row policy cannot say: who owns a day, what kind it is and who added it never change
-- (the kind decides the owner, so changing it would move a day between a person and a duo).
CREATE FUNCTION app_guard_special_day_write() RETURNS trigger
LANGUAGE plpgsql SET search_path = public, pg_temp
AS $$
BEGIN
	IF current_user <> 'wanwan_app' THEN
		RETURN NEW;
	END IF;
	IF NEW.owner_id IS DISTINCT FROM OLD.owner_id
		OR NEW.group_id IS DISTINCT FROM OLD.group_id
		OR NEW.kind IS DISTINCT FROM OLD.kind
		OR NEW.created_by IS DISTINCT FROM OLD.created_by THEN
		RAISE EXCEPTION 'the owner, kind and creator of a special day cannot change'
			USING ERRCODE = 'insufficient_privilege';
	END IF;
	RETURN NEW;
END
$$;--> statement-breakpoint
CREATE TRIGGER special_days_guard BEFORE UPDATE ON special_days
	FOR EACH ROW EXECUTE FUNCTION app_guard_special_day_write();
