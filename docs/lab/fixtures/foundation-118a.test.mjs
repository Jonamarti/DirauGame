import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { test } from 'node:test';

// Contract-table oracle only; no command handlers or domain state.
const f = JSON.parse(readFileSync(new URL('./foundation-118a.json', import.meta.url), 'utf8'));
const key = (s, a) => JSON.stringify([s, a]);
const table = new Map(f.transitions.map(([s, a, to, guards]) => [key(s, a), { to, guards }]));
function verdict(state, action, facts) {
  const row = table.get(key(state, action));
  return row && row.guards.every(g => facts[g] === true) ? row.to : null;
}
const all = Object.fromEntries(f.guards.map(g => [g, true]));
test('version, unique transitions, valid states and guards', () => {
  assert.equal(f.version, 2);
  assert.equal(f.transitions.length, 26);
  assert.equal(f.seed, 118);
  assert.equal(table.size, f.transitions.length);
  for (const [s, , to, guards] of f.transitions) {
    assert.ok(f.states.includes(s) && f.states.includes(to));
    assert.ok(guards.length && guards.every(g => f.guards.includes(g)));
    assert.equal(new Set(guards).size, guards.length);
  }
  for (const terminal of ['operational', 'cancelled', 'returned', 'failed']) {
    assert.ok(f.transitions.every(([s]) => s !== terminal));
  }
});
for (const [name, state, action, missing, expected] of f.cases) {
  test(name, () => {
    const facts = { ...all };
    for (const g of missing) { assert.ok(f.guards.includes(g)); facts[g] = false; }
    const before = JSON.stringify(facts);
    assert.equal(verdict(state, action, facts), expected);
    assert.equal(JSON.stringify(facts), before);
  });
}
test('missing or nonboolean required guard fails closed', () => {
  const { foundation, ...missing } = all;
  assert.equal(verdict('building', 'finish', missing), null);
  assert.equal(verdict('building', 'finish', { ...all, foundation: 'allowed' }), null);
});
test('every required guard independently blocks its transition', () => {
  for (const [s, a, , guards] of f.transitions) for (const g of guards) {
    assert.equal(verdict(s, a, { ...all, [g]: false }), null, `${s}/${a}/${g}`);
  }
});
test('seed 118 population oracle, zero local food not a guard', () => {
  const p = f.population;
  assert.equal(p.civil + p.escort, p.transit);
  assert.equal(p.originBefore - p.transit, p.originAfter);
  assert.equal(p.originAfter + p.transit, p.global);
  assert.equal(p.localFoodProduction, 0);
  assert.equal(verdict('at-destination', 'begin', { ...all, localFoodProduction: 0 }), 'building');
});
test('work oracle uses integer steps and explicit synthetic consumables', () => {
  const w = f.work;
  assert.equal(w.woodKg / w.steps, 30);
  assert.equal(w.toolsPieces / w.steps, 2);
  assert.deepEqual(w.progressBps, Array.from({ length: w.steps + 1 }, (_, i) => i * 10000 / w.steps));
});
test('arrival and return durations are positive, no early arrival', () => {
  const a = f.arrival;
  assert.equal(a.arriveTick - a.departTick, 2);
  assert.equal(a.returnDurationTicks, 2);
  assert.equal(verdict('in-transit', 'arrive', { ...all, arrival: a.departTick >= a.arriveTick }), null);
  assert.equal(verdict('in-transit', 'arrive', { ...all, arrival: a.arriveTick >= a.arriveTick }), 'at-destination');
});
test('work guard distinguishes last step from completed recipe', () => {
  const total = f.work.steps;
  for (const [completed, expected] of [[0, 'building'], [total - 1, 'building'], [total, null], [total + 1, null], [-1, null], [0.5, null]]) {
    const remainingWork = Number.isSafeInteger(completed) && completed >= 0 && completed < total;
    assert.equal(verdict('building', 'work', { ...all, remainingWork }), expected);
  }
  assert.equal(verdict('building', 'finish', { ...all, complete: true, registration: false }), null);
  assert.equal(verdict('building', 'work', { ...all, remainingWork: false }), null);
});
