import fs from 'node:fs';
import path from 'node:path';
import { installBlueprintWorkspace } from '../adapters/installer.mjs';
import { analyzeLegacyRepository, formatReverseGapMarkdown } from '../engine/reverse.mjs';

function buildDraftPbs(report) {
  return [
    '---',
    'id: PBS-001',
    `project: "${report.project}"`,
    'baseline: ABL-AS-BUILT',
    '---',
    '',
    `# As-Built Product Breakdown Structure (PBS) — ${report.project}`,
    '',
    'Reverse-engineered from existing repository structure via `v-blueprint adopt --write`.',
    '',
    '| Subsystem ID | Name | Files | Tests | LOC | Sample Files |',
    '|---|---|---|---|---|---|',
    ...report.subsystems.map(
      (s) => `| \`${s.id}\` | \`${s.name}\` | ${s.fileCount} | ${s.testCount} | ${s.loc} | ${s.sampleFiles.slice(0, 3).join(', ')} |`,
    ),
    '',
  ].join('\n');
}

function buildDraftInterfaces(report) {
  const rows =
    report.interfaces.length > 0
      ? report.interfaces.map((i) => `| \`${i.id}\` | ${i.kind} | \`${i.source}\` | ${i.target} | ${i.detail} |`)
      : ['| `IFC-001` | Runtime Boundary | `root` | External | Document primary API/CLI interfaces here |'];

  return [
    '---',
    'id: N2-001',
    `project: "${report.project}"`,
    '---',
    '',
    `# As-Built N² Interface Matrix — ${report.project}`,
    '',
    '| Interface ID | Kind | Source | Target | Observed Contract |',
    '|---|---|---|---|---|',
    ...rows,
    '',
  ].join('\n');
}

export function runAdopt(flags) {
  const targetDir = path.resolve(flags.dir || process.cwd());
  const intent = typeof flags.intent === 'string' ? flags.intent : '';
  const report = analyzeLegacyRepository(targetDir, { intent });

  if (flags.write) {
    const blueprintDir = path.join(targetDir, '.vblueprint');
    if (!fs.existsSync(blueprintDir)) {
      const tools = flags.tools
        ? String(flags.tools)
            .split(',')
            .map((s) => s.trim())
        : ['antigravity', 'claude'];
      installBlueprintWorkspace({
        targetDir,
        projectName: report.project,
        tools,
        tailoring: flags.tailoring || 'standard',
      });
    }

    const govDir = path.join(blueprintDir, '08-governance');
    fs.mkdirSync(govDir, { recursive: true });
    fs.writeFileSync(path.join(govDir, 'reverse-gap-report.md'), formatReverseGapMarkdown(report), 'utf8');

    const archDir = path.join(blueprintDir, '04-architecture');
    fs.mkdirSync(archDir, { recursive: true });
    const pbsPath = path.join(archDir, 'pbs-architecture.md');
    const n2Path = path.join(archDir, 'interfaces-n2.md');
    if (!fs.existsSync(pbsPath) || flags.force) {
      fs.writeFileSync(pbsPath, buildDraftPbs(report), 'utf8');
    }
    if (!fs.existsSync(n2Path) || flags.force) {
      fs.writeFileSync(n2Path, buildDraftInterfaces(report), 'utf8');
    }
  }

  if (flags.json) {
    console.log(JSON.stringify(report, null, 2));
    return 0;
  }

  console.log(`\nReverse-V As-Built & Mission-Gap Audit — ${report.project}`);
  console.log('================================================================');
  console.log(`  Stack:           ${report.stack.join(', ') || 'Generic'}`);
  console.log(
    `  As-Built Code:   ${report.summary.sourceFilesCount} files (${report.summary.totalLoc} LOC) | ${report.summary.testFilesCount} test files`,
  );
  console.log(
    `  Architecture:    ${report.summary.subsystemsCount} ARC-* subsystems | ${report.summary.interfacesCount} IFC-* interfaces`,
  );
  console.log(`  Alignment Score: ${report.summary.alignmentScore}/100 (intent source: ${report.intentSource})\n`);

  console.log('1. What It Does Today (As-Built Subsystems):');
  for (const s of report.subsystems.slice(0, 8)) {
    console.log(
      `   - ${s.id} ${s.name.padEnd(24)} files=${String(s.fileCount).padEnd(3)} tests=${String(s.testCount).padEnd(3)} loc=${s.loc}`,
    );
  }

  if (report.matchedCapabilities.length > 0) {
    console.log('\n2. Original Intent Goals Evidenced in Code:');
    for (const m of report.matchedCapabilities) {
      console.log(`   ✓ ${m.clause} [${m.matchedKeywords.join(', ')}]`);
    }
  }

  console.log('\n3. Mission Gaps & Verification Blind Spots:');
  if (
    report.missingFromIntent.length === 0 &&
    report.untestedBlindSpots.length === 0 &&
    report.monolithHotspots.length === 0 &&
    report.governanceGaps.length === 0
  ) {
    console.log('   ✓ No major gaps detected.');
  } else {
    for (const g of report.missingFromIntent) {
      console.log(`   ✗ [MISSING INTENT] ${g.clause} (no evidence for: ${g.missingKeywords.join(', ')})`);
    }
    for (const u of report.untestedBlindSpots.slice(0, 6)) {
      console.log(`   ! [UNTESTED]       ${u.arcId} (${u.subsystem} — ${u.loc} LOC, 0 tests)`);
    }
    for (const mono of report.monolithHotspots.slice(0, 5)) {
      console.log(`   ! [NON-ATOMIC]     ${mono.relPath} (${mono.loc} LOC > 300)`);
    }
    for (const gov of report.governanceGaps) {
      console.log(`   ! [GOVERNANCE]     ${gov}`);
    }
  }

  if (report.remediationPlan.length > 0) {
    console.log('\n4. Recommended Reverse-V Remediation Steps:');
    report.remediationPlan.slice(0, 6).forEach((step, idx) => {
      console.log(`   ${idx + 1}. ${step}`);
    });
  }

  if (flags.write) {
    console.log('\nSaved report to .vblueprint/08-governance/reverse-gap-report.md');
  }
  console.log('');
  return 0;
}
