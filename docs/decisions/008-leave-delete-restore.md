# 008: Leave, delete and restore a group

Follows 007. The app role cannot write `owner_id`, `role` or the archive columns, so each change is
one `SECURITY DEFINER` function in `0006`; `0007` replaces them (see "Who was in it" below). Each takes the group row lock first, so two requests for
one group take turns, and checks who is asking with `app_current_user_id()`.

- **`app_leave_group`**: a member just gets `left_at`. A leaving owner passes the group to the member
  who joined first (ties by user id); the old owner's row becomes `member`. The last member to leave
  archives the group and keeps the owner role, so they can restore it.
- **`app_delete_group`**: owner only. `status=archived`, `purge_after` = now + 30 days, and every
  current member gets `left_at` and `left_with_group = true`. The flag is how we know who was in
  the group. It also revokes every invite link of the group.
- **`app_restore_group`**: owner only, while `now < purge_after`. Brings back members with
  `left_with_group`, then clears the flag for all of them (also those left out), never those who left earlier. A member already in 20 groups stays out
  (open question in #5: restore without them). If the owner is at 20, restore fails with `GROUP_LIMIT`.
  Users are locked in id order, like `createGroup`, so the count cannot go stale.
- **Reading an archive** is the exception to "left members see nothing": `app_can_read_archive`
  (RLS) and `archivedGroupIds` (`scope`) allow the members with `left_with_group`, and nobody
  who left before. The 30 days are checked in `scope(userId, now)` and in
  `app_can_read_archive`, with the same injected clock: `scoped()` requires `now` and sets
  `app.now` for the policies (`0008`, `app_current_now()`), so a query that forgets its own
  conditions still cannot read an expired archive. The purge job (a later issue) removes the rest.
- **Writes to an archive** are refused with `GROUP_ARCHIVED` (409) in the service; RLS already
  stops them because no one in an archive is a current member.
- Deleted on 1 March 10:00 means restorable until 31 March 10:00 (the same instant as `purge_after`).
- Only friends groups. Duo unpair and re-pair belong to the My person issue.
- Typing the group name is checked in the form (spec); the API takes no body on `DELETE`.

## Changes in `0007` (review of PR #15)

- **Who was in it** is a column, `group_members.left_with_group`, not `left_at = archived_at`. The
  time rule broke when someone left in the same instant the last member archived the group: they
  looked like they were there, could read the archive and came back on restore. Restore clears the
  flag for everyone, so the next archive starts clean.
- **Invite links** are revoked when a group is deleted or archived by its last member. They stay
  revoked after a restore; the owner makes a new link. Join and preview already refuse a group that
  is not `active`, so a link cannot work even if the revoke were missed.
- **Toast** for restore lives in `ToastProvider` (app layout): the banner that asked for it is gone
  after `router.refresh()`.
- **CSS in the same PR**: `--spacing-row-min` 52px to 58px and the new `--spacing-section` were
  asked for by the owner while the screens were being matched. They apply to every list row and
  section title, not only to this feature.
- **Lock order** (`0008`): every path that locks both takes the member's user row first, then the
  group row, as `createGroup` and `app_join_invite` do. `app_restore_group` used to take the group
  first, so a restore and a join to the same group could wait for each other.
