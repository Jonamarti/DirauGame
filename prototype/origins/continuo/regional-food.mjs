// Laboratory-only adapter for #239: groups are cohorts of fixed-point food,
// not individually simulated fruits. Never allocate a second parent reserve.
import catalog from './DirauGame-239-catalogo.json' with {type:'json'};
import {civil} from './civil.mjs';
import {SOURCES,sourceSpec,dailyWildBudget,createWild,wildHour} from './wild-food.mjs';
import {settleSources} from './source-receipts.mjs';
import {UNIT} from './shifts.mjs';
const parameters=catalog.fixture.syntheticParameters;
const GROUPS=Object.freeze({
 hazelnut:'plants',acorn:'plants',pome:'plants',unknownPlants:'plants',
 estuaryOyster:'fish',genericFish:'fish',game:'game'
});
const names=Object.freeze(Object.keys(GROUPS));
const knownGroups=names.filter(k=>k!=='unknownPlants');
const groupData=Object.fromEntries(catalog.groups.map(g=>[g.id,g]));
const valid=n=>Number.isSafeInteger(n)&&n>=0;
// Provisional laboratory units, not historical yields or food preparation advice.
export const ACORN_BATCH=Object.freeze({raw:2*UNIT,output:UNIT,hours:8});
function validateAcornProcessing(q,pending,hour){
 if(!q||q.version!==1||!['initial','harvested','consumed','output','loss'].every(k=>valid(q[k]))||
   !Number.isSafeInteger(q.initial+q.harvested)||q.consumed%ACORN_BATCH.raw!==0||
   q.output!==q.consumed/2||q.loss!==q.consumed-q.output||
   (q.active!==null&&(!q.active||!valid(q.active.start)||q.active.start>hour||!valid(q.active.work)||q.active.work>=ACORN_BATCH.hours||q.active.work>(hour-q.active.start)*ACORN_BATCH.hours))||
   pending+q.consumed+(q.active?ACORN_BATCH.raw:0)!==q.initial+q.harvested)throw Error('Registro de procesamiento no válido.');
 return {...q,active:q.active?{...q.active}:null};
}
const sum=map=>Object.values(map).reduce((a,b)=>a+b,0);
const empty=()=>Object.fromEntries(names.map(k=>[k,0]));
const habitatNames=Object.freeze(catalog.groups.filter(g=>g.origin==='wild').map(g=>g.requiresHabitat).sort());
function normalizeHabitat(habitat){
 if(!Array.isArray(habitat)||habitat.some(k=>!habitatNames.includes(k))||new Set(habitat).size!==habitat.length)
  throw Error('Hábitat regional no válido');
 return [...habitat].sort();
}
function split(total,weights){
 const rows=Object.entries(weights).map(([k,w])=>({k,n:BigInt(total)*BigInt(w)}));
 const den=rows.reduce((n,r)=>n+BigInt(weights[r.k]),0n);
 if(!den)throw Error('Cuota regional vacía');
 const result=Object.fromEntries(rows.map(r=>[r.k,Number(r.n/den)]));
 rows.sort((a,b)=>a.n%den>b.n%den?-1:a.n%den<b.n%den?1:a.k.localeCompare(b.k,'en'));
 for(const r of rows.slice(0,total-sum(result))) result[r.k]++;
 return result;
}
function weights(habitat){
 const h=normalizeHabitat(habitat),p=parameters.plantShares;
 const plants={hazelnut:0,acorn:0,pome:0,unknownPlants:0};
 for(const k of Object.keys(p)) plants[h.includes(groupData[k].requiresHabitat)?k:'unknownPlants']+=p[k];
 const oyster=h.includes('estuaryBedAccess')?parameters.oysterShareOfFishWithAccess:0;
 return {plants,fish:{estuaryOyster:oyster,genericFish:parameters.denominator-oyster},game:{game:parameters.denominator}};
}
function partition(parent,habitat){
 const w=weights(habitat);
 return {...split(parent.plants,w.plants),...split(parent.fish,w.fish),...split(parent.game,w.game)};
}
export function regionalSources(groups){
 if(!groups||Object.keys(groups).length!==names.length||names.some(k=>!valid(groups[k])))throw Error('Reserva regional no válida');
 return Object.fromEntries(SOURCES.map(s=>[s,names.filter(k=>GROUPS[k]===s).reduce((n,k)=>n+groups[k],0)]));
}
export const regionalCapacity=(cell,habitat)=>partition(sourceSpec(cell),habitat);
export const regionalDailyBudget=(cell,habitat,hour)=>partition(dailyWildBudget(cell,hour),habitat);
export function createRegional(cell,habitat,hour=0){
 if(!valid(hour))throw Error('Hora no válida');civil(hour);
 const h=normalizeHabitat(habitat),capacity=regionalCapacity(cell,h);
 return {version:1,catalogId:catalog.catalogId,siteId:cell.id,hour,habitat:h,capacity,stocks:{...capacity},pendingAcorns:0};
}
export function restoreRegional(state,cell){
 if(!state||state.version!==1||state.catalogId!==catalog.catalogId||state.siteId!==cell.id||!valid(state.hour)||!valid(state.pendingAcorns))
  throw Error('Reserva regional no válida');
 const h=normalizeHabitat(state.habitat),capacity=regionalCapacity(cell,h);
 regionalSources(state.stocks);regionalSources(state.capacity);
 if(names.some(k=>state.capacity[k]!==capacity[k]||state.stocks[k]>capacity[k]))throw Error('Reserva regional no válida');
 const processing=state.processing===undefined?undefined:validateAcornProcessing(state.processing,state.pendingAcorns,state.hour);
 return {...state,habitat:h,capacity,stocks:{...state.stocks},...(processing===undefined?{}:{processing})};
}
function validatedKnowledge(known){
 if(!Array.isArray(known)||known.some(k=>!knownGroups.includes(k))||new Set(known).size!==known.length)throw Error('Conocimiento regional no válido');
 return new Set(known);
}
export function visibleRegional(state,known){
 const ids=validatedKnowledge(known);
 return knownGroups.filter(k=>ids.has(k)&&state.capacity[k]>0);
}
function seasonFactor(group,hour){
 const data=groupData[group];
 if(!data)return parameters.denominator;
 if(data.season.preferredMonths.includes(civil(hour).month))return parameters.peakAccessible;
 return group==='estuaryOyster'?parameters.offPeakOysterAccessible:parameters.offPeakPlantAccessible;
}
export function regionalHour(prior,cell,workers,assignment,known){
 const state=restoreRegional(prior,cell),ids=validatedKnowledge(known);
 if(!valid(workers)||!assignment||Object.values(assignment).some(n=>!valid(n))||sum(assignment)>workers)throw Error('Horas-persona no válidas');
 if(Object.keys(assignment).some(k=>!knownGroups.includes(k)))throw Error('Grupo regional no válido');
 const recovered=empty(),removed=empty(),edible=empty(),stock={...state.stocks};
 const budget=state.hour%24===0?regionalDailyBudget(cell,state.habitat,state.hour):empty();
 for(const k of names){
  recovered[k]=Math.min(state.capacity[k]-stock[k],budget[k]);
  stock[k]+=recovered[k];
  const work=assignment[k]??0;
  if(!work||!ids.has(k)||!state.capacity[k])continue;
  // Same native hourly rate, scoped to this group's share and seasonal factor.
  // Temporary full state only quotes the rate; it is never credited to storage.
  const source=GROUPS[k],workMap=Object.fromEntries(SOURCES.map(s=>[s,s===source?work:0]));
  const native=wildHour(createWild(cell,state.hour),cell,state.hour,work,workMap).gains[source];
  const share=weights(state.habitat)[source][k]??0;
  const gain=Number(BigInt(native)*BigInt(share)/BigInt(parameters.denominator)*BigInt(seasonFactor(k,state.hour))/BigInt(parameters.denominator));
  removed[k]=Math.min(stock[k],gain);stock[k]-=removed[k];
  if(k!=='acorn')edible[k]=removed[k]; // raw acorns wait for an explicit, future processing transaction
 }
 const rawAcorns=removed.acorn, pendingAcorns=state.pendingAcorns+rawAcorns;
 if(!valid(pendingAcorns))throw Error('Reserva regional no válida');
 let processing=state.processing,processedWork=0;
 if(processing){
   processing={...processing,harvested:processing.harvested+rawAcorns};
   if(processing.active){
     if(sum(assignment)!==0)throw Error('Procesamiento incompatible con recolección.');
     processedWork=Math.min(workers,ACORN_BATCH.hours-processing.active.work);
     const work=processing.active.work+processedWork;
     if(work===ACORN_BATCH.hours){
       processing={...processing,active:null,consumed:processing.consumed+ACORN_BATCH.raw,
        output:processing.output+ACORN_BATCH.output,loss:processing.loss+ACORN_BATCH.raw-ACORN_BATCH.output};
       edible.acorn=ACORN_BATCH.output;
     }else processing={...processing,active:{...processing.active,work}};
   }
   processing=validateAcornProcessing(processing,pendingAcorns,state.hour+1);
 }
 return {state:{...state,hour:state.hour+1,stocks:stock,pendingAcorns,...(processing===undefined?{}:{processing})},processedWork,
  recovered,removed,rawAcorns,removedTotal:sum(removed),edibleTotal:sum(edible),edibleGroups:edible,edibleSources:regionalSources(edible),parentStocks:regionalSources(stock)};
}

