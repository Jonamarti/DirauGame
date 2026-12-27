// 116d preflight: test the proposed oracles, not a decoder, command bus or save system.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
const read = file => readFileSync(new URL(file, import.meta.url));
const bytes = read('./territory-116a.json');
const base = JSON.parse(bytes);
const d = JSON.parse(read('./territory-116d.cases.json'));
const w = base.initial;
const active = (r, date) => r.from <= date && (r.until === null || date < r.until);
const byId = (rows, id) => rows.find(r => r.id === id);
const clone = structuredClone;

test('pins the common fixture and unique integrity case IDs', () => {
  assert.equal(createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex'), d.baseFixture.blobSha);
  assert.equal(d.seed, base.seed);
  assert.equal(d.version, 1);
  assert.equal(new Set(d.integrity.map(c => c.id)).size, d.integrity.length);
});

// A specific witness of each malformed input, not a general validation routine.
const broken = (s, c) => {
  const rows = s[c.collection];
  if (Object.hasOwn(c, 'edits')) {
    const copies = rows.filter(r => r.id === c.sourceId);
    if (copies.length < 2) return false;
    if (c.id === 'duplicate-right') return JSON.stringify(copies[0]) === JSON.stringify(copies[1]);
    if (c.id === 'conflicting-right-id') return copies[0].holderId !== copies[1].holderId;
    return copies[0].location.cellId !== copies[1].location.cellId;
  }
  const r = byId(rows, c.sourceId);
  if (Object.hasOwn(c.replace, 'holderId')) return !byId(s.communities, r.holderId);
  if (Object.hasOwn(c.replace, 'cellId')) return !byId(s.cells, r.cellId);
  return r.until !== null && r.until <= r.from;
};
for (const c of d.integrity) test(`integrity witness: ${c.id}`, () => {
  const s = clone(w), row = byId(s[c.collection], c.sourceId);
  assert.ok(row);
  assert.equal(c.expected, 'reject-snapshot');
  assert.equal(broken(w, c), false);
  if (Object.hasOwn(c, 'edits')) s[c.collection].push({...clone(row), ...clone(c.edits)});
  else Object.assign(row, clone(c.replace));
  assert.equal(broken(s, c), true);
  assert.equal(broken(w, c), false);
});

// This exact same-purpose incompatibility is supplied as a fixture premise.
// No cross-purpose matrix or general authority decision is inferred.
for (const c of d.exclusivity.variants) test(`interval witness: ${c.id}`, () => {
  const a = clone(d.exclusivity.first), b = c.grant;
  if (Object.hasOwn(c, 'firstUntil')) a.until = c.firstUntil;
  assert.equal(a.cellId, b.cellId);
  assert.equal(a.purpose, b.purpose);
  assert.notEqual(a.holderId, b.holderId);
  assert.ok(a.exclusive || b.exclusive);
  assert.ok(a.until === null || a.from < a.until);
  assert.ok(b.until === null || b.from < b.until);
  const overlaps = (a.until === null || b.from < a.until) && (b.until === null || a.from < b.until);
  assert.equal(overlaps ? 'conflict' : 'no-overlap', c.expected);
});

function cessionPair() {
  // Construct declared input and expected postcondition; no transition execution.
  const before = clone(w), q = d.cession;
  const h = byId(before.cohortInputs, q.citizenshipWitness.cohortId);
  h.citizenshipIds = clone(q.citizenshipWitness.citizenshipIds);
  h.communityIds = clone(q.citizenshipWitness.communityIds);
  return [before, {...clone(before), sovereignties: clone(q.expectedTitles)}];
}
const holderAt = (s, date) => s.sovereignties.filter(r => r.cellId === 'a' && active(r,date)).map(r => r.holderId).sort();
function assertCession(before, after) {
  const q = d.cession;
  assert.deepEqual(after.sovereignties, q.expectedTitles);
  for (const key of q.unchanged) assert.deepEqual(after[key], before[key], key);
  assert.equal(after.cohortInputs.filter(h => h.location.kind === 'cell' && h.location.cellId === 'a').reduce((n,h) => n+h.people,0), q.expectedResidents);
  assert.equal(after.cohortInputs.reduce((n,h) => n+h.people,0), q.expectedTotal);
  assert.deepEqual(holderAt(after, base.dates[q.tick-1]), q.expectedActiveBefore);
  assert.deepEqual(holderAt(after, q.date), q.expectedActiveAt);
  assert.equal(after.sovereignties[0].until, after.sovereignties[1].from);
}
test('cession oracle: 80 residents and identities remain; title changes alone', () => {
  const [before,after] = cessionPair();
  assert.equal(d.cession.date, base.dates[d.cession.tick]);
  assert.deepEqual(holderAt(before,d.cession.date), d.cession.expectedActiveBefore);
  assert.ok(d.cession.citizenshipWitness.citizenshipIds.every(id => d.cession.citizenshipWitness.stateIds.includes(id)));
  assert.deepEqual(before.cohortInputs[0].citizenshipIds, ['state1']);
  assertCession(before,after);
});

for (const [field, value] of [['cultureId','culture2'], ['citizenshipIds',[]], ['communityIds',['c2']], ['people',79]]) {
  test(`cession negative control: detect changed ${field}`, () => {
    const [before,after] = cessionPair();
    after.cohortInputs[0][field] = value;
    assert.throws(() => assertCession(before,after), {name:'AssertionError'});
  });
}

// Canonical comparison of fixture data only; commands/events keep their own order.
function canonical(s) {
  const copy = clone(s);
  for (const key of d.canonical.reverseCollections) {
    copy[key].sort((a,b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
    for (const r of copy[key]) for (const f of d.canonical.setFields) if (Object.hasOwn(r,f)) r[f].sort();
  }
  return copy;
}
test('inverted insertion is equivalent only for unordered fixture collections', () => {
  const [,after] = cessionPair(), inverted = clone(after);
  for (const key of d.canonical.reverseCollections) {
    inverted[key].reverse();
    for (const r of inverted[key]) for (const f of d.canonical.setFields) if (Object.hasOwn(r,f)) r[f].reverse();
  }
  assert.notDeepEqual(inverted,after);
  assert.equal(d.canonical.expectedSame,true);
  assert.deepEqual(canonical(inverted),canonical(after));
  inverted.cohortInputs.find(h => h.id === 'h1').people -= 1;
  assert.notDeepEqual(canonical(inverted),canonical(after));
});

test('JSON round trip preserves fixture data, not a product save or replay', () => {
  const [,after] = cessionPair();
  assert.deepEqual(JSON.parse(JSON.stringify(after)),after);
  assert.throws(() => JSON.parse('{"version":'), SyntaxError);
});

test('replay protocol metadata is consistent; execution explicitly pending', () => {
  const q = d.futureExecution;
  assert.equal(q.status,'not-exercised');
  assert.equal(q.checkpointTick,d.cession.tick);
  const processed = q.commands.filter(c => c.tick <= q.checkpointTick).map(c => c.id);
  const pending = q.commands.filter(c => c.tick > q.checkpointTick).map(c => c.id);
  assert.deepEqual(processed,q.checkpoint.processedIds);
  assert.deepEqual(pending,q.checkpoint.pendingIds);
  assert.deepEqual(q.final.processedIds,q.commands.map(c => c.id));
  assert.ok(q.commands.every(c => c.tick <= q.final.tick));
  assert.deepEqual(q.final.pendingIds,[]);
  for (const p of [q.checkpoint,q.final]) {
    assert.equal(p.residentsA,d.cession.expectedResidents);
    assert.equal(p.total,d.cession.expectedTotal);
    assert.deepEqual(p.activeTitleA,d.cession.expectedActiveAt);
  }
  assert.equal(new Set(q.negativeCases.map(c => c.id)).size,q.negativeCases.length);
});
