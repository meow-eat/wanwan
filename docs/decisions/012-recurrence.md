# 012: Repeat rules and the date rules in `src/domain`

Follows 011. Issue #25.

- **Library: `rrule-temporal`** (MIT, pure JavaScript, no native build, updated December 2026, 62 KB
  gzip because it carries its own Temporal code). It is used only to expand a rule, behind one
  function (`occurrencesInWindow` in `src/domain/recurrence.ts`), so it can be swapped. Only server
  code may import it: the calendar loads occurrences on the server, and a client component that
  imported it would add about 60 KB to the first load of Today.
- **Why not the others.** `rrule` 2.8.1 (last release 2023) returns "floating" dates for a rule with a
  zone: a weekly 19:00 London event came back as 02:00 UTC, which is wrong (checked on a Bangkok machine),
  and it fails to import as an ES module in plain Node. `rrule-rust` needs a native binary per
  platform (a risk when the app moves to another host); I only checked that it loads, not its DST
  behaviour. `@rschedule/core` has had no release since 2023.
- **Local time stays put across daylight saving.** A weekly 19:00 event in London is 19:00Z before
  28 March 2027 and 18:00Z after. The rule is read at the event's own zone (`events.tz`).
- **Stored as in the data model.** `events.rrule` holds `FREQ=...` and, for a count, `;COUNT=n`.
  The end date is not in the text: `events.rrule_until` holds it, and the domain takes it as a day
  in the event's zone, counted as included. `parseRrule` returns null for any text the app did not
  write.
- **A rule with no end is allowed** (the spec's "ends by date or count" does not say it is required,
  and the column is nullable). Expansion is always for a window of days, so it cannot run for ever:
  at most 1,000 occurrences per call, a window is cut to 400 days (the library expands every hit
  before we can count, so the cap alone saved no work), and the library step limit is raised to
  about 140 years of a daily rule. **The service should still keep windows short and near today**
  (a calendar view is at most 42 days). A window decades away still works. `eachPlainDate` throws
  past about ten years and a plan is clamped to its limit, so the service must validate dates first.
- **Monthly on the 31st skips months with no 31st** for events (the calendar standard, and what
  Google Calendar does). The spec only asks for "the last day of the month" for special days, so
  special days clamp (`special-day.ts`), and so does a yearly 29 February (28 February in a
  common year). That last one is my choice, not in the spec.
- **Which day an event is on.** A timed event is placed by the viewer's zone, so 23:30 in Bangkok is
  16:30 in London on the same day; an all-day event never moves. An event that ends exactly at
  midnight does not spill into the next day (`event-days.ts`).
- **To-do carry-over.** `carried_days` is the total days late from the day first planned, so a to-do
  moved twice is not under-counted, and opening Today twice in a day changes nothing
  (`todo-carry-over.ts`). `sort` is not touched, so a carried to-do keeps its place among today's.
- **Plan weekdays use ISO numbers**, 1 = Monday to 7 = Sunday, in `plan_tasks.weekdays`. The schema
  did not say; this is now the rule, and the UI and Zod must use it.
- **Plan apply** (`plan-apply.ts`) returns create / rename / remove lists. A slot is a task on a day;
  a slot that already has any to-do (ticked, earlier, today's or hand-edited) is never filled again.
  Today's own slot is never created either, following the SPEC edit rule ("today's is not touched").
  **Open:** the SPEC also says a first Apply puts every day of the range on Today, so a plan that
  starts today shows nothing on day one. Needs an owner decision, to be settled in #31.
- **Open: a hand-edited plan to-do moved to another day.** The old slot is empty, so the next Apply
  fills it again. The spec says an edited to-do is "cut off" from the plan but not whether its old
  slot stays empty. Decide in #31 (the fix needs the original day kept on the to-do, a migration).
