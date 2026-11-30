import test from 'node:test';
import assert from 'node:assert/strict';
import { lintRequirementStatement } from '../src/engine/gtwr-rules.mjs';

const cleanMeta = {
  id: 'SYS-001',
  parent_id: 'STK-001',
  rationale: 'Ensures predictable API response behavior.',
  verification_method: 'Test',
  success_criteria: 'HTTP 200 returned in <= 100 ms at p95.',
  owner: 'backend-lead',
  priority: 'high',
};

test('passes a well-formed atomic INCOSE requirement with 100/100 score', () => {
  const result = lintRequirementStatement(
    'When a valid webhook arrives, the IntakeAPI shall persist the incident within 150 ms.',
    cleanMeta,
  );
  assert.equal(result.errors, 0);
  assert.equal(result.warnings, 0);
  assert.equal(result.score, 100);
});

test('flags missing shall obligation (R1) and passive voice (R2)', () => {
  const resMissingShall = lintRequirementStatement(
    'The IntakeAPI validates payloads quickly.',
    cleanMeta,
  );
  assert.ok(resMissingShall.findings.some((f) => f.rule === 'R1' && f.severity === 'error'));

  const resPassive = lintRequirementStatement(
    'The payload shall be validated by the IntakeAPI within 100 ms.',
    cleanMeta,
  );
  assert.ok(resPassive.findings.some((f) => f.rule === 'R2' && f.severity === 'error'));
});

test('flags vague terms (R7), escape clauses (R8), and open-ended clauses (R9)', () => {
  const result = lintRequirementStatement(
    'The IntakeAPI shall provide fast, user-friendly handling where possible, including but not limited to JSON.',
    cleanMeta,
  );
  const rules = new Set(result.findings.map((f) => f.rule));
  assert.ok(rules.has('R7'));
  assert.ok(rules.has('R8'));
  assert.ok(rules.has('R9'));
  assert.ok(result.errors >= 3);
});

test('flags compound combinators after shall (R19) and multi-sentence statements (R18)', () => {
  const resCompound = lintRequirementStatement(
    'The IntakeAPI shall validate the token and dispatch an alert within 100 ms.',
    cleanMeta,
  );
  assert.ok(resCompound.findings.some((f) => f.rule === 'R19'));

  const resMulti = lintRequirementStatement(
    'The IntakeAPI shall validate tokens within 50 ms. The IntakeAPI shall log failures within 20 ms.',
    cleanMeta,
  );
  assert.ok(resMulti.findings.some((f) => f.rule === 'R18'));
});

test('flags pronouns (R24), absolutes (R26), indefinite temporal words (R35), and missing attributes (R34)', () => {
  const result = lintRequirementStatement(
    'The IntakeAPI shall always respond immediately when it receives requests.',
    { id: 'SYS-999', parent_id: 'STK-001' },
  );
  const rules = new Set(result.findings.map((f) => f.rule));
  assert.ok(rules.has('R24'));
  assert.ok(rules.has('R26'));
  assert.ok(rules.has('R35'));
  assert.ok(rules.has('R34'));
});