// Structured group receipt that projects exactly onto the existing three-source
// ledger. A group never represents a second increment of stock.
export const emptyRegionalFood=empty;
function validFood(map,total){
 try{regionalSources(map);}catch{throw Error('Acumulador regional no válido');}
 if(!valid(total)||!valid(sum(map))||sum(map)!==total)throw Error('Acumulador regional no válido');
 return {...map};
}
export function accrueRegional(prior,gains,total){
 const a=validFood(prior,sum(prior)),b=validFood(gains,total);
 const result=Object.fromEntries(names.map(k=>[k,a[k]+b[k]]));
 return validFood(result,sum(a)+total);
}
export function settleRegional(grouped){
 const remainder=validFood(grouped,sum(grouped));
 const legacy=settleSources(regionalSources(remainder),sum(remainder));
 const receipts=legacy.receipts.map(receipt=>{
  const required=receipt.source==='mixed'?receipt.components:{[receipt.source]:receipt.quantity*UNIT};
  const groups=empty();
  for(const source of SOURCES){
   let need=required[source]??0;
   for(const k of names.filter(k=>GROUPS[k]===source)){
    const take=Math.min(remainder[k],need);groups[k]=take;remainder[k]-=take;need-=take;
   }
   if(need)throw Error('Acumulador regional no conciliado');
  }
  return {...receipt,groups};
 });
 if(SOURCES.some(k=>regionalSources(remainder)[k]!==legacy.remainder[k]))throw Error('Acumulador regional no conciliado');
 return {legacy,receipts,remainder};
}

