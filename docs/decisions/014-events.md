# 014: Events

Status: accepted (M3, #27)

## What was decided

- **Hidden means the creator alone.** Nobody else reads a Hidden event: not a group member, not the
  duo partner, not as Busy (SPEC table "นัดที่ตั้ง Hidden"). This holds for a group event too, so a
  surprise in a group stays a surprise. It is in `scope(user).events` and again in the RLS policy
  `events_select`, and it matches how Categories counted events (013).
- **A personal event is seen in full by the duo partner**, and by nobody else (SPEC visibility
  table). A friend gets a 404. Friends see a personal event as Busy only in the date poll (M4).
- **Who edits.** The creator. In a duo either person edits and deletes, but only the creator moves
  an event to another group or hides it (a trigger says it again). In a friends group another
  member who can read gets 403 (`NOT_OWNER`). An archived group is read-only (409
  `GROUP_ARCHIVED`).
- **No time means all day.** The API has no `allDay` flag: `startTime` and `endTime` both set is a
  timed event, both missing is all-day, one of them is a field error. `endDate` defaults to
  `startDate`. Times are wall-clock in `tz` (the creator's zone unless sent) and stored as UTC
  instants; `tz` is null for all-day events. A time that does not exist (the hour skipped in
  spring) lands one hour later (`instantAt`).
- **An edit sends the whole form** plus `updatedAt`, not a patch. A merge of a partial change into
  the time shape (all-day, instants, zone, repeat) would be a second copy of the rules. A stale
  `updatedAt` is a 409.
- **Repeat.** Stored as `rrule` (`FREQ=…;COUNT=n`) and `rrule_until` (the first instant of the last
  day, in the event's zone; UTC for all-day), as decided in 012. Count is 2 to 999, and an end
  date before the start is refused. Dates are limited to 2000–2100 so expansion never has to look
  centuries away.
- **Limits.** Title 120, note 2,000, reminders 3 (SPEC). Place (200) and link (2,000) have no limit
  in the spec; the bounds only stop a pasted page filling a row. Reminders are 10, 60 or 1,440
  minutes, saved only (M5 sends them). A link must be `http` or `https`.
- **List.** `GET /api/events?from=&to=&group=` returns occurrences, one query for the rows (with
  group, category and creator names joined) and the expansion in `src/domain`. A window is at most
  42 days and 500 events. Events still `polling` are left out (M4).
- **Delete is soft** (`deleted_at`). The row stays for the purge job that comes later; reads and
  lists skip it. A repeating event is deleted as a whole series.
- **A category must belong to where the event is shown**: the group's category for a group event,
  the creator's own for a personal one. The service says so (a 400 field error) and a trigger
  repeats it, because a foreign key alone does not check who owns the category.
- **No policy for delete or for changing the creator.** The app role cannot hard delete events or
  change `owner_id`.

## Not done here (on purpose)

- The "+ New" category chip of the design: it would leave the form and lose what was typed. Manage
  categories in Settings.
- "Find a date", RSVP, comments, photos and expenses on these screens are M4, M7 and M8.
- No entry point on Home or the group page yet: Today and the calendar are #28 to #30. The pages
  take `?date=` and `?group=` so those screens can link to them.

## Changed outside events

- `occurrencesInWindow` dropped an event with no length that starts on the first instant of the
  window. Fixed with a test.
- `startOfDayIn` now uses the new `instantAt` (same behaviour).

## Where the UI differs from the design

The design was updated twice while this was built; this is the second layout (When card with
Starts and Ends rows, "Add more" chips that open sheets).

- "Not sure? Find a date" is drawn as faint text with "Coming soon". The date poll is M4.
- The Going, Bill, Photos and Comments cards of the detail page are drawn switched off with
  "Coming soon". They hold no data. RSVP, expenses, photos and comments are M4 to M8.
- "Friends see: Busy / Nothing" sets `hidden`. Nothing means hidden: nobody but the creator sees
  the event, in a group too (see above). Busy is the default and matters for the date poll later.
- The duo chip says "With my person" instead of the design's "Us", at the owner's request.
- The delete sheet leaves out the sentences about RSVPs, comments, photos and the bill until those exist.
- The "+ New" category chip is left out (it would leave the form and lose what was typed).
- Added, not in the design: the Link field's value on the detail page, the "Open in Maps" link,
  the Reminder and Hidden lines, and a Note card. The issue asks to see these.
- A new event starts as a timed event (09:00 to 10:00), as the design shows; "All day" is a chip.
  Before this, no time meant all-day by default.

## Every 2 weeks

The Repeat sheet offers "Every 2 weeks", so a repeat has an `interval` of 1 or 2 (`config.event.repeatIntervals`).
It is kept in `events.rrule` as `INTERVAL=2`, so no migration. The SPEC does not mention it; the
design does. The form only offers 2 for weekly, but the API accepts 2 for any frequency.

## Date and time pickers

The browser's date and time controls cannot be styled and the time one shows AM/PM on some phones.
The date is a small calendar (`CalendarPicker`) and the time is two selects, both in a flat
`Popover` under the row. `Select` draws its own arrow so it sits inside the edge.
