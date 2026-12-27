// 116a: check synthetic inputs/oracles only; not a territorial engine.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
const f = JSON.parse(readFileSync(new URL('./territory-116a.json', import.meta.url), 'utf8'));
const w = f.initial;
const active = (r, date) => r.from <= date && (r.until === null || date < r.until);

test('fixture metadata and stable civil dates', () => {
  assert.equal(f.version, 1);
  assert.equal(f.seed, 116);
  assert.equal(f.dates.length, f.ticks + 1);
  assert.equal(f.dates[0], f.date);
  for (let i = 1; i < f.dates.length; i++) {
    assert.equal(Date.parse(f.dates[i]) - Date.parse(f.dates[i - 1]), 7 * 86400000);
  }
});

test('positive: disjoint cohorts, community without state and shared seasonal usage', () => {
  const people = Object.fromEntries(w.cells.map(c => [c.id, 0]));
  for (const h of w.cohortInputs) {
    assert.ok(h.communityIds.length > 0);
    for (const id of h.communityIds) assert.ok(w.communities.some(c => c.id === id));
    people[h.location.cellId] += h.people;
  }
  people.total = Object.values(people).reduce((a, b) => a + b, 0);
  assert.deepEqual(people, f.oracles.residentCounts);
  assert.deepEqual(w.communities.map(c => c.stateId), [null, null]);
  assert.deepEqual(f.dates.map(d => w.presences.filter(p => p.cellId === 'b' && active(p,d)).length), f.oracles.seasonalActive);
});

test('boundary: fixture grant covers passage at t1/t3, not t0/t4 or foundation at t2', () => {
  // Compare only interval and purpose of the explicit fixture grants.
  // Does not evaluate sovereignty, authority, terrain or hidden facts in a real world.
  for (const o of f.oracles.access) {
    const found = w.useRights.some(r => r.holderId === o.actorId && r.cellId === o.cellId &&
      r.purpose === o.purpose && active(r, f.dates[o.tick]));
    assert.equal(found ? 'allowed' : 'denied', o.expected);
    assert.equal(found ? 'active-permission' : 'no-active-permission', o.cause);
  }
});

test('positive: local control and conservation targets are internally consistent', () => {
  assert.deepEqual(w.controls.map(c => c.cellId), f.oracles.controlledCells);
  assert.equal(w.cells.filter(c => c.provinceId === 'p1').length, f.oracles.provinceCellCount);
  assert.equal(f.oracles.cession.expectedResidents, f.oracles.residentCounts.a);
  assert.equal(f.oracles.cession.expectedTotal, f.oracles.residentCounts.total);
  for (const m of [f.oracles.migration.departure, f.oracles.migration.arrival]) {
    assert.equal(m.a + m.b + m.c + m.transit, m.total);
    assert.equal(m.total, 100);
  }
  assert.equal(f.oracles.migration.departure.transit, 20);
  assert.equal(f.oracles.migration.arrival.b, 20);
});

test('negative: mutations are real counterexamples to fixture predicates', () => {
  // A test helper, not a product decoder. No claim about runtime rejection.
  const checks = {
    'duplicate-id': s => {
      const ids = ['provinces','cells','communities','settlements','cohortInputs','presences','useRights','claims','controls','sovereignties']
        .flatMap(k => s[k].map(x => x.id));
      return new Set(ids).size === ids.length;
    },
    'broken-reference': s => s.cells.every(c => s.provinces.some(p => p.id === c.provinceId) &&
      c.neighbors.every(n => s.cells.some(x => x.id === n && x.neighbors.includes(c.id)))),
    'invalid-area': s => s.cells.every(c => Number.isSafeInteger(c.areaM2) && c.areaM2 > 0),
    'invalid-interval': s => s.useRights.every(r => r.until === null || r.from < r.until),
    'missing-community': s => s.cohortInputs.every(h => h.communityIds.length > 0),
    'invalid-count': s => s.cohortInputs.every(h => Number.isSafeInteger(h.people) && h.people >= 0),
  };
  for (const predicate of Object.values(checks)) assert.ok(predicate(w));
  for (const n of f.oracles.negativeCases) {
    const copy = structuredClone(w);
    const path = n.target.match(/[^.\[\]]+/g);
    const key = path.pop();
    const target = path.reduce((v,k) => v[k],copy);
    target[key] = n.value;
    assert.equal(checks[n.expected](copy), false, n.id);
  }
  for (const predicate of Object.values(checks)) assert.ok(predicate(w));
});
