import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { loadWorkspace } from './parser.mjs';
import { buildTraceabilityReport } from './traceability.mjs';
import { isUntouchedTemplate } from './templates.mjs';

const MAX_FILE_BYTES = 1024 * 1024;
const GENERATED_HEADER_LINES = 5;

// Directories that are overwhelmingly dependencies, caches or tool output.
// Ambiguous names (env, out, tmp, bin) are deliberately absent: virtualenvs are
// detected structurally (pyvenv.cfg) and everything else is left to .gitignore / --exclude.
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
  '.venv',
  'venv',
  'site-packages',
  '__pypackages__',
  '.tox',
  '.nox',
  '.mypy_cache',
  '.pytest_cache',
  '.ruff_cache',
  '.eggs',
  '.gradle',
  'Pods',
  'DerivedData',
  'bower_components',
  '.terraform',
  '.idea',
  '.vscode',
  '.svelte-kit',
  '.parcel-cache',
  '.hg',
  '.svn',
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
]);

// Framework-generated or runtime paths that hold source-like files but are not
// part of the as-built design (compiled Blade views, framework cache, built assets).
// Scoped to Composer projects so a plain `storage/` folder elsewhere is never hidden.
const PHP_GENERATED_PATHS = ['storage', 'bootstrap/cache', 'bootstrap/ssr', 'public/build', 'public/vendor', 'public/hot', 'vendor'];

// Never reported as "excluded": the VCS dir and the workspace itself are not part of the scan by design.
const SILENT_DIRS = new Set(['.git', '.vblueprint']);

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

const GENERATED_NAME_PATTERNS = [
  /\.min\.(?:js|css)$/i,
  /\.d\.ts$/i,
  /_pb2(?:_grpc)?\.py$/i,
  /\.pb\.go$/i,
  /\.generated\./i,
  /\.g\.dart$/i,
];

const STOPWORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'into', 'your', 'their', 'have', 'will',
  'able', 'must', 'shall', 'needs', 'need', 'when', 'where', 'using', 'para', 'con', 'que', 'como',
  'los', 'las', 'una', 'uno', 'por', 'sobre', 'desde', 'hasta', 'app', 'application', 'system',
  'sistema', 'software',
  // generic English function words and quantifiers
  'any', 'all', 'every', 'each', 'never', 'always', 'keeps', 'keep', 'also', 'only', 'via', 'are',
  'can', 'may', 'should', 'would', 'could', 'not', 'but', 'its', 'has', 'was', 'than', 'then',
  'them', 'they', 'been', 'being', 'such', 'some', 'more', 'most', 'both', 'does', 'did',
  // generic Spanish function words and quantifiers
  'todo', 'toda', 'todos', 'todas', 'cada', 'nunca', 'siempre', 'solo', 'sólo', 'tambien',
  'también', 'cuando', 'donde', 'esta', 'este', 'estos', 'estas', 'entre', 'sin', 'ser', 'hay',
  'puede', 'pueden', 'debe', 'deben', 'del', 'mas', 'más', 'muy', 'pero', 'sus', 'otro', 'otra',
]);

export const BROWNFIELD_MIN_SOURCE_FILES = 10;

const TEST_DIR_SEGMENTS = new Set(['test', 'tests', '__tests__', 'spec', 'specs', 'e2e']);
const GENERIC_NAMES = new Set(['index', 'init', 'main', 'mod', 'lib']);
const CONTAINER_DIRS = new Set(['src', 'app', 'lib', 'server']);
const TEST_LAYER_DIRS = new Set(['feature', 'unit', 'integration', 'e2e', 'browser', 'functional']);

// Laravel test folders named after a concern that lives under app/Http.
const TEST_SEGMENT_ALIASES = { api: 'http', controllers: 'http', requests: 'http', middleware: 'http' };

function isTestFile(relPath) {
  const normalized = relPath.replace(/\\/g, '/');
  const segments = normalized.split('/');
  const baseOriginal = segments[segments.length - 1];
  const base = baseOriginal.toLowerCase();
  // Any directory segment (top-level or nested) that is a test folder.
  if (segments.slice(0, -1).some((seg) => TEST_DIR_SEGMENTS.has(seg.toLowerCase()))) return true;
  return (
    base.includes('.test.') ||
    base.includes('.spec.') ||
    base.startsWith('test_') ||
    base === 'conftest.py' ||
    /_test\.[a-z]+$/.test(base) ||
    /_spec\.rb$/.test(base) ||
    /[a-z0-9]Tests?\.(?:java|cs|kt)$/.test(baseOriginal) ||
    /[A-Za-z0-9]Tests?\.php$/.test(baseOriginal)
  );
}

