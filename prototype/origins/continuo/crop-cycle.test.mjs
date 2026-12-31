import test from 'node:test';
import assert from 'node:assert/strict';
import {generate} from './terrain.mjs';
import {civil} from './civil.mjs';
import {beginSowing,createCropTrial,cropHour,restoreCropTrial} from './crop-cycle.mjs';
const world=generate('dirau-115');
const site=world.cells[1681];
const march=59*24, may=150*24;
const base=(hour=march)=>createCropTrial({siteId:site.id,parcelId:0,hour,seeds:2});
function step(trial,end,people,cell=site,restore=false){
 let food=0,seeds=0;
 while(trial.nextHour<end){
  const h=trial.nextHour;
  if(restore&&h%37===0)trial=restoreCropTrial(JSON.parse(JSON.stringify(trial)),{siteId:site.id,parcelId:0,hour:h});
  const result=cropHour(trial,cell,h,people);trial=result.trial;
  if(result.receipt.food){assert.ok([7,8,9,10].includes(civil(h).month));assert.equal(trial.phase,'harvested');}
  food+=result.receipt.food;seeds+=result.receipt.seeds;
 }
 return {trial,food,seeds};
}
test('sin siembra no hay cosecha; plantar consume semillas, trabajo y tiempo',()=>{
 const empty=step(base(),300*24,2);assert.equal(empty.food,0);assert.equal(empty.trial.seeds,2);
 const sown=beginSowing(base(),march);assert.equal(sown.seeds,0);assert.equal(sown.phase,'sowing');
 const early=step(sown,march+14,2);assert.equal(early.food,0);assert.equal(early.trial.phase,'growing');
 const final=step(early.trial,300*24,2);
 assert.equal(final.food,14);assert.equal(final.seeds,2);assert.equal(final.trial.seeds,2);
 assert.equal(final.trial.harvestedFood,14);
 assert.equal(step(final.trial,350*24,2).food,0);
});
test('recarga frecuente y saltos arbitrarios preservan estados y recibos',()=>{
 const seed=beginSowing(base(),march);const full=step(seed,300*24,2);
 const split=step(seed,march+137,2,site,true);
 const remaining=step(split.trial,300*24,2,site,true);
 assert.deepEqual(remaining.trial,full.trial);assert.equal(split.food+remaining.food,full.food);
 assert.equal(split.seeds+remaining.seeds,full.seeds);
});
test('sin mano de obra no se planta o recolecta; suelo seco tardío puede perderse',()=>{
 assert.throws(()=>beginSowing(base(1),1));assert.throws(()=>beginSowing({...base(),seeds:1},march));
 const sown=beginSowing(base(),march), noWorkers=step(sown,300*24,0);
 assert.equal(noWorkers.food,0);assert.equal(noWorkers.trial.phase,'lost');
 const dry={...site,moisture:0,elevation:100};
 const late=step(beginSowing(base(may),may),330*24,2,dry);
 assert.equal(late.food,0);assert.equal(late.trial.phase,'lost');
 const part=step(sown,march+15,2);
 const noHarvest=step(part.trial,330*24,0);
 assert.equal(noHarvest.food,0);assert.equal(noHarvest.trial.phase,'lost');
});
test('restauración rechaza fases incompatibles, fecha y parcela incorrectas',()=>{
 const trial=beginSowing(base(),march);
 for(const patch of [{phase:'harvested'},{nextHour:march+1},{siteId:site.id+1},{growth:9},{seeds:-1}]){
  assert.throws(()=>restoreCropTrial({...trial,...patch},{siteId:site.id,parcelId:0,hour:march}));
 }
});
