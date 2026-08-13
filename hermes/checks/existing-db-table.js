'use strict';

const { STATUS, isApproved } = require('./_finding');

/**
 * CHECK 3 — Existing database table.
 * Confirm whether a needed table already exists, and enforce the rule:
 * "Do not create new database tables without approval."
 */
module.exports = {
  id: 'existing-db-table',
  name: 'Existing database table',
  rule: 'Reuse existing tables; new tables require explicit approval.',
  run(request) {
    const db = request.databaseImpact || {};
    const newTables = Array.isArray(db.newTables) ? db.newTables : [];
    const reused = Array.isArray(db.reusedTables) ? db.reusedTables : [];

    if (db.reviewedSchema !== true) {
      return {
        status: STATUS.BLOCK,
        findings: ['Proposal did not confirm a review of the existing database schema.'],
        recommendations: ['Inspect current tables and set "databaseImpact.reviewedSchema": true.'],
      };
    }

    if (newTables.length > 0 && !isApproved(request.approvals, 'newDatabaseTables')) {
      return {
        status: STATUS.BLOCK,
        findings: [`Change proposes ${newTables.length} new table(s) without approval: ${newTables.join(', ')}.`],
        recommendations: ['Obtain explicit approval and set "approvals.newDatabaseTables": true, or reuse an existing table.'],
      };
    }

    const findings = [];
    if (reused.length) findings.push(`Reuses existing table(s): ${reused.join(', ')}.`);
    if (newTables.length) findings.push(`New table(s) explicitly APPROVED: ${newTables.join(', ')}.`);
    if (!reused.length && !newTables.length) findings.push('No database tables involved.');

    return { status: STATUS.PASS, findings };
  },
};
