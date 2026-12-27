# Progress

## Done: Milestone 1 (Foundation) + accounts (2026-12-17)

- Next.js 16, TypeScript 6, Tailwind 4, docker compose (app, postgres 18, test database), `/api/health`
- Colour tokens, self-hosted fonts, mascots, shared UI kit
- Drizzle schema for the whole data model, first migration, seed
- Sign up, login, logout, recovery code, forgot password, sessions, rate limits, Turnstile (test keys)
- Screens: Login, Sign up (and error states), Recovery code, Forgot, Welcome, Settings (nickname,
  hide by default, time zone, password, new recovery code, log out), bottom nav, error / not found / offline
- Vitest (unit + real Postgres), Playwright + axe at a phone viewport, `pnpm verify`, pre-commit hook
- GitHub Actions: verify, end-to-end and a clean Docker start on every pull request into `main`;
  other pull requests get lint, types, colours and Vitest only

- Owner tested on a phone over the LAN (2026-12-18): sign up, log in, log out, recovery code,
  forgot password, pause after 5 wrong passwords

## Done: Milestone 2 (Groups and My person), 2026-12-19

- Done (#2): `scope(user)`, RLS on groups / members / invites, app database role `wanwan_app`
  (decisions/005), `GET /api/groups` and `GET /api/groups/:id`
- Existing `.env` files need `APP_DB_PASSWORD`, `MIGRATION_DATABASE_URL` and the new `DATABASE_URL`
  from `.env.example`

- Done (#3): create a friends group, Groups tab, group detail with Events / Members / Money /
  Memories tabs (all but Members are empty states), rename (owner) and own colour
- Choices for #3: name up to 40 characters, 20 groups counted across kinds, no "Hide my new events
  here" switch (not in spec or schema), edit sheet on group detail (no screen exists for it)
- Done (#7): `PATCH /api/groups/:id` needs `updatedAt`, refuses a stale rename with 409 `CONFLICT`
  (helper `db/optimistic.ts`, millisecond compare); edit sheet offers "Load the latest"
- Done (#4): invite link + QR (1/7/30 days), revoke, join preview / expired / full pages, join
  with `?next=` return after sign up or log in, 10 bad tokens per hour per IP then 429
  (decisions/006). Migration 0005. Join entry in Groups list ("Join with a link or QR") still soon.
- Done (#5): leave (owner passes on, last one out archives), delete with typed name, restore in 30
  days, read-only archive, Settings > Deleted groups (decisions/008, migration 0006)
- Done (#6): My person. Personal link + QR (single use, 24 hours), join preview, accept, My person
  page, private name, remove with `UNPAIR` and 30-day keep, re-adding the same person restores.
  Entry points: Groups, Settings, Welcome. Migration 0009, decisions/009. Wishlist, special days,
  History and Memories rows are "Coming soon" (M8). Notice to the other person is M5.

- Done (#8): profile photo. Choose or take, shrink and crop on the device, `sharp` WebP + 480 px
  thumbnail without EXIF, `GET /api/users/:id/avatar` (self and group members only), replace and
  remove delete old files, 60 uploads per hour (decisions/011). Photos show on Home, Settings, Groups
  and Members.

## Done: Milestone 3 (Calendar and to-do), issues #25 to #32 and #44, 2026-12-23

Built on branch `m3-calendar` and merged into `main` with PR #43.

- Done (#25, PR #33, merged into `m3-calendar`): date rules in `src/domain` with no I/O.
  Repeat expansion with `rrule-temporal` (decisions/012), day of an event in the viewer's zone,
  to-do carry-over, plan apply, special-day dates.
- Done (#26, PR #34): categories for a person and for a group
  (`/api/categories`, Settings > Categories with a Groups section; list, edit and new pages), row level security,
  defaults made once (decisions/013).
- Done (#27, PR #35): create, view, edit and delete
  events (`/events/new`, `/events/[id]`, `/events/[id]/edit`, delete sheet; `GET/POST /api/events`,
  `GET/PATCH/DELETE /api/events/:id`). Hidden and group rules in `scope(user)` and RLS (migration
  0014), soft delete, stale edit 409, repeat expansion in the list (decisions/014). The form follows
  the second design: a When card, Add more chips with Repeat, Remind me and Friends see sheets, and
  an own calendar. Repeat can be every 2 weeks. Find a date and the going, bill, photos and comments
  cards are drawn as "Coming soon". No entry point on Home yet (Today and the calendar are #28 to
  #30). Next: #29 special days.
- Done (#29, PR #36): special days. Settings > Birthdays &
  special days (list, add, edit, delete; `GET/POST /api/special-days`, `GET/PATCH/DELETE
/api/special-days/:id`). Birthday and Other belong to one person, an anniversary to the duo, 50
  each. Migrations 0015 and 0016 (row level security), decisions/015. `specialDaysBetween` is ready for #28 and #30. The calendar
  picker got a year list; `DateButton` moved to `components/ui`. Service and privacy tests are in;
  one e2e with axe (add, edit, delete, another person never sees it).
- Done (#28, merged into `m3-calendar`, PR #37): to-dos and Today. Backend done:
  `GET/POST /api/todos`, `PUT /api/todos/order`, `GET/PATCH/DELETE /api/todos/:id`, carry-over
  on opening Today, limit 100 a day, row level security (migration 0017), `getToday` (events, special days
  of today and to-dos in one transaction), decisions/016. Service, privacy and query-count tests are in. Screens done and
  checked by hand at 390 px (Today, clear day, Add and Edit sheet, drag and keyboard reorder with dnd-kit, shared with Categories). Today first load 188.5 KB gzip on the production build (budget 200), one e2e with axe
  (clear day, add, tick, delete). The first-load size was measured before the last class-only style changes.
  Open question: Today runs 7 queries including the session lookup, two over the target (decisions/016).
- Fixed (#28): the e2e "a category can be moved with the keyboard" failed about half the time on the
  production build, before this work too (the code before the refactor passed 3 of 8). dnd-kit drops
  an arrow key pressed in the first moments after a pick-up; the test now waits 300 ms. People do not
  press that fast, so the screens were not affected.

- Done (#30, PR #38): `/calendar/day`, `week`, `month`, the
  calendar button on Today, a week strip that shows the picked day in place, colour chips, multi-day bars, to-do counts and the day's
  to-do sheet, decisions/017. Domain, service, privacy and query-count tests and one e2e with axe. The owner approved the UI;
  `pnpm verify` (471 tests) and `pnpm test:e2e` (20) pass.
  Not done: first-load size not measured again, not tried on a real phone, `docker compose up` not run.

- Done (#31, PR #39): plans. Rules in `domain/plan-apply` and
  `plan-fill`, `GET/POST /api/plans`, `GET/PATCH/DELETE /api/plans/:id`, `POST .../preview` and
  `.../apply`, row level security (migrations 0018 and 0019), decisions/018, screens under
  `/plans`, the plan badge and Plans link on Today. The owner approved the UI. Unit, service,
  privacy and two e2e tests with axe; `pnpm verify` (538 tests), `pnpm test:e2e` (23) and a clean
  `docker compose up` pass. "Add to a plan" on a to-do is left out of #31.
  Not done: first-load size of Today not measured again, not tried on a real phone.

- Done (#32, PR #41): closing checks.
  - Today runs 5 queries, down from 7 (decisions/016).
  - Events of a deleted group or a removed person are no longer on Today or the calendar. The group
    archive can still read them.
  - The Special days row on My person now opens the list.
  - The app icon was sent at full size (1.3 MB) as the favicon; it is now two small files.
  - `pnpm db:seed` adds sample data for `demo` and `nook`: a duo, a group, events, to-dos, a plan
    and special days.
  - Checked: screens at 390 px (full and empty), `docker compose up` from a clean copy.
  - Measured on localhost, production build: Today first load 192 KiB (196.7 kB) gzip of 200;
    Lighthouse mobile Performance Today 92, Login 92, Plans 99, Calendar Day 92, Month 88,
    Week 80 to 85; Accessibility and Best practices 100.
  - Not done: not tried on a real phone.

- Done (#44, PR #45): the Events tab of a group lists the next
  42 days, with a + that picks the group. A deleted group shows them read-only. Member birthdays,
  RSVP and money on the design are left out. `pnpm verify` (551 tests) and `pnpm test:e2e` (23) pass.

## Deploy after Milestone 3 (decisions/019)

- Done (PR #46): photos in the database, security headers
  and CSP, migration workflow, backup and restore-check scripts in `deploy/`.
- Checked locally only. Not yet tried on Neon or Vercel.
- Next: deploy by `deploy/README.md`, then #42 before inviting others.
- Still to do from Go live: PWA manifest, monitoring, scheduled backups, archive/export.
- Before M5: reminders need a new design on this host.

## Milestone 4 (Events with friends), in progress

- Done (#50, branch `m4-issue-50-pick-date`, not merged yet; the owner approved the UI): Busy rule,
  voting and picking on the event page (decisions/023, migrations 0030 and 0031,
  `PUT /api/polls/:id/votes`, `POST /api/polls/:id/pick`). The toast now lives in the root layout,
  so a message survives leaving the event page. `pnpm verify` (655 tests), `pnpm test:e2e` (26) and
  `docker compose up` from a clean copy pass. No push on pick until M5.

- Done (#49, PR #59, not merged yet; the owner approved the UI): "Find a date" on the new event form, the vote
  on the group page and its detail page, editing its words (decisions/022, migrations 0028 and
  0029). One two-person e2e with axe. Voting and picking are #50.

- Done (#48, not merged yet; the owner approved the UI): comments on group events (card, `GET`/`POST
/api/events/:id/comments`, `DELETE /api/comments/:id`, decisions/021, migrations 0026 and 0027).
  One two-person e2e with axe.

- Done (#47, PR #55): RSVP on friends group events (card, names
  sheet, `PUT /api/events/:id/rsvp`, migration 0023). The owner approved the UI; one e2e with axe.

- Done (#42, PR #54): events of a member who leaves a friends group go to the group owner
  with the creator's name kept; Hidden ones leave with the person (decisions/020, migrations 0021
  and 0022, with a backfill).

## Next

- Milestone 4: #47 RSVP (done), #48 comments (done), #49 and #50 date vote (done), #51 itinerary, #52 finish.
- Ready-made avatars as a profile picture (#19, M10) wait for a design.
- Calendar Week is under the Lighthouse target (above).

## Not done yet

- Service worker: `/offline` is only a page for now. It needs HTTPS to be tested on a phone.
- Security headers / CSP, PWA manifest (Go live)
- First-load JS on the production build (2026-12-18): Today 165 KB gzip, Login 176 KB (budget 200).
  Measure again when Today has real content. `pnpm dev` numbers are not comparable.
- Lighthouse mobile, production build on localhost (2026-12-18): Login and Today both 94
  Performance, 100 Accessibility, 100 Best practices. LCP about 3 s is the weak spot.
- `rate_limits` rows are never purged (add to the daily job when pg-boss arrives)

## Open questions

- Solo and Duo "Mine" wishes when a Duo ends: what happens to them? (decide in M8)
- A receipt photo is stored against its event, so it would show in the event album (decide in M7)
