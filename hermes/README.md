# Hermes Validation Engine

The **first safety layer** of DMC AI OS. Before *any* implementation, Hermes
evaluates a proposed change against 11 mandatory safety checks and returns a
structured verdict. It **only analyzes and proposes** — it performs no data
mutation, calls no external service, creates nothing in production, and never
deploys.

> Scope note: this initial version is a self-contained, dependency-free Node.js
> module living under `hermes/`. It is **purely additive** — it does not touch
> the existing translator app (`index.html`) in this repository.

## Why

Every change carries risk. Hermes forces a change to *declare* its risk profile
up front, then blocks anything that violates a hard safety rule or leaves a
required question unanswered. The engine is **conservative and fail-safe**: if a
required input is missing, it defaults to **BLOCK**, never to "safe".

## The 11 checks

| # | Check | What it enforces |
|---|-------|------------------|
| 1 | Existing functionality | Don't rebuild capabilities that already exist |
| 2 | Existing API | Reuse existing endpoints before inventing new ones |
| 3 | Existing database table | Reuse tables; **new tables need approval** |
| 4 | Cost increase | Declare cost deltas; material increases need sign-off |
| 5 | Data impact | **Never modify production data**; declare all mutations |
| 6 | API impact | **New APIs need approval**; no silent breaking changes |
| 7 | Integration risk | Understand blast radius on shared surfaces |
| 8 | Backup status | A verified restore point must exist |
| 9 | Rollback possibility | Every change must be reversible |
| 10 | Test plan | A change isn't done until it's verifiable |
| 11 | Deployment risk | **Analyze and propose only — do not deploy** |

## Hard rules (always BLOCK)

- Modify production data → **blocked**
- New database table without `approvals.newDatabaseTables: true` → **blocked**
- New API without `approvals.newApis: true` → **blocked**
- No rollback path → **blocked**
- Request to deploy now (`deployment.deployNow: true`) → **blocked**
- Removing existing functions is expressed as `targets.delete` / declared
  removals and is surfaced for review; this engine itself removes nothing.

## Verdicts

- **APPROVED** — all 11 checks pass; safe to implement as proposed.
- **NEEDS_REVIEW** — at least one warning; proceed only with human sign-off.
- **BLOCKED** — at least one blocker; must not proceed until resolved.

## Usage

```bash
# Human-readable safety report
node hermes/cli.js hermes/examples/sample-change-request.json

# Machine-readable JSON
node hermes/cli.js --json hermes/examples/sample-change-request.json

# Run the test suite (no dependencies required)
node hermes/test/validation-engine.test.js
```

Exit codes: `0` APPROVED · `1` NEEDS_REVIEW · `2` BLOCKED · `3` usage error.

### As a library

```js
const { validate, formatReport } = require('./hermes/validation-engine');
const report = validate(changeRequest);       // { verdict, summary, results }
console.log(formatReport(report));
```

## The change request contract

A proposal is a JSON object described by
[`schema/change-request.schema.json`](schema/change-request.schema.json). See
[`examples/sample-change-request.json`](examples/sample-change-request.json) for
an APPROVED example and
[`examples/blocked-change-request.json`](examples/blocked-change-request.json)
for a BLOCKED one.

## Design & extension

See [`ARCHITECTURE.md`](ARCHITECTURE.md) for how checks are structured and how to
add one.

---

_Derived from the DMC AI OS Hermes spec (11 checks + 6 rules). If the canonical
Obsidian architecture docs differ, this module should be reconciled against
them._
