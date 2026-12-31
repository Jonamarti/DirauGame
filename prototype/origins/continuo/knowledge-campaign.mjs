// #233/C: opt-in observations of completed native work, not a second research
// tree. The laboratory's first observations remain separate from legacy tech.
import {createKnowledgeLaboratory, observeWork, restoreKnowledge} from './knowledge-pilot.mjs';

const allowedIdeas = new Set(['plantGrowth','soilPreparation']);
const rank = ['generalista','aprendiz','especialista','maestro','encargado','oficial'];
const natural = value => Number.isSafeInteger(value) && value >= 0;

export function enableKnowledgeObservations(game,id) {
  const camp = game.camps.find(c => c.id === id);
  if(game.pace !== 2 || !natural(game.hour) || !camp?.shift || camp.knowledgeObservation !== undefined)
    throw Error('Se requiere una localidad del ritmo nuevo con jornadas activas y sin piloto previo.');
  return {...game,camps:game.camps.map(c=>c===camp?{...c,knowledgeObservation:{
    version:1,startedAt:game.hour,nextHour:game.hour,state:createKnowledgeLaboratory(String(id)),
  }}:c)};
}

// One completed integer simulation hour is the canonical boundary. Do not
// observe on caller intervals or on planning projections. No fractional
// bucket is needed because the native worker already consumes whole hours.
export function observeCompletedHour(camp,site,hour,gains,rows) {
  const journal=camp.knowledgeObservation;
  if(journal.nextHour !== hour)throw Error('Hora de observación discontinua.');
  let state=journal.state;
  const observe=(role,context)=>{
    const row=rows.find(r=>r.key===role);
    if(!row?.people)return;
    const expertise=Math.min(3,Math.max(0,rank.indexOf(row.rank)));
    state=observeWork(state,{sequence:state.sequence+1,role,personHours:row.people,expertise,context}).state;
  };
  if(gains.food>0){
    // Native food is an aggregate. The exact forest opportunity and a
    // staffed gathering shift are the explicit habitat/production proxy;
    // no fabricated seed, stone, ember or other inventory token.
    if(site.cell.opportunity==='Madera y frutos silvestres')observe('gatherers',['wildPlants']);
    // A completed field and actual food yield are evidence of soil work.
    if(camp.buildings.includes('field'))observe('farmers',['soil']);
  }
  return {...journal,nextHour:hour+1,state};
}

export function validateKnowledgeObservations(camp,game) {
  const j=camp.knowledgeObservation;
  if(j===undefined)return;
  const invalid=()=>{throw Error('Diario de hallazgos no válido.');};
  if(game.version!==2||game.pace!==2||!camp.shift||!natural(game.hour)||!j||j.version!==1
    ||!natural(j.startedAt)||j.startedAt>game.hour||j.nextHour!==game.hour||!j.state)invalid();
  const state=restoreKnowledge(JSON.stringify(j.state));
  const elapsed=j.nextHour-j.startedAt;
  // At most two work observations per hour, no synthetic study or imported
  // knowledge in this adapter. Each camp retains an independent journal.
  if(state.site!==String(camp.id)||state.sequence>2*elapsed||state.known.length||Object.keys(state.study).length
    ||Object.keys(state.evidence).some(k=>!allowedIdeas.has(k)))invalid();
}
