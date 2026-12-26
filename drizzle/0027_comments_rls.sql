-- Row level security for comments on events (#48).

ALTER TABLE event_comments ENABLE ROW LEVEL SECURITY;--> statement-breakpoint

-- A comment is only ever soft-deleted by the app: the body and who wrote it never change.
REVOKE UPDATE, DELETE ON event_comments FROM wanwan_app;--> statement-breakpoint
GRANT UPDATE (deleted_at) ON event_comments TO wanwan_app;--> statement-breakpoint

-- The inner SELECT runs under the events policy, so only events the person can see match. The
-- group must still be the event's own, and a Hidden event shows no thread.
CREATE POLICY event_comments_select ON event_comments FOR SELECT USING (
	EXISTS (SELECT 1 FROM events e WHERE e.id = event_id
		AND e.group_id = event_comments.group_id AND NOT e.hidden)
);--> statement-breakpoint

CREATE POLICY event_comments_insert ON event_comments FOR INSERT WITH CHECK (
	user_id = app_current_user_id()
	AND app_can_write_events(group_id)
	AND EXISTS (SELECT 1 FROM events e WHERE e.id = event_id
		AND e.group_id = event_comments.group_id AND NOT e.hidden AND e.deleted_at IS NULL)
);--> statement-breakpoint

CREATE POLICY event_comments_update ON event_comments FOR UPDATE
	USING (user_id = app_current_user_id() AND app_can_write_events(group_id))
	WITH CHECK (user_id = app_current_user_id() AND app_can_write_events(group_id));
