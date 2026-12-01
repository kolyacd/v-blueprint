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

// Root-relative paths that are framework output or caches, only skipped in
// Composer projects so a plain `storage/` folder elsewhere is never hidden.
const PHP_GENERATED_PATHS = ['bootstrap/cache', 'bootstrap/ssr', 'storage', 'public/build', 'public/hot', 'vendor'];

const TEST_ROOT_DIRS = new Set(['tests', 'test', 'spec', '__tests__']);

export const BROWNFIELD_MIN_SOURCE_FILES = 10;

function isTestFile(relPath) {
  const normalized = relPath.replace(/\\/g, '/').toLowerCase();
  const base = path.basename(normalized);
  return (
    TEST_ROOT_DIRS.has(normalized.split('/')[0]) ||
    normalized.includes('/test/') ||
    normalized.includes('/tests/') ||
    normalized.includes('/__tests__/') ||
    base.includes('.test.') ||
    base.includes('.spec.') ||
    base.startsWith('test_') ||
    base.endsWith('_test.go') ||
    // Case-sensitive on purpose: FooTest.php and APITest.php are tests, Contest.php and latest.php are not.
    /[A-Za-z0-9]Test\.php$/.test(path.basename(relPath))
  );
}

/**
 * Minimal root .gitignore support. Only root-anchored entries are honored
 * (`/resources/js/actions`, `public/build/`): they name one explicit path, the
 * usual way generated code is excluded. Bare names such as `lib/` or `build`,
 * negations and globs are skipped, because without real gitignore semantics
 * they could hide tracked source in other layouts.
 */
function parseGitignore(projectDir) {
  let text = '';
  try {
    text = fs.readFileSync(path.join(projectDir, '.gitignore'), 'utf8');
  } catch {
    return [];
  }
  const rules = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#') || line.startsWith('!') || /[*?[\]\\]/.test(line)) continue;
    const pattern = line.replace(/^\//, '').replace(/\/$/, '');
    const anchored = line.startsWith('/') || pattern.includes('/');
    if (pattern && anchored) rules.push(pattern);
  }
  return rules;
}

function buildIgnore(projectDir) {
  const gitignore = parseGitignore(projectDir);
  const isComposer = fs.existsSync(path.join(projectDir, 'composer.json'));
  return (relPath) => {
    if (isComposer && PHP_GENERATED_PATHS.some((p) => relPath === p || relPath.startsWith(`${p}/`))) return true;
    return gitignore.some((pattern) => relPath === pattern || relPath.startsWith(`${pattern}/`));
  };
}

