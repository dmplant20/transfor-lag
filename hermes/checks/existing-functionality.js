'use strict';

const { STATUS } = require('./_finding');

/**
 * CHECK 1 — Existing functionality.
 * Before building anything, confirm the same capability does not already exist
 * (avoid duplicate/parallel implementations).
 */
module.exports = {
  id: 'existing-functionality',
  name: 'Existing functionality',
  rule: 'Reuse before rebuild — do not duplicate capabilities that already exist.',
  run(request, context) {
    const findings = [];
    const evidence = [];
    const recommendations = [];

    if (request.existingFunctionalityReviewed !== true) {
      return {
        status: STATUS.BLOCK,
        findings: ['Proposal did not confirm a review of existing functionality.'],
        recommendations: ['Set "existingFunctionalityReviewed": true after auditing the codebase for overlap.'],
      };
    }

    // Heuristic overlap detection against the current codebase.
    const keywords = Array.isArray(request.functionalityKeywords) ? request.functionalityKeywords : [];
    let overlap = 0;
    for (const kw of keywords) {
      if (!kw) continue;
      const hits = context.grep(escapeRegExp(String(kw)), { maxMatches: 5 });
      // Ignore hits that live inside files this same change is creating.
      const created = new Set((request.targets && request.targets.create) || []);
      const external = hits.filter((h) => !created.has(h.file));
      if (external.length) {
        overlap += external.length;
        evidence.push(`"${kw}" already appears in: ${external.map((h) => `${h.file}:${h.line}`).join(', ')}`);
      }
    }

    if (overlap > 0) {
      findings.push('Potential overlap with existing code detected — confirm this is an extension, not a duplicate.');
      recommendations.push('Reference or extend the existing implementation rather than adding a parallel one.');
      return { status: STATUS.WARN, findings, evidence, recommendations };
    }

    findings.push('No overlapping functionality detected; proposal declares prior review.');
    return { status: STATUS.PASS, findings, evidence };
  },
};

function escapeRegExp(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
