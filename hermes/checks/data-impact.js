'use strict';

const { STATUS } = require('./_finding');

/**
 * CHECK 5 — Data impact.
 * Enforces the hard rule: "Do not modify production data."
 * Also surfaces migrations / destructive operations for review.
 */
module.exports = {
  id: 'data-impact',
  name: 'Data impact',
  rule: 'Never modify production data; declare all data mutations.',
  run(request) {
    const data = request.dataImpact || {};

    if (data.assessed !== true) {
      return {
        status: STATUS.BLOCK,
        findings: ['Proposal did not assess data impact.'],
        recommendations: ['Assess and set "dataImpact.assessed": true.'],
      };
    }

    if (data.modifiesProductionData === true) {
      return {
        status: STATUS.BLOCK,
        findings: ['RULE VIOLATION: change modifies production data.'],
        recommendations: ['Production data must not be modified. Rework the change to be read-only against production.'],
      };
    }

    const findings = [];
    const evidence = [];
    if (Array.isArray(data.migrations) && data.migrations.length) {
      findings.push(`Includes data migration(s): ${data.migrations.join(', ')}.`);
      evidence.push('Migrations require a tested backup + rollback (see backup / rollback checks).');
    }
    if (data.destructiveOperations === true) {
      return {
        status: STATUS.WARN,
        findings: findings.concat('Declares destructive data operations (delete/overwrite) in non-production scope.'),
        evidence,
        recommendations: ['Confirm scope is non-production and covered by backup + rollback.'],
      };
    }

    if (!findings.length) findings.push('No production data modified; no destructive operations.');
    return { status: STATUS.PASS, findings, evidence };
  },
};
