import test from 'node:test';
import assert from 'node:assert/strict';
import {generate} from './terrain.mjs';
import {start,elapse,loadCampaign} from './calendar.mjs';
import {planFoundation} from './missions.mjs';
import {enableShifts,enableKnowledgeObservations,startIdeaResearch,ideaResearchOptions,saveGame,research,build,setLabor,setResearchPlan,campProduction} from './game.mjs';
import {availableWorkers} from './development.mjs';
import {census} from './census.mjs';

const world=generate('dirau-115'), forest=1681;
const local=g=>g.camps[0], journal=g=>local(g).knowledgeObservation.state;
const reload=g=>loadCampaign(saveGame(g),world);
function found(){
  let g=planFoundation(start(world.seed,0,2,'50-v1'),world,forest);
  g=elapse(g,world,g.missions[0].complete);
  g=enableShifts(g,forest);
  if(local(g).shiftsPending)g=elapse(g,world,24-g.hour%24);
  return enableKnowledgeObservations(g,forest);
}
function ready(){
  const g=elapse(setLabor(found(),forest,{mode:'food'}),world,48);
  assert.ok(journal(g).ideas.includes('plantGrowth'));
  return g;
}
test('no se puede investigar una idea no descubierta ni un nodo no conectado',()=>{
  const g=found();
  assert.throws(()=>startIdeaResearch(g,world,forest,'plantGrowth',1),/idea/);
  assert.throws(()=>startIdeaResearch(g,world,forest,'tools',1));
  assert.deepEqual(ideaResearchOptions(g,world,forest,1),[]);
});
test('paga una vez, reserva trabajadores de la misma investigación y requiere tiempo',()=>{
  const base=ready();
  const g=startIdeaResearch(base,world,forest,'plantGrowth',2);
  assert.equal(g.study.kind,'idea');
  assert.equal(g.study.due,g.hour+4);
  assert.equal(local(g).stock.food,local(base).stock.food-1);
  assert.equal(local(g).stock.wood,local(base).stock.wood-1);
  assert.equal(availableWorkers(g,local(g)),availableWorkers(base,local(base))-2);
  assert.equal(census(g,local(g)).researchers,2);
  assert.deepEqual(journal(g).known,[]);
  assert.throws(()=>research(g,world,forest,'tools',1),/investigación/);
  assert.throws(()=>startIdeaResearch(g,world,forest,'plantGrowth',1),/investigación/);
  const mid=elapse(g,world,3);
  assert.equal(mid.study.kind,'idea');
  assert.deepEqual(journal(mid).known,[]);
  const done=elapse(reload(mid),world,1);
  assert.equal(done.study,null);
  assert.deepEqual(journal(done).known,['plantGrowth']);
  assert.deepEqual(done.tech,base.tech);
  assert.equal(census(done,local(done)).researchers,0);
  assert.equal(done.ledger.filter(e=>e.kind==='idea-research').length,2);
  assert.deepEqual(done,elapse(g,world,4));
  assert.deepEqual(reload(done),done);
  assert.throws(()=>startIdeaResearch(done,world,forest,'plantGrowth',1),/conocida/);
});
test('equipo doble termina antes y los saltos y recargas dan el mismo resultado',()=>{
  const base=ready();
  const a=startIdeaResearch(base,world,forest,'plantGrowth',1);
  const b=startIdeaResearch(base,world,forest,'plantGrowth',2);
  assert.equal(a.study.due-a.hour,8);
  assert.equal(b.study.due-b.hour,4);
  let split=a;
  for(let i=0;i<24;i++)split=elapse(reload(split),world,1);
  assert.deepEqual(split,elapse(a,world,24));
});
test('reserva alimentaria, medios y expediente manipulado se rechazan sin gastar nada',()=>{
  const base=ready();
  const poor={...base,camps:[{...local(base),stock:{...local(base).stock,wood:0}}]};
  const bytes=saveGame(poor);
  assert.throws(()=>startIdeaResearch(poor,world,forest,'plantGrowth',1));
  assert.equal(saveGame(poor),bytes);
  const active=startIdeaResearch(base,world,forest,'plantGrowth',1);
  assert.throws(()=>reload({...active,study:{...active.study,due:active.study.due+1}}));
  assert.throws(()=>reload({...active,ledger:active.ledger.filter(e=>e.kind!=='idea-research')}));
  assert.throws(()=>reload({...active,study:{...active.study,people:3}}));
});

