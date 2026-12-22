# 018: Plans and the to-dos they make

## Context

A plan makes to-dos. Applying it again must change them without undoing what the person did.

## Decisions

- **A slot, not a date.** A to-do remembers the slot it was made for (`plan_source`, `plan_task_id`,
  `plan_date`). A moved to-do still fills its old slot, so Apply does not make it again.
- **Deletes are remembered.** Deleting a plan to-do writes `plan_skips`. The row is gone, so there
  is nowhere else to keep this. There is no undo button. One exception, for a day-by-day plan:
  writing a different text for that day is a new request, so its skip is dropped.
- **Carried-over to-dos are left alone.** Carry-over moves them to today, but they belong to an
  earlier day, so Apply and "delete the upcoming to-dos" do not touch them.
- **`plan_source` is needed.** Deleting a task sets `plan_task_id` to null, which would otherwise
  look like a day's text.
- **The day's text is the to-do title**, as on the Today design, and not a line under it.
- **The plan is saved before Apply.** The sub-pages need a saved plan. "Not applied" is computed,
  never stored, so it cannot go stale.
- **Day by day has its own weekdays** (`plans.day_weekdays`).
- **One Apply at a time**: it locks the person's row, or two could fill the same empty slot.
- A to-do edited by hand (title or day) is `detached`. Ticking and reordering do not detach.
  "Delete the upcoming to-dos" includes detached ones: they are still the plan's.
