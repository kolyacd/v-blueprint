import fs from 'node:fs';
import path from 'node:path';
import { loadWorkspace } from '../engine/parser.mjs';
import { buildTraceabilityReport, formatRvtmMarkdown } from '../engine/traceability.mjs';

export function runTrace(flags) {
  const workspace = loadWorkspace(flags.dir || process.cwd());
  const report = buildTraceabilityReport(workspace);

  if (flags.write) {
    const outPath = path.join(workspace.blueprintDir, '06-verification', 'rvtm.md');
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, formatRvtmMarkdown(report, workspace.config.project), 'utf8');
  }

  if (flags.json) {
    console.log(JSON.stringify(report, null, 2));
    return report.complete ? 0 : 1;
  }

  const m = report.metrics;
  console.log(`\nDigital Thread & RVTM Audit — ${workspace.config.project}`);
  console.log(
    `Needs: ${m.needsCount} | Reqs: ${m.requirementsCount} | Subsystems: ${m.subsystemsCount} | Interfaces: ${m.interfacesCount} | Atomic Elements: ${m.atomicElementsCount} | VCS: ${m.vcsCount} | VAL: ${m.valCount}`,
  );
  console.log(
    `Coverage -> Allocation: ${m.allocationCoveragePct}% | Verification: ${m.verificationCoveragePct}% | Validation: ${m.validationCoveragePct}%\n`,
  );

  for (const row of report.rvtmRows) {
    console.log(
      `  ${row.reqId.padEnd(8)} <- [${row.parentIds.join(', ') || 'ORPHAN'}] -> [${row.elementIds.join(', ') || 'UNALLOCATED'}] -> ${row.method.padEnd(13)} -> [${row.vcsIds.join(', ') || 'NONE'}] (${row.status})`,
    );
  }

  if (report.brokenLinks.length > 0) {
    console.log('\nBroken Links:');
    for (const link of report.brokenLinks) {
      console.log(`  x ${link.source} -> ${link.target}: ${link.reason}`);
    }
  }

  if (report.unvalidatedNeeds.length > 0) {
    console.log(`\nUnvalidated Needs: ${report.unvalidatedNeeds.join(', ')}`);
  }

  console.log('');
  return report.complete ? 0 : 1;
}
