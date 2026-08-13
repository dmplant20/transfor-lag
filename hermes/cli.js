#!/usr/bin/env node
'use strict';

/**
 * Hermes Validation Engine — command-line runner.
 *
 * Usage:
 *   node hermes/cli.js <change-request.json>
 *   node hermes/cli.js --json <change-request.json>   # machine-readable output
 *
 * Exit codes:
 *   0  APPROVED
 *   1  NEEDS_REVIEW
 *   2  BLOCKED
 *   3  usage / input error
 *
 * The CLI reads a proposal file and prints a safety report. It never modifies
 * anything and never deploys.
 */

const fs = require('fs');
const path = require('path');
const { validate, formatReport, VERDICT } = require('./validation-engine');

function main(argv) {
  const args = argv.slice(2);
  const asJson = args.includes('--json');
  const file = args.find((a) => !a.startsWith('--'));

  if (!file) {
    process.stderr.write('Usage: node hermes/cli.js [--json] <change-request.json>\n');
    return 3;
  }

  let request;
  try {
    request = JSON.parse(fs.readFileSync(path.resolve(file), 'utf8'));
  } catch (err) {
    process.stderr.write(`Could not read/parse "${file}": ${err.message}\n`);
    return 3;
  }

  const report = validate(request, { repoRoot: path.join(__dirname, '..') });
  process.stdout.write((asJson ? JSON.stringify(report, null, 2) : formatReport(report)) + '\n');

  if (report.verdict === VERDICT.APPROVED) return 0;
  if (report.verdict === VERDICT.NEEDS_REVIEW) return 1;
  return 2;
}

process.exit(main(process.argv));
