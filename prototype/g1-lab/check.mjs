import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { newState, apply } from '../g0-headless/kernel.js';
import { runLab } from './lab.js';
const file = fileURLToPath(new URL('./example.json', import.meta.url));
const text = readFileSync(file, 'utf8');
const fixture = () => JSON.parse(text);
const edit = fn => { const f = fixture(); fn(f); return runLab(JSON.stringify(f)); };
function invalid(fn, path) { assert.deepEqual(edit(fn), { status: 'invalid_fixture', path }); }

test('passing fixture matches direct kernel state and causal events', () => {
  const out = runLab(text); assert.equal(out.status, 'passed'); assert.equal(out.checked, 7); assert.equal(out.ticks, 3);
  let state = newState(42); const events = [];
  for (const a of fixture().actions) { const result = apply(state, a); state = result.state; if (result.kind === 'accepted') events.push(result.event); }
  assert.deepEqual(out.state, state); assert.deepEqual(out.events, events);
});
test('same input produces byte-identical result independently of other runs', () => {
  const first = JSON.stringify(runLab(text));
  edit(f => { f.seed = 1; });
  assert.equal(JSON.stringify(runLab(text)), first);
});
test('syntax, type and text-size errors are fixture errors', () => {
  for (const x of ['{', null, ' '.repeat(65537)]) assert.equal(runLab(x).status, 'invalid_fixture');
  assert.deepEqual(runLab('[]'), { status: 'invalid_fixture', path: 'fixture' });
});
test('format version differs from unsupported rules', () => {
  invalid(f => { f.version = 2; }, 'version');
  const result = edit(f => { f.rules = 'future'; });
  assert.deepEqual(result, { status: 'unsupported_rules', id: 'lab-toy-001', version: 1, rules: 'future', seed: 42, available: 'g0-fixture-v1' });
});
test('metadata and missing or surplus fields fail closed', () => {
  invalid(f => { f.id = ''; }, 'id'); invalid(f => { f.seed = 2 ** 32; }, 'seed'); invalid(f => { f.ticks = 521; }, 'ticks');
  invalid(f => { f.initial = 'custom'; }, 'initial'); invalid(f => { delete f.seed; }, 'fixture'); invalid(f => { f.extra = true; }, 'fixture');
});
test('assertions mandatory and IDs unique', () => {
  invalid(f => { f.assertions = []; }, 'assertions');
  invalid(f => { f.assertions[1].id = f.assertions[0].id; }, 'assertions[1].id duplicate');
  invalid(f => { f.actions[1].id = f.actions[0].id; }, 'actions[1].id duplicate');
});
test('invalid schedule rejected before executing any assertion', () => {
  invalid(f => { f.actions.reverse(); }, 'actions[1].order');
  invalid(f => { f.actions[1].sequence = 0; }, 'actions[1].order');
  invalid(f => { f.actions[0].tick = 0; }, 'actions[0].tick');
  invalid(f => { f.actions[2].tick = 4; }, 'actions[2].tick');
  invalid(f => { f.actions[0].units = 0.1; }, 'actions[0].units');
});
test('assertion query, expected type and tick validated before simulation', () => {
  invalid(f => { f.assertions[6].tick = 4; }, 'assertions[6].tick');
  invalid(f => { f.assertions[0].query.kind = 'typo'; }, 'assertions[0].query.kind');
  invalid(f => { f.assertions[0].expected = '0'; }, 'assertions[0].expected');
  invalid(f => { f.assertions[2].expected = 0; }, 'assertions[2].expected');
});
test('domain rejection is an observable result, not a malformed fixture', () => {
  const out = runLab(text); assert.equal(out.status, 'passed'); assert.equal(out.events.length, 2);
  const bad = edit(f => { f.assertions[2].expected = 'accepted'; });
  assert.equal(bad.status, 'assertion_failed'); assert.equal(bad.observed, 'rejected'); assert.equal(bad.assertionId, 'rejected');
});
test('first divergence is by tick, then declared assertion order', () => {
  const out = edit(f => { f.assertions[1].expected = 6; f.assertions[2].expected = 'accepted'; f.assertions[4].expected = 13; f.assertions = [f.assertions[4], ...f.assertions.slice(0, 4), ...f.assertions.slice(5)]; });
  assert.deepEqual(out, { status: 'assertion_failed', id: 'lab-toy-001', version: 1, rules: 'g0-fixture-v1', seed: 42, tick: 1, assertionId: 'score-one', query: { kind: 'score' }, expected: 6, checked: 1, observed: 5 });
});
test('unobserved event is not treated as zero or passed', () => {
  const out = edit(f => { f.assertions[2].query = { kind: 'event-delta', cause: 'bad' }; f.assertions[2].expected = 0; });
  assert.equal(out.status, 'not_exercised'); assert.equal(out.tick, 1); assert.equal(out.assertionId, 'rejected'); assert.equal(out.checked, 2);
});
test('zero and max schedule ticks do not require actions', () => {
  for (const ticks of [0, 520]) {
    const out = edit(f => { f.ticks = ticks; f.actions = []; f.assertions = [{ id: 'empty', tick: ticks, query: { kind: 'rng-word' }, expected: 42 }]; });
    assert.equal(out.status, 'passed'); assert.equal(out.checked, 1); assert.deepEqual(out.state, newState(42));
  }
});
test('CLI returns JSON and fails on red or unreadable fixture', () => {
  const cli = fileURLToPath(new URL('./run-fixture.mjs', import.meta.url));
  const run = name => spawnSync(process.execPath, [cli, name], { encoding: 'utf8' });
  const green = run(file); assert.equal(green.status, 0); assert.deepEqual(JSON.parse(green.stdout), runLab(text));
  const dir = mkdtempSync(join(tmpdir(), 'dirau-lab-'));
  try {
    const f = fixture(); f.assertions[0].expected = 1; const bad = join(dir, 'red.json'); writeFileSync(bad, JSON.stringify(f));
    const red = run(bad); assert.equal(red.status, 1); assert.equal(JSON.parse(red.stdout).status, 'assertion_failed');
    const missing = run(join(dir, 'missing.json')); assert.equal(missing.status, 1); assert.equal(JSON.parse(missing.stdout).status, 'invalid_fixture');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
