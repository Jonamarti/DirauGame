import test from 'node:test';
import assert from 'node:assert/strict';
import {generate} from './terrain.mjs';
import {start,elapse,loadCampaign} from './calendar.mjs';
import {planFoundation} from './missions.mjs';
import {enableShifts,enableKnowledgeObservations,startIdeaResearch,saveGame,setLabor,build,developmentOptions,localCropConditions,campProduction} from './game.mjs';
import {census} from './census.mjs';

const world=generate('dirau-115'),id=1681;
const camp=g=>g.camps[0], journal=g=>camp(g).knowledgeObservation.state;
const reload=g=>loadCampaign(saveGame(g),world);
function ready(){
  let g=planFoundation(start(world.seed,0,2,'50-v1'),world,id);
  g=elapse(g,world,g.missions[0].complete);
  g=enableShifts(g,id);
  if(camp(g).shiftsPending)g=elapse(g,world,24-g.hour%24);
  g=enableKnowledgeObservations(g,id);
  return elapse(setLabor(g,id,{mode:'food'}),world,48);
}
function farm(){
  let g=ready();
  g=elapse(startIdeaResearch(g,world,id,'plantGrowth',2),world,4);
  g={...g,tech:['tools','sowing']};
  g=build(g,world,id,'field',2);
  assert.equal(camp(g).construction.kind,'field-hour');
  assert.equal(camp(g).construction.prepared,false);
  g=elapse(g,world,camp(g).construction.due-g.hour);
  return elapse(g,world,24);
}
test('el crecimiento vegetal revela información del terreno y estaciones sin cambiar existencias',()=>{
  const base=ready();
  assert.equal(localCropConditions(base,world,id),null);
  const known=elapse(startIdeaResearch(base,world,id,'plantGrowth',2),world,4);
  const bytes=saveGame(known);
  const report=localCropConditions(known,world,id);
  assert.equal(report.foodPotential,world.cells[id].food);
  assert.equal(report.cultivable,true);
  assert.equal(report.current.name,'Invierno');
  assert.deepEqual(report.seasons.map(s=>s.percent),[100,110,85,105]);
  assert.equal(saveGame(known),bytes);
  const {knowledgeObservation,...ordinary}=camp(known);
  assert.deepEqual(campProduction(known,world,camp(known)),campProduction({...known,camps:[ordinary]},world,ordinary));
  assert.deepEqual(localCropConditions(reload(known),world,id),report);
});
test('la preparación reduce el tiempo de una segunda parcela real, no el coste ni los demás edificios',()=>{
  const prior=farm();
  assert.ok(journal(prior).ideas.includes('soilPreparation'));
  const paid=elapse(startIdeaResearch(prior,world,id,'soilPreparation',2),world,12);
  const unprepared=elapse(prior,world,12);
  const a=build(paid,world,id,'field',1), b=build(unprepared,world,id,'field',1);
  const job=camp(a).construction, ordinary=camp(b).construction;
  assert.equal(job.prepared,true);
  assert.equal(ordinary.prepared,false);
  assert.equal(job.baselineHours,ordinary.due-ordinary.start);
  assert.equal(job.due-job.start,Math.ceil(job.baselineHours*0.9));
  assert.equal(camp(a).stock.wood,camp(paid).stock.wood-6);
  assert.equal(camp(a).stock.food,camp(paid).stock.food-4);
  assert.equal(census(a,camp(a)).builders,1);
  assert.equal(camp(a).buildings.length,camp(paid).buildings.length);
  const mid=elapse(a,world,job.due-a.hour-1);
  assert.ok(camp(mid).construction);
  const done=elapse(reload(mid),world,1);
  assert.equal(camp(done).construction,null);
  assert.equal(camp(done).buildings.length,camp(paid).buildings.length+1);
  assert.equal(census(done,camp(done)).builders,0);
  assert.deepEqual(done,elapse(a,world,job.due-a.hour));
  assert.deepEqual(reload(done),done);
  assert.equal(camp(build(paid,world,id,'housing',1)).construction.kind,undefined);
});

test('la parcela preparada conserva su pago y plazo al recargar, con producción nueva sólo tras construir',()=>{
  let g=farm();
  g=elapse(startIdeaResearch(g,world,id,'soilPreparation',2),world,12);
  g=build(g,world,id,'field',2);
  const c=camp(g).construction;
  assert.throws(()=>reload({...g,camps:[{...camp(g),construction:{...c,due:c.due-1}}]}));
  assert.throws(()=>reload({...g,ledger:g.ledger.filter(e=>!(e.kind==='build'&&e.label.includes('hora '+c.start+' ·')))}));
  const near=elapse(g,world,c.due-g.hour-1);
  assert.equal(camp(near).buildings.length,camp(g).buildings.length);
  assert.equal(camp(near).construction.due-near.hour,1);
  assert.deepEqual(reload(near),near);
  const done=elapse(near,world,1);
  assert.equal(camp(done).buildings.length,camp(g).buildings.length+1);
});

test('pronóstico al cerrar una parcela en mitad de la jornada: no anticipa su rendimiento',()=>{
  let g=farm();
  g=elapse(startIdeaResearch(g,world,id,'soilPreparation',2),world,12);
  g=build(g,world,id,'field',2);
  const job=camp(g).construction;
  // Enter the civil day containing the deadline while the project is live.
  const midnight=job.due-job.due%24;
  if(midnight>g.hour)g=elapse(g,world,midnight-g.hour);
  assert.ok(camp(g).construction);
  assert.ok(job.due-g.hour<24);
  const predicted=campProduction(g,world,camp(g));
  const done=elapse(g,world,24-g.hour%24);
  for(const [good,qty] of Object.entries(predicted)){
    const actual=done.ledger.filter(e=>e.good===good&&e.turn===g.turn&&e.kind==='production')
      .reduce((n,e)=>n+e.delta,0);
    assert.equal(qty,actual);
  }
  assert.ok(camp(done).buildings.length>camp(g).buildings.length);
});
