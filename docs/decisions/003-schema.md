# 003: Schema choices beyond the spec table

- `users.timezone_auto`: tells "follow the device" apart from a time zone picked by hand.
- `uuidv7()` from Postgres 18, so no UUID library.
- `updated_at` on editable tables, for the spec's conflict check.
- Foreign keys cascade only for data that belongs to one parent. Links from shared data to users do
  not cascade, so account deletion (M10) has to handle them on purpose.
