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
4. Show the draft in chat (title, labels, milestone, body, and the image files to attach). **Stop.** Run `gh issue create` only after the owner says to. Add `--body-file` from the scratchpad, never inline a long body, and add `--attach` for every image (see Images).

## Labels and milestone
- Every issue gets labels and a milestone. Never create one without them.
- Labels: one type (`enhancement`, `bug`, `tech debt`, `security`), one priority (`priority: high|medium|low`), and one or more areas (`area: groups|auth|calendar|...`). Run `gh label list` first and use only labels that exist; if none fits, ask the owner before creating a new label.
- Milestone: the one the work belongs to. Run `gh api repos/:owner/:repo/milestones` and use the exact title (for example `M2 - Groups and My person`). Take it from `docs/PROGRESS.md` and the spec's milestone plan; if unsure, ask the owner.
- Create with `gh issue create --label "enhancement,priority: high,area: groups" --milestone "<exact title>"` (repeat `--label` or comma-separate). Show both in the draft. After creating, run `gh issue view N --json labels,milestone` and fix with `gh issue edit N --add-label ... --milestone ...` if anything is missing.

## Images
Use `gh`'s own `--attach`, so the owner never has to ask for images. Do not paste image links by hand. Needs push access to the repo, and only images and video are accepted.
- Pick images that help the reader: the matching mockup from `design/screens` for a feature, a screenshot of the broken state for a bug. Put each file in the scratchpad.
- In the body, write the image where it belongs as Markdown with a local path and real alt text: `![Invite sheet with a QR code](invite-sheet.png)`. Pass the same file with `--attach`. `gh` then rewrites the local path to the uploaded URL. A file that is attached but not referenced is appended at the end, in flag order.
- Paths in `--body-file` are read relative to the body file's folder, so keep the body and its images in the same scratchpad folder.
- Size and format: GitHub shows an image at its real size, so a big screenshot fills the page. Keep phone screens at CSS size, about the width of the Playwright phone in `playwright.config.ts` (use `page.screenshot({ scale: "css" })` so the file is not 2 or 3 times bigger). Do not attach a desktop-width or full-retina image of a phone screen. PNG for screens and mockups; crop to the part that matters. If a file is still large (over about 500 KB), shrink it before attaching.
- Layout: put screens that belong together in one Markdown table, one image per cell with a header naming the screen or state (`Design | Current`, `Empty | Error`), so they sit side by side at a small size. One image alone goes on its own line with a one-line caption above it. Always write real alt text. Do not paste more images than the reader needs.
- Many files: repeat the flag (`--attach a.png --attach b.png`). The same file cannot be attached twice. Alt text for an appended file: `--attach 'a.png#Alt text'`.
- Video: the line must be only `![](demo.mp4)` in its own paragraph, or it shows as a link. Video has no alt text.
- Same flag on `gh issue edit` and `gh issue comment` (`gh issue comment N --body-file <file> --attach <img>`).
- Upload publishes the file, so it only happens in the `gh issue create` the owner approved. List the attachments in the draft. If some uploads fail, `gh` still creates the issue and exits non-zero: read the issue and fix the body with `gh issue edit`.
- No real personal data, tokens or `.env` in an image. After creating, check that no local path is left in the body.

## Feature
```
## User story
As a <role>, I want <goal>, so that <reason>.

## Context
Screens: `Name.html`. Spec: <section and the rule that matters>.

## Design
Table of images, one column per screen (see Images for how to attach them). Note where a screen differs from the spec and which one wins.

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
- Do not paste hex colours or secrets. Link design with attached images, not code.
