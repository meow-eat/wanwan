# 022: Date votes

Status: accepted (M4, #49). The owner chose these on 2026-12-27.

- **Made in one request.** `POST /api/events` with `pollOptions` writes the event and its dates in
  one transaction. The spec's `POST /api/events/:id/poll` needed an event first, which could leave a
  vote with no dates.
- **An edit says it is a vote** (`PATCH` with `polling: true`) and carries only title, category,
  place, link and note. The ordinary edit of a vote is a 409: it would give the event a time.
- **Never Hidden or repeating, friends groups only.** A CHECK on `events` and the insert policy of
  `event_poll_options` say it again. The person's "hide new events" setting does not apply.
- **RSVP and comments are open during the vote.** Answers are kept when the date is picked (#50),
  so someone who answered Going is then Busy on that date, ticked or not. The owner accepted this.
- **All-day options are stored as dates** (`0028`), like all-day events.
- **Row level security** (`0029`) on options and votes. Writing votes and picking are not allowed
  yet; #50 adds those policies.

## For #50

- Do not clear `event_rsvps` on pick.
- Picking must move the event to `scheduled` with the option's columns, and close the vote.
