Use these after Milestone 1 is committed. Paste one at a time, and replace nothing: Claude Code already has CLAUDE.md and the spec.

Common opening line for each: "Read CLAUDE.md and docs/PROGRESS.md. Give me a short plan and your questions first (AskUserQuestion), wait for my answers, then build. Do not commit; suggest a commit message at the end."

## M2 - Groups and My person
Groups (create, leave, delete with 30-day restore), invite by link + QR (friends groups: 7 days default, many uses; Duo: personal 24h single-use link/QR), join pages (preview, expired, full), My person (add, remove with 30-day keep, Edit name nickname), Groups tab (with and without Duo), Group detail tabs Events/Members/Money/Memories (only Events and Members need real data now). Limits: 20 groups per user, 20 people per friends group.

## M3 - Calendar and to-do
Today (week strip, schedule, to-do), Day/Week/Month calendar views, events CRUD (personal and in group), categories and colours, repeat (pick an RRULE library; whole-series edit only), birthdays and special days, to-do per day with carry-over of unfinished items, Plans (goal -> daily to-dos, Split a range, Paste a list, edit whole plan), privacy tests.

## M4 - Events with friends
RSVP, comments, Busy + Hidden, date voting (Find a date), edit rights (creator only in friends groups, both in Duo).

## M5 - Notifications
Web push + service worker, reminder job every minute (pg-boss), per-type switches, the "ask for notifications" prompt. Note iPhone needs the PWA installed (iOS 16.4+).

## M6 - Go live (needs a domain)
PWA manifest and icons (design/images I01, I02), install guides, real Turnstile, Cloudflare Tunnel service in compose, HSTS/CSP headers, nightly backups + encrypted offsite copy, restore-check script, uptime monitoring, group archive/export.

## M7 - Expenses
Add expense (equal/custom split, multi-currency with editable rate, placeholder rate source behind one function), settlement summary, PromptPay QR (THB only), mark paid then receiver confirms, block leaving a group with unsettled balance.

## M8 - Wishlist, Memories and Duo extras
Solo wishlist and Duo shared wishlist (Together / Mine / partner's), categories, mark done, history + restore, special days and "days together", photos (10 per event, sharp resize, strip EXIF), Memories (done wishes + event photos).

## M9 - Google sign-in (later, needs domain + OAuth client)
Link Google only after login, never auto-link by email, use auth_identities. Unhide the Google buttons.

## M10 - Delete account and polish
Delete account flow, empty states, remaining mascot placements, accessibility pass.
