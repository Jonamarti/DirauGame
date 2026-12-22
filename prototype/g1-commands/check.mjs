import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { dispatch, dispatchBatch, initialSnapshot } from './commands.js';
const cmd = (id = 'a', sequence = 1, delta = 5, expectedScore = 50) => ({ id, actor: 'government-a', tick: 7, sequence, payload: { delta, expectedScore } });
const hash = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
function rejected(state, command, reason) {
  const before = hash(state), out = dispatch(state, command);
  assert.deepEqual(out, { kind: 'rejected', state, reason });
  assert.equal(out.state, state);
  assert.equal(hash(out.state), before);
}

test('accepted command creates exactly one causal event and consumes one counter', () => {
  const initial = initialSnapshot(), out = dispatch(initial, cmd());
  assert.equal(out.kind, 'accepted');
  assert.deepEqual(out.event, { cause: 'a', tick: 7, sequence: 1, phase: 'commands', entityId: 'state-a', before: 50, after: 55 });
  assert.equal(out.state.rngCounter, 1);
  assert.deepEqual(out.state.events, [out.event]);
  assert.equal(initial.score, 50); assert.equal(initial.rngCounter, 0);
});
test('unauthorized actor leaves hash and counter intact', () => {
  rejected(initialSnapshot(), { ...cmd(), actor: 'government-b' }, 'unauthorized');
});
test('invalid envelopes and payloads leave hash and counter intact', () => {
  const state = initialSnapshot();
  for (const bad of [null, [], {}, { ...cmd(), id: '' }, { ...cmd(), id: 'a\n' }, { ...cmd(), extra: true }, { ...cmd(), sequence: -1 }, { ...cmd(), sequence: 0.1 }, { ...cmd(), tick: Infinity }, { ...cmd(), payload: null }, cmd('a', 1, 0), cmd('a', 1, 11), cmd('a', 1, NaN), cmd('a', 1, 0.5), cmd('a', 1, 5, 101)]) rejected(state, bad, 'invalid');
});
test('wrong tick and unmet precondition are distinct failures', () => {
  rejected(initialSnapshot(), { ...cmd(), tick: 8 }, 'wrong-tick');
  rejected(initialSnapshot(), cmd('a', 1, 5, 51), 'precondition');
});
test('exact duplicate returns same state even after precondition changed', () => {
  const first = dispatch(initialSnapshot(), cmd()).state;
  const repeated = { payload: { expectedScore: 50, delta: 5 }, sequence: 1, tick: 7, actor: 'government-a', id: 'a' };
  const duplicate = dispatch(first, repeated);
  assert.deepEqual(duplicate, { kind: 'duplicate', state: first });
  assert.equal(duplicate.state, first); assert.equal(first.events.length, 1); assert.equal(first.rngCounter, 1);
});
test('same ID with different payload, actor or sequence is conflict', () => {
  const first = dispatch(initialSnapshot(), cmd()).state;
  for (const different of [cmd('a', 1, 4), cmd('a', 2, 5), { ...cmd(), actor: 'government-b' }]) rejected(first, different, 'conflict');
});
test('rejected ID does not become an accepted receipt', () => {
  const state = initialSnapshot();
  rejected(state, cmd('a', 1, 5, 51), 'precondition');
  assert.equal(dispatch(state, cmd()).kind, 'accepted');
});
test('single dispatch rejects non-increasing accepted sequence', () => {
  const state = dispatch(initialSnapshot(), cmd('a', 2)).state;
  rejected(state, cmd('b', 1, 5, 55), 'out-of-order');
  rejected(state, cmd('b', 2, 5, 55), 'out-of-order');
});
test('inclusive score bounds, overflow and counter guard', () => {
  let state = initialSnapshot();
  for (let i = 0; i < 5; i++) state = dispatch(state, cmd('up-' + i, i, 10, 50 + 10 * i)).state;
  assert.equal(state.score, 100); rejected(state, cmd('overflow', 5, 1, 100), 'limit');
  for (let i = 0; i < 10; i++) state = dispatch(state, cmd('down-' + i, i + 5, -10, 100 - 10 * i)).state;
  assert.equal(state.score, 0); rejected(state, cmd('underflow', 15, -1, 0), 'limit');
  rejected({ ...initialSnapshot(), rngCounter: Number.MAX_SAFE_INTEGER }, cmd(), 'limit');
});
test('batch sorts by sequence and is independent of arrival order', () => {
  const initial = initialSnapshot(), a = cmd(), b = cmd('b', 2, -3, 55);
  const result = dispatchBatch(initial, [b, a]);
  assert.equal(result.kind, 'completed'); assert.equal(result.state.score, 52);
  assert.deepEqual(result.state.events.map(e => e.cause), ['a', 'b']);
  assert.equal(hash(result), hash(dispatchBatch(initial, [a, b])));
  assert.deepEqual(result.state, dispatch(dispatch(initial, a).state, b).state);
});
test('ambiguous sequence and malformed or wrong-tick batch reject before mutation', () => {
  const state = initialSnapshot();
  for (const inputs of [[cmd(), cmd('b', 1)], [cmd(), {}], [cmd(), { ...cmd('b', 2), tick: 8 }]]) {
    const out = dispatchBatch(state, inputs); assert.equal(out.kind, 'invalid-batch'); assert.equal(out.state, state);
  }
});
test('batch exact duplicate and unauthorized command cannot add events', () => {
  const state = initialSnapshot(), out = dispatchBatch(state, [cmd('b', 2, 2, 55), cmd(), cmd(), { ...cmd('no', 3, 5, 57), actor: 'government-b' }]);
  assert.equal(out.kind, 'completed');
  assert.deepEqual(out.outcomes.map(o => o.kind), ['accepted', 'duplicate', 'accepted', 'rejected']);
  assert.equal(out.state.rngCounter, 2); assert.equal(out.state.events.length, 2);
});
test('empty batch has no effect; accepted snapshots do not retain mutable payload', () => {
  const state = initialSnapshot(); assert.equal(dispatchBatch(state, []).state, state);
  const input = cmd(), out = dispatch(state, input);
  input.payload.delta = 9;
  assert.equal(out.state.applied[0].payload.delta, 5);
  for (const value of [out.state, out.state.applied, out.state.applied[0], out.state.applied[0].payload, out.state.events, out.event]) assert.ok(Object.isFrozen(value));
});