function walkFiles(rootDir, ignore = () => false, currentDir = rootDir, acc = []) {
  let entries;
  try {
    entries = fs.readdirSync(currentDir, { withFileTypes: true });
  } catch {
    // An unreadable directory must not abort init or adopt; it is skipped.
    return acc;
  }
  for (const entry of entries) {
    if (IGNORED_DIRS.has(entry.name)) continue;
    const fullPath = path.join(currentDir, entry.name);
    const relPath = path.relative(rootDir, fullPath).replace(/\\/g, '/');
    if (ignore(relPath)) continue;
    if (entry.isDirectory()) {
      walkFiles(rootDir, ignore, fullPath, acc);
    } else if (entry.isFile()) {
      acc.push({ fullPath, relPath });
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

function detectComposerStack(projectDir) {
  try {
    const composer = JSON.parse(fs.readFileSync(path.join(projectDir, 'composer.json'), 'utf8'));
    const deps = { ...composer.require, ...composer['require-dev'] };
    const labels = [];
    if (deps['laravel/framework']) labels.push('Laravel');
    if (deps['inertiajs/inertia-laravel']) labels.push('Inertia');
    if (deps['livewire/livewire']) labels.push('Livewire');
    if (deps['pestphp/pest']) labels.push('Pest');
    else if (deps['phpunit/phpunit']) labels.push('PHPUnit');
    return labels;
  } catch {
    return [];
  }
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
      if (deps['@inertiajs/react']) stack.push('Inertia React');
      if (deps['@inertiajs/vue3'] || deps['@inertiajs/vue2']) stack.push('Inertia Vue');
      if (deps.tailwindcss) stack.push('Tailwind CSS');
      if (deps.next) stack.push('Next.js');
      if (deps.vite) stack.push('Vite');
      if (deps.express || deps.fastify || deps.hono) stack.push('HTTP API');
      if (deps.prisma || deps.drizzle || deps.pg || deps.mongoose || deps.sqlite3) stack.push('Database');
      if (pkg.bin) stack.push('CLI');
    } catch {
      // Ignore malformed package.json
    }
  }
  if (relSet.has('composer.json')) {
    stack.push('PHP / Composer');
    stack.push(...detectComposerStack(projectDir));
  }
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

const TEST_LAYER_DIRS = new Set(['feature', 'unit', 'integration', 'e2e', 'browser', 'functional']);

// Laravel test folders named after a concern that lives under app/Http.
const TEST_SEGMENT_ALIASES = { api: 'http', controllers: 'http', requests: 'http', middleware: 'http' };

function testStem(relPath) {
  return path
    .basename(relPath, path.extname(relPath))
    .replace(/\.(test|spec)$/i, '')
    .replace(/^test_|_test$/i, '')
    .replace(/Test$/, '')
    .toLowerCase();
}

/**
 * Deterministic test attribution, any one rule is enough:
 * 1. the test shares the subsystem's top-level folder (colocated tests);
 * 2. the test stem equals a source basename (FooControllerTest.php covers FooController.php);
 * 3. a folder in the test path names the subsystem (tests/Unit/Services/* covers app/Services),
 *    with a small alias map for Laravel (tests/Feature/Api/* covers app/Http).
 * A test matching nothing still counts in the global test total.
 */
function testCoversBucket(tf, bucket) {
  const sharesFolder = tf.subsystem === bucket.key || tf.relPath.startsWith(`${bucket.key.split('/')[0]}/`);
  const stem = testStem(tf.relPath);
  const matchesName = bucket.files.some((cf) => path.basename(cf.relPath, cf.ext).toLowerCase() === stem);
  const bucketName = bucket.key.split('/').pop().toLowerCase();
  const folders = tf.relPath.toLowerCase().split('/').slice(1, -1).filter((d) => !TEST_LAYER_DIRS.has(d));
  const matchesFolder = folders.some((d) => (TEST_SEGMENT_ALIASES[d] || d) === bucketName);
  return sharesFolder || matchesName || matchesFolder;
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
 * Cheap brownfield check used by `init`: counts non-test source files with the
 * same ignore rules as `adopt`, without reading file contents.
 */
export function detectBrownfield(targetDir = process.cwd()) {
  const projectDir = path.resolve(targetDir);
  if (!fs.existsSync(projectDir)) return { brownfield: false, sourceFilesCount: 0, detectedStack: [] };
  const allFiles = walkFiles(projectDir, buildIgnore(projectDir));
  const sourceFilesCount = allFiles.filter(
    (f) => SOURCE_EXTENSIONS.has(path.extname(f.relPath).toLowerCase()) && !isTestFile(f.relPath),
  ).length;
  const brownfield = sourceFilesCount >= BROWNFIELD_MIN_SOURCE_FILES;
  const detectedStack = brownfield ? detectStack(projectDir, allFiles.map((f) => f.relPath)).stack : [];
  return { brownfield, sourceFilesCount, detectedStack };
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

  const allFiles = walkFiles(projectDir, buildIgnore(projectDir));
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
    for (const bucket of subsystemMap.values()) {
      if (testCoversBucket(tf, bucket)) bucket.testsCount += 1;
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
  // Checked on disk: the walker skips .vblueprint/, so allRelPaths never contains it.
  const blueprintDir = path.join(projectDir, '.vblueprint');
  const hasAsBuiltBaseline = fs.existsSync(path.join(blueprintDir, '08-governance', 'reverse-gap-report.md'));
  if (!fs.existsSync(blueprintDir)) {
    governanceGaps.push('No .vblueprint/ INCOSE requirements or RVTM baseline exists yet.');
  } else if (!hasAsBuiltBaseline) {
    governanceGaps.push('.vblueprint/ is scaffolded but holds no as-built baseline yet.');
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
  if (!hasAsBuiltBaseline) {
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
