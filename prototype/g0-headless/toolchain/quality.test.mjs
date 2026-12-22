import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

test('isolated defects fail the intended candidate checks', t => {
  const base = mkdtempSync(join(tmpdir(), 'dirau-quality-'));
  t.after(() => rmSync(base, { recursive: true, force: true }));
  cpSync(new URL('../../', import.meta.url), base, {
    recursive: true, filter: path => !path.endsWith('node_modules'),
  });
  const cwd = join(base, 'g0-headless/toolchain');
  symlinkSync(new URL('./node_modules', import.meta.url), join(cwd, 'node_modules'), 'junction');
  const kernel = join(base, 'g0-headless/kernel.ts');
  const original = readFileSync(kernel, 'utf8');
  function rejects(script, defect, expected) {
    writeFileSync(kernel, original + defect + '\n');
    const result = spawnSync('npm', ['run', script], { cwd, encoding: 'utf8' });
    assert.ok(result.status > 0, result.error?.message);
    assert.match(result.stdout + result.stderr, expected);
  }
  rejects('lint', 'Math.random();', /kernel\.ts:\d+: Non-deterministic Math.random/);
  rejects('format:check', '// trailing ', /kernel\.ts:\d+: Expected LF/);
  rejects('typecheck:candidate', 'const bad: string = 1;', /kernel\.ts.*TS2322/);
  rejects('typecheck:candidate', 'document.title;', /kernel\.ts.*TS2584/);
});
