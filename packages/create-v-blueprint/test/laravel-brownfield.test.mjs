import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { analyzeLegacyRepository, detectBrownfield } from '../src/engine/reverse.mjs';
import { runInit } from '../src/commands/init.mjs';

function write(root, rel, content = '') {
  const full = path.join(root, rel);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content, 'utf8');
}

function laravelFixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'vblueprint-laravel-'));
  write(
    root,
    'composer.json',
    JSON.stringify({
      require: { 'laravel/framework': '^13.0', 'inertiajs/inertia-laravel': '^3.0' },
      'require-dev': { 'pestphp/pest': '^4.0' },
    }),
  );
  write(
    root,
    'package.json',
    JSON.stringify({
      dependencies: { react: '^19.0.0', '@inertiajs/react': '^3.0.0' },
      devDependencies: { vite: '^7.0.0', tailwindcss: '^4.0.0' },
    }),
  );
  write(root, '.gitignore', '/vendor\n/node_modules\n# generated\n/resources/js/actions\n/resources/js/routes\n/resources/js/wayfinder\n*.log\n!keep.log\n');
  write(root, 'app/Http/Controllers/FooController.php', '<?php\nclass FooController {}\n');
  write(root, 'app/Services/Bar.php', '<?php\nclass Bar {}\n');
  write(root, 'tests/Feature/FooControllerTest.php', '<?php\n');
  write(root, 'tests/Feature/Api/ApiAuthTest.php', '<?php\n');
  write(root, 'tests/Unit/Services/BarTest.php', '<?php\n');
  write(root, 'tests/Pest.php', '<?php\n');
  write(root, 'tests/TestCase.php', '<?php\n');
  write(root, 'bootstrap/cache/services.php', '<?php\n');
  write(root, 'bootstrap/ssr/ssr.js', 'export {};\n');
  write(root, 'storage/framework/views/x.php', '<?php\n');
  write(root, 'public/build/app.js', 'export {};\n');
  write(root, 'resources/js/actions/gen.ts', 'export {};\n');
  write(root, 'resources/js/routes/index.ts', 'export {};\n');
  write(root, 'resources/js/pages/home.tsx', 'export default function Home() { return null; }\n');
  return root;
}

