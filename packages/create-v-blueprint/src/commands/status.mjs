import { loadWorkspace } from '../engine/parser.mjs';
import { evaluateStageGates } from '../engine/gates.mjs';

export function runStatus(flags) {
  const workspace = loadWorkspace(flags.dir || process.cwd());
  const gateReport = evaluateStageGates(workspace);
  const s = gateReport.summary;
  const passedCount = gateReport.gates.filter((g) => g.passed).length;

  const statusObj = {
    project: workspace.config.project,
    tailoring: workspace.config.tailoring,
    counts: {
      needs: workspace.needs.length,
      requirements: workspace.requirements.length,
      subsystems: workspace.arcIds.length,
      interfaces: workspace.ifcIds.length,
      atomicElements: workspace.atomicElements.length,
      verifications: workspace.verifications.length,
      validations: workspace.validations.length,
    },
    metrics: s,
    gatesPassed: `${passedCount}/${gateReport.gates.length}`,
    gates: gateReport.gates.map((g) => ({ stage: g.stage, passed: g.passed })),
  };

  if (flags.json) {
    console.log(JSON.stringify(statusObj, null, 2));
    return 0;
  }

  console.log(`\nV-Blueprint Telemetry — ${statusObj.project} (tailoring: ${statusObj.tailoring})`);
  console.log('----------------------------------------------------------------');
  console.log(
    `  Left-V Definition:   STK=${statusObj.counts.needs} | SYS=${statusObj.counts.requirements} | ARC=${statusObj.counts.subsystems} | IFC=${statusObj.counts.interfaces} | ELM=${statusObj.counts.atomicElements}`,
  );
  console.log(
    `  Right-V Assurance:   VCS=${statusObj.counts.verifications} | VAL=${statusObj.counts.validations} | GtWR Score=${s.lintScore}/100`,
  );
  console.log(
    `  Digital Thread:      Allocation=${s.allocationCoveragePct}% | Verification=${s.verificationCoveragePct}% | Validation=${s.validationCoveragePct}%`,
  );
  console.log(
    `  Stage Gates (${statusObj.gatesPassed}): ${statusObj.gates.map((g) => `${g.stage}:${g.passed ? 'OK' : '--'}`).join('  ')}`,
  );
  console.log('');
  return 0;
}
