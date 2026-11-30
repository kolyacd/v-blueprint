import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const PACKAGE_ROOT = path.resolve(__dirname, '..', '..');

export const SUPPORTED_TOOLS = ['claude', 'antigravity', 'codex', 'copilot', 'opencode'];

function sha256(content) {
  return crypto.createHash('sha256').update(content).digest('hex');
}

function ensureDir(dirPath) {
  fs.mkdirSync(dirPath, { recursive: true });
}

function copyTree(srcDir, destDir, { overwrite = false, replacements = {}, managedFiles = [] } = {}) {
  const entries = fs.readdirSync(srcDir, { withFileTypes: true });
  for (const entry of entries) {
    const srcPath = path.join(srcDir, entry.name);
    const destPath = path.join(destDir, entry.name);
    if (entry.isDirectory()) {
      ensureDir(destPath);
      copyTree(srcPath, destPath, { overwrite, replacements, managedFiles });
    } else if (entry.isFile()) {
      let content = fs.readFileSync(srcPath, 'utf8');
      for (const [key, value] of Object.entries(replacements)) {
        content = content.replaceAll(key, value);
      }
      if (!fs.existsSync(destPath) || overwrite) {
        ensureDir(path.dirname(destPath));
        fs.writeFileSync(destPath, content, 'utf8');
      }
      managedFiles.push({
        path: destPath,
        checksum: sha256(fs.readFileSync(destPath, 'utf8')),
      });
    }
  }
}

function buildInstructionBanner(projectName) {
  return [
    `# V-Blueprint Systems Engineering Instructions (${projectName})`,
    '',
    'This repository uses **V-Blueprint** (INCOSE SEH v5 + V-Model + GtWR v4) for traceable AI software engineering.',
    '',
    '1. All persistent systems engineering artifacts live under `.vblueprint/` (`01-concept` through `08-governance`).',
    '2. Follow the V-Model left-to-right loop: `/v-concept` -> `/v-needs` -> `/v-requirements` -> `/v-architect` -> `/v-atomize` -> `/v-implement` -> `/v-integrate` -> `/v-verify` -> `/v-validate`.',
    '3. Before claiming completion, run:',
    '   - `v-blueprint lint --dir .` (verify GtWR compliance)',
    '   - `v-blueprint trace --dir .` (verify 100% RVTM traceability)',
    '   - `v-blueprint gate --dir .` (verify Stage Gate readiness)',
    '',
  ].join('\n');
}

/**
 * Install `.vblueprint/` templates and selected AI tool adapters into `targetDir`.
 * @param {{
 *   targetDir: string,
 *   projectName?: string,
 *   tools?: string[],
 *   tailoring?: 'entry' | 'standard' | 'aerospace',
 *   force?: boolean
 * }} options
 */
