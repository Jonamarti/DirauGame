import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';

// Supplemental oracles on the unchanged five parent banks, not a domain API.
const read = name => JSON.parse(readFileSync(new URL(name, import.meta.url)));
const a=read('./trade-121a.json'), b=read('./trade-121b.cases.json'), c=read('./trade-121c.cases.json');
const d=read('./trade-121d.cases.json'), e=read('./trade-121e.cases.json'), f=read('./trade-121-audit.cases.json');
const nn=n=>Number.isSafeInteger(n)&&n>=0;
const pos=n=>nn(n)&&n>0;
const same=(x,y)=>JSON.stringify(x)===JSON.stringify(y);
const byId=(rows,id)=>rows.find(x=>x.id===id);
const q=a.order.quantity,p=a.order.priceMinor;
const first=byId(f.trips,'first'), second=byId(f.trips,'second');
const day=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&s.slice(0,4)!=='0000'&&Number.isFinite(Date.parse(s))&&new Date(Date.parse(s)).toISOString().slice(0,10)===s?Date.parse(s)/86400000:NaN;
const tripFits=t=>!!t&&['order','shipment','leg','execution','line','booking','destination'].every(k=>typeof t[k]==='string'&&t[k].length>0)&&pos(t.profileVersion)&&pos(t.sent)&&pos(t.durationDays)&&Number.isFinite(day(t.depart))&&day(t.eta)===day(t.depart)+t.durationDays&&day(t.arrival)>=day(t.eta);
const fields=['leg','execution','line','booking','profileVersion','destination'];
const link=t=>Object.fromEntries(fields.map(k=>[k,t[k]]));
const linkFits=(candidate,t)=>fields.every(k=>candidate[k]===t[k]);

