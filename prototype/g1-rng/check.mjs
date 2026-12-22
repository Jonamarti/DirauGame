import test from 'node:test';
import assert from 'node:assert/strict';
import { createRng, restoreRng, nextUint32, drawBelow, replay } from './rng.js';
const SPACE = 2 ** 32;
const vectors = [
  [0, [1144304738, 1416247, 958946056, 627933444, 2007157716]],
  [1, [2693262067, 11749833, 2265367787, 4213581821, 4159151403]],
  [42, [2581720956, 1925393290, 3661312704, 2876485805, 750819978]],
  [SPACE - 1, [3850105811, 813802916, 3073704848, 4054706436, 3630262831]],
];
function words(rng, count) {
  const values = [];
  for (let i = 0; i < count; i++) { const next = nextUint32(rng); values.push(next.value); rng = next.rng; }
  return { values, rng };
}
const log = () => ({ version: 1, seed: 1, ticks: 4, actions: [
  { id: 'a', tick: 1, sequence: 0, bound: 2147483649 },
  { id: 'b', tick: 1, sequence: 1, bound: SPACE },
  { id: 'c', tick: 4, sequence: 0, bound: 100 },
] });

for (const [seed, expected] of vectors) test('golden vector seed ' + seed, () => {
  const initial = createRng(seed), result = words(initial, expected.length);
  assert.deepEqual(result.values, expected);
  assert.equal(result.rng.draws, expected.length);
  assert.deepEqual(initial, { algorithm: 'mulberry32-v1', seed, word: seed, draws: 0 });
});
test('JSON restore reproduces exact continuation and leaves snapshots immutable', () => {
  const initial = createRng(42), prefix = words(initial, 73), saved = JSON.stringify(prefix.rng);
  const restored = restoreRng(JSON.parse(saved));
  assert.equal(JSON.stringify(restored), saved);
  assert.deepEqual(words(restored, 200), words(prefix.rng, 200));
  const whole = words(initial, 273);
  assert.deepEqual(whole.values, [...prefix.values, ...words(restored, 200).values]);
  assert.deepEqual(whole.rng, words(restored, 200).rng);
  assert.ok(Object.isFrozen(restored));
  assert.throws(() => { restored.word = 0; }, TypeError);
});
test('invalid seeds and snapshots are rejected', () => {
  for (const seed of [-1, -0, SPACE, 1.5, '1', null, NaN, Infinity]) assert.throws(() => createRng(seed), RangeError);
  const state = createRng(1);
  for (const raw of [null, [], { ...state, algorithm: 'unknown' }, { ...state, word: 2 }, { ...state, draws: 1 }, { ...state, draws: -1 }, { ...state, seed: SPACE }, { ...state, extra: 1 }]) assert.throws(() => restoreRng(raw), RangeError);
});
test('counter exhaustion is rejected without changing valid snapshot', () => {
  const draws = Number.MAX_SAFE_INTEGER;
  const state = restoreRng({ algorithm: 'mulberry32-v1', seed: 1, draws, word: (1 + Math.imul(draws >>> 0, 0x6d2b79f5)) >>> 0 });
  const before = JSON.stringify(state);
  assert.throws(() => nextUint32(state), /exhausted/);
  assert.throws(() => drawBelow(state, 1), /exhausted/);
  assert.equal(JSON.stringify(state), before);
});
test('rejection sampling counts rejected words and advances exactly twice', () => {
  const initial = createRng(1), result = drawBelow(initial, 2147483649);
  assert.equal(result.value, 11749833);
  assert.equal(result.rng.draws, 2);
  assert.deepEqual(result.rng, words(initial, 2).rng);
  assert.equal(initial.draws, 0);
});
test('bounded samples respect inclusive/exclusive boundaries', () => {
  assert.equal(drawBelow(createRng(1), 1).value, 0);
  assert.deepEqual(drawBelow(createRng(1), SPACE), nextUint32(createRng(1)));
  for (const bound of [2, 3, 10, 100, 65537, SPACE - 1]) {
    let state = createRng(0);
    for (let i = 0; i < 100; i++) {
      const sample = drawBelow(state, bound);
      assert.ok(Number.isInteger(sample.value) && sample.value >= 0 && sample.value < bound);
      state = sample.rng;
    }
  }
  for (const bound of [-1, 0, 0.5, SPACE + 1, NaN, Infinity, '10']) assert.throws(() => drawBelow(createRng(1), bound), RangeError);
});
test('fixed version, seed and accepted log replay byte-identically', () => {
  const input = log(), before = JSON.stringify(input), first = replay(input);
  assert.deepEqual(first.trace, [
    { cause: 'a', tick: 1, sequence: 0, value: 11749833, draws: 2 },
    { cause: 'b', tick: 1, sequence: 1, value: 2265367787, draws: 3 },
    { cause: 'c', tick: 4, sequence: 0, value: 21, draws: 4 },
  ]);
  assert.equal(first.tick, 4); assert.equal(first.rng.draws, 4);
  assert.equal(JSON.stringify(first), JSON.stringify(replay(JSON.parse(before))));
  assert.equal(JSON.stringify(input), before);
  assert.ok(Object.isFrozen(first.trace) && Object.isFrozen(first.trace[0]));
  assert.notDeepEqual(first.rng, replay({ ...input, seed: 42 }).rng);
});
test('empty ticks do not consume samples in the bench', () => {
  const empty = replay({ version: 1, seed: 0, ticks: 520, actions: [] });
  assert.deepEqual(empty.rng, createRng(0)); assert.deepEqual(empty.trace, []);
  assert.equal(empty.tick, 520);
  const input = log(), extended = replay({ ...input, ticks: 20 });
  assert.deepEqual(extended.rng, replay(input).rng);
  assert.deepEqual(extended.trace, replay(input).trace);
});
test('unsupported versions, invalid ticks, actions and bounds fail closed', () => {
  for (const input of [{ ...log(), version: 2 }, { ...log(), seed: -1 }, { ...log(), ticks: -1 }, { ...log(), ticks: 521 }, { ...log(), actions: null }, { ...log(), actions: Array(1025).fill(log().actions[0]) }, null]) assert.throws(() => replay(input), RangeError);
  for (const patch of [{ tick: 0 }, { tick: 5 }, { sequence: -1 }, { bound: 0 }, { id: 'a\n' }, { id: '' }, { extra: 1 }]) {
    const input = log(); Object.assign(input.actions[0], patch);
    assert.throws(() => replay(input), RangeError);
  }
});
test('duplicate IDs and ambiguous or reordered sequence fail before replay', () => {
  for (const edit of [a => a.reverse(), a => { a[1].sequence = 0; }, a => { a[2].id = 'a'; }, a => { a[1].tick = 2; a[2].tick = 1; }]) {
    const input = log(); edit(input.actions);
    assert.throws(() => replay(input), /Duplicate or unordered/);
  }
});
test('replay is independent of global random and wall-clock sources', () => {
  const expected = replay(log()), random = Math.random, now = Date.now;
  try {
    Math.random = Date.now = () => { throw new Error('Global source accessed'); };
    assert.deepEqual(replay(log()), expected);
  } finally { Math.random = random; Date.now = now; }
});
