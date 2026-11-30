import fs from 'node:fs';
import path from 'node:path';

const IGNORED_DIRS = new Set([
  '.git',
  'node_modules',
  'dist',
  'build',
  '.next',
  '.nuxt',
  '.output',
  'vendor',
  '.pnpm-store',
  '.vblueprint',
  'coverage',
  '.turbo',
  '.cache',
  '__pycache__',
  'target',
]);

const SOURCE_EXTENSIONS = new Set([
  '.js',
  '.mjs',
  '.cjs',
  '.ts',
  '.tsx',
  '.jsx',
  '.py',
  '.go',
  '.rs',
  '.php',
  '.rb',
  '.java',
  '.kt',
  '.cs',
]);

const STOPWORDS = new Set([
  'the',
  'and',
  'for',
  'with',
  'that',
  'this',
  'from',
  'into',
  'your',
  'their',
  'have',
  'will',
  'able',
  'must',
  'shall',
  'needs',
  'need',
  'when',
  'where',
  'using',
  'para',
  'con',
  'que',
  'como',
  'los',
  'las',
  'una',
  'uno',
  'por',
  'sobre',
  'desde',
  'hasta',
  'app',
  'application',
  'system',
  'sistema',
  'software',
]);

function isTestFile(relPath) {
  const normalized = relPath.replace(/\\/g, '/').toLowerCase();
  const base = path.basename(normalized);
  return (
    normalized.includes('/test/') ||
    normalized.includes('/tests/') ||
    normalized.includes('/__tests__/') ||
    base.includes('.test.') ||
    base.includes('.spec.') ||
    base.startsWith('test_') ||
    base.endsWith('_test.go')
  );
}

function walkFiles(rootDir, currentDir = rootDir, acc = []) {
  const entries = fs.readdirSync(currentDir, { withFileTypes: true });
  for (const entry of entries) {
    if (IGNORED_DIRS.has(entry.name)) continue;
    const fullPath = path.join(currentDir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(rootDir, fullPath, acc);
    } else if (entry.isFile()) {
      acc.push({
        fullPath,
        relPath: path.relative(rootDir, fullPath).replace(/\\/g, '/'),
      });
    }
  }
  return acc;
}

function detectLanguage(ext) {
  switch (ext) {
    case '.ts':
    case '.tsx':
      return 'TypeScript';
    case '.js':
    case '.mjs':
    case '.cjs':
    case '.jsx':
      return 'JavaScript';
    case '.py':
      return 'Python';
    case '.go':
      return 'Go';
    case '.rs':
      return 'Rust';
    case '.php':
      return 'PHP';
    case '.rb':
      return 'Ruby';
    case '.java':
      return 'Java';
    case '.cs':
      return 'C#';
    default:
      return 'Other';
  }
}

function inferSubsystemKey(relPath) {
  const parts = relPath.split('/');
  if (parts.length === 1) return 'root';
  if ((parts[0] === 'src' || parts[0] === 'app' || parts[0] === 'lib' || parts[0] === 'server') && parts.length >= 3) {
    return `${parts[0]}/${parts[1]}`;
  }
  if (parts[0] === 'packages' && parts.length >= 3) {
    return `${parts[0]}/${parts[1]}`;
  }
  return parts[0];
}

