import test from 'node:test';
import assert from 'node:assert/strict';
import {generate} from './terrain.mjs';
import {start,elapse,loadCampaign} from './calendar.mjs';
import {planFoundation} from './missions.mjs';
import {enableShifts,setLabor,saveGame,workReport} from './game.mjs';
import {attributeLegacyFood} from './productivity.mjs';
const world=generate('dirau-115'),id=1681;
function fixture(){
 let g=planFoundation(start(world.seed,0,2,'50-v1'),world,id);
 g=elapse(g,world,g.missions[0].complete);g=enableShifts(g,id);
 if(g.camps[0].shiftsPending)g=elapse(g,world,24-g.hour%24);
 return g;
}
test('atribución exacta, incluso con unidades indivisibles y producción agotada',()=>{
 assert.deepEqual(attributeLegacyFood(5,{farmers:1,gatherers:1}),{total:5,farmers:3,gatherers:2,kind:'legacy-abstract'});
 assert.deepEqual(attributeLegacyFood(0,{farmers:0,gatherers:0}),{total:0,farmers:0,gatherers:0,kind:'legacy-abstract'});
 assert.throws(()=>attributeLegacyFood(1,{farmers:0,gatherers:0}));
 for(const [f,g] of [[0,1],[1,0],[1,7],[37,11]])for(const total of [0,1,2,100,99999]){
   const a=attributeLegacyFood(total,{farmers:f,gatherers:g});
   assert.equal(a.farmers+a.gatherers,total);
   if(!f)assert.equal(a.farmers,0);
   if(!g)assert.equal(a.gatherers,0);
 }
});
test('informe de un tramo refleja solo el origen abstracto real, sin modificar guardado',()=>{
 const base=fixture(),n=44;
 for(const [farmers,gatherers] of [[0,1],[1,0],[6,6]]){
   const g=setLabor(base,id,{mode:'manual',farmers,gatherers,loggers:n-farmers-gatherers,miners:0});
   const before=saveGame(g);
   const report=workReport(g,world,g.camps[0]).foodAttribution;
   const after=elapse(g,world,1);
   assert.equal(report.total,after.camps[0].shift.food-g.camps[0].shift.food);
   assert.equal(report.farmers+report.gatherers,report.total);
   if(!farmers)assert.equal(report.farmers,0);
   if(!gatherers)assert.equal(report.gatherers,0);
   assert.equal(saveGame(g),before);
   assert.deepEqual(loadCampaign(saveGame(after),world),after);
 }
});
