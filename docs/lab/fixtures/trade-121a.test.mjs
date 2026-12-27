import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
const f = JSON.parse(readFileSync(new URL('./trade-121a.json', import.meta.url)));
const o = f.order;
const valid = x => Number.isSafeInteger(x.quantity) && x.quantity > 0 && Number.isSafeInteger(x.priceMinor) && x.priceMinor > 0 && Number.isSafeInteger(x.quantity * x.priceMinor) && x.unit === 'kg' && x.buyer !== x.seller;
test('version and order witness', () => { assert.equal(f.version, 2); assert.equal(f.seed, 121); assert.ok(valid(o)); });
test('hold preserves money and stock', () => { const h = f.held; assert.equal(h.escrow, o.quantity * o.priceMinor); assert.equal(h.buyer + h.seller + h.escrow, 110); assert.equal(h.stock, f.opening.stock); assert.equal(h.reserved, o.quantity); });
test('dispatch is not receipt', () => { const d = f.departed; assert.equal(d.stock + d.transit, f.opening.stock); assert.equal(d.destination, 0); });
for (const r of f.receipts) test(`terminal receipt ${r.id}`, () => { assert.equal(r.received + r.lost, o.quantity); assert.equal(r.paid, r.received * o.priceMinor); assert.equal(r.refund, f.held.escrow - r.paid); assert.equal(r.buyer, f.held.buyer + r.refund); assert.equal(r.seller, f.held.seller + r.paid); assert.equal(r.buyer + r.seller, 110); assert.equal(f.departed.stock + r.received + r.lost, 100); });
test('fees are distinct credits', () => { const x = f.fees; assert.equal(x.buyerOpening - x.buyerClosing, x.price + x.tariff + x.carrier); assert.equal(x.sellerCredit, x.price); assert.equal(x.treasuryCredit, x.tariff); assert.equal(x.carrierCredit, x.carrier); });
for (const [i, patch] of f.invalid.entries()) test(`invalid witness ${i}`, () => assert.equal(valid({...o, ...patch}), false));
for (const [date, expected] of [['2026-01-07',false],['2026-01-08',true],['2026-01-28',true],['2026-01-29',false]]) test(`validity ${date}`, () => assert.equal(o.from <= date && date < o.until, expected));
test('receipt keys are unique in alternative scenarios', () => assert.equal(new Set(f.receipts.map(r => r.id)).size, f.receipts.length));

// Contract witnesses only: no domain state changes, command processing or settlement API.
const m = f.multi;
function receiptWitnessesFit(rows, shipments) {
  const ids = new Set(), physical = new Set(), progress = new Map();
  const limits = new Map(shipments.map(s => [s.id, s.committed]));
  if (limits.size !== shipments.length || shipments.some(s => !Number.isSafeInteger(s.committed) || s.committed <= 0)) return false;
  if (shipments.reduce((sum, s) => sum + BigInt(s.committed), 0n) > BigInt(o.quantity)) return false;
  for (const r of rows) {
    if (!r.id || !r.physicalId || ids.has(r.id) || physical.has(r.physicalId) || !limits.has(r.shipment)) return false;
    if (![r.received, r.lost].every(v => Number.isSafeInteger(v) && v >= 0)) return false;
    const prior = progress.get(r.shipment) ?? 0n;
    const limit = BigInt(limits.get(r.shipment));
    const total = prior + BigInt(r.received) + BigInt(r.lost);
    if (prior === limit || total === prior || total > limit || r.terminal !== (total === limit)) return false;
    ids.add(r.id); physical.add(r.physicalId); progress.set(r.shipment, total);
  }
  return true;
}
test('multi-shipment receipt witnesses fit committed lines', () => {
  assert.ok(receiptWitnessesFit(m.receipts, m.shipments));
});
for (const c of m.checkpoints) test(`multi-shipment checkpoint ${c.count}`, () => {
  const rows = m.receipts.slice(0, c.count);
  const arrived = rows.reduce((sum, r) => sum + r.received, 0);
  const lost = rows.reduce((sum, r) => sum + r.lost, 0);
  const transit = o.quantity - arrived - lost;
  assert.ok(receiptWitnessesFit(rows, m.shipments));
  assert.equal(c.orderTerminal, transit === 0);
  for (const policy of ['A', 'B']) {
    const s = c[policy];
    const accepted = policy === 'A' || c.orderTerminal ? arrived : 0;
    assert.equal(s.accepted, accepted);
    assert.equal(s.paid, accepted * o.priceMinor);
    assert.equal(s.refund, c.orderTerminal ? f.held.escrow - s.paid : 0);
    assert.equal(s.escrow, f.held.escrow - s.paid - s.refund);
    assert.ok(s.escrow >= 0);
    const buyer = f.held.buyer + s.refund;
    const seller = f.held.seller + s.paid;
    assert.equal(buyer + seller + s.escrow, f.opening.buyer + f.opening.seller);
    const awaitingAcceptance = arrived - accepted;
    assert.ok(awaitingAcceptance >= 0 && transit >= 0);
    assert.equal(f.departed.stock + accepted + awaitingAcceptance + transit + lost, f.opening.stock);
  }
});
test('closing all dispatched shipments is not enough if order remains unassigned', () => {
  const shipments = [m.shipments[0]];
  const receipts = [m.receipts[0]];
  assert.ok(receiptWitnessesFit(receipts, shipments));
  assert.ok(receipts.every(r => r.terminal));
  const unresolved = o.quantity - receipts[0].received - receipts[0].lost;
  assert.equal(unresolved, 20);
  assert.equal(unresolved * o.priceMinor, 40);
});
for (const [i, x] of m.invalidReceipts.entries()) test(`invalid multi-receipt witness ${i}`, () => {
  const rows = m.receipts.map((r, index) => index === x.index ? {...r, ...x.patch} : r);
  assert.equal(receiptWitnessesFit(rows, m.shipments), false);
});
test('reject overcommitted shipments and receipts after terminal', () => {
  assert.equal(receiptWitnessesFit(m.receipts, [...m.shipments, {id:'S3',committed:1}]), false);
  assert.equal(receiptWitnessesFit([...m.receipts, {...m.receipts[0],id:'D4',physicalId:'P4'}], m.shipments), false);
});
for (const [i, x] of f.moneyLimits.entries()) test(`exact money limit ${i}`, () => {
  const q = x.quantity, p = x.priceMinor;
  const exact = Number.isSafeInteger(q) && q > 0 && Number.isSafeInteger(p) && p > 0 && BigInt(q) * BigInt(p) <= BigInt(Number.MAX_SAFE_INTEGER);
  assert.equal(exact, x.valid);
  assert.equal(valid({...o,quantity:q,priceMinor:p}), x.valid);
});
