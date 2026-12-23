-- Row level security for answers to events (#47).

ALTER TABLE event_rsvps ENABLE ROW LEVEL SECURITY;--> statement-breakpoint

-- The inner SELECT runs under the events policy, so only events the person can see match.
CREATE POLICY event_rsvps_select ON event_rsvps FOR SELECT USING (
	EXISTS (SELECT 1 FROM events e WHERE e.id = event_id)
);--> statement-breakpoint

-- Your own answer only, on an event of a friends group you are in now.
CREATE POLICY event_rsvps_insert ON event_rsvps FOR INSERT WITH CHECK (
	user_id = app_current_user_id()
	AND EXISTS (SELECT 1 FROM events e WHERE e.id = event_id
		AND e.group_id IS NOT NULL AND NOT app_is_duo_group(e.group_id)
		AND app_can_write_events(e.group_id))
);--> statement-breakpoint

CREATE POLICY event_rsvps_update ON event_rsvps FOR UPDATE
	USING (user_id = app_current_user_id())
	WITH CHECK (
		user_id = app_current_user_id()
		AND EXISTS (SELECT 1 FROM events e WHERE e.id = event_id
			AND e.group_id IS NOT NULL AND NOT app_is_duo_group(e.group_id)
			AND app_can_write_events(e.group_id))
	);
