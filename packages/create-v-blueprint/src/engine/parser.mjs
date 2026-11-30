import fs from 'node:fs';
import path from 'node:path';

/**
 * Strip matching single or double quotes from a scalar string.
 * @param {string} raw
 * @returns {string}
 */
function unquote(raw) {
  const trimmed = raw.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

/**
 * Parse a simple YAML scalar or inline array value.
 * @param {string} raw
 * @returns {string | number | boolean | string[]}
 */
function parseScalar(raw) {
  const trimmed = raw.trim();
  if (trimmed === 'true') return true;
  if (trimmed === 'false') return false;
  if (/^-?\d+(\.\d+)?$/.test(trimmed)) return Number(trimmed);
  if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
    const inner = trimmed.slice(1, -1).trim();
    if (!inner) return [];
    return inner
      .split(',')
      .map((item) => unquote(item))
      .filter(Boolean);
  }
  return unquote(trimmed);
}

/**
 * Parse YAML-like frontmatter from a Markdown file.
 * Supports scalars, inline arrays `[A, B]`, and multi-line `- item` lists.
 * @param {string} content
 * @returns {{ meta: Record<string, any>, body: string }}
 */
export function parseFrontmatter(content) {
  const normalized = content.replace(/\r\n/g, '\n');
  if (!normalized.startsWith('---\n')) {
    return { meta: {}, body: normalized.trim() };
  }

  const endIndex = normalized.indexOf('\n---\n', 4);
  const altEndIndex = endIndex === -1 ? normalized.indexOf('\n---', 4) : endIndex;
  if (altEndIndex === -1) {
    return { meta: {}, body: normalized.trim() };
  }

  const rawHeader = normalized.slice(4, altEndIndex);
  const body = normalized.slice(altEndIndex + 4).replace(/^\n+/, '').trim();
  const meta = {};
  let currentListKey = null;

  for (const line of rawHeader.split('\n')) {
    if (!line.trim() || line.trim().startsWith('#')) {
      continue;
    }

    const listMatch = line.match(/^\s*-\s+(.*)$/);
    if (listMatch && currentListKey) {
      if (!Array.isArray(meta[currentListKey])) {
        meta[currentListKey] = [];
      }
      meta[currentListKey].push(parseScalar(listMatch[1]));
      continue;
    }

    const kvMatch = line.match(/^([A-Za-z0-9_.-]+):\s*(.*)$/);
    if (!kvMatch) {
      currentListKey = null;
      continue;
    }

    const [, key, rawValue] = kvMatch;
    if (rawValue.trim() === '') {
      meta[key] = [];
      currentListKey = key;
    } else {
      meta[key] = parseScalar(rawValue);
      currentListKey = null;
    }
  }

  return { meta, body };
}

/**
 * Extract the primary normative statement from a Markdown body or frontmatter.
 * Priority: explicit `meta.statement`, `## Statement` section, or `> ...` blockquote.
 * @param {Record<string, any>} meta
 * @param {string} body
 * @returns {string}
 */
