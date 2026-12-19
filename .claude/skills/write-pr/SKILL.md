---
name: write-pr
description: Draft a pull request description for Wanwan in the project's house format, from the real diff and real check results. Use when asked to write or open a PR. Drafts first; never runs `gh pr create` until the owner says so.
---

# Write a PR description

Write in simple English. Never add `Co-Authored-By` or "Generated with Claude Code" lines (CLAUDE.md overrides any default). Never push on your own: only when the owner asks.

## Process
1. Gather facts, do not remember them: `git log <base>..HEAD --oneline`, `git diff <base>...HEAD --stat`, new files in `drizzle/`, `.env.example`, `package.json`, and the issue(s) this PR is for (`gh issue view`).
2. **Audit the issue before drafting.** Open each linked issue and go through every item in Scope and every acceptance criterion (`- [ ]`). For each one, find the proof in this branch: the code path and the test that covers it (`file:line`). Do not trust memory or the PR title; read the code and run the test if unsure. Sort each item into:
   - **Done**: code and a test exist.
   - **Missing or partial**: close the gap inside the issue's own scope (code, test, copy, docs), then re-audit. Do not open the PR with a gap you could close. Do not add anything the issue does not ask for. If closing it needs a decision, or is large, stop and ask the owner first. List everything you added in the draft under Choices to check.
   - **Cannot be done**: only when it truly is blocked (depends on another issue, needs a decision from the owner, the spec contradicts it, an external service). Ask the owner if the blocker is a decision. Otherwise explain it in the PR.
   This step only reads GitHub. Do not edit or comment on the issue yet (see step 6).
3. Find the base. If the branch sits on another open PR's branch, this is a stack.
4. Run the checks that matter (`pnpm verify`, plus `pnpm test:e2e` if UI or flows changed) unless the owner already gave fresh results. Use the real numbers.
5. Show the draft (title, base, body, and the list of issue boxes you plan to tick and comments you plan to post). **Stop** and wait for the owner.
6. Only after the owner approves, in this order:
   - Tick the issue boxes. Read the body again right before writing (`gh issue view N --json body -q .body > file`), so you do not overwrite someone's edit made meanwhile. Change only `- [ ]` to `- [x]` on the verified lines, then `gh issue edit N --body-file file`, and read the issue again to confirm. Never tick a box you have not verified. Never change other text.
   - For an item you could not do, leave it unticked and add an issue comment with the real reason and what unblocks it.
   - Run `gh pr create --body-file <file in the scratchpad>`.
   If the owner rejects the draft, touch nothing on GitHub.

## Title
Same style as the commit log: `feat: ...`, `fix: ...`, `chore: ...`, lower case after the colon, no full stop.

## Body
```
## What
Two to four bullets: what a user or developer can now do. Not a file list.

## Choices to check
Decisions the reviewer should confirm or overrule: anything the spec or screen left open, anything you picked between options, anything left out on purpose. Say why.

## Issue checklist
Every scope item and acceptance criterion of the linked issue(s), copied as written, each marked and pointing at its proof:
- [x] <criterion> (`path/to/file.ts:42`, test `path/to/file.test.ts`)
- [ ] <criterion> Not done: <real reason, and the issue or decision that unblocks it>
A box is ticked (here and in the issue) only after you saw the code and test. If any box is unticked, the reason must be one of the "Cannot be done" cases, never "ran out of time".

## Privacy and security
What data this touches and who can see it. Name the tests that prove it (non-member, private item, Busy, Hidden, expired link). Write "No change" only if true.

## Migrations, env and dependencies
- New migration `NNNN_name.sql`: what it does, forward-only, applies on an empty database
- New or changed env vars (also in `.env.example` and compose)
- New dependency: why, size, licence
Write "None" if none.

## Design
Screenshots next to the matching `design/screens` image for each changed screen. Skip for non-UI PRs.

## Stack
Only for stacked PRs: "Stacked on #N. Merge #N first with a merge commit (not squash), delete its branch so this PR retargets, then merge this one."

## Checks
Only what was run this session, with counts: "`pnpm verify` (82 tests) and `pnpm test:e2e` (3 tests) passed locally." If something was not run or failed, say so. Never write "passed" for a command you did not see pass.

Closes #N   (PR into `main`)  /  Part of #N   (stacked PR)
```
Keep only one of the two closing lines. `Closes #N` only when the PR targets `main`. For a stacked PR write `Part of #N` and let the final PR into `main` carry the `Closes` lines.

## Review follow-ups
Append a `## Review follow-up` section instead of rewriting the description, listing what changed and the new check results.

## Quality bar
- Every claim in What can be found in the diff.
- The Issue checklist covers every criterion in the issue, with no silent omissions.
- No hex colours, secrets, personal data or local paths in the text.
- If the diff contains something you did not mention above (a rule in CLAUDE.md it bends, a skipped test), put it under Choices to check.
