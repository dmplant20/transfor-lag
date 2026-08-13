'use strict';

const { STATUS } = require('./_finding');

/**
 * CHECK 2 — Existing API.
 * Confirm whether an API the change needs already exists before assuming a new
 * one must be built.
 */
module.exports = {
  id: 'existing-api',
  name: 'Existing API',
  rule: 'Prefer existing endpoints/integrations over inventing new ones.',
  run(request, context) {
    const evidence = [];
    const apiImpact = request.apiImpact || {};

    if (apiImpact.reviewedExisting !== true) {
      return {
        status: STATUS.BLOCK,
        findings: ['Proposal did not confirm whether the required API already exists.'],
        recommendations: ['Audit current API usage and set "apiImpact.reviewedExisting": true.'],
      };
    }

    // Surface the APIs the current codebase already talks to, as evidence.
    const urlHits = context.grep(/https?:\/\/[^\s"'`)]+/, { maxMatches: 20 });
    for (const h of urlHits) evidence.push(`Existing outbound call: ${h.file}:${h.line} — ${h.text}`);

    const declared = Array.isArray(apiImpact.reusedApis) ? apiImpact.reusedApis : [];
    const findings = declared.length
      ? [`Reuses existing API(s): ${declared.join(', ')}.`]
      : ['No existing API reused; confirm none applies (new APIs are gated by the "API impact" check).'];

    return { status: STATUS.PASS, findings, evidence };
  },
};
