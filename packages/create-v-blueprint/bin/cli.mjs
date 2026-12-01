#!/usr/bin/env node
import { runInit } from '../src/commands/init.mjs';
import { runLint } from '../src/commands/lint.mjs';
import { runTrace } from '../src/commands/trace.mjs';
import { runGate } from '../src/commands/gate.mjs';
import { runStatus } from '../src/commands/status.mjs';
import { runDoctor } from '../src/commands/doctor.mjs';
import { runAdopt } from '../src/commands/adopt.mjs';

function parseArgs(argv) {
  const positionals = [];
  const flags = {};

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg.startsWith('--')) {
      const key = arg.slice(2);
      const next = argv[i + 1];
      if (!next || next.startsWith('--')) {
        flags[key] = true;
      } else {
        flags[key] = next;
        i += 1;
      }
    } else if (arg === '-h') {
      flags.help = true;
    } else {
      positionals.push(arg);
    }
  }
  return { command: positionals[0] || 'help', flags };
}

function printHelp() {
  console.log(`
V-Blueprint CLI — INCOSE Systems Engineering & V-Model for AI Development

Usage:
  v-blueprint <command> [options]

Commands:
  init       Scaffold .vblueprint/ workspace & AI coding tool skills
  adopt      Reverse-engineer an existing/legacy codebase (As-Built vs. Original Intent)
  lint       Validate STK-* and SYS-* statements against INCOSE GtWR v4 rules
  trace      Audit bidirectional digital thread (RVTM) & detect orphans
  gate       Evaluate V-Model Stage Gates (SRR -> PDR -> CDR -> SVR -> ORR)
  status     Print telemetry summary of Left-V definition & Right-V verification
  doctor     Verify .vblueprint/ structure & tool adapter integrity

Options:
  --dir <path>         Target repository root (defaults to current directory)
  --intent "<text>"    Original app purpose to compare against as-built legacy code (adopt)
  --exclude <dirs>     Comma-separated directory names or relative paths to skip while scanning (adopt)
  --include-ignored    Also scan directories skipped by built-in, .gitignore and virtualenv rules (adopt)
  --tools <list>       Comma-separated adapters: claude,antigravity,codex,copilot,opencode
  --tailoring <level>  Rigor profile: entry | standard | aerospace
  --stage <name>       Filter stage gate: SRR | PDR | CDR | SVR | ORR
  --write              Write generated RVTM or Reverse-V gap report into .vblueprint/
  --yes                Accept defaults without interactive prompts
  --force              Overwrite existing template files during init/adopt
  --json               Emit machine-readable JSON output
`);
}

async function main() {
  const { command, flags } = parseArgs(process.argv.slice(2));
  if (flags.help || command === 'help') {
    printHelp();
    process.exit(0);
  }

  let code = 0;
  try {
    switch (command) {
      case 'init':
        code = await runInit(flags);
        break;
      case 'adopt':
        code = runAdopt(flags);
        break;
      case 'lint':
        code = runLint(flags);
        break;
      case 'trace':
        code = runTrace(flags);
        break;
      case 'gate':
        code = runGate(flags);
        break;
      case 'status':
        code = runStatus(flags);
        break;
      case 'doctor':
        code = runDoctor(flags);
        break;
      default:
        console.error(`Unknown command: ${command}`);
        printHelp();
        code = 1;
    }
  } catch (err) {
    console.error(`Error: ${err instanceof Error ? err.message : String(err)}`);
    code = 1;
  }
  process.exit(code);
}

main();
