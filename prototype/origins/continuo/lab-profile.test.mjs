import test from 'node:test';
import assert from 'node:assert/strict';
import {LAB_PROFILES,selectLabProfile,labSaveKey,assertLabMatch} from './lab-profile.mjs';
import {start,loadCampaign,elapse} from './calendar.mjs';
import {generate} from './terrain.mjs';
import {build,saveGame} from './game.mjs';
import {prepareSoilLab,runSoilLab} from './soil-lab.mjs';
const world=generate('dirau-115'),site=1681;
test('una sola variable, misma partida inicial y almacenamiento separado',()=>{
  const normal=start(world.seed,0,2,'50-v1');
  const keys=new Set([labSaveKey('base')]);
  for(const {id} of LAB_PROFILES){
    const variant=selectLabProfile(normal,id),{labProfile,...rest}=variant;
    assert.deepEqual(rest,normal);keys.add(labSaveKey('base',id));
    assert.deepEqual(loadCampaign(saveGame(variant),world),variant);
    assert.throws(()=>assertLabMatch(variant,undefined));
    assert.throws(()=>assertLabMatch(normal,id));
    assert.equal(assertLabMatch(variant,id),variant);
    assert.throws(()=>selectLabProfile(variant,id));
  }
  assert.equal(keys.size,5);assert.throws(()=>selectLabProfile(normal,'other'));
  assert.throws(()=>loadCampaign(saveGame({...normal,labProfile:'oops'}),world));
});
test('comparar cuatro perfiles en el mismo estado y obra, sin atajos ni cambios de coste',()=>{
  const [control,...rest]=LAB_PROFILES.map(p=>({p,...prepareSoilLab(p.id)}));
  const stripped=g=>{const {labProfile,...x}=g;return x};
  const durations=[];
  for(const {p,game,world} of [control,...rest]){
    assert.deepEqual(stripped(game),stripped(control.game));
    const begun=build(game,world,site,'field',1),job=begun.camps[0].construction;
    durations.push(job.due-job.start);assert.equal(job.adoptionBps,10000);
    assert.equal(begun.camps[0].stock.food,game.camps[0].stock.food-4);
    assert.equal(begun.camps[0].stock.wood,game.camps[0].stock.wood-6);
    const reloaded=loadCampaign(saveGame(begun),world);assert.deepEqual(reloaded,begun);
    assert.equal(elapse(reloaded,world,job.due-game.hour).camps[0].buildings.filter(x=>x==='field').length,2);
  }
  assert.deepEqual(durations,[72,69,65,58]);
});
test('ejecuciones de escenario repetidas son deterministas',()=>{
  assert.deepEqual(runSoilLab('soil-10',[.02]),runSoilLab('soil-10',[.02]));
});
