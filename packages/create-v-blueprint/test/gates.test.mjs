import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadWorkspace } from '../src/engine/parser.mjs';
import { evaluateStageGates } from '../src/engine/gates.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const EXAMPLE_DIR = path.resolve(__dirname, '..', '..', '..', 'examples', 'smart-dispatch-app');

test('all 5 V-Model Stage Gates (SRR -> ORR) pass on PulseOps worked example', () => {
  const ws = loadWorkspace(EXAMPLE_DIR);
  const evaluation = evaluateStageGates(ws);

  assert.equal(evaluation.allPassed, true);
  assert.equal(evaluation.gates.length, 5);
  for (const gate of evaluation.gates) {
    assert.equal(gate.passed, true, `Expected gate ${gate.stage} to pass`);
  }
});

test('blocks SVR and ORR when verification evidence is pending', () => {
  const ws = loadWorkspace(EXAMPLE_DIR);
  ws.verifications[0] = {
    ...ws.verifications[0],
    meta: { ...ws.verifications[0].meta, status: 'pending', evidence: '' },
  };

  const evaluation = evaluateStageGates(ws);
  const byStage = Object.fromEntries(evaluation.gates.map((g) => [g.stage, g.passed]));

  assert.equal(byStage.SRR, true);
  assert.equal(byStage.PDR, true);
  assert.equal(byStage.CDR, true);
  assert.equal(byStage.SVR, false);
  assert.equal(byStage.ORR, false);
});
