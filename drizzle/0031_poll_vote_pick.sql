-- Voting on the offered dates and picking one (#50, docs/decisions/023-busy.md).

ALTER TABLE event_poll_voters ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
REVOKE UPDATE, DELETE ON event_poll_voters FROM wanwan_app;--> statement-breakpoint

CREATE POLICY event_poll_voters_select ON event_poll_voters FOR SELECT USING (
	EXISTS (SELECT 1 FROM events e WHERE e.id = event_id)
);--> statement-breakpoint

-- A vote that is running, in a friends group the person is in now. The events policy applies to
-- the inner SELECT, so an event they cannot see matches nothing.
CREATE FUNCTION app_can_vote(p_event_id uuid) RETURNS boolean
LANGUAGE sql STABLE SET search_path = public, pg_temp
AS $$
	SELECT EXISTS (SELECT 1 FROM events e
		WHERE e.id = p_event_id AND e.status = 'polling' AND e.deleted_at IS NULL
			AND NOT app_is_duo_group(e.group_id) AND app_can_write_events(e.group_id))
$$;--> statement-breakpoint

CREATE POLICY event_poll_voters_insert ON event_poll_voters FOR INSERT WITH CHECK (
	user_id = app_current_user_id() AND app_can_vote(event_id)
);--> statement-breakpoint

CREATE POLICY event_poll_votes_insert ON event_poll_votes FOR INSERT WITH CHECK (
	user_id = app_current_user_id()
	AND EXISTS (SELECT 1 FROM event_poll_options o WHERE o.id = option_id AND app_can_vote(o.event_id))
);--> statement-breakpoint

CREATE POLICY event_poll_votes_delete ON event_poll_votes FOR DELETE USING (
	user_id = app_current_user_id()
	AND EXISTS (SELECT 1 FROM event_poll_options o WHERE o.id = option_id AND app_can_vote(o.event_id))
);--> statement-breakpoint

-- The only thing that ever changes on an offered date: that it was the one picked.
GRANT UPDATE (picked) ON event_poll_options TO wanwan_app;--> statement-breakpoint

CREATE POLICY event_poll_options_pick ON event_poll_options FOR UPDATE
	USING (EXISTS (SELECT 1 FROM events e WHERE e.id = event_id
		AND e.owner_id = app_current_user_id() AND app_can_write_events(e.group_id)));--> statement-breakpoint

-- When the members of a voting group are not free. Row level security hides other people's
-- events, so this reads past it and gives back times only: no title, place, note or source.
-- It takes the vote, not a range of days, so nobody can ask about any time they like, and it
-- answers only for a current member. A Hidden event never appears.
CREATE FUNCTION app_poll_busy(p_event_id uuid)
RETURNS TABLE (user_id uuid, timezone text, all_day boolean, start_date date, end_date date,
	starts_at timestamptz, ends_at timestamptz, tz text, rrule text, rrule_until timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp
AS $$
	WITH poll AS (
		SELECT e.group_id FROM events e JOIN groups g ON g.id = e.group_id
		WHERE e.id = p_event_id AND e.status = 'polling' AND e.deleted_at IS NULL
			AND g.kind = 'friends' AND g.status = 'active' AND app_is_member(e.group_id)
	),
	voter AS (
		SELECT m.user_id, u.timezone FROM poll
		JOIN group_members m ON m.group_id = poll.group_id AND m.left_at IS NULL
		JOIN users u ON u.id = m.user_id
	),
	-- The events that are each voter's own.
	mine AS (
		-- Made by them and still theirs, unless they answered that they cannot go.
		SELECT v.user_id, e.id AS event_id FROM voter v
		JOIN events e ON e.owner_id = v.user_id AND e.created_by = v.user_id
		WHERE (e.group_id IS NULL OR EXISTS (SELECT 1 FROM group_members m
				WHERE m.group_id = e.group_id AND m.user_id = v.user_id AND m.left_at IS NULL))
			AND NOT EXISTS (SELECT 1 FROM event_rsvps r WHERE r.event_id = e.id
				AND r.user_id = v.user_id AND r.status = 'not_going')
		UNION
		-- Answered Going, in a group they are still in.
		SELECT v.user_id, e.id FROM voter v
		JOIN event_rsvps r ON r.user_id = v.user_id AND r.status = 'going'
		JOIN events e ON e.id = r.event_id
		JOIN group_members m ON m.group_id = e.group_id AND m.user_id = v.user_id
			AND m.left_at IS NULL
		UNION
		-- Anything shared into their duo.
		SELECT v.user_id, e.id FROM voter v
		JOIN group_members m ON m.user_id = v.user_id AND m.left_at IS NULL
		JOIN groups g ON g.id = m.group_id AND g.kind = 'duo' AND g.status = 'active'
		JOIN events e ON e.group_id = g.id
	),
	-- The days the offered dates reach, with room for any time zone.
	span AS (
		SELECT min(coalesce(o.starts_at, o.start_date::timestamptz)) - interval '2 days' AS first,
			max(coalesce(o.ends_at, (o.end_date + 1)::timestamptz)) + interval '2 days' AS last
		FROM event_poll_options o WHERE o.event_id = p_event_id
	)
	SELECT v.user_id, v.timezone, e.all_day, e.start_date, e.end_date, e.starts_at, e.ends_at,
		e.tz, e.rrule, e.rrule_until
	FROM mine
	JOIN voter v ON v.user_id = mine.user_id
	JOIN events e ON e.id = mine.event_id
	CROSS JOIN span
	WHERE e.deleted_at IS NULL AND NOT e.hidden AND e.status = 'scheduled'
		AND coalesce(e.starts_at, e.start_date::timestamptz) < span.last
		AND CASE WHEN e.rrule IS NULL
			THEN coalesce(e.ends_at, (e.end_date + 1)::timestamptz) >= span.first
			-- The last repeat starts by `rrule_until` and still lasts as long as the first.
			ELSE e.rrule_until IS NULL OR e.rrule_until
				+ (coalesce(e.ends_at, (e.end_date + 1)::timestamptz)
					- coalesce(e.starts_at, e.start_date::timestamptz))
				+ interval '1 day' >= span.first
		END
$$;
