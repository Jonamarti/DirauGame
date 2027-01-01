import test from 'node:test';
import assert from 'node:assert/strict';
import {generate} from './terrain.mjs';
import {start,elapse,loadCampaign} from './calendar.mjs';
import {planFoundation} from './missions.mjs';
import {enableShifts,setLabor,saveGame,foodSchedule,workReport,enableKnowledgeObservations,startIdeaResearch,ideaResearchOptions} from './game.mjs';
import {selectLabProfile,WILD_PROFILE} from './lab-profile.mjs';
import * as regionalApi from './regional-food.mjs';
import {enableRegionalCamp,selectRegionalGroup,regionalSources,startRegionalSurvey,cancelRegionalSurvey} from './regional-food.mjs';
import {UNIT} from './shifts.mjs';
const world=generate('dirau-115'),siteId=4560,cell=world.cells[siteId];
const habitats=['hazelPatch','pomePatch','oakPatch'],camp=g=>g.camps[0],reload=g=>loadCampaign(saveGame(g),world);
function advance(g,h){while(g.hour<h)g=elapse(g,world,Math.min(h-g.hour,24*90));return g;}
function fixture(coast,known=['estuaryOyster','genericFish']){
 let g=selectLabProfile(start(world.seed,0,2,'50-v1'),WILD_PROFILE);
 g=planFoundation(g,world,siteId);g=advance(g,g.missions[0].complete);
 g=enableRegionalCamp(g,cell,coast?[...habitats,'estuaryBedAccess']:habitats,known);
 g=enableShifts(g,siteId);if(camp(g).shiftsPending)g=advance(g,g.hour+24-g.hour%24);
 // Explicit controlled stock; start in April, not a balance certification.
 g={...g,tech:['tools'],camps:[{...camp(g),stock:{...camp(g).stock,wood:1000,food:10000}}]};
 g=setLabor(g,siteId,{mode:'manual',gatherers:8,farmers:36,loggers:0,miners:0});
 // Let the actual calendar advance to April; no group selected, so zero intake.
 return advance(g,24*(31+28+31));
}
test('regional group participates in actual game day close, receipt components and reload',()=>{
 let a=fixture(true),b=fixture(false);
 assert.throws(()=>selectRegionalGroup(b,cell,'estuaryOyster'),/no disponible/);
 a=selectRegionalGroup(a,cell,'estuaryOyster');
 const before=camp(a).stock.food,turn=a.turn,h=a.hour;
 const schedule=foodSchedule(a,world,camp(a),1),bytes=saveGame(a);
 const partial=elapse(a,world,12),mid=reload(partial);
 assert.deepEqual(mid,partial);
 assert.deepEqual(regionalSources(camp(mid).regionalShift),camp(mid).wildShift);
 const actual=elapse(mid,world,12),direct=elapse(a,world,24);
 assert.deepEqual(actual,direct);assert.equal(saveGame(a),bytes);
 const entries=actual.ledger.filter(r=>r.site===siteId&&r.turn===turn&&r.good==='food');
 const prod=entries.filter(r=>r.kind==='production');
 assert.ok(prod.length>0&&prod.every(r=>r.regionalGroups.estuaryOyster===r.delta*UNIT && r.label.includes('Ostras de estuario')));
 assert.equal(prod.reduce((n,r)=>n+r.delta,0),schedule[0]);
 assert.equal(before+entries.reduce((n,r)=>n+r.delta,0),camp(actual).stock.food);
 const inland=elapse(b,world,24);
 assert.equal(inland.ledger.filter(r=>r.site===siteId&&r.turn===b.turn&&r.good==='food'&&r.kind==='production').length,0);
 assert.deepEqual(reload(actual),actual);
 const tampered={...actual,camps:[{...camp(actual),regionalShift:{...camp(actual).regionalShift,estuaryOyster:camp(actual).regionalShift.estuaryOyster+1}}]};
 assert.throws(()=>reload(tampered),/regional/);
 const invalidLedger={...actual,ledger:actual.ledger.map(r=>r===prod[0]?{...r,regionalGroups:{...r.regionalGroups,estuaryOyster:r.regionalGroups.estuaryOyster+1}}:r)};
 assert.throws(()=>reload(invalidLedger),/libro de existencias/);
});
test('unknown group cannot be selected, no duplicate generation or retrofit of a legacy camp',()=>{
 const g=fixture(true,[]);
 assert.throws(()=>selectRegionalGroup(g,cell,'estuaryOyster'),/no disponible/);
 assert.equal(workReport(g,world,camp(g)).foodAttribution.total,0);
 assert.throws(()=>enableRegionalCamp(g,cell,habitats,[]),/antes/);
});