export function installBlueprintWorkspace({
  targetDir,
  projectName,
  tools = ['antigravity', 'claude'],
  tailoring = 'standard',
  force = false,
}) {
  const absTarget = path.resolve(targetDir);
  const resolvedName = projectName || path.basename(absTarget);
  const blueprintDir = path.join(absTarget, '.vblueprint');
  const templatesDir = path.join(PACKAGE_ROOT, 'templates');
  const skillsDir = path.join(PACKAGE_ROOT, 'skills');

  const validTools = tools.filter((t) => SUPPORTED_TOOLS.includes(t));
  const managedFiles = [];

  ensureDir(blueprintDir);
  copyTree(templatesDir, blueprintDir, {
    overwrite: force,
    replacements: {
      '__PROJECT_NAME__': resolvedName,
      '__TAILORING__': tailoring,
    },
    managedFiles,
  });

  // Always write fresh config when force or absent
  const configPath = path.join(blueprintDir, 'config.json');
  const configData = {
    project: resolvedName,
    tailoring,
    version: '1.0.0',
    tools: validTools,
    standards: ['INCOSE-SEH-5E', 'ISO-IEC-IEEE-15288-2023', 'INCOSE-GtWR-v4', 'NASA-SP-2011-6128'],
  };
  if (!fs.existsSync(configPath) || force) {
    fs.writeFileSync(configPath, `${JSON.stringify(configData, null, 2)}\n`, 'utf8');
  }

  const skillDirs = fs
    .readdirSync(skillsDir, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();

  const adapterFiles = [];

  for (const tool of validTools) {
    if (tool === 'claude' || tool === 'antigravity' || tool === 'codex' || tool === 'opencode') {
      const baseFolder =
        tool === 'claude'
          ? path.join(absTarget, '.claude', 'skills')
          : tool === 'antigravity'
            ? path.join(absTarget, '.agent', 'skills')
            : tool === 'codex'
              ? path.join(absTarget, '.codex', 'skills')
              : path.join(absTarget, '.opencode', 'skills');

      for (const skillName of skillDirs) {
        const srcSkill = path.join(skillsDir, skillName, 'SKILL.md');
        const destSkill = path.join(baseFolder, `v-${skillName}`, 'SKILL.md');
        ensureDir(path.dirname(destSkill));
        const content = fs.readFileSync(srcSkill, 'utf8');
        fs.writeFileSync(destSkill, content, 'utf8');
        adapterFiles.push({
          tool,
          path: path.relative(absTarget, destSkill),
          checksum: sha256(content),
        });
      }

      if (tool === 'claude') {
        const claudeMd = path.join(absTarget, 'CLAUDE.md');
        if (!fs.existsSync(claudeMd) || force) {
          const banner = buildInstructionBanner(resolvedName);
          fs.writeFileSync(claudeMd, banner, 'utf8');
          adapterFiles.push({
            tool: 'claude',
            path: 'CLAUDE.md',
            checksum: sha256(banner),
          });
        }
      }

      if (tool === 'codex') {
        const agentsMd = path.join(absTarget, 'AGENTS.md');
        if (!fs.existsSync(agentsMd) || force) {
          const banner = buildInstructionBanner(resolvedName);
          fs.writeFileSync(agentsMd, banner, 'utf8');
          adapterFiles.push({
            tool: 'codex',
            path: 'AGENTS.md',
            checksum: sha256(banner),
          });
        }
      }
    }

    if (tool === 'copilot') {
      const copilotInstr = path.join(absTarget, '.github', 'copilot-instructions.md');
      ensureDir(path.dirname(copilotInstr));
      if (!fs.existsSync(copilotInstr) || force) {
        const banner = buildInstructionBanner(resolvedName);
        fs.writeFileSync(copilotInstr, banner, 'utf8');
        adapterFiles.push({
          tool: 'copilot',
          path: '.github/copilot-instructions.md',
          checksum: sha256(banner),
        });
      }

      const promptsDir = path.join(absTarget, '.github', 'prompts');
      ensureDir(promptsDir);
      for (const skillName of skillDirs) {
        const srcSkill = path.join(skillsDir, skillName, 'SKILL.md');
        const destPrompt = path.join(promptsDir, `v-${skillName}.prompt.md`);
        const content = fs.readFileSync(srcSkill, 'utf8');
        fs.writeFileSync(destPrompt, content, 'utf8');
        adapterFiles.push({
          tool: 'copilot',
          path: path.relative(absTarget, destPrompt),
          checksum: sha256(content),
        });
      }
    }
  }

  const stateDir = path.join(blueprintDir, '.state');
  ensureDir(stateDir);
  const manifest = {
    schemaVersion: 1,
    framework: 'v-blueprint',
    version: '1.0.0',
    installedAt: new Date().toISOString(),
    project: resolvedName,
    tailoring,
    tools: validTools,
    skillsInstalled: skillDirs.map((s) => `v-${s}`),
    adapters: adapterFiles,
  };
  fs.writeFileSync(path.join(stateDir, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');

  return {
    projectDir: absTarget,
    blueprintDir,
    tools: validTools,
    skillsCount: skillDirs.length,
    adaptersCount: adapterFiles.length,
    manifest,
  };
}
