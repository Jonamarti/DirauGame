// 119a: arithmetic and input witnesses only; not a ledger or product API.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
const f = JSON.parse(readFileSync(new URL('./inventory-119a.json', import.meta.url), 'utf8'));
const o = f.oracles;
const good = id => f.goods.find(g => g.id === id);
const sum = rows => rows.reduce((a, r) => a + r.quantity, 0);
const eligible = lot => lot.received <= f.date && (lot.expires === null || f.date < lot.expires);
const order = (a,b) => {
  if (a.expires === null && b.expires !== null) return 1;
  if (b.expires === null && a.expires !== null) return -1;
  if (a.expires !== b.expires) return a.expires < b.expires ? -1 : 1;
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
};
const held = id => f.reservations.flatMap(r => r.allocations).filter(a => a.lotId === id).reduce((n,a) => n+a.quantity,0);
const fishFor = owner => f.lots.filter(l => l.inventoryId === 'store-a' && l.goodId === 'fish' && l.ownerId === owner);

test('catalogue and custody references are explicit in the fixture', () => {
  assert.equal(f.version, 1);
  assert.equal(f.seed, 119);
  for (const rows of [f.goods,f.inventories,f.lots,f.reservations]) assert.equal(new Set(rows.map(r => r.id)).size,rows.length);
  for (const g of f.goods) {
    assert.ok(Number.isSafeInteger(g.massG) && g.massG > 0);
    assert.ok(Number.isSafeInteger(g.loadG) && g.loadG > 0);
  }
  for (const l of f.lots) {
    const inv = f.inventories.find(i => i.id === l.inventoryId);
    assert.ok(f.externalRefs.locations.includes(inv.locationId));
    assert.ok(f.externalRefs.operators.includes(inv.custodianId));
    assert.ok(f.externalRefs.operators.includes(l.ownerId));
    assert.ok(good(l.goodId));
    assert.ok(Number.isSafeInteger(l.quantity) && l.quantity > 0);
    assert.ok(l.expires === null || l.received < l.expires);
    if (good(l.goodId).expiry === 'dated') assert.notEqual(l.expires,null);
  }
  for (const r of f.reservations) {
    assert.equal(sum(r.allocations),r.activeQuantity);
    assert.ok(f.externalRefs.operators.includes(r.beneficiaryId));
    for (const a of r.allocations) {
      const l = f.lots.find(x => x.id === a.lotId);
      assert.equal(l.goodId,r.goodId);
      assert.equal(l.inventoryId,r.inventoryId);
      assert.equal(l.ownerId,r.ownerId);
      assert.ok(eligible(l) && held(l.id) <= l.quantity && a.quantity > 0);
    }
  }
});

test('stored quantity is not free quantity; expiry and owner scopes differ', () => {
  const a = fishFor('owner-a'), b = fishFor('owner-b');
  assert.equal(sum(a),o.ownerA.physicalBeforeExpiry);
  assert.equal(sum(a.filter(l => !eligible(l))),o.ownerA.expired);
  assert.equal(sum(a.filter(eligible)),o.ownerA.usableAfterExpiry);
  assert.equal(a.filter(eligible).reduce((n,l) => n+held(l.id),0),o.ownerA.reserved);
  assert.equal(a.filter(eligible).reduce((n,l) => n+l.quantity-held(l.id),0),o.ownerA.freeAfterExpiry);
  assert.equal(sum(b),o.ownerB.physical);
  assert.equal(sum(a)+sum(b),25);
  assert.notEqual(f.inventories[0].custodianId,a[0].ownerId);
});

test('FEFO excludes expired and foreign lots; tie breaks by ID, open end last', () => {
  const a = fishFor('owner-a').filter(eligible).sort(order);
  assert.deepEqual(a.map(l => l.id),o.ownerA.fefo);
  assert.deepEqual([...a].reverse().sort(order).map(l => l.id),o.ownerA.fefo);
  assert.deepEqual(fishFor('owner-b').filter(eligible).sort(order).map(l => l.id),o.ownerB.fefo);
  assert.deepEqual(f.lots.filter(l => l.goodId === 'grain' && eligible(l)).sort(order).map(l => l.id),o.grainOrder);
  assert.ok(order({id:'z',expires:'9999-12-31'},{id:'a',expires:null}) < 0);
});

test('declared FEFO allocation uses only free stock and leaves later lots untouched', () => {
  const a = fishFor('owner-a').filter(eligible).sort(order);
  let remaining = o.ownerA.request;
  for (const line of o.ownerA.allocation) {
    const next = a.shift();
    assert.equal(line.lotId,next.id);
    assert.equal(line.quantity,Math.min(remaining,next.quantity-held(next.id)));
    remaining -= line.quantity;
  }
  assert.equal(remaining,0);
  assert.deepEqual(a.map(l => l.id),['lot-later']);
});

for (const c of o.conversion) test(`conversion witness: ${c.goodId}`, () => {
  const g = good(c.goodId);
  assert.equal(g.unit,c.unit);
  assert.equal(c.quantity*g.massG,c.massG);
  assert.equal(c.quantity*g.loadG,c.loadG);
});

test('load-equivalent capacity is distinct from physical mass; do not sum kg, litres and pieces', () => {
  const c = o.capacity;
  assert.equal(c.lines.reduce((n,l) => n+l.quantity*good(l.goodId).massG,0),c.massG);
  assert.equal(c.lines.reduce((n,l) => n+l.quantity*good(l.goodId).loadG,0),c.loadG);
  assert.equal(c.loadG <= c.capacityKg*1000,c.fits);
  assert.ok(c.massG <= c.capacityKg*1000);
});

for (const c of o.quantityCases) test(`quantity witness: ${c.id}`, () => {
  const g = good(c.goodId);
  const valid = !!g && g.unit === c.unit && Number.isSafeInteger(c.quantity) &&
    !Object.is(c.quantity,-0) && c.quantity >= (c.operation ? 1 : 0);
  assert.equal(valid,c.valid);
});

test('intermediate product and sum can exceed safe integers even with valid inputs', () => {
  const max = BigInt(Number.MAX_SAFE_INTEGER);
  assert.ok(max*BigInt(good('fish').massG)>max);
  assert.ok(max+1n>max);
});

test('synthetic loss residue reconciles repeated fractional exposures exactly', () => {
  const c = o.loss;
  let residue = 0n, total = 0n, independent = 0n;
  for (const [i,q] of c.exposures.entries()) {
    const n = BigInt(q)*BigInt(c.rateBp)+residue;
    const lost = n/BigInt(c.denominator);
    residue = n%BigInt(c.denominator);
    assert.equal(lost,BigInt(c.expectedLost[i]));
    assert.equal(residue,BigInt(c.expectedResidual[i]));
    assert.ok(lost <= BigInt(q));
    total += lost;
    independent += BigInt(q)*BigInt(c.rateBp)/BigInt(c.denominator);
  }
  assert.equal(total,BigInt(c.totalLost));
  assert.equal(independent,BigInt(c.withoutResidual));
  assert.equal(total*BigInt(c.denominator)+residue,BigInt(c.exposures.reduce((a,b)=>a+b,0))*BigInt(c.rateBp));
});

for (const c of o.lossBoundaries) test(`loss boundary: ${c.quantity}/${c.rateBp}`, () => {
  const n = BigInt(c.quantity)*BigInt(c.rateBp)+BigInt(c.residual);
  assert.equal(n/10000n,BigInt(c.lost));
  assert.equal(n%10000n,BigInt(c.nextResidual));
  assert.ok(c.lost <= c.quantity);
});