test('regional exploration uses real staffed hours, no edible production, and discovers only an accessible source',()=>{
 for(const coast of [true,false]){
  let g=fixture(coast,[]);
  g=setLabor(g,siteId,{mode:'manual',gatherers:3,farmers:41,loggers:0,miners:0});
  g=startRegionalSurvey(g,cell);
  const bytes=saveGame(g);
  assert.throws(()=>selectRegionalGroup(g,cell,'estuaryOyster'),/no disponible/);
  const h1=elapse(g,world,1),h2=elapse(h1,world,1);
  assert.equal(camp(h2).regionalConfig.survey.hours,6);
  assert.deepEqual(camp(h2).regionalConfig.known,[]);
  assert.equal(camp(h2).shift.food,0);
  assert.deepEqual(reload(h2),h2);
  const h3=elapse(reload(h2),world,1),direct=elapse(g,world,3);
  assert.deepEqual(h3,direct);assert.equal(saveGame(g),bytes);
  assert.deepEqual(camp(h3).regionalConfig.known,[coast?'estuaryOyster':'genericFish']);
  assert.equal(camp(h3).regionalConfig.group,null);
  assert.equal(camp(h3).regionalConfig.survey,undefined);
  assert.equal(camp(h3).shift.food,0);
  const selected=selectRegionalGroup(h3,cell,coast?'estuaryOyster':'genericFish');
  assert.ok(camp(elapse(selected,world,1)).shift.food>0);
  if(!coast)assert.throws(()=>selectRegionalGroup(h3,cell,'estuaryOyster'),/no disponible/);
 }
});
test('survey without staffed gatherers makes no progress; corrupted hidden target rejected',()=>{
 let g=fixture(true,[]);
 g=setLabor(g,siteId,{mode:'manual',gatherers:0,farmers:44,loggers:0,miners:0});
 g=startRegionalSurvey(g,cell);
 const next=elapse(g,world,4);
 assert.deepEqual(camp(next).regionalConfig.survey,{target:null,hours:0});
 assert.deepEqual(camp(next).regionalConfig.known,[]);
 const bad={...next,camps:[{...camp(next),regionalConfig:{...camp(next).regionalConfig,survey:{target:'unknownPlants',hours:1}}}]};
 assert.throws(()=>reload(bad),/Reconocimiento regional/);
 const canceled=cancelRegionalSurvey(next,cell);
 assert.equal(camp(canceled).regionalConfig.survey,undefined);
 assert.deepEqual(camp(canceled).regionalConfig.known,[]);
 assert.deepEqual(reload(canceled),canceled);
 assert.equal(camp(elapse(canceled,world,4)).shift.food,0);
});

// The only controlled stock here is the shared fixture's initial food and
// wood. Raw acorns must come from the native regional harvest.
test('la recolección real de bellotas revela el tratamiento y el estudio local no genera alimentos',()=>{
 let g=advance(fixture(true,['acorn']),24*(31+28+31+30+31+30+31+31));
 g=setLabor(g,siteId,{mode:'manual',gatherers:8,farmers:36,loggers:0,miners:0});
 g=enableKnowledgeObservations(g,siteId);
 g=selectRegionalGroup(g,cell,'acorn');
 assert.deepEqual(camp(g).knowledgeObservation.state.ideas,[]);
 assert.throws(()=>startIdeaResearch(g,world,siteId,'acornProcessing',2));
 const bytes=saveGame(g);
 const h=elapse(g,world,3);
 assert.ok(camp(h).regionalTrial.pendingAcorns>0);
 assert.equal(camp(h).shift.food,0);
 assert.ok(camp(h).knowledgeObservation.state.ideas.includes('acornProcessing'));
 assert.ok(camp(h).careers.jobs.gatherers.hours>(camp(g).careers?.jobs?.gatherers?.hours??0));
 const noWorkers=setLabor(g,siteId,{mode:'manual',gatherers:0,farmers:44,loggers:0,miners:0});
 assert.deepEqual(camp(elapse(noWorkers,world,3)).knowledgeObservation.state.ideas,[]);
 assert.equal(camp(elapse(noWorkers,world,3)).regionalTrial.pendingAcorns,0);
 const noRaw={...h,camps:[{...camp(h),regionalTrial:{...camp(h).regionalTrial,pendingAcorns:0}}]};
 assert.throws(()=>startIdeaResearch(noRaw,world,siteId,'acornProcessing',2),/medios reales/);
 assert.ok(!camp(h).knowledgeObservation.state.known.includes('acornProcessing'));
 assert.deepEqual(reload(h),h);assert.equal(saveGame(g),bytes);
 const quote=ideaResearchOptions(h,world,siteId,2).find(o=>o.key==='acornProcessing');
 assert.equal(quote.reason,'');
 const started=startIdeaResearch(h,world,siteId,'acornProcessing',2);
 assert.equal(camp(started).stock.food,camp(h).stock.food-1);
 assert.equal(camp(started).stock.wood,camp(h).stock.wood-1);
 const mid=elapse(started,world,quote.hours-1);
 assert.ok(!camp(mid).knowledgeObservation.state.known.includes('acornProcessing'));
 const unpaid={...mid,ledger:mid.ledger.filter(r=>r.kind!=='idea-research')};
 assert.throws(()=>reload(unpaid),/Ensayo de conocimiento/);
 const end=elapse(reload(mid),world,1);
 assert.deepEqual(end,elapse(started,world,quote.hours));
 assert.ok(camp(end).knowledgeObservation.state.known.includes('acornProcessing'));
 assert.equal(camp(end).shift.food,0); assert.ok(camp(end).regionalTrial.pendingAcorns>=camp(h).regionalTrial.pendingAcorns);
 assert.ok(!end.tech.includes('acornProcessing'));
});

