// Fails if any source file contains a raw colour value. Run in CI and as a pre-commit hook.
// Allowed: design/tokens.json (the source), and the two generated files.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = process.argv[2] ?? ".";
const SCAN = ["src", "app", "public", "emails"];
const SKIP_DIRS = new Set(["node_modules", ".next", ".git", "dist", "coverage"]);
const SKIP_FILES = new Set(["src/styles/theme.css", "src/lib/tokens.ts"]);
const EXT = /\.(ts|tsx|js|jsx|mjs|css|html|svg|json|md|mdx)$/;

// #RGB, #RRGGBB, #RRGGBBAA | rgb()/rgba()/hsl()/hsla()/oklch()/color() | Tailwind arbitrary colour values
const PATTERNS = [
  [/#[0-9a-fA-F]{3,8}\b/, "hex colour"],
  [/\b(?:(?:rgb|rgba|hsl|hsla|oklch|oklab|lab|lch)\(|color\((?!["']))/, "colour function"],
];

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    if (SKIP_DIRS.has(name)) continue;
    const p = join(dir, name);
    const s = statSync(p);
    if (s.isDirectory()) yield* walk(p);
    else if (EXT.test(name)) yield p;
  }
}

let bad = 0;
for (const top of SCAN) {
  let dir;
  try {
    dir = join(ROOT, top);
    statSync(dir);
  } catch {
    continue;
  }
  for (const file of walk(dir)) {
    const rel = relative(ROOT, file).replaceAll("\\", "/");
    if (SKIP_FILES.has(rel)) continue;
    readFileSync(file, "utf8")
      .split("\n")
      .forEach((line, i) => {
        for (const [re, label] of PATTERNS) {
          if (re.test(line)) {
            console.error(`${rel}:${i + 1}  ${label}: ${line.trim().slice(0, 100)}`);
            bad++;
          }
        }
      });
  }
}
if (bad) {
  console.error(
    `\n${bad} raw colour value(s) found. Use a named token (class like bg-primary, or color("primary") from src/lib/tokens.ts).`,
  );
  process.exit(1);
}
console.log("OK: no raw colour values.");
