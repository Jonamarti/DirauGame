import test from 'node:test';
import assert from 'node:assert/strict';
import {UNIT} from './shifts.mjs';
import {createWild,restoreWild,sourceSpec,wildHour,SOURCES,dailyWildBudget,allocateWildWorkers} from './wild-food.mjs';
const cell={id:1,biome:'Bosque',food:50,water:25,river:false};
const jobs={plants:5,game:5,fish:0};
test('capacity is partitioned once and no fishing in a forest without water body',()=>{
 const cap=sourceSpec(cell);
 assert.equal(Object.values(cap).reduce((a,b)=>a+b),225*UNIT);
 assert.equal(cap.fish,0);
 const coast={...cell,biome:'Costa'};
 assert.ok(sourceSpec(coast).fish>0);
 assert.equal(Object.values(sourceSpec(coast)).reduce((a,b)=>a+b),225*UNIT);
 assert.equal(wildHour(createWild(cell,1),cell,1,1,{plants:0,game:0,fish:1}).total,0);
});
test('winter changes sources independently; no workers means no food',()=>{
 const winter=wildHour(createWild(cell,1),cell,1,10,jobs);
 const summerHour=(31+28+31+30+31+30)*24+1;
 const summer=wildHour(createWild(cell,summerHour),cell,summerHour,10,jobs);
 assert.ok(winter.gains.plants<summer.gains.plants);
 assert.ok(winter.gains.game>summer.gains.game);
 assert.equal(wildHour(createWild(cell,1),cell,1,10,{plants:0,game:0,fish:0}).total,0);
 assert.throws(()=>wildHour(createWild(cell,1),cell,1,10,{plants:8,game:8,fish:0}),/Horas-persona/);
});
test('exhaustion and bounded recovery reconcile each source over a year and reload',()=>{
 let a=createWild(cell),b=createWild(cell);
 const totals={plants:0,game:0,fish:0};
 let exhausted=false;const cap=sourceSpec(cell);
 for(let h=0;h<365*24;h++){
  let step=wildHour(a,cell,h,300,{plants:100,game:200,fish:0});
  for(const k of SOURCES){
   assert.equal(a.stocks[k]+step.recovered[k]-step.gains[k],step.state.stocks[k]);
   assert.ok(step.state.stocks[k]>=0&&step.state.stocks[k]<=cap[k]);
   totals[k]+=step.gains[k];
  }
  if(step.state.stocks.game===0&&step.gains.game===0)exhausted=true;
  a=step.state;
  if(h%24===0)b=restoreWild(JSON.parse(JSON.stringify(b)),cell,h);
  b=wildHour(b,cell,h,300,{plants:100,game:200,fish:0}).state;
 }
 assert.equal(exhausted,true);
 assert.deepEqual(a,b);assert.ok(totals.game>0&&totals.plants>0);
 assert.throws(()=>restoreWild({...a,stocks:{...a.stocks,game:cap.game+1}},cell,a.hour),/Reserva/);
});

test('mixed policy splits one worker budget and the historical daily regeneration budget exactly',()=>{
 const coast={...cell,biome:'Costa'};
 for(const terrain of [cell,coast])for(let month=0,hour=0;month<12;month++,hour+=24*[31,28,31,30,31,30,31,31,30,31,30,31][month-1]){
  const workers=allocateWildWorkers(terrain,hour,43,'mixed');
  assert.equal(Object.values(workers).reduce((a,b)=>a+b),43);
  const oldSeason=[100,100,110,110,110,85,85,85,105,105,105,100][month];
  const budget=dailyWildBudget(terrain,hour);
  assert.equal(Object.values(budget).reduce((a,b)=>a+b),Math.round((terrain.food*.12+terrain.water*.04)*UNIT*oldSeason/100));
  if(terrain===cell){assert.equal(workers.fish,0);assert.equal(budget.fish,0);}
  const full=wildHour(createWild(terrain,hour),terrain,hour,43,workers);
  assert.deepEqual(full.recovered,{plants:0,game:0,fish:0});
 }
});
