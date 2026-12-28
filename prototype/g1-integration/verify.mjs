// Consolidated regression of the isolated G0/G1 fixtures; no browser or CI.
import { createRequire } from 'node:module';
import { copyFileSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.dirname(here);
const toolchain = path.join(root, 'g0-headless/toolchain');
const require = createRequire(path.join(toolchain, 'package.json'));
const locked = require('./package-lock.json');
const wantedNode = locked.packages[''].engines.node;
const wantedTS = locked.packages['node_modules/typescript'].version;
const actualTS = require('typescript/package.json').version;
const allowUnpinned = process.argv[2] === '--allow-unpinned' && process.argv.length === 3;
if (process.argv.length !== 2 && !allowUnpinned) throw new Error('Usage: node verify.mjs [--allow-unpinned]');
const pinned = process.versions.node === wantedNode && actualTS === wantedTS;
console.log(JSON.stringify({ node: process.versions.node, typescript: actualTS, wantedNode, wantedTS, pinned }));
if (!pinned && !allowUnpinned) throw new Error('Toolchain mismatch; install locked versions or explicitly allow a non-gating local check');
const tsc = require.resolve('typescript/bin/tsc');
function run(args) {
  const r = spawnSync(process.execPath, args, { stdio: 'inherit' });
  if (r.error) throw r.error;
  if (r.status !== 0) throw new Error('Failed: ' + args.join(' ') + ' (' + (r.status ?? r.signal) + ')');
}
const out = mkdtempSync(path.join(tmpdir(), 'dirau-g1-regression-'));
try {
  for (const dir of ['g0-headless','g1-clock','g1-state','g1-commands','g1-rng','g1-save','g1-lab','g1-inspector','g1-trace','g1-contract','g1-contract-lab','g1-storage','g1-integration']) {
    run([tsc, '-p', path.join(root, dir, 'tsconfig.json'), '--noEmit']);
  }
  run([path.join(toolchain, 'check-imports.mjs')]);
  run([tsc, '-p', path.join(here, 'tsconfig.json'), '--outDir', out]);
  // Browser I/O compiles separately; the headless profile remains DOM-free.
  run([tsc, '-p', path.join(root, 'g1-storage', 'tsconfig.json'), '--outDir', out]);
  const assets = {
    'g1-clock': ['check.mjs','calendar-cases.json'],
    'g1-state': ['check.mjs','fixture.json'],
    'g1-commands': ['check.mjs'],
    'g1-rng': ['check.mjs'],
    'g1-save': ['check.mjs'],
    'g1-lab': ['check.mjs','example.json','run-fixture.mjs'],
    'g1-inspector': ['check.mjs'],
    'g1-trace': ['check.mjs','cli.mjs'],
    'g1-contract': ['check.mjs'],
    'g1-contract-lab': ['playback.mjs','check.mjs','cli.mjs','example.json'],
    'g1-storage': ['check.mjs'],
    'g1-integration': ['check.mjs'],
  };
  // The combined compiler does not emit a directory for JS-only suites.
  const { mkdirSync } = await import('node:fs');
  for (const [dir, names] of Object.entries(assets)) {
    mkdirSync(path.join(out,dir),{recursive:true});
    for (const name of names) copyFileSync(path.join(root,dir,name),path.join(out,dir,name));
  }
  writeFileSync(path.join(out,'package.json'),'{"type":"module"}\n');
  run(['--test','--test-reporter=tap',path.join(toolchain,'check-imports.test.mjs'),...Object.keys(assets).map(dir=>path.join(out,dir,'check.mjs'))]);
} finally { rmSync(out,{recursive:true,force:true}); }
