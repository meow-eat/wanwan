# Progress

## Done: Milestone 1 (Foundation) + accounts (2026-12-17)

- Next.js 16, TypeScript 6, Tailwind 4, docker compose (app, postgres 18, test database), `/api/health`
- Colour tokens, self-hosted fonts, mascots, shared UI kit
- Drizzle schema for the whole data model, first migration, seed
- Sign up, login, logout, recovery code, forgot password, sessions, rate limits, Turnstile (test keys)
- Screens: Login, Sign up (and error states), Recovery code, Forgot, Welcome, Settings (nickname,
  hide by default, time zone, password, new recovery code, log out), bottom nav, error / not found / offline
- Vitest (unit + real Postgres), Playwright + axe at a phone viewport, `pnpm verify`, pre-commit hook
- GitHub Actions: verify, end-to-end and a clean Docker start on every pull request into `main`

- Owner tested on a phone over the LAN (2026-12-18): sign up, log in, log out, recovery code,
  forgot password, pause after 5 wrong passwords

## Next: Milestone 2 (Groups and My person)

- Replace the Coming soon pages at `/groups/new` and `/my-person/add`
- Add Postgres RLS together with the first shared data (see decisions/002)
- Add `updated_at` conflict checks (409) with the first data two people can edit

## Not done yet

- Service worker: `/offline` is only a page for now. It needs HTTPS to be tested on a phone.
- Profile photos, Today content, calendar icon on Home
- Security headers / CSP, PWA manifest (Go live)
- First-load JS on the production build (2026-12-18): Today 165 KB gzip, Login 176 KB (budget 200).
  Measure again when Today has real content. `pnpm dev` numbers are not comparable.
- Lighthouse mobile, production build on localhost (2026-12-18): Login and Today both 94
  Performance, 100 Accessibility, 100 Best practices. LCP about 3 s is the weak spot.
- `rate_limits` rows are never purged (add to the daily job when pg-boss arrives)

## Open questions

- Solo and Duo "Mine" wishes when a Duo ends: what happens to them? (decide in M8)
- A receipt photo is stored against its event, so it would show in the event album (decide in M7)
