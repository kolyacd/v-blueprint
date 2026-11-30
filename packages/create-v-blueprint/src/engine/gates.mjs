import { lintWorkspaceRequirements } from './gtwr-rules.mjs';
import { buildTraceabilityReport } from './traceability.mjs';

/**
 * Evaluate tailored V-Model Stage Gates: SRR -> PDR -> CDR -> SVR -> ORR.
 * @param {ReturnType<import('./parser.mjs').loadWorkspace>} workspace
 * @param {string} [targetStage]
 */
export function evaluateStageGates(workspace, targetStage = '') {
  const lint = lintWorkspaceRequirements(workspace);
  const trace = buildTraceabilityReport(workspace);

  const hasConops = Boolean(workspace.conops && workspace.conops.body.length > 40);
  const hasNeeds = workspace.needs.length > 0;
  const hasReqs = workspace.requirements.length > 0;
  const hasPbs = Boolean(workspace.pbsArchitecture && workspace.arcIds.length > 0);
  const hasInterfaces = Boolean(workspace.interfacesN2 && workspace.ifcIds.length > 0);
  const allReqsHaveArc =
    hasReqs &&
    workspace.requirements.every((r) => {
      const alloc = r.meta.allocation || r.meta.architecture_id;
      return Array.isArray(alloc) ? alloc.length > 0 : Boolean(alloc);
    });
  const allReqsHavePlannedVcs =
    hasReqs && trace.rvtmRows.every((row) => row.vcsIds.length > 0);

  const gates = [
    {
      stage: 'SRR',
      name: 'System Requirements Review',
      baseline: 'CBL -> SBL (60%)',
      checks: [
        { label: 'ConOps & System Boundary defined (01-concept/conops.md)', passed: hasConops },
        { label: 'At least one Stakeholder Need (STK-*) defined', passed: hasNeeds },
        { label: 'At least one System Requirement (SYS-*) defined', passed: hasReqs },
        { label: 'Zero INCOSE GtWR v4 error-level violations', passed: lint.totalErrors === 0 },
        { label: '100% of SYS-* trace upward to STK-* parents', passed: hasReqs && trace.orphanRequirements.length === 0 },
      ],
    },
    {
      stage: 'PDR',
      name: 'Preliminary Design Review',
      baseline: 'SBL -> Architecture',
      checks: [
        { label: 'Product Breakdown Structure defines ARC-* subsystems', passed: hasPbs },
        { label: 'N² Interface Matrix defines IFC-* boundary contracts', passed: hasInterfaces },
        { label: 'Every SYS-* requirement is allocated to an ARC-* subsystem', passed: allReqsHaveArc },
      ],
    },
    {
      stage: 'CDR',
      name: 'Critical Design Review (Ready for Build)',
      baseline: 'ABL (90%)',
      checks: [
        { label: '100% of SYS-* decomposed into atomic ELM-* elements', passed: hasReqs && trace.unallocatedRequirements.length === 0 },
        { label: 'Left-side V&V plan created (every SYS-* linked to a VCS-*)', passed: allReqsHavePlannedVcs },
        { label: 'Zero broken ID references across the workspace', passed: trace.brokenLinks.length === 0 },
      ],
    },
    {
      stage: 'SVR',
      name: 'System Verification Review',
      baseline: 'FBL (100%)',
      checks: [
        { label: '100% of SYS-* verified with passed VCS-* & objective evidence', passed: hasReqs && trace.metrics.verificationCoveragePct === 100 },
        { label: 'Zero broken verification links', passed: trace.brokenLinks.length === 0 },
      ],
    },
    {
      stage: 'ORR',
      name: 'Operational Readiness Review (Validation Sign-Off)',
      baseline: 'Release Baseline',
      checks: [
        { label: 'SVR passed completely', passed: hasReqs && trace.metrics.verificationCoveragePct === 100 },
        { label: '100% of STK-* validated via operational VAL-* evidence', passed: hasNeeds && trace.metrics.validationCoveragePct === 100 },
      ],
    },
  ].map((gate) => ({
    ...gate,
    passed: gate.checks.every((c) => c.passed),
  }));

  const filtered = targetStage
    ? gates.filter((g) => g.stage.toUpperCase() === targetStage.toUpperCase())
    : gates;

  return {
    allPassed: filtered.length > 0 && filtered.every((g) => g.passed),
    gates: filtered,
    summary: {
      lintScore: lint.averageScore,
      allocationCoveragePct: trace.metrics.allocationCoveragePct,
      verificationCoveragePct: trace.metrics.verificationCoveragePct,
      validationCoveragePct: trace.metrics.validationCoveragePct,
    },
  };
}
