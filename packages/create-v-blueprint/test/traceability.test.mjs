import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadWorkspace } from '../src/engine/parser.mjs';
import { buildTraceabilityReport, formatRvtmMarkdown } from '../src/engine/traceability.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const EXAMPLE_DIR = path.resolve(__dirname, '..', '..', '..', 'examples', 'smart-dispatch-app');

test('achieves 100% allocation, verification, and validation coverage on PulseOps example', () => {
  const ws = loadWorkspace(EXAMPLE_DIR);
  const report = buildTraceabilityReport(ws);

  assert.equal(report.complete, true);
  assert.equal(report.metrics.needsCount, 3);
  assert.equal(report.metrics.requirementsCount, 6);
  assert.equal(report.metrics.allocationCoveragePct, 100);
  assert.equal(report.metrics.verificationCoveragePct, 100);
  assert.equal(report.metrics.validationCoveragePct, 100);
  assert.equal(report.brokenLinks.length, 0);
  assert.equal(report.orphanRequirements.length, 0);

  const md = formatRvtmMarkdown(report, 'PulseOps');
  assert.match(md, /\| SYS-001 \| STK-001 \| ARC-001 \| ELM-001 \| Test \| VCS-001 \| verified \|/);
});

test('detects orphan requirements, unallocated elements, and broken target links', () => {
  const syntheticWorkspace = {
    needs: [{ id: 'STK-001', meta: {} }],
    requirements: [
      { id: 'SYS-001', meta: { parent_id: 'STK-001', allocation: 'ARC-001', verification_method: 'Test' } },
      { id: 'SYS-002', meta: { allocation: 'ARC-999', verification_method: 'Test' } },
    ],
    arcIds: ['ARC-001'],
    ifcIds: ['IFC-001'],
    atomicElements: [
      { id: 'ELM-001', meta: { architecture_id: 'ARC-001', satisfies: ['SYS-001'], interfaces: ['IFC-001'] } },
    ],
    verifications: [
      { id: 'VCS-001', meta: { requirement_id: 'SYS-001', status: 'passed', evidence: 'ok' } },
    ],
    validations: [],
  };

  const report = buildTraceabilityReport(syntheticWorkspace);
  assert.equal(report.complete, false);
  assert.deepEqual(report.orphanRequirements, ['SYS-002']);
  assert.deepEqual(report.unallocatedRequirements, ['SYS-002']);
  assert.deepEqual(report.unverifiedRequirements, ['SYS-002']);
  assert.deepEqual(report.unvalidatedNeeds, ['STK-001']);
  assert.ok(report.brokenLinks.some((l) => l.target === 'ARC-999'));
});
