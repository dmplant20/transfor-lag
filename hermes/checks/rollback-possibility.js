'use strict';

const { STATUS } = require('./_finding');

/**
 * CHECK 9 — Rollback possibility.
 * Every change must have a concrete, describable way to be undone.
 */
module.exports = {
  id: 'rollback-possibility',
  name: 'Rollback possibility',
  rule: 'Every change must be reversible with a documented procedure.',
  run(request) {
    const rollback = request.rollback || {};

    if (rollback.possible === false) {
      return {
        status: STATUS.BLOCK,
        findings: ['Change declares that it CANNOT be rolled back.'],
        recommendations: ['Redesign so the change is reversible before proceeding.'],
      };
    }

    if (rollback.possible !== true || !rollback.procedure) {
      return {
        status: STATUS.BLOCK,
        findings: ['Proposal did not provide a rollback procedure.'],
        recommendations: ['Set "rollback.possible": true and describe "rollback.procedure".'],
      };
    }

    return {
      status: STATUS.PASS,
      findings: ['Rollback procedure provided.'],
      evidence: [`Procedure: ${rollback.procedure}`],
    };
  },
};
