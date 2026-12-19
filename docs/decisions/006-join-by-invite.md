# 006: Joining by invite link

Follows 005. Issue #4.

- **One database function joins.** `app_join_invite` (migration 0005) checks the link, locks the
  user row and then the group row, checks the member and group limits, adds or reactivates the
  membership and counts the use. It is `SECURITY DEFINER` because the app role may not insert
  members by itself. It takes the user from `app.user_id`, never from an argument. The group lock
  is what stops two simultaneous joins passing the member limit. Lock order is always user, group.
- **Limits come from `config.ts`** and are passed in as arguments, so the numbers are not in SQL.
- **Outcomes, not exceptions:** joined, already_member, full, group_limit, unavailable. Unknown,
  expired, revoked, used-up and archived all give `unavailable`, so the page cannot reveal groups.
- **Preview** (`app_invite_preview`) was replaced to add `member_group_id`, set only when the viewer
  is a member, so the join page can send members to their group. Visitors get NULL.
- **The full URL is shown once.** Reopening the screen lists active links (expiry, joined count)
  with Revoke, and offers "Create new link".
- **Bad-token limit** counts only failures per IP and answers 429 once the limit is reached.
  Without `CLIENT_IP_HEADER` the address is unknown and all visitors share one looser allowance
  (`badInviteTokenShared`), because the strict one would let a few junk requests lock everyone out.
- **Return after sign in** uses `?next=` checked by `safeReturnPath` (a path on this site only).
- Only `friends` groups get links here; duo links come with My person.
