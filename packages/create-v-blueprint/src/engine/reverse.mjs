import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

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
  // AI agent and editor tooling: configuration, not product architecture
  '.claude',
  '.agents',
  '.agent',
  '.omc',
  '.superpowers',
  '.cursor',
  '.codex',
  '.gemini',
  '.atl',
  '.idea',
  '.vscode',
]);

// Framework-generated or runtime paths that hold source-like files but are not
// part of the as-built design (compiled Blade views, framework cache, built assets).
const IGNORED_PATH_PREFIXES = ['storage/', 'bootstrap/cache/', 'public/build/', 'public/vendor/', 'public/hot'];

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
  const normalized = `/${relPath.replace(/\\/g, '/').toLowerCase()}`;
  const base = path.basename(normalized);
  return (
    normalized.includes('/test/') ||
    normalized.includes('/tests/') ||
    normalized.includes('/__tests__/') ||
    base.includes('.test.') ||
    base.includes('.spec.') ||
    base.startsWith('test_') ||
    base.endsWith('_test.go') ||
    /[a-z0-9]Test\.php$/.test(path.basename(relPath))
  );
}

/**
 * Strip test naming conventions so a test file can be paired with the unit it covers:
 * `login.test.js` -> `login`, `WorkOrderServiceTest.php` -> `workorderservice`.
 */
function testSubjectName(relPath) {
  const base = path.basename(relPath);
  if (/\.(test|spec)\.[^.]+$/i.test(base)) {
    return base.replace(/\.(test|spec)\.[^.]+$/i, '').toLowerCase();
  }
  return base
    .replace(/\.[^.]+$/, '')
    .replace(/^test_/i, '')
    .replace(/_test$/i, '')
    .replace(/([a-z0-9])Test$/, '$1')
    .toLowerCase();
}

function isIgnoredPath(relPath) {
  if (IGNORED_PATH_PREFIXES.some((prefix) => relPath.startsWith(prefix))) return true;
  return relPath.split('/').some((segment) => IGNORED_DIRS.has(segment));
}

/**
 * Prefer git's view of the repository so `.gitignore` is respected (caches, logs,
 * build output, local scratch). Falls back to a filesystem walk outside git.
 */
function listRepositoryFiles(rootDir) {
  if (fs.existsSync(path.join(rootDir, '.git'))) {
    try {
      const output = execFileSync('git', ['ls-files', '-co', '--exclude-standard', '-z'], {
        cwd: rootDir,
        encoding: 'utf8',
        maxBuffer: 64 * 1024 * 1024,
        stdio: ['ignore', 'pipe', 'ignore'],
      });
      return output
        .split('\0')
        .filter(Boolean)
        .filter((relPath) => !isIgnoredPath(relPath))
        .map((relPath) => ({ fullPath: path.join(rootDir, relPath), relPath }))
        .filter((file) => fs.existsSync(file.fullPath));
    } catch {
      // git unavailable or not a work tree: fall through to the walk
    }
  }
  return walkFiles(rootDir).filter((file) => !isIgnoredPath(file.relPath));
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
      if (deps['@inertiajs/react'] || deps['@inertiajs/vue3'] || deps['@inertiajs/svelte']) stack.push('Inertia');
      if (deps.express || deps.fastify || deps.hono) stack.push('HTTP API');
      if (deps.prisma || deps.drizzle || deps.pg || deps.mongoose || deps.sqlite3) stack.push('Database');
      if (pkg.bin) stack.push('CLI');
    } catch {
      // Ignore malformed package.json
    }
  }
  if (relSet.has('composer.json')) {
    stack.push('PHP / Composer');
    try {
      const composer = JSON.parse(fs.readFileSync(path.join(projectDir, 'composer.json'), 'utf8'));
      const deps = { ...composer.require, ...composer['require-dev'] };
      dependencies.push(...Object.keys(deps));
      if (deps['laravel/framework']) stack.push('Laravel', 'HTTP API');
      if (deps['symfony/framework-bundle']) stack.push('Symfony', 'HTTP API');
      if (deps['inertiajs/inertia-laravel']) stack.push('Inertia');
      if (deps['livewire/livewire']) stack.push('Livewire');
      if (deps['pestphp/pest']) stack.push('Pest');
      else if (deps['phpunit/phpunit']) stack.push('PHPUnit');
      if (deps['laravel/horizon']) stack.push('Queues (Horizon)');
      if (deps['laravel/reverb'] || deps['pusher/pusher-php-server']) stack.push('WebSockets');
    } catch {
      // Ignore malformed composer.json
    }
  }
  const phpunitConfig = ['phpunit.xml', 'phpunit.xml.dist'].find((p) => relSet.has(p));
  if (phpunitConfig) {
    const xml = fs.readFileSync(path.join(projectDir, phpunitConfig), 'utf8').replace(/<!--[\s\S]*?-->/g, '');
    const driver = xml.match(/name="DB_CONNECTION"\s+value="([^"]+)"/);
    if (driver) {
      const names = { pgsql: 'PostgreSQL', mysql: 'MySQL', mariadb: 'MariaDB', sqlite: 'SQLite', sqlsrv: 'SQL Server' };
      // phpunit.xml declares the test database, which can differ from production.
      stack.push(`${names[driver[1]] || 'Database'} (test DB)`);
    }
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

