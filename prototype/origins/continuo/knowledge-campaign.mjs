// #233/C: opt-in observations of completed native work, not a second research
// tree. The laboratory's first observations remain separate from legacy tech.
import {ATLAS_PILOT,createKnowledgeLaboratory, observeWork, restoreKnowledge,researchStatus,studyKnowledge} from './knowledge-pilot.mjs';
import {adultPopulation,workOccupants,campFoodNeed} from './demography.mjs';
import {recordChanges} from './ledger.mjs';
import {seasonalFoodConditions} from './resources.mjs';

const allowedIdeas = new Set(['plantGrowth','soilPreparation','acornProcessing']);
const rank = ['generalista','aprendiz','especialista','maestro','encargado','oficial'];
const natural = value => Number.isSafeInteger(value) && value >= 0;

export function enableKnowledgeObservations(game,id) {
  const camp = game.camps.find(c => c.id === id);
  if(game.pace !== 2 || !natural(game.hour) || !camp?.shift || camp.knowledgeObservation !== undefined)
    throw Error('Se requiere una localidad del ritmo nuevo con jornadas activas y sin piloto previo.');
  return {...game,camps:game.camps.map(c=>c===camp?{...c,knowledgeObservation:{
    version:2,startedAt:game.hour,nextHour:game.hour,state:createKnowledgeLaboratory(String(id)),adoption:null,
  }}:c)};
}

// One completed integer simulation hour is the canonical boundary. Do not
// observe on caller intervals or on planning projections. No fractional
// bucket is needed because the native worker already consumes whole hours.
export function observeCompletedHour(camp,site,hour,gains,rows,operations) {
  const journal=camp.knowledgeObservation;
  if(journal.nextHour !== hour)throw Error('Hora de observación discontinua.');
  let state=journal.state;
  const observe=(role,context,limit=Infinity)=>{
    const row=rows.find(r=>r.key===role);
    if(!row?.people)return;
    const expertise=Math.min(3,Math.max(0,rank.indexOf(row.rank)));
    state=observeWork(state,{sequence:state.sequence+1,role,personHours:Math.min(row.people,limit),expertise,context}).state;
  };
  if(gains.food>0){
    // Native food is an aggregate. The exact forest opportunity and a
    // staffed gathering shift are the explicit habitat/production proxy;
    // no fabricated seed, stone, ember or other inventory token.
    if(site.cell.opportunity==='Madera y frutos silvestres')observe('gatherers',['wildPlants']);
    // A completed field and actual food yield are evidence of soil work.
    if(!operations&&camp.buildings.includes('field'))observe('farmers',['soil']);
  }
  if(operations?.rawAcornPersonHours>0)observe('gatherers',['rawAcorns'],operations.rawAcornPersonHours);
  if(operations?.soilPersonHours>0)observe('farmers',['soil'],operations.soilPersonHours);
  // This is an aggregate local diffusion pilot, not individual mastery. Only
  // the actual staffed agricultural hour after acquisition contributes.
  let adoption=journal.adoption;
  if(journal.version===2&&adoption&&hour>=adoption.knownAt&&(operations?operations.soilPersonHours>0:gains.food>0)&&camp.buildings.includes('field')) {
    const people=operations?operations.soilPersonHours:rows.find(r=>r.key==='farmers')?.people??0;
    if(people>0&&adoption.progress<adoption.target)adoption={...adoption,
      progress:Math.min(adoption.target,adoption.progress+people),lastHour:hour};
  }
  return {...journal,nextHour:hour+1,state,...(journal.version===2?{adoption}:{})};
}

