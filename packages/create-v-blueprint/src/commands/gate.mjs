import { loadWorkspace } from '../engine/parser.mjs';
import { evaluateStageGates } from '../engine/gates.mjs';

export function runGate(flags) {
  const workspace = loadWorkspace(flags.dir || process.cwd());
  const report = evaluateStageGates(workspace, flags.stage || '');

  if (flags.json) {
    console.log(JSON.stringify(report, null, 2));
    return report.allPassed ? 0 : 1;
  }

  console.log(`\nV-Model Stage Gates — ${workspace.config.project}\n`);
  for (const gate of report.gates) {
    const statusLabel = gate.passed ? 'PASSED' : 'BLOCKED';
    console.log(`  [${statusLabel}] ${gate.stage} — ${gate.name} (${gate.baseline})`);
    for (const check of gate.checks) {
      console.log(`           ${check.passed ? '✓' : '✗'} ${check.label}`);
    }
  }
  console.log('');
  return report.allPassed ? 0 : 1;
}
