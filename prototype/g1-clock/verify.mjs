// Compile and exercise the isolated oracle using the already locked G0 toolchain.
import { createRequire } from 'node:module';
import { copyFileSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const here = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(new URL('../g0-headless/toolchain/package.json', import.meta.url));
const tsc = require.resolve('typescript/bin/tsc');
const out = mkdtempSync(path.join(tmpdir(), 'dirau-clock-'));
function run(args) {
  const result = spawnSync(process.execPath, args, { stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`Command failed: ${args[0]} (${result.status ?? result.signal})`);
}
try {
  run([tsc, '--version']);
  run([tsc, '-p', path.join(here, 'tsconfig.json'), '--noEmit']);
  run([tsc, '-p', path.join(here, 'tsconfig.json'), '--outDir', out]);
  writeFileSync(path.join(out, 'package.json'), '{"type":"module"}\n');
  for (const name of ['check.mjs', 'calendar-cases.json']) copyFileSync(path.join(here, name), path.join(out, name));
  run(['--test', path.join(out, 'check.mjs')]);
} finally { rmSync(out, { recursive: true, force: true }); }
