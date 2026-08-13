'use strict';

/**
 * Zero-dependency test runner for the Hermes Validation Engine.
 * Run: node hermes/test/validation-engine.test.js
 * Exit code 0 = all pass, 1 = a failure.
 */

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { validate, VERDICT, STATUS } = require('../validation-engine');

const ROOT = path.join(__dirname, '..', '..');
const load = (p) => JSON.parse(fs.readFileSync(path.join(__dirname, '..', p), 'utf8'));

let passed = 0;
let failed = 0;
function test(name, fn) {
  try {
    fn();
    passed++;
    console.log(`  ✅ ${name}`);
  } catch (err) {
    failed++;
    console.log(`  ❌ ${name}\n       ${err.message}`);
  }
}

console.log('Hermes Validation Engine — tests');

test('runs all 11 checks', () => {
  const report = validate(load('examples/sample-change-request.json'), { repoRoot: ROOT });
  assert.strictEqual(report.results.length, 11, 'expected 11 checks');
  assert.strictEqual(report.summary.total, 11);
});

test('clean additive proposal is APPROVED', () => {
  const report = validate(load('examples/sample-change-request.json'), { repoRoot: ROOT });
  const failing = report.results.filter((r) => r.status !== STATUS.PASS);
  assert.strictEqual(
    report.verdict,
    VERDICT.APPROVED,
    `expected APPROVED, got ${report.verdict}; non-pass: ${failing.map((f) => `${f.name}(${f.status})`).join(', ')}`
  );
});

test('deliberately unsafe proposal is BLOCKED', () => {
  const report = validate(load('examples/blocked-change-request.json'), { repoRoot: ROOT });
  assert.strictEqual(report.verdict, VERDICT.BLOCKED);
  assert.ok(report.summary.block >= 4, `expected multiple blockers, got ${report.summary.block}`);
});

test('RULE: modifying production data is blocked', () => {
  const report = validate(
    { id: 'x', title: 'x', description: 'x', dataImpact: { assessed: true, modifiesProductionData: true } },
    { repoRoot: ROOT }
  );
  const data = report.results.find((r) => r.id === 'data-impact');
  assert.strictEqual(data.status, STATUS.BLOCK);
  assert.strictEqual(report.verdict, VERDICT.BLOCKED);
});

test('RULE: new database table without approval is blocked', () => {
  const report = validate(
    { id: 'x', title: 'x', description: 'x', databaseImpact: { reviewedSchema: true, newTables: ['t'] } },
    { repoRoot: ROOT }
  );
  const db = report.results.find((r) => r.id === 'existing-db-table');
  assert.strictEqual(db.status, STATUS.BLOCK);
});

test('RULE: new database table WITH approval passes that check', () => {
  const report = validate(
    {
      id: 'x', title: 'x', description: 'x',
      databaseImpact: { reviewedSchema: true, newTables: ['t'] },
      approvals: { newDatabaseTables: true },
    },
    { repoRoot: ROOT }
  );
  const db = report.results.find((r) => r.id === 'existing-db-table');
  assert.strictEqual(db.status, STATUS.PASS);
});

test('RULE: new API without approval is blocked', () => {
  const report = validate(
    { id: 'x', title: 'x', description: 'x', apiImpact: { assessed: true, reviewedExisting: true, newApis: ['POST /x'] } },
    { repoRoot: ROOT }
  );
  const api = report.results.find((r) => r.id === 'api-impact');
  assert.strictEqual(api.status, STATUS.BLOCK);
});

test('RULE: requesting deploy now is blocked', () => {
  const report = validate(
    { id: 'x', title: 'x', description: 'x', deployment: { assessed: true, deployNow: true } },
    { repoRoot: ROOT }
  );
  const dep = report.results.find((r) => r.id === 'deployment-risk');
  assert.strictEqual(dep.status, STATUS.BLOCK);
});

test('RULE: no rollback path is blocked', () => {
  const report = validate(
    { id: 'x', title: 'x', description: 'x', rollback: { possible: false } },
    { repoRoot: ROOT }
  );
  const rb = report.results.find((r) => r.id === 'rollback-possibility');
  assert.strictEqual(rb.status, STATUS.BLOCK);
});

test('missing analysis inputs fail-safe to BLOCK (empty request)', () => {
  const report = validate({ id: 'x', title: 'x', description: 'x' }, { repoRoot: ROOT });
  assert.strictEqual(report.verdict, VERDICT.BLOCKED);
});

test('a check that throws is treated as BLOCK, not PASS', () => {
  // functionalityKeywords as a non-array would previously be ignored; force a throw path
  // by passing a context whose grep throws.
  const throwingContext = {
    files: [],
    grep() { throw new Error('boom'); },
    exists() { return false; },
    read() { return null; },
    repoRoot: ROOT,
  };
  const report = validate(
    { id: 'x', title: 'x', description: 'x', existingFunctionalityReviewed: true, functionalityKeywords: ['z'] },
    { context: throwingContext }
  );
  const fn = report.results.find((r) => r.id === 'existing-functionality');
  assert.strictEqual(fn.status, STATUS.BLOCK);
});

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