export function validateKnowledgeObservations(camp,game) {
  const j=camp.knowledgeObservation;
  if(j===undefined)return;
  const invalid=()=>{throw Error('Diario de hallazgos no válido.');};
  if(game.version!==2||game.pace!==2||!camp.shift||!natural(game.hour)||!j||![1,2].includes(j.version)
    ||!natural(j.startedAt)||j.startedAt>game.hour||j.nextHour!==game.hour||!j.state)invalid();
  const state=restoreKnowledge(JSON.stringify(j.state));
  const elapsed=j.nextHour-j.startedAt;
  // At most two work observations per hour plus one receipt per completed native
  // study. Partial progress belongs to the single campaign study slot.
  if(state.site!==String(camp.id)||state.sequence>2*elapsed+state.known.length||Object.keys(state.study).length
    ||state.known.some(k=>!allowedIdeas.has(k))||Object.keys(state.evidence).some(k=>!allowedIdeas.has(k))
    ||(state.sequence===0&&Object.keys(state.evidence).length))invalid();
  if((state.ideas.includes('acornProcessing')||Object.hasOwn(state.evidence,'acornProcessing')) &&
    (game.labProfile!=='wild-01'||!camp.regionalConfig?.known.includes('acorn')||!camp.regionalTrial))invalid();
  if(j.version===1){if(j.adoption!==undefined)invalid();return;}
  const a=j.adoption, known=state.known.includes('soilPreparation');
  if(!known){if(a!==null)invalid();return;}
  if(!a||!natural(a.knownAt)||a.knownAt<j.startedAt||a.knownAt>game.hour
    ||!natural(a.target)||a.target<48||!natural(a.progress)||a.progress>a.target
    ||(a.progress===0?a.lastHour!==null:!natural(a.lastHour)||a.lastHour<a.knownAt||a.lastHour>=game.hour))invalid();
}

