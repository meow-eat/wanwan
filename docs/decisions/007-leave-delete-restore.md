# 006: Leave, delete and restore a group

Follows 005. The app role cannot write `owner_id`, `role` or the archive columns, so each change is
one `SECURITY DEFINER` function in `0006`. Each takes the group row lock first, so two requests for
one group take turns, and checks who is asking with `app_current_user_id()`.

- **`app_leave_group`**: a member just gets `left_at`. A leaving owner passes the group to the member
  who joined first (ties by user id); the old owner's row becomes `member`. The last member to leave
  archives the group and keeps the owner role, so they can restore it.
- **`app_delete_group`**: owner only. `status=archived`, `purge_after` = now + 30 days, and every
  current member gets `left_at = archived_at`. That equal pair is how we know who was in the group.
- **`app_restore_group`**: owner only, while `now < purge_after`. Brings back members whose
  `left_at = archived_at`, never those who left earlier. A member already in 20 groups stays out
  (open question in #5: restore without them). If the owner is at 20, restore fails with `GROUP_LIMIT`.
  Users are locked in id order, like `createGroup`, so the count cannot go stale.
- **Reading an archive** is the exception to "left members see nothing": `app_can_read_archive`
  (RLS) and `archivedGroupIds` (`scope`) allow the members with `left_at = archived_at`, and nobody
  who left before. The 30 days are checked in the service with the injected clock (`selectGroup`),
  not in RLS, so tests can move time.
- **Writes to an archive** are refused with `GROUP_ARCHIVED` (409) in the service; RLS already
  stops them because no one in an archive is a current member.
- Deleted on 1 March 10:00 means restorable until 31 March 10:00 (the same instant as `purge_after`).
- Only friends groups. Duo unpair and re-pair belong to the My person issue.
- Typing the group name is checked in the form (spec); the API takes no body on `DELETE`.
