'use strict';

const { STATUS } = require('./_finding');

/**
 * CHECK 7 — Integration risk.
 * Assess blast radius across dependent modules / services / consumers.
 */
module.exports = {
  id: 'integration-risk',
  name: 'Integration risk',
  rule: 'Understand the blast radius before changing shared surfaces.',
  run(request) {
    const integ = request.integrationRisk || {};

    if (integ.assessed !== true) {
      return {
        status: STATUS.BLOCK,
        findings: ['Proposal did not assess integration risk.'],
        recommendations: ['Identify dependents/consumers and set "integrationRisk.assessed": true.'],
      };
    }

    const dependents = Array.isArray(integ.affectedSystems) ? integ.affectedSystems : [];
    const level = String(integ.level || '').toLowerCase();
    const evidence = dependents.length ? [`Affected systems: ${dependents.join(', ')}.`] : [];

    if (level === 'high') {
      return {
        status: STATUS.WARN,
        findings: ['Self-reported HIGH integration risk.'],
        evidence,
        recommendations: ['Add integration tests and a staged rollout; get reviewer sign-off.'],
      };
    }
    if (dependents.length === 0 && (level === 'none' || level === 'low' || level === '')) {
      return { status: STATUS.PASS, findings: ['Isolated/additive change; no dependent systems affected.'], evidence };
    }
    return {
      status: STATUS.PASS,
      findings: [`Integration risk assessed as ${level || 'low'}.`],
      evidence,
    };
  },
};
