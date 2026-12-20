# 013: Categories

Status: accepted (M3, #26)

## What was decided

- **Defaults are made once, by a database function, and a marker row remembers it.**
  `app_seed_categories` inserts into `category_seeds` first. That row is unique per person and per
  group, so two first visits at the same moment cannot both create the five defaults, and deleting
  every category later does not bring them back. The function is `SECURITY DEFINER` because a group
  member who is not the owner opens the list too, and they may not insert. The names and colours
  come from the app (`features/categories/defaults.ts`), so they exist in one place.
- **Only the group owner changes a group's categories.** Other members read. In a **duo** either
  person may change them: there is no owner between two equals. This is the one rule the issue did
  not spell out. A migration policy (`app_can_manage_categories`) and the service both say it.
- **An archived group is read-only, and is not given defaults it never had.**
- **Colours are names, not hex.** `eat`, `travel`, `movie`, `activity`, `surprise`. Each maps to a
  `cat-*-bg` and `cat-*-fg` token (surprise uses the warning tokens, as in the design). The
  database stores the name, so a re-skin changes no data.
- **Reorder is one request with the full list.** The server refuses a list that is not exactly the
  owner's current categories (409), so a reorder cannot drop or invent one. It does not change
  `updated_at`, so a rename that was open before the reorder is still valid.
- **Item count** counts events the viewer may see (not deleted, and not Hidden unless they own it).
  Wishes join the count in M8 when they exist.

## Why not

- A `categories_seeded` flag on `users` and `groups`: `groups` has column-level update grants, so a
  new column would need its own grant and guard. A separate table is simpler and cannot be edited
  by the app at all.
- Seeding when a user or group is created: existing groups would need a backfill, and a failed
  seed would break sign-up.
