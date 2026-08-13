'use strict';

const { STATUS } = require('./_finding');

/**
 * CHECK 4 — Cost increase.
 * Any change that raises recurring or per-request cost must be declared and,
 * above a threshold, flagged for human review (per Cost Policy intent).
 */
module.exports = {
  id: 'cost-impact',
  name: 'Cost increase',
  rule: 'Declare cost deltas; material increases require explicit sign-off.',
  run(request) {
    const cost = request.costImpact || {};

    if (typeof cost.monthlyDeltaUsd !== 'number') {
      return {
        status: STATUS.BLOCK,
        findings: ['Proposal did not quantify the cost impact.'],
        recommendations: ['Provide "costImpact.monthlyDeltaUsd" (0 if none).'],
      };
    }

    const delta = cost.monthlyDeltaUsd;
    const threshold = typeof cost.reviewThresholdUsd === 'number' ? cost.reviewThresholdUsd : 0;
    const evidence = [`Estimated monthly cost delta: $${delta.toFixed(2)} (review threshold $${threshold.toFixed(2)}).`];
    if (cost.newPaidServices && cost.newPaidServices.length) {
      evidence.push(`New paid services: ${cost.newPaidServices.join(', ')}.`);
    }

    if (delta <= 0) {
      return { status: STATUS.PASS, findings: ['No cost increase (delta ≤ $0).'], evidence };
    }
    if (delta > threshold) {
      return {
        status: STATUS.WARN,
        findings: [`Cost increases by $${delta.toFixed(2)}/mo, above the $${threshold.toFixed(2)} review threshold.`],
        evidence,
        recommendations: ['Obtain cost sign-off before implementing.'],
      };
    }
    return { status: STATUS.PASS, findings: ['Cost increase within the approved threshold.'], evidence };
  },
};
