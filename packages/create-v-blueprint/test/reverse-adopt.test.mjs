import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { analyzeLegacyRepository } from '../src/engine/reverse.mjs';
import { runAdopt } from '../src/commands/adopt.mjs';

test('reverse-engineers legacy repo subsystems, interfaces, monoliths, blind spots, and mission gaps', () => {
  const tmpDir = fs.mkdtempSync('/tmp/vblueprint-legacy-');
  try {
    fs.mkdirSync(path.join(tmpDir, 'src', 'auth'), { recursive: true });
    fs.mkdirSync(path.join(tmpDir, 'src', 'billing'), { recursive: true });
    fs.mkdirSync(path.join(tmpDir, 'tests'), { recursive: true });

    fs.writeFileSync(
      path.join(tmpDir, 'package.json'),
      JSON.stringify({ name: 'legacy-saas', dependencies: { express: '^4.19.0', pg: '^8.0.0' } }),
    );
    fs.writeFileSync(path.join(tmpDir, 'README.md'), '# Legacy SaaS\n- User authentication\n');

    fs.writeFileSync(
      path.join(tmpDir, 'src', 'auth', 'login.js'),
      `import express from 'express';\nconst app = express();\napp.post('/login', () => {});\nexport function authenticateUser() { return true; }\n`,
    );
    // Monolith > 300 LOC in untested billing subsystem
    const longBody = Array.from({ length: 320 }, (_, i) => `const step${i} = ${i};`).join('\n');
    fs.writeFileSync(
      path.join(tmpDir, 'src', 'billing', 'invoiceEngine.js'),
      `import { Pool } from 'pg';\nconst pool = new Pool();\n${longBody}\n`,
    );
    fs.writeFileSync(
      path.join(tmpDir, 'tests', 'login.test.js'),
      `test('login works', () => {});\n`,
    );

    const report = analyzeLegacyRepository(tmpDir, {
      intent: 'Authenticate users via login, process recurring Stripe invoices, export CSV compliance audit',
    });

    assert.equal(report.project, 'Legacy SaaS');
    assert.ok(report.stack.includes('Node.js'));
    assert.ok(report.stack.includes('HTTP API'));
    assert.ok(report.subsystems.some((s) => s.name === 'src/auth' && s.testCount === 1));
    assert.ok(report.subsystems.some((s) => s.name === 'src/billing' && s.testCount === 0));
    assert.ok(report.interfaces.some((i) => i.detail.includes('POST /login')));
    assert.ok(report.monolithHotspots.some((m) => m.relPath.endsWith('invoiceEngine.js')));
    assert.ok(report.untestedBlindSpots.some((u) => u.subsystem === 'src/billing'));
    assert.ok(report.matchedCapabilities.some((m) => m.clause.toLowerCase().includes('login')));
    assert.ok(report.missingFromIntent.some((m) => m.clause.toLowerCase().includes('csv')));

    // Verify runAdopt --write generates .vblueprint/08-governance/reverse-gap-report.md
    const origLog = console.log;
    console.log = () => {};
    let exitCode = 1;
    try {
      exitCode = runAdopt({
        dir: tmpDir,
        intent: 'Authenticate users via login, export CSV compliance audit',
        write: true,
        json: true,
      });
    } finally {
      console.log = origLog;
    }
    assert.equal(exitCode, 0);
    const gapReportPath = path.join(tmpDir, '.vblueprint', '08-governance', 'reverse-gap-report.md');
    assert.ok(fs.existsSync(gapReportPath));
    const md = fs.readFileSync(gapReportPath, 'utf8');
    assert.match(md, /Reverse-V As-Built & Mission-Gap Report/);
    assert.match(md, /src\/billing/);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
