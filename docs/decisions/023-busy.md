# 023: Busy, voting and picking

Status: accepted (M4, #50). The owner chose these on 2026-12-28.

- **Own events.** A member is busy from events they made and still own, unless they answered
  Can't go; events they answered Going, in a group they are still in; and events of their duo.
  Events handed over by a leaver do not count. Hidden and deleted events never count.
- **No open busy endpoint.** `GET /api/groups/:id/busy?from=&to=` from the spec is not built: it
  lets a member read a calendar in any slices. `app_poll_busy` takes a vote, not a range, and
  returns times only. The server works out the overlap, so the client gets names per offered date
  and no times. A member can still make many votes to probe; accepted.
- **Overlap** is half-open. An all-day date is the whole day in the busy person's zone.
- **A tick wins over Busy** in the counts. The card stays grey for the person who is busy.
- **`event_poll_voters`** records who saved, so "none of these" still counts as voted.
- **Who picks:** the owner of the event, so the group owner after the creator leaves.
- **A date that is over** takes no votes and cannot be picked.
- **Screen:** the vote is the event page. Each date has its own Pick (the design has one button
  and no way to say which date). No push text until M5.
