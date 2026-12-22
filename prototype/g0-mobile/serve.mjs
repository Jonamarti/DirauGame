// Local, read-only benchmark server. No product files, uploads or deployment.
import { createServer } from 'node:http';
import { gzipSync } from 'node:zlib';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir, networkInterfaces } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { ASSETS } from './metrics.mjs';
const here = path.dirname(fileURLToPath(import.meta.url)), prototype = path.dirname(here), root = path.dirname(prototype);
const manifestPath = '/g0-mobile/manifest.json';
const sources = {
  '/g0-mobile/index.html': 'g0-mobile/index.html',
  '/g0-mobile/ui.mjs': 'g0-mobile/ui.mjs',
  '/g0-mobile/metrics.mjs': 'g0-mobile/metrics.mjs',
  '/g0-mobile/fixture.json': 'g1-contract-lab/example.json',
};
const mime = name => name.endsWith('.html') ? 'text/html' : name.endsWith('.json') ? 'application/json' : 'text/javascript';
export function pack(plain, provenance) {
  const files = new Map(), gzipBytes = {};
  for (const name of ASSETS.filter(p => p !== manifestPath)) {
    if (!plain.has(name)) throw Error('Missing asset ' + name);
    const body = gzipSync(plain.get(name)); files.set(name, body); gzipBytes[name] = body.length;
  }
  const manifest = { format: 1, ...provenance, encoding: 'gzip', gzipBytes };
  files.set(manifestPath, gzipSync(JSON.stringify(manifest)));
  return files;
}
export function assetResponse(files, method, url, acceptEncoding) {
  if (method !== 'GET' || !files.has(url)) return { code: 404, headers: { 'Cache-Control': 'no-store' }, body: Buffer.alloc(0) };
  // Require gzip; do not silently measure an uncompressed or cached profile.
  const gzip = String(acceptEncoding ?? '').split(',').some(v => /^\s*gzip\s*(?:;\s*q\s*=\s*(?:1(?:\.0+)?|0\.\d*[1-9]\d*))?\s*$/i.test(v));
  if (!gzip) return { code: 406, headers: { 'Cache-Control': 'no-store' }, body: Buffer.alloc(0) };
  const body = files.get(url);
  return { code: 200, headers: { 'Content-Type': mime(url) + '; charset=utf-8', 'Content-Encoding': 'gzip', 'Content-Length': body.length, 'Cache-Control': 'no-store', Vary: 'Accept-Encoding', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'none'" }, body };
}
export function serve(files) {
  return createServer((req, res) => {
    const response = assetResponse(files, req.method, req.url, req.headers['accept-encoding']);
    res.writeHead(response.code, response.headers); res.end(response.body);
  });
}
export function build() {
  const git = args => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
  const sha = git(['rev-parse', 'HEAD']);
  if (!/^[0-9a-f]{40}$/.test(sha) || git(['status','--porcelain','--untracked-files=no'])) throw Error('A clean tracked checkout is required');
  const required = ['g0-mobile/serve.mjs', ...Object.values(sources), 'g1-contract/tsconfig.json', 'g1-contract/contract.ts', 'g1-clock/clock.ts', 'g1-rng/rng.ts', 'g1-state/snapshot.ts', 'g0-headless/toolchain/package-lock.json'];
  git(['ls-files','--error-unmatch',...required.map(p => 'prototype/' + p)]);
  const require = createRequire(path.join(prototype, 'g0-headless/toolchain/package.json'));
  const lock = require('./package-lock.json'), typescript = require('typescript/package.json').version;
  if (process.versions.node !== lock.packages[''].engines.node || typescript !== lock.packages['node_modules/typescript'].version) throw Error('Install the pinned toolchain first');
  const out = mkdtempSync(path.join(tmpdir(), 'dirau-mobile-'));
  try {
    execFileSync(process.execPath, [require.resolve('typescript/bin/tsc'), '-p', path.join(prototype, 'g1-contract/tsconfig.json'), '--outDir', out], { stdio: 'inherit' });
    const plain = new Map();
    for (const name of ASSETS.filter(p => p !== manifestPath)) plain.set(name, readFileSync(sources[name] ? path.join(prototype, sources[name]) : path.join(out, name.slice(1))));
    if (git(['rev-parse','HEAD']) !== sha || git(['status','--porcelain','--untracked-files=no'])) throw Error('Checkout changed during build');
    return pack(plain, { sha, node: process.versions.node, typescript, fixture: 'lab-contract-001' });
  } finally { rmSync(out, { recursive: true, force: true }); }
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (args.length > 1 || (args.length && args[0] !== '--lan')) throw Error('Usage: node serve.mjs [--lan]');
  const lan = args[0] === '--lan', server = serve(build());
  server.listen(8080, lan ? '0.0.0.0' : '127.0.0.1', () => {
    const addresses = lan ? Object.values(networkInterfaces()).flat().filter(a => a.family === 'IPv4' && !a.internal).map(a => a.address) : ['127.0.0.1'];
    for (const ip of addresses) console.log('http://' + ip + ':8080/g0-mobile/index.html');
    if (lan) console.log('Only use on a trusted LAN; Ctrl+C to stop. No writes or uploads.');
  });
}
