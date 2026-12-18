---
name: write-issue
description: Draft a GitHub issue for Wanwan (feature, bug, chore or security/privacy finding) in the project's house format. Use when asked to write, create or split an issue. Drafts first; never runs `gh issue create` until the owner says so.
---

# Write an issue

Write in simple English. Titles are imperative and short, no prefix ("Invite friends with a link or QR code and join a group").

## Process
1. Read what the issue is about: `docs/SPEC.md` (the relevant section), `docs/SCREENS.md`, `design/screens/*.html`, and the open issues (`gh issue list`) so you do not duplicate or contradict one.
2. If the spec is silent or contradicts a screen, ask the owner (AskUserQuestion). Do not guess.
3. Pick the type, fill its template below, delete empty sections.
4. Show the draft in chat (title, labels, milestone, body). **Stop.** Run `gh issue create` only after the owner says to. Add `--body-file` from the scratchpad, never inline a long body.

## Labels and milestone
- Type: `enhancement`, `bug`, `tech debt`, `security`. Priority: `priority: high|medium|low`. Area: `area: groups|auth|calendar|...` (check `gh label list`). Milestone is the current one (`gh api repos/:owner/:repo/milestones`).

## Feature
```
## User story
As a <role>, I want <goal>, so that <reason>.

## Context
Screens: `Name.html`. Spec: <section and the rule that matters>.

## Design
Table of screenshots, one column per screen. Note where a screen differs from the spec and which one wins.

## Scope
- API routes and pages, one line each

## Out of scope
What belongs to another issue or milestone, with the issue number.

## Acceptance criteria and examples
- [ ] **Given** <state>, **when** <action>, **then** <result>   (concrete names and numbers, not "a user")
- [ ] Privacy, limit and error cases each get their own line

## Technical notes
Locks, indexes, new dependencies, env vars, things easy to get wrong.

## Tests
Service tests, privacy tests, e2e flow.

## Dependencies
Depends on #N. Stacked on <PR>: merge that first.
```

## Bug
```
## What happens
## What should happen
## Steps to reproduce
Exact steps, user, data. Mark how often it happens.
## Cause
Known or suspected, with `file:line`. Say which it is.
## Fix and test
Smallest fix, plus the test that fails today and would have caught it.
```

## Chore / refactor / tech debt
```
## Why
The cost of leaving it (bugs, slow work, a rule in CLAUDE.md it breaks).
## Scope and out of scope
## Done when
Something measurable (lint passes, file under the size limit, `pnpm check:dupes` clean).
```

## Security / privacy finding
First run `gh repo view --json isPrivate`. If the repo is public, do not post exploit detail in an issue: tell the owner and suggest a GitHub private security advisory, or an issue with only the impact and no steps. If the repo is private, use the Bug template and add:
```
## Who can see or do what
The exact leak: which user, which row, which request.
## Proof
A failing test name or a short description. No working exploit, no real personal data.
```
Always `security` plus `priority: high`. Keep the title free of exploit detail.

## Quality bar
- Every acceptance criterion can be checked by someone who did not write it.
- Privacy rules from `CLAUDE.md` (Busy, Hidden, private = 404, membership) appear as criteria whenever the feature touches shared data.
- No scope creep: if the spec does not list it, it goes under Out of scope or is asked about.
- Do not paste hex colours or secrets. Link design with screenshots, not code.
