'use strict';

/**
 * Hermes Validation Engine — the first safety layer of DMC AI OS.
 *
 * Purpose: BEFORE any implementation, evaluate a proposed change against the 11
 * mandatory safety checks and return a structured report with an overall
 * verdict. The engine ONLY analyzes and proposes — it performs no mutation,
 * calls no external service, and never deploys.
 *
 * Verdict aggregation (conservative / fail-safe):
 *   - any BLOCK  -> "BLOCKED"       (must not proceed)
 *   - any WARN   -> "NEEDS_REVIEW"  (proceed only with human sign-off)
 *   - all PASS   -> "APPROVED"      (safe to implement as proposed)
 */

const path = require('path');
const checks = require('./checks');
const { STATUS, SEVERITY, normalize } = require('./checks/_finding');
const { buildContext } = require('./lib/codebase');

const VERDICT = Object.freeze({
  APPROVED: 'APPROVED',
  NEEDS_REVIEW: 'NEEDS_REVIEW',
  BLOCKED: 'BLOCKED',
});

/**
 * Validate a change request.
 * @param {object} request  a Change Request (see schema/change-request.schema.json)
 * @param {object} [options]
 * @param {string} [options.repoRoot] repo to analyze (default: this repo's root)
 * @param {object} [options.context] pre-built codebase context (mainly for tests)
 * @returns {object} validation report
 */
function validate(request, options = {}) {
  if (!request || typeof request !== 'object') {
    throw new TypeError('validate(request): request must be an object');
  }
  const context = options.context || buildContext(options.repoRoot || path.join(__dirname, '..'));

  const results = checks.map((check) => runCheck(check, request, context));
  const verdict = deriveVerdict(results);

  return {
    engine: 'hermes-validation-engine',
    version: '0.1.0',
    generatedFor: {
      id: request.id || null,
      title: request.title || null,
    },
    verdict,
    summary: summarize(results),
    results,
  };
}

/** Run one check with fail-safe error handling (a thrown check => BLOCK). */
function runCheck(check, request, context) {
  let raw;
  try {
    raw = check.run(request, context);
  } catch (err) {
    raw = {
      status: STATUS.BLOCK,
      findings: [`Check threw an error and is treated as BLOCK: ${err && err.message}`],
    };
  }
  return Object.assign({ id: check.id, name: check.name, rule: check.rule }, normalize(raw));
}

/** Highest severity across all results decides the verdict. */
function deriveVerdict(results) {
  let worst = STATUS.PASS;
  for (const r of results) {
    if (SEVERITY[r.status] > SEVERITY[worst]) worst = r.status;
  }
  if (worst === STATUS.BLOCK) return VERDICT.BLOCKED;
  if (worst === STATUS.WARN) return VERDICT.NEEDS_REVIEW;
  return VERDICT.APPROVED;
}

function summarize(results) {
  const counts = { pass: 0, warn: 0, block: 0 };
  for (const r of results) counts[r.status]++;
  return {
    total: results.length,
    pass: counts.pass,
    warn: counts.warn,
    block: counts.block,
    blockers: results.filter((r) => r.status === STATUS.BLOCK).map((r) => r.name),
    warnings: results.filter((r) => r.status === STATUS.WARN).map((r) => r.name),
  };
}

/** Render a report as human-readable text (used by the CLI). */
function formatReport(report) {
  const icon = { pass: '✅', warn: '⚠️ ', block: '⛔' };
  const lines = [];
  lines.push('══════════════════════════════════════════════════════════════');
  lines.push(' HERMES VALIDATION ENGINE — SAFETY REPORT');
  lines.push('══════════════════════════════════════════════════════════════');
  lines.push(` Change : ${report.generatedFor.title || report.generatedFor.id || '(untitled)'}`);
  lines.push(` Verdict: ${report.verdict}`);
  const s = report.summary;
  lines.push(` Checks : ${s.pass} pass · ${s.warn} warn · ${s.block} block (of ${s.total})`);
  lines.push('──────────────────────────────────────────────────────────────');
  report.results.forEach((r, i) => {
    lines.push(`${icon[r.status]} ${String(i + 1).padStart(2, '0')}. ${r.name}  [${r.status.toUpperCase()}]`);
    for (const f of r.findings) lines.push(`      - ${f}`);
    for (const e of r.evidence) lines.push(`      · ${e}`);
    for (const rec of r.recommendations) lines.push(`      → ${rec}`);
  });
  lines.push('──────────────────────────────────────────────────────────────');
  if (report.verdict === VERDICT.BLOCKED) {
    lines.push(` RESULT: BLOCKED — resolve blockers before implementation: ${s.blockers.join(', ')}`);
  } else if (report.verdict === VERDICT.NEEDS_REVIEW) {
    lines.push(` RESULT: NEEDS REVIEW — human sign-off required: ${s.warnings.join(', ')}`);
  } else {
    lines.push(' RESULT: APPROVED — safe to implement as proposed.');
  }
  lines.push('══════════════════════════════════════════════════════════════');
  return lines.join('\n');
}

module.exports = { validate, formatReport, deriveVerdict, VERDICT, STATUS };
