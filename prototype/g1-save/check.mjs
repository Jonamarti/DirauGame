import test from 'node:test';
import assert from 'node:assert/strict';
import { newState, apply } from '../g0-headless/kernel.js';
import { decodeSave, encodeSave, resume, replace } from './save.js';
const seed = 42;
const commands = [{ id: 'one', units: 2 }, { id: 'two', units: 4 }, { id: 'three', units: 6 }, { id: 'four', units: 1 }];
function fixture(n = 2) {
  let state = newState(seed);
  for (const c of commands.slice(0, n)) state = apply(state, c).state;
  return { version: 1, rules: 'g0-fixture-v1', seed, state, pending: commands.slice(n).map((c, i) => ({ ...c, sequence: n + i + 1 })) };
}
function json(n = 2) { return JSON.stringify(fixture(n)); }
function edited(edit, n = 2) { const data = JSON.parse(json(n)); edit(data); return JSON.stringify(data); }
function reject(edit, pattern) { assert.throws(() => decodeSave(edited(edit)), pattern); }
// Atomic in-memory storage double, deliberately NOT IndexedDB.
function slot(text = json(), revision = 0) {
  let entry = Object.freeze({ revision, text }), fault = false, calls = 0;
  return {
    read: () => entry,
    calls: () => calls,
    failNext: () => { fault = true; },
    compareAndSwap(expected, candidate) {
      calls++;
      if (entry.revision !== expected) return false;
      if (fault) { fault = false; throw new Error('simulated quota failure'); }
      entry = Object.freeze({ revision: expected + 1, text: candidate });
      return true;
    },
  };
}

test('canonical round trip includes RNG, accepted receipts and ordered pending commands', () => {
  const save = decodeSave(json());
  assert.deepEqual(save, fixture());
  const encoded = encodeSave(save);
  assert.equal(encodeSave(decodeSave(encoded)), encoded);
  assert.deepEqual(decodeSave(encoded), save);
  const reordered = JSON.stringify(Object.fromEntries(Object.entries(fixture()).reverse()));
  assert.equal(encodeSave(decodeSave(reordered)), encoded);
});
test('continuous run equals save/reload/resume at every cut', () => {
  let state = newState(seed);
  const events = [];
  for (const c of commands) { const out = apply(state, c); state = out.state; events.push(out.event); }
  for (let n = 0; n <= commands.length; n++) {
    const original = decodeSave(json(n));
    const loaded = decodeSave(encodeSave(original));
    const result = resume(loaded);
    assert.deepEqual(result.save.state, state);
    assert.deepEqual(result.events, events.slice(n));
    assert.deepEqual(result.save.pending, []);
    assert.equal(encodeSave(result.save), encodeSave(decodeSave(json(4))));
    assert.deepEqual(original, fixture(n));
  }
});
test('processed command stays idempotent after reload', () => {
  const { state } = decodeSave(encodeSave(decodeSave(json())));
  const duplicate = apply(state, commands[0]);
  assert.equal(duplicate.kind, 'duplicate'); assert.equal(duplicate.state, state);
  assert.equal(apply(state, { id: 'one', units: 9 }).kind, 'rejected');
});
test('snapshots and queue entries are immutable', () => {
  const saved = decodeSave(json());
  function frozen(x) { if (x && typeof x === 'object') { assert.ok(Object.isFrozen(x)); Object.values(x).forEach(frozen); } }
  frozen(saved); frozen(resume(saved));
  assert.throws(() => { saved.pending[0].units = 10; }, TypeError);
});
test('truncated, malformed, oversized and unexpected text rejected', () => {
  for (const text of ['{', 'null', '[]', '{}', 0, ' '.repeat(65537)]) assert.throws(() => decodeSave(text));
  reject(d => { d.extra = 1; }, /envelope/);
  reject(d => { delete d.state; }, /envelope/);
});
test('unknown schema or rule versions rejected explicitly', () => {
  reject(d => { d.version = 2; }, /unsupported version/);
  reject(d => { d.rules = 'future'; }, /unsupported version/);
});
test('RNG, score, tick and seed must match independent replay', () => {
  reject(d => { d.state.rng ^= 1; d.state.rng >>>= 0; }, /does not match replay/);
  reject(d => { d.state.score++; }, /does not match replay/);
  reject(d => { d.state.tick++; }, /does not match replay/);
  reject(d => { d.seed = 43; }, /does not match replay/);
  reject(d => { d.state.applied.pop(); }, /does not match replay/);
});
test('invalid receipts and numeric ranges rejected', () => {
  for (const seed of [-1, 2 ** 32, '42', 0.1]) reject(d => { d.seed = seed; }, /seed/);
  reject(d => { d.state.tick = -1; }, /state counters/);
  reject(d => { d.state.applied[0].id = 'one\n'; }, /receipt/);
  reject(d => { d.state.applied[0].units = 0; }, /receipt/);
  reject(d => { d.state.applied[1].id = 'one'; }, /duplicate receipt/);
});
test('pending queue cannot be inverted, duplicated or overlap accepted IDs', () => {
  reject(d => { d.pending.reverse(); }, /unordered/);
  reject(d => { d.pending[1].sequence = d.pending[0].sequence; }, /unordered/);
  reject(d => { d.pending[0].id = 'one'; }, /duplicate/);
  reject(d => { d.pending[1].id = d.pending[0].id; }, /duplicate/);
  reject(d => { d.pending[0].units = 11; }, /pending/);
  reject(d => { d.pending[1].sequence++; }, /unordered/);
});
test('command count cap accepts boundary and rejects overflow', () => {
  const data = fixture(0);
  data.pending = Array.from({ length: 256 }, (_, i) => ({ id: 'c-' + i, units: 1, sequence: i + 1 }));
  const valid = decodeSave(JSON.stringify(data));
  assert.equal(resume(valid).save.state.tick, 256);
  data.pending.push({ id: 'extra', units: 1, sequence: 257 });
  assert.throws(() => decodeSave(JSON.stringify(data)), /command count/);
});
test('invalid import never invokes storage and previous save remains readable', () => {
  const store = slot(), before = store.read();
  for (const text of ['{', edited(d => { d.pending.reverse(); }), edited(d => { d.version = 2; })]) {
    assert.equal(replace(store, 0, text), 'invalid-save');
    assert.equal(store.read(), before); assert.equal(store.calls(), 0);
  }
  assert.deepEqual(decodeSave(store.read().text), fixture());
});
test('failed write preserves previous revision and successful retry replaces atomically', () => {
  const store = slot(), before = store.read(); store.failNext();
  assert.equal(replace(store, 0, json(3)), 'write-failed');
  assert.equal(store.read(), before);
  assert.equal(replace(store, 0, json(3)), 'committed');
  assert.equal(store.read().revision, 1);
  assert.deepEqual(decodeSave(store.read().text), fixture(3));
});
test('late write cannot overwrite a newer successful revision', () => {
  const store = slot(), oldRevision = store.read().revision;
  const delayed = encodeSave(decodeSave(json(1)));
  assert.equal(replace(store, oldRevision, json(4)), 'committed');
  const winner = store.read();
  assert.equal(replace(store, oldRevision, delayed), 'stale');
  assert.equal(store.read(), winner);
  assert.deepEqual(decodeSave(winner.text), fixture(4));
});
test('invalid revisions are rejected before invoking storage', () => {
  const store = slot(), before = store.read();
  for (const revision of [-1, 0.5, '0', NaN, Number.MAX_SAFE_INTEGER]) assert.equal(replace(store, revision, json()), 'invalid-revision');
  assert.equal(store.calls(), 0); assert.equal(store.read(), before);
});
