function toArray(val) {
  if (!val) return [];
  return Array.isArray(val) ? val : [val];
}

/**
 * Build the bidirectional Requirements Verification & Traceability Matrix (RVTM)
 * and detect orphans, broken links, and unverified/unvalidated gaps.
 * @param {ReturnType<import('./parser.mjs').loadWorkspace>} workspace
 */
export function buildTraceabilityReport(workspace) {
  const needIds = new Set(workspace.needs.map((n) => n.id));
  const reqIds = new Set(workspace.requirements.map((r) => r.id));
  const arcIds = new Set(workspace.arcIds);
  const ifcIds = new Set(workspace.ifcIds);
  const elemIds = new Set(workspace.atomicElements.map((e) => e.id));

  const orphanRequirements = [];
  const unallocatedRequirements = [];
  const unverifiedRequirements = [];
  const unvalidatedNeeds = [];
  const brokenLinks = [];

  // Map requirement -> allocated atomic elements
  const reqToElements = new Map();
  for (const elem of workspace.atomicElements) {
    const reqRefs = toArray(elem.meta.satisfies || elem.meta.requirements || elem.meta.parent_ids);
    const arcRefs = toArray(elem.meta.architecture_id || elem.meta.subsystem);
    const ifcRefs = toArray(elem.meta.interfaces);

    for (const ref of reqRefs) {
      if (!reqIds.has(ref)) {
        brokenLinks.push({ source: elem.id, target: ref, reason: 'Unknown SYS requirement ID' });
      } else {
        if (!reqToElements.has(ref)) reqToElements.set(ref, []);
        reqToElements.get(ref).push(elem.id);
      }
    }

    for (const arcRef of arcRefs) {
      if (arcIds.size > 0 && !arcIds.has(arcRef)) {
        brokenLinks.push({ source: elem.id, target: arcRef, reason: 'Unknown ARC subsystem ID' });
      }
    }

    for (const ifcRef of ifcRefs) {
      if (ifcIds.size > 0 && !ifcIds.has(ifcRef)) {
        brokenLinks.push({ source: elem.id, target: ifcRef, reason: 'Unknown IFC interface ID' });
      }
    }
  }

  // Map requirement -> Verification Compliance Sheets
  const reqToVcs = new Map();
  for (const vcs of workspace.verifications) {
    const targets = toArray(vcs.meta.requirement_id || vcs.meta.requirement_ids || vcs.meta.verifies);
    for (const target of targets) {
      if (!reqIds.has(target) && !elemIds.has(target) && !ifcIds.has(target)) {
        brokenLinks.push({ source: vcs.id, target, reason: 'Unknown verification target ID' });
      }
      if (!reqToVcs.has(target)) reqToVcs.set(target, []);
      reqToVcs.get(target).push(vcs);
    }
  }

  // Map stakeholder need -> Validation sheets
  const needToVal = new Map();
  for (const val of workspace.validations) {
    const targets = toArray(val.meta.need_id || val.meta.need_ids || val.meta.validates);
    for (const target of targets) {
      if (!needIds.has(target)) {
        brokenLinks.push({ source: val.id, target, reason: 'Unknown STK need ID' });
      } else {
        if (!needToVal.has(target)) needToVal.set(target, []);
        needToVal.get(target).push(val);
      }
    }
  }

  for (const need of workspace.needs) {
    const vals = needToVal.get(need.id) || [];
    const passed = vals.some((v) => String(v.meta.status).toLowerCase() === 'passed');
    if (!passed) {
      unvalidatedNeeds.push(need.id);
    }
  }

  const rvtmRows = [];
  for (const req of workspace.requirements) {
    const parents = toArray(req.meta.parent_id || req.meta.parent);
    if (parents.length === 0) {
      orphanRequirements.push(req.id);
    } else {
      for (const p of parents) {
        if (!needIds.has(p) && !reqIds.has(p)) {
          brokenLinks.push({ source: req.id, target: p, reason: 'Parent STK/SYS ID not found' });
        }
      }
    }

    const allocatedArcs = toArray(req.meta.allocation || req.meta.architecture_id);
    for (const arcRef of allocatedArcs) {
      if (arcIds.size > 0 && !arcIds.has(arcRef)) {
        brokenLinks.push({ source: req.id, target: arcRef, reason: 'Unknown ARC subsystem ID' });
      }
    }

    const elements = reqToElements.get(req.id) || [];
    if (elements.length === 0) {
      unallocatedRequirements.push(req.id);
    }

    const vcsList = reqToVcs.get(req.id) || [];
    const hasPassedVcs = vcsList.some(
      (v) =>
        String(v.meta.status).toLowerCase() === 'passed' &&
        Boolean(v.meta.evidence || v.meta.evidence_path),
    );
    if (!hasPassedVcs) {
      unverifiedRequirements.push(req.id);
    }

    rvtmRows.push({
      reqId: req.id,
      parentIds: parents,
      architectureIds: allocatedArcs,
      elementIds: elements,
      method: req.meta.verification_method || 'Unset',
      vcsIds: vcsList.map((v) => v.id),
      status: hasPassedVcs ? 'verified' : vcsList.length > 0 ? 'pending' : 'missing',
    });
  }

  const reqTotal = workspace.requirements.length;
  const needTotal = workspace.needs.length;
  const allocationCoveragePct =
    reqTotal === 0 ? 0 : Math.round(((reqTotal - unallocatedRequirements.length) / reqTotal) * 100);
  const verificationCoveragePct =
    reqTotal === 0 ? 0 : Math.round(((reqTotal - unverifiedRequirements.length) / reqTotal) * 100);
  const validationCoveragePct =
    needTotal === 0 ? 0 : Math.round(((needTotal - unvalidatedNeeds.length) / needTotal) * 100);

  return {
    metrics: {
      needsCount: needTotal,
      requirementsCount: reqTotal,
      subsystemsCount: arcIds.size,
      interfacesCount: ifcIds.size,
      atomicElementsCount: workspace.atomicElements.length,
      vcsCount: workspace.verifications.length,
      valCount: workspace.validations.length,
      allocationCoveragePct,
      verificationCoveragePct,
      validationCoveragePct,
    },
    orphanRequirements,
    unallocatedRequirements,
    unverifiedRequirements,
    unvalidatedNeeds,
    brokenLinks,
    rvtmRows,
    complete:
      reqTotal > 0 &&
      needTotal > 0 &&
      orphanRequirements.length === 0 &&
      unallocatedRequirements.length === 0 &&
      unverifiedRequirements.length === 0 &&
      unvalidatedNeeds.length === 0 &&
      brokenLinks.length === 0,
  };
}

