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

-- A new owner may edit and delete, but showing the creator's note to other people (by moving or
-- hiding the event) stays the creator's choice.
CREATE FUNCTION app_guard_handed_over_event() RETURNS trigger
LANGUAGE plpgsql SET search_path = public, pg_temp
AS $$
BEGIN
	IF current_user = 'wanwan_app' AND OLD.created_by IS DISTINCT FROM app_current_user_id()
		AND (NEW.group_id IS DISTINCT FROM OLD.group_id OR NEW.hidden IS DISTINCT FROM OLD.hidden) THEN
		RAISE EXCEPTION 'only the creator moves or hides an event'
			USING ERRCODE = 'insufficient_privilege';
	END IF;
	RETURN NEW;
END
$$;--> statement-breakpoint
CREATE TRIGGER events_handed_over BEFORE UPDATE ON events
	FOR EACH ROW EXECUTE FUNCTION app_guard_handed_over_event();--> statement-breakpoint

-- Holds the owner's membership until this write commits, so a leave running at the same time
-- waits and then hands over this event too. The group row comes first, the order a leave locks in,
-- so the two cannot deadlock. SECURITY DEFINER: locking these rows needs more than the app role
-- has on them.
CREATE FUNCTION app_hold_membership(p_group_id uuid, p_user_id uuid) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp
AS $$
BEGIN
	-- Outsiders learn nothing and lock nothing.
	IF NOT app_is_member(p_group_id) THEN
		RETURN false;
	END IF;
	PERFORM 1 FROM groups WHERE id = p_group_id FOR KEY SHARE;
	PERFORM 1 FROM group_members
		WHERE group_id = p_group_id AND user_id = p_user_id AND left_at IS NULL FOR SHARE;
	RETURN FOUND;
END
$$;--> statement-breakpoint

CREATE FUNCTION app_require_owner_in_group() RETURNS trigger
LANGUAGE plpgsql SET search_path = public, pg_temp
AS $$
BEGIN
	IF current_user = 'wanwan_app' AND NOT app_hold_membership(NEW.group_id, NEW.owner_id) THEN
		RAISE EXCEPTION 'the owner of this event has left the group'
			USING ERRCODE = 'insufficient_privilege';
	END IF;
	RETURN NEW;
END
$$;--> statement-breakpoint
CREATE TRIGGER events_owner_in_group BEFORE INSERT OR UPDATE ON events
	FOR EACH ROW WHEN (NEW.group_id IS NOT NULL)
	EXECUTE FUNCTION app_require_owner_in_group();--> statement-breakpoint

-- Events made before this migration, including those of people who already left.
UPDATE events SET created_by = owner_id;--> statement-breakpoint
SELECT app_hand_over_events(m.group_id, m.user_id)
	FROM group_members m JOIN groups g ON g.id = m.group_id
	WHERE g.kind = 'friends' AND m.left_at IS NOT NULL AND NOT m.left_with_group;