test('una partida regional reserva bellota real y sólo entrega raciones al completar trabajo',()=>{
 let g=advance(fixture(true,['acorn']),24*(31+28+31+30+31+30+31+31));
 g=setLabor(g,siteId,{mode:'manual',gatherers:8,farmers:36,loggers:0,miners:0});
 g=enableKnowledgeObservations(g,siteId);g=selectRegionalGroup(g,cell,'acorn');
 g=elapse(g,world,24);
 assert.ok(camp(g).regionalTrial.pendingAcorns>=2*UNIT);
 assert.throws(()=>regionalApi.startAcornProcessing(g,cell),/conocimiento/);
 g=startIdeaResearch(g,world,siteId,'acornProcessing',2);g=elapse(g,world,8);
 g=setLabor(g,siteId,{mode:'manual',gatherers:2,farmers:42,loggers:0,miners:0});
 const raw=camp(g).regionalTrial.pendingAcorns, start=regionalApi.startAcornProcessing(g,cell);
 assert.equal(camp(start).regionalTrial.pendingAcorns,raw-2*UNIT);
 assert.equal(camp(start).stock.food,camp(g).stock.food);
 assert.throws(()=>regionalApi.startAcornProcessing(start,cell));
 assert.throws(()=>selectRegionalGroup(start,cell,'acorn'));
 assert.throws(()=>startRegionalSurvey(start,cell));
 const beforeForecast=saveGame(start);foodSchedule(start,world,camp(start),1);
 assert.equal(saveGame(start),beforeForecast);
 const mid=elapse(start,world,3);
 assert.equal(camp(mid).regionalTrial.processing.active.work,6);
 assert.equal(camp(mid).shift.food,0); assert.deepEqual(reload(mid),mid);
 const noWorkers=setLabor(mid,siteId,{mode:'manual',gatherers:0,farmers:44,loggers:0,miners:0});
 assert.equal(camp(elapse(noWorkers,world,1)).regionalTrial.processing.active.work,6);
 const end=elapse(reload(mid),world,1);assert.deepEqual(end,elapse(start,world,4));
 assert.equal(camp(end).regionalTrial.processing.active,null);
 assert.equal(camp(end).regionalTrial.processing.consumed,2*UNIT);
 assert.equal(camp(end).regionalTrial.processing.output,UNIT);
 assert.equal(camp(end).regionalTrial.processing.loss,UNIT);
 assert.equal(camp(end).regionalShift.acorn,UNIT);
 const closed=advance(end,end.hour+24-end.hour%24);
 const credit=closed.ledger.filter(r=>r.site===siteId&&r.kind==='production'&&r.regionalGroups?.acorn);
 assert.equal(credit.reduce((n,r)=>n+r.delta,0),1);
 assert.match(credit[0].label,/Bellotas tratadas/);assert.deepEqual(reload(closed),closed);
 const later=elapse(closed,world,24);
 assert.equal(camp(later).regionalTrial.processing.output,UNIT);
 assert.equal(later.ledger.filter(r=>r.site===siteId&&r.kind==='production'&&r.regionalGroups?.acorn).reduce((n,r)=>n+r.delta,0),1);
 const corrupt={...mid,camps:[{...camp(mid),regionalTrial:{...camp(mid).regionalTrial,processing:{...camp(mid).regionalTrial.processing,output:UNIT}}}]};
 assert.throws(()=>reload(corrupt),/procesamiento/);
});
