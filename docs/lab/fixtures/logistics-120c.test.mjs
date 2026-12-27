import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { test } from 'node:test';
const read = name => JSON.parse(readFileSync(new URL(name, import.meta.url)));
const f=read('./logistics-120c.cases.json');
const a=read('./logistics-120a.json');
const b=read('./logistics-120b.cases.json');
const v2=read('./logistics-120a.capacity-v2.json');
const goods=new Map(a.goods.map(g=>[g.id,g]));
const nat=n=>Number.isSafeInteger(n)&&n>=0;
const civil=s=>typeof s==='string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && Number.isFinite(Date.parse(s+'T00:00:00Z')) && new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s;
const usableAt=(date,expires)=>civil(date)&&(expires===null||(civil(expires)&&date<expires));
const validLoss=(q,bp,carry)=>[q,bp,carry].every(nat)&&bp<=10000&&carry<10000;
function loss(q,bp,carry) {
  assert.ok(validLoss(q,bp,carry));
  const n=BigInt(q)*BigInt(bp)+BigInt(carry);
  return [Number(n/10000n),Number(n%10000n)];
}
// Check supplied snapshots/deltas only; not a state machine or domain scheduler.
test('parent departure and profiles',()=>{
  assert.equal(f.seed,a.seed); assert.equal(f.seed,b.seed); assert.equal(f.seed,v2.seed);
  assert.equal(f.version,2); assert.equal(f.parent.departureDate,b.date);
  assert.deepEqual(f.snapshots.departed.slice(0,3),[b.snapshots.departed[0],b.snapshots.departed[2],b.snapshots.departed[3]]);
  assert.deepEqual(f.snapshots.cancelledBeforeDeparture.slice(0,3),[b.snapshots.cancelled[0],b.snapshots.cancelled[2],b.snapshots.cancelled[3]]);
});
for(const [id,s] of Object.entries(f.snapshots)) test(`conservation ${id}`,()=>{
  assert.equal(s.length,f.fields.length);
  assert.ok([...s.slice(0,4),...s.slice(5)].every(nat));
  assert.equal(s[0]+s[1]+s[2]+s[3],100);
  if(['in_transit','blocked','waiting','rerouted','returning'].includes(s[4])) assert.ok(s[1]>0&&s[2]===0);
  else assert.equal(s[1],0);
  if(s[4]==='lost') assert.equal(s[3],50);
  if(s[4]==='returned') assert.equal(s[2],0);
  assert.ok(s[7]<=1&&s[8]<=1);
});
for(const x of f.steps) test(`step ${x.id}`,()=>{
  const before=f.snapshots[x.before],after=f.snapshots[x.after];
  assert.ok(civil(x.date)&&civil(x.due));
  if(x.date<x.due) assert.equal(x.action,'noop');
  if(x.action==='noop'){assert.deepEqual(after,before);return;}
  if(x.action==='status'){
    assert.deepEqual(after.slice(0,4),before.slice(0,4));
    assert.deepEqual(after.slice(5),before.slice(5));
    assert.ok(['blocked','waiting','rerouted','returning'].includes(after[4]));return;
  }
  if(x.action==='advance'){
    assert.deepEqual(after.slice(0,5),before.slice(0,5));
    assert.deepEqual(after.slice(5),[before[5]+1,...before.slice(6)]);return;
  }
  const q=x.quantity;assert.ok(nat(q)&&q>0&&q<=before[1]);
  if(x.action==='loss'){
    assert.equal(q,loss(before[1],x.rateBp,0)[0]);
    assert.deepEqual(after.slice(0,4),[before[0],before[1]-q,before[2],before[3]+q]);
    assert.deepEqual(after.slice(6),[before[6]+1,before[7],before[8]]);
    assert.equal(after[4],q===before[1]?'lost':'in_transit');
    assert.equal(after[5],before[5]+(q===before[1]?1:0));return;
  }
  assert.equal(q,before[1]); // full net terminal resolution in this bank
  if(x.action==='return'){
    assert.equal(before[4],'returning');assert.equal(after[4],'returned');
    assert.deepEqual(after.slice(0,4),[before[0]+q,0,before[2],before[3]]);
  }else{
    assert.equal(x.action,'deliver');
    assert.equal(after[4],before[3]>0?'partially_delivered':'arrived');
    assert.deepEqual(after.slice(0,4),[before[0],0,before[2]+q,before[3]]);
  }
  assert.deepEqual(after.slice(5),[before[5]+1,before[6],before[7]+1,before[8]+1]);
});
for(const c of f.lossCases) test(`loss ${c.id}`,()=>{
  assert.deepEqual(loss(c.q,c.bp,c.carry),[c.lost,c.residual]);assert.ok(c.lost<=c.q);
});
for(const [i,x] of f.invalidLoss.entries()) test(`invalid loss ${i}`,()=>assert.equal(validLoss(...x),false));
test('rounding alternatives on independent exposures',()=>{
  let carry=0; const lost=[],residual=[],floors=[];
  for(const q of f.rounding.exposures){const [l,r]=loss(q,f.rounding.bp,carry);lost.push(l);residual.push(r);carry=r;floors.push(loss(q,f.rounding.bp,0)[0]);}
  assert.deepEqual(lost,f.rounding.carryLost);assert.deepEqual(residual,f.rounding.carryResidual);assert.deepEqual(floors,f.rounding.independentFloorLost);
});
test('mixed lines conserve by unit, and load is converted separately',()=>{
  let sent=0,received=0,lost=0;
  for(const l of f.mixed.lines){const g=goods.get(l.goodId);assert.equal(g.unit,l.unit);assert.equal(l.loss,loss(l.sent,l.bp,0)[0]);assert.equal(l.sent,l.loss+l.received);sent+=l.sent*g.loadG;received+=l.received*g.loadG;lost+=l.loss*g.loadG;}
  assert.deepEqual([sent,received,lost],[f.mixed.sentLoadG,f.mixed.receivedLoadG,f.mixed.lossLoadG]);
});
for(const c of f.receiptCases) test(`receipt guard ${c.id}`,()=>{
  const d=f.receiptDefaults,r={...d,...c.input};
  const fields=['shipment','line','leg','legExecutionId','destination','goodId','unit','version','owner','lot','expires'];
  const ok=fields.every(k=>r[k]===d[k])&&usableAt(r.date,r.expires)&&r.date>='2026-01-15'&&r.phase===2&&r.finalLeg&&r.access==='allowed'&&!r.consumed&&r.ledgerReady&&nat(r.quantity)&&r.quantity>0&&r.quantity===f.snapshots.afterLoss[1];
  assert.equal(ok,c.expected);
});
test('due event order is date, phase, ordinal ID, including crossed dates',()=>{
  const {events,through,expected}=f.eventWitness;const cmp=(a,b)=>a<b?-1:a>b?1:0;
  for(const e of events)assert.ok(civil(e[1]));
  const order=xs=>xs.filter(e=>e[1]<=through).sort((a,b)=>cmp(a[1],b[1])||a[2]-b[2]||cmp(a[0],b[0])).map(e=>e[0]);
  assert.deepEqual(order(events),expected);assert.deepEqual(order([...events].reverse()),expected);
});
test('same receipt, conflicting payload and alias of consumed physical fact witnesses',()=>{
  const w=f.repeatWitness;assert.deepEqual(w.first,w.repeat);assert.equal(w.first.id,w.conflict.id);assert.notDeepEqual(w.first,w.conflict);assert.notEqual(w.first.id,w.alias.id);assert.equal(w.first.quantity,w.alias.quantity);assert.equal(w.physicalFact,[f.receiptDefaults.shipment,f.receiptDefaults.legExecutionId,f.receiptDefaults.line,'receipt'].join('/'));
  for(const k of ['afterRepeat','afterConflict','afterAlias']) assert.deepEqual(f.snapshots[w[k]],f.snapshots.delivered);
});
for(const c of f.returnCases) test(`return booking ${c.id}`,()=>{
  const duration=(Date.parse(c.eta)-Date.parse(c.depart))/86400000;
  const ok=civil(c.depart)&&civil(c.eta)&&duration===c.durationDays&&duration>0&&c.freeVehicles>0&&c.quantity*goods.get('fish').loadG<=c.capacityG-c.occupiedG;
  assert.equal(ok,c.expected);
});

// The receipt guard above is admission to usable stock, not physical receipt in quarantine.
for(const x of f.expiryWitness.dateCases)test('usable date '+x.date+' / '+x.expires,()=>assert.equal(usableAt(x.date,x.expires),x.usable));
test('expiry alternatives conserve physical stock without rejuvenation or double loss',()=>{
  const w=f.expiryWitness,[o,t,z,q,l]=w.before;
  assert.equal(w.expires,f.receiptDefaults.expires);assert.equal(usableAt(w.expires,w.expires),false);
  assert.deepEqual(w.before,[f.snapshots.afterLoss[0],f.snapshots.afterLoss[1],0,0,f.snapshots.afterLoss[3]]);
  assert.deepEqual(w.lossInTransit,[o,0,z,q,l+t]);
  assert.deepEqual(w.segregated,[o,0,z,q+t,l]);
  assert.deepEqual(w.disposed,[o,0,z,0,l+t]);
  for(const s of [w.before,w.lossInTransit,w.segregated,w.disposed]){assert.ok(s.every(nat));assert.equal(s.reduce((a,b)=>a+b,0),100);assert.equal(s[2],0);}
});
