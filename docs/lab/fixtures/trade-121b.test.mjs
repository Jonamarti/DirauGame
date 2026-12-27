import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';

// Data witnesses, not a command handler or a second ledger.
const read = name => JSON.parse(readFileSync(new URL(name, import.meta.url)));
const a = read('./trade-121a.json');
const f = read('./trade-121b.cases.json');
const q = a.order.quantity;
const price = a.order.priceMinor;
const amount = q * price;
const input = patch => ({...a.opening, ...f.profile, ...patch});
const state = row => Object.fromEntries(f.columns.map((key, i) => [key, row[i]]));
const known = x => x.contact && x.authority && x.access === 'allowed' && x.routeKnown && a.order.from <= x.date && x.date < a.order.until;
const exportable = x => Math.max(0, x.stock - x.localReserved - x.otherReserved - Math.max(0, x.localNeed - x.localReserved) - x.floor);
const material = x => x.materialAccess && x.materialRoute && x.usableLot && exportable(x) >= q && x.buyer >= amount && x.capacityG - x.occupiedG >= q * x.loadGPerKg;

function checkBalance(s, x) {
  assert.ok(Object.values(s).every(n => Number.isSafeInteger(n) && n >= 0));
  assert.equal(s.stock + s.transit + s.destination, x.stock);
  assert.equal(s.buyer + s.escrow + s.seller, x.buyer + x.seller);
  assert.equal(s.seller, x.seller, 'no payment on dispatch');
  assert.equal(s.destination, 0, 'no goods before receipt');
  assert.ok(s.reserved + x.localReserved + x.otherReserved <= s.stock);
  assert.ok(s.bookedG + x.occupiedG <= x.capacityG);
}

test('parent fixture, units and schema', () => {
  assert.equal(a.version, f.parentFixtureVersion);
  assert.equal(a.seed, f.seed);
  assert.equal(f.version, 1);
  assert.equal(a.order.unit, 'kg');
  assert.equal(f.profile.loadGPerKg, 1000);
  assert.equal(new Set(f.cases.map(c => c.id)).size, f.cases.length);
  assert.equal(new Set(f.columns).size, f.columns.length);
});
for (const c of f.cases) test(c.id, () => {
  const x = input(c.patch);
  assert.equal(known(x), c.admit);
  assert.equal(known(x) && material(x), c.prepare);
  assert.equal(c.held.length, f.columns.length);
  const h = state(c.held);
  checkBalance(h, x);
  assert.equal(h.stock, x.stock, 'reservation is not withdrawal');
  assert.equal(h.transit, 0);
  if (!c.prepare) {
    assert.deepEqual(c.held, [x.stock,0,0,0,0,x.buyer,0,x.seller,0], 'no orphan reservations or funds');
    assert.equal(c.departed, undefined);
    return;
  }
  assert.deepEqual(c.held, [x.stock,q,q*x.loadGPerKg,0,0,x.buyer-amount,amount,x.seller,1]);
  assert.equal(c.departed.length, f.columns.length);
  const d = state(c.departed);
  checkBalance(d, x);
  assert.deepEqual(c.departed, [x.stock-q,0,q*x.loadGPerKg,q,0,x.buyer-amount,amount,x.seller,1]);
});

test('baseline uses 121a without duplicating money or stock', () => {
  const c = f.cases.find(x => x.id === 'standard');
  const h = state(c.held), d = state(c.departed);
  assert.deepEqual({buyer:h.buyer,seller:h.seller,escrow:h.escrow,stock:h.stock,reserved:h.reserved}, a.held);
  assert.deepEqual({stock:d.stock,transit:d.transit,destination:d.destination}, a.departed);
});
test('same known view before any authorized material report', () => {
  const open = f.cases.find(x => x.id === 'standard');
  const blocked = f.cases.find(x => x.id === 'hidden-blockade');
  const view = x => [x.contact,x.authority,x.access,x.routeKnown,x.date];
  assert.deepEqual(view(input(open.patch)), view(input(blocked.patch)));
  assert.equal(open.admit, blocked.admit);
  assert.notEqual(open.prepare, blocked.prepare);
});
for (const c of f.dispatchRecheck) test(c.id, () => {
  const x = input(c.patch);
  const original = f.cases.find(y => y.id === 'standard').held;
  assert.equal(known(x), true);
  assert.equal(material(x), false);
  // Previously committed holds remain referenced until a separate resolution.
  assert.deepEqual(c.after, original);
  checkBalance(state(c.after), x);
});
for (const r of f.retry) test(r.id, () => {
  assert.equal(r.result, r.samePayload ? 'prior-receipt' : 'conflict');
  assert.deepEqual(r.after, f.cases.find(c => c.id === 'standard').held);
});
test('partial quantity needs explicit contractual authority', () => {
  const p = f.partialAlternative;
  const max = Math.min(p.requested, p.exportable, Math.floor(p.capacityG / f.profile.loadGPerKg), Math.floor(p.buyer / price));
  assert.equal(max, 20);
  assert.deepEqual(p.exact, {quantity:0,hold:0});
  assert.deepEqual(p.explicitPartial, {quantity:max,hold:max*price});
});
