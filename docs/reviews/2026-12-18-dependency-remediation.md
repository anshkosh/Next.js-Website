# Dependency remediation candidate — 18 December 2026

Owner: Codex. Local candidate on `codex/dependency-remediation-20261218`, based
on freshly verified remote main `26dc25dcdb4a27f6f3039a95e0926961654536e8`.
Reuses the owned isolated checkout `pr109-validation-20261217/Anshkosh`; the
original validation branch is preserved. No Journal date changes are included.
No push, merge, production deployment or installed bot/runtime change.

## Problem and change

17 December's unchanged main/PR109 lockfile produced21 affected package entries
(2 critical),7 unreviewed advisory IDs and9 policy failures. This candidate updates
the four affected dependency families without changing Next16.4.5, application
logic, schema, workflows or dependency policy. No exceptions are added.

| Family | Candidate resolution | Reason |
| --- | --- | --- |
| minimatch | Existing global override11.0.1 becomes11.0.17 | Same-major patch covers compile-time and escaping advisories. |
| cross-spawn | Exact override7.1.2 | Covers all three reported Windows command/argument advisories. |
| Vite | Exact override8.3.8 | Patched8.3 line, compatible with existing Vitest range. |
| semver | Major-scoped overrides6.3.2 and7.8.6 | Preserve consumers' major families while fixing range-parsing advisory. |

Upstream reviewed sources: [minimatch compilation](https://github.com/advisories/GHSA-cf2h-pxjq-68xw),
[minimatch escaping](https://github.com/advisories/GHSA-c859-jr93-m5j4),
[semver range parsing](https://github.com/advisories/GHSA-rfgr-cjwv-66j6),
[cross-spawn batch commands](https://github.com/advisories/GHSA-ghv9-86vm-4v8m),
[cross-spawn arguments](https://github.com/advisories/GHSA-m6qr-m48x-3xhh),
[cross-spawn command detection](https://github.com/advisories/GHSA-w3gc-668g-rf8f),
[Vite development server](https://github.com/advisories/GHSA-p4f5-76q4-ffq7).
Published npm registry versions were checked before resolution.

The lockfile also changes transitive dependencies, platform bindings, hoisting and
metadata. Forty-one package paths have version/add/remove changes; the complete
delta is in checks evidence. Vite8.3.8 requires newer Rolldown/PostCSS ranges;
minimatch requires the updated nonrecursive-glob helper. Semver7 is now hoisted
and semver6 consumers resolve nested6.3.2 copies. This is not described as four
isolated lock-entry edits. `npm ls` for all four families succeeds without invalid
resolution errors. Review must include the closure/optional-platform additions.

A first `npm update --package-lock-only` attempt hit an npm10.9.8 Arborist
`edgesOut` error. The candidate was resolved with explicit overrides and normal
`npm install --package-lock-only --ignore-scripts`, then tested through `npm ci`.
No manual lockfile fabrication, automatic audit fix or forced framework upgrade.

## Actual checks and remaining release requirements

[Machine-readable checks](2026-12-18-dependency-checks.json) bind final manifest/
lockfile hashes, commands, timestamps, outputs and log hashes. Logs remain in
the sibling `evidence-20261218/` directory outside the application checkout.

The isolated environment uses Node22.23.2/npm10.9.8, allowlisted OS path/profile/
temp variables, empty per-run npm user/global config, CI/UTC and telemetry off.
No app `.env` or inherited database credentials were loaded. Migration-tree files
use exact LF Git blobs for existing checksum tests and original checkout bytes
are restored afterward, with both hashes checked. No migration content edits.

Final results are recorded in the checks sidecar. The fresh dependency gate
reports **0 affected package entries,0 accepted exceptions,0 policy failures**.
This is a timestamped audit result, not a general security guarantee.

Full disposable PostgreSQL invariants, production-mode test builds and browser
groups remain pending. This candidate is based on main and excludes PR109's
four new date tests; its unit total must not be compared as if those tests ran.
Independent exact-candidate review is required before treating the source fix as
reviewed. Any integration into PR109 needs its own refreshed diff and checks.
No release decision is requested while those requirements remain outstanding.

## Source-based production assessment

`deploy/automatic-deploy.mjs:135–137` explicitly installs with `--include=dev`
and runs unit tests before building at141. Therefore tooling dependencies can be
present in the deployed release tree; a dev label does not prove absence.
`ecosystem.config.js:24–25` starts Next on loopback, not a Vite development server.
Cross-spawn's reported conditions concern Windows command arguments, while the
deployment pipeline is Linux. These source observations narrow the exposure
questions; they do not inspect the live installed tree or establish exploitable
production paths. No production query or exploit probe was performed.

## Coordination and next action

Claude independent source-review availability requested in Post Office #1674;
acceptance and final review status are recorded separately from this request.
Grok's actual wrong-owner decline #1527 remains a dependency, without repeat
wakeups. Codex owns product/engineering, integration and remaining checks.

Existing Codex EOD owns tonight's RQT05 artifact readback: target18Dec21:33 IST,
tolerance18Dec09:33–19Dec09:33 plus target-age requirement. No expected snapshot
is claimed as captured. No collector, browser retry, queue/publisher, account,
profile, wiki or schedule change; no new timer. Dated evidence is available for
the21:30/22:00 reporting cadence. Current OpenKnowledge pages were read via MCP;
the explicit owner override keeps them read-only.