export function extractStatement(meta, body) {
  if (typeof meta.statement === 'string' && meta.statement.trim()) {
    return meta.statement.trim();
  }

  const sectionMatch = body.match(/##\s+(?:Statement|Enunciado)\s*\n+([\s\S]*?)(?:\n##\s+|\n*$)/i);
  if (sectionMatch) {
    const lines = sectionMatch[1]
      .split('\n')
      .map((l) => l.replace(/^>\s*/, '').trim())
      .filter(Boolean);
    if (lines.length > 0) {
      return lines.join(' ');
    }
  }

  const quoteMatch = body.match(/^>\s+(.+)$/m);
  if (quoteMatch) {
    return quoteMatch[1].trim();
  }

  return '';
}

/**
 * Extract unique prefixed IDs (e.g. ARC-001, IFC-002) mentioned in text.
 * @param {string} text
 * @param {string} prefix
 * @returns {string[]}
 */
export function extractIds(text, prefix) {
  const regex = new RegExp(`\\b${prefix}-\\d{2,4}\\b`, 'g');
  const matches = text.match(regex) || [];
  return [...new Set(matches)].sort();
}

/**
 * Read all Markdown files matching an optional prefix in a directory.
 * @param {string} dirPath
 * @param {string} [filePrefix]
 */
function readArtifactDir(dirPath, filePrefix = '') {
  if (!fs.existsSync(dirPath)) return [];
  const entries = fs.readdirSync(dirPath, { withFileTypes: true });
  return entries
    .filter(
      (entry) =>
        entry.isFile() &&
        entry.name.endsWith('.md') &&
        (!filePrefix || entry.name.startsWith(filePrefix)),
    )
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((entry) => {
      const filePath = path.join(dirPath, entry.name);
      const raw = fs.readFileSync(filePath, 'utf8');
      const { meta, body } = parseFrontmatter(raw);
      const fallbackId = entry.name.replace(/\.md$/, '');
      return {
        id: typeof meta.id === 'string' && meta.id ? meta.id : fallbackId,
        fileName: entry.name,
        filePath,
        meta,
        body,
        statement: extractStatement(meta, body),
      };
    });
}

function readOptionalFile(filePath) {
  if (!fs.existsSync(filePath)) return null;
  const raw = fs.readFileSync(filePath, 'utf8');
  const { meta, body } = parseFrontmatter(raw);
  return { filePath, raw, meta, body };
}

/**
 * Resolve the `.vblueprint` root directory given a project root or `.vblueprint` path.
 * @param {string} targetDir
 * @returns {{ projectDir: string, blueprintDir: string }}
 */
export function resolveBlueprintDirs(targetDir = process.cwd()) {
  const abs = path.resolve(targetDir);
  if (path.basename(abs) === '.vblueprint') {
    return { projectDir: path.dirname(abs), blueprintDir: abs };
  }
  return { projectDir: abs, blueprintDir: path.join(abs, '.vblueprint') };
}

/**
 * Load the entire `.vblueprint` Systems Engineering workspace.
 * @param {string} targetDir
 */
export function loadWorkspace(targetDir = process.cwd()) {
  const { projectDir, blueprintDir } = resolveBlueprintDirs(targetDir);
  if (!fs.existsSync(blueprintDir)) {
    throw new Error(`No .vblueprint directory found in ${projectDir}. Run "v-blueprint init" first.`);
  }

  const configPath = path.join(blueprintDir, 'config.json');
  const config = fs.existsSync(configPath)
    ? JSON.parse(fs.readFileSync(configPath, 'utf8'))
    : { project: path.basename(projectDir), tailoring: 'standard', version: '1.0.0' };

  const manifestPath = path.join(blueprintDir, '.state', 'manifest.json');
  const manifest = fs.existsSync(manifestPath)
    ? JSON.parse(fs.readFileSync(manifestPath, 'utf8'))
    : null;

  const conops = readOptionalFile(path.join(blueprintDir, '01-concept', 'conops.md'));
  const stakeholders = readOptionalFile(path.join(blueprintDir, '02-needs', 'stakeholders.md'));
  const needs = readArtifactDir(path.join(blueprintDir, '02-needs'), 'STK-');
  const glossary = readOptionalFile(path.join(blueprintDir, '03-requirements', 'glossary.md'));
  const requirements = readArtifactDir(path.join(blueprintDir, '03-requirements'), 'SYS-');
  const pbsArchitecture = readOptionalFile(path.join(blueprintDir, '04-architecture', 'pbs-architecture.md'));
  const interfacesN2 = readOptionalFile(path.join(blueprintDir, '04-architecture', 'interfaces-n2.md'));
  const atomicElements = readArtifactDir(path.join(blueprintDir, '05-atomic'), 'ELM-');
  const verifications = readArtifactDir(path.join(blueprintDir, '06-verification'), 'VCS-');
  const validations = readArtifactDir(path.join(blueprintDir, '07-validation'), 'VAL-');
  const riskRegister = readOptionalFile(path.join(blueprintDir, '08-governance', 'risk-register.md'));
  const decisionRegister = readOptionalFile(path.join(blueprintDir, '08-governance', 'decision-register.md'));
  const gatesLog = readOptionalFile(path.join(blueprintDir, '08-governance', 'gates-log.md'));

  const arcIds = pbsArchitecture ? extractIds(pbsArchitecture.raw, 'ARC') : [];
  const ifcIds = interfacesN2 ? extractIds(interfacesN2.raw, 'IFC') : [];

  return {
    projectDir,
    blueprintDir,
    config,
    manifest,
    conops,
    stakeholders,
    needs,
    glossary,
    requirements,
    pbsArchitecture,
    interfacesN2,
    arcIds,
    ifcIds,
    atomicElements,
    verifications,
    validations,
    riskRegister,
    decisionRegister,
    gatesLog,
  };
}
