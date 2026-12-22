import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createLabSession, runLab } from '../g1-lab/lab.js';
const text = readFileSync(new URL('../g1-lab/example.json', import.meta.url), 'utf8');
const edit = change => { const data = JSON.parse(text); change(data); return JSON.stringify(data); };
function finish(session) { let frame = session.snapshot(); while (!frame.result) frame = session.step(); return frame; }
test('session starts at tick zero and advances exactly one publication at a time', () => {
  const session = createLabSession(text), zero = session.snapshot();
  assert.equal(zero.scheduleTick, 0); assert.equal(zero.state.score, 0); assert.equal(zero.receipts.length, 0); assert.equal(zero.checked, 1);
  const first = session.step(); assert.equal(first.scheduleTick, 1); assert.equal(first.state.score, 5); assert.equal(first.checked, 3);
  assert.deepEqual(first.receipts.map(c => [c.id, c.status]), [['one', 'accepted'], ['bad', 'rejected']]);
  const second = session.step(); assert.equal(second.scheduleTick, 2); assert.equal(second.state, first.state); assert.equal(second.checked, 4);
  assert.equal(second.receipts.length, 2); assert.equal(zero.receipts.length, 0);
  const third = session.step(); assert.equal(third.scheduleTick, 3); assert.equal(third.state.score, 12); assert.equal(third.result.status, 'passed'); assert.equal(third.checked, 7);
});
test('headless result and manually stepped result are identical', () => {
  const session = createLabSession(text), terminal = finish(session);
  assert.deepEqual(terminal.result, runLab(text)); assert.equal(JSON.stringify(terminal.result), JSON.stringify(runLab(text)));
  assert.equal(session.step(), terminal); assert.equal(session.snapshot(), terminal);
});
test('reset restores initial snapshot, including RNG and receipts, and repeats exactly', () => {
  const session = createLabSession(text), initial = session.snapshot(), first = session.step();
  finish(session); assert.deepEqual(session.reset(), initial); assert.deepEqual(session.step(), first);
  assert.deepEqual(finish(session).result, runLab(text));
});
test('failed assertion stops at its actual tick with the observed snapshot', () => {
  const bad = edit(f => { f.assertions[1].expected = 6; }); const session = createLabSession(bad);
  const frame = session.step(); assert.equal(frame.scheduleTick, 1); assert.equal(frame.result.status, 'assertion_failed');
  assert.equal(frame.result.observed, 5); assert.equal(frame.state.score, 5); assert.equal(frame.checked, 1);
  assert.equal(session.step(), frame); assert.deepEqual(frame.result, runLab(bad));
  assert.equal(session.reset().scheduleTick, 0); assert.deepEqual(session.step(), frame);
});
test('unobserved event is terminal, not a passed zero', () => {
  const bad = edit(f => { f.assertions[2].query = { kind: 'event-delta', cause: 'bad' }; f.assertions[2].expected = 0; });
  const session = createLabSession(bad), frame = session.step();
  assert.equal(frame.result.status, 'not_exercised'); assert.equal(frame.scheduleTick, 1); assert.equal(frame.events.length, 1);
  assert.equal(session.step(), frame); assert.deepEqual(frame.result, runLab(bad));
});
test('invalid and incompatible fixtures never publish a state', () => {
  for (const [input, expected] of [['{', 'invalid_fixture'], [edit(f => { f.rules = 'future'; }), 'unsupported_rules']]) {
    const session = createLabSession(input), frame = session.snapshot();
    assert.equal(frame.result.status, expected); assert.equal(frame.state, null); assert.equal(frame.scheduleTick, null);
    assert.equal(session.step(), frame); assert.deepEqual(session.reset(), frame);
  }
});
test('all published frames are immutable and independent between sessions', () => {
  function frozen(x) { if (x && typeof x === 'object') { assert.ok(Object.isFrozen(x)); Object.values(x).forEach(frozen); } }
  const a = createLabSession(text), b = createLabSession(text); const first = a.step();
  frozen(first); assert.throws(() => { first.receipts[0].status = 'rejected'; }, TypeError);
  assert.equal(b.snapshot().scheduleTick, 0); assert.deepEqual(b.step(), first); frozen(finish(a));
  frozen(finish(createLabSession(edit(f => { f.assertions[1].expected = 6; }))));
});
test('zero-tick fixture completes at construction without stepping', () => {
  const session = createLabSession(edit(f => { f.ticks = 0; f.actions = []; f.assertions = f.assertions.slice(0, 1); }));
  const initial = session.snapshot(); assert.equal(initial.scheduleTick, 0); assert.equal(initial.result.status, 'passed');
  assert.equal(session.step(), initial);
});
