'use strict';

/**
 * Shared vocabulary for every check.
 *
 * A check returns one of three statuses:
 *   - PASS  : the concern is satisfied / not applicable.
 *   - WARN  : proceed only with human awareness; not a hard stop.
 *   - BLOCK : the change must not proceed until resolved (a rule was violated
 *             or a mandatory analysis input is missing).
 *
 * The engine is FAIL-SAFE and CONSERVATIVE: when a required input is absent it
 * defaults to BLOCK rather than assuming the change is safe.
 */

const STATUS = Object.freeze({ PASS: 'pass', WARN: 'warn', BLOCK: 'block' });

/** Rank used to aggregate an overall verdict (higher = more severe). */
const SEVERITY = Object.freeze({ pass: 0, warn: 1, block: 2 });

/**
 * Normalize a check's raw return value into a consistent finding object.
 * @param {object} raw
 */
function normalize(raw = {}) {
  const status = [STATUS.PASS, STATUS.WARN, STATUS.BLOCK].includes(raw.status)
    ? raw.status
    : STATUS.BLOCK; // unknown status is treated as a block, never a pass
  return {
    status,
    findings: toArray(raw.findings),
    evidence: toArray(raw.evidence),
    recommendations: toArray(raw.recommendations),
  };
}

function toArray(v) {
  if (v == null) return [];
  return Array.isArray(v) ? v.filter(Boolean).map(String) : [String(v)];
}

/** Convenience: does the proposal declare explicit approval for a gated action? */
function isApproved(approval, key) {
  return Boolean(approval && approval[key] === true);
}

module.exports = { STATUS, SEVERITY, normalize, isApproved };
