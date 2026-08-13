'use strict';

const { STATUS } = require('./_finding');

/**
 * CHECK 11 — Deployment risk.
 * Enforces the hard rule: "Do not deploy." The engine only analyzes and
 * proposes; any request that asks to deploy now is blocked.
 */
module.exports = {
  id: 'deployment-risk',
  name: 'Deployment risk',
  rule: 'Analyze and propose only — do not deploy.',
  run(request) {
    const deploy = request.deployment || {};

    if (deploy.deployNow === true) {
      return {
        status: STATUS.BLOCK,
        findings: ['RULE VIOLATION: change requests immediate deployment.'],
        recommendations: ['This phase is analyze-and-propose only. Set "deployment.deployNow": false.'],
      };
    }

    if (deploy.assessed !== true) {
      return {
        status: STATUS.BLOCK,
        findings: ['Proposal did not assess deployment risk.'],
        recommendations: ['Assess deployment strategy and set "deployment.assessed": true (with deployNow: false).'],
      };
    }

    const findings = ['Deployment deferred (analyze-and-propose phase).'];
    const evidence = [];
    if (deploy.strategy) evidence.push(`Planned strategy: ${deploy.strategy}.`);
    if (deploy.level && String(deploy.level).toLowerCase() === 'high') {
      return {
        status: STATUS.WARN,
        findings: findings.concat('Self-reported HIGH deployment risk for the eventual rollout.'),
        evidence,
        recommendations: ['Plan a staged/canary rollout and a go/no-go gate before any future deploy.'],
      };
    }
    return { status: STATUS.PASS, findings, evidence };
  },
};
