-- Row level security for date votes (#49). Voting and picking add their own policies (#50).

ALTER TABLE event_poll_options ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE event_poll_votes ENABLE ROW LEVEL SECURITY;--> statement-breakpoint

-- The offered dates never change. Picking one is a later migration.
REVOKE UPDATE, DELETE ON event_poll_options FROM wanwan_app;--> statement-breakpoint

-- The inner SELECT runs under the events policy, so only events the person can see match.
CREATE POLICY event_poll_options_select ON event_poll_options FOR SELECT USING (
	EXISTS (SELECT 1 FROM events e WHERE e.id = event_id)
);--> statement-breakpoint

CREATE POLICY event_poll_options_insert ON event_poll_options FOR INSERT WITH CHECK (
	EXISTS (SELECT 1 FROM events e JOIN groups g ON g.id = e.group_id
		WHERE e.id = event_id AND e.status = 'polling' AND e.deleted_at IS NULL
			AND e.owner_id = app_current_user_id() AND g.kind = 'friends'
			AND app_can_write_events(e.group_id))
);--> statement-breakpoint

CREATE POLICY event_poll_votes_select ON event_poll_votes FOR SELECT USING (
	EXISTS (SELECT 1 FROM event_poll_options o WHERE o.id = option_id)
);
