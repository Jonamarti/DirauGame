import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runLab } from '../g1-lab/lab.js';
import { capture, exportDiagnostic, verifyExport, compareFixtures } from './trace.js';
const text = readFileSync(new URL('../g1-lab/example.json', import.meta.url), 'utf8');
const edit = fn => { const f = JSON.parse(text); fn(f); return JSON.stringify(f); };
const onlyEnd = f => { f.assertions = [{ id: 'end', tick: f.ticks, query: { kind: 'score' }, expected: 12 }]; };

test('trace reconciles each publication and agrees with real runner', () => {
  const d = capture(text); assert.equal(d.status, 'captured');
  assert.deepEqual(d.result, runLab(text));
  assert.deepEqual(d.frames.map(f => [f.tick, f.before, f.after, f.delta]), [[0,0,0,0],[1,0,5,5],[2,5,5,0],[3,5,12,7]]);
  for (const f of d.frames) assert.equal(f.before + f.contributions.reduce((n, c) => n + c.delta, 0), f.after);
  assert.deepEqual(d.frames[1].contributions, [{ cause: 'one', acceptedIndex: 1, delta: 5 }]);
  assert.deepEqual(d.frames[1].commands, [{ id: 'one', sequence: 0, units: 2, status: 'accepted' }, { id: 'bad', sequence: 1, units: 0, status: 'rejected' }]);
  assert.deepEqual(d.frames[2].contributions, []);
  assert.equal(d.frames[2].rng, d.frames[1].rng);
  assert.equal(d.frames[2].acceptedCount, 1);
});
test('export embeds replay inputs and re-verifies byte-identically', () => {
  const first = exportDiagnostic(text), report = JSON.parse(first);
  assert.equal(report.fixture.seed, 42); assert.equal(report.fixture.rules, 'g0-fixture-v1');
  assert.deepEqual(report.fixture.actions, JSON.parse(text).actions);
  assert.deepEqual(report.fixture.assertions, JSON.parse(text).assertions);
  assert.equal(exportDiagnostic(JSON.stringify(report.fixture)), first);
  assert.equal(verifyExport(first), true);
});
test('object key order is irrelevant to export and verification', () => {
  function reorder(x) {
    if (Array.isArray(x)) return x.map(reorder);
    if (x && typeof x === 'object') return Object.fromEntries(Object.entries(x).reverse().map(([k,v]) => [k,reorder(v)]));
    return x;
  }
  const reversed = JSON.stringify(reorder(JSON.parse(text)));
  assert.equal(exportDiagnostic(reversed), exportDiagnostic(text));
  assert.equal(verifyExport(JSON.stringify(reorder(JSON.parse(exportDiagnostic(text))))), true);
  assert.equal(compareFixtures(text, reversed).status, 'same_trace');
});
test('corrupt export is not trusted', () => {
  for (const change of [r => r.frames[1].after++, r => r.frames[1].contributions[0].cause = 'other', r => r.fixture.seed = 43, r => r.format = 2, r => r.frames.reverse(), r => delete r.result]) {
    const r = JSON.parse(exportDiagnostic(text)); change(r); assert.equal(verifyExport(JSON.stringify(r)), false);
  }
  assert.equal(verifyExport('{'), false); assert.equal(verifyExport(' '.repeat(2_000_001)), false);
});
test('compensated changes end at same score but diverge at first tick', () => {
  const left = edit(onlyEnd), right = edit(f => { onlyEnd(f); f.actions[0].units++; f.actions[2].units--; });
  assert.equal(capture(left).result.status, 'passed'); assert.equal(capture(right).result.status, 'passed');
  assert.equal(capture(left).frames.at(-1).after, capture(right).frames.at(-1).after);
  const diff = compareFixtures(left, right);
  assert.equal(diff.status, 'divergent'); assert.equal(diff.tick, 1); assert.equal(diff.field, 'commands');
  assert.equal(diff.left[0].units, 2); assert.equal(diff.right[0].units, 3);
});
test('causal identity differs even with every score and RNG value unchanged', () => {
  const left = edit(onlyEnd), right = edit(f => { onlyEnd(f); f.actions[0].id = 'other'; });
  const a = capture(left), b = capture(right);
  assert.deepEqual(a.frames.map(f => [f.after,f.rng]), b.frames.map(f => [f.after,f.rng]));
  const diff = compareFixtures(left, right);
  assert.equal(diff.tick, 1); assert.equal(diff.field, 'commands');
  assert.equal(diff.left[0].id, 'one'); assert.equal(diff.right[0].id, 'other');
});
test('missing or additional rejected command is a divergence without score change', () => {
  const left = edit(onlyEnd), right = edit(f => { onlyEnd(f); f.actions.splice(1,1); });
  const diff = compareFixtures(left,right); assert.equal(diff.tick,1); assert.equal(diff.field,'commands');
  assert.equal(diff.left.length,2); assert.equal(diff.right.length,1);
});
test('same tick command order is significant even if total agrees', () => {
  const left = edit(f => { onlyEnd(f); f.actions[2].tick = 1; f.actions[2].sequence = 2; });
  const right = JSON.stringify((() => { const f = JSON.parse(left); [f.actions[0],f.actions[2]] = [f.actions[2],f.actions[0]]; f.actions.forEach((a,i) => a.sequence=i); return f; })());
  assert.equal(capture(left).result.status,'passed'); assert.equal(capture(right).result.status,'passed');
  assert.equal(compareFixtures(left,right).field,'commands'); assert.equal(compareFixtures(left,right).tick,1);
});
test('different seed is visible at initial publication', () => {
  const right = edit(f => { f.seed = 43; f.assertions = [{id:'initial',tick:0,query:{kind:'score'},expected:0}]; });
  const diff = compareFixtures(text,right); assert.equal(diff.status,'divergent'); assert.equal(diff.tick,0); assert.equal(diff.field,'rng');
});
test('a red assertion keeps only observed prefix and does not fabricate later divergence', () => {
  const red = edit(f => { f.assertions[1].expected = 6; });
  const d = capture(red); assert.equal(d.result.status,'assertion_failed'); assert.equal(d.frames.length,2);
  assert.equal(verifyExport(exportDiagnostic(red)),true);
  assert.deepEqual(compareFixtures(text,red),{status:'incomplete',lastCommonTick:1,outcomes:{left:'passed',right:'assertion_failed'}});
});
test('unexercised event remains incomplete even at identical terminal tick', () => {
  const red = edit(f => { f.assertions[6].query.cause = 'missing'; });
  const d = capture(red); assert.equal(d.result.status,'not_exercised'); assert.equal(d.frames.length,4);
  assert.equal(compareFixtures(text,red).status,'incomplete');
});
test('invalid or incompatible fixture is not comparable and has no invented frames', () => {
  for (const bad of ['{', edit(f => { f.rules='future'; })]) {
    assert.equal(capture(bad).status,'unavailable'); assert.equal('frames' in capture(bad),false);
    assert.equal(compareFixtures(text,bad).status,'unavailable'); assert.equal(verifyExport(exportDiagnostic(bad)),false);
  }
});
test('different completed duration is not an invented state divergence', () => {
  const longer = edit(f => { f.ticks=4; });
  assert.deepEqual(compareFixtures(text,longer),{status:'different_duration',firstUnsharedTick:4,outcomes:{left:'passed',right:'passed'}});
});
test('zero-tick fixture contains one initial publication only', () => {
  const zero = edit(f => { f.ticks=0; f.actions=[]; f.assertions=f.assertions.slice(0,1); });
  const d = capture(zero); assert.equal(d.frames.length,1); assert.equal(d.frames[0].after,0); assert.equal(d.frames[0].rng,42);
  assert.equal(compareFixtures(zero,zero).ticksCompared,1);
});
test('CLI reports successful export, verification, divergent comparison and usage errors', () => {
  const dir = mkdtempSync(join(tmpdir(), 'dirau-trace-'));
  const cli = fileURLToPath(new URL('./cli.mjs', import.meta.url));
  const run = (...args) => { const p = spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8' }); return { code: p.status, body: JSON.parse(p.stdout) }; };
  try {
    const left = join(dir,'left.json'), right = join(dir,'right.json'), report = join(dir,'report.json');
    writeFileSync(left,text); writeFileSync(right,edit(f => { onlyEnd(f); f.actions[0].units++; f.actions[2].units--; }));
    const exported = run('export',left); assert.equal(exported.code,0); assert.deepEqual(exported.body,capture(text));
    writeFileSync(report,JSON.stringify(exported.body)); assert.deepEqual(run('verify',report),{code:0,body:{verified:true}});
    assert.equal(run('compare',left,left).code,0);
    const diff = run('compare',left,right); assert.equal(diff.code,1); assert.equal(diff.body.tick,1);
    assert.equal(run('unknown').code,1);
  } finally { rmSync(dir,{recursive:true,force:true}); }
});
