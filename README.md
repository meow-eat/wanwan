# Wanwan handoff package

What is in here
- `CLAUDE.md` rules for Claude Code (it reads this automatically)
- `docs/SPEC.md` the full product and technical spec (Thai)
- `docs/SCREENS.md` screen list with suggested routes
- `design/index.html` open this to browse all 85 screens; `design/screens/` static screens
- `design/images/` 32 mascot, avatar and icon PNGs
- `design/tokens/` colour system (48 named colours + generator scripts)
- `prompts/` the prompts to paste into Claude Code, one per milestone
- `.claude/settings.json` turns off Claude's commit attribution

Start
1. Create the new empty GitHub repo and clone it.
2. Unzip this package into the repo root (keep the hidden `.claude` folder).
3. Commit it yourself: `git add -A && git commit -m "Add design handoff"`.
4. Make sure Node 26, Docker and git (with your name and email set) are installed.
5. Open Claude Code in the repo folder and paste `prompts/01-foundation.md`.
6. After each milestone, test it, then commit and push yourself, and paste the next prompt.

## Run

Needs Docker, Node 26 and pnpm 11.

```sh
cp .env.example .env        # then set APP_URL and SESSION_SECRET
docker compose up -d --build
```

Open `APP_URL`. It must match the address in the browser exactly, otherwise every form is rejected.

### Develop

```sh
pnpm install
docker compose up -d --wait postgres
pnpm db:migrate && pnpm db:seed   # demo / password123
pnpm dev
```

`pnpm dev`, `pnpm start` and the `app` container all use port 3000, so run one at a time.

### Check

```sh
pnpm test:db:up
pnpm verify      # lint, typecheck, colours, tests, build
pnpm test:e2e    # first time: pnpm exec playwright install chromium-headless-shell
```
