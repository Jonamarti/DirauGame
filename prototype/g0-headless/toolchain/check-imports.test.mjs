import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { inspect } from './check-imports.mjs';

function fixture(kernel, scenario, options = {}, extra = {}) {
  const dir = mkdtempSync(path.join(tmpdir(), 'dirau-imports-'));
  try {
    for (const [name, body] of Object.entries({ 'kernel.ts': kernel, 'scenario.ts': scenario, ...extra })) writeFileSync(path.join(dir, name), body);
    const config = path.join(dir, 'tsconfig.json');
    writeFileSync(config, JSON.stringify({ compilerOptions: { module: 'ES2022', moduleResolution: 'bundler', target: 'ES2022', ...options }, include: ['kernel.ts', 'scenario.ts'] }));
    return inspect(config);
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
const kernel = 'export type T = number; export const x = 1;';
const clean = "import { x } from './kernel.js'; export const y = x; export type S = number;";
const has = (report, pattern) => assert.match(report.errors.join('\n'), pattern);

test('real fixture: exactly scenario -> kernel', () => {
  const report = inspect(fileURLToPath(new URL('../tsconfig.json', import.meta.url)));
  assert.deepEqual(report.errors, []);
  assert.deepEqual(report.edges.map(({ from, to }) => [from, to]), [['scenario.ts', 'kernel.ts']]);
});
test('ESM resolution and allowed reexport', () => {
  const report = fixture(kernel, "export { x } from './kernel.js';");
  assert.deepEqual(report.errors, []); assert.equal(report.edges[0].kind, 'export');
});
test('reverse type import through alias, even with no runtime edge', () => {
  const report = fixture("import type { S } from '@scenario'; export const x = 1;", clean, { paths: { '@scenario': ['./scenario.ts'] } });
  has(report, /forbidden kernel.ts -> scenario.ts/); has(report, /all-edge cycle/);
  assert.doesNotMatch(report.errors.join('\n'), /runtime cycle/);
});
test('type-query and reexport cycles', () => {
  has(fixture("export type T = import('./scenario.js').S; export const x = 1;", clean), /all-edge cycle/);
  has(fixture("export { y } from './scenario.js'; export const x = 1;", clean), /runtime cycle/);
});
test('dynamic imports: literal resolved and expression rejected', () => {
  assert.deepEqual(fixture(kernel, "export const f = () => import('./kernel.js');").errors, []);
  has(fixture(kernel, "export const f = (name: string) => import(name);"), /unverified dynamic/);
  has(fixture("export const f = () => import('./scenario.js');", 'export const y = 1;'), /forbidden/);
});
test('unresolved or outside fixture dependencies', () => {
  has(fixture("import './missing.js';", clean), /unresolved/);
  has(fixture("export { z } from './extra.js';", clean, {}, { 'extra.ts': 'export const z = 2;' }), /forbidden kernel.ts -> extra.ts/);
  has(fixture("import 'node:fs';", clean), /unresolved|forbidden/);
});
test('triple slash and CommonJS rejected', () => {
  has(fixture('/// <reference path="./scenario.ts" />\n' + kernel, clean), /triple-slash/);
  has(fixture("const x = require('./scenario.js');", clean), /CommonJS/);
});
test('self cycle rejected', () => {
  has(fixture("export { x } from './kernel.js';", clean), /runtime cycle/);
});
test('inline type-only specifiers and mixed runtime imports', () => {
  const types = fixture("import { type S } from './scenario.js'; export const x = 1;", clean);
  has(types, /all-edge cycle/); assert.doesNotMatch(types.errors.join('\n'), /runtime cycle/);
  const mixed = fixture("import { type S, y } from './scenario.js'; export const x = y;", clean);
  has(mixed, /runtime cycle/);
  const reexport = fixture("export { type S } from './scenario.js'; export const x = 1;", clean);
  assert.doesNotMatch(reexport.errors.join('\n'), /runtime cycle/);
});
