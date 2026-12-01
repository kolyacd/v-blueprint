import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { analyzeLegacyRepository } from '../src/engine/reverse.mjs';

function write(root, relPath, content) {
  const full = path.join(root, relPath);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content);
}

function scaffoldLaravelApp(root) {
  write(
    root,
    'composer.json',
    JSON.stringify({
      require: { 'laravel/framework': '^12.0', 'inertiajs/inertia-laravel': '^2.0', 'laravel/horizon': '^5.0' },
      'require-dev': { 'pestphp/pest': '^3.0' },
    }),
  );
  write(root, 'package.json', JSON.stringify({ dependencies: { react: '^19.0.0', '@inertiajs/react': '^2.0.0' } }));
  write(
    root,
    'phpunit.xml',
    '<phpunit><php><!-- <env name="DB_CONNECTION" value="sqlite"/> --><env name="DB_CONNECTION" value="pgsql"/></php></phpunit>',
  );
  write(root, 'artisan', '#!/usr/bin/env php\n<?php\n');
  write(
    root,
    'routes/web.php',
    "<?php\nuse Illuminate\\Support\\Facades\\Route;\nRoute::get('/orders', [OrderController::class, 'index']);\nRoute::post('/orders', [OrderController::class, 'store']);\nRoute::resource('assets', AssetController::class);\n",
  );
  write(root, 'routes/channels.php', "<?php\nBroadcast::channel('tenant.{id}', fn () => true);\n");
  write(root, 'app/Models/Contest.php', '<?php\nnamespace App\\Models;\nclass Contest extends Model {}\n');
  write(root, 'resources/js/hooks/useNav.ts', "import { router } from '@inertiajs/react';\nrouter.get('/orders');\n");
  write(root, 'app/Services/PgBridge.php', '<?php\nclass PgBridge { public function c() { return new Client(); } }\n');
  write(root, 'tests/Unit/CacheTest.php', "<?php\nit('caches', function () { $cache->get('k'); });\n");
  write(root, 'app/Models/Order.php', '<?php\nnamespace App\\Models;\nclass Order extends Model {}\n');
  write(
    root,
    'app/Services/Billing/InvoiceService.php',
    "<?php\nnamespace App\\Services\\Billing;\nclass InvoiceService { public function send() { return Http::post('https://example.test'); } }\n",
  );
  write(root, 'app/Jobs/SyncOrders.php', '<?php\nnamespace App\\Jobs;\nclass SyncOrders implements ShouldQueue {}\n');
  write(root, 'app/Http/Controllers/OrderController.php', '<?php\nnamespace App\\Http\\Controllers;\nclass OrderController {}\n');
  write(
    root,
    'tests/Feature/OrderIndexTest.php',
    "<?php\nuse App\\Models\\Order;\nit('lists orders', function () { $this->get('/orders')->assertOk(); });\n",
  );
  write(
    root,
    'tests/Unit/InvoiceServiceTest.php',
    "<?php\nuse App\\Services\\Billing\\InvoiceService;\nit('builds', fn () => expect(new InvoiceService())->toBeObject());\n",
  );
  write(root, 'resources/js/Pages/Orders/Index.tsx', "import { router } from '@inertiajs/react';\nrouter.post('/orders');\n");
  // Framework-generated files that must never count as architecture
  write(root, 'storage/framework/views/abc123.php', '<?php echo "compiled blade"; ?>\n');
  write(root, 'bootstrap/cache/services.php', '<?php return [];\n');
  write(root, '.claude/skills/helper.mjs', 'export const helper = 1;\n');
}

test('adopt understands a Laravel + Inertia + Pest repository', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vblueprint-laravel-'));
  try {
    scaffoldLaravelApp(tmpDir);
    const report = analyzeLegacyRepository(tmpDir);

    for (const tech of ['Laravel', 'Inertia', 'Pest', 'PostgreSQL (test DB)', 'Queues (Horizon)', 'React']) {
      assert.ok(report.stack.includes(tech), `stack should include ${tech}: ${report.stack.join(', ')}`);
    }

    assert.equal(report.summary.testFilesCount, 3, 'Pest *Test.php files under a root tests/ folder are tests');

    const names = report.subsystems.map((s) => s.name);
    for (const noise of ['storage', 'bootstrap', '.claude']) {
      assert.ok(!names.includes(noise), `${noise} must not be a subsystem: ${names.join(', ')}`);
    }

    const byName = Object.fromEntries(report.subsystems.map((s) => [s.name, s]));
    assert.ok(byName['app/Models'].testCount >= 1, 'use App\\Models\\Order pairs the feature test with app/Models');
    assert.ok(byName['app/Services'].testCount >= 1, 'InvoiceServiceTest pairs with app/Services');
    assert.equal(byName['app/Http'].testCount, 1, 'only the HTTP feature test covers controllers, not $cache->get()');
    assert.ok(byName['app/Models'].fileCount >= 2, 'Contest.php is a model, not a test');
    assert.ok(byName.routes.testCount >= 1, 'HTTP feature tests cover routes');

    const routes = report.interfaces.find((i) => i.kind === 'HTTP Routes');
    assert.ok(routes, 'Laravel route file is reported as one HTTP boundary');
    assert.match(routes.detail, /3 routes in routes\/web\.php/);
    assert.ok(report.interfaces.some((i) => i.kind === 'WebSocket Channels'));
    assert.ok(report.interfaces.some((i) => i.kind === 'Async Queue'));
    assert.ok(report.interfaces.some((i) => i.kind === 'Persistence Boundary' && /Eloquent/.test(i.detail)));
    const outbound = report.interfaces.find((i) => i.kind === 'Outbound HTTP' && i.source === 'app/Services');
    assert.ok(outbound && !outbound.detail.includes('PgBridge'), 'a bare new Client() is not Guzzle');
    assert.ok(
      !report.interfaces.some((i) => i.kind === 'HTTP Route' && i.detail.includes('resources/')),
      'Inertia router.post() in a component is client navigation, not a server route',
    );
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('adopt respects .gitignore when the target is a git work tree', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vblueprint-gitignore-'));
  try {
    write(tmpDir, 'src/core/engine.js', 'export const run = () => 1;\n');
    write(tmpDir, 'generated/huge.js', 'export const blob = 1;\n');
    write(tmpDir, '.gitignore', 'generated/\n');
    execFileSync('git', ['init', '-q'], { cwd: tmpDir });

    const report = analyzeLegacyRepository(tmpDir);
    const names = report.subsystems.map((s) => s.name);
    assert.ok(names.includes('src/core'));
    assert.ok(!names.includes('generated'), `ignored paths must not be subsystems: ${names.join(', ')}`);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
