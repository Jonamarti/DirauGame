import test from 'node:test';
import assert from 'node:assert/strict';
import {generate} from './terrain.mjs';
import {start, elapse, loadCampaign} from './calendar.mjs';
import {planFoundation} from './missions.mjs';
import {enableShifts, enableKnowledgeObservations, setLabor, saveGame, campProduction, foodSchedule} from './game.mjs';
import {workHour, workplace} from './productivity.mjs';
import {production} from './game.mjs';

const world=generate('dirau-115');
const forest=1681;
const reload=g=>loadCampaign(saveGame(g),world);
function founded(id=forest,pace=2){
  let g=planFoundation(start(world.seed,0,pace),world,id);
  g=elapse(g,world,g.missions[0].complete);
  g=enableShifts(g,id);
  if(g.camps[0].shiftsPending)g=elapse(g,world,24-g.hour%24);
  return g;
}
function gathering(g,n=1){
  const id=g.camps[0].id;
  return setLabor(g,id,{mode:'manual',farmers:0,gatherers:n,loggers:g.camps[0].population-n,miners:0});
}
const local=g=>g.camps[0].knowledgeObservation;

test('el piloto requiere campaña de ritmo nuevo, jornadas activas y activación explícita',()=>{
  const g=founded();
  assert.equal(local(g),undefined);
  assert.throws(()=>enableKnowledgeObservations(g,-1));
  assert.throws(()=>enableKnowledgeObservations(founded(forest,1),forest));
  const noShift={...g,camps:[{...g.camps[0],shift:undefined}]};
  assert.throws(()=>enableKnowledgeObservations(noShift,forest));
  const activated=enableKnowledgeObservations(g,forest);
  assert.equal(local(activated).nextHour,g.hour);
  assert.deepEqual(local(activated).state.ideas,[]);
  assert.throws(()=>enableKnowledgeObservations(activated,forest));
  assert.deepEqual(reload(activated),activated);
});

test('la recolección real en un bosque revela ideas sin desbloquear producción ni tecnología existente',()=>{
  const g=gathering(founded(),1);
  const a=enableKnowledgeObservations(g,forest);
  const observed=elapse(a,world,24);
  const ordinary=elapse(g,world,24);
  assert.ok(local(observed).state.ideas.includes('plantGrowth'));
  assert.deepEqual(local(observed).state.known,[]);
  const {knowledgeObservation,...camp}=observed.camps[0];
  assert.deepEqual({...observed,camps:[camp]},ordinary);
  assert.deepEqual(reload(observed),observed);
});

test('un salto, horas individuales y recarga intermedia producen el mismo estado completo',()=>{
  const a=enableKnowledgeObservations(gathering(founded(),1),forest);
  const expected=elapse(a,world,24);
  let split=a;
  for(let i=0;i<24;i++)split=elapse(reload(split),world,1);
  assert.deepEqual(split,expected);
  const partial=elapse(a,world,3);
  assert.ok(local(partial).state.evidence.plantGrowth>0);
  assert.equal(local(partial).state.ideas.length,0);
  assert.deepEqual(elapse(reload(partial),world,21),expected);
});

test('el pronóstico no genera evidencia ni altera la campaña',()=>{
  const a=enableKnowledgeObservations(gathering(founded(),1),forest);
  const before=saveGame(a);
  campProduction(a,world,a.camps[0]); foodSchedule(a,world,a.camps[0],10);
  assert.equal(saveGame(a),before);
  assert.equal(local(a).state.sequence,0);
});

test('sin recolectores o sin oportunidad silvestre no se inventan hallazgos',()=>{
  for(const [id,n] of [[forest,0],[5157,1]]){
    const a=enableKnowledgeObservations(gathering(founded(id),n),id);
    const b=elapse(a,world,12);
    assert.deepEqual(local(b).state.ideas,[]);
    assert.deepEqual(local(b).state.evidence,{});
  }
});

test('una reserva agotada no suma observaciones aunque existan trabajadores',()=>{
  const g=elapse(gathering(founded(),1),world,1);
  const a=enableKnowledgeObservations(g,forest);
  const camp={...a.camps[0],resources:{food:0,wood:0,copper:0}};
  const next=workHour(camp,workplace(a,camp,world.cells[forest],production(world.cells[forest])),a.hour,false,true);
  assert.equal(next.knowledgeObservation.state.sequence,0);
  assert.equal(next.knowledgeObservation.nextHour,a.hour+1);
});

test('el guardado rechaza journal de otra localidad, horas futuras y conocimiento sintético',()=>{
  const a=enableKnowledgeObservations(gathering(founded(),1),forest);
  const change=patch=>({...a,camps:[{...a.camps[0],knowledgeObservation:{...local(a),...patch}}]});
  assert.throws(()=>reload(change({nextHour:a.hour+1})));
  assert.throws(()=>reload(change({state:{...local(a).state,site:'other'}})));
  assert.throws(()=>reload(change({state:{...local(a).state,known:['plantGrowth']}})));
});

test('las horas con cambios de profesión no inventan experiencia y sobreviven a la recarga',()=>{
  const a=enableKnowledgeObservations(gathering(founded(),1),forest);
  const mid=elapse(a,world,5);
  const rest=gathering(reload(mid),0);
  const b=elapse(rest,world,7);
  assert.deepEqual(local(b).state,local(mid).state);
  const resumed=gathering(reload(b),1);
  const end=elapse(resumed,world,12);
  let split=resumed;
  for(let i=0;i<12;i++)split=elapse(reload(split),world,1);
  assert.deepEqual(split,end);
  assert.ok(local(end).state.ideas.includes('plantGrowth'));
});

test('el cultivo real puede dar ideas de suelo tras observar plantas, no antes',()=>{
  const base=gathering(founded(),1);
  const a=enableKnowledgeObservations(base,forest);
  let b=elapse(a,world,24);
  assert.ok(local(b).state.ideas.includes('plantGrowth'));
  b={...b,tech:['tools','sowing']};
  const populated={...b.camps[0],stock:{...b.camps[0].stock,wood:100,food:100},buildings:['field'],buildingCells:[forest]};
  b=reload({...b,camps:[populated]});
  b=setLabor(b,forest,{mode:'manual',farmers:10,gatherers:0,loggers:b.camps[0].population-10,miners:0});
  const {knowledgeObservation,...ordinaryCamp}=b.camps[0];
  const noDiscovery=enableKnowledgeObservations({...b,camps:[ordinaryCamp]},forest);
  const blocked=elapse(noDiscovery,world,12);
  assert.deepEqual(local(blocked).state.ideas,[]);
  assert.deepEqual(local(blocked).state.evidence,{});
  const result=elapse(b,world,12);
  assert.ok(local(result).state.ideas.includes('soilPreparation'));
  assert.ok(!local(result).state.ideas.includes('sowing'));
  assert.deepEqual(reload(result),result);
});