// Deliberate experiment costs are provisional gameplay units, not historical
// quantities. The physical stock and shared census are the existing ones.
const experiments=Object.freeze({
  plantGrowth:{cost:{food:1,wood:1},context:['wildPlants']},
  soilPreparation:{cost:{food:1,wood:2},context:['soil']},
  acornProcessing:{cost:{food:1,wood:1},context:['rawAcorns','waterAccess']},
});
const isTeam=people=>people===1||people===2;
const validKey=key=>Object.hasOwn(experiments,key);
const duration=(key,people)=>Math.ceil(ATLAS_PILOT[key].studyHours/people);
const labelFor=study=>`Ensayo ${study.name} · hora ${study.start}`;
function means(camp,world,key,atStart=false) {
  // Water access is environmental only, not a fictional water-inventory debit.
  if(key==='acornProcessing')return camp.regionalConfig?.known.includes('acorn')
    && camp.regionalTrial?.pendingAcorns>0 && world.cells[camp.id]?.water>0;
  if(key==='plantGrowth')return world.cells[camp.id]?.opportunity==='Madera y frutos silvestres'
    &&(!atStart||camp.resources?.food>0);
  return key==='soilPreparation'&&camp.buildings.includes('field');
}
function quote(game,world,camp,key,people) {
  if(!validKey(key)||!isTeam(people))throw Error('Experimento o equipo no válido.');
  const node=ATLAS_PILOT[key], cost=experiments[key].cost;
  const result={key,name:node.name,cost:{...cost},hours:duration(key,people)};
  const state=camp?.knowledgeObservation?.state;
  let reason;
  if(!state||!camp.shift||game.pace!==2)reason='Activa primero la observación local.';
  else if(!state.ideas.includes(key))reason='idea no descubierta';
  else if(state.known.includes(key))reason='Ya conocida en esta localidad.';
  else if(game.study)reason='Hay una investigación en curso.';
  else if(people>adultPopulation(camp)-workOccupants(game,camp))reason='No hay suficientes adultos libres.';
  else if(!means(camp,world,key,true))reason='Faltan medios reales de experimentación.';
  else {
    const status=researchStatus(state,key,experiments[key].context);
    if(!status.allowed)reason=status.reason;
    else if(camp.shortage||camp.stock.food-cost.food<2*campFoodNeed(camp))reason='Conserva dos días de alimento después de pagar el ensayo.';
    else if(camp.stock.wood<cost.wood)reason='Falta madera para el ensayo.';
  }
  return {...result,reason:reason??''};
}
export function ideaResearchOptions(game,world,id,people=1) {
  const camp=game.camps.find(c=>c.id===id);
  return (camp?.knowledgeObservation?.state.ideas??[])
    .filter(validKey).map(key=>quote(game,world,camp,key,people));
}
export function startIdeaResearch(game,world,id,key,people=1){
  const camp=game.camps.find(c=>c.id===id);
  const option=quote(game,world,camp,key,people);
  if(option.reason)throw Error(option.reason);
  const study={kind:'idea',key,name:option.name,campId:id,people,start:game.hour,due:game.hour+option.hours};
  const stock={...camp.stock};
  for(const [good,n] of Object.entries(option.cost))stock[good]-=n;
  const next={...game,study,camps:game.camps.map(c=>c===camp?{...c,stock}:c),
    events:[`${camp.name} inició el ensayo: ${option.name}.`,...game.events].slice(0,24)};
  return recordChanges(game,next,labelFor(study),'idea-research');
}
export function validateIdeaStudy(saved,camps,world){
  const study=saved.study;
  const invalid=()=>{throw Error('Ensayo de conocimiento no válido.');};
  const camp=camps.find(c=>c.id===study.campId);
  const j=camp?.knowledgeObservation;
  if(saved.pace!==2||!j||!camp.shift||!validKey(study.key)||!isTeam(study.people)
    ||study.name!==ATLAS_PILOT[study.key].name||!natural(study.start)||study.start<j.startedAt
    ||study.start>saved.hour||study.due!==study.start+duration(study.key,study.people)||study.due<=saved.hour
    ||!means(camp,world,study.key)||!researchStatus(j.state,study.key,experiments[study.key].context).allowed)invalid();
  // Active short studies cannot outlive the 90-day stock ledger. Require
  // the exact start debits, never silently manufacture an unpaid study.
  for(const [good,n] of Object.entries(experiments[study.key].cost)){
    const entries=(saved.ledger??[]).filter(e=>e.kind==='idea-research'&&e.site===camp.id&&e.good===good
      &&e.label===labelFor(study)&&e.turn===1+Math.floor(study.start/24));
    if(entries.length!==1||entries[0].delta!==-n)invalid();
  }
  return study;
}
export function resolveIdeaResearch(game){
  const study=game.study;
  if(study?.kind!=='idea'||study.due!==game.hour)return game;
  const camp=game.camps.find(c=>c.id===study.campId);
  const j=camp.knowledgeObservation;
  const {state,completed}=studyKnowledge(j.state,{sequence:j.state.sequence+1,key:study.key,
    people:study.people,personHours:(study.due-study.start)*study.people,context:experiments[study.key].context});
  if(!completed)throw Error('Ensayo incompleto.');
  const adoption=j.version===2&&study.key==='soilPreparation'
    ? {knownAt:game.hour,target:Math.max(48,adultPopulation(camp)*8),progress:0,lastHour:null}
    : j.adoption;
  return {...game,study:null,camps:game.camps.map(c=>c===camp?{...c,knowledgeObservation:{...j,state,...(j.version===2?{adoption}:{})}}:c),
    events:[`${camp.name} · Conocimiento local adquirido: ${study.name}.`,...game.events].slice(0,24)};
}

// Information is the first capability; no extra food is minted by knowing it.
export function localCropConditions(game,world,id){
  const camp=game.camps.find(c=>c.id===id);
  if(!camp?.knowledgeObservation?.state.known.includes('plantGrowth'))return null;
  const cell=world.cells[id];
  return {foodPotential:cell.food,cultivable:cell.food>=40,...seasonalFoodConditions(game.hour)};
}
export function localSoilAdoptionBps(camp){
  const j=camp?.knowledgeObservation;
  if(!camp?.shift||!camp.buildings.includes('field')||!j?.state.known.includes('soilPreparation'))return 0;
  if(j.version===1)return 10000; // preserve the meaning of already published saves
  const a=j.adoption;
  return a?Math.floor(a.progress*10000/a.target):0;
}
export function localSoilPreparation(camp){return localSoilAdoptionBps(camp)>0;}
export const soilFieldHours=(baselineHours,adoptionBps,maxEffectBps=1000)=>Math.ceil(baselineHours*(100000000-adoptionBps*maxEffectBps)/100000000);

