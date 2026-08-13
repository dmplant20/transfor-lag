'use strict';

const { STATUS } = require('./_finding');

/**
 * CHECK 10 — Test plan.
 * No change proceeds without a stated way to verify it works and did not
 * regress existing behavior.
 */
module.exports = {
  id: 'test-plan',
  name: 'Test plan',
  rule: 'A change is not done until it is verifiable.',
  run(request) {
    const test = request.testPlan || {};
    const steps = Array.isArray(test.steps) ? test.steps.filter(Boolean) : [];

    if (steps.length === 0) {
      return {
        status: STATUS.BLOCK,
        findings: ['Proposal contains no test plan.'],
        recommendations: ['Provide "testPlan.steps" describing how the change is verified.'],
      };
    }

    const evidence = [`Test steps: ${steps.length}.`].concat(steps.map((s, i) => `  ${i + 1}. ${s}`));
    if (test.regressionCovered !== true) {
      return {
        status: STATUS.WARN,
        findings: ['Test plan present but does not confirm regression coverage of existing behavior.'],
        evidence,
        recommendations: ['Add a check that existing functionality still works, then set "testPlan.regressionCovered": true.'],
      };
    }

    return { status: STATUS.PASS, findings: ['Test plan with regression coverage provided.'], evidence };
  },
};