function isGeneratedByName(relPath) {
  return GENERATED_NAME_PATTERNS.some((re) => re.test(relPath));
}

function hasGeneratedHeader(content) {
  const head = content.split('\n', GENERATED_HEADER_LINES).join('\n');
  return /@generated|DO NOT EDIT/i.test(head);
}

/**
 * Parse one directory's .gitignore into simple rules. Deterministic and intentionally small:
 * - blank lines, comments and patterns with wildcards are ignored; the only wildcard forms
 *   accepted are a trailing `/*` (treated as the directory itself) and a lone `*` or `/*`
 *   (everything in this directory except re-included names)
 * - negations (`!x`) prevent pruning the named directory or its leading segment
 * - `name`, `name/` match a directory called `name` at any depth
 * - `/name`, `a/b`, `a/b/` match that exact path relative to the .gitignore's directory
 * When in doubt a rule is dropped: scanning too much is visible in the report, hiding source is not.
 */
function parseGitignore(dir) {
  const names = new Set();
  const anchored = new Set();
  const negatedPrefixes = new Set();
  let ignoresAll = false;
  let raw = '';
  try {
    raw = fs.readFileSync(path.join(dir, '.gitignore'), 'utf8');
  } catch {
    return null;
  }
  for (const lineRaw of raw.split(/\r?\n/)) {
    let line = lineRaw.trim();
    if (!line || line.startsWith('#')) continue;
    if (line.startsWith('!')) {
      const neg = line.slice(1).replace(/^\/+/, '').replace(/\/+$/, '');
      if (neg) {
        negatedPrefixes.add(neg);
        negatedPrefixes.add(neg.split('/')[0]);
      }
      continue;
    }
    if (line === '*' || line === '/*') {
      ignoresAll = true;
      continue;
    }
    if (line.endsWith('/*')) line = line.slice(0, -2);
    if (/[*?[\]\\]/.test(line)) continue;
    const isAnchored = line.startsWith('/') || line.replace(/\/$/, '').includes('/');
    line = line.replace(/^\/+/, '').replace(/\/+$/, '');
    if (!line) continue;
    (isAnchored ? anchored : names).add(line);
  }
  for (const prefix of negatedPrefixes) {
    names.delete(prefix);
    anchored.delete(prefix);
  }
  // `*` with a wildcard re-include (`!*.go`, `!*/`) is an allowlist these rules cannot evaluate.
  if ([...negatedPrefixes].some((prefix) => /[*?[\]\\]/.test(prefix))) ignoresAll = false;
  return { names, anchored, negated: negatedPrefixes, ignoresAll };
}

/** Tracked files and their parent directories: git never ignores what is already in its index. */
function gitTrackedPaths(rootDir) {
  const tracked = new Set();
  let output = '';
  try {
    output = execFileSync('git', ['ls-files', '-z'], {
      cwd: rootDir,
      encoding: 'utf8',
      maxBuffer: 256 * 1024 * 1024,
      stdio: ['ignore', 'pipe', 'ignore'],
    });
  } catch {
    // Not a git work tree, or git is not installed: the .gitignore rules decide alone.
    return tracked;
  }
  for (const file of output.split('\0')) {
    for (let p = file; p && !tracked.has(p); p = p.slice(0, Math.max(0, p.lastIndexOf('/')))) tracked.add(p);
  }
  return tracked;
}

/** Evaluate the .gitignore files that apply to an entry; the one closest to it wins, as in git. */
function isGitignored(scopes, tracked, rel, name, isDirectory) {
  if (tracked.has(rel)) return false;
  for (let i = scopes.length - 1; i >= 0; i -= 1) {
    const { base, rules } = scopes[i];
    const local = base ? rel.slice(base.length + 1) : rel;
    if (rules.negated.has(local) || rules.negated.has(name)) return false;
    if (rules.anchored.has(local) || (isDirectory && rules.names.has(name))) return true;
    if (rules.ignoresAll && local === name) return true;
  }
  return false;
}

