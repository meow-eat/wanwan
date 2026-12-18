# Wanwan (วันวัน)

Self-hosted PWA daily-life calendar for one person, their partner ("My person") and friend groups. Personal life only, no work. Owner: Just3rd (Bangkok). Talk to him in a casual Thai/English mix, like a friend explaining to a friend, unless he asks for a specific level.

## Read first
1. `docs/SPEC.md` is the final source of truth (Thai). Read the whole thing before planning. Start with "Decisions (final)", and follow "Engineering standards" for every line of code.
2. `docs/SCREENS.md` and `design/index.html` (open in a browser) show all 85 screens. `design/screens/*.html` are static copies, one per screen.
3. `design/tokens/README.md` explains the colour system. `design/images/` has the 32 mascot and icon PNGs.

If the spec is silent or contradicts a screen, ask the user (AskUserQuestion) instead of guessing.

## Hard rules
- **Git:** commits must be authored only by the user's configured git identity. Never add `Co-Authored-By`, "Generated with Claude Code" or any attribution line. Do not push. Only commit when asked; at the end of a milestone, propose a commit message.
- **Colours:** every colour has a name. No hex, rgb or Tailwind default colours anywhere in `src/`. Hex lives only in `design/tokens.json`; run `pnpm gen:tokens`. `pnpm check:colors` must pass. The hex values inside `design/screens/*.html` are design source only, never copy them.
- **Look:** flat, no shadows. Page background token `bg` (#FFF8F7), primary button token `primary` (#F7B2B2). Required form fields show a red `*`. Every password field has a show/hide eye button.
- **Language:** UI text in English. User content must work in Thai (fonts: Fredoka, Nunito, Noto Sans Thai, Mitr; self-host via @fontsource, no Google Fonts CDN in production because of CSP).
- **Privacy is enforced on the server in every query:** group membership, per-item visibility, `Hidden` events, Busy-only view for friends (time range only, no title). Private items must be invisible to others. Write tests for this.
- **Payments:** the app never moves money. PromptPay QR is generated locally (THB only) from a mobile number or e-wallet ID. Never ask for or store a national ID or bank account number.
- **Portability:** the app must move to another host easily. All config through env vars (`APP_URL` etc.), docker compose, no hardcoded host URLs, no absolute host paths, uploads on a mounted volume.
- **Drizzle:** use the core query builder; do not use `db.query.*` (relational API) so a later move to Drizzle v1 is easy.
- **Naming:** DB and API use `group_id` / `/api/groups`. A "Duo" is a group of kind `duo` (one per user, "My person"). Solo wishes have `wishes.group_id = null`.
- **Time:** store UTC (`timestamptz`); display in the device time zone.
- **No scope creep:** build only the current milestone. Do not add features the spec does not list.

## v1 decisions that differ from some screens
- No Google sign-in in v1 (hide the Google buttons behind a feature flag; keep `auth_identities` in the schema).
- No email in v1 (hide the optional Email field on Sign up and the "Recovery email" block). Recovery is by recovery code only. No Resend.
- No domain yet: develop on localhost / LAN. Use Cloudflare Turnstile test keys in dev. Domain, Tunnel and real Turnstile come in the Go live milestone.
- Recurring events: edit or delete applies to the whole series only.
- Offline: the service worker caches the Today page for read-only use.
- Max 20 groups per user, max 20 people per friends group.
- Exchange-rate source is a placeholder: put it behind one function so it can be swapped, and always let users edit the rate.
- Backups: nightly local `pg_dump` + uploads, then encrypted copy to a free cloud bucket (suggest Cloudflare R2; check the free quota first). Part of Go live.

## Code quality rules (mandatory, every milestone)
**Structure**
- Feature folders: `src/features/<name>/{components,server,hooks}` + `schema.ts` (Zod) + tests next to the code. Shared code only in `src/components/ui`, `src/lib`, `src/domain`.
- Layers: route handler / server action (parse, validate, call service, respond) → service (rules, permissions) → repository (Drizzle queries only). UI never touches the DB.
- Pure business logic with no I/O goes in `src/domain` (settlement math, recurrence expansion, plan-apply, Busy computation, carry-over of to-dos).
- Server Components by default; `"use client"` only on the smallest interactive leaf.

**Components**
- Build UI primitives once in `src/components/ui` (Button, IconButton, Input, PasswordInput, FormField, Sheet, ConfirmSheet, Card, Chip, Avatar, Segmented, Switch, EmptyState, Toast, Skeleton). Screens compose them. No copy-pasted styling; extract on the second use.
- One job per component; split above ~150 lines; typed props; accessible (label, visible focus, touch target >= 44px, semantic HTML).
- Every screen has loading, empty and error states as designed.

**No hardcoding**
- Colours: tokens only. Numbers and limits: `src/config.ts` (matches the spec's Limits table). UI strings: `src/copy`. Paths: typed `routes.ts`. URLs: `APP_URL`. Enums (kind, status, visibility): declare once, share across DB, Zod and UI. Feature flags: `flags.ts`. No magic numbers or unnamed colours.

**Efficiency**
- No N+1 queries; batch or join. Index every foreign key and every filtered or sorted column. Paginate lists with cursors. Use transactions for multi-step writes.
- Today page: at most 5 queries. Check the query log in dev.
- Images: resize with sharp, store thumbnails, lazy-load, set width/height. Heavy libs (crop, QR) via dynamic import. Target: first-load JS of Today <= 200 KB gzip; Lighthouse mobile >= 90 (Performance, Accessibility, PWA).
- Cache only safe, non-personalised data (exchange rate, static assets). Never cache across users. Do not add optimisation that has not been measured.

**Maintainability**
- TypeScript strict, no `any`, no `@ts-ignore` without a comment. Zod schemas are the single source of types (`z.infer`).
- Small single-purpose functions. One error type mapped to HTTP codes in one place. Structured logging with pino; no `console.log`; never log personal data.
- Comments explain why, not what. Record non-obvious decisions in `docs/decisions/NNN-title.md`.
- **Extract on the second copy**, for logic as well as UI: a repeated service flow, hook, mapping or helper becomes one function the second time it appears (`pnpm check:dupes` flags copy-paste).
- **One source per fact.** A value that must match in two places is defined once and derived. Config comes from `env()` (`src/lib/env.ts`), never `process.env` directly. Do not repeat a cookie attribute, key format or limit by hand.
- **Names say what is returned.** `isX` / `hasX` return a boolean; a function that returns an error is `xError`; a function that throws is a verb (`assertX`, `requireX`).
- **Comments never repeat `config`.** Write the reason, not the number ("11 bits per word", not "88 bits"), so the comment cannot go stale.
- **`src/config.ts` holds business limits from the spec only.** Drawing coordinates, font sizes and other layout numbers stay as named constants next to the code that uses them.
- **Clever code needs one "why" line.** Type tricks, shared builders and security workarounds (e.g. `db/scope.ts`, `stackFrames`) say why they exist and link to `docs/decisions/NNN` when there is one.
- **Shared test helpers live in `src/test/`.** Do not copy `request()`, `cookieOf()` or similar into each test file.
- **No second copy of the app** in the repo tree (no `wanwan-ci/`-style folders). Use git branches.
- **File names:** `kebab-case.ts`, or `PascalCase.tsx` for a component. Imports are sorted automatically (`eslint --fix`).
- **Size limits are enforced by `pnpm lint`:** file <= 300 lines, function <= 80 lines (components <= 150), complexity <= 10. A warning is a to-do, not noise: fix it or split the code. Never raise a limit or add `eslint-disable` to silence it without a comment saying why.
- Migrations are forward-only; never edit a merged migration. Provide a seed script.
- Add a dependency only when really needed; check size, licence and maintenance first.

**Testing**
- Vitest unit tests for everything in `src/domain` (aim >= 90% coverage there; overall >= 70%). Write tests with the code, not after.
- Integration tests against a real Postgres (test DB in compose) for services and API. Always cover permissions and privacy: Busy shows no title, Hidden is not counted, private items return 404, non-members cannot read a group, expired/full invite links are rejected.
- Playwright e2e at a phone viewport for the critical flows (sign up → recovery code → Today; add and tick a to-do; create event; invite and join; RSVP; add expense and settle), with axe accessibility checks on key pages. Add flows as their milestone lands.
- Tests must be deterministic: inject a clock (no raw `Date.now()` in logic), no test order dependence, no real external calls (mock FX, push, Turnstile).
- Verify migrations apply on an empty database.
- `pnpm verify` = lint + typecheck + check:colors + test + build. It must pass before you say a milestone is done and before any commit proposal.

**Definition of Done (per feature)**
1. Matches the screen in `design/screens` using tokens and shared components.
2. Tests above written and `pnpm verify` green.
3. No hardcoded colours, numbers, strings or URLs.
4. Loading / empty / error states work on a phone; basic a11y passes.
5. Migrations and seed work; `docker compose up` works from a clean machine.
6. `docs/PROGRESS.md` updated.

## Stack (check versions when installing)
Package manager: **pnpm** (commit `pnpm-lock.yaml`, pin it with the `packageManager` field). Never use npm or yarn.

Next.js 16 App Router, Node 26, TypeScript, Tailwind 4, Zod 4, PostgreSQL 18, Drizzle 0.45, pg-boss 12, argon2 (argon2id), sharp, web-push (VAPID), qrcode, promptpay-qr, docker compose (app, postgres, cloudflared).

## Working style
- Start every milestone with a short plan and any questions. Then build.
- Finish a milestone only when it meets the Definition of Done above (`pnpm verify` green, `docker compose up` works).
- `design/tokens/tokens.json` is the token source; copy the kit to the path its README says when setting up M1.
- Keep a short `docs/PROGRESS.md` (what is done, what is next, open questions).
