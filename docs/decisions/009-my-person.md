# 009: My person (duo)

Follows 008. Issue #6.

- **The duo group is made with the link, hidden until accepted.** A pending duo is a `groups` row of
  kind `duo` with one member. Lists hide it. Asking for a link again reuses it and revokes the
  older link. Joining as someone with their own pending duo deletes that pending group.
- **No new endpoints.** `POST /api/groups` with `{ "kind": "duo" }` starts it, `POST
/api/groups/:id/invites` makes the link (24 hours, `max_uses` 1), `/api/join/:token` accepts,
  `PATCH /api/groups/:id` with `partnerNickname` sets the private name, and `DELETE
/api/groups/:id` removes: a friends group is archived by its owner, and a duo needs the confirm word
  (`unpairWord` in `src/domain/duo.ts`) in the body. One group service function picks which.
- **One open duo per user is a database rule** (trigger `app_guard_one_duo`, which locks the user
  row first). A pending duo counts, so the service checks first and gives a friendly error.
- **`app_join_invite` hands duo links to `app_join_duo`.** It locks the user, then the link's
  group and the user's own pending duo in id order, so two people accepting each other's links take
  turns instead of deadlocking. New outcomes: `own_link`, `has_person`.
- **Restore:** accepting checks for an archived duo of the same two people with `purge_after` in
  the future. If found, that group is reactivated and the new pending one is deleted. Otherwise the
  new group is used.
- **Remove** is `app_unpair_duo` (the archive columns are not writable by the app role). It
  archives the group, sets `purge_after` (days from config) and sets `left_at` on both members.
  Removing a duo nobody joined is done by revoking its link.
- **Private name** lives on the setter's own membership row. The queries that list members select
  only the profile name, and the My person query reads `partner_nickname` from the caller's row
  only. Tests search every response of the other person for the name.
- **Typed word** is checked on the server, case-insensitive.
- The invite preview now returns `kind`, so one join page words both kinds of link.
- Open: the invite URL is `/join/<token>`, not `/p/<token>` as in the screen.

## A removed duo is not readable, on purpose

`app_unpair_duo` does not set `left_with_group`. That flag is what opens the read-only archive and
the Deleted groups list (decision 008), and both are for friends groups: `app_restore_group` only
restores friends groups, and the group page sends a duo to My person, which has no archive view. A
removed duo would show a Restore button that cannot work.

The only way back is pairing the same two people again within the keep period. `app_join_duo`
finds the archived duo by its members and reopens exactly the rows that the unpair closed. If an
archive view for duos is wanted later, it needs its own issue: set the flag here and add a restore
path for duos.
