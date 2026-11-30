import { loadWorkspace } from '../engine/parser.mjs';
import { lintWorkspaceRequirements } from '../engine/gtwr-rules.mjs';

export function runLint(flags) {
  const workspace = loadWorkspace(flags.dir || process.cwd());
  const report = lintWorkspaceRequirements(workspace);

  if (flags.json) {
    console.log(JSON.stringify(report, null, 2));
    return report.passed ? 0 : 1;
  }

  console.log(`\nINCOSE GtWR v4 Linter — ${workspace.config.project}`);
  console.log(`Checked ${report.totalChecked} items | Avg Score: ${report.averageScore}/100 | Errors: ${report.totalErrors} | Warnings: ${report.totalWarnings}\n`);

  for (const item of report.results) {
    const badge = item.errors > 0 ? 'FAIL' : item.warnings > 0 ? 'WARN' : 'PASS';
    console.log(`  [${badge}] ${item.id} (${item.score}/100) — ${item.statement || '(empty statement)'}`);
    for (const f of item.findings) {
      const icon = f.severity === 'error' ? 'x' : '!';
      console.log(`         ${icon} [${f.rule}] ${f.message}`);
    }
  }

  console.log('');
  return report.passed ? 0 : 1;
}
