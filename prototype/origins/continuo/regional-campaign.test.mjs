import test from 'node:test';
import assert from 'node:assert/strict';
import {generate} from './terrain.mjs';
import {start,elapse,loadCampaign} from './calendar.mjs';
import {planFoundation} from './missions.mjs';
import {enableShifts,setLabor,saveGame,foodSchedule,workReport} from './game.mjs';
import {selectLabProfile,WILD_PROFILE} from './lab-profile.mjs';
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
