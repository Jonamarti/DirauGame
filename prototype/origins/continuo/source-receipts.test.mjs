import test from 'node:test';
import assert from 'node:assert/strict';
import {UNIT,settle} from './shifts.mjs';
import {createWild,wildHour,SOURCES,allocateWildWorkers} from './wild-food.mjs';
import {emptySources,validateSources,accrueSources,settleSources} from './source-receipts.mjs';
const sum=o=>Object.values(o).reduce((a,b)=>a+b,0);
function amounts(receipts){
 const by=emptySources();for(const r of receipts){
  if(r.source==='mixed'){assert.equal(sum(r.components),UNIT);assert.equal(r.quantity,1);for(const k of SOURCES)by[k]+=r.components[k];}
  else by[r.source]+=r.quantity*UNIT;
 }return by;
}
test('mixed fractional receipts preserve aggregate floor without falsely crediting a single source',()=>{
 const p={plants:UNIT-1,game:UNIT-1,fish:2};
 const result=settleSources(p,2*UNIT);
 assert.equal(result.quantity,2);assert.equal(result.receipts.length,2);
 assert.ok(result.receipts.every(r=>r.source==='mixed'));
 assert.deepEqual(amounts(result.receipts),p);
 assert.deepEqual(result.remainder,emptySources());
});
test('single-source whole lots and partial carry preserve exact composition',()=>{
 const p={plants:UNIT*3+9,game:UNIT-4,fish:7};
 const result=settleSources(p,sum(p));
 assert.deepEqual(result.receipts[0],{source:'plants',quantity:3});
 assert.equal(result.quantity,4);assert.equal(sum(result.remainder),12);
 for(const k of SOURCES)assert.equal(amounts(result.receipts)[k]+result.remainder[k],p[k]);
});
test('actual native wild-hour output and legacy daily settle reconcile for 365 days in two habitats',()=>{
 for(const biome of ['Bosque','Costa']){
  const cell={id:1,food:55,water:40,river:false,biome};
  let wild=createWild(cell),sources=emptySources(),legacy=0;
  let received=emptySources(),emitted=emptySources();
  for(let h=0;h<365*24;h++){
   const step=wildHour(wild,cell,h,37,allocateWildWorkers(cell,h,37,'mixed'));wild=step.state;
   for(const k of SOURCES)received[k]+=step.gains[k];
   legacy+=step.total;sources=accrueSources(sources,step.gains,step.total);
   assert.equal(sum(sources),legacy);
   if((h+1)%24===0){
    const official=settle({food:legacy,wood:0,copper:0});
    const result=settleSources(sources,legacy);
    assert.equal(result.quantity,official.goods.food); assert.equal(sum(result.remainder),official.remainder.food);
    const delivered=amounts(result.receipts);
    for(const k of SOURCES){emitted[k]+=delivered[k];assert.equal(received[k],emitted[k]+result.remainder[k]);}
    sources=validateSources(JSON.parse(JSON.stringify(result.remainder)),official.remainder.food);
    legacy=official.remainder.food;
   }
  }
  assert.ok(sum(emitted)>0);if(biome==='Bosque')assert.equal(emitted.fish,0);else assert.ok(emitted.fish>0);
 }
});
test('rejects invalid counts, missing or extra source, aggregate mismatch and unsafe overflow',()=>{
 for(const x of [{plants:1,game:0},{plants:1,game:0,fish:0,extra:0},{plants:-1,game:2,fish:0},{plants:.5,game:.5,fish:0}])assert.throws(()=>validateSources(x,1));
 assert.throws(()=>settleSources({plants:1,game:0,fish:0},2));
 assert.throws(()=>accrueSources({plants:Number.MAX_SAFE_INTEGER,game:0,fish:0},{plants:1,game:0,fish:0},1));
});