test('la investigación reduce la producción efectiva durante sus horas, no durante las siguientes',()=>{
  const base=setLabor(ready(),forest,{mode:'balanced'});
  const g=startIdeaResearch(base,world,forest,'plantGrowth',2);
  const mid=elapse(g,world,4), control=elapse(base,world,4);
  assert.ok(local(mid).shift.food<local(control).shift.food);
  const next=elapse(mid,world,1), nextControl=elapse(control,world,1);
  assert.equal(local(next).shift.food-local(mid).shift.food,local(nextControl).shift.food-local(control).shift.food);
});

test('la preparación del suelo necesita el campo terminado y el saber vegetal local',()=>{
  let g=ready();
  // Prepared old-catalog prefix; then an actual build command and production.
  g={...g,tech:['tools','sowing']};
  g=build(g,world,forest,'field',2);
  g=elapse(g,world,24*local(g).construction.remaining);
  assert.ok(local(g).buildings.includes('field'));
  g=elapse(g,world,24);
  assert.ok(journal(g).ideas.includes('soilPreparation'));
  assert.throws(()=>startIdeaResearch(g,world,forest,'soilPreparation',1),/requisitos/);
  g=elapse(startIdeaResearch(g,world,forest,'plantGrowth',2),world,4);
  const study=startIdeaResearch(g,world,forest,'soilPreparation',2);
  assert.equal(study.study.due-study.hour,12);
  assert.equal(local(study).stock.wood,local(g).stock.wood-2);
  const done=elapse(study,world,12);
  assert.deepEqual(journal(done).known,['plantGrowth','soilPreparation']);
  assert.deepEqual(done.tech,['tools','sowing']);
  assert.deepEqual(reload(done),done);
});

test('un ensayo que concluye a medianoche no compite con el cierre ni el plan automático',()=>{
  const base=elapse(ready(),world,20);
  assert.equal(base.hour%24,20);
  const a=startIdeaResearch(base,world,forest,'plantGrowth',2);
  const planned=setResearchPlan(a,world,{campId:forest,sector:'food',people:1,reserve:2});
  assert.equal(planned.study.kind,'idea');
  const end=elapse(reload(planned),world,4);
  assert.equal(end.hour%24,0);
  assert.equal(end.study,null);
  assert.deepEqual(journal(end).known,['plantGrowth']);
  assert.deepEqual(end,elapse(elapse(planned,world,3),world,1));
  assert.deepEqual(reload(end),end);
});

test('iniciar a las 23:00 no concede horas de investigación ficticias a medianoche',()=>{
  const base=elapse(ready(),world,23);
  const study=startIdeaResearch(base,world,forest,'plantGrowth',1);
  const midnight=elapse(study,world,1);
  assert.equal(midnight.hour%24,0);
  assert.equal(midnight.study.due-midnight.hour,7);
  assert.deepEqual(journal(midnight).known,[]);
  assert.deepEqual(elapse(reload(midnight),world,7),elapse(study,world,8));
});
test('el pronóstico de producción del día libera el equipo al vencer el ensayo',()=>{
  const base=setLabor(ready(),forest,{mode:'balanced'});
  const g=startIdeaResearch(base,world,forest,'plantGrowth',2);
  const before=saveGame(g);
  const expected=campProduction(g,world,local(g));
  assert.equal(saveGame(g),before);
  const done=elapse(g,world,24);
  for(const [good,qty] of Object.entries(expected)){
    const actual=done.ledger.filter(e=>e.good===good&&e.turn===g.turn&&e.kind==='production')
      .reduce((n,e)=>n+e.delta,0);
    assert.equal(qty,actual);
  }
});
