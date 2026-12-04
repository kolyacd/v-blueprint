import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { analyzeLegacyRepository, formatReverseGapMarkdown } from '../src/engine/reverse.mjs';
import { installBlueprintWorkspace } from '../src/adapters/installer.mjs';
import { runAdopt } from '../src/commands/adopt.mjs';

function write(root, rel, content = 'export const x = 1;\n') {
  const full = path.join(root, rel);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content, 'utf8');
}

function withTmp(fn) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vbp-accuracy-'));
  try {
    return fn(dir);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

function adoptWrite(root) {
  const original = console.log;
  console.log = () => {};
  try {
    return runAdopt({ dir: root, write: true, tools: 'claude' });
  } finally {
    console.log = original;
  }
}

function scannedFiles(root, options) {
  return analyzeLegacyRepository(root, options)
    .subsystems.flatMap((s) => s.sampleFiles)
    .sort();
}

const artifact = (root, rel) => path.join(root, '.vblueprint', rel);

test('a nested .gitignore holding only `*` hides its directory and reports it', () => {
  withTmp((root) => {
    write(root, 'src/core/engine.js');
    write(root, 'runtime/views/.gitignore', '*\n!.gitignore\n');
    write(root, 'runtime/views/compiled.js');
    write(root, 'runtime/views/deep/compiled.js');

    assert.deepEqual(scannedFiles(root), ['src/core/engine.js']);
    const { excluded } = analyzeLegacyRepository(root);
    assert.equal(excluded.byReason.gitignore, 1);
    assert.ok(excluded.examples.includes('runtime/views/ (gitignore)'));
    assert.equal(scannedFiles(root, { includeIgnored: true }).length, 3);
  });
});

test('a nested `*` keeps the entries it re-includes', () => {
  withTmp((root) => {
    write(root, 'data/.gitignore', '*\n!kept/\n!.gitignore\n');
    write(root, 'data/kept/a.js');
    write(root, 'data/dropped/b.js');
    write(root, 'data/loose.js');
    assert.deepEqual(scannedFiles(root), ['data/kept/a.js']);
  });
});

test('a `*` combined with wildcard re-includes never hides source', () => {
  withTmp((root) => {
    write(root, 'pkg/.gitignore', '*\n!*/\n!*.js\n');
    write(root, 'pkg/a.js');
    assert.deepEqual(scannedFiles(root), ['pkg/a.js']);
  });
});

test('nested .gitignore rules apply only below their own directory', () => {
  withTmp((root) => {
    write(root, 'one/.gitignore', 'gen/\n/out\n');
    write(root, 'one/gen/a.js');
    write(root, 'one/deep/gen/a.js');
    write(root, 'one/out/a.js');
    write(root, 'one/deep/out/kept.js');
    write(root, 'two/gen/kept.js');
    write(root, 'two/out/kept.js');
    assert.deepEqual(scannedFiles(root), ['one/deep/out/kept.js', 'two/gen/kept.js', 'two/out/kept.js']);
  });
});

test('a nested negation overrides a rule inherited from the root', () => {
  withTmp((root) => {
    write(root, '.gitignore', 'gen/\n');
    write(root, 'one/.gitignore', '!gen/\n');
    write(root, 'one/gen/kept.js');
    write(root, 'two/gen/dropped.js');
    assert.deepEqual(scannedFiles(root), ['one/gen/kept.js']);
  });
});

function laravelApp(root, testBody) {
  write(root, 'composer.json', JSON.stringify({ require: { 'laravel/framework': '^13.0' } }));
  write(root, 'config/app.php', '<?php\nreturn [];\n');
  write(root, 'bootstrap/app.php', '<?php\nreturn 1;\n');
  write(root, 'app/Providers/AppServiceProvider.php', '<?php\nclass AppServiceProvider {}\n');
  write(root, 'app/Rules/Iban.php', '<?php\nclass Iban {}\n');
  write(root, 'tests/Feature/HomePageTest.php', testBody);
}

test('Laravel HTTP tests cover the wiring that boots with every request', () => {
  withTmp((root) => {
    laravelApp(root, "<?php\nit('loads', function () { $this->get('/')->assertOk(); });\n");
    const untested = analyzeLegacyRepository(root).untestedBlindSpots.map((u) => u.subsystem);
    assert.deepEqual(untested, ['app/Rules']);
  });
});

test('a pure unit test does not cover the Laravel wiring', () => {
  withTmp((root) => {
    laravelApp(root, "<?php\nit('adds', fn () => expect(1 + 1)->toBe(2));\n");
    const untested = analyzeLegacyRepository(root).untestedBlindSpots.map((u) => u.subsystem).sort();
    assert.deepEqual(untested, ['app/Providers', 'app/Rules', 'bootstrap', 'config']);
  });
});

test('untouched installer templates are not a baseline', () => {
  withTmp((root) => {
    write(root, 'src/core/engine.js');
    installBlueprintWorkspace({ targetDir: root, projectName: 'Demo $& App', tools: ['claude'] });

    const report = analyzeLegacyRepository(root);
    assert.deepEqual(report.baseline.counts, { STK: 0, SYS: 0, ARC: 0, IFC: 0, ELM: 0, VCS: 0, VAL: 0 });
    assert.deepEqual(report.baseline.arcs, []);
    assert.deepEqual(report.baseline.unverified, []);
    assert.deepEqual(report.baseline.unvalidated, []);
    assert.equal(report.baseline.placeholders.length, 7);
    assert.ok(report.governanceGaps.some((g) => /holds no as-built baseline/.test(g)));

    const md = formatReverseGapMarkdown(report);
    assert.match(md, /7 untouched template file\(s\)/);
    assert.doesNotMatch(md, /Every requirement has a passed|Every stakeholder need has a passed|No requirement has a failed/);
  });
});

test('an edited template counts as a real artifact', () => {
  withTmp((root) => {
    write(root, 'src/core/engine.js');
    installBlueprintWorkspace({ targetDir: root, projectName: 'Demo', tools: ['claude'] });
    fs.appendFileSync(artifact(root, '03-requirements/SYS-001.md'), '\nReal content.\n');

    const { baseline } = analyzeLegacyRepository(root);
    assert.equal(baseline.counts.SYS, 1);
    assert.equal(baseline.counts.STK, 0);
    // The pending VCS-001 is still a template, so it is no evidence for the real requirement.
    assert.deepEqual(baseline.unverified, ['SYS-001']);
  });
});

test('templates stay untouched when init runs again under another project name', () => {
  withTmp((root) => {
    write(root, 'src/core/engine.js');
    installBlueprintWorkspace({ targetDir: root, projectName: 'Demo', tools: ['claude'], tailoring: 'entry' });
    const first = analyzeLegacyRepository(root).baseline;
    installBlueprintWorkspace({ targetDir: root, projectName: 'demo', tools: ['claude'], tailoring: 'standard' });
    const second = analyzeLegacyRepository(root).baseline;

    assert.equal(first.placeholders.length, 7);
    assert.deepEqual(second.placeholders, first.placeholders);
    assert.ok(Object.values(second.counts).every((count) => count === 0));
  });
});

test('templates checked out with CRLF line endings are still untouched', () => {
  withTmp((root) => {
    write(root, 'src/core/engine.js');
    installBlueprintWorkspace({ targetDir: root, projectName: 'Demo', tools: ['claude'] });
    const file = artifact(root, '02-needs/STK-001.md');
    fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replaceAll('\n', '\r\n'));
    assert.equal(analyzeLegacyRepository(root).baseline.counts.STK, 0);
  });
});

