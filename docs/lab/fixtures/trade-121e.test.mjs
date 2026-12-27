import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';

// Contract/trace witnesses; no simulation, scheduler, projection or save engine.
const read = name => JSON.parse(readFileSync(new URL(name, import.meta.url)));
const a=read('./trade-121a.json'), b=read('./trade-121b.cases.json'), c=read('./trade-121c.cases.json'), d=read('./trade-121d.cases.json');
const f=read('./trade-121e.cases.json');
const state = row => Object.fromEntries(f.columns.map((k,i)=>[k,row[i]]));
const parentState=(cols,row)=>Object.fromEntries(cols.map((k,i)=>[k,row[i]]));
const q=a.order.quantity, price=a.order.priceMinor;
const steps=Object.fromEntries(f.steps.map(s=>[s.id,s]));
const ordinal=s=>s.date+'#'+s.phase;
function balance(row) {
  assert.equal(row.length,f.columns.length); assert.ok(row.every(n=>Number.isSafeInteger(n)&&n>=0));
  const s=state(row);
  assert.equal(s.stock+s.transit+s.destination+s.lost,a.opening.stock+s.produced,'physical conservation');
  assert.equal(s.buyer+s.escrow+s.seller+s.treasury+s.carrier,a.opening.buyer+a.opening.seller,'cash conservation');
  assert.ok(s.reserved<=s.stock); return s;
}
test('parent metadata and scope',()=>{
  assert.deepEqual(f.parentVersions,[a.version,b.version,c.version,d.version]);
  for(const p of [a,b,c,d]) assert.equal(p.seed,f.seed);
  assert.equal(f.version,1); assert.equal(f.futureLab.seed,12502); assert.notEqual(f.seed,f.futureLab.seed);
  assert.equal(new Set(f.columns).size,11); assert.equal(f.columns.length,11);
  assert.equal(new Set(f.steps.map(s=>s.id)).size,f.steps.length);
  assert.deepEqual(f.steps.map(ordinal),f.steps.map(ordinal).sort());
});
test('reuse parent opening, reservation and departure witnesses',()=>{
  const initial=balance(steps.initial.open), held=balance(steps.hold.open), departed=balance(steps.dispatch.open);
  assert.deepEqual({stock:initial.stock,buyer:initial.buyer,seller:initial.seller},a.opening);
  const baseline=b.cases.find(x=>x.id==='standard');
  for(const [s,source] of [[held,baseline.held],[departed,baseline.departed]]){
    const p=parentState(b.columns,source);
    for(const k of ['stock','reserved','transit','destination','buyer','escrow','seller']) assert.equal(s[k],p[k]);
  }
  assert.equal(held.escrow,q*price); assert.equal(departed.destination,0);
});
for(const v of f.steps) test('balanced paired witness '+v.id,()=>{balance(v.open);balance(v.closed);});
test('first material divergence, not an observed engine tick',()=>{
  const v=f.steps.find(s=>s.open.some((x,i)=>x!==s.closed[i]));
  assert.ok(v);
  const fields=f.columns.filter((k,i)=>v.open[i]!==v.closed[i]);
  assert.deepEqual({date:v.date,phase:v.phase,id:v.id,fields},f.firstDivergence);
  assert.equal(v.phase,5);
});
test('closed route retains only the legitimate prior commitment',()=>{
  for(const id of ['dispatch','eta','report']) assert.deepEqual(steps[id].closed,steps.hold.closed);
  const s=state(steps.eta.closed);assert.equal(s.destination,0);assert.equal(s.seller,a.opening.seller);assert.equal(s.escrow,q*price);
});
test('open arrival agrees with terminal receipt, not free delivery',()=>{
  const s=state(steps.eta.open), p=parentState(c.columns,c.cases.find(x=>x.id==='delivery-full').after);
  for(const k of ['stock','reserved','transit','destination','lost','buyer','escrow','seller','treasury','carrier']) assert.equal(s[k],p[k]);
  assert.equal(s.seller-a.opening.seller,s.destination*price);
  assert.deepEqual(steps.report.open,steps.eta.open);
});
for(const id of f.rejectCases) test('no delivery from rejected preparation '+id,()=>{
  const v=b.cases.find(x=>x.id===id);assert.ok(v);assert.equal(v.prepare,false);assert.equal(v.departed,undefined);
  const s=parentState(b.columns,v.held);
  assert.equal(s.transit,0);assert.equal(s.destination,0);assert.equal(s.reserved,0);assert.equal(s.escrow,0);assert.equal(s.orders,0);
});
test('commercial right does not transfer territorial control or sovereignty',()=>{
  assert.notEqual(f.territory.before.sovereign,f.territory.before.rightHolder);
  assert.equal(f.territory.before.purpose,'commercial'); assert.deepEqual(f.territory.after,f.territory.before);
});
for(let i=0;i<f.continuation.length;i++) test('continuation '+f.continuation[i].id,()=>{
  const v=f.continuation[i], prior=i?f.continuation[i-1]:steps.report;
  const s=balance(prior.after??prior.open), t=balance(v.after);
  assert.ok(ordinal(prior)<ordinal(v)); assert.equal(f.continuationContract.price,price);
  assert.ok(f.continuationContract.from<=v.date&&v.date<f.continuationContract.until);
  const delta=Object.fromEntries(f.columns.map(k=>[k,0]));
  if(v.id==='production') {assert.equal(v.phase,3); assert.ok(f.continuationContract.productionRef);delta.stock=v.amount;delta.produced=v.amount;}
  else if(v.id==='hold-second'){assert.equal(v.phase,4);assert.ok(s.buyer>=v.amount*price&&s.stock-s.reserved>=v.amount);delta.reserved=v.amount;delta.buyer=-v.amount*price;delta.escrow=v.amount*price;}
  else if(v.id==='dispatch-second'){assert.equal(v.phase,5);assert.equal(s.reserved,v.amount);delta.stock=-v.amount;delta.reserved=-v.amount;delta.transit=v.amount;}
  else if(v.id==='receive-second'){assert.equal(v.phase,2);assert.equal(s.transit,v.amount);assert.equal(s.escrow,v.amount*price);delta.transit=-v.amount;delta.destination=v.amount;delta.escrow=-v.amount*price;delta.seller=v.amount*price;}
  else {assert.equal(v.id,'reject-third');assert.equal(v.phase,4);assert.ok(s.buyer<v.amount*price);}
  for(const k of f.columns) assert.equal(t[k]-s[k],delta[k],k);
});
test('finite supplier and replenishment totals',()=>{
  const t=state(f.continuation.at(-1).after);
  assert.equal(t.stock,70);assert.equal(t.destination,50);assert.equal(t.produced,20);assert.equal(t.buyer,0);
  assert.equal(new Set([a.order.id,...f.continuationContract.orders]).size,3);
  assert.equal(t.stock+t.destination,a.opening.stock+t.produced);
  // Reuse the independent scarcity case rather than assume production creates unlimited stock.
  assert.equal(d.recurring.periods[1].accepted,0);assert.equal(d.recurring.periods[1].production,0);
});
for(const p of f.checkpoints) test('save checkpoint witness '+p.id,()=>{
  assert.deepEqual(p.state,steps[p.step].open);balance(p.state);
  assert.deepEqual(p.expectedFinal,steps.eta.open);
  assert.equal(p.refs.order,a.order.id);for(const k of ['reservation','hold','booking']) assert.ok(p.refs[k]);
  assert.equal(new Set([...p.pending,...p.processed]).size,p.pending.length+p.processed.length);
  if(p.id==='held'){assert.equal(p.refs.shipment,null);assert.deepEqual(p.pending,['depart:O1']);assert.deepEqual(p.processed,[]);}
  else if(p.id==='transit'){assert.equal(p.refs.shipment,'S1');assert.deepEqual(p.pending,['receive:S1']);assert.deepEqual(p.processed,['depart:O1']);}
  else {assert.equal(p.id,'received');assert.equal(p.refs.shipment,'S1');assert.deepEqual(p.pending,[]);assert.deepEqual(p.processed,['depart:O1','receive:S1','physical:P1','settle:D1']);}
  // Serialization of test data only, not SaveEnvelope or actual replay.
  assert.deepEqual(JSON.parse(JSON.stringify(p)),p);
});
for(const r of f.repeats) test('no second settlement '+r.id,()=>{
  assert.equal(r.physical,'P1');assert.equal(r.newMovements,0);balance(r.after);assert.deepEqual(r.after,steps.eta.open);
});
for(const r of f.supplyHandoff) test('supply receipt '+r.id,()=>{
  assert.equal(r.fixtureGood,a.order.good);assert.equal(r.catalogGood,null);assert.equal(r.version,a.order.catalogVersion);assert.equal(r.unit,a.order.unit);assert.equal(r.currency,a.order.currency);
  assert.ok([r.sent,r.accepted,r.lost,r.goodsCost,r.tariff,r.transport,r.total].every(n=>Number.isSafeInteger(n)&&n>=0));
  assert.equal(r.goodsCost,r.accepted*price);assert.equal(r.total,r.goodsCost+r.tariff+r.transport);
  if(r.status==='received'){assert.ok(r.physical&&r.receipt);assert.equal(r.sent,r.accepted+r.lost);}
  else {assert.equal(r.status,'in-transit');assert.equal(r.physical,null);assert.equal(r.receipt,null);assert.equal(r.accepted,0);assert.equal(r.total,0);}
  if(r.id==='net-loss'){const x=a.receipts.find(v=>v.lost===5);assert.equal(r.accepted,x.received);assert.equal(r.goodsCost,x.paid);}
  if(r.id==='fees'){assert.equal(r.tariff,a.fees.tariff);assert.equal(r.transport,a.fees.carrier);assert.equal(r.total,a.fees.buyerOpening-a.fees.buyerClosing);}
});
test('catalog names are not an approved conversion',()=>{
  assert.equal(f.catalogHandoff.fixtureGood,a.order.good);assert.equal(f.catalogHandoff.candidateGood,'grain');assert.equal(f.catalogHandoff.approvedMapping,null);assert.equal(f.catalogHandoff.barterWoodMapping,null);
});
for(const v of f.viewCases) test('authorized view witness '+v.id,()=>{
  for(const s of [v.open,v.closed]) assert.deepEqual(Object.keys(s).sort(),['knownStatus','lastReport','orderRef']);
  if(v.id==='before-report'){assert.ok(v.date<steps.report.date);assert.deepEqual(v.open,v.closed);assert.equal(v.open.lastReport,null);}
  else {assert.equal(v.date,steps.report.date);assert.ok(v.open.lastReport&&v.closed.lastReport);assert.equal(v.open.knownStatus,'received');assert.equal(v.closed.knownStatus,'waiting');}
});
for(const v of f.information) test('information permission '+v.id,()=>assert.equal(v.activeAtSend&&v.allowed.includes(v.topic)&&v.received,v.expectedVisible));
test('no integration or gate claims from data witnesses',()=>{
  assert.equal(f.evidence.fixtureAssertions,'executed-separately');assert.equal(f.evidence.motorIntegration,'blocked');
  for(const k of ['saveReplay','android','marketMedieval']) assert.equal(f.evidence[k],'not-executed');assert.equal(f.evidence.gateApproval,false);
});
