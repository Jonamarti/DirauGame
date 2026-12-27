// Preflight only: check declared snapshots and counterexamples, not a ledger implementation.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
const read = file => readFileSync(new URL(file,import.meta.url));
const bytes = read('./inventory-119a.json');
const a = JSON.parse(bytes), b = JSON.parse(read('./inventory-119b.cases.json'));
const s = b.snapshots;
const materialKeys = ['stock','reserved','transit','destination'];
const good = id => a.goods.find(g => g.id === id);
const physical = row => row.stock + row.transit + row.destination;

test('pins the existing catalogue and fixture version', () => {
  assert.equal(createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex'),b.catalogFixture.blobSha);
  assert.equal(b.seed,a.seed);
  assert.equal(b.version,1);
  assert.equal(good(b.scope.goodId).unit,b.scope.unit);
  assert.ok(a.inventories.some(i => i.id === b.scope.inventoryId));
  assert.ok(a.externalRefs.operators.includes(b.scope.ownerId));
});

test('all declared snapshots reconcile stock, free and physical custody', () => {
  for (const [id,row] of Object.entries(s)) {
    for (const q of Object.values(row)) assert.ok(Number.isSafeInteger(q) && q >= 0,id);
    assert.ok(row.reserved <= row.stock,id);
    assert.equal(row.free,row.stock-row.reserved,id);
    assert.equal(physical(row),100,id);
  }
});

// Compare independent expected before/after records; no command is applied.
for (const c of b.positive) test(`postcondition: ${c.id}`, () => {
  const before = s[c.before], after = s[c.after];
  for (const k of materialKeys) assert.equal(after[k]-before[k],c.delta[k],k);
  if (c.id === 'reserve-30') assert.equal(after.reserved,b.reservation.quantity);
  if (c.id === 'repeat-R') assert.deepEqual(after,before);
  if (c.id === 'reserve-exact-free') assert.equal(after.free,0);
  if (c.id === 'withdraw-R') assert.equal(after.transit,b.reservation.quantity);
  if (c.id === 'release-R') assert.equal(after.stock,before.stock);
});

// Each invalid input has a concrete witness, not a runtime rejection receipt.
for (const c of b.negative) test(`negative witness: ${c.id}`, () => {
  switch(c.reason) {
    case 'insufficient-free': assert.ok(c.quantity > s.held.free); break;
    case 'insufficient-reservation': assert.equal(c.reservationId,b.reservation.id); assert.ok(c.quantity > b.reservation.quantity); break;
    case 'invalid-quantity': assert.ok(!Number.isSafeInteger(c.quantity) || c.quantity <= 0); break;
    case 'unit-mismatch': assert.notEqual(c.unit,good(b.scope.goodId).unit); break;
    case 'expired-lot': {
      const lot = a.lots.find(l => l.id === c.lotId);
      assert.equal(lot.goodId,c.goodId); assert.equal(lot.ownerId,b.scope.ownerId);
      assert.ok(lot.quantity >= c.quantity && lot.expires !== null && lot.expires <= b.date); break;
    }
    case 'owner-mismatch': {
      const lot = a.lots.find(l => l.id === c.lotId);
      assert.equal(lot.goodId,c.goodId); assert.notEqual(lot.ownerId,b.scope.ownerId);
      assert.ok(lot.quantity >= c.quantity && b.date < lot.expires); break;
    }
    default: assert.fail('unknown test witness');
  }
});

test('same command ID/payload vs conflicting payload are distinct input cases', () => {
  const q = b.identity;
  assert.deepEqual(q.repeat,q.original);
  assert.equal(q.original.id,b.reservation.commandId);
  assert.equal(q.original.id,q.conflict.id);
  assert.notDeepEqual(q.original,q.conflict);
  assert.equal(q.expectedReceiptRef,b.reservation.receiptRef);
  assert.equal(q.expectedMaterialEffects,1);
});

test('separate ledger balance follows declared phases and never double counts a departure', () => {
  const q = b.balance;
  let stock = q.opening;
  assert.equal(new Set(q.flows.map(f => f.id)).size,q.flows.length);
  assert.deepEqual(q.flows.map(f => f.phase),[3,5,6]);
  for (const [i,f] of q.flows.entries()) {
    stock += f.produced-f.consumed-f.departed;
    assert.equal(stock,q.expectedAfterEach[i]); assert.ok(stock >= 0);
  }
  assert.equal(stock,q.closing);
  assert.equal(q.transit,q.flows.reduce((n,f)=>n+f.departed,0));
  assert.equal(q.destination,0);
  assert.equal(q.closing+q.transit+q.destination,q.opening+20-30);
});

test('shipment handoff preserves provenance and title; receipt is later than departure', () => {
  const q = b.handoff;
  assert.equal(q.line.sourceLotId,q.lot.id);
  for (const k of ['goodId','unit','catalogVersion','ownerId','originDate','expires']) assert.equal(q.line[k],q.lot[k],k);
  assert.equal(q.line.quantity,s.dispatched.transit);
  assert.equal(q.line.quantity,s.received.destination);
  assert.equal(s.dispatched.destination,0);
  assert.equal(s.received.transit,0);
  assert.ok(q.arrivalTick > q.departureTick);
  assert.equal(new Set([q.custodyBefore,q.custodyDuring,q.custodyAfter]).size,3);
});

test('multi-good atomic rejection oracle: feasible first line and infeasible second line', () => {
  const q = b.atomic;
  for (const l of q.lines) assert.equal(l.unit,good(l.goodId).unit);
  const feasibility = q.lines.map(l => {
    const row = q.before[l.goodId];
    return l.quantity <= (l.reservationId === b.reservation.id ? row.reserved : row.stock-row.reserved);
  });
  assert.deepEqual(feasibility,q.expectedLineFeasible);
  assert.ok(feasibility.includes(false) && feasibility.includes(true));
  assert.deepEqual(q.expectedAfter,q.before);
  // Deliberately corrupt the expected postcondition to witness the partial-debit fault.
  const broken = structuredClone(q.expectedAfter);
  broken.grain.stock -= q.lines[0].quantity;
  assert.throws(()=>assert.deepEqual(broken,q.before),{name:'AssertionError'});
});

test('receipt overflow can arise from individually valid quantities', () => {
  const q = b.overflow;
  assert.ok(Number.isSafeInteger(q.stock) && Number.isSafeInteger(q.receive));
  const exact = BigInt(q.stock)+BigInt(q.receive);
  assert.equal(exact.toString(),q.exactSum);
  assert.ok(exact > BigInt(Number.MAX_SAFE_INTEGER));
  assert.equal(q.expected,'reject');
});

test('runtime checks remain explicitly unexercised', () => {
  assert.equal(b.pendingExecution.status,'not-exercised');
  assert.ok(b.pendingExecution.checks.length > 0);
});
