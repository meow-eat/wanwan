# 005: Row level security for groups

Follows 002. Shared data is filtered twice: by `scope(user)` in queries, and by Postgres RLS.

- **Two roles.** `wanwan` owns the tables and runs migrations. The app connects as `wanwan_app`,
  because superusers and table owners bypass RLS. `scripts/migrate.ts` gives that role the password
  found in `DATABASE_URL`, so no password is in a migration.
- **Current user.** `scoped(db, userId, fn)` opens a transaction and sets `app.user_id` for that
  transaction only. Outside it, the protected tables return no rows.
- **Policy helpers** are `SECURITY DEFINER` functions, so policies on `group_members` do not recurse.
- **Invite preview** is the one read without membership: `app_invite_preview` returns only the group
  name, inviter and member count.
- **RLS is the outer limit, not the full rule.** Who may rename, or which columns a member may change,
  stays in the service layer.
- **Closed until needed.** Nothing can delete groups or memberships, join by invite (#4), or let
  former members read an archive (#5). Each of those adds its own migration.
- A new table with shared data needs `ENABLE ROW LEVEL SECURITY` and policies in its migration.
  Grants to `wanwan_app` are automatic.
