import test from 'node:test';
import assert from 'node:assert/strict';
import {generate} from './terrain.mjs';
import {civil} from './civil.mjs';
import {sourceSpec, dailyWildBudget, SOURCES} from './wild-food.mjs';
import {UNIT} from './shifts.mjs';
import {createRegional, restoreRegional, regionalHour, regionalCapacity, regionalDailyBudget, visibleRegional, regionalSources} from './regional-food.mjs';
const world=generate('dirau-115'), cell=world.cells[4560];
const inland=['hazelPatch','oakPatch','pomePatch'], coast=[...inland,'estuaryBedAccess'];
const all=['hazelnut','acorn','pome','estuaryOyster','genericFish','game'];
const hourOf=m=>{let h=0;while(civil(h).month!==m)h+=24;return h};
const sum=o=>Object.values(o).reduce((a,b)=>a+b,0);
const srcEq=(group,parent)=>assert.deepEqual(regionalSources(group),parent);
test('capacity and each daily renewable budget are conserved; no estuary access means no oyster pool',()=>{
 for(const habitats of [coast,inland,[]]){
  const cap=regionalCapacity(cell,habitats);srcEq(cap,sourceSpec(cell));
  for(let m=1;m<=12;m++)srcEq(regionalDailyBudget(cell,habitats,hourOf(m)),dailyWildBudget(cell,hourOf(m)));
  assert.equal(Boolean(cap.estuaryOyster),habitats.includes('estuaryBedAccess'));
 }
});
test('unknowns hidden, missing habitat unavailable, no instant food or cereal seeds',()=>{
 const state=createRegional(cell,coast,hourOf(4));
 assert.deepEqual(visibleRegional(state,[]),[]);
 assert.deepEqual(visibleRegional(createRegional(cell,inland,hourOf(4)),all),all.filter(x=>x!=='estuaryOyster'));
 assert.equal(state.pendingAcorns,0);
 const a=regionalHour(state,cell,8,{estuaryOyster:8},[]);
 assert.equal(a.edibleTotal,0); assert.equal(a.removedTotal,0);
 assert.throws(()=>regionalHour(state,cell,8,{estuaryOyster:9},all),/Horas/);
 assert.throws(()=>regionalHour(state,cell,8,{grain:8},all),/Grupo/);
 assert.equal(state.stocks.estuaryOyster,regionalCapacity(cell,coast).estuaryOyster);
});
test('native budget: April oyster extraction positive coast, zero inland; January lower',()=>{
 const run=(hab,m)=>{let r=createRegional(cell,hab,hourOf(m)),n=0;for(let i=0;i<24;i++){let x=regionalHour(r,cell,8,{estuaryOyster:8},all);n+=x.edibleTotal;r=x.state;}return n;};
 const April=run(coast,4),Jan=run(coast,1);
 assert.ok(April>=UNIT); assert.equal(run(inland,4),0);assert.ok(Jan>0&&Jan<April);
});
test('raw acorns debit habitat once but never count as food; no winter fruit',()=>{
 let r=createRegional(cell,coast,hourOf(9));
 let a=regionalHour(r,cell,8,{acorn:8},all);
 assert.ok(a.removedTotal>0);assert.equal(a.edibleTotal,0);
 assert.equal(a.state.pendingAcorns,a.removedTotal);
 let b=regionalHour(createRegional(cell,coast,hourOf(1)),cell,8,{pome:8},all);
 assert.equal(b.edibleTotal,0);assert.equal(b.removedTotal,0);
});
test('annual mixed extraction, exact ledger, no duplication, and checkpoint equivalence',()=>{
 for(const habitat of [coast,inland]){
  let state=createRegional(cell,habitat,0),origin=state,removed=0,renew=0,edible=0,raw=0;
  let mirror=structuredClone(state);const choice={hazelnut:2,acorn:1,pome:1,estuaryOyster:2,genericFish:1,game:1};
  for(let i=0;i<365*24;i++){
   let x=regionalHour(state,cell,8,choice,all);state=x.state;
   removed+=x.removedTotal; renew+=sum(x.recovered); edible+=x.edibleTotal;raw+=x.rawAcorns;
   if(i%24===0){assert.deepEqual(restoreRegional(JSON.parse(JSON.stringify(state)),cell),state);}
   if(i<48){let b=regionalHour(restoreRegional(JSON.parse(JSON.stringify(mirror)),cell),cell,8,choice,all);mirror=b.state;assert.deepEqual(mirror,state);}
   srcEq(state.stocks,x.parentStocks);assert.equal(sum(state.stocks),sum(origin.stocks)+renew-removed);
   assert.equal(removed,edible+raw);assert.equal(sum(x.edibleSources),x.edibleTotal);
  }
  assert.equal(state.pendingAcorns,raw); assert.ok(edible>0);
  assert.throws(()=>restoreRegional({...state,stocks:{...state.stocks,hazelnut:sourceSpec(cell).plants+1}},cell),/Reserva/);
  console.log({habitat,edible,raw,renew,remaining:sum(state.stocks)});
 }
});

test('day close keeps different edible group components even with same fish receipt',async()=>{
 const {emptyRegionalFood,accrueRegional,settleRegional}=await import('./regional-food.mjs');
 const a={...emptyRegionalFood(),estuaryOyster:UNIT};
 const b={...emptyRegionalFood(),estuaryOyster:1152000,genericFish:1728000};
 const A=settleRegional(a),B=settleRegional(b);
 assert.deepEqual(A.legacy.receipts,B.legacy.receipts);
 assert.notDeepEqual(A.receipts,B.receipts);
 assert.equal(A.receipts[0].groups.estuaryOyster,UNIT);
 assert.equal(B.receipts[0].groups.estuaryOyster,1152000);
 assert.equal(B.receipts[0].groups.genericFish,1728000);
 const half={...emptyRegionalFood(),estuaryOyster:1152000};
 let stored=JSON.parse(JSON.stringify(settleRegional(half).remainder));
 let reunited=accrueRegional(stored,{...emptyRegionalFood(),genericFish:1728000},1728000);
 assert.deepEqual(settleRegional(reunited),B);
 // Cross-source fractions never create extra food; components remain exact.
 const mixed={...emptyRegionalFood(),hazelnut:1000000,game:1000000,estuaryOyster:880000};
 const C=settleRegional(mixed);
 assert.equal(C.legacy.quantity,1);assert.equal(C.receipts[0].groups.hazelnut,1000000);
 assert.deepEqual(C.remainder,emptyRegionalFood());assert.equal(sum(C.receipts[0].groups),UNIT);
 assert.throws(()=>accrueRegional(half,b,UNIT-1),/Acumulador/);
});
