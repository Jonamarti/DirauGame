// Preflight only: independent arithmetic witnesses for proposed recipe fixtures.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
const read = file => readFileSync(new URL(file,import.meta.url));
const bytes = read('./inventory-119a.json');
const a = JSON.parse(bytes), c = JSON.parse(read('./inventory-119c.cases.json'));
const goods = [...a.goods,...c.catalogAdditions];
const good = id => goods.find(g => g.id === id);
const recipe = id => c.recipes.find(r => r.id === id);
const nonnegative = n => Number.isSafeInteger(n) && n >= 0;
const positive = n => nonnegative(n) && n > 0;
const scaled = (lines,n) => Object.fromEntries(lines.map(l => [l.goodId,l.quantity*n]));
const mass = lines => lines.reduce((n,l) => n+BigInt(l.quantity)*BigInt(good(l.goodId).massG),0n);

test('pins existing catalogue and unique recipe references', () => {
  assert.equal(createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex'),c.catalogFixture.blobSha);
  assert.equal(c.seed,a.seed);
  assert.equal(c.version,1);
  for (const rows of [goods,c.recipes,c.cases]) assert.equal(new Set(rows.map(r => r.id)).size,rows.length);
  for (const r of c.recipes) {
    assert.equal(r.version,1);
    assert.ok(positive(r.workHours));
    assert.ok([3,6].includes(r.phase));
    for (const lines of [r.inputs,r.outputs,r.losses]) {
      assert.equal(new Set(lines.map(l=>l.goodId)).size,lines.length);
      for (const l of lines) { assert.equal(good(l.goodId).unit,l.unit); assert.ok(positive(l.quantity)); }
    }
    assert.ok(r.perimeter.length > 0 && r.outputs.length > 0);
    if (r.resource) assert.ok(positive(r.resource.quantity) && positive(r.resource.massG));
  }
});

// Verify each recorded per-batch mass perimeter, not physical recipes in the real world.
for (const r of c.recipes) test(`mass perimeter: ${r.id}`, () => {
  const extracted = r.resource ? BigInt(r.resource.quantity)*BigInt(r.resource.massG) : 0n;
  assert.equal(mass(r.inputs)+extracted,mass(r.outputs)+mass(r.losses));
});

// Compute arithmetic upper bounds to compare with the separately authored oracle.
// This helper does not schedule production, mutate stock, or grant authority.
for (const q of c.cases) test(`capacity witness: ${q.id}`, () => {
  const s = {...structuredClone(c.templates[q.template]),...structuredClone(q.changes)};
  const r = recipe(s.recipeId);
  for (const n of [s.capacity,s.seasonLimit,s.workAvailable,...Object.values(s.usable),...Object.values(s.reservedElsewhere),...Object.values(s.space)]) assert.ok(nonnegative(n));
  const bounds = {capacity:s.capacity,season:s.seasonLimit,work:Math.floor(s.workAvailable/r.workHours)};
  for (const l of r.inputs) {
    const usable = s.usable[l.goodId], reserved = s.reservedElsewhere[l.goodId] ?? 0;
    assert.ok(nonnegative(usable) && reserved <= usable);
    bounds[`input:${l.goodId}`] = Math.floor((usable-reserved)/l.quantity);
  }
  for (const l of r.outputs) bounds[`space:${l.goodId}`] = Math.floor(s.space[l.goodId]/l.quantity);
  if (r.resource) {
    assert.ok(nonnegative(s.resourceAvailable));
    bounds.resource = Math.floor(s.resourceAvailable/r.resource.quantity);
  }
  const n = Math.min(...Object.values(bounds));
  assert.equal(n,q.expected.batches);
  assert.deepEqual(Object.keys(bounds).filter(k=>bounds[k]===n).sort(),q.expected.limiting);
  for (const [k,v] of [['used',r.inputs],['made',r.outputs],['lost',r.losses]]) {
    if (Object.hasOwn(q.expected,k)) assert.deepEqual(scaled(v,n),q.expected[k]);
    for (const l of v) assert.ok(BigInt(l.quantity)*BigInt(n) <= BigInt(Number.MAX_SAFE_INTEGER));
  }
  assert.ok(n*r.workHours <= s.workAvailable);
  for (const l of r.inputs) assert.ok(s.usable[l.goodId]-n*l.quantity >= (s.reservedElsewhere[l.goodId]??0));
  if (r.resource) assert.equal(s.resourceAvailable-n*r.resource.quantity,q.expected.resourceRemaining);
  if (q.id==='quarry-no-local-food') assert.equal(s.localFoodProductionKg,0);
});

test('in-transit wood and received wood are distinct physical snapshots', () => {
  const departed = c.cases.find(q=>q.id==='wood-in-transit');
  const arrived = c.cases.find(q=>q.id==='wood-received');
  assert.equal(departed.changes.usable.wood+departed.changes.inTransit.wood,40);
  assert.equal(c.templates.shipyard.usable.wood+arrived.changes.inTransit.wood,40);
  assert.equal(departed.expected.batches,0);
  assert.equal(arrived.expected.batches,4);
});

test('renewable resource supplied growth respects ceiling and extraction balance', () => {
  const q = c.renewableWitness;
  assert.equal(Math.min(q.suppliedGrowth,q.ceiling-q.opening),q.admittedGrowth);
  assert.equal(q.opening+q.admittedGrowth,q.preHarvest);
  assert.equal(q.preHarvest,c.templates.fishery.resourceAvailable);
  assert.equal(q.preHarvest-q.harvest,q.closing);
  assert.equal(q.harvest,c.cases.find(x=>x.id==='renewable-snapshot').expected.made.fish);
  assert.equal(q.closing,c.cases.find(x=>x.id==='renewable-snapshot').expected.resourceRemaining);
});

test('labor budget is per disjoint cohort, not per affiliation', () => {
  const q = c.laborWitness;
  assert.equal(new Set(q.memberships).size,2);
  assert.equal(new Set(q.allocations.map(x=>x.jobId)).size,2);
  assert.equal(q.allocations.reduce((n,x)=>n+x.hours,0),q.authorizedHours);
  assert.ok(q.allocations[0].hours+q.conflictingHours>q.authorizedHours);
});

test('phase witness: received input precedes transformation, output cannot ship backward', () => {
  const q = c.timeWitness;
  const earlier = (a,b) => a.tick<b.tick || (a.tick===b.tick && a.phase<b.phase);
  assert.ok(earlier(q.arrival,q.transformation));
  assert.ok(earlier(q.departureTooEarly,q.transformation));
  assert.ok(earlier(q.transformation,q.departureNext));
  assert.equal(q.transformation.phase,recipe('shipyard').phase);
});

// Concrete malformed inputs; no claim that a runtime decoder rejected them.
for (const q of c.negative) test(`negative witness: ${q.id}`, () => {
  switch(q.reason) {
    case 'unknown-good': assert.equal(good(q.line.goodId),undefined); break;
    case 'unit-mismatch': assert.notEqual(good(q.line.goodId).unit,q.line.unit); break;
    case 'invalid-quantity': assert.equal(positive(q.line.quantity),false); break;
    case 'invalid-reservation': assert.ok(q.reserved>q.usable); break;
    case 'invalid-capacity': assert.equal(nonnegative(q.capacity),false); break;
    default: assert.fail('unknown witness');
  }
});

test('individually safe operands can produce overflow', () => {
  const q = c.overflowWitness;
  assert.ok(positive(q.batches) && positive(q.quantityPerBatch));
  const exact = BigInt(q.batches)*BigInt(q.quantityPerBatch);
  assert.equal(exact.toString(),q.exactQuantity);
  assert.ok(exact>BigInt(Number.MAX_SAFE_INTEGER));
});

test('runtime checks remain unexercised', () => {
  assert.equal(c.pendingExecution.status,'not-exercised');
  assert.ok(c.pendingExecution.checks.length>0);
});
