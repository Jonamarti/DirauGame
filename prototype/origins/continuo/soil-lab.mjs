// A reproducible controlled scenario using the native campaign, not an idle model.
import assert from 'node:assert/strict';
import {generate} from './terrain.mjs';
import {start,elapse,loadCampaign} from './calendar.mjs';
import {planFoundation} from './missions.mjs';
import {enableShifts,enableKnowledgeObservations,startIdeaResearch,saveGame,setLabor,build,campProduction} from './game.mjs';
import {LAB_PROFILES,selectLabProfile} from './lab-profile.mjs';
const SEED='dirau-115',SITE=1681;
const camp=g=>g.camps[0];
const wait=(g,w,h)=>elapse(g,w,h);
export function prepareSoilLab(profile){
  const world=generate(SEED);
  let game=planFoundation(selectLabProfile(start(world.seed,0,2,'50-v1'),profile),world,SITE);
  game=wait(game,world,game.missions[0].complete);
  game=enableShifts(game,SITE);
  if(camp(game).shiftsPending)game=wait(game,world,24-game.hour%24);
  game=enableKnowledgeObservations(game,SITE);
  game=wait(setLabor(game,SITE,{mode:'food'}),world,48);
  game=wait(startIdeaResearch(game,world,SITE,'plantGrowth',2),world,4);
  // Controlled prerequisite fixture: technology is not the independent variable.
  game={...game,tech:['tools','sowing']};
  game=build(game,world,SITE,'field',2);
  game=wait(game,world,camp(game).construction.due-game.hour);
  game=wait(game,world,24);
  game=wait(startIdeaResearch(game,world,SITE,'soilPreparation',2),world,12);
  game=wait(game,world,48);
  const adoption=camp(game).knowledgeObservation.adoption;
  if(adoption.progress!==adoption.target)throw Error('Escenario sin difusión completa.');
  return {game,world};
}
function advanceTo(game,world,target){
  while(game.hour<target){const next=elapse(game,world,Math.min(target-game.hour,24*365));if(next.hour<=game.hour)throw Error('El escenario no avanza.');game=next;}
  return game;
}
export function runSoilLab(profile,years=[1,5,10]){
  const {game:base,world}=prepareSoilLab(profile);
  let game=build(base,world,SITE,'field',1);
  const construction=camp(game).construction, start=game.hour;
  const reports=[];
  const early=[];
  for(const hours of [58,72]){game=advanceTo(game,world,start+hours);const c=camp(game);early.push({hours,fields:c.buildings.filter(x=>x==='field').length,food:c.stock.food,wood:c.stock.wood});}
  for(const year of years){
    const target=start+Math.floor(year*365*24);
    if(target<game.hour)throw Error('Horizonte anterior al control de obra.');
    game=advanceTo(game,world,target);
    const c=camp(game);
    const restored=loadCampaign(saveGame(game),world);
    assert.deepEqual(restored,game,'Punto de control no reproducible');
    reports.push({year,hour:game.hour,population:c.population,food:c.stock.food,wood:c.stock.wood,shortage:c.shortage,fields:c.buildings.filter(x=>x==='field').length,tech:game.tech.length,foodPerDay:campProduction(game,world,c).food});
  }
  return {profile,seed:world.seed,start,constructionHours:construction.due-start,baselineHours:construction.baselineHours,adoptionBps:construction.adoptionBps,early,reports};
}
export const runSoilProfiles=(years)=>LAB_PROFILES.map(p=>runSoilLab(p.id,years));
