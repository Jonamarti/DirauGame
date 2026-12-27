import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { test } from 'node:test';

// Contract witnesses only. No agenda, inventory, census, scheduler or crisis engine.
const read = name => JSON.parse(readFileSync(new URL(name, import.meta.url), 'utf8'));
const a = read('./foundation-118a.json');
const b = read('./foundation-118b.cases.json');
const c = read('./foundation-118c.cases.json');
const f = read('./foundation-118d.cases.json');
const p = f.profile, e = f.evacuation;
const nat = n => Number.isSafeInteger(n) && n >= 0;
const pos = n => nat(n) && n > 0;
const id = x => typeof x === 'string' && x.trim().length > 0;
const transition = (state, verb, missing) => {
  const row = a.transitions.find(x => x[0] === state && x[1] === verb);
  return row && row[3].every(g => !missing.includes(g)) ? row[2] : null;
};
const samePhysical = (x,y) => {
  const {state:xs,...xp}=x, {state:ys,...yp}=y;
  assert.deepEqual(xp,yp);
};
function planOk(x) {
  return ['project','actor','origin','destination','initialRef','recurringRef','priority'].every(k=>id(x[k])) &&
    x.origin!==x.destination && pos(x.horizon) && Array.isArray(x.demand) && x.demand.length===x.horizon &&
    x.demand.every(nat) && x.materialReady===true;
}
const identity = ['order','shipment','legExecution','line','destination','profile','good','unit','catalog','lot','owner'];
function receiptOk(x,y) {
  return id(x.id)&&id(x.fact)&&identity.every(k=>id(x[k])&&id(y[k])&&x[k]===y[k])&&
    y.order===f.plan.recurringRef&&y.destination===f.plan.destination&&y.good===p.good&&y.unit===p.unit&&y.catalog===p.catalog&&
    nat(y.depart)&&pos(y.duration)&&nat(x.period)&&BigInt(x.period)===BigInt(y.depart)+BigInt(y.duration)&&x.phase===2&&
    pos(y.quantity)&&nat(x.net)&&nat(x.loss)&&BigInt(x.net)+BigInt(x.loss)===BigInt(y.quantity)&&
    nat(y.expires)&&x.expires===y.expires&&x.period<x.expires&&x.usable===true;
}

test('parent transition contract, synthetic ration profile and population references',()=>{
  assert.equal(a.version,3); assert.equal(f.seed,a.seed); assert.equal(f.version,1);
  assert.equal(p.opening,20); assert.equal(p.need,10); assert.equal(p.horizon,3); assert.equal(p.localProduction,0);
  assert.equal(p.unit,'ration'); assert.notEqual(p.good,'grain');
  assert.equal(f.seed,b.seed); assert.equal(f.seed,c.seed);
  assert.equal(f.plan.project,c.identity.project); assert.equal(f.plan.destination,c.identity.location);
  assert.deepEqual(e.people,b.snapshots.arrived.destination);
  assert.deepEqual(e.opening.slice(1),c.snapshots.arrived[2].slice(1));
  assert.deepEqual(e.consumed.slice(1),c.snapshots.half[3].slice(1));
  assert.deepEqual(e.people,[a.population.civil,a.population.escort]);
  assert.equal(e.arrive-e.depart,a.arrival.returnDurationTicks);
  assert.deepEqual(e.opening,[20,a.work.woodKg,a.work.toolsPieces]);
  assert.equal(transition('operational','fail',[]),null);
  assert.equal(transition('at-destination','begin',[]),'building');
});
for(const [name,patch,want] of f.planCases) test('plan '+name,()=>{
  const x={...structuredClone(f.plan),...patch}, before=structuredClone(x);
  assert.equal(planOk(x),want); assert.deepEqual(x,before);
});
for(const [name,ep,rp,want] of f.receiptCases) test('receipt '+name,()=>{
  const x={...f.receipt,...rp}, y={...f.execution,...ep};
  const before=structuredClone([x,y]); assert.equal(receiptOk(x,y),want); assert.deepEqual([x,y],before);
});

