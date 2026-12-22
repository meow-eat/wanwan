-- Row level security for to-dos (docs/decisions/016-todos.md, 005-row-level-security.md).
-- A to-do is private to one person: not shared with a duo, a group or anyone else (SPEC, Daily to-do).

ALTER TABLE todos ENABLE ROW LEVEL SECURITY;--> statement-breakpoint

CREATE POLICY todos_select ON todos FOR SELECT USING (user_id = app_current_user_id());--> statement-breakpoint
CREATE POLICY todos_insert ON todos FOR INSERT WITH CHECK (user_id = app_current_user_id());--> statement-breakpoint
-- WITH CHECK also stops a to-do from being handed to someone else by changing user_id.
CREATE POLICY todos_update ON todos FOR UPDATE
	USING (user_id = app_current_user_id())
	WITH CHECK (user_id = app_current_user_id());--> statement-breakpoint
CREATE POLICY todos_delete ON todos FOR DELETE USING (user_id = app_current_user_id());