const ROUTE_VERBS = 'get|post|put|patch|delete|any|match|resource|apiResource';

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

  const eloquentModels = [];
  const queuedJobs = [];
  // Per-file data access and outbound calls are grouped per subsystem so a large
  // codebase does not exhaust the interface budget on one kind of boundary.
  const persistenceBySubsystem = new Map();
  const outboundBySubsystem = new Map();
  const group = (map, file) => {
    if (!map.has(file.subsystem)) map.set(file.subsystem, []);
    map.get(file.subsystem).push(file.relPath);
  };

  for (const file of sourceFiles) {
    const content = file.content;
    const isRouteFile = file.ext === '.php' && file.relPath.startsWith('routes/');

    // Express / Hono / Fastify (`app.get`) and Laravel (`Route::get`, `Route::resource`)
    // In front-end components `router.get()` is client navigation (Inertia, Vue Router), not a server route.
    const isClientComponent =
      ['.tsx', '.jsx', '.vue', '.svelte'].includes(file.ext) || file.relPath.startsWith('resources/');
    const routeObjects = isClientComponent ? 'app|Route' : 'app|router|Route';
    const routeRegex = new RegExp(`\\b(?:${routeObjects})(?:\\.|::)(${ROUTE_VERBS})\\s*\\(\\s*['"\`]([^'"\`]+)['"\`]`, 'g');
    const routes = [];
    let match;
    while ((match = routeRegex.exec(content)) !== null) {
      routes.push(`${match[1].toUpperCase()} ${match[2]}`);
    }
    if (isRouteFile && routes.length > 0) {
      // A Laravel route file is one boundary; listing hundreds of routes would crowd out every other interface.
      const sample = routes.slice(0, 3).join(', ');
      addIfc('HTTP Routes', file.subsystem, 'External Client', `${routes.length} routes in ${file.relPath} (e.g. ${sample})`);
    } else {
      for (const route of routes) {
        addIfc('HTTP Route', file.subsystem, 'External Client', `${route} (${file.relPath})`);
      }
    }

    if (/\bBroadcast::channel\s*\(/.test(content)) {
      const count = (content.match(/\bBroadcast::channel\s*\(/g) || []).length;
      addIfc('WebSocket Channels', file.subsystem, 'External Client', `${count} broadcast channel(s) in ${file.relPath}`);
    }

    // External HTTP client calls (JS fetch/axios, Laravel Http facade, Guzzle)
    const phpOutbound =
      file.ext === '.php' &&
      (/\bHttp::/.test(content) || (/GuzzleHttp\\Client/.test(content) && /\bnew\s+(?:\\?GuzzleHttp\\)?Client\s*\(/.test(content)));
    if (/\bfetch\s*\(|axios\./.test(content) || phpOutbound) {
      group(outboundBySubsystem, file);
    }

    // Persistence boundaries
    const isMigration = /(^|\/)migrations?\//.test(file.relPath);
    if (!isMigration && /\b(?:prisma\.|mongoose\.|createPool|new Database|sqlite|pg\.Pool)\b|\bDB::/i.test(content)) {
      group(persistenceBySubsystem, file);
    }
    if (file.ext === '.php' && /\bextends\s+(?:Model|Authenticatable|Pivot)\b/.test(content)) {
      eloquentModels.push(file);
    }
    if (file.ext === '.php' && /\bimplements\s+[^{]*\bShouldQueue\b/.test(content)) {
      queuedJobs.push(file);
    }

    // CLI / HTTP server listener
    if (!isClientComponent && /\.listen\s*\(|process\.argv/.test(content)) {
      addIfc('Runtime Entrypoint', 'Host Runtime', file.subsystem, `Process/port entrypoint in ${file.relPath}`);
    }
  }

  const describe = (paths) =>
    paths.length === 1 ? paths[0] : `${paths.length} files, e.g. ${paths.slice(0, 3).join(', ')}`;
  for (const [subsystem, paths] of persistenceBySubsystem) {
    addIfc('Persistence Boundary', subsystem, 'Database', `Data access in ${describe(paths)}`);
  }
  for (const [subsystem, paths] of outboundBySubsystem) {
    addIfc('Outbound HTTP', subsystem, 'External API', `HTTP client call in ${describe(paths)}`);
  }
  if (eloquentModels.length > 0) {
    addIfc(
      'Persistence Boundary',
      eloquentModels[0].subsystem,
      'Database',
      `${eloquentModels.length} Eloquent model(s), e.g. ${eloquentModels.slice(0, 3).map((f) => f.relPath).join(', ')}`,
    );
  }
  if (queuedJobs.length > 0) {
    addIfc(
      'Async Queue',
      queuedJobs[0].subsystem,
      'Queue Worker',
      `${queuedJobs.length} queued job/listener class(es), e.g. ${queuedJobs.slice(0, 3).map((f) => f.relPath).join(', ')}`,
    );
  }

  return interfaces.slice(0, 40);
}

// `$this->get()` (PHPUnit), bare `get()` (Pest functional API), `actingAs()` and browser `visit()`.
const HTTP_TEST_CALL = /\$this->(?:get|post|put|patch|delete)(?:Json)?\s*\(|^\s*(?:get|post|put|patch|delete)(?:Json)?\s*\(|\bactingAs\s*\(|\bvisit\s*\(/m;

/**
 * PHP test files name what they cover through `use App\\...;` imports. Resolve those
 * through PSR-4 (`App\\` -> `app/`) to the subsystems they exercise.
 */
function phpCoveredSubsystems(testFile, codeFilesByPath) {
  const covered = new Set();
  const useRegex = /^\s*use\s+App\\([A-Za-z0-9_\\]+)\s*;/gm;
  let match;
  while ((match = useRegex.exec(testFile.content)) !== null) {
    const candidate = `app/${match[1].replace(/\\/g, '/')}.php`;
    const target = codeFilesByPath.get(candidate);
    if (target) covered.add(target.subsystem);
  }
  return covered;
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

  const allFiles = listRepositoryFiles(projectDir);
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

  const codeFilesByPath = new Map(codeFiles.map((f) => [f.relPath, f]));
  for (const tf of testFiles) {
    const subjectName = testSubjectName(tf.relPath);
    const coveredByImports = tf.ext === '.php' ? phpCoveredSubsystems(tf, codeFilesByPath) : new Set();
    if (tf.ext === '.php' && HTTP_TEST_CALL.test(tf.content)) {
      // Laravel feature tests drive controllers through the router without importing them.
      coveredByImports.add('routes');
      coveredByImports.add('app/Http');
    }
    for (const bucket of subsystemMap.values()) {
      const sharesFolder = tf.subsystem === bucket.key || tf.relPath.startsWith(`${bucket.key.split('/')[0]}/`);
      const matchesName = bucket.files.some((cf) => path.basename(cf.relPath, cf.ext).toLowerCase() === subjectName);
      if (sharesFolder || matchesName || coveredByImports.has(bucket.key)) {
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
