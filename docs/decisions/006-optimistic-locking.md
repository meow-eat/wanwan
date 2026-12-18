# 006: Optimistic locking with `updated_at`

Used by #7. Several people can edit the same group, so a save must not overwrite a change the
editor never saw.

- **The check is part of the `UPDATE`.** `isCurrent()` goes in the `WHERE`, and no returned row means
  `CONFLICT` (409). A read followed by a write would let two parallel saves both pass.
- **`updated_at` is the version.** We did not add a `version` column: every table that can be edited
  by several people already has `updated_at`, and the service sets it on each write. A counter would
  be one more column to keep in step. Revisit if a write can ever skip `updated_at`.
- **Compared in milliseconds.** Postgres keeps microseconds, a JavaScript `Date` (and the JSON the
  client gets back) only milliseconds. The column is cut with `date_trunc('milliseconds', ...)`, so
  the same row always compares equal. The cost is that two writes inside one millisecond look
  alike; with human editors that is accepted.
- **Only shared fields are guarded.** The group name is shared, so renaming needs `updatedAt`. A
  member's own colour is not, so a colour-only PATCH does not need it. A name equal to the saved one
  is not written, and the form leaves an untouched name out, so a colour-only save cannot clash
  with someone else's rename.
- **Every PATCH that changes a guarded field must send `updatedAt`.** The schema answers 400
  `updatedAt: required` otherwise. New guarded resources reuse `updatedAtField` and `isCurrent`.
- **Outsiders get 404, not 409**, so a stale time cannot be used to learn that a group exists.
