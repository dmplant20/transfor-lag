# Hermes Validation Engine — Architecture

## Goal

Be the **first safety layer**: given a proposed change, decide whether it is
safe to implement — *before* any code is written or run. The engine is an
**analyzer**, not an executor. It reads a proposal + the existing codebase and
returns a report. It changes nothing.

## Data flow

```
        change-request.json                 repository (read-only)
                 │                                   │
                 ▼                                   ▼
        ┌──────────────────┐              ┌────────────────────────┐
        │  validate(req)   │◀────────────▶│  buildContext(repo)    │
        │ validation-engine│  context     │  lib/codebase.js        │
        └────────┬─────────┘              │  (list/read/grep only)  │
                 │  runs, in order        └────────────────────────┘
                 ▼
   ┌─────────────────────────────┐
   │ 11 checks/*.js              │  each -> { status, findings,
   │ (pure functions)           │           evidence, recommendations }
   └────────────┬────────────────┘
                │  aggregate (worst severity wins)
                ▼
        report { verdict, summary, results }
                │
                ▼
      cli.js  →  text or JSON  +  exit code
```

## Components

| File | Responsibility |
|------|----------------|
| `validation-engine.js` | Orchestrates checks, aggregates the verdict, formats reports. Public API: `validate()`, `formatReport()`. |
| `checks/index.js` | Ordered registry of the 11 checks. |
| `checks/*.js` | One pure function per check. Signature `run(request, context) → finding`. |
| `checks/_finding.js` | Status vocabulary (`pass`/`warn`/`block`), severity ranking, normalization, fail-safe defaults. |
| `lib/codebase.js` | Read-only repository snapshot: `list`, `exists`, `read`, `grep`. **No writes.** |
| `cli.js` | Thin command-line wrapper with meaningful exit codes. |
| `schema/change-request.schema.json` | The input contract (JSON Schema draft-07). |
| `examples/` | One APPROVED and one BLOCKED sample. |
| `test/validation-engine.test.js` | Zero-dependency assertion runner. |

## The check contract

Each check module exports:

```js
module.exports = {
  id: 'kebab-case-id',
  name: 'Human name',
  rule: 'One-line statement of the rule it enforces.',
  run(request, context) {
    return {
      status: 'pass' | 'warn' | 'block',
      findings: string[],         // what was concluded
      evidence: string[],         // facts backing the conclusion
      recommendations: string[],  // how to clear a warn/block
    };
  },
};
```

Rules of the contract:

1. **Pure & side-effect-free.** A check may read via `context` but must never
   write, delete, network, or execute.
2. **Fail-safe.** Missing/ambiguous required input → `block`, never `pass`.
   An unknown status is coerced to `block`. A thrown check becomes a `block`.
3. **Explainable.** Every non-pass status carries at least one `finding` and,
   where possible, a `recommendation` to clear it.

## Verdict aggregation

Severity ranks `pass(0) < warn(1) < block(2)`. The report verdict is the worst
status across all checks:

- any `block` → **BLOCKED**
- else any `warn` → **NEEDS_REVIEW**
- else → **APPROVED**

This means a single unanswered mandatory question is enough to stop a change —
by design.

## Mapping to the six operating rules

| Operating rule | Enforced by |
|----------------|-------------|
| Do not modify production data | `data-impact` (hard block) |
| Do not create new DB tables without approval | `existing-db-table` (hard block unless `approvals.newDatabaseTables`) |
| Do not create new APIs without approval | `api-impact` (hard block unless `approvals.newApis`) |
| Do not remove existing functions | expressed via `targets.delete` / declared removals; engine removes nothing itself |
| Do not deploy | `deployment-risk` (hard block on `deployNow`) |
| Only analyze and propose | the engine is analyzer-only by construction |

## Extending

To add a check:

1. Create `checks/my-check.js` following the contract above.
2. Register it in `checks/index.js` (position implies report order).
3. Add fields to `schema/change-request.schema.json` if it needs new inputs.
4. Add a case to `test/validation-engine.test.js`.

No wiring in the engine core is required — it iterates the registry.

## Deliberate non-goals (v0.1)

- No network calls, no live cost/billing API lookups (costs are *declared*).
- No AST-level static analysis; overlap detection is keyword `grep`, treated as
  a hint (`warn`), never an auto-approve.
- No persistence of reports (the CLI prints; callers decide what to store).
- No enforcement hook into CI/commits yet — that is a deliberate later layer, so
  this engine stays a pure, testable analyzer first.
