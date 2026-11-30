import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { runInit } from '../src/commands/init.mjs';
import { runDoctor } from '../src/commands/doctor.mjs';
import { runLint } from '../src/commands/lint.mjs';
import { runTrace } from '../src/commands/trace.mjs';
import { runGate } from '../src/commands/gate.mjs';
import { runStatus } from '../src/commands/status.mjs';

function captureJsonLog(fn) {
  const originalLog = console.log;
  const chunks = [];
  console.log = (...args) => chunks.push(args.join(' '));
  try {
    const code = fn();
    return { code, data: JSON.parse(chunks.join('\n')) };
  } finally {
    console.log = originalLog;
  }
}

test('init command scaffolds .vblueprint/, all 5 tool adapters, manifest, and passes doctor & lint', async () => {
  const tmpDir = fs.mkdtempSync('/tmp/vblueprint-test-');
  try {
    const originalLog = console.log;
    const chunks = [];
    console.log = (...args) => chunks.push(args.join(' '));
    let initCode = 1;
    try {
      initCode = await runInit({
        dir: tmpDir,
        name: 'DemoApp',
        tools: 'claude,antigravity,codex,copilot,opencode',
        tailoring: 'standard',
        yes: true,
        json: true,
      });
    } finally {
      console.log = originalLog;
    }

    assert.equal(initCode, 0);
    const parsedInit = JSON.parse(chunks.join('\n'));
    assert.equal(parsedInit.skillsCount, 13);
    assert.deepEqual(parsedInit.tools, ['claude', 'antigravity', 'codex', 'copilot', 'opencode']);

    assert.ok(fs.existsSync(path.join(tmpDir, '.vblueprint', 'config.json')));
    assert.ok(fs.existsSync(path.join(tmpDir, '.vblueprint', '.state', 'manifest.json')));
    assert.ok(fs.existsSync(path.join(tmpDir, '.claude', 'skills', 'v-concept', 'SKILL.md')));
    assert.ok(fs.existsSync(path.join(tmpDir, '.agent', 'skills', 'v-verify', 'SKILL.md')));
    assert.ok(fs.existsSync(path.join(tmpDir, '.agent', 'skills', 'v-gap', 'SKILL.md')));
    assert.ok(fs.existsSync(path.join(tmpDir, '.codex', 'skills', 'v-requirements', 'SKILL.md')));
    assert.ok(fs.existsSync(path.join(tmpDir, '.opencode', 'skills', 'v-atomize', 'SKILL.md')));
    assert.ok(fs.existsSync(path.join(tmpDir, '.github', 'prompts', 'v-validate.prompt.md')));
    assert.ok(fs.existsSync(path.join(tmpDir, 'CLAUDE.md')));
    assert.ok(fs.existsSync(path.join(tmpDir, 'AGENTS.md')));

    const doctorRes = captureJsonLog(() => runDoctor({ dir: tmpDir, json: true }));
    assert.equal(doctorRes.code, 0);
    assert.equal(doctorRes.data.ok, true);

    const lintRes = captureJsonLog(() => runLint({ dir: tmpDir, json: true }));
    assert.equal(lintRes.code, 0);
    assert.equal(lintRes.data.passed, true);

    const statusRes = captureJsonLog(() => runStatus({ dir: tmpDir, json: true }));
    assert.equal(statusRes.code, 0);
    assert.equal(statusRes.data.project, 'DemoApp');

    const traceRes = captureJsonLog(() => runTrace({ dir: tmpDir, json: true }));
    assert.equal(traceRes.data.metrics.allocationCoveragePct, 100);

    const gateRes = captureJsonLog(() => runGate({ dir: tmpDir, stage: 'CDR', json: true }));
    assert.equal(gateRes.code, 0);
    assert.equal(gateRes.data.allPassed, true);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
