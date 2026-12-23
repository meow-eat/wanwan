-- A member who leaves a friends group hands their events to the group owner (decisions/020).

-- The app role can never pick or change the creator. Other roles may set it, for tests and seeds.
CREATE FUNCTION app_stamp_event_creator() RETURNS trigger
LANGUAGE plpgsql SET search_path = public, pg_temp
AS $$
BEGIN
	IF TG_OP = 'INSERT' THEN
		IF NEW.created_by IS NULL OR current_user = 'wanwan_app' THEN
			NEW.created_by := NEW.owner_id;
		END IF;
	ELSIF current_user = 'wanwan_app' AND NEW.created_by IS DISTINCT FROM OLD.created_by THEN
		RAISE EXCEPTION 'the creator of an event cannot change'
			USING ERRCODE = 'insufficient_privilege';
	END IF;
	RETURN NEW;
END
$$;--> statement-breakpoint
CREATE TRIGGER events_creator BEFORE INSERT OR UPDATE ON events
	FOR EACH ROW EXECUTE FUNCTION app_stamp_event_creator();--> statement-breakpoint

-- Hidden events are for their creator alone, so they leave the group with that person instead of
-- being shown to the owner. A personal event cannot keep a group category.
CREATE FUNCTION app_hand_over_events(p_group_id uuid, p_user_id uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp
AS $$
BEGIN
	UPDATE events SET group_id = NULL, category_id = NULL
		WHERE group_id = p_group_id AND owner_id = p_user_id AND hidden;
	UPDATE events e SET owner_id = g.owner_id
		FROM groups g
		WHERE g.id = p_group_id AND g.kind = 'friends'
			AND e.group_id = g.id AND e.owner_id = p_user_id AND g.owner_id <> p_user_id;
END
$$;--> statement-breakpoint
-- Only the trigger below may call it: it does not check who is asking.
REVOKE ALL ON FUNCTION app_hand_over_events(uuid, uuid) FROM PUBLIC;--> statement-breakpoint

CREATE FUNCTION app_on_member_left() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp
AS $$
BEGIN
	-- left_with_group means the whole group was deleted: it can be restored as it was.
	IF NEW.left_at IS NOT NULL AND NOT NEW.left_with_group
		AND EXISTS (SELECT 1 FROM groups WHERE id = NEW.group_id AND kind = 'friends') THEN
		PERFORM app_hand_over_events(NEW.group_id, NEW.user_id);
	END IF;
	RETURN NULL;
END
$$;--> statement-breakpoint
-- Deferred to commit: when the owner leaves, the group has its new owner only by then. Watching
-- left_with_group also catches a member a restore could not bring back.
CREATE CONSTRAINT TRIGGER group_members_hand_over
	AFTER UPDATE OF left_at, left_with_group ON group_members
	DEFERRABLE INITIALLY DEFERRED
	FOR EACH ROW EXECUTE FUNCTION app_on_member_left();--> statement-breakpoint

-- Events made before this migration, including those of people who already left.
UPDATE events SET created_by = owner_id;--> statement-breakpoint
SELECT app_hand_over_events(m.group_id, m.user_id)
	FROM group_members m JOIN groups g ON g.id = m.group_id
	WHERE g.kind = 'friends' AND m.left_at IS NOT NULL AND NOT m.left_with_group;
