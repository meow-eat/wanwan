# 017: Calendar (Day, Week, Month)

Status: accepted (M3, #30)

## What was decided

- **Today opens the calendar** with a button (Week). The strip of seven days stays on the page and
  shows the picked day (`/?date=`): its events, special days and to-dos.
- **Chips turn colours off by source**: Just me, My person, each group, Special days. Colours can
  repeat between groups, so a chip per colour would be unclear. The choice is kept in
  `localStorage`, per person. Filtering is done in the browser; the events are not changed.
- **A duo sees each other's own events** (SPEC), except hidden ones. They are shown as My person,
  with the duo's colour and chip, never as Just me. Today does the same.
- **A multi-day bar** is an all-day event of two days or more, or a timed one of 24 hours or more.
  A party that runs past midnight is an ordinary event on both days.
- **Month** draws at most two bars per week row, without names (they were too small to read); a
  third one becomes a dot. **Week** draws a rail down the rows and names it on its first day.
- **Day** shows 09 to 21 and grows to fit. Overlapping events stand side by side.
- **To-dos**: Week counts them, Day has a card that opens a sheet with that day's list. A past day
  can be read and ticked, not added to. Week and Day carry unfinished to-dos over before reading.
- **Queries**: one transaction with a fixed number of queries. Events are still read with two
  (single and repeating, so old repeats cannot push new events out of the limit). The issue says
  "one query per visible range"; what matters is that the number does not grow with the events.
- **Colour tokens** `cal-mine`, `cal-special`, `cal-mine-soft`, `cal-purple-soft`. The first two
  have the same values as a group blue and `warning`, under their own names.

## Where the UI differs from the design

The design does not draw chips, bars, special days, all-day events or the to-do sheet. The owner
approved a mockup of these before they were built.

- In Week the whole row opens the Day view. `CalWeek.html` links each event, but a line is about
  24px high and CLAUDE.md asks for 44px targets.
- A short event in the Day view is under 44px high (30 minutes is 16px), because its height is its
  length at 38px an hour, the design's scale. A block under 45 minutes shows its title only.
- No "Going" in the Month list: RSVP is M4.
