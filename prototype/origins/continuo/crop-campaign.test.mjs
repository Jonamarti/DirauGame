import test from 'node:test';
import assert from 'node:assert/strict';
import {generate} from './terrain.mjs';
import {start,elapse,loadCampaign} from './calendar.mjs';
import {planFoundation} from './missions.mjs';
import {enableShifts,enableCropParcel,sowCropParcel,enableKnowledgeObservations,setLabor,build,saveGame,campProduction,foodSchedule,workReport} from './game.mjs';
import {CROP_PROFILE,selectLabProfile,labSaveKey,assertLabMatch} from './lab-profile.mjs';
import {civil} from './civil.mjs';
const world=generate('dirau-115'),id=1681;
const camp=g=>g.camps[0], reload=g=>loadCampaign(saveGame(g),world);
function advanceTo(g,h){while(g.hour<h){const next=elapse(g,world,Math.min(h-g.hour,24*365));assert.ok(next.hour>g.hour);g=next;}return g;}
function fieldTrial(){
 let g=selectLabProfile(start(world.seed,0,2,'50-v1'),CROP_PROFILE);
 g=planFoundation(g,world,id);g=advanceTo(g,g.missions[0].complete);
 g=enableShifts(g,id);if(camp(g).shiftsPending)g=advanceTo(g,g.hour+24-g.hour%24);
 assert.throws(()=>enableCropParcel(g,id,0));
 // Controlled laboratory supplies/prerequisite knowledge only; not normal start or equilibrium.
 g={...g,tech:['tools','sowing'],camps:[{...camp(g),stock:{...camp(g).stock,food:10000,wood:1000}}]};
 g=build(g,world,id,'field',2);
 while(camp(g).construction)g=advanceTo(g,g.hour+24);
 assert.ok(camp(g).buildings.includes('field'));
 g=advanceTo(g,59*24);assert.equal(civil(g.hour).month,3);
 g=enableCropParcel(g,id,camp(g).buildings.indexOf('field'));
 return reload(g);
}
test('native hourly crop trial: empty vs sown, no legacy farmer subsidy, one physical receipt',()=>{
 const base=fieldTrial();
 assert.notEqual(labSaveKey('base',CROP_PROFILE),labSaveKey('base'));
 assert.throws(()=>assertLabMatch(base,undefined));assert.throws(()=>enableCropParcel(base,id,0));
 const sown=sowCropParcel(base,id);
 assert.equal(camp(sown).stock.food,camp(base).stock.food);assert.equal(camp(sown).cropTrial.seeds,0);
 const preview=workReport(sown,world,camp(sown));
 assert.equal(preview.foodAttribution.farmers,0);
 assert.equal(preview.foodAttribution.kind,'wild-gathering');
 const mid=advanceTo(sown,sown.hour+6);
 assert.equal(camp(mid).cropTrial.phase,'growing');
 assert.equal(camp(mid).cropTrial.harvestedFood,0);
 assert.deepEqual(reload(mid),mid);
 const end=advanceTo(mid,300*24), empty=advanceTo(base,300*24);
 assert.equal(camp(end).cropTrial.phase,'harvested');assert.equal(camp(end).cropTrial.harvestedFood,14);
 assert.equal(camp(end).cropTrial.seeds,2);assert.equal(camp(empty).cropTrial.harvestedFood,0);
 assert.equal(camp(end).stock.food-camp(empty).stock.food,14);
 assert.deepEqual(reload(end),end);
 assert.deepEqual(advanceTo(sown,300*24),end);
});
test('native receipt is included exactly once in forecast/ledger and survives hour-by-hour reload',()=>{
 const start=sowCropParcel(fieldTrial(),id);
 let g=start;
 while(camp(g).cropTrial.phase!=='harvested'){
  const old=g;const forecast=campProduction(g,world,camp(g)).food;
  const before=saveGame(g);
  assert.equal(foodSchedule(g,world,camp(g),1)[0],forecast);
  assert.equal(saveGame(g),before);
  g=advanceTo(g,g.hour+(24-g.hour%24));
  if(camp(g).cropTrial.phase==='harvested'){
   let step=old;
   while(step.hour<g.hour)step=elapse(reload(step),world,1);
   assert.deepEqual(step,g);
   const entries=g.ledger.filter(e=>e.label==='Cosecha experimental');
   assert.equal(entries.length,1);assert.equal(entries[0].delta,14);
   assert.equal(entries[0].good,'food');
   assert.equal(camp(g).cropTrial.harvestedFood,14);
   assert.equal(camp(g).stock.food-camp(old).stock.food+(g.ledger.filter(e=>e.label==='Raciones consumidas'&&e.turn===old.turn).reduce((a,e)=>a-e.delta,0)),forecast);
  }
  assert.ok(g.hour<300*24);
 }
});
test('crop save cannot leak into normal profile or nonexistent plot',()=>{
 const base=fieldTrial();
 const {labProfile,...normal}=base;
 assert.throws(()=>reload(normal));
 const malformed={...base,camps:[{...camp(base),cropTrial:{...camp(base).cropTrial,parcelId:999}}]};
 assert.throws(()=>reload(malformed));
 const without={...base,camps:[{...camp(base),cropTrial:{...camp(base).cropTrial,seeds:99}}]};
 assert.throws(()=>reload(without));
});
test('recolectores sin agrícolas no completan siembra ni inventan práctica de suelo',()=>{
 let g=fieldTrial();g=enableKnowledgeObservations(g,id);
 const available=camp(g).population-camp(g).children.length;
 g=setLabor(g,id,{mode:'food'});
 // Fixed adult allocation from the native job/census path.
 const n=camp(g).labor.mode==='food' ? (camp(g).population-camp(g).children.length):available;
 g=setLabor(g,id,{mode:'manual',farmers:0,gatherers:n,loggers:0,miners:0});
 g=sowCropParcel(g,id);
 const after=elapse(g,world,12);
 assert.equal(camp(after).cropTrial.phase,'sowing');
 assert.equal(camp(after).cropTrial.sow,0);
 assert.ok(camp(after).shift.food>0||camp(after).stock.food!==camp(g).stock.food);
 assert.equal(camp(after).knowledgeObservation.state.evidence.soilPreparation,undefined);
});
test('el cultivo no subvenciona la recolección silvestre ni antes ni después de activar jornadas',()=>{
 const base=fieldTrial(),c=camp(base);
 const allGather=c.population-c.children.length;
 const full=setLabor(base,id,{mode:'manual',farmers:0,gatherers:allGather,loggers:0,miners:0});
 // Holding stock, staffing and career stage constant separates the field cap.
 const blank={...full,camps:[{...camp(full),buildings:[],buildingCells:[],cropTrial:undefined,careers:{hours:0,jobs:{}}}]};
 const withField={...full,camps:[{...camp(full),careers:{hours:0,jobs:{}}}]};
 assert.equal(workReport(blank,world,camp(blank)).foodAttribution.total,workReport(withField,world,camp(withField)).foodAttribution.total);
 const legacyInCrop=g=>({...g,camps:[{...camp(g),shift:undefined,resources:undefined,careers:undefined,cropTrial:undefined}]});
 assert.equal(campProduction(legacyInCrop(blank),world,camp(legacyInCrop(blank))).food,campProduction(legacyInCrop(withField),world,camp(legacyInCrop(withField))).food);
 const onlyFarm=setLabor(base,id,{mode:'manual',farmers:allGather,gatherers:0,loggers:0,miners:0});
 assert.equal(campProduction(legacyInCrop(onlyFarm),world,camp(legacyInCrop(onlyFarm))).food,0);
 assert.equal(workReport(onlyFarm,world,camp(onlyFarm)).foodAttribution.total,0);
});
