-- Row level security for events (docs/decisions/014-events.md, 005-row-level-security.md).
-- An event is personal (group_id null) or shared into one group.

-- True when the person and `p_user` are both in the same active duo ("My person").
CREATE FUNCTION app_is_duo_partner(p_user uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp
AS $$
	SELECT p_user IS DISTINCT FROM app_current_user_id() AND EXISTS (
		SELECT 1
		FROM group_members me
		JOIN group_members other ON other.group_id = me.group_id
		JOIN groups g ON g.id = me.group_id
		WHERE me.user_id = app_current_user_id() AND me.left_at IS NULL
			AND other.user_id = p_user AND other.left_at IS NULL
			AND g.kind = 'duo' AND g.status = 'active'
	)
$$;--> statement-breakpoint

-- A member of a group that is not archived. An archived group has no current members, so it is
-- read-only; this also states it for a group row that is archived but not yet left.
CREATE FUNCTION app_can_write_events(p_group_id uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp
AS $$
	SELECT app_is_member(p_group_id)
		AND EXISTS (SELECT 1 FROM groups WHERE id = p_group_id AND status = 'active')
$$;--> statement-breakpoint

-- In a duo either person edits any event of the group; in a friends group only the creator does.
CREATE FUNCTION app_is_duo_group(p_group_id uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp
AS $$
	SELECT EXISTS (SELECT 1 FROM groups WHERE id = p_group_id AND kind = 'duo')
$$;--> statement-breakpoint

ALTER TABLE events ENABLE ROW LEVEL SECURITY;--> statement-breakpoint

-- Hidden is for the creator alone: nobody else sees it, not even as Busy (SPEC, Hidden).
-- A personal event is seen in full by the duo partner, and by nobody else.
CREATE POLICY events_select ON events FOR SELECT USING (
	owner_id = app_current_user_id()
	OR (NOT hidden AND (
		(group_id IS NOT NULL AND (app_is_member(group_id) OR app_can_read_archive(group_id)))
		OR (group_id IS NULL AND app_is_duo_partner(owner_id))
	))
);--> statement-breakpoint

CREATE POLICY events_insert ON events FOR INSERT WITH CHECK (
	owner_id = app_current_user_id()
	AND (group_id IS NULL OR app_can_write_events(group_id))
);--> statement-breakpoint

CREATE POLICY events_update ON events FOR UPDATE
	USING (
		(owner_id = app_current_user_id() AND (group_id IS NULL OR app_can_write_events(group_id)))
		OR (group_id IS NOT NULL AND NOT hidden AND app_is_duo_group(group_id)
			AND app_can_write_events(group_id))
	)
	WITH CHECK (
		(owner_id = app_current_user_id() AND (group_id IS NULL OR app_can_write_events(group_id)))
		OR (group_id IS NOT NULL AND NOT hidden AND app_is_duo_group(group_id)
			AND app_can_write_events(group_id))
	);--> statement-breakpoint
-- No delete policy: an event is soft deleted with an update, and the purge job runs as the owner.

-- What a row policy cannot say: the creator never changes, only the creator moves an event to
-- another group or hides it, and the category belongs to where the event is shown.
CREATE FUNCTION app_guard_event_write() RETURNS trigger
LANGUAGE plpgsql SET search_path = public, pg_temp
AS $$
BEGIN
	IF current_user <> 'wanwan_app' THEN
		RETURN NEW;
	END IF;
	IF TG_OP = 'UPDATE' THEN
		IF NEW.owner_id IS DISTINCT FROM OLD.owner_id THEN
			RAISE EXCEPTION 'the creator of an event cannot change'
				USING ERRCODE = 'insufficient_privilege';
		END IF;
		IF OLD.owner_id IS DISTINCT FROM app_current_user_id()
			AND (NEW.group_id IS DISTINCT FROM OLD.group_id OR NEW.hidden IS DISTINCT FROM OLD.hidden) THEN
			RAISE EXCEPTION 'only the creator moves or hides an event'
				USING ERRCODE = 'insufficient_privilege';
		END IF;
	END IF;
	-- Runs as the caller, so the categories policy applies and a category of someone else is
	-- not found.
	IF NEW.category_id IS NOT NULL AND NOT EXISTS (
		SELECT 1 FROM categories c
		WHERE c.id = NEW.category_id
			AND CASE WHEN NEW.group_id IS NULL
				THEN c.user_id = NEW.owner_id
				ELSE c.group_id = NEW.group_id END
	) THEN
		RAISE EXCEPTION 'the category does not belong here'
			USING ERRCODE = 'foreign_key_violation';
	END IF;
	RETURN NEW;
END
$$;--> statement-breakpoint
CREATE TRIGGER events_guard BEFORE INSERT OR UPDATE ON events
	FOR EACH ROW EXECUTE FUNCTION app_guard_event_write();
