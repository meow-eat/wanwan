import next from "eslint-config-next/core-web-vitals";
import simpleImportSort from "eslint-plugin-simple-import-sort";
import unicorn from "eslint-plugin-unicorn";
import tseslint from "typescript-eslint";

const config = [
  {
    ignores: [
      ".next/**",
      "dist/**",
      "coverage/**",
      "design/**",
      "next-env.d.ts",
      "test-results/**",
      "playwright-report/**",
    ],
  },
  ...next,
  ...tseslint.configs.recommended,
  {
    rules: {
      "no-console": "error",
      "@typescript-eslint/no-explicit-any": "error",
    },
  },
  { files: ["scripts/*.mjs"], rules: { "no-console": "off" } },

  // Maintainability rules (see "Code quality rules" in CLAUDE.md). Start as "warn" so the existing
  // code can be cleaned up step by step; switch to "error" once `pnpm lint` shows no warnings.
  {
    plugins: { "simple-import-sort": simpleImportSort, unicorn },
    rules: {
      // Imports in one fixed order, so diffs stay small. Auto-fixed by `eslint --fix`.
      "simple-import-sort/imports": "error",
      "simple-import-sort/exports": "error",
      // One naming style for files: `kebab-case.ts`, or `PascalCase.tsx` for components.
      "unicorn/filename-case": ["error", { cases: { kebabCase: true, pascalCase: true } }],
      // Size and complexity: the "split above ~150 lines" rule, now checked by a tool.
      "max-lines": ["warn", { max: 300, skipBlankLines: true, skipComments: true }],
      "max-lines-per-function": ["warn", { max: 80, skipBlankLines: true, skipComments: true }],
      complexity: ["warn", 10],
      // Config is read through `env()` (validated once), never straight from `process.env`.
      "no-restricted-properties": [
        "warn",
        {
          object: "process",
          property: "env",
          message: "Read config through env() from @/lib/env.",
        },
      ],
    },
  },
  // React components are mostly markup, so they get a longer limit than plain functions.
  {
    files: ["**/*.tsx"],
    rules: { "max-lines-per-function": ["warn", { max: 150, skipBlankLines: true }] },
  },
  // Tests wrap many cases in one `describe`, and the schema is one long list of tables.
  {
    files: ["**/*.test.ts", "e2e/**", "src/db/schema.ts"],
    rules: { "max-lines": "off", "max-lines-per-function": "off" },
  },
  // The few places that are allowed to read `process.env` directly.
  {
    files: [
      "src/lib/env.ts",
      "src/lib/logger.ts",
      "src/instrumentation.ts",
      "src/test/**",
      "scripts/**",
      "*.config.{ts,mjs}",
    ],
    rules: { "no-restricted-properties": "off" },
  },
];

export default config;