function detectStack(projectDir, allRelPaths) {
  const relSet = new Set(allRelPaths);
  const stack = [];
  const dependencies = [];
  let readmeTitle = '';
  let readmeBody = '';

  if (relSet.has('package.json')) {
    stack.push('Node.js');
    try {
      const pkg = JSON.parse(fs.readFileSync(path.join(projectDir, 'package.json'), 'utf8'));
      const deps = { ...pkg.dependencies, ...pkg.devDependencies };
      dependencies.push(...Object.keys(deps));
      if (deps.react) stack.push('React');
      if (deps.next) stack.push('Next.js');
      if (deps.vite) stack.push('Vite');
      if (deps.express || deps.fastify || deps.hono) stack.push('HTTP API');
      if (deps.prisma || deps.drizzle || deps.pg || deps.mongoose || deps.sqlite3) stack.push('Database');
      if (pkg.bin) stack.push('CLI');
    } catch {
      // Ignore malformed package.json
    }
  }
  if (relSet.has('composer.json')) stack.push('PHP / Composer');
  if (relSet.has('pyproject.toml') || relSet.has('requirements.txt')) stack.push('Python');
  if (relSet.has('go.mod')) stack.push('Go');
  if (relSet.has('Cargo.toml')) stack.push('Rust');
  if (relSet.has('Dockerfile') || relSet.has('docker-compose.yml') || relSet.has('compose.yaml')) stack.push('Docker');
  if (allRelPaths.some((p) => p.startsWith('.github/workflows/'))) stack.push('GitHub Actions CI');

  const readmePath = allRelPaths.find((p) => p.toLowerCase() === 'readme.md');
  if (readmePath) {
    readmeBody = fs.readFileSync(path.join(projectDir, readmePath), 'utf8');
    const heading = readmeBody.match(/^#\s+(.+)$/m);
    if (heading) readmeTitle = heading[1].trim();
  }

  return {
    stack: [...new Set(stack)],
    dependencies: [...new Set(dependencies)],
    readmeTitle,
    readmeBody,
  };
}

function scanInterfaces(sourceFiles) {
  const interfaces = [];
  let seq = 1;
  const seen = new Set();

  const addIfc = (kind, source, target, detail) => {
    const key = `${kind}:${source}:${detail}`;
    if (seen.has(key)) return;
    seen.add(key);
    interfaces.push({
      id: `IFC-${String(seq).padStart(3, '0')}`,
      kind,
      source,
      target,
      detail,
    });
    seq += 1;
  };

  for (const file of sourceFiles) {
    const content = file.content;

    // Express / Hono / Fastify / Laravel routes
    const routeRegex = /\b(?:app|router|Route)\.(get|post|put|patch|delete)\s*\(\s*['"`]([^'"`]+)['"`]/g;
    let match;
    while ((match = routeRegex.exec(content)) !== null) {
      addIfc('HTTP Route', file.subsystem, 'External Client', `${match[1].toUpperCase()} ${match[2]} (${file.relPath})`);
    }

    // External HTTP client calls
    if (/\bfetch\s*\(|axios\./.test(content)) {
      addIfc('Outbound HTTP', file.subsystem, 'External API', `HTTP client call in ${file.relPath}`);
    }

    // Persistence boundaries
    if (/\b(?:prisma\.|mongoose\.|createPool|new Database|sqlite|pg\.Pool)\b/i.test(content)) {
      addIfc('Persistence Boundary', file.subsystem, 'Database', `Data access in ${file.relPath}`);
    }

    // CLI / HTTP server listener
    if (/\.listen\s*\(|process\.argv/.test(content)) {
      addIfc('Runtime Entrypoint', 'Host Runtime', file.subsystem, `Process/port entrypoint in ${file.relPath}`);
    }
  }

  return interfaces.slice(0, 40);
}

function splitIntentClauses(rawIntent, readmeBody) {
  let sourceText = (rawIntent || '').trim();
  if (!sourceText && readmeBody) {
    const bullets = readmeBody
      .split('\n')
      .filter((line) => /^\s*[-*]\s+/.test(line) || /^#+\s+/.test(line))
      .slice(0, 8)
      .map((l) => l.replace(/^[#*\-\s]+/, '').trim())
      .filter(Boolean);
    sourceText = bullets.join('; ');
  }
  if (!sourceText) return [];

  return sourceText
    .split(/[;\n]+|(?:\s+and\s+|\s*,\s*(?=[a-z0-9]))/i)
    .map((s) => s.trim())
    .filter((s) => s.length >= 4);
}

function extractKeywords(clause) {
  return [...new Set(
    clause
      .toLowerCase()
      .replace(/[^a-z0-9áéíóúñ_-]+/gi, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 3 && !STOPWORDS.has(w)),
  )];
}

/**
 * Reverse-engineer a legacy or existing repository bottom-up along the Reverse-V:
 * Code Reality -> Atomic Modules -> Subsystems (ARC-*) & Interfaces (IFC-*) ->
 * Capabilities Today -> Gap vs. Original Intent & Remediation Path.
 *
 * @param {string} targetDir
 * @param {{ intent?: string }} [options]
 */
export function analyzeLegacyRepository(targetDir = process.cwd(), options = {}) {
  const projectDir = path.resolve(targetDir);
  if (!fs.existsSync(projectDir)) {
    throw new Error(`Target directory does not exist: ${projectDir}`);
  }

  const allFiles = walkFiles(projectDir);
  const allRelPaths = allFiles.map((f) => f.relPath);
  const stackInfo = detectStack(projectDir, allRelPaths);

  const codeFiles = [];
  const testFiles = [];

  for (const file of allFiles) {
    const ext = path.extname(file.relPath).toLowerCase();
    if (!SOURCE_EXTENSIONS.has(ext)) continue;

    let content = '';
    try {
      content = fs.readFileSync(file.fullPath, 'utf8');
    } catch {
      continue;
    }
    const loc = content.split('\n').length;
    const info = {
      ...file,
      ext,
      language: detectLanguage(ext),
      loc,
      subsystem: inferSubsystemKey(file.relPath),
      content,
    };

    if (isTestFile(file.relPath)) {
      testFiles.push(info);
    } else {
      codeFiles.push(info);
    }
  }

  // Group into As-Built Subsystems (ARC-*)
  const subsystemMap = new Map();
  for (const file of codeFiles) {
    if (!subsystemMap.has(file.subsystem)) {
      subsystemMap.set(file.subsystem, {
        key: file.subsystem,
        files: [],
        testsCount: 0,
        loc: 0,
        languages: new Set(),
      });
    }
    const bucket = subsystemMap.get(file.subsystem);
    bucket.files.push(file);
    bucket.loc += file.loc;
    bucket.languages.add(file.language);
  }

  for (const tf of testFiles) {
    const baseName = path.basename(tf.relPath).replace(/\.(test|spec)\.[^.]+$/i, '').toLowerCase();
    for (const bucket of subsystemMap.values()) {
      const sharesFolder = tf.subsystem === bucket.key || tf.relPath.startsWith(`${bucket.key.split('/')[0]}/`);
      const matchesName = bucket.files.some((cf) => path.basename(cf.relPath, cf.ext).toLowerCase() === baseName);
      if (sharesFolder || matchesName) {
        bucket.testsCount += 1;
      }
    }
  }

  const subsystems = [...subsystemMap.values()]
    .sort((a, b) => b.loc - a.loc)
    .map((bucket, idx) => ({
      id: `ARC-${String(idx + 1).padStart(3, '0')}`,
      name: bucket.key,
      fileCount: bucket.files.length,
      testCount: bucket.testsCount,
      loc: bucket.loc,
      languages: [...bucket.languages],
      sampleFiles: bucket.files.slice(0, 5).map((f) => f.relPath),
    }));

  const interfaces = scanInterfaces(codeFiles);
  const monolithHotspots = codeFiles
    .filter((f) => f.loc > 300)
    .sort((a, b) => b.loc - a.loc)
    .slice(0, 12)
    .map((f) => ({ relPath: f.relPath, loc: f.loc, subsystem: f.subsystem }));

  const untestedBlindSpots = subsystems
    .filter((s) => s.testCount === 0)
    .map((s) => ({
      arcId: s.id,
      subsystem: s.name,
      fileCount: s.fileCount,
      loc: s.loc,
      sampleFiles: s.sampleFiles,
    }));

  // Build searchable corpus representing what the code actually does today
  const corpusText = [
    ...codeFiles.map((f) => `${f.relPath}\n${f.content.slice(0, 4000)}`),
    ...testFiles.map((f) => f.relPath),
    ...interfaces.map((i) => `${i.kind} ${i.detail}`),
  ]
    .join('\n')
    .toLowerCase();

  const intentSource = options.intent ? 'explicit' : stackInfo.readmeBody ? 'readme' : 'none';
  const clauses = splitIntentClauses(options.intent || '', stackInfo.readmeBody);

  const matchedCapabilities = [];
  const missingFromIntent = [];

  for (const clause of clauses) {
    const keywords = extractKeywords(clause);
    if (keywords.length === 0) continue;
    const hits = keywords.filter((kw) => corpusText.includes(kw));
    const ratio = hits.length / keywords.length;
    if (ratio >= 0.45 && hits.length >= 1) {
      matchedCapabilities.push({ clause, matchedKeywords: hits, confidencePct: Math.round(ratio * 100) });
    } else {
      missingFromIntent.push({ clause, missingKeywords: keywords.filter((kw) => !hits.includes(kw)) });
    }
  }

  const governanceGaps = [];
  if (!allRelPaths.some((p) => p.startsWith('.vblueprint/'))) {
    governanceGaps.push('No .vblueprint/ INCOSE requirements or RVTM baseline exists yet.');
  }
  if (testFiles.length === 0) {
    governanceGaps.push('Zero automated test files detected; verification relies completely on manual checks.');
  }
  if (!allRelPaths.some((p) => p.startsWith('.github/workflows/'))) {
    governanceGaps.push('No CI workflow (.github/workflows/) enforcing automated checks on push.');
  }
  if (subsystems.length > 9) {
    governanceGaps.push(`Top-level architecture has ${subsystems.length} buckets (> INCOSE 7 +/- 2 span); consolidate subsystems.`);
  }
  if (monolithHotspots.length > 0) {
    governanceGaps.push(`${monolithHotspots.length} source file(s) exceed 300 LOC and violate atomic ELM-* decomposition.`);
  }

  // Compute alignment score (0-100)
  const intentCoverage =
    clauses.length === 0 ? 75 : Math.round((matchedCapabilities.length / Math.max(1, matchedCapabilities.length + missingFromIntent.length)) * 100);
  const testRatio = subsystems.length === 0 ? 0 : (subsystems.length - untestedBlindSpots.length) / subsystems.length;
  const verificationHealth = Math.round(testRatio * 100);
  const alignmentScore = Math.max(
    0,
    Math.min(100, Math.round(intentCoverage * 0.55 + verificationHealth * 0.35 + (governanceGaps.length === 0 ? 10 : Math.max(0, 10 - governanceGaps.length * 2)))),
  );

  // Build executable remediation plan
  const remediationPlan = [];
  if (!allRelPaths.some((p) => p.startsWith('.vblueprint/'))) {
    remediationPlan.push('Run `v-blueprint adopt --dir . --write` to persist As-Built subsystems (`ARC-*`) and interfaces (`IFC-*`).');
  }
  for (const missing of missingFromIntent) {
    remediationPlan.push(`Run \`/v-requirements\` & \`/v-atomize\` to create ` + `SYS-*` + ` + ` + `ELM-*` + ` for missing goal: "${missing.clause}".`);
  }
  for (const spot of untestedBlindSpots.slice(0, 6)) {
    remediationPlan.push(`Add unit/integration verification (` + `VCS-*` + `) for blind spot ${spot.arcId} (${spot.subsystem}, ${spot.loc} LOC).`);
  }
  for (const mono of monolithHotspots.slice(0, 4)) {
    remediationPlan.push(`Decompose monolith ${mono.relPath} (${mono.loc} LOC) into atomic ELM-* modules.`);
  }
  if (remediationPlan.length > 0) {
    remediationPlan.push('Run `v-blueprint trace --dir . --write` and `v-blueprint gate --dir .` to seal recovery.');
  }

  return {
    project: stackInfo.readmeTitle || path.basename(projectDir),
    projectDir,
    stack: stackInfo.stack,
    intentSource,
    originalIntent: options.intent || (clauses.length > 0 ? clauses.join('; ') : 'Not specified (pass --intent "...")'),
    summary: {
      sourceFilesCount: codeFiles.length,
      testFilesCount: testFiles.length,
      totalLoc: codeFiles.reduce((sum, f) => sum + f.loc, 0),
      subsystemsCount: subsystems.length,
      interfacesCount: interfaces.length,
      untestedSubsystemsCount: untestedBlindSpots.length,
      monolithHotspotsCount: monolithHotspots.length,
      alignmentScore,
    },
    subsystems,
    interfaces,
    matchedCapabilities,
    missingFromIntent,
    untestedBlindSpots,
    monolithHotspots,
    governanceGaps,
    remediationPlan,
  };
}

/**
 * Render a deterministic Reverse-V Mission Gap Report in Markdown.
 * @param {ReturnType<typeof analyzeLegacyRepository>} report
 */
export function formatReverseGapMarkdown(report) {
  const lines = [
    '---',
    'id: REV-GAP-001',
    `project: "${report.project}"`,
    `alignment_score: ${report.summary.alignmentScore}`,
    `generated_by: "v-blueprint adopt --write"`,
    '---',
    '',
    `# Reverse-V As-Built & Mission-Gap Report — ${report.project}`,
    '',
    `- **Alignment Score**: ${report.summary.alignmentScore}/100`,
    `- **Detected Stack**: ${report.stack.join(', ') || 'Generic'}`,
    `- **Original Intent (${report.intentSource})**: ${report.originalIntent}`,
    `- **Inventory**: ${report.summary.sourceFilesCount} source files (${report.summary.totalLoc} LOC) | ${report.summary.testFilesCount} test files | ${report.summary.subsystemsCount} ARC subsystems | ${report.summary.interfacesCount} IFC interfaces`,
    '',
    '## 1. What the System Actually Does Today (As-Built Subsystems)',
    '',
    '| ID | Subsystem | Files | Tests | LOC | Languages |',
    '|---|---|---|---|---|---|',
    ...report.subsystems.map(
      (s) => `| ${s.id} | \`${s.name}\` | ${s.fileCount} | ${s.testCount} | ${s.loc} | ${s.languages.join(', ')} |`,
    ),
    '',
    '## 2. Intent Goals Already Evidenced in Code',
    '',
    ...(report.matchedCapabilities.length > 0
      ? report.matchedCapabilities.map((m) => `- [VERIFIED IN CODE] ${m.clause} (matched: ${m.matchedKeywords.join(', ')})`)
      : ['- No explicit intent clauses matched yet (pass `--intent "..."` to evaluate goal alignment).']),
    '',
    '## 3. Mission Gaps (Missing vs. Original Intent)',
    '',
    ...(report.missingFromIntent.length > 0
      ? report.missingFromIntent.map((g) => `- [MISSING] ${g.clause} (missing evidence for: ${g.missingKeywords.join(', ')})`)
      : ['- Zero unimplemented intent clauses detected.']),
    '',
    '## 4. Verification Blind Spots & Structural Hotspots',
    '',
    ...(report.untestedBlindSpots.length > 0
      ? report.untestedBlindSpots.map((u) => `- [UNTESTED] ${u.arcId} (\`${u.subsystem}\` — ${u.fileCount} files, ${u.loc} LOC, 0 tests)`)
      : ['- All discovered subsystems have associated test files.']),
    ...(report.monolithHotspots.map((m) => `- [NON-ATOMIC >300 LOC] \`${m.relPath}\` (${m.loc} lines)`) || []),
    ...report.governanceGaps.map((g) => `- [GOVERNANCE] ${g}`),
    '',
    '## 5. Remediation Path (Reverse-V -> Forward-V)',
    '',
    ...report.remediationPlan.map((step, i) => `${i + 1}. ${step}`),
    '',
  ];

  return lines.join('\n');
}
