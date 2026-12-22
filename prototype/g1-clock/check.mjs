import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { initialClock, advanceWeeks } from './clock.js';

const data = JSON.parse(readFileSync(new URL('./calendar-cases.json', import.meta.url), 'utf8'));
assert.equal(data.version, 1);
assert.equal(new Set(data.cases.map(c => c.id)).size, data.cases.length);
for (const fixture of data.cases) {
  test(fixture.id, () => {
    const start = initialClock(fixture.initial);
    let cursor = start;
    const observed = [];
    const closed = [];
    for (const [i, date] of fixture.dates.entries()) {
      const next = advanceWeeks(cursor, 1);
      assert.deepEqual(next.clock, { date, tick: i + 1 });
      observed.push(next.clock.date);
      closed.push(...next.closed);
      cursor = next.clock;
    }
    assert.deepEqual(observed, fixture.dates);
    assert.deepEqual(closed, fixture.closed);
    assert.deepEqual(advanceWeeks(start, fixture.dates.length), { clock: cursor, closed });
    assert.deepEqual(start, { date: fixture.initial, tick: 0 });
  });
}

test('multi-year replay: same result for a batch, individual ticks and partitions', () => {
  const start = initialClock('2024-01-01');
  const result = advanceWeeks(start, 104);
  let clock = start;
  const closed = [];
  for (const count of [1, 0, 13, 30, 60]) {
    const part = advanceWeeks(clock, count);
    closed.push(...part.closed);
    clock = part.clock;
  }
  assert.deepEqual({ clock, closed }, result);
  let step = start;
  const oneByOne = [];
  for (let i = 0; i < 104; i++) {
    const next = advanceWeeks(step, 1);
    step = next.clock;
    oneByOne.push(...next.closed);
  }
  assert.deepEqual({ clock: step, closed: oneByOne }, result);
  assert.deepEqual(result.clock, { date: '2025-12-29', tick: 104 });
  assert.deepEqual(result.closed.map(e => e.period), Array.from({ length: 23 }, (_, i) => `${2024 + Math.floor(i / 12)}-${String(i % 12 + 1).padStart(2, '0')}`));
  assert.equal(new Set(result.closed.map(e => e.period)).size, result.closed.length);
  assert.ok(result.closed.every((e, i, all) => i === 0 || all[i - 1].tick < e.tick));
  assert.equal(JSON.stringify(result), JSON.stringify(advanceWeeks(start, 104)));
});

test('invalid civil dates are rejected rather than normalized', () => {
  for (const date of ['0000-01-01', '2023-02-29', '1900-02-29', '2026-04-31', '2026-00-01', '2026-13-01', '2026-12-00', '2026-1-01', '2026-01-01\n', '2026-01-01T00:00:00Z', null, 20260101]) {
    assert.throws(() => initialClock(date), RangeError);
  }
});

test('invalid advance and tick cannot mutate input or publish partial output', () => {
  const start = initialClock('2026-12-31');
  for (const count of [-1, 1.1, NaN, Infinity, '1', 521]) {
    assert.throws(() => advanceWeeks(start, count), RangeError);
    assert.deepEqual(start, { date: '2026-12-31', tick: 0 });
  }
  for (const tick of [-1, 0.5, NaN, Infinity, '0']) assert.throws(() => advanceWeeks({ ...start, tick }, 1), RangeError);
  assert.throws(() => advanceWeeks({ ...start, tick: Number.MAX_SAFE_INTEGER }, 1), RangeError);
  const nearEnd = initialClock('9999-12-24');
  assert.deepEqual(advanceWeeks(nearEnd, 1).clock, { date: '9999-12-31', tick: 1 });
  assert.throws(() => advanceWeeks(nearEnd, 2), RangeError);
  assert.deepEqual(nearEnd, { date: '9999-12-24', tick: 0 });
});

test('snapshots, closure events and result are immutable', () => {
  const start = initialClock('2026-01-31');
  const result = advanceWeeks(start, 1);
  for (const value of [start, result, result.clock, result.closed, ...result.closed]) assert.equal(Object.isFrozen(value), true);
  assert.throws(() => { result.clock.tick = 8; }, TypeError);
  assert.throws(() => { result.closed[0].period = '2027-01'; }, TypeError);
});