// Receipts below are already-accepted net usable owner facts, not arrivals inferred from ETA.
// Dedupe the supplied physical facts; distinct receipt aliases cannot credit the same fact.
function netByPeriod(rows) {
  const seen=new Map(), receipts=new Map(), by=new Map();
  for(const [period,net,fact,receipt] of rows) {
    assert.ok(pos(period)&&period<=p.horizon&&nat(net)&&id(fact)&&id(receipt));
    if(receipts.has(receipt)) assert.equal(receipts.get(receipt),fact);
    receipts.set(receipt,fact);
    if(seen.has(fact)) { assert.deepEqual(seen.get(fact),[period,net]); continue; }
    seen.set(fact,[period,net]); by.set(period,(by.get(period)||0n)+BigInt(net));
  }
  return by;
}
for(const s of f.series) test('supply series '+s.id,()=>{
  const net=netByPeriod(s.receipts); let previous=p.opening;
  assert.equal(s.rows.length,p.horizon);
  for(const [i,row] of s.rows.entries()) {
    const [period,open,received,consumed,deficit,close,eta]=row;
    assert.ok(row.every(nat)); assert.equal(period,p.firstPeriod+i); assert.equal(open,previous);
    assert.equal(BigInt(received),net.get(period)||0n,'physical fact, not ETA');
    const available=BigInt(open)+BigInt(received)+BigInt(p.localProduction);
    const demand=BigInt(p.need), satisfied=available<demand?available:demand;
    assert.equal(BigInt(consumed),satisfied); assert.equal(BigInt(deficit),demand-satisfied);
    assert.equal(BigInt(close),available-satisfied); previous=close;
    assert.equal(eta,10,'same expected delivery does not imply actual receipt');
  }
});
test('required horizons, no auto-failure or demographic effect',()=>{
  const by=Object.fromEntries(f.series.map(x=>[x.id,x.rows]));
  assert.deepEqual(by.supplied.map(x=>x[5]),[20,20,20]);
  assert.deepEqual(by.blocked.map(x=>x[5]),[10,0,0]);
  assert.deepEqual(by.blocked.map(x=>x[4]),[0,0,10]);
  assert.deepEqual(by.reopened.map(x=>x[5]),[10,0,0]);
  assert.deepEqual(by.reopened.map(x=>x[4]),[0,0,0]);
  assert.deepEqual(by['partial-and-duplicate'].map(x=>x[2]),[5,0,5]);
});
test('conflicting data for the same physical fact cannot be credited',()=>{
  assert.throws(()=>netByPeriod([[1,5,'f','r'],[1,6,'f','r2']]));
  assert.throws(()=>netByPeriod([[1,5,'f','r'],[2,5,'f','r2']]));
  assert.throws(()=>netByPeriod([[1,5,'f','r'],[1,5,'g','r']]));
});
for(const [name,stock,held,unusable,need,eta,free,used,deficit,autonomy] of f.coverageCases) test('handoff '+name,()=>{
  assert.ok([stock,held,unusable,need,eta].every(nat)); assert.ok(held+unusable<=stock);
  // In this fixture, held and unusable are disjoint owner projections. ETA is excluded.
  const available=stock-held-unusable;
  assert.equal(available,free); assert.equal(Math.min(available,need),used);
  assert.equal(need-used,deficit); assert.equal(need===0?null:Math.floor(available/need),autonomy);
});