/**
 * Render a deterministic Markdown RVTM document.
 * @param {ReturnType<typeof buildTraceabilityReport>} report
 * @param {string} projectName
 */
export function formatRvtmMarkdown(report, projectName = 'Project') {
  const lines = [
    '---',
    'id: RVTM-001',
    `project: "${projectName}"`,
    'generated_by: "v-blueprint trace --write"',
    '---',
    '',
    `# Requirements Verification & Traceability Matrix (RVTM) — ${projectName}`,
    '',
    `- **Allocation Coverage**: ${report.metrics.allocationCoveragePct}%`,
    `- **Verification Coverage**: ${report.metrics.verificationCoveragePct}%`,
    `- **Validation Coverage**: ${report.metrics.validationCoveragePct}%`,
    `- **Broken Links**: ${report.brokenLinks.length}`,
    '',
    '| Requirement | Parent Need(s) | Architecture (`ARC-*`) | Atomic Elements (`ELM-*`) | Method | VCS Sheet(s) | Status |',
    '|---|---|---|---|---|---|---|',
  ];

  for (const row of report.rvtmRows) {
    lines.push(
      `| ${row.reqId} | ${row.parentIds.join(', ') || '—'} | ${row.architectureIds.join(', ') || '—'} | ${row.elementIds.join(', ') || '—'} | ${row.method} | ${row.vcsIds.join(', ') || '—'} | ${row.status} |`,
    );
  }

  lines.push('');
  return lines.join('\n');
}
