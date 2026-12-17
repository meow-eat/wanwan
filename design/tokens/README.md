# Wanwan colour tokens

Every colour has a name. Hex values live in ONE file: `design/tokens.json`.

## Setup
1. Copy `tokens.json` to `design/tokens.json` and the two scripts to `scripts/`.
2. Add to package.json:
   "gen:tokens": "node scripts/gen-tokens.mjs design/tokens.json",
   "check:colors": "node scripts/check-no-hex.mjs .",
   "prebuild": "pnpm gen:tokens && pnpm check:colors"
3. In your global CSS (Tailwind 4): `@import "tailwindcss"; @import "./theme.css";`
4. Run `pnpm gen:tokens`. Commit the generated `src/styles/theme.css` and `src/lib/tokens.ts`.
5. Add `pnpm check:colors` to CI and to a pre-commit hook.

## Use
- Classes: `bg-bg`, `bg-surface`, `text-text-muted`, `border-border`, `bg-primary text-on-primary`, `text-danger`.
- Tailwind's default colours are removed (`--color-*: initial`), so `bg-red-500`, `text-white` or `bg-[#fff]` do not work. That is on purpose.
- Where a class can't be used (web manifest, QR code, email HTML, push icon): `import { color } from "@/lib/tokens"` then `color("primary")`.
- To change a colour: edit tokens.json, run `pnpm gen:tokens`. Never edit the generated files.
