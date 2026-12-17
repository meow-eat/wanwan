Read CLAUDE.md, then read docs/SPEC.md completely, then browse docs/SCREENS.md and look at design/screens for the screens in this milestone.

Goal: Milestone 1 "Foundation" and the first half of Milestone 2 (accounts). This is a brand new repo; there is no earlier code.

Before writing code, give me a short plan and ask me any questions you still have (use AskUserQuestion). Wait for my answers.

Scope
1. Project setup: Next.js 16 + TypeScript + Tailwind 4 + ESLint, docker compose with `app` and `postgres:18` (volume at /var/lib/postgresql), `.env.example`, `/api/health` (DB + disk). It must start with `docker compose up` and also with `pnpm dev` against the compose Postgres.
2. Design tokens: install the kit from design/tokens (see its README), wire the `gen:tokens` and `check:colors` scripts into package.json and a pre-commit hook, load the fonts with @fontsource.
3. Drizzle schema + first migration for the whole data model in the spec (users, sessions, auth_identities, groups, memberships including `partner_nickname`, invites, events, plans, plan_days, todos, wishes, categories, expenses, ...). Write it from the spec, not from any old code. If a table is not needed until a later milestone, still create it so the model is complete, but only build features for this scope.
4. Auth: sign up (nickname, unique username, password, show/hide eye), login, logout, HttpOnly session cookie (sha256 of token stored, 30-day rolling), argon2id, rate limits from the spec, Turnstile with test keys in dev, recovery code (8 words, shown once, with "I saved it" checkbox), forgot password via recovery code. No Google and no email in this version.
5. Screens to build: Login, LoginError, Signup, SignupError, Recovery, Forgot, Welcome (launcher with 3 cards + Skip), Settings (basic), plus the shared bottom nav (4 tabs: Home, Groups, Wishlist, Memories) and the error/not-found/offline shells. Match design/screens pixel-close but with tokens, not hex.
6. Quality setup (see "Code quality rules" in CLAUDE.md): folder structure (features, components/ui, domain, lib), `config.ts`, `src/copy`, `routes.ts`, `flags.ts`, pino logger, central error type; ESLint + Prettier + lint-staged pre-commit; Vitest; a test Postgres in compose; Playwright with a phone viewport + axe; `pnpm verify` (lint + typecheck + check:colors + test + build); a seed script; and the shared UI kit in `src/components/ui` (Button, Input, PasswordInput, FormField, Sheet, ConfirmSheet, Card, Chip, Avatar, Segmented, Switch, EmptyState, Toast, Skeleton) used by every screen in this milestone.
7. Tests: unit tests for session handling and recovery code, an integration test for signup -> login -> logout (real Postgres), and one Playwright flow: sign up -> recovery code -> Welcome -> Today.

Done means: docker compose up works from a clean clone, migrations apply, lint + typecheck + tests + check:colors pass, and docs/PROGRESS.md is written. Do not commit; at the end give me a suggested commit message and tell me what to test by hand on my phone over the LAN.
