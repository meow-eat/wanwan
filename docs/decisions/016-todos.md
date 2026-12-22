# 016: Daily to-dos and the Today page

Status: accepted (M3, #28)

## What was decided

- **A to-do is private to one person.** Every query names `user_id`, and migration 0017 adds row level
  security with the same rule. Another person gets a 404 for it, never a 403.
- **Carry-over runs when Today opens.** `GET /api/todos?date=<today>` and the Today page move
  unfinished to-dos from earlier days to today with one `UPDATE`. `carried_days` adds the days moved,
  so a second move and a second opening of Today both stay right. The rule also lives in
  `src/domain/todo-carry-over.ts`; a test checks that the SQL and the domain function agree.
- **"Today" is the time zone in Settings.** The server never takes the day from the client, because
  this request writes.
- **The limit stops adding, not moving.** 100 to-dos a day is checked when one is added or moved to a
  day. Carry-over may take a day past it, so nothing a person already has is hidden or kept on an old
  day. The count is made after locking the person's row, so two requests cannot both take the last
  place.
- **Ticked can be unticked.** An unticked to-do on an old day is carried to today the next time Today
  opens. Ticking twice keeps the time of the first tick.
- **Order is saved by `PUT /api/todos/order`** with the day and the ids in order, like
  `PUT /api/categories/order`. The ids must be exactly that day's to-dos, or the answer is 409
  `CONFLICT` and the screen reloads. Carried to-dos keep their own `sort`; equal places fall back to
  the id (UUID v7, so it follows creation time).
- **No `updatedAt` check on to-dos.** Only one person edits them, and ticking is "set to", so a repeat
  changes nothing. Decision 007 is for things two people can edit.
- **Past days are allowed** as a day for a new to-do. They are carried to today at the next opening.
- **Special days that fall on today are on Today.** The owner asked for them after the first plan
  left them out (the issue and `Today.html` do not show them). Only today's, not the nearest one:
  the card of the nearest day is the "N days together" work in M8. `specialDaysInRange` takes the
  open transaction, so Today and `specialDaysBetween` (#30) share it and read only the list, not the
  duo lookup meant for the form.

## The screens

- **Add and edit are a sheet over Today**, as the design draws them, not separate pages. Day is
  chosen in the sheet with the same calendar as events. Remind, Note and "Add to a plan" are
  drawn as "Coming soon" (the spec gives to-dos no reminder and the table has no note).
- **Left out of Today on purpose:** the 7-day strip and the calendar button (#30), the "Plans" link
  and plan badges (#31), the "N days together" card (M8).
- **The round + opens a new event.** The design does not say what it does; Today had no way into
  events, so it goes to `/events/new`. To-dos are added from the dashed "Add a to-do" row.
- **Reordering uses dnd-kit, like Categories.** A first version had its own pointer drag, written
  because dnd-kit was believed to be a new dependency; it was already installed. Both lists now share
  `SortableList` and `useSortableRow` (`components/ui/Sortable.tsx`) and `useOrderedList`
  (`lib/use-ordered-list.ts`). Cost measured on the production build: Today first load 173.8 KB gzip
  with the own drag, 188.5 KB with dnd-kit, 189.1 KB measured again after the last style changes (budget 200). Keyboard: Space to pick up, arrows, Space to
  drop; dnd-kit announces it.
- **Special days of today** sit above the schedule, reusing the row of the Special days list.

## Query budget of Today

Changed in #32. Five queries, the limit in `CLAUDE.md`: the session lookup, the scope setting,
to-dos, events and the special days. The begin and commit of the transaction are not counted.

- **To-dos are carried over and read in one statement** (`carryAndSelectDay`): the `UPDATE` sits in a
  `WITH`, and the `SELECT` beside it works out the day and `carried_days` itself, because it cannot
  see what the `UPDATE` changed. This also stays right when two tabs open Today at once.
- **Single and repeating events are one `UNION ALL`.** Each half keeps its own order and limit.
  The calendar uses the same read.

The first try for the to-dos (`UPDATE ... UNION ALL ...`) failed, because a data-changing `WITH`
must be at the top level of a statement. Reading from the table beside the `WITH` avoids that.