const v=f.returnEvidence;
function returnOk(r,c) {
  return id(r.id)&&id(c.id)&&['shipment','legExecution','profile','destination'].every(k=>id(v[k])&&r[k]===v[k])&&
    v.destination===f.plan.origin&&v.depart===e.depart&&v.duration===a.arrival.returnDurationTicks&&
    r.tick===v.depart+v.duration&&r.phase===2&&JSON.stringify(r.goods)===JSON.stringify(e.goods)&&
    c.project===f.plan.project&&c.shipment===v.shipment&&c.destination===v.destination&&c.tick===r.tick&&
    JSON.stringify(c.cohorts)===JSON.stringify(b.profile.cohorts.slice(0,2).map(x=>[x[0],x[2]]));
}
for(const [name,rp,cp,want] of f.returnCases) test('return receipt '+name,()=>{
  assert.equal(returnOk({...v.receipt,...rp},{...v.peopleReceipt,...cp}),want);
});
test('receipt at a new period is not available in the previous one',()=>{
  const net=netByPeriod([[3,10,'f','r']]);
  assert.equal(net.get(2)||0n,0n); assert.equal(net.get(3),10n);
});
for(const [name,s] of Object.entries(e.snapshots)) test('evacuation snapshot '+name,()=>{
  assert.ok([s.origin,s.site,s.transit,s.deaths].every(nat));
  assert.equal(s.origin+s.site+s.transit+s.deaths,a.population.global);
  for(const k of ['stock','cargo','returned','loss']) assert.ok(s[k].length===3&&s[k].every(nat));
  for(let i=0;i<3;i++) assert.equal(s.stock[i]+s.cargo[i]+s.returned[i]+s.loss[i]+e.consumed[i],e.opening[i]);
});
for(const [name,rows] of Object.entries(e.traces)) test('evacuation trace '+name,()=>{
  let prev='suspended', order=0;
  for(const [verb,tick,phase,from,to,missing,accepted] of rows) {
    assert.ok(nat(tick)&&pos(phase)&&phase<=8&&missing.every(g=>a.guards.includes(g)));
    assert.equal(from,prev); prev=to; assert.ok(tick*10+phase>=order); order=tick*10+phase;
    const b=e.snapshots[from], c=e.snapshots[to];
    const target=transition(b.state,verb,missing);
    assert.equal(accepted,target!==null); if(!accepted) {assert.deepEqual(c,b); continue;}
    assert.equal(c.state,target);
    if(verb==='fail') assert.equal(phase,7); // synthetic causal effect phase, not a scheduler decision
    if(verb==='return') {
      assert.equal(tick,e.depart); assert.equal(phase,5); assert.equal(c.origin,b.origin);
      assert.equal(c.site,0); assert.equal(c.transit,b.site); assert.deepEqual(c.cargo,b.stock);
      assert.deepEqual(c.returned,b.returned);
    } else if(verb==='return-arrive') {
      assert.equal(tick,e.arrive); assert.equal(phase,2); assert.equal(returnOk(v.receipt,v.peopleReceipt),true); assert.equal(c.origin,b.origin+b.transit);
      assert.equal(c.transit,0); assert.deepEqual(c.returned,b.cargo);
    } else if(to==='failed') samePhysical(b,c);
    else {
      const loss=e.lossFact; assert.ok(id(loss.id)&&id(loss.disposition));
      assert.equal(c.deaths-b.deaths,loss.people); assert.equal(b.site-c.site,loss.people);
      assert.deepEqual(c.loss.map((v,i)=>v-b.loss[i]),loss.goods);
      assert.deepEqual(b.stock.map((v,i)=>v-c.stock[i]),loss.goods);
    }
  }
  assert.equal(prev,{return:'returned',failure:'failed',loss:'failed-loss'}[name]);
});
test('recoverable material excludes consumed resources and unapproved installed capital',()=>{
  const s=e.snapshots.suspended, ret=e.snapshots.returned;
  assert.deepEqual(s.stock,e.goods); assert.deepEqual(ret.returned,e.goods);
  const c=f.capital;
  assert.equal(c.consumed+c.installed+c.loose,c.toolsInitial);
  assert.ok(nat(c.salvageAuthorized)&&c.salvageAuthorized<=c.installed);
  assert.equal(c.returnTools,c.loose+c.salvageAuthorized);
  assert.equal(c.remainingInstalled,c.installed-c.salvageAuthorized);
  assert.equal(c.returnTools+c.remainingInstalled+c.consumed,c.toolsInitial);
});
test('deficit alone does not grant return, fail, or operational abandonment',()=>{
  assert.equal(transition('suspended','return',['capacity']),null);
  assert.equal(transition('suspended','return',['recoverable']),null);
  assert.equal(transition('suspended','fail',['lossAccounted','disposition']),null);
  assert.equal(transition('operational','return',[]),null);
  assert.equal(transition('operational','fail',[]),null);
});

test('audit: capital disposition cannot manufacture recovery through negative consumption',()=>{
  const k=f.capital;
  assert.ok([k.toolsInitial,k.consumed,k.installed,k.loose,k.salvageAuthorized,k.returnTools,k.remainingInstalled].every(nat));
  assert.equal(k.toolsInitial,a.work.toolsPieces);
  assert.equal(k.consumed,0); // independent non-consumable profile, not a rule for every tool
});
