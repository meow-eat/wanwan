# 015: Special days

Status: accepted (M3, #29)

## What was decided

- **Who owns one.** A birthday or an "other" day belongs to one person (`owner_id`). An anniversary
  belongs to the person's duo (`group_id`). Migration 0015 makes the database say it
  (`(kind = 'anniversary') = (group_id IS NOT NULL)`), so a service bug cannot leave a birthday in a
  group.
- **No "Show in" picker.** The design draws one (Just me, or a friends group), but the spec says a
  birthday is for its owner alone. The picker is dropped; an anniversary goes to the duo by itself.
- **No anniversary without a person.** The form hides the chip, and the API answers 400 on `kind`
  when there is no duo with two people. A duo nobody has joined yet does not count.
- **Both people of a duo edit and delete an anniversary**, like other shared things in a duo (013,
  014). Anyone else gets a 404, never a 403, so the day is not revealed.
- **After My person is removed the anniversary is unreadable** for both. The row is kept with the
  duo for the keep period (009), and pairing the same two people again brings it back. The read
  rule is "a duo I am in now", which is why this needs no extra code.
- **The kind never changes after creation.** It decides who owns the day, so moving it is a privacy
  change. Delete and add again instead. The PATCH body has no `kind`.
- **The date has a year.** Stored as a plain `date` (no zone, no shift). The year is needed for
  "once", and for "days together" and age later (M8). The list shows "Nov 10 · yearly" for a
  birthday, and the year for an anniversary or a day that happens once, as the design does. A
  birthday is always yearly in the form; the other kinds pick the repeat.
- **Dates run 1900–2100** (`config.specialDay`), so a typo in the year is caught. The calendar picker
  has a year list for this: stepping back 30 years month by month was not usable.
- **Limit 50** per person and per duo (SPEC). Adding locks the owner's row first, so two parallel
  adds cannot both take the last place (same helper as categories, `db/lock-owner.ts`). Each owner
  is counted on its own.
- **Row level security is on, as a second layer.** Migration 0016 has one policy each for read,
  add, change and delete: a person's own day, or a day of a duo they are in now (function
  `app_is_active_duo_member`). A trigger says again that the owner, kind and creator never change.
  The repository filter (`readableBy`) stays, so a missed filter in a later query is caught by the
  database. The two must say the same thing: if the rule changes, change both. The tests read and
  write with raw queries as other people.
- **The service for the calendar exists, the calendar does not.** `specialDaysBetween` gives each
  day a special day falls on in a window (the same length as an event window). Today (#28) and the
  calendar (#30) call it. It returns kind and name only, never who owns it.
- **"Remind me" is drawn as Coming soon.** Reminders come with notifications (M5).

## Not done here

`/my-person/special-days`, "Count days since", the primary anniversary and "N days together" are M8.
The list page under Settings has no design of its own; it reuses the rows of `SpecialDay.html`.
