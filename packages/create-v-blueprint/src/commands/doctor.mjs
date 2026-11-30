import fs from 'node:fs';
import path from 'node:path';
import { loadWorkspace } from '../engine/parser.mjs';

const EXPECTED_DIRS = [
  '01-concept',
  '02-needs',
  '03-requirements',
  '04-architecture',
  '05-atomic',
  '06-verification',
  '07-validation',
  '08-governance',
];

export function runDoctor(flags) {
  const workspace = loadWorkspace(flags.dir || process.cwd());
  const checks = [];

  for (const dir of EXPECTED_DIRS) {
    const full = path.join(workspace.blueprintDir, dir);
    checks.push({
      label: `Directory .vblueprint/${dir}`,
      ok: fs.existsSync(full),
    });
  }

  checks.push({
    label: 'State manifest (.vblueprint/.state/manifest.json)',
    ok: Boolean(workspace.manifest),
  });

  if (workspace.manifest && Array.isArray(workspace.manifest.adapters)) {
    const missingAdapters = workspace.manifest.adapters.filter(
      (a) => !fs.existsSync(path.join(workspace.projectDir, a.path)),
    );
    checks.push({
      label: `Installed AI adapters intact (${workspace.manifest.adapters.length} tracked)`,
      ok: missingAdapters.length === 0,
      detail: missingAdapters.map((m) => m.path).join(', '),
    });
  }

  const allOk = checks.every((c) => c.ok);
  if (flags.json) {
    console.log(JSON.stringify({ ok: allOk, checks }, null, 2));
    return allOk ? 0 : 1;
  }

  console.log(`\nV-Blueprint Doctor — ${workspace.config.project}\n`);
  for (const c of checks) {
    console.log(`  ${c.ok ? '✓' : '✗'} ${c.label}${c.detail ? ` (missing: ${c.detail})` : ''}`);
  }
  console.log('');
  return allOk ? 0 : 1;
}
