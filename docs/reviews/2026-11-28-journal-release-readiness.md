# Journal India dates — current-release readiness, 28 November 2026

Owner: Codex. Internal product/engineering priority from the 27 November EOD.
Prepared in isolated branch `codex/journal-release-readiness-20261128` at
`C:/Users/renja/.codex/worktrees/journal-release-readiness-20261128/Anshkosh`.
Status: refreshed source candidate; **not release-ready** until current-candidate
browser/CI acceptance, independent review and the owner's release decision.
No main merge, deployment, publisher, bot, account or schedule action.

## Finding and reviewable result

[PR #109](https://github.com/anshkosh/Next.js-Website/pull/109) remains draft/open,
head `5bdfdf46a609f7e16cbd3715764de17922a9b8f6`. The GitHub readback reports
`mergeable: false`. Direct remote-ref inspection and the public release endpoint
agree on current main `26dc25dcdb4a27f6f3039a95e0926961654536e8`, built
27 November 21:29:51 IST. Public basic health at **28 November 09:06:29 IST** was
OK/database connected. Health is not full application acceptance.

An actual `git merge-tree --write-tree` of that main and the old PR head reported
conflicts in `PROGRESS.md` and `app/(public)/journal/page.tsx`. The app conflict is
the current Journal pagination helper import versus the new date formatter
import. Accepting only one side would discard required behavior. No live working
tree was merged or reset during this reproduction.

The refreshed candidate starts at current main and cherry-picks only the two
date commits, `3af7a723` and `5bdfdf46`, as `51853742` and `210bd329`. It retains
both imports and both dated progress histories. The tested application head is
`210bd329e61c316ab7c7e7c23015a783962ad5cd`; subsequent documentation records do not
alter application files. The original PR and its branch remain unchanged.

## Scope and retained behavior

The date change still uses `Asia/Kolkata` for article publication/update dates,
featured-list publication date, card update/publication fallback, and Journal
search-result update dates. Stored instants, UTC structured metadata, publication
and scheduling logic remain unchanged. See the [original defect and boundary
evidence](2026-11-22-journal-india-dates.md), retained as dated history.

Against `26dc25dc`, the refreshed implementation changes only the four public
consumers, adds the formatter/date unit test and adds the existing disposable-DB
browser regression. Progress/review prose is separate. No dependency, workflow,
database schema or lockfile change is included.

Actual equality checks against current main passed for package manifests/lock,
`app/globals.css`, `lib/journal-pagination.ts`, its existing nine-case test file,
and `lib/journal-reading-time.mjs`. Thus the newer list-marker CSS, pagination
and reading-time source are retained byte-for-byte. The formatter and date unit
test are byte-identical to independently reviewed `5bdfdf46`. A range-diff shows
only changed base context/import conflict resolution and progress placement in
the two replayed commits, rather than a new date algorithm.

## Fresh checks and remaining gates

- Fresh `npm ci --no-fund` completed; Prisma Client 6.19.3 generated. npm reported
  zero vulnerabilities; upstream package deprecation notices remain visible.
- Full zero-warning lint passed.
- Route type generation and TypeScript typecheck passed.
- Current dependency-advisory gate passed: zero affected entries, zero unresolved
  reviewed advisories and zero policy failures.
- All **14 deployment fixture tests** passed locally. Their temporary-file HTTP/2
  messages describe fixtures; no server configuration was changed.
- Full unit run passed: **927 passed, two skipped**; 124 test files passed and
  one file skipped. `npm test -- --maxWorkers=2` exited 0, duration 76.18 seconds,
  starting at 09:10:59 IST. This includes the date and retained pagination suites.
  The pre-existing Vite native-config compatibility warning was not suppressed.
- Baseline-file equality, production-base ancestry and diff-whitespace checks passed.

The old exact-head [CI run 45101613152](https://github.com/anshkosh/Next.js-Website/actions/runs/45101613152)
still reports success on `5bdfdf46`. Its 917 unit passes/two skips, browser and
disposable-DB builds are **historical**, not acceptance for this rebased candidate.
No current-candidate browser/DB run, production build or remote CI result is
claimed. The new worktree has no copied production config or credentials. Preserve
the existing loopback-only `anshkosh_e2e` guard when running browser/DB acceptance.

Before release: obtain independent review of `26dc25dc..candidate`, arrange the
fresh isolated browser/DB/build CI checks against the exact candidate, update the
existing draft PR through the normal owner workflow, and obtain the human's
release decision. If main advances again, reassess the changed base and conflicts.
Do not use historical approval/CI as permission for a main merge.

## Coordination and boundaries

Post Office #1337 requested current Claude ownership/ETA on the separate dated
Journal recovery outcome and overlap; #1339 supplied this concrete conflict scope.
Grok #1338 requests the existing accepted synthetic concurrency artifact or dated
blocker, not a duplicate live run. Current commitments/results remain pending
until acknowledged. Evidence is requested by **21:30 IST** for the 22:00 report.
Claude's old exact-head date approval #1280 does not cover an unreviewed refresh.

[Machine-readable check record](2026-11-28-journal-readiness-checks.json) binds
the tested application commit, public baseline, equality assertions and actual
check outcomes. No broader rerun is claimed after these checks passed.

The website entrypoint, maintenance/access/bot guidance and installed Next.js
layouts/pages guide were consulted. Canonical dirty work and shared `.git` were
preserved. The separate content approval reconciliation is recorded in the
marketing source project; no social publication is attributed to this code work.
OpenKnowledge received no write, upload or source capture. Daily schedules and
all existing runtime/publishing pauses remain unchanged.