function normalizeExclude(list) {
  return new Set(
    (list || [])
      .map((item) => String(item).trim().replace(/\\/g, '/').replace(/^\.\//, '').replace(/\/+$/, ''))
      .filter(Boolean),
  );
}

function walkFiles(rootDir, options = {}) {
  const tracked = options.includeIgnored ? new Set() : gitTrackedPaths(rootDir);
  const exclude = normalizeExclude(options.exclude);
  const isComposer = fs.existsSync(path.join(rootDir, 'composer.json'));
  const isPhpGeneratedPath = (rel) =>
    isComposer && PHP_GENERATED_PATHS.some((p) => rel === p || rel.startsWith(`${p}/`));
  const skippedDirs = [];
  const files = [];

  const visit = (currentDir, parentScopes) => {
    let entries;
    try {
      entries = fs.readdirSync(currentDir, { withFileTypes: true });
    } catch {
      // An unreadable directory must not abort init or adopt; it is skipped.
      return;
    }
    entries.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
    const dirRel = path.relative(rootDir, currentDir).replace(/\\/g, '/');
    const rules = options.includeIgnored ? null : parseGitignore(currentDir);
    const scopes = rules ? [...parentScopes, { base: dirRel, rules }] : parentScopes;
    if (
      dirRel &&
      rules?.ignoresAll &&
      entries.every((e) => e.name === '.gitignore' || isGitignored(scopes, tracked, `${dirRel}/${e.name}`, e.name, e.isDirectory()))
    ) {
      skippedDirs.push({ path: `${dirRel}/`, reason: 'gitignore' });
      return;
    }
    for (const entry of entries) {
      const fullPath = path.join(currentDir, entry.name);
      // Dirent.isDirectory()/isFile() are false for symlinks, so links are never followed.
      if (entry.isDirectory()) {
        const rel = path.relative(rootDir, fullPath).replace(/\\/g, '/');
        if (SILENT_DIRS.has(entry.name)) continue;
        let reason = null;
        if (exclude.has(entry.name) || exclude.has(rel)) reason = 'exclude';
        else if (!options.includeIgnored) {
          if (IGNORED_DIRS.has(entry.name) || entry.name.endsWith('.egg-info') || isPhpGeneratedPath(rel)) {
            reason = 'builtin';
          } else if (fs.existsSync(path.join(fullPath, 'pyvenv.cfg'))) reason = 'virtualenv';
          else if (isGitignored(scopes, tracked, rel, entry.name, true)) reason = 'gitignore';
        }
        if (reason) {
          skippedDirs.push({ path: `${rel}/`, reason });
          continue;
        }
        visit(fullPath, scopes);
      } else if (entry.isFile()) {
        const rel = path.relative(rootDir, fullPath).replace(/\\/g, '/');
        if (!options.includeIgnored && (isPhpGeneratedPath(rel) || isGitignored(scopes, tracked, rel, entry.name, false))) continue;
        files.push({
          fullPath,
          relPath: rel,
        });
      }
    }
  };

  visit(rootDir, []);
  return { files, skippedDirs };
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
      if (deps['@inertiajs/react']) stack.push('Inertia', 'Inertia React');
      if (deps['@inertiajs/vue3'] || deps['@inertiajs/vue2']) stack.push('Inertia', 'Inertia Vue');
      if (deps['@inertiajs/svelte']) stack.push('Inertia');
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
    try {
      const xml = fs.readFileSync(path.join(projectDir, phpunitConfig), 'utf8').replace(/<!--[\s\S]*?-->/g, '');
      const driver = xml.match(/name="DB_CONNECTION"\s+value="([^"]+)"/);
      if (driver) {
        const names = { pgsql: 'PostgreSQL', mysql: 'MySQL', mariadb: 'MariaDB', sqlite: 'SQLite', sqlsrv: 'SQL Server' };
        // phpunit.xml declares the test database, which can differ from production.
        stack.push(`${names[driver[1]] || 'Database'} (test DB)`);
      }
    } catch {
      // Ignore unreadable phpunit config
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

// Subsystems a Laravel HTTP test runs without importing them: the request goes through the
// router and controllers, and booting the app loads its config, bootstrap file and providers.
const LARAVEL_REQUEST_SUBSYSTEMS = ['routes', 'app/Http', 'app/Providers', 'bootstrap', 'config'];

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

// Light plural folding applied to both intent words and code tokens (users -> user).
function foldWord(word) {
  return word.length > 3 && word.endsWith('s') && !word.endsWith('ss') ? word.slice(0, -1) : word;
}

/**
 * Split text into lowercase whole words. Identifiers are split on `_`, `-`,
 * digits boundaries and camelCase, so `selectedText` yields `selected`, `text`.
 */
function rawWords(text) {
  return text
    .replace(/([\p{Ll}\p{N}])(\p{Lu})/gu, '$1 $2')
    .replace(/(\p{Lu}+)(\p{Lu}\p{Ll})/gu, '$1 $2')
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
}

function extractKeywords(clause) {
  const out = new Set();
  for (const raw of rawWords(clause)) {
    if (raw.length < 3 || STOPWORDS.has(raw)) continue;
    const folded = foldWord(raw);
    if (STOPWORDS.has(folded)) continue;
    out.add(folded);
  }
  return [...out];
}

function addTokens(set, text) {
  for (const raw of rawWords(text)) set.add(foldWord(raw));
}

/** Names compared when attributing tests: lowercase, test markers and separators removed. */
function comparableName(relPath, { isTest }) {
  let name = path.basename(relPath, path.extname(relPath));
  if (isTest) {
    name = name
      .replace(/\.(?:test|spec)$/i, '')
      .replace(/^test_/i, '')
      .replace(/_(?:test|spec)s?$/i, '')
      .replace(/(?<=[A-Za-z0-9])Tests?$/, '');
  }
  return name.toLowerCase().replace(/[_-]/g, '');
}

/** Import-like specifiers found in a test file, as segment lists (relative dots removed). */
function extractReferences(file) {
  const specs = [];
  const content = file.content;
  const dotted = (value) => value.split('.').filter(Boolean);
  const pathLike = (value) => value.split(/[\\/]/).filter((seg) => seg && seg !== '.' && seg !== '..');

  switch (file.ext) {
    case '.py': {
      const re = /^\s*(?:from\s+([\w.]+)\s+import|import\s+([\w.]+(?:\s*,\s*[\w.]+)*))/gm;
      let m;
      while ((m = re.exec(content)) !== null) {
        if (m[1]) specs.push(dotted(m[1]));
        else for (const item of m[2].split(',')) specs.push(dotted(item.trim()));
      }
      break;
    }
    case '.java':
    case '.kt': {
      const re = /^\s*import\s+(?:static\s+)?([\w.]+)/gm;
      let m;
      while ((m = re.exec(content)) !== null) specs.push(dotted(m[1]));
      break;
    }
    case '.cs': {
      const re = /^\s*using\s+(?:static\s+)?([\w.]+)\s*;/gm;
      let m;
      while ((m = re.exec(content)) !== null) specs.push(dotted(m[1]));
      break;
    }
    case '.go': {
      const re = /^\s*(?:import\s+)?(?:[\w.]+\s+)?"([\w./-]+)"\s*$/gm;
      let m;
      while ((m = re.exec(content)) !== null) specs.push(pathLike(m[1]));
      break;
    }
    case '.rb':
    case '.php': {
      const re = /(?:require(?:_relative|_once)?|include(?:_once)?)\s*\(?\s*['"]([^'"]+)['"]/g;
      let m;
      while ((m = re.exec(content)) !== null) specs.push(pathLike(m[1]));
      break;
    }
    default: {
      const re = /(?:from\s+|require\(\s*|import\(\s*|import\s+)['"]([^'"]+)['"]/g;
      let m;
      while ((m = re.exec(content)) !== null) specs.push(pathLike(m[1]));
    }
  }
  return specs.filter((s) => s.length > 0);
}

function containsRun(haystack, needle) {
  if (needle.length === 0 || needle.length > haystack.length) return false;
  for (let i = 0; i <= haystack.length - needle.length; i += 1) {
    let ok = true;
    for (let j = 0; j < needle.length; j += 1) {
      if (haystack[i + j] !== needle[j]) {
        ok = false;
        break;
      }
    }
    if (ok) return true;
  }
  return false;
}

function bucketReferenceMatcher(bucket) {
  const keySegs = bucket.key.split('/');
  const tail = keySegs.length === 2 && CONTAINER_DIRS.has(keySegs[0]) ? keySegs[1] : null;
  const dirs = new Map();
  for (const f of bucket.files) {
    const d = f.relPath.split('/').slice(0, -1);
    if (d.length >= 2) dirs.set(d.join('/'), d.slice(-3));
  }
  const dirRuns = [...dirs.values()];
  return (segs) => {
    if (bucket.key === 'root') return false;
    if (containsRun(segs, keySegs)) return true;
    if (tail && segs[0] === tail) return true;
    return dirRuns.some((run) => containsRun(segs, run));
  };
}

/** Split off the sample artifacts `init` installs, which describe no real project. */
function withoutUntouchedTemplates(workspace) {
  const placeholders = [];
  const isReal = (artifact) => {
    if (!isUntouchedTemplate(workspace, artifact.filePath)) return true;
    placeholders.push(path.relative(workspace.blueprintDir, artifact.filePath).replace(/\\/g, '/'));
    return false;
  };
  const real = { ...workspace };
  for (const key of ['needs', 'requirements', 'atomicElements', 'verifications', 'validations']) {
    real[key] = workspace[key].filter(isReal);
  }
  if (workspace.pbsArchitecture && !isReal(workspace.pbsArchitecture)) {
    real.pbsArchitecture = null;
    real.arcIds = [];
  }
  if (workspace.interfacesN2 && !isReal(workspace.interfacesN2)) {
    real.interfacesN2 = null;
    real.ifcIds = [];
  }
  return { workspace: real, placeholders };
}

function summarizeBaseline(projectDir) {
  const blueprintDir = path.join(projectDir, '.vblueprint');
  let isDir = false;
  try {
    isDir = fs.statSync(blueprintDir).isDirectory();
  } catch {
    isDir = false;
  }
  if (!isDir) return { exists: false };

  let workspace;
  let placeholders;
  try {
    ({ workspace, placeholders } = withoutUntouchedTemplates(loadWorkspace(projectDir)));
  } catch (err) {
    return { exists: true, error: err instanceof Error ? err.message : String(err) };
  }
  const trace = buildTraceabilityReport(workspace);
  const toArray = (v) => (!v ? [] : Array.isArray(v) ? v : [v]);

  const vcsByReq = new Map();
  for (const vcs of workspace.verifications) {
    for (const target of toArray(vcs.meta.requirement_id || vcs.meta.requirement_ids || vcs.meta.verifies)) {
      if (!vcsByReq.has(target)) vcsByReq.set(target, []);
      vcsByReq.get(target).push(vcs);
    }
  }

  const failedVerification = [];
  for (const req of workspace.requirements) {
    const failed = (vcsByReq.get(req.id) || []).find((v) => String(v.meta.status).toLowerCase() === 'failed');
    if (failed) {
      const evidence = failed.meta.evidence || failed.meta.evidence_path || '';
      failedVerification.push({
        requirement: req.id,
        vcs: failed.id,
        evidence: String(evidence).split('\n')[0].trim(),
      });
    }
  }
  const failedIds = new Set(failedVerification.map((f) => f.requirement));

  const arcs = [];
  if (workspace.pbsArchitecture) {
    const seen = new Set();
    const re = /\b(ARC-\d{2,4})\b[\s:|`*—–-]*([^|\n]*)/g;
    let m;
    while ((m = re.exec(workspace.pbsArchitecture.raw)) !== null) {
      if (seen.has(m[1])) continue;
      seen.add(m[1]);
      arcs.push({ id: m[1], name: m[2].replace(/[`*]/g, '').trim().slice(0, 60) });
    }
    arcs.sort((a, b) => (a.id < b.id ? -1 : 1));
  }

  return {
    exists: true,
    counts: {
      STK: workspace.needs.length,
      SYS: workspace.requirements.length,
      ARC: workspace.arcIds.length,
      IFC: workspace.ifcIds.length,
      ELM: workspace.atomicElements.length,
      VCS: workspace.verifications.length,
      VAL: workspace.validations.length,
    },
    placeholders,
    arcs,
    failedVerification,
    unverified: trace.unverifiedRequirements.filter((id) => !failedIds.has(id)),
    unvalidated: [...trace.unvalidatedNeeds],
  };
}

/**
 * Cheap brownfield check used by `init`: counts non-test source files with the
 * same ignore rules as `adopt`, without reading file contents.
 */
export function detectBrownfield(targetDir = process.cwd()) {
  const projectDir = path.resolve(targetDir);
  if (!fs.existsSync(projectDir)) return { brownfield: false, sourceFilesCount: 0, detectedStack: [] };
  const { files: allFiles } = walkFiles(projectDir);
  const sourceFilesCount = allFiles.filter(
    (f) => SOURCE_EXTENSIONS.has(path.extname(f.relPath).toLowerCase()) && !isTestFile(f.relPath) && !isGeneratedByName(f.relPath),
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
 * @param {{ intent?: string, exclude?: string[], includeIgnored?: boolean }} [options]
 */
export function analyzeLegacyRepository(targetDir = process.cwd(), options = {}) {
  const projectDir = path.resolve(targetDir);
  if (!fs.existsSync(projectDir)) {
    throw new Error(`Target directory does not exist: ${projectDir}`);
  }

  const { files: allFiles, skippedDirs } = walkFiles(projectDir, {
    exclude: options.exclude,
    includeIgnored: Boolean(options.includeIgnored),
  });
  const allRelPaths = allFiles.map((f) => f.relPath);
  const stackInfo = detectStack(projectDir, allRelPaths);
  const baseline = summarizeBaseline(projectDir);

  const codeFiles = [];
  const testFiles = [];
  const generatedSkipped = [];
  let oversizedSkipped = 0;

  for (const file of allFiles) {
    const ext = path.extname(file.relPath).toLowerCase();
    const byName = isGeneratedByName(file.relPath);
    if (byName) {
      generatedSkipped.push(file.relPath);
      continue;
    }
    if (!SOURCE_EXTENSIONS.has(ext)) continue;

    let content = '';
    try {
      if (fs.statSync(file.fullPath).size > MAX_FILE_BYTES) {
        oversizedSkipped += 1;
        continue;
      }
      content = fs.readFileSync(file.fullPath, 'utf8');
    } catch {
      continue;
    }
    if (hasGeneratedHeader(content)) {
      generatedSkipped.push(file.relPath);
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

  // Attribute each test file at most once per subsystem, by (a) co-location in the same
  // subsystem, (b) normalised basename match, (c) PHP PSR-4 imports or HTTP feature calls,
  // (d) folder convention / Laravel alias, or (e) an import/require that references the subsystem.
  const buckets = [...subsystemMap.values()];
  const matchers = new Map(buckets.map((b) => [b.key, bucketReferenceMatcher(b)]));
  const codeFilesByPath = new Map(codeFiles.map((f) => [f.relPath, f]));
  const codeNames = new Map(
    buckets.map((b) => [
      b.key,
      new Set(
        b.files
          .map((f) => comparableName(f.relPath, { isTest: false }))
          .filter((n) => n && !GENERIC_NAMES.has(n)),
      ),
    ]),
  );
  for (const tf of testFiles) {
    const testName = comparableName(tf.relPath, { isTest: true });
    const refs = extractReferences(tf);
    const phpCovered = tf.ext === '.php' ? phpCoveredSubsystems(tf, codeFilesByPath) : new Set();
    if (tf.ext === '.php' && HTTP_TEST_CALL.test(tf.content)) {
      for (const key of LARAVEL_REQUEST_SUBSYSTEMS) phpCovered.add(key);
    }
    const testFolders = tf.relPath
      .toLowerCase()
      .split('/')
      .slice(1, -1)
      .filter((d) => !TEST_LAYER_DIRS.has(d));
    for (const bucket of buckets) {
      const colocated = tf.subsystem === bucket.key;
      const nameMatch = testName && !GENERIC_NAMES.has(testName) && codeNames.get(bucket.key).has(testName);
      const phpMatch = phpCovered.has(bucket.key);
      const bucketTail = bucket.key.split('/').pop().toLowerCase();
      const folderMatch = testFolders.some((d) => (TEST_SEGMENT_ALIASES[d] || d) === bucketTail);
      const refMatch =
        !colocated && !nameMatch && !phpMatch && !folderMatch && refs.some((segs) => matchers.get(bucket.key)(segs));
      if (colocated || nameMatch || phpMatch || folderMatch || refMatch) bucket.testsCount += 1;
    }
  }

  const subsystems = buckets
    .sort((a, b) => b.loc - a.loc || (a.key < b.key ? -1 : 1))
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
    .sort((a, b) => b.loc - a.loc || (a.relPath < b.relPath ? -1 : 1))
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

  // Whole-word token corpus of what the code actually names today (paths + identifiers).
  const corpus = new Set();
  for (const f of codeFiles) addTokens(corpus, `${f.relPath}\n${f.content.slice(0, 4000)}`);
  for (const f of testFiles) addTokens(corpus, f.relPath);
  for (const i of interfaces) addTokens(corpus, `${i.kind} ${i.detail}`);

  const intentSource = options.intent ? 'explicit' : stackInfo.readmeBody ? 'readme' : 'none';
  const clauses = splitIntentClauses(options.intent || '', stackInfo.readmeBody);

  const matchedCapabilities = [];
  const missingFromIntent = [];

  for (const clause of clauses) {
    const keywords = extractKeywords(clause);
    if (keywords.length === 0) continue;
    const hits = keywords.filter((kw) => corpus.has(kw));
    const ratio = hits.length / keywords.length;
    if (ratio >= 0.45 && hits.length >= 1) {
      matchedCapabilities.push({ clause, matchedKeywords: hits, confidencePct: Math.round(ratio * 100) });
    } else {
      missingFromIntent.push({ clause, missingKeywords: keywords.filter((kw) => !hits.includes(kw)) });
    }
  }

  const byReason = { builtin: 0, gitignore: 0, virtualenv: 0, exclude: 0 };
  for (const d of skippedDirs) byReason[d.reason] += 1;
  const excluded = {
    directoriesSkipped: skippedDirs.length,
    byReason,
    generatedFilesSkipped: generatedSkipped.length,
    oversizedFilesSkipped: oversizedSkipped,
    includeIgnored: Boolean(options.includeIgnored),
    examples: [
      ...skippedDirs.map((d) => `${d.path} (${d.reason})`),
      ...generatedSkipped.map((p) => `${p} (generated)`),
    ].slice(0, 5),
  };

  const hasAsBuiltReport = fs.existsSync(path.join(projectDir, '.vblueprint', '08-governance', 'reverse-gap-report.md'));
  const totalBaselineArtifacts = baseline.counts
    ? Object.values(baseline.counts).reduce((sum, n) => sum + n, 0)
    : 0;
  const hasPopulatedBaseline = baseline.exists && (hasAsBuiltReport || totalBaselineArtifacts > 0);
  const governanceGaps = [];
  if (!baseline.exists) {
    governanceGaps.push('No .vblueprint/ INCOSE requirements or RVTM baseline exists yet.');
  } else if (!hasPopulatedBaseline) {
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
  if (!hasPopulatedBaseline) {
    remediationPlan.push('Run `v-blueprint adopt --dir . --write` to persist As-Built subsystems (`ARC-*`) and interfaces (`IFC-*`).');
  } else {
    const list = (ids) => ids.slice(0, 6).join(', ') + (ids.length > 6 ? `, +${ids.length - 6} more` : '');
    if (baseline.failedVerification && baseline.failedVerification.length > 0) {
      remediationPlan.push(
        `Run \`/v-gap\` then \`/v-verify\` to fix failed verification for: ${list(baseline.failedVerification.map((f) => f.requirement))}.`,
      );
    }
    if (baseline.unverified && baseline.unverified.length > 0) {
      remediationPlan.push(`Run \`/v-gap\` then \`/v-verify\` to collect evidence for unverified: ${list(baseline.unverified)}.`);
    }
    if (baseline.unvalidated && baseline.unvalidated.length > 0) {
      remediationPlan.push(`Run \`/v-gap\` then \`/v-validate\` to validate needs: ${list(baseline.unvalidated)}.`);
    }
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
    excluded,
    baseline,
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
 * One-line, human-readable description of the scan boundary.
 * @param {ReturnType<typeof analyzeLegacyRepository>['excluded']} ex
 */
export function describeExclusions(ex) {
  const r = ex.byReason;
  const parts = [
    `${ex.directoriesSkipped} dir(s) (built-in ${r.builtin}, .gitignore ${r.gitignore}, virtualenv ${r.virtualenv}, --exclude ${r.exclude})`,
    `${ex.generatedFilesSkipped} generated file(s)`,
    `${ex.oversizedFilesSkipped} file(s) larger than 1 MB`,
  ];
  let text = parts.join(', ');
  if (ex.includeIgnored) text += '; built-in/.gitignore rules disabled (--include-ignored)';
  if (ex.examples.length > 0) text += `; e.g. ${ex.examples.join(', ')}`;
  return text;
}

function formatBaselineSection(report, n) {
  const b = report.baseline;
  const out = [`## ${n}. Existing .vblueprint Baseline`, ''];
  if (b.error) {
    out.push(`- Baseline directory found but could not be loaded: ${b.error}`, '');
    return out;
  }
  const c = b.counts;
  out.push(
    `- **Baseline artifacts**: ${c.STK} STK, ${c.SYS} SYS, ${c.ARC} ARC, ${c.IFC} IFC, ${c.ELM} ELM, ${c.VCS} VCS, ${c.VAL} VAL`,
    `- **Baseline ARC IDs**: ${b.arcs.length > 0 ? b.arcs.map((a) => (a.name ? `${a.id} (${a.name})` : a.id)).join(', ') : 'none'}`,
    ...(b.placeholders.length > 0
      ? [`- **Not counted**: ${b.placeholders.length} untouched template file(s) installed by \`init\`: ${b.placeholders.join(', ')}`]
      : []),
    '- **Note**: the `ARC-00N` buckets in section 1 are provisional, inferred from folders; they are NOT the `ARC-*` IDs of this baseline.',
    '',
  );
  if (c.SYS === 0) {
    out.push('- No system requirements (`SYS-*`) written yet.');
  } else {
    out.push(
      ...(b.failedVerification.length > 0
        ? b.failedVerification.map(
            (f) => `- [FAILED VERIFICATION] ${f.requirement} (${f.vcs}${f.evidence ? `: ${f.evidence}` : ''})`,
          )
        : ['- No requirement has a failed verification sheet.']),
      ...(b.unverified.length > 0
        ? b.unverified.map((id) => `- [UNVERIFIED] ${id} (VCS pending or missing)`)
        : ['- Every requirement has a passed verification sheet.']),
    );
  }
  if (c.STK === 0) {
    out.push('- No stakeholder needs (`STK-*`) written yet.');
  } else {
    out.push(
      ...(b.unvalidated.length > 0
        ? b.unvalidated.map((id) => `- [UNVALIDATED] ${id} (no passed VAL-*)`)
        : ['- Every stakeholder need has a passed validation.']),
    );
  }
  out.push('');
  return out;
}

/**
 * Render a deterministic Reverse-V Mission Gap Report in Markdown.
 * @param {ReturnType<typeof analyzeLegacyRepository>} report
 */
export function formatReverseGapMarkdown(report) {
  const hasBaseline = report.baseline && report.baseline.exists;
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
    `- **Excluded from analysis**: ${describeExclusions(report.excluded)}`,
    '',
    '## 1. What the System Actually Does Today (As-Built Subsystems)',
    '',
    '| ID | Subsystem | Files | Tests | LOC | Languages |',
    '|---|---|---|---|---|---|',
    ...report.subsystems.map(
      (s) => `| ${s.id} | \`${s.name}\` | ${s.fileCount} | ${s.testCount} | ${s.loc} | ${s.languages.join(', ')} |`,
    ),
    '',
    '## 2. Intent Goals With Keyword Evidence in Code',
    '',
    '_Heuristic whole-word overlap between each clause and file paths/identifiers. It is a lead to confirm, not proof the behavior works._',
    '',
    ...(report.matchedCapabilities.length > 0
      ? report.matchedCapabilities.map(
          (m) => `- [KEYWORD EVIDENCE] ${m.clause} (${m.confidencePct}% keyword overlap; matched: ${m.matchedKeywords.join(', ')})`,
        )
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
    ...(hasBaseline ? formatBaselineSection(report, 5) : []),
    `## ${hasBaseline ? 6 : 5}. Remediation Path (Reverse-V -> Forward-V)`,
    '',
    ...report.remediationPlan.map((step, i) => `${i + 1}. ${step}`),
    '',
  ];

  return lines.join('\n');
}