test('adopt --write replaces untouched architecture templates with as-built drafts', () => {
  for (const installFirst of [true, false]) {
    withTmp((root) => {
      write(root, 'src/core/engine.js');
      if (installFirst) installBlueprintWorkspace({ targetDir: root, projectName: 'Demo', tools: ['claude'] });
      adoptWrite(root);
      const pbs = fs.readFileSync(artifact(root, '04-architecture/pbs-architecture.md'), 'utf8');
      assert.match(pbs, /src\/core/);
      assert.doesNotMatch(pbs, /Core Domain Service/);
      assert.match(fs.readFileSync(artifact(root, '04-architecture/interfaces-n2.md'), 'utf8'), /As-Built N²/);
    });
  }
});

test('adopt --write still saves the report when config.json is malformed', () => {
  withTmp((root) => {
    write(root, 'src/core/engine.js');
    write(root, '.vblueprint/config.json', '{ not json');
    write(root, '.vblueprint/04-architecture/pbs-architecture.md', 'HAND-WRITTEN\n');
    assert.equal(adoptWrite(root), 0);
    assert.ok(fs.existsSync(artifact(root, '08-governance/reverse-gap-report.md')));
    assert.equal(fs.readFileSync(artifact(root, '04-architecture/pbs-architecture.md'), 'utf8'), 'HAND-WRITTEN\n');
  });
});

test('files tracked by git are scanned even when a .gitignore names them', () => {
  withTmp((root) => {
    write(root, '.gitignore', 'gen/\n');
    write(root, 'gen/forced.js');
    write(root, 'sub/.gitignore', '*\n');
    write(root, 'sub/deep/forcé.js');
    write(root, 'sub/untracked.js');
    execFileSync('git', ['init', '-q'], { cwd: root });
    execFileSync('git', ['add', '-f', 'gen/forced.js', 'sub/deep/forcé.js'], { cwd: root });
    assert.deepEqual(scannedFiles(root), ['gen/forced.js', 'sub/deep/forcé.js']);
  });
});
