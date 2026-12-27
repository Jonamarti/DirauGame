// Preflight only: independent data/arithmetic witnesses, not a consumption engine.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
const read = file => readFileSync(new URL(file,import.meta.url));
const bytes = read('./inventory-119a.json');
const a = JSON.parse(bytes), d = JSON.parse(read('./inventory-119d.cases.json'));
const good = id => a.goods.find(g => g.id === id);
const fields = ['kcal','proteinG'];
const valid = n => Number.isSafeInteger(n) && n >= 0;
const sum = rows => rows.reduce((n,r)=>n+r.quantity,0);
const compareId = (a,b) => a.id<b.id ? -1 : a.id>b.id ? 1 : 0;
const active = (l,date) => l.received<=date && (l.expires===null || date<l.expires);

test('pins the catalogue, seed and synthetic nutrient profile', () => {
  assert.equal(createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex'),d.catalogFixture.blobSha);
  assert.equal(d.seed,a.seed);
  assert.equal(d.version,1);
  assert.deepEqual(good('fish').nutrients,{kcal:1000,proteinG:200});
  assert.deepEqual(good('grain').nutrients,{kcal:3000,proteinG:100});
  for (const rows of [d.nutritionCases,d.accessCases,d.exportCases,d.negative]) assert.equal(new Set(rows.map(r=>r.id)).size,rows.length);
});

// Only aggregate actual consumed quantities; no optimization of a diet or allocation.
for (const q of d.nutritionCases) test(`nutrient witness: ${q.id}`, () => {
  const actual = {}, deficit = {}, coverageBp = {};
  for (const k of fields) {
    assert.ok(valid(q.target[k]));
    let n=0n;
    for (const [id,quantity] of Object.entries(q.consumed)) {
      assert.ok(valid(quantity));
      const g=good(id);
      assert.equal(g.category,'food');
      assert.ok(valid(g.nutrients[k]));
      n+=BigInt(quantity)*BigInt(g.nutrients[k]);
    }
    assert.ok(n<=BigInt(Number.MAX_SAFE_INTEGER));
    actual[k]=Number(n);
    deficit[k]=Math.max(0,q.target[k]-actual[k]);
    coverageBp[k]=q.target[k]===0 ? null : Number(10000n*BigInt(Math.min(q.target[k],actual[k]))/BigInt(q.target[k]));
  }
  assert.deepEqual({actual,deficit,coverageBp},q.expected);
});

// A fixed one-good ration, integer price and externally supplied budget/capacity.
// This is an arithmetic upper bound, not a household market or financial ledger.
for (const q of d.accessCases) test(`access witness: ${q.id}`, () => {
  for (const k of ['need','usable','reservedOther','capacity','price','budget','transit']) assert.ok(valid(q[k]));
  assert.ok(q.price>0 && q.reservedOther<=q.usable);
  const physical=Math.min(q.need,q.usable-q.reservedOther,q.capacity);
  const actual=Math.min(physical,Math.floor(q.budget/q.price));
  const observed={physical,actual,physicalGap:q.need-physical,incomeGap:physical-actual,spent:actual*q.price,closing:q.usable-actual};
  assert.deepEqual(observed,q.expected);
  assert.equal(observed.physicalGap+observed.incomeGap,q.need-actual);
  assert.ok(observed.closing>=q.reservedOther && observed.spent<=q.budget);
});

test('money alone cannot create a ration; compare the fixed offer witnesses', () => {
  const get=id=>d.accessCases.find(q=>q.id===id);
  const poor=get('income-only'), aid=get('aid-with-offer'), empty=get('aid-without-stock');
  assert.equal(poor.usable,aid.usable);
  assert.equal(aid.budget-poor.budget,8);
  assert.equal(aid.expected.actual-poor.expected.actual,4);
  assert.equal(empty.expected.actual,0);
  assert.equal(empty.expected.spent,0);
});

for (const q of d.exportCases) test(`export witness: ${q.id}`, () => {
  for (const k of ['stock','localNeed','localReserved','otherReserved','floor','demand','capacity']) assert.ok(valid(q[k]));
  assert.ok(q.localReserved<=q.localNeed && q.localReserved+q.otherReserved<=q.stock);
  const free=q.stock-q.localReserved-q.otherReserved;
  const unreservedNeed=Math.max(0,q.localNeed-q.localReserved);
  const exportable=Math.max(0,free-unreservedNeed-q.floor);
  const shipment=Math.min(q.demand,q.capacity,exportable);
  assert.deepEqual({free,unreservedNeed,exportable,shipment},q.expected);
});

test('export floor is not a ban on authorized local emergency consumption', () => {
  const q=d.emergency, free=q.stock-q.localReserved-q.otherReserved;
  assert.equal(Math.max(0,free-Math.max(0,q.localNeed-q.localReserved)-q.floor),q.expectedExportable);
  assert.equal(Math.min(q.localNeed,free+q.localReserved),q.expectedLocalConsumption);
  assert.equal(q.stock-q.expectedLocalConsumption,q.closing);
  assert.equal(q.otherReserved,q.remainingOtherReservation);
  assert.ok(q.closing>=q.remainingOtherReservation);
});

test('perishables: exact expiry, owner scope, FEFO order and single consumption debit', () => {
  const q=d.perishables;
  const rows=a.lots.filter(l=>l.inventoryId===q.inventoryId && l.goodId===q.goodId && l.ownerId===q.ownerId);
  const held=id=>a.reservations.flatMap(r=>r.allocations).filter(x=>x.lotId===id).reduce((n,x)=>n+x.quantity,0);
  const expired=rows.filter(l=>l.expires!==null && l.expires<=q.date);
  const order=(x,y)=>x.expires===y.expires ? compareId(x,y) : x.expires===null ? 1 : y.expires===null ? -1 : x.expires<y.expires ? -1 : 1;
  const eligible=rows.filter(l=>active(l,q.date)).sort(order);
  assert.equal(sum(rows),q.opening);
  assert.deepEqual(expired.map(l=>l.id).sort(),q.expiredIds);
  assert.equal(sum(expired),q.expiryLoss);
  assert.equal(eligible.reduce((n,l)=>n+held(l.id),0),q.reserved);
  assert.equal(sum(eligible)-q.reserved,q.free);
  assert.deepEqual(eligible.map(l=>l.id),q.order);
  assert.deepEqual([...eligible].reverse().sort(order).map(l=>l.id),q.order);
  assert.equal(new Set(q.consumption.map(l=>l.id)).size,q.consumption.length);
  let remaining=sum(q.consumption);
  for (const [i,line] of q.consumption.entries()) {
    const lot=eligible[i];
    assert.equal(line.lotId,lot.id);
    assert.equal(line.quantity,Math.min(remaining,lot.quantity-held(lot.id)));
    remaining-=line.quantity;
  }
  assert.equal(remaining,0);
  assert.equal(q.opening-q.expiryLoss-sum(q.consumption),q.closing);
  assert.equal(q.closing-q.reserved,q.closingFree);
  assert.equal(sum(a.lots.filter(l=>l.inventoryId===q.inventoryId && l.goodId===q.goodId && l.ownerId!==q.ownerId)),q.otherOwnerStock);
});

test('total loss at expiry leaves zero consumable stock and one loss cause', () => {
  const q=d.totalLoss;
  assert.equal(q.date,q.expires);
  assert.equal(active({received:'2026-01-01',expires:q.expires},q.date),false);
  assert.equal(sum(q.losses),q.opening);
  assert.equal(q.opening-sum(q.losses)-q.consumed,q.closing);
  assert.equal(q.closing,0);
  assert.equal(q.consumed,0);
  assert.equal(q.losses.filter(l=>l.id===q.repeatedReceipt).length,1);
});

// Compare each supplied supplier snapshot with a conservation equation, no dispatch engine.
for (const [i,q] of d.supplier.steps.entries()) test(`finite supplier witness: t${q.tick}`, () => {
  const before=i===0 ? {stock:d.supplier.initial,transit:0,destination:0} : d.supplier.steps[i-1].expected;
  assert.ok(q.receive<=before.transit);
  assert.equal(q.depart,Math.min(before.stock+q.produce,q.demand,q.capacity));
  const observed={stock:before.stock+q.produce-q.depart,transit:before.transit-q.receive+q.depart,destination:before.destination+q.receive};
  assert.deepEqual(observed,q.expected);
  assert.ok(Object.values(observed).every(valid));
  assert.equal(Object.values(observed).reduce((n,x)=>n+x,0),d.supplier.initial+d.supplier.steps.slice(0,i+1).reduce((n,s)=>n+s.produce,0));
});

for (const q of d.negative) test(`negative witness: ${q.id}`, () => {
  const g=good(q.goodId);
  switch(q.reason) {
    case 'quantity': assert.ok(!valid(q.quantity) || q.quantity===0); break;
    case 'unit': assert.notEqual(g.unit,q.unit); break;
    case 'reference': assert.equal(g,undefined); break;
    case 'nutrients': assert.equal(g.nutrients,null); assert.notEqual(g.category,'food'); break;
    default: assert.fail('unknown witness');
  }
});

test('nutrient product overflow despite valid quantity', () => {
  const q=d.overflow;
  assert.ok(valid(q.quantity));
  const n=BigInt(q.quantity)*BigInt(good(q.goodId).nutrients.kcal);
  assert.equal(n.toString(),q.exactKcal);
  assert.ok(n>BigInt(Number.MAX_SAFE_INTEGER));
});

test('checkpoint data preserves quantities, IDs, reservation and residual on JSON round trip', () => {
  const q=d.checkpoint, loaded=JSON.parse(JSON.stringify(q));
  assert.deepEqual(loaded,q);
  assert.equal(q.opening-sum(q.materialMovements),q.expectedStock);
  assert.equal(sum(q.lots),q.expectedStock);
  assert.equal(sum(q.lots)-sum(q.reservations),q.expectedFree);
  assert.ok(q.lossResidual>=0 && q.lossResidual<10000);
  assert.equal(new Set([...q.processedIds,...q.pendingIds]).size,q.processedIds.length+q.pendingIds.length);
  assert.throws(()=>JSON.parse('{"version":'),SyntaxError);
});

test('canonical lot comparison ignores insertion order, not amount or ordered receipts', () => {
  const q=d.checkpoint, inverted=structuredClone(q);
  inverted.lots.reverse();
  assert.notDeepEqual(inverted.lots,q.lots);
  assert.deepEqual([...inverted.lots].sort(compareId),[...q.lots].sort(compareId));
  inverted.lots[0].quantity++;
  assert.notDeepEqual([...inverted.lots].sort(compareId),[...q.lots].sort(compareId));
  assert.deepEqual(inverted.materialMovements,q.materialMovements);
});

test('double consumption is detected by the independent opening/closing oracle', () => {
  const q=d.checkpoint, broken=structuredClone(q);
  broken.materialMovements.push(structuredClone(broken.materialMovements[0]));
  assert.notEqual(new Set(broken.materialMovements.map(m=>m.id)).size,broken.materialMovements.length);
  assert.notEqual(broken.opening-sum(broken.materialMovements),broken.expectedStock);
});

test('real execution, guardado and replay remain explicitly unexercised', () => {
  assert.equal(d.pendingExecution.status,'not-exercised');
  assert.ok(d.pendingExecution.checks.length>0);
});
