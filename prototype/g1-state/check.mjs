import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { decodeIdentityFixture as decode } from './snapshot.js';

const source = readFileSync(new URL('./fixture.json', import.meta.url), 'utf8');
const original = () => JSON.parse(source);
function changed(edit) { const data = original(); edit(data); return JSON.stringify(data); }
function reject(edit, pattern) { assert.throws(() => decode(changed(edit)), pattern); }

test('valid fixture preserves all entities and references', () => {
  const world = decode(source);
  assert.deepEqual(world, original());
  assert.equal(world.provinces.length, 5);
  assert.equal(world.population.total, 1000);
  assert.equal(world.state.governmentId, 'government-a');
});
test('JSON round trip and stable serialization of reconstructed snapshot', () => {
  const before = decode(source), json = JSON.stringify(before);
  assert.deepEqual(decode(json), before);
  assert.equal(JSON.stringify(decode(json)), json);
  const reordered = Object.fromEntries(Object.entries(original()).reverse());
  assert.equal(JSON.stringify(decode(JSON.stringify(reordered))), json);
});
test('changing only government reference leaves all other data unchanged', () => {
  const before = decode(source);
  const after = decode(changed(data => { data.state.governmentId = 'government-b'; }));
  assert.deepEqual(after, { ...before, state: { ...before.state, governmentId: 'government-b' } });
  assert.equal(before.state.governmentId, 'government-a');
});
test('snapshot is recursively frozen', () => {
  function frozen(value) {
    if (value && typeof value === 'object') { assert.ok(Object.isFrozen(value)); Object.values(value).forEach(frozen); }
  }
  const world = decode(source); frozen(world);
  assert.throws(() => { world.population.residents[0].people = 0; }, TypeError);
});
test('reject malformed JSON, unknown version and unexpected fields', () => {
  assert.throws(() => decode('{'), SyntaxError);
  assert.throws(() => decode(null), /expected JSON text/);
  assert.throws(() => decode('[]'), /expected object/);
  reject(d => { d.version = 2; }, /unsupported fixture version/);
  reject(d => { d.state.extra = true; }, /unexpected fields/);
  reject(d => { delete d.population; }, /unexpected fields/);
});
test('invalid IDs and duplicate identities are rejected', () => {
  for (const id of ['', 'State-A', 'state-a\n', 'x'.repeat(65), 1]) reject(d => { d.state.id = id; }, /invalid ID/);
  reject(d => { d.regime.id = d.nation.id; }, /duplicate ID/);
  reject(d => { d.governments[1].id = d.governments[0].id; }, /duplicate ID/);
  reject(d => { d.provinces[1].id = d.provinces[0].id; }, /duplicate ID/);
});
test('all state references must resolve', () => {
  for (const field of ['nationId', 'regimeId', 'territoryId', 'populationId']) reject(d => { d.state[field] = 'missing'; }, /broken or foreign reference/);
  reject(d => { d.state.governmentId = 'missing'; }, /unknown government/);
  reject(d => { d.state.governmentId = d.nation.id; }, /unknown government/);
});
test('foreign government, regime, territory or province is rejected', () => {
  reject(d => { d.governments[1].stateId = 'state-b'; }, /government government-b.stateId/);
  reject(d => { d.governments[0].stateId = 'state-b'; }, /government government-a.stateId/);
  reject(d => { d.regime.stateId = 'state-b'; }, /regime.stateId/);
  reject(d => { d.territory.stateId = 'state-b'; }, /territory.stateId/);
  reject(d => { d.provinces[0].territoryId = 'territory-b'; }, /province province-1.territoryId/);
  reject(d => { d.population.territoryId = 'territory-b'; }, /population.territoryId/);
});
test('resident entries must cover each province exactly once', () => {
  reject(d => { d.population.residents[1].provinceId = 'province-1'; }, /duplicate province/);
  reject(d => { d.population.residents[1].provinceId = 'province-6'; }, /unknown province/);
  reject(d => { d.population.residents.pop(); }, /unexpected fixture cardinality/);
  reject(d => { d.provinces.pop(); }, /unexpected fixture cardinality/);
});
test('population sum must match total', () => {
  reject(d => { d.population.total = 1001; }, /inconsistent population/);
  reject(d => { d.population.residents[0].people = 301; }, /inconsistent population/);
});
test('population integer boundaries and overflow', () => {
  for (const people of [-1, 0.1, '1', null, Number.MAX_SAFE_INTEGER + 1]) reject(d => { d.population.residents[0].people = people; }, /invalid population count/);
  reject(d => { d.population.residents[0].people = Number.MAX_SAFE_INTEGER; }, /unsafe sum/);
  assert.throws(() => decode(source.replace('"people": 300', '"people": -0')), /invalid population count/);
  const zero = decode(changed(d => { d.population.residents.forEach(r => { r.people = 0; }); d.population.total = 0; }));
  assert.equal(zero.population.total, 0);
  const max = decode(changed(d => { d.population.residents.forEach(r => { r.people = 0; }); d.population.residents[0].people = Number.MAX_SAFE_INTEGER; d.population.total = Number.MAX_SAFE_INTEGER; }));
  assert.equal(max.population.total, Number.MAX_SAFE_INTEGER);
});
test('failed decode cannot change the prior valid snapshot', () => {
  const world = decode(source), before = JSON.stringify(world);
  reject(d => { d.state.governmentId = 'invalid'; }, /unknown government/);
  assert.equal(JSON.stringify(world), before);
  assert.deepEqual(decode(before), world);
});
