import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {loadCampaign,elapse,start} from './calendar.mjs';
import {saveGame,SAVE_KEY} from './game.mjs';
import {planFoundation} from './missions.mjs';
import {generate} from './terrain.mjs';
import {tribalOrigin} from './visibility.mjs';
const {source,key,snapshots}=JSON.parse(readFileSync(new URL('./legacy-foundation.fixture.json',import.meta.url)));
const world=generate('dirau-115');
test('fixtures come from previous public campaign format; no migration of the save slot',()=>{
 assert.equal(source,'4ee4d7188d040ab9ceb081814c7eed5af2d1e502');
 assert.equal(key,SAVE_KEY);
 assert.equal(loadCampaign(JSON.stringify(snapshots[39]),world).camps.length,1);
});
for(const hour of [1,3,15]) test('preserve old foundation at hour '+hour+' until completion and reload',()=>{
 const snapshot=snapshots[hour], mission=snapshot.missions[0];
 assert.notEqual(mission.path[0],tribalOrigin(snapshot,world));
 const restored=loadCampaign(JSON.stringify(snapshot),world);
 assert.deepEqual(restored.missions,[mission]);
 assert.equal(restored.hour,hour);
 const reloaded=loadCampaign(saveGame(restored),world);
 assert.deepEqual(reloaded,restored);
 const finished=elapse(reloaded,world,mission.complete-hour);
 assert.equal(finished.missions.length,0);
 assert.equal(finished.camps.length,1);
 assert.equal(finished.camps[0].id,mission.to);
 assert.equal(finished.camps[0].population,24);
});
test('new native origin still roundtrips',()=>{
 const g=planFoundation(start(world.seed),world,25*world.width+157,'Vega');
 assert.equal(g.missions[0].path[0],tribalOrigin(g,world));
 assert.deepEqual(loadCampaign(saveGame(g),world),g);
});
test('invalid path and cargo remain rejected',()=>{
 for(const bad of [{...snapshots[1].missions[0],path:[snapshots[1].missions[0].to]},{...snapshots[1].missions[0],cargo:{food:0,wood:10,copper:0}}]){
   assert.throws(()=>loadCampaign(JSON.stringify({...snapshots[1],missions:[bad]}),world),/misiones/);
 }
});
