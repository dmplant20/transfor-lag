'use strict';

/**
 * The ordered list of the 11 mandatory validation checks.
 * Order mirrors the Hermes safety spec.
 */
module.exports = [
  require('./existing-functionality'), // 1
  require('./existing-api'),           // 2
  require('./existing-db-table'),      // 3
  require('./cost-impact'),            // 4
  require('./data-impact'),            // 5
  require('./api-impact'),             // 6
  require('./integration-risk'),       // 7
  require('./backup-status'),          // 8
  require('./rollback-possibility'),   // 9
  require('./test-plan'),              // 10
  require('./deployment-risk'),        // 11
];
