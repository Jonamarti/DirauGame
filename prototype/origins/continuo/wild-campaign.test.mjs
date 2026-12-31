import test from 'node:test';
import assert from 'node:assert/strict';
import {generate} from './terrain.mjs';
import {start,elapse,loadCampaign} from './calendar.mjs';
import {planFoundation} from './missions.mjs';
import {enableShifts,selectWildSource,setLabor,saveGame,campProduction,foodSchedule,workReport,enableKnowledgeObservations} from './game.mjs';
import {selectLabProfile,WILD_PROFILE,CROP_PROFILE,assertLabMatch} from './lab-profile.mjs';
import {sourceSpec,SOURCES} from './wild-food.mjs';
import {UNIT} from './shifts.mjs';
const world=generate('dirau-115'),forest=1681;
const camp=g=>g.camps[0],reload=g=>loadCampaign(saveGame(g),world);
function advance(g,h){while(g.hour<h)g=elapse(g,world,Math.min(h-g.hour,24*90));return g;}
function prepare(profile=WILD_PROFILE,id=forest){
 let g=selectLabProfile(start(world.seed,0,2,'50-v1'),profile);
 g=planFoundation(g,world,id);g=advance(g,g.missions[0].complete);
 if(profile===WILD_PROFILE)assert.equal(campProduction(g,world,camp(g)).food,0);
 g=enableShifts(g,id);
 if(camp(g).shiftsPending)g=advance(g,g.hour+24-g.hour%24);
 // Supplies are controlled fixture only; not a natural survival demonstration.
 g={...g,tech:['tools'],camps:[{...camp(g),stock:{...camp(g).stock,food:10000,wood:1000}}]};
 const workers=camp(g).population-camp(g).children.length;
 return reload(setLabor(g,id,{mode:'manual',farmers:0,gatherers:workers,loggers:0,miners:0}));
}
test('native wild profile: same winter work budget, no double extraction, source switch',()=>{
 const base=prepare(),initial=sourceSpec(world.cells[forest]);
 const plants=selectWildSource(base,forest,'plants'),game=selectWildSource(base,forest,'game'),fish=selectWildSource(base,forest,'fish');
 const a=workReport(plants,world,camp(plants)),b=workReport(game,world,camp(game)),c=workReport(fish,world,camp(fish));
 assert.ok(a.wildGains.plants>0&&b.wildGains.game>a.wildGains.plants);
 assert.equal(a.wildGains.game,0);assert.equal(c.foodAttribution.total,0);
 assert.equal(a.foodAttribution.kind,'wild-separated');
 const g=elapse(game,world,1),t=camp(g).wildTrial;
 assert.equal(t.stocks.game,initial.game-b.wildGains.game);
 assert.equal(t.stocks.plants,initial.plants);assert.equal(camp(g).shift.food,b.wildGains.game);
 assert.equal(camp(g).resources.food,SOURCES.reduce((n,k)=>n+t.stocks[k],0));
 assert.deepEqual(reload(g),g);assert.throws(()=>assertLabMatch(g,CROP_PROFILE));
 const bytes=saveGame(g);assert.equal(campProduction(g,world,camp(g)).food,foodSchedule(g,world,camp(g),1)[0]);assert.equal(saveGame(g),bytes);
});
test('native source accounting, year portion and replay by hours vs reload, saved stock invariant',()=>{
 const base=selectWildSource(prepare(),forest,'game');
 let a=advance(base,base.hour+24*40),b=base;
 while(b.hour<a.hour)b=elapse(reload(b),world,Math.min(24,a.hour-b.hour));
 assert.deepEqual(a,b);assert.ok(camp(a).wildTrial.stocks.game<sourceSpec(world.cells[forest]).game);
 const bad={...a,camps:[{...camp(a),resources:{...camp(a).resources,food:0}}]};
 assert.throws(()=>reload(bad),/Reserva silvestre no conciliada/);
 let {labProfile,...normal}=a;assert.throws(()=>reload({...normal,labProfile:CROP_PROFILE}),/fuera del laboratorio/);
});
test('no plant observation from hunting alone; zero labour zero production',()=>{
 let g=enableKnowledgeObservations(prepare(),forest);g=selectWildSource(g,forest,'game');
 const a=elapse(g,world,12);
 assert.equal(camp(a).knowledgeObservation.state.evidence.plantGrowth,undefined);
 const workers=camp(g).population-camp(g).children.length;
 const noGather=setLabor(g,forest,{mode:'manual',farmers:workers,gatherers:0,loggers:0,miners:0});
 assert.equal(workReport(noGather,world,camp(noGather)).foodAttribution.total,0);
});
test('actual coast cell offers fish while normal and crop-only profiles stay distinct',()=>{
 const g=selectWildSource(prepare(WILD_PROFILE,681),681,'fish');
 assert.ok(workReport(g,world,camp(g)).wildGains.fish>0);
 const old=prepare(CROP_PROFILE);assert.throws(()=>selectWildSource(old,forest,'fish'));
 assert.equal(workReport(old,world,camp(old)).wildGains,undefined);
});

test('mixed source is the playable default and preserves a real shared worker budget',()=>{
 const base=prepare(),explicit=selectWildSource(base,forest,'mixed');
 const a=workReport(base,world,camp(base)),b=workReport(explicit,world,camp(explicit));
 assert.deepEqual(a.wildGains,b.wildGains);
 assert.ok(a.wildGains.plants>0&&a.wildGains.game>0);
 const next=elapse(base,world,1);
 assert.equal(camp(next).shift.food,a.foodAttribution.total);
 assert.deepEqual(reload(next),next);
});
test('daily source receipts match aggregate forecast, retain fractions, and never leak to other profiles',()=>{
 let g=prepare(),start=g.hour;
 const initialBytes=saveGame(g);
 assert.equal(start%24,0);
 const forecasts=foodSchedule(g,world,camp(g),5);
 assert.equal(saveGame(g),initialBytes);
 for(let i=0;i<5;i++){
  const before=camp(g).stock.food,turn=g.turn;
  const middle=elapse(g,world,12);
  assert.equal(SOURCES.reduce((n,k)=>n+camp(middle).wildShift[k],0),camp(middle).shift.food);
  const tampered={...middle,camps:[{...camp(middle),wildShift:{...camp(middle).wildShift,plants:camp(middle).wildShift.plants+1}}]};
  assert.throws(()=>reload(tampered),/Acumulador/);
  const chosen=elapse(reload(middle),world,12);
  assert.deepEqual(chosen,elapse(g,world,24));
  const rows=chosen.ledger.filter(r=>r.site===forest&&r.turn===turn&&r.good==='food');
  const production=rows.filter(r=>r.kind==='production');
  assert.ok(production.every(r=>r.label.startsWith('Producción silvestre')));
  assert.equal(production.reduce((n,r)=>n+r.delta,0),forecasts[i]);
  assert.equal(before+rows.reduce((n,r)=>n+r.delta,0),camp(chosen).stock.food);
  assert.equal(SOURCES.reduce((n,k)=>n+camp(chosen).wildShift[k],0),camp(chosen).shift.food);
  assert.ok(camp(chosen).shift.food<UNIT);
  g=chosen;
 }
 const crop=prepare(CROP_PROFILE);assert.equal(camp(crop).wildShift,undefined);
 const bad={...crop,camps:[{...camp(crop),wildShift:{plants:0,game:0,fish:0}}]};
 assert.throws(()=>reload(bad),/Acumulador silvestre fuera/);
});
