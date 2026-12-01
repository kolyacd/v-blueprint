import path from 'node:path';
import readline from 'node:readline/promises';
import { detectBrownfield } from '../engine/reverse.mjs';
import { installBlueprintWorkspace, SUPPORTED_TOOLS } from '../adapters/installer.mjs';

function printGreenfieldNextSteps() {
  console.log('\nNext steps:');
  console.log('  1. Open your AI coding assistant and run /v-concept to frame the idea & boundary.');
  console.log('  2. Check requirements quality anytime with: v-blueprint lint --dir .');
  console.log('  3. Audit RVTM traceability & stage gates with: v-blueprint trace --dir . && v-blueprint gate --dir .\n');
}

function printBrownfieldNextSteps(existing) {
  console.log(`\nExisting codebase detected (${existing.sourceFilesCount} source files; ${existing.detectedStack.join(', ') || 'stack unknown'}).`);
  console.log('Next steps:');
  console.log('  1. Map what the code does today: v-blueprint adopt --dir . --intent "<original purpose>" --write');
  console.log('  2. In your AI coding assistant run /v-adopt, then /v-gap to turn the gaps into SYS-*, ELM-* and VCS-* work.');
  console.log('  3. Audit RVTM traceability & stage gates with: v-blueprint trace --dir . && v-blueprint gate --dir .\n');
}

export async function runInit(flags) {
  const targetDir = path.resolve(flags.dir || process.cwd());
  let projectName = flags.name || path.basename(targetDir);
  let tailoring = flags.tailoring || 'standard';
  let tools = flags.tools
    ? String(flags.tools)
        .split(',')
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean)
    : ['antigravity', 'claude'];

  const isInteractive = process.stdin.isTTY && !flags.yes && !flags.tools;
  if (isInteractive) {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    try {
      const nameAns = await rl.question(`Project name (${projectName}): `);
      if (nameAns.trim()) projectName = nameAns.trim();

      const tailorAns = await rl.question('Tailoring rigor [entry | standard | aerospace] (standard): ');
      if (['entry', 'standard', 'aerospace'].includes(tailorAns.trim().toLowerCase())) {
        tailoring = tailorAns.trim().toLowerCase();
      }

      const toolsAns = await rl.question(
        `AI tool adapters comma-separated [${SUPPORTED_TOOLS.join(', ')}] (antigravity,claude): `,
      );
      if (toolsAns.trim()) {
        tools = toolsAns
          .split(',')
          .map((s) => s.trim().toLowerCase())
          .filter((t) => SUPPORTED_TOOLS.includes(t));
      }
    } finally {
      rl.close();
    }
  }

  // Detect before installing so adapter files never count toward the threshold.
  let existing = { brownfield: false, sourceFilesCount: 0, detectedStack: [] };
  try {
    existing = detectBrownfield(targetDir);
  } catch {
    // Detection only tailors the next-step hints; it must never block the install.
  }
  const result = installBlueprintWorkspace({
    targetDir,
    projectName,
    tools,
    tailoring,
    force: Boolean(flags.force),
  });

  if (flags.json) {
    console.log(JSON.stringify({ ...result, brownfield: existing.brownfield, detectedStack: existing.detectedStack }, null, 2));
    return 0;
  }

  console.log(`\nV-Blueprint initialized in ${result.blueprintDir}`);
  console.log(`  Project:   ${projectName}`);
  console.log(`  Tailoring: ${tailoring}`);
  console.log(`  Adapters:  ${result.tools.join(', ') || 'none'} (${result.adaptersCount} files)`);
  console.log(`  Skills:    ${result.skillsCount} INCOSE V-Model skills installed`);
  if (existing.brownfield) {
    printBrownfieldNextSteps(existing);
  } else {
    printGreenfieldNextSteps();
  }
  return 0;
}