test('detects Laravel, Inertia, Pest, React and Tailwind from manifests', () => {
  const root = laravelFixture();
  try {
    const { stack } = analyzeLegacyRepository(root);
    for (const label of ['Node.js', 'React', 'Vite', 'PHP / Composer', 'Laravel', 'Inertia', 'Pest', 'Inertia React', 'Tailwind CSS']) {
      assert.ok(stack.includes(label), `missing ${label} in ${stack.join(', ')}`);
    }
    assert.ok(!stack.includes('PHPUnit'));
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('falls back to PHPUnit and Livewire, and survives malformed composer.json', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'vblueprint-php-'));
  try {
    write(root, 'composer.json', JSON.stringify({ require: { 'livewire/livewire': '^3' }, 'require-dev': { 'phpunit/phpunit': '^11' } }));
    const { stack } = analyzeLegacyRepository(root);
    assert.ok(stack.includes('PHPUnit') && stack.includes('Livewire'));

    write(root, 'composer.json', '{ not json');
    assert.ok(analyzeLegacyRepository(root).stack.includes('PHP / Composer'));
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('recognizes PHP tests and does not turn tests/ into a subsystem', () => {
  const root = laravelFixture();
  try {
    const report = analyzeLegacyRepository(root);
    assert.equal(report.summary.testFilesCount, 5);
    assert.ok(!report.subsystems.some((s) => s.name === 'tests'));
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('ignores Laravel generated paths and gitignored entries', () => {
  const root = laravelFixture();
  try {
    const report = analyzeLegacyRepository(root);
    const names = report.subsystems.map((s) => s.name);
    for (const bad of ['bootstrap', 'storage', 'public']) {
      assert.ok(!names.includes(bad), `unexpected subsystem ${bad}`);
    }
    const allFiles = report.subsystems.flatMap((s) => s.sampleFiles);
    assert.ok(!allFiles.some((f) => f.includes('actions/') || f.includes('routes/')));
    assert.equal(report.summary.sourceFilesCount, 3);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('attributes tests to subsystems by class stem and path convention', () => {
  const root = laravelFixture();
  try {
    const report = analyzeLegacyRepository(root);
    const http = report.subsystems.find((s) => s.name === 'app/Http');
    const services = report.subsystems.find((s) => s.name === 'app/Services');
    assert.equal(http.testCount, 2); // FooControllerTest by stem, Feature/Api/ApiAuthTest by alias
    assert.equal(services.testCount, 1);
    assert.ok(!report.untestedBlindSpots.some((u) => u.subsystem === 'app/Http' || u.subsystem === 'app/Services'));
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('unmatched tests still count globally and malformed gitignore lines do not throw', () => {
  const root = laravelFixture();
  try {
    write(root, '.gitignore', '[unclosed\n**/weird/**\n/resources/js/actions\n');
    write(root, 'tests/Unit/OrphanTest.php', '<?php\n');
    const report = analyzeLegacyRepository(root);
    assert.equal(report.summary.testFilesCount, 6);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('detectBrownfield uses a source-file threshold', () => {
  const root = laravelFixture();
  try {
    assert.equal(detectBrownfield(root).brownfield, false);
    for (let i = 0; i < 10; i += 1) write(root, `app/Models/M${i}.php`, '<?php\n');
    const info = detectBrownfield(root);
    assert.equal(info.brownfield, true);
    assert.ok(info.detectedStack.includes('Laravel'));
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

async function runInitCaptured(flags) {
  const original = console.log;
  const chunks = [];
  console.log = (...args) => chunks.push(args.join(' '));
  try {
    const code = await runInit({ yes: true, tools: 'claude', ...flags });
    return { code, out: chunks.join('\n') };
  } finally {
    console.log = original;
  }
}

test('init on an existing Laravel app leads with adopt', async () => {
  const root = laravelFixture();
  try {
    for (let i = 0; i < 10; i += 1) write(root, `app/Models/M${i}.php`, '<?php\n');
    const text = await runInitCaptured({ dir: root });
    assert.match(text.out, /adopt --dir \. --intent/);
    assert.match(text.out, /\/v-adopt/);
    assert.match(text.out, /\/v-gap/);
    assert.doesNotMatch(text.out, /run \/v-concept/);

    const json = await runInitCaptured({ dir: root, json: true, force: true });
    const parsed = JSON.parse(json.out);
    assert.equal(parsed.brownfield, true);
    assert.ok(parsed.detectedStack.includes('Laravel'));
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('init on an empty directory keeps the greenfield path', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'vblueprint-green-'));
  try {
    const text = await runInitCaptured({ dir: root });
    assert.match(text.out, /run \/v-concept/);
    assert.doesNotMatch(text.out, /adopt/);

    const json = await runInitCaptured({ dir: root, json: true, force: true });
    assert.equal(JSON.parse(json.out).brownfield, false);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('source files whose name merely ends in "test" are not counted as tests', () => {
  const root = laravelFixture();
  try {
    write(root, 'app/Models/Contest.php', '<?php\nclass Contest {}\n');
    write(root, 'config/latest.php', '<?php\nreturn [];\n');
    const report = analyzeLegacyRepository(root);
    assert.equal(report.summary.testFilesCount, 5);
    assert.ok(report.subsystems.some((s) => s.name === 'app/Models'));
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('governance gap follows the init then adopt --write flow', () => {
  const root = laravelFixture();
  try {
    const missing = 'No .vblueprint/ INCOSE requirements or RVTM baseline exists yet.';
    const scaffolded = '.vblueprint/ is scaffolded but holds no as-built baseline yet.';
    const persistStep = (r) => r.remediationPlan.some((step) => step.includes('adopt --dir . --write'));

    const before = analyzeLegacyRepository(root);
    assert.ok(before.governanceGaps.includes(missing));
    assert.ok(persistStep(before));

    write(root, '.vblueprint/.state/manifest.json', '{}');
    const afterInit = analyzeLegacyRepository(root);
    assert.ok(!afterInit.governanceGaps.includes(missing));
    assert.ok(afterInit.governanceGaps.includes(scaffolded));
    assert.ok(persistStep(afterInit));

    write(root, '.vblueprint/08-governance/reverse-gap-report.md', '# report\n');
    const afterAdopt = analyzeLegacyRepository(root);
    assert.ok(!afterAdopt.governanceGaps.includes(scaffolded));
    assert.ok(!persistStep(afterAdopt));
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('bare .gitignore names and negations never hide source', () => {
  const root = laravelFixture();
  try {
    fs.appendFileSync(path.join(root, '.gitignore'), 'lib/\nbuild\n!lib/keep\n');
    write(root, 'lib/core/engine.php', '<?php\nclass Engine {}\n');
    const report = analyzeLegacyRepository(root);
    assert.ok(report.subsystems.some((s) => s.name.startsWith('lib')));
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('uppercase-stem PHP tests outside tests/ are still tests', () => {
  const root = laravelFixture();
  try {
    write(root, 'app/Support/APITest.php', '<?php\n');
    assert.equal(analyzeLegacyRepository(root).summary.testFilesCount, 6);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('an unreadable directory is skipped instead of aborting', { skip: process.platform === 'win32' || process.getuid?.() === 0 }, () => {
  const root = laravelFixture();
  const locked = path.join(root, 'secret');
  try {
    write(root, 'secret/hidden.php', '<?php\n');
    fs.chmodSync(locked, 0o000);
    assert.doesNotThrow(() => detectBrownfield(root));
    assert.equal(analyzeLegacyRepository(root).summary.sourceFilesCount, 3);
  } finally {
    fs.chmodSync(locked, 0o755);
    fs.rmSync(root, { recursive: true, force: true });
  }
});
