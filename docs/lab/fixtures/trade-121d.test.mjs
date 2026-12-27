import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';

// Contract witnesses only, not a scheduler, barter engine or credit ledger.
const read = name => JSON.parse(readFileSync(new URL(name, import.meta.url)));
const a=read('./trade-121a.json'), b=read('./trade-121b.cases.json'), c=read('./trade-121c.cases.json');
const f=read('./trade-121d.cases.json'), r=f.recurring, x=f.barter;
test('parent versions and synthetic units',()=>{
  assert.deepEqual(f.parentVersions,[a.version,b.version,c.version]);
  assert.equal(f.seed,a.seed);assert.equal(f.seed,b.seed);assert.equal(f.seed,c.seed);
  assert.equal(f.version,1);assert.equal(r.price,a.order.priceMinor);assert.equal(r.maximum,a.order.quantity);
});
const validDate=d=>r.from<=d&&d<r.until;
for(const v of r.renewal) test('validity '+v.date,()=>assert.equal(validDate(v.date),v.valid));
for(const w of r.windows) test('civil window '+w.after+' '+w.through,()=>{
  assert.deepEqual(r.due.filter(d=>w.after<d&&d<=w.through&&validDate(d)),w.expected);
});
test('period keys are stable and distinct',()=>{
  const keys=r.due.map(d=>r.id+':'+d);
  assert.equal(new Set([...keys,...keys]).size,keys.length);
  assert.equal(new Set(keys).size,r.due.length);
  assert.deepEqual([...r.due].sort(),r.due);
});
for(let i=0;i<r.periods.length;i++) test('finite supplier '+r.periods[i].date,()=>{
  const p=r.periods[i], prior=i?r.periods[i-1]:{stock:r.openingStock,buyer:r.openingBuyer,seller:r.openingSeller};
  assert.equal(p.date,r.due[i]);assert.ok(validDate(p.date));
  assert.ok(p.production>=p.producedBeforeDispatch&&p.producedBeforeDispatch>=0);
  const feasible=prior.stock+p.producedBeforeDispatch>=r.maximum&&prior.buyer>=r.maximum*r.price;
  assert.equal(p.accepted,feasible?r.maximum:0);
  assert.equal(p.pending,r.maximum-p.accepted);
  assert.equal(p.stock,prior.stock+p.production-p.accepted);
  assert.equal(p.buyer,prior.buyer-p.accepted*r.price);
  assert.equal(p.seller,prior.seller+p.accepted*r.price);
  assert.equal(p.buyer+p.seller,r.openingBuyer+r.openingSeller);
});
test('no automatic arrears or stock creation',()=>{
  const p=r.periods.at(-1), production=r.periods.reduce((s,v)=>s+v.production,0), sold=r.periods.reduce((s,v)=>s+v.accepted,0);
  assert.equal(sold,60);assert.equal(production,20);assert.equal(p.stock+sold,r.openingStock+production);
  assert.ok(r.periods.every(v=>v.accepted<=r.maximum));
});
const barterState=row=>Object.fromEntries(x.columns.map((k,i)=>[k,row[i]]));
const init=barterState(x.initial);
for(const v of x.cases) test('barter '+v.id,()=>{
  const s=barterState(v.after);
  assert.equal(v.after.length,x.columns.length);assert.ok(v.after.every(n=>Number.isSafeInteger(n)&&n>=0));
  assert.equal(s.woodA+s.woodB+s.woodCustody,init.woodA+init.woodB);
  assert.equal(s.wheatA+s.wheatB+s.wheatCustody,init.wheatA+init.wheatB);
  assert.ok(s.woodReserved<=s.woodA&&s.wheatReserved<=s.wheatB);
  assert.equal(s.moneyMovements,0);
  const settled=v.stage==='settled';
  assert.equal(s.titleTransferred,settled?1:0);
  assert.equal(s.woodB,settled?x.giveWood:0,'no unilateral wood transfer');
  assert.equal(s.wheatA,settled?x.giveWheat:0,'no unilateral wheat transfer');
  const expected={reserve:[0,0,10,5], 'wood-only':[10,0,0,5], ready:[10,5,0,0], settled:[0,0,0,0], partial:[10,3,0,2],returned:[0,0,0,0]}[v.stage];
  assert.deepEqual([s.woodCustody,s.wheatCustody,s.woodReserved,s.wheatReserved],expected);
});
for(const g of x.guards) test('barter guard '+g.id,()=>{
  assert.equal(g.wood===x.giveWood&&g.wheat===x.giveWheat&&g.consent&&g.authority&&g.route,g.expected);
});
for(const v of f.cashCases) test('cash '+v.id,()=>assert.equal(v.currency===r.currency&&!v.creditRequested&&v.cash>=r.maximum*r.price,v.accepted));
test('exact vs explicitly partial contract',()=>{
  const v=f.alternatives, max=Math.min(v.stock,v.capacity,v.demand,Math.floor(v.cash/v.price));
  assert.deepEqual(v.exact,{accepted:0,hold:0,unfilled:30});
  assert.deepEqual(v.partial,{accepted:max,hold:max*v.price,unfilled:v.demand-max});
  assert.equal(v.arrears.newPeriodOnly,r.maximum);assert.equal(v.arrears.explicitCarry,r.maximum+r.periods[1].pending);
  assert.equal(v.arrears.periodMaximum,r.maximum);assert.ok(v.arrears.explicitCarry>v.arrears.periodMaximum);
});