// Opt into the existing wild-01 lab at a fresh settlement, without a new tab
// or a migration of older campaigns. Habitat/known are declared scenario inputs.
export function enableRegionalCamp(game,cell,habitat,known=[]){
 const camp=game.camps.find(c=>c.id===cell.id);
 if(game.labProfile!=='wild-01'||!camp||camp.shift||camp.shiftsPending||camp.resources||camp.regionalConfig)
  throw Error('Activa el catálogo regional antes de empezar jornadas.');
 const config={habitat:normalizeHabitat(habitat),known:[...validatedKnowledge(known)].sort(),group:null};
 return {...game,camps:game.camps.map(c=>c===camp?{...c,regionalConfig:config}:c)};
}
// Laboratory observation: a provisional eight person-hours to identify a
// possible source. Actual habitat, availability and season gate work; survey
// never harvests food or reveals the identities of unavailable groups.
export const SURVEY_HOURS=8;
function availableObservation(state,known,hour){
 const ids=validatedKnowledge(known);
 return knownGroups.find(k=>!ids.has(k)&&state.capacity[k]>0&&state.stocks[k]>0&&seasonFactor(k,hour)>0)??null;
}
export function startRegionalSurvey(game,cell){
 const camp=game.camps.find(c=>c.id===cell.id),cfg=camp?.regionalConfig;
 if(game.labProfile!=='wild-01'||!camp?.shift||!cfg||cfg.survey||camp.regionalTrial?.processing?.active)
  throw Error('Reconocimiento regional no disponible.');
 return {...game,camps:game.camps.map(c=>c===camp?{...c,regionalConfig:{...cfg,group:null,survey:{target:null,hours:0}}}:c)};
}
export function cancelRegionalSurvey(game,cell){
 const camp=game.camps.find(c=>c.id===cell.id),cfg=camp?.regionalConfig;
 if(game.labProfile!=='wild-01'||!camp?.shift||!cfg?.survey)
  throw Error('Reconocimiento regional no activo.');
 const {survey,...rest}=cfg;
 return {...game,camps:game.camps.map(c=>c===camp?{...c,regionalConfig:rest}:c)};
}
export function regionalSurveyHour(config,state,hour,workers){
 if(!config?.survey)return null;
 if(!valid(workers)||!valid(hour))throw Error('Reconocimiento regional no válido.');
 const target=availableObservation(state,config.known,hour);
 if(!target||!workers)return {config,worked:0,discovered:null};
 const prior=config.survey.target===target?config.survey.hours:0;
 const worked=Math.min(workers,SURVEY_HOURS-prior), hours=prior+worked;
 if(hours<SURVEY_HOURS)return {config:{...config,survey:{target,hours}},worked,discovered:null};
 const {survey,...rest}=config;
 return {config:{...rest,known:[...rest.known,target].sort()},worked,discovered:target};
}
export function selectRegionalGroup(game,cell,group){
 const camp=game.camps.find(c=>c.id===cell.id),cfg=camp?.regionalConfig;
 if(!cfg||game.labProfile!=='wild-01'||camp.regionalTrial?.processing?.active||!visibleRegional(createRegional(cell,cfg.habitat,game.hour),cfg.known).includes(group))
  throw Error('Grupo regional no disponible.');
 const {survey,...rest}=cfg;
 return {...game,camps:game.camps.map(c=>c===camp?{...c,regionalConfig:{...rest,group}}:c)};
}
export function startAcornProcessing(game,cell){
 const camp=game.camps.find(c=>c.id===cell.id),cfg=camp?.regionalConfig,trial=camp?.regionalTrial;
 if(game.labProfile!=='wild-01'||!camp?.shift||!cfg||!trial||!cfg.known.includes('acorn')||
   !camp.knowledgeObservation?.state.known.includes('acornProcessing'))throw Error('Falta conocimiento regional del tratamiento.');
 if(cfg.survey||trial.processing?.active||!(cell.water>0)||trial.pendingAcorns<ACORN_BATCH.raw)
   throw Error('Procesamiento no disponible: requiere bellotas, acceso al agua y recolectores.');
 const prior=trial.processing??{version:1,initial:trial.pendingAcorns,harvested:0,consumed:0,output:0,loss:0,active:null};
 const pendingAcorns=trial.pendingAcorns-ACORN_BATCH.raw;
 const processing=validateAcornProcessing({...prior,active:{start:game.hour,work:0}},pendingAcorns,game.hour);
 return {...game,camps:game.camps.map(c=>c===camp?{...c,regionalConfig:{...cfg,group:null},regionalTrial:{...trial,pendingAcorns,processing}}:c)};
}
export function validateRegionalSite(camp,game,cell){
 const cfg=camp.regionalConfig;
 if(!cfg){
  if(camp.regionalTrial!==undefined||camp.regionalShift!==undefined)throw Error('Reserva regional fuera del catálogo.');
  return;
 }
 if(game.labProfile!=='wild-01'||!Array.isArray(cfg.habitat)||!Array.isArray(cfg.known))throw Error('Catálogo regional no válido.');
 const fresh=createRegional(cell,cfg.habitat,game.hour);
 const known=[...validatedKnowledge(cfg.known)].sort();
 if(JSON.stringify(cfg.habitat)!==JSON.stringify(fresh.habitat)||JSON.stringify(cfg.known)!==JSON.stringify(known)||
   (cfg.group!==null&&!visibleRegional(fresh,known).includes(cfg.group)))throw Error('Catálogo regional no válido.');
 if(cfg.survey!==undefined){
  const q=cfg.survey;
  if(!camp.shift||cfg.group!==null||!q||!valid(q.hours)||q.hours>=SURVEY_HOURS||
    (q.target===null?q.hours!==0:!knownGroups.includes(q.target)||known.includes(q.target)||fresh.capacity[q.target]===0||q.hours===0))
   throw Error('Reconocimiento regional no válido.');
 }
 if(camp.regionalTrial){
  const trial=restoreRegional(camp.regionalTrial,cell);
  if(trial.processing&&(!camp.knowledgeObservation?.state.known.includes('acornProcessing')||!(cell.water>0)||
     (trial.processing.active&&(cfg.group!==null||cfg.survey))))throw Error('Registro de procesamiento no válido.');
  if(trial.hour!==game.hour||!camp.wildTrial||JSON.stringify(trial.habitat)!==JSON.stringify(cfg.habitat)||
    SOURCES.some(k=>regionalSources(trial.stocks)[k]!==camp.wildTrial.stocks[k]))throw Error('Reserva regional no conciliada.');
 }else if(camp.wildTrial)throw Error('Falta reserva regional.');
 if(camp.shift){
  try{const map=validFood(camp.regionalShift,camp.shift.food);
   if(SOURCES.some(k=>regionalSources(map)[k]!==camp.wildShift[k]))throw Error();
  }catch{throw Error('Acumulador regional no conciliado.');}
 }else if(camp.regionalShift!==undefined)throw Error('Acumulador regional sin jornadas.');
}
export function validateRegionalReceipt(entry){
 const g=entry.regionalGroups;
 if(g===undefined)return true;
 try{return entry.good==='food'&&entry.kind==='production'&&entry.delta>0&&
  validFood(g,entry.delta*UNIT)!==null;}catch{return false;}
}

const labels={...Object.fromEntries(catalog.groups.map(g=>[g.id,g.label])),genericFish:'Pesca general',game:'Caza',unknownPlants:'Plantas sin identificar'};
export const regionalGroupLabel=id=>labels[id]??id;
export function regionalReceiptLabel(receipt){
 const bits=names.filter(k=>receipt.groups[k]>0).map(k=>(k==='acorn'?'Bellotas tratadas':regionalGroupLabel(k))+': '+receipt.groups[k]);
 return ('Producción regional: '+bits.join('; ')).slice(0,200);
}

// Explicit synthetic cases. The map seed is not evidence that an estuary
// really existed: this flag is the one controlled scenario variable.
export function regionalScenario(game,cell,variant){
 if(!['coast','inland','coast-unknown','inland-unknown'].includes(variant))throw Error('Escenario regional no válido.');
 const habitat=[...catalog.fixture.commonHabitat,...(variant.startsWith('coast')?['estuaryBedAccess']:[])];
 const known=variant.endsWith('-unknown')?[]:knownGroups.filter(k=>regionalCapacity(cell,habitat)[k]>0);
 return enableRegionalCamp(game,cell,habitat,known);
}
