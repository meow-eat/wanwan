-- An answer was given to one group. Moving the event must not show it to another (#47).
-- SECURITY DEFINER: nobody may delete answers, so the app role has no delete policy.
CREATE FUNCTION app_clear_rsvps_on_move() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp
AS $$
BEGIN
	DELETE FROM event_rsvps WHERE event_id = NEW.id;
	RETURN NULL;
END
$$;--> statement-breakpoint
CREATE TRIGGER events_clear_rsvps AFTER UPDATE OF group_id ON events
	FOR EACH ROW WHEN (OLD.group_id IS DISTINCT FROM NEW.group_id)
	EXECUTE FUNCTION app_clear_rsvps_on_move();
