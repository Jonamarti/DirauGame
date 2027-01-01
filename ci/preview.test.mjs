import test from 'node:test';
import assert from 'node:assert/strict';
import {previewStatus,renderBadge,buildPreview,catalog} from './preview.mjs';
import {mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {join} from 'node:path';
const sha='a'.repeat(40);
test('green and failed checks remain previews, never stable',()=>{
 assert.equal(previewStatus('success','success'),'preview-green');
 for(const [u,b] of [['success','failure'],['failure','success'],['failure','failure']]){
  assert.equal(previewStatus(u,b),'preview-red');assert.match(renderBadge(u,b,sha),/PRUEBAS FALLIDAS/);
 }
 assert.match(renderBadge('success','success',sha),/no estable/);
});
test('unfinished and unverified checks do not publish; source identifier is validated',()=>{
 for(const bad of ['cancelled','skipped','',undefined])assert.throws(()=>previewStatus('success',bad),/incomplete/);
 assert.throws(()=>renderBadge('success','failure','not-a-commit'),/invalid commit/);
});
test('static preview packaging after a red outcome preserves the warning and relative link',async()=>{
 const output=await mkdtemp(join(tmpdir(),'dirau-preview-check-'));
 try{
   await buildPreview({output,unit:'failure',browser:'success',sha});
   assert.match(await readFile(join(output,'preview','index.html'),'utf8'),/PRUEBAS FALLIDAS/);
   assert.match(await readFile(join(output,'index.html'),'utf8'),/href=".\/preview\//);
   assert.match(await readFile(join(output,'preview','index.html'),'utf8'),/href=".\/maplab\//);
   assert.match(await readFile(join(output,'preview','index.html'),'utf8'),/href=".\/continuo\/index\.html"/);
   const continuous=join(output,'preview','continuo');
   assert.match(await readFile(join(continuous,'index.html'),'utf8'),/PRUEBAS FALLIDAS/);
   for(const name of ['styles.css','game.mjs','map.mjs','terrain.mjs','ui.mjs','development.mjs','politics.mjs','campaign-ui.mjs','territory.mjs','timebar.mjs','timebar.css','calendar.mjs','civil.mjs','demography.mjs','census.mjs','labor.mjs','shifts.mjs','careers.mjs','resources.mjs','productivity.mjs','jobs.mjs','craft.mjs','recipes.mjs','logistics.mjs','visibility.mjs','missions.mjs','ledger.mjs','economy-ui.mjs','economy.css','graph.css','research-plan.mjs','population-ui.mjs','research-ui.mjs','knowledge-pilot.mjs','knowledge-campaign.mjs','opening-profile.mjs','lab-profile.mjs','crop-cycle.mjs','wild-food.mjs','source-receipts.mjs','regional-food.mjs','DirauGame-239-catalogo.json']){
     const [actual,source]=await Promise.all([
       readFile(join(continuous,name)),
       readFile(new URL('../prototype/origins/continuo/'+name,import.meta.url)),
     ]);
     assert.deepEqual(actual,source);
   }
   // The shipped module graph must actually load; byte equality alone missed
   // the new observation module when its imports were absent from the list.
   const fromPackage=name=>import(pathToFileURL(join(continuous,name)).href);
   const {start,elapse,loadCampaign}=await fromPackage('calendar.mjs');
   const {generate}=await fromPackage('terrain.mjs');
   const {planFoundation}=await fromPackage('missions.mjs');
   const {saveGame,enableShifts,enableKnowledgeObservations,setLabor,startIdeaResearch,build,localCropConditions}=await fromPackage('game.mjs');
   await fromPackage('research-ui.mjs');
   const world=generate('dirau-115');
   const opening=planFoundation(start(world.seed,0,2,'50-v1'),world,1681);
   const camp=elapse(opening,world,opening.missions[0].complete);
   assert.equal(camp.camps[0].population,50);
   assert.deepEqual(loadCampaign(saveGame(camp),world),camp);
   let active=enableShifts(camp,1681);
   if(active.camps[0].shiftsPending)active=elapse(active,world,24-active.hour%24);
   active=enableKnowledgeObservations(active,1681);
   active=elapse(setLabor(active,1681,{mode:'food'}),world,48);
   assert.ok(active.camps[0].knowledgeObservation.state.ideas.includes('plantGrowth'));
   const studying=startIdeaResearch(active,world,1681,'plantGrowth',2);
   const completed=elapse(loadCampaign(saveGame(studying),world),world,4);
   assert.deepEqual(completed.camps[0].knowledgeObservation.state.known,['plantGrowth']);
   assert.equal(completed.study,null);
   assert.ok(localCropConditions(completed,world,1681).cultivable);
   const construction=build({...completed,tech:['tools','sowing']},world,1681,'field',2);
   assert.equal(construction.camps[0].construction.kind,'field-hour');
   const built=elapse(construction,world,construction.camps[0].construction.due-construction.hour);
   assert.ok(built.camps[0].buildings.includes('field'));
   const maplab=await readFile(join(output,'preview','maplab','index.html'),'utf8');
   assert.match(maplab,/PRUEBAS FALLIDAS/);
   assert.match(maplab,/window\.maplab=/);
 }finally{await rm(output,{recursive:true,force:true})}
});

test('only one explicit, safe change per experiment, removable without changing the baseline',async t=>{
  const output=await mkdtemp(join(tmpdir(),'dirau-catalog-'));
  t.after(()=>rm(output,{recursive:true,force:true}));
  const directory=pathToFileURL(output+'/');
  const file=join(output,'trial.json');
  const base={id:'trial',label:'Ensayo'};
  for(const changes of [{},{hub:60},{hub:80,port:90},{hub:-1},{port:101},{port:1.5},
    {hub:75,id:'principal'},{hub:75,label:'Principal'},{hub:75,label:'</script>'},{hub:75,code:'x'}]){
    await writeFile(file,JSON.stringify({...base,...changes}));
    await assert.rejects(catalog(directory),/Invalid experiment/);
  }
  const build=async()=>{
    await buildPreview({output,unit:'success',browser:'success',sha,directory});
    return readFile(join(output,'preview','index.html'),'utf8');
  };
  await rm(file);
  const clean=await build();
  await writeFile(file,JSON.stringify({...base,hub:90}));
  assert.match(await build(),/"id":"trial"/);
  await rm(file);
  assert.equal(await build(),clean);
});

// Exercise the exact simulation module that buildPreview embeds in the artifact.
import '../prototype/cabinet/check.mjs';
import '../prototype/cabinet/balance.test.mjs';
import '../prototype/cabinet/crisis.test.mjs';
import '../prototype/cabinet/population.test.mjs';
import '../prototype/cabinet/services.test.mjs';
import '../prototype/cabinet/terms.test.mjs';
import '../prototype/cabinet/parallel.test.mjs';
import '../prototype/cabinet/council.test.mjs';
import '../prototype/cabinet/market.test.mjs';
import '../prototype/cabinet/medieval.test.mjs';

import '../prototype/maplab/check.mjs';
import '../prototype/cabinet/tribes.test.mjs';
import '../prototype/origins/test.mjs';
import '../prototype/origins/v4/clock.test.mjs';
import '../prototype/origins/v4/history.test.mjs';
import '../prototype/origins/v4/stock.test.mjs';
import '../prototype/origins/v4/learning.test.mjs';
import '../prototype/origins/v4/travel.test.mjs';
import '../prototype/origins/v4/economy.test.mjs';
import '../prototype/origins/v4/game.test.mjs';
import '../prototype/origins/v4/contact.test.mjs';
import '../prototype/origins/v4/world.test.mjs';
import '../prototype/origins/continuo/terrain.test.mjs';
import '../prototype/origins/continuo/game.test.mjs';
import '../prototype/origins/continuo/politics.test.mjs';
import '../prototype/origins/continuo/timebar.test.mjs';
import '../prototype/origins/continuo/territory.test.mjs';
import '../prototype/origins/continuo/calendar.test.mjs';
import '../prototype/origins/continuo/development.test.mjs';
import '../prototype/origins/continuo/missions.test.mjs';
import '../prototype/origins/continuo/visibility.test.mjs';
import '../prototype/origins/continuo/demography.test.mjs';
import '../prototype/origins/continuo/ledger.test.mjs';
import '../prototype/origins/continuo/census.test.mjs';
import '../prototype/origins/continuo/labor.test.mjs';
import '../prototype/origins/continuo/jobs.test.mjs';
import '../prototype/origins/continuo/craft.test.mjs';
import '../prototype/origins/continuo/logistics.test.mjs';
import '../prototype/origins/continuo/economic-cycle.test.mjs';
import '../prototype/origins/continuo/labor-campaign.test.mjs';
import '../prototype/origins/continuo/shifts.test.mjs';
import '../prototype/origins/continuo/shifts-campaign.test.mjs';
import '../prototype/origins/continuo/careers.test.mjs';
import '../prototype/origins/continuo/resources.test.mjs';
import '../prototype/origins/continuo/productivity.test.mjs';
import '../prototype/origins/continuo/knowledge-pilot.test.mjs';
import '../prototype/origins/continuo/knowledge-campaign.test.mjs';
import '../prototype/origins/continuo/idea-research.test.mjs';
import '../prototype/origins/continuo/knowledge-effects.test.mjs';
import '../prototype/origins/continuo/opening-profile.test.mjs';
import '../prototype/origins/continuo/legacy-foundation.test.mjs';

import "../prototype/origins/continuo/lab-profile.test.mjs";

import "../prototype/origins/continuo/wild-food.test.mjs";
import "../prototype/origins/continuo/wild-campaign.test.mjs";
import "../prototype/origins/continuo/source-receipts.test.mjs";

import '../prototype/origins/continuo/DirauGame-239.test.mjs';
import '../prototype/origins/continuo/regional-food.test.mjs';
import '../prototype/origins/continuo/regional-campaign.test.mjs';
