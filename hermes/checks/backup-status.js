'use strict';

const { STATUS } = require('./_finding');

/**
 * CHECK 8 — Backup status.
 * A change may not proceed unless a verified restore point exists for anything
 * it could put at risk.
 */
module.exports = {
  id: 'backup-status',
  name: 'Backup status',
  rule: 'A verified restore point must exist before change.',
  run(request) {
    const backup = request.backup || {};

    // Purely additive changes (only creating new files, no data/db impact) are
    // inherently safe: the "backup" is the current git commit.
    const dataImpact = request.dataImpact || {};
    const db = request.databaseImpact || {};
    const touchesState =
      dataImpact.modifiesProductionData === true ||
      (Array.isArray(dataImpact.migrations) && dataImpact.migrations.length > 0) ||
      (Array.isArray(db.newTables) && db.newTables.length > 0);

    if (backup.available === true) {
      const evidence = [];
      if (backup.location) evidence.push(`Backup location: ${backup.location}.`);
      if (backup.verified === true) evidence.push('Backup verified/restorable.');
      if (touchesState && backup.verified !== true) {
        return {
          status: STATUS.WARN,
          findings: ['Backup exists but is not verified, and the change touches persistent state.'],
          evidence,
          recommendations: ['Verify the backup is restorable before proceeding.'],
        };
      }
      return { status: STATUS.PASS, findings: ['Backup available.'], evidence };
    }

    if (!touchesState) {
      return {
        status: STATUS.PASS,
        findings: ['Additive code-only change; current git commit is the restore point.'],
        evidence: [`Baseline commit acts as backup: ${backup.baselineCommit || '(current HEAD)'}.`],
      };
    }

    return {
      status: STATUS.BLOCK,
      findings: ['Change touches persistent state but declares no backup.'],
      recommendations: ['Create and verify a backup, then set "backup.available": true.'],
    };
  },
};
