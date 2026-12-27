// Preflight only: exercise data and oracle witnesses, never a production registry.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
const read = name => readFileSync(new URL(name, import.meta.url));
const cases = JSON.parse(read('./territory-116b.cases.json'));
const bytes = read('./territory-116a.json');
const base = JSON.parse(bytes);
const w = base.initial;
const patch = (world, path, value) => {
  const target = path.slice(0, -1).reduce((obj, key) => obj[key], world);
  assert.ok(Object.hasOwn(target, path.at(-1)), path.join('.'));
  target[path.at(-1)] = structuredClone(value);
};
const contains = (rows, id) => rows.some(r => r.id === id);

test('pins the 116a fixture and unique case IDs', () => {
  const sha = createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex');
  assert.equal(sha, cases.baseFixture.blobSha);
  assert.equal(base.id, cases.baseFixture.id);
  assert.equal(base.version, cases.baseFixture.version);
  assert.equal(base.seed, cases.seed);
  const ids = [...cases.positive, ...cases.negative].map(c => c.id);
  assert.equal(new Set(ids).size, ids.length);
});

// Arithmetic witness for synthetic snapshots; does not create, move or validate entities.
for (const c of cases.positive) test(`oracle: ${c.id}`, () => {
  const s = structuredClone(w);
  for (const e of c.edits) patch(s, e.path, e.value);
  if (c.appendSettlement) s.settlements.push(structuredClone(c.appendSettlement));
  const residents = Object.fromEntries(w.cells.map(x => [x.id, 0]));
  const memberships = Object.fromEntries(w.communities.map(x => [x.id, 0]));
  let transit = 0;
  for (const h of s.cohortInputs) {
    if (h.location.kind === 'cell') {
      assert.ok(contains(w.cells, h.location.cellId));
      assert.ok(!Object.hasOwn(h.location, 'transitId'));
      residents[h.location.cellId] += h.people;
    } else {
      assert.equal(h.location.kind, 'transit');
      assert.ok(c.externalRefs.transitIds.includes(h.location.transitId));
      assert.ok(!Object.hasOwn(h.location, 'cellId'));
      transit += h.people;
    }
    for (const id of h.communityIds) memberships[id] += h.people;
  }
  const total = Object.values(residents).reduce((a, b) => a + b, transit);
  assert.deepEqual({residents, transit, total, memberships}, c.expected);
  assert.deepEqual(s.cohortInputs.map(h => h.id), w.cohortInputs.map(h => h.id));
  assert.deepEqual(s.communities.map(x => x.id), w.communities.map(x => x.id));
  if (c.id === 'state-link-does-not-rekey-community') {
    assert.ok(c.externalRefs.stateIds.includes(s.communities[0].stateId));
    assert.deepEqual(s.cohortInputs, w.cohortInputs);
  }
  if (c.id === 'same-settlement-different-kind') {
    assert.equal(s.settlements[0].kind, 'urban');
    assert.equal(s.settlements[0].id, w.settlements[0].id);
    assert.equal(s.settlements[0].cellId, w.settlements[0].cellId);
    assert.equal(s.settlements[0].communityId, w.settlements[0].communityId);
  }
  if (c.id === 'two-settlements-in-one-cell') {
    assert.deepEqual(s.settlements.filter(x => x.cellId === 'a').map(x => x.id), ['s1', 's3']);
    assert.deepEqual(s.settlements.slice(0, 2), w.settlements);
  }
});

for (const o of cases.seasonal) test(`boundary: B at t${o.tick}`, () => {
  const date = base.dates[o.tick];
  const active = r => r.cellId === o.cellId && r.from <= date && (r.until === null || date < r.until);
  const residents = w.cohortInputs.filter(h => h.location.kind === 'cell' && h.location.cellId === o.cellId).reduce((n, h) => n + h.people, 0);
  assert.equal(residents, o.residents);
  assert.equal(w.presences.filter(r => r.kind === 'seasonal' && active(r)).length, o.activePresences);
  assert.deepEqual(w.claims.filter(active).map(r => r.id), o.claimIds);
});

// Local witnesses show that each mutation creates the intended counterexample.
// They do not stand in for the future decoder or report runtime rejection.
const witness = {
  'unknown-membership': (s) => !contains(s.communities, s.cohortInputs[0].communityIds[0]),
  'unknown-residence': (s) => !contains(s.cells, s.cohortInputs[0].location.cellId),
  'ambiguous-location': (s) => Object.hasOwn(s.cohortInputs[0].location, 'cellId') && Object.hasOwn(s.cohortInputs[0].location, 'transitId'),
  'unknown-transit': (s, c) => s.cohortInputs[1].location.kind === 'transit' && !c.externalRefs.transitIds.includes(s.cohortInputs[1].location.transitId),
  'unknown-state': (s, c) => s.communities[0].stateId !== null && !c.externalRefs.stateIds.includes(s.communities[0].stateId),
  'unknown-settlement-cell': (s) => !contains(s.cells, s.settlements[0].cellId),
  'unknown-settlement-community': (s) => !contains(s.communities, s.settlements[0].communityId),
  'duplicate-neighbor': (s) => new Set(s.cells[0].neighbors).size !== s.cells[0].neighbors.length,
  'self-neighbor': (s) => s.cells[0].neighbors.includes(s.cells[0].id),
  'asymmetric-neighbor': (s) => s.cells[1].neighbors.includes('a') && !s.cells[0].neighbors.includes('b'),
};
for (const c of cases.negative) test(`counterexample: ${c.id}`, () => {
  const s = structuredClone(w);
  assert.equal(c.expected, 'invalid-snapshot');
  assert.equal(witness[c.id](w, c), false);
  patch(s, c.path, c.value);
  assert.equal(witness[c.id](s, c), true);
  assert.equal(witness[c.id](w, c), false);
});
