import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';

// Snapshot witnesses only; no command handler, ledger or simulation.
const read = name => JSON.parse(readFileSync(new URL(name, import.meta.url)));
const a = read('./trade-121a.json');
const b = read('./trade-121b.cases.json');
const f = read('./trade-121c.cases.json');
const standard = b.cases.find(c => c.id === 'standard');
const parentState = row => Object.fromEntries(b.columns.map((k,i) => [k,row[i]]));
const state = row => Object.fromEntries(f.columns.map((k,i) => [k,row[i]]));
const row = s => f.columns.map(k => s[k]);
const held = {...parentState(standard.held),lost:0,treasury:0,carrier:0};
const departed = {...parentState(standard.departed),lost:0,treasury:0,carrier:0};
const before = {held,departed,loss5:{...departed,transit:25,lost:5},loss30:{...departed,transit:0,lost:30}};
const q = a.order.quantity, p = a.order.priceMinor;
function balance(s, buyerOpening = a.opening.buyer) {
  assert.ok(f.columns.every(k => Number.isSafeInteger(s[k]) && s[k]>=0));
  assert.equal(s.stock+s.transit+s.destination+s.lost,a.opening.stock,'physical conservation');
  assert.equal(s.buyer+s.escrow+s.seller+s.treasury+s.carrier,buyerOpening+a.opening.seller,'cash conservation');
  assert.ok(s.reserved<=s.stock);
}
test('parent witnesses and schema', () => {
  assert.deepEqual(f.parentVersions,{a:a.version,b:b.version});
  assert.equal(f.seed,a.seed); assert.equal(f.seed,b.seed); assert.equal(f.version,1);
  assert.equal(new Set(f.columns).size,11); assert.equal(f.columns.length,11);
  assert.equal(new Set(f.cases.map(c=>c.id)).size,f.cases.length);
  assert.equal(held.escrow,q*p); assert.equal(departed.transit,q);
});
for (const c of f.cases) test(c.id, () => {
  const s=before[c.before], t=state(c.after);
  assert.equal(c.after.length,f.columns.length); balance(s); balance(t);
  assert.equal(t.lost,s.lost,'confirmed loss cannot be undone');
  assert.equal(t.treasury,0); assert.equal(t.carrier,0);
  if(c.action==='wait'||c.action==='dispute') {
    assert.deepEqual(c.after,row(s),'no partial transfer on blocked or failed settlement');
    if(c.action==='dispute') assert.ok(['inventory','ledger','receipt'].includes(c.failedGuard));
    return;
  }
  assert.equal(t.escrow,0); assert.equal(t.reserved,0); assert.equal(t.bookedG,0);
  assert.equal(t.transit,0);
  if(c.action==='receive') {
    assert.equal(c.quantity,s.transit); assert.equal(t.destination-s.destination,c.quantity);
    assert.equal(t.stock,s.stock); assert.equal(t.seller-s.seller,c.quantity*p,'pay accepted units only');
    assert.equal(t.buyer-s.buyer,s.escrow-c.quantity*p);
    const ref=a.receipts.find(r=>r.received===c.quantity&&r.lost===t.lost);
    assert.ok(ref); assert.equal(t.buyer,ref.buyer); assert.equal(t.seller,ref.seller);
  } else {
    assert.ok(['cancel','return','resolve-loss'].includes(c.action));
    if(c.action==='cancel') {assert.equal(c.before,'held');assert.equal(c.quantity,0);}
    else if(c.action==='return') assert.equal(c.quantity,s.transit);
    else {assert.equal(c.quantity,0);assert.equal(s.transit,0);}
    assert.equal(t.stock,s.stock+(c.action==='return'?c.quantity:0),'only net returned cargo restores stock');
    assert.equal(t.destination,0);assert.equal(t.seller,s.seller);
    assert.equal(t.buyer-s.buyer,s.escrow);
  }
});
for(const x of f.fees.funding) test('fee funding '+x.buyer,()=>{
  const cost=q*p+f.fees.tariff+f.fees.transport;
  assert.equal(cost,70);assert.equal(x.authorized,x.buyer>=cost);
  const t=state(x.after);balance(t,x.buyer);
  assert.deepEqual(x.after,x.authorized?[100,q,30000,0,0,0,x.buyer-cost,cost,10,0,0]:[100,0,0,0,0,0,x.buyer,0,10,0,0]);
});
test('fee dispatch holds funds without early credit',()=>{
  const s=state(f.fees.funding.find(x=>x.buyer===100).after),t=state(f.fees.departed);
  balance(s);balance(t);assert.equal(t.stock,s.stock-q);assert.equal(t.transit,q);assert.equal(t.reserved,0);assert.equal(t.bookedG,s.bookedG);
  for(const k of ['buyer','escrow','seller','treasury','carrier','destination','lost']) assert.equal(t[k],s[k]);
});
test('fee settlement separates private and public accounts',()=>{
  const s=state(f.fees.departed),t=state(f.fees.received);balance(s);balance(t);
  assert.equal(t.destination,q);assert.equal(t.transit,0);assert.equal(t.stock,s.stock);
  assert.equal(t.escrow,0);assert.equal(t.reserved,0);assert.equal(t.bookedG,0);
  assert.equal(t.seller-s.seller,q*p);assert.equal(t.treasury-s.treasury,f.fees.tariff);assert.equal(t.carrier-s.carrier,f.fees.transport);
  assert.equal(t.buyer,a.fees.buyerClosing);assert.equal(a.opening.buyer-t.buyer,a.fees.price+a.fees.tariff+a.fees.carrier);
  assert.equal(t.treasury,a.fees.treasuryCredit);
});
const receiptFits = (r,s) => !!r.id&&!!r.physicalId&&r.order===a.order.id&&r.shipment==='S1'&&r.good===a.order.good&&r.unit===a.order.unit&&r.catalogVersion===a.order.catalogVersion&&Number.isSafeInteger(r.quantity)&&r.quantity>0&&r.quantity<=s.transit&&r.date>=r.eta&&r.phase===2;
test('receipt at ETA in phase two',()=>assert.ok(receiptFits(f.receipt,departed)));
test('net receipt boundary after loss',()=>{
  assert.ok(receiptFits({...f.receipt,quantity:25},before.loss5));
  assert.equal(receiptFits({...f.receipt,quantity:26},before.loss5),false);
  assert.equal(receiptFits(f.receipt,before.loss30),false);
});
for(const x of f.invalidReceipts) test('invalid receipt '+x.id,()=>assert.equal(receiptFits({...f.receipt,...x.patch},departed),false));
for(const r of f.replays) test(r.id,()=>{
  const c=f.cases.find(c=>c.id===r.case); assert.ok(c);
  const result={same:'prior-receipt',conflict:'conflict',alias:'conflict',closure:'no-settlement'}[r.kind];
  assert.equal(r.result,result);assert.equal(r.newMovements,0);
  assert.deepEqual(r.after,c.after,'no second material or monetary movement');balance(state(r.after));
});
