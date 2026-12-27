// 116c preflight: test witnesses of synthetic inputs, not territorialAccess or commands.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
const read = file => readFileSync(new URL(file, import.meta.url));
const c = JSON.parse(read('./territory-116c.cases.json'));
const bytes = read('./territory-116a.json');
const base = JSON.parse(bytes);
const w = base.initial;
const active = (r, date) => r.from <= date && (r.until === null || date < r.until);
const ids = rows => rows.map(r => r.id).sort();
const matches = (s, q) => s.useRights.filter(r => r.cellId === q.cellId &&
  r.holderId === q.actorId && r.purpose === q.purpose && active(r, q.date));
const passage = date => ({cellId: 'b', actorId: 'c1', purpose: 'passage', date});
const recordMap = (s, key, date) => Object.fromEntries(s.cells.map(cell => [cell.id,
  s[key].filter(r => r.cellId === cell.id && active(r, date)).map(r => r.holderId).sort()]));
const unchanged = (s, keys) => {
  for (const key of keys) assert.deepEqual(s[key], w[key], key);
};
const editRight = (s, id, fields) => {
  const r = s.useRights.find(r => r.id === id);
  assert.ok(r, id);
  Object.assign(r, fields);
};

test('pins the common fixture and case version', () => {
  const sha = createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex');
  assert.equal(sha, c.baseFixture.blobSha);
  assert.equal(c.seed, base.seed);
  assert.equal(c.version, 1);
  assert.equal(new Set(c.queries.map(q => q.id)).size, c.queries.length);
});

// Only the matching explicit grants are checked. Pending material decisions are not evaluated.
for (const q of c.queries) test(`grant witness: ${q.id}`, () => {
  assert.deepEqual(ids(matches(w, q)), q.grantIds);
});

test('shared seasonal rights: two distinct holders, no exclusivity', () => {
  const q = c.shared;
  const rows = w.useRights.filter(r => r.cellId === q.cellId && r.purpose === q.purpose && active(r, q.date));
  assert.deepEqual(ids(rows), q.grantIds);
  assert.deepEqual(rows.map(r => r.holderId).sort(), q.holders);
  assert.deepEqual(rows.map(r => r.exclusive), q.exclusive);
  assert.deepEqual(recordMap(w, 'controls', q.date).b, []);
  assert.deepEqual(recordMap(w, 'sovereignties', q.date).b, []);
});

test('open end retains the same explicit grant at the former expiry', () => {
  const q = c.openEnd, s = structuredClone(w);
  assert.deepEqual(ids(matches(w, passage(q.date))), []);
  editRight(s, q.rightId, {until: q.until});
  assert.deepEqual(ids(matches(s, passage(q.date))), q.grantIds);
  unchanged(s, Object.keys(w).filter(k => k !== 'useRights'));
});

test('execution must recheck after early termination, not reuse planning result', () => {
  const q = c.earlyEnd, s = structuredClone(w);
  assert.deepEqual(ids(matches(w, passage(q.planDate))), q.planGrantIds);
  assert.deepEqual(ids(matches(w, passage(q.executeDate))), q.originalExecuteGrantIds);
  editRight(s, q.rightId, {until: q.until}); // supplied revised snapshot, not a revocation command
  assert.deepEqual(ids(matches(s, passage(q.planDate))), q.planGrantIds);
  assert.deepEqual(ids(matches(s, passage(q.executeDate))), q.revisedExecuteGrantIds);
  assert.deepEqual(ids(matches(w, passage(q.executeDate))), q.originalExecuteGrantIds);
  unchanged(s, Object.keys(w).filter(k => k !== 'useRights'));
});

test('exclusive record is separate from claim, control and sovereignty', () => {
  const q = c.exclusive, s = structuredClone(w);
  editRight(s, q.rightId, {from: q.from, exclusive: q.exclusive});
  const rows = matches(s, passage(q.date));
  assert.deepEqual(ids(rows), q.grantIds);
  assert.equal(rows[0].exclusive, true);
  assert.equal(w.useRights.find(r => r.id === q.rightId).exclusive, false);
  unchanged(s, Object.keys(w).filter(k => k !== 'useRights'));
});

test('enclave with supplied consent adds a purpose-limited grant and separate settlement only', () => {
  const q = c.enclave, s = structuredClone(w), g = q.grant;
  const request = {cellId: g.cellId, actorId: g.holderId, purpose: g.purpose, date: g.from};
  assert.deepEqual(ids(matches(w, request)), []);
  s.useRights.push(structuredClone(g));
  assert.deepEqual(ids(matches(s, request)), q.grantIdsAtStart);
  assert.deepEqual(ids(matches(s, {...request, date: g.until})), q.grantIdsAtEnd);
  assert.deepEqual(ids(matches(s, {...request, purpose: 'extraction'})), q.extractionGrantIds);
  assert.deepEqual(s.settlements, w.settlements); // grant alone is not foundation
  s.settlements.push(structuredClone(q.settlement)); // independent authorized postcondition
  assert.deepEqual(s.settlements.slice(0, -1), w.settlements);
  assert.deepEqual(s.settlements.at(-1), q.settlement);
  assert.deepEqual(s.useRights.slice(0, -1), w.useRights);
  assert.deepEqual(recordMap(s, 'controls', g.from), q.expectedControlled);
  assert.deepEqual(recordMap(s, 'sovereignties', g.from), q.expectedSovereign);
  unchanged(s, q.unchanged);
});

test('a local authorized control record does not expand to the province or change titles', () => {
  const q = c.control, s = structuredClone(w);
  s.controls.push(structuredClone(q.record)); // supplied snapshot, no derivation or command
  assert.deepEqual(s.controls.slice(0, -1), w.controls);
  const controlled = recordMap(s, 'controls', q.date);
  assert.deepEqual(controlled, q.expectedControlled);
  assert.deepEqual(recordMap(s, 'sovereignties', q.date), q.expectedSovereign);
  const province = s.cells.filter(x => x.provinceId === 'p1');
  assert.equal(province.length, q.provinceCellCount);
  for (const [holder, count] of Object.entries(q.expectedCellsByHolder)) {
    assert.equal(province.filter(cell => controlled[cell.id].includes(holder)).length, count);
    assert.ok(count < province.length);
  }
  unchanged(s, q.unchanged);
});