test('audit metadata and independent trip facts',()=>{
  assert.deepEqual(f.parentVersions,[a.version,b.version,c.version,d.version,e.version]);
  assert.equal(f.version,1); for(const v of [a,b,c,d,e]) assert.equal(v.seed,f.seed);
  assert.equal(new Set(f.trips.map(t=>t.id)).size,f.trips.length);
  assert.equal(new Set(f.trips.map(t=>t.execution)).size,f.trips.length);
  assert.ok(f.trips.every(tripFits));
  assert.equal(first.order,a.order.id);assert.equal(first.sent,q);
  assert.equal(first.order,f.commitment.order);assert.equal(first.booking,f.commitment.booking);assert.equal(first.shipment,f.commitment.shipment);
  assert.equal(second.order,e.continuationContract.orders[0]);
  assert.equal(f.fullReceipt.trip,first.id);assert.equal(f.fullReceipt.accepted+f.fullReceipt.lost,first.sent);
});
// C1: conservation alone does not exclude negative or unrepresentable values.
function terminalFits(r){
  if(![r.received,r.lost,r.paid,r.refund,r.buyer,r.seller].every(nn)||!pos(q)||!pos(p)||!nn(a.held.escrow))return false;
  const B=BigInt; return B(r.received)+B(r.lost)===B(q)&&B(r.paid)===B(r.received)*B(p)&&B(r.paid)+B(r.refund)===B(a.held.escrow)&&B(r.buyer)===B(a.held.buyer)+B(r.refund)&&B(r.seller)===B(a.held.seller)+B(r.paid);
}
for(const r of a.receipts)test('C1 terminal domain '+r.id,()=>assert.ok(terminalFits(r)));
for(const x of f.terminalBounds)test('C1 boundary '+x.id,()=>assert.equal(terminalFits({...byId(a.receipts,'R3'),...x.patch}),x.valid));
// C2: validate the supplied resource snapshot, not an invented fleet or scheduler.
function capacityFits(x){
  return [x.capacityG,x.occupiedG,x.stock,x.buyer,x.localNeed,x.localReserved,x.otherReserved,x.floor].every(nn)&&pos(x.loadGPerKg)&&x.occupiedG<=x.capacityG&&BigInt(x.localReserved)+BigInt(x.otherReserved)<=BigInt(x.stock)&&pos(q)&&BigInt(q)*BigInt(x.loadGPerKg)<=BigInt(Number.MAX_SAFE_INTEGER);
}
const profile=patch=>({...a.opening,...b.profile,...patch});
for(const v of b.cases)test('C2 resource domain '+v.id,()=>{
  const x=profile(v.patch);assert.ok(capacityFits(x));
  if(v.prepare)assert.ok(BigInt(x.capacityG)-BigInt(x.occupiedG)>=BigInt(q)*BigInt(x.loadGPerKg));
});
for(const v of f.capacityBounds)test('C2 boundary '+v.id,()=>assert.equal(capacityFits(profile(v.patch)),v.valid));
// C3: compare to an independently supplied physical fact/actual departure, not receipt.eta.
function receiptFits(r,t,fact){
  return tripFits(t)&&fact.trip===t.id&&pos(fact.accepted)&&nn(fact.lost)&&BigInt(fact.accepted)+BigInt(fact.lost)===BigInt(t.sent)&&r.id===fact.id&&r.physicalId===fact.physicalId&&r.order===t.order&&r.shipment===t.shipment&&r.good===a.order.good&&r.unit===a.order.unit&&r.catalogVersion===a.order.catalogVersion&&r.quantity===fact.accepted&&r.date===t.arrival&&r.eta===t.eta&&r.phase===2;
}
test('C3 parent receipt matches authoritative fact',()=>assert.ok(receiptFits(c.receipt,first,f.fullReceipt)));
for(const x of c.invalidReceipts)test('C3 parent invalid '+x.id,()=>assert.equal(receiptFits({...c.receipt,...x.patch},first,f.fullReceipt),false));
for(const x of f.receiptBounds)test('C3 boundary '+x.id,()=>assert.equal(receiptFits({...c.receipt,...x.patch},first,f.fullReceipt),x.valid));
test('C3 accredited delay is allowed, early or invalid fact is not',()=>{
  const late={...first,arrival:'2026-01-16'};
  assert.ok(receiptFits({...c.receipt,date:late.arrival},late,f.fullReceipt));
  for(const arrival of ['2026-01-14','2026-02-30','invalid'])assert.equal(tripFits({...first,arrival}),false);
  assert.equal(tripFits({...first,depart:'2026-01-09'}),false);
});
// This extra link is a synthetic witness for the missing fields of the legacy receipt.
for(const x of f.transportLinkBounds)test('C3 execution link '+x.id,()=>assert.equal(linkFits({...link(first),...x.patch},first),x.valid));
// C4: exact repeat must preserve the prior settled snapshot, not trust the stage label alone.
function repeatFits(prior,retry){return prior?.stage==='settled'&&retry?.stage===prior.stage&&same(prior.after,retry.after);}
const confirmed=byId(d.barter.cases,f.barterConfirmation.id), retried=byId(d.barter.cases,f.barterConfirmation.retryId);
test('C4 confirmation replay preserves the prior result',()=>{
  assert.ok(repeatFits(confirmed,retried));assert.equal(f.barterConfirmation.newMovementsOnRetry,0);
  assert.equal(new Set(f.barterConfirmation.physicalFacts).size,2);assert.ok(f.barterConfirmation.receiptId);
});
test('C4 return cannot masquerade as repeat',()=>assert.equal(repeatFits(confirmed,{...byId(d.barter.cases,'return-wood'),id:retried.id}),false));
// C5: temporal reconciliation, not merely relative order of snapshots.
function traceFits(t,depart,arrive){return tripFits(t)&&depart?.phase===5&&depart.date===t.depart&&arrive?.phase===2&&arrive.date===t.arrival;}
for(const [t,dep,arr] of [[first,byId(e.steps,'dispatch'),byId(e.steps,'eta')],[second,byId(e.continuation,'dispatch-second'),byId(e.continuation,'receive-second')]]){
  test('C5 actual leg dates '+t.id,()=>assert.ok(traceFits(t,dep,arr)));
  test('C5 reject premature arrival '+t.id,()=>assert.equal(traceFits(t,dep,{...arr,date:t.depart}),false));
}
// C6/C7: handoff alternatives are independent worlds, not additional receipts in the same world.
function handoffFits(r,fact,t){
  if(!r||!fact||!tripFits(t)||fact.trip!==t.id||r.id!==fact.id||r.order!==t.order||r.sent!==t.sent||r.physical!==fact.physical||r.receipt!==fact.receipt||r.status!==fact.status||r.accepted!==fact.accepted||r.lost!==fact.lost||r.tariff!==fact.tariff||r.transport!==fact.transport)return false;
  return r.status==='received'?r.date===t.arrival&&nn(r.accepted)&&nn(r.lost)&&BigInt(r.accepted)+BigInt(r.lost)===BigInt(t.sent):r.status==='in-transit'&&r.date===t.depart&&r.physical===null&&r.receipt===null&&r.accepted===0&&r.lost===0;
}
for(const fact of f.supplyFacts){
  const r=byId(e.supplyHandoff,fact.id), t=byId(f.trips,fact.trip);
  test('C6 C7 handoff provenance '+fact.id,()=>assert.ok(handoffFits(r,fact,t)));
  test('C6 wrong order '+fact.id,()=>assert.equal(handoffFits({...r,order:'O-other'},fact,t),false));
  test('C7 date before departure '+fact.id,()=>assert.equal(handoffFits({...r,date:'2026-01-07'},fact,t),false));
  if(fact.status==='received')test('C6 wrong physical fact '+fact.id,()=>assert.equal(handoffFits({...r,physical:'P-other'},fact,t),false));
}
// C8: equality of worlds is necessary but does not make an invented status known.
function viewFits(v){
  const t=f.reports;if(!Number.isFinite(day(v.date))||v.date<t.admissionDate)return false;
  const keys=['knownStatus','lastReport','orderRef'];
  for(const world of ['open','closed']){
    const s=v[world];if(!s||!same(Object.keys(s).sort(),keys)||s.orderRef!==t.orderRef)return false;
    if(v.date<t.receivedDate){if(s.lastReport!==null||s.knownStatus!==t.admissionStatus)return false;}
    else if(s.lastReport!==t[world].lastReport||s.knownStatus!==t[world].knownStatus)return false;
  }
  return true;
}
for(const v of e.viewCases)test('C8 authorized state '+v.id,()=>assert.ok(viewFits(v)));
test('C8 reject invented equal delivery status before report',()=>{
  const v=byId(e.viewCases,'before-report');assert.equal(viewFits({...v,open:{...v.open,knownStatus:'received'},closed:{...v.closed,knownStatus:'received'}}),false);
});
test('C8 reject unauthorized report identity',()=>{
  const v=byId(e.viewCases,'after-report');assert.equal(viewFits({...v,open:{...v.open,lastReport:'REPORT2'}}),false);
});
// C9: the same obligation/booking/reservation survives by reference, not as renewed balances.
function refsFit(checkpoint){
  const expected={...f.commitment,shipment:checkpoint.id==='held'?null:f.commitment.shipment};
  return ['held','transit','received'].includes(checkpoint.id)&&same(Object.keys(checkpoint.refs).sort(),Object.keys(expected).sort())&&Object.keys(expected).every(k=>checkpoint.refs[k]===expected[k]);
}
for(const v of e.checkpoints)test('C9 commitment identity '+v.id,()=>assert.ok(refsFit(v)));
for(const key of ['order','reservation','hold','booking','shipment'])test('C9 changed reference '+key,()=>{
  const v=byId(e.checkpoints,'transit');assert.equal(refsFit({...v,refs:{...v.refs,[key]:'other'}}),false);
});
