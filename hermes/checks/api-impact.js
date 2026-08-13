'use strict';

const { STATUS, isApproved } = require('./_finding');

/**
 * CHECK 6 — API impact.
 * Enforces "Do not create new APIs without approval" and flags breaking
 * changes to existing API contracts.
 */
module.exports = {
  id: 'api-impact',
  name: 'API impact',
  rule: 'New APIs require approval; existing contracts must not break silently.',
  run(request) {
    const api = request.apiImpact || {};
    const newApis = Array.isArray(api.newApis) ? api.newApis : [];

    if (api.assessed !== true) {
      return {
        status: STATUS.BLOCK,
        findings: ['Proposal did not assess API impact.'],
        recommendations: ['Assess and set "apiImpact.assessed": true.'],
      };
    }

    if (newApis.length > 0 && !isApproved(request.approvals, 'newApis')) {
      return {
        status: STATUS.BLOCK,
        findings: [`Change proposes ${newApis.length} new API(s) without approval: ${newApis.join(', ')}.`],
        recommendations: ['Obtain explicit approval and set "approvals.newApis": true, or reuse an existing API.'],
      };
    }

    if (api.breakingChanges === true) {
      return {
        status: STATUS.WARN,
        findings: ['Declares breaking changes to an existing API contract.'],
        recommendations: ['Version the API or provide a backward-compatible path; notify consumers.'],
      };
    }

    const findings = newApis.length
      ? [`New API(s) explicitly APPROVED: ${newApis.join(', ')}.`]
      : ['No new APIs; no breaking changes to existing contracts.'];
    return { status: STATUS.PASS, findings };
  },
};
