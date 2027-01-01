// #233/A: isolated Orígenes fixture. Candidate nodes for the existing atlas;
// no runtime, inventory, UI or save migration changes. All numbers are lab
// fixtures in integer person-hours, not calibrated historical durations.
const node = (name, roles, context, threshold, idea, requires, studyHours, studyContext, useContext, effect) =>
  ({name,roles,context,threshold,idea,requires,studyHours,studyContext,useContext,effect});
const raw = {
  stoneSelection: node('Identificación de piedras útiles',['gatherers','miners'],['stone'],8,[],[],8,['stone'],['stone'],'resource:stone'),
  stoneFlakes: node('Talla de lascas',['artisans'],['stone'],16,[['stoneSelection']],[['stoneSelection']],8,['stone'],['stoneFlake'],'recipe:stoneFlake'),
  tools: node('Herramientas',['artisans'],['stone'],24,[['stoneFlakes'],['stonePolish']],[['stoneFlakes'],['stonePolish']],16,['stone'],['stoneTool'],'equipment:stoneTool'),
  stoneHandle: node('Enmangado',['artisans','loggers'],['wood','stone'],24,[['tools']],[['tools']],24,['wood','stone'],['handledTool'],'equipment:handledTool'),
  stonePolish: node('Pulido de piedra',['artisans'],['stone','abrasive'],32,[['stoneSelection']],[['stoneSelection']],32,['stone','abrasive'],['polishedTool'],'equipment:polishedTool'),
  repairTools: node('Reparación de herramientas',['artisans','loggers'],['damagedTool'],24,[['tools']],[['tools']],16,['damagedTool'],['damagedTool'],'recipe:repairTool'),
  fireKeeping: node('Conservación del fuego',['gatherers','artisans'],['embers'],16,[],[],8,['embers'],['hearth','dryFuel'],'capability:maintainFire'),
  fire: node('Obtención de fuego',['gatherers','artisans'],['dryFuel'],24,[['fireKeeping']],[['fireKeeping']],16,['dryFuel'],['hearth','dryFuel'],'capability:fire'),
  hearth: node('Hogar protegido',['builders','artisans'],['clay','embers'],24,[['fireKeeping']],[['fireKeeping']],24,['clay'],['hearth'],'building:hearth'),
  cooking: node('Cocción de alimentos',['artisans','gatherers'],['rawFood','embers'],20,[['fireKeeping']],[['fireKeeping'],['fire']],16,['rawFood','embers'],['hearth','rawFood'],'recipe:cookedFood'),
  plantGrowth: node('Observación del crecimiento vegetal',['gatherers','farmers'],['wildPlants'],12,[],[],8,['wildPlants'],['wildPlants'],'knowledge:plantGrowth'),
  seedSelection: node('Selección de semillas',['gatherers','farmers'],['seeds'],24,[['plantGrowth']],[['plantGrowth']],16,['seeds'],['selectedSeed'],'recipe:selectedSeed'),
  sowing: node('Siembra',['farmers','gatherers'],['seeds','soil'],40,[['seedSelection']],[['seedSelection','tools'],['seedSelection','soilPreparation']],32,['seeds','soil'],['selectedSeed','cultivatedPlot'],'capability:sowing'),
  soilPreparation: node('Preparación del terreno',['farmers'],['soil'],32,[['plantGrowth']],[['plantGrowth']],24,['soil'],['preparedPlot'],'capability:prepareSoil'),
  rotation: node('Rotación de cultivos',['farmers'],['cultivatedPlot'],120,[['sowing']],[['sowing']],96,['cultivatedPlot'],['cultivatedPlot','rotationPlan'],'capability:cropRotation'),
  acornProcessing: node('Tratamiento de bellotas',['gatherers'],['rawAcorns'],24,[],[],16,['rawAcorns','waterAccess'],['rawAcorns','waterAccess'],'recipe:processedAcorns'),
  foodDrying: node('Secado de alimentos',['gatherers','artisans'],['rawFood'],20,[],[],16,['rawFood'],['dryingRack','rawFood'],'recipe:driedFood'),
};
function freeze(value) {
  if(value && typeof value==='object') { Object.values(value).forEach(freeze); Object.freeze(value); }
  return value;
}
export const ATLAS_PILOT = freeze(raw);
const keys = Object.keys(ATLAS_PILOT);
const roles = new Set(Object.values(ATLAS_PILOT).flatMap(n=>n.roles));
const contexts = new Set(Object.values(ATLAS_PILOT).flatMap(n=>[...n.context,...n.studyContext,...n.useContext]));
const integer = (n,low=0,high=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n)&&n>=low&&n<=high;
const id = value => typeof value==='string' && /^[a-zA-Z0-9_-]{1,80}$/.test(value);
const pathsMet = (paths,available)=>paths.length===0||paths.some(path=>path.every(k=>available.includes(k)));
const has = (provided,wanted)=>wanted.every(x=>provided.includes(x));
function checkList(value, allowed, label) {
  if(!Array.isArray(value)||new Set(value).size!==value.length||value.some(v=>!allowed.has(v))) throw Error(label);
}
function getNode(key) {
  if(!Object.hasOwn(ATLAS_PILOT,key)) throw Error('Nodo desconocido.');
  return ATLAS_PILOT[key];
}
export function validateCatalog(catalog) {
  for (const [key,n] of Object.entries(catalog)) {
    if(!id(key)||!n||typeof n.name!=='string'||!n.name.trim()||!integer(n.threshold,1)||!integer(n.studyHours,1)) throw Error('Catálogo inválido.');
    for(const field of ['idea','requires']) {
      if(!Array.isArray(n[field])||n[field].some(path=>!Array.isArray(path)||!path.length||path.some(dep=>!Object.hasOwn(catalog,dep)))) throw Error('referencia inválida');
    }
    for(const field of ['roles','context','studyContext','useContext']) if(!Array.isArray(n[field])||n[field].some(v=>!id(v))) throw Error('Catálogo inválido.');
  }
  for(const field of ['idea','requires']) {
    const done=new Set(), active=new Set();
    function visit(key) {
      if(active.has(key))throw Error('ciclo en '+field);
      if(done.has(key))return;
      active.add(key);
      for(const path of catalog[key][field]) for(const dep of path)visit(dep);
      active.delete(key);done.add(key);
    }
    for(const key of Object.keys(catalog))visit(key);
  }
  return true;
}
validateCatalog(ATLAS_PILOT);

export function createKnowledgeLaboratory(site) {
  if(!id(site))throw Error('Localidad inválida.');
  return {version:1,site,sequence:0,last:null,ideas:[],known:[],evidence:{},study:{}};
}
export function visibleIdeas(state) {return keys.filter(k=>state.ideas.includes(k));}

// The caller must supply a contiguous per-locality sequence of validated
// work/study observations; identical retry of the latest receipt is a no-op.
// Older/out-of-order inputs fail explicitly, without changing state.
function receipt(state,event,kind) {
  const serialized=JSON.stringify([kind,event.sequence,
    kind==='work'?[event.role,event.personHours,event.expertise,[...event.context].sort()]:
      [event.key,event.personHours,event.people,[...event.context].sort()]]);
  if(event.sequence===state.sequence) {
    if(state.last===serialized)return null;
    throw Error('secuencia reutilizada');
  }
  if(!integer(event.sequence,1)||event.sequence!==state.sequence+1)throw Error('secuencia inválida');
  return {...state,sequence:event.sequence,last:serialized};
}
export function observeWork(state,event) {
  if(!event||!roles.has(event.role)||!integer(event.personHours,1,1_000_000)||!integer(event.expertise,0,3))throw Error('horas u oficio no válidos');
  checkList(event.context,contexts,'contexto no válido');
  const next=receipt(state,event,'work');
  if(!next)return {state,discovered:[]};
  const discover=[], evidence={...state.evidence};
  for(const [key,n] of Object.entries(ATLAS_PILOT)) {
    if(state.ideas.includes(key)||!n.roles.includes(event.role)||!has(event.context,n.context)||!pathsMet(n.idea,state.ideas))continue;
    const value=Math.min(n.threshold,(evidence[key]??0)+event.personHours*(1+event.expertise));
    evidence[key]=value;
    if(value===n.threshold)discover.push(key);
  }
  return {state:{...next,evidence,ideas:[...state.ideas,...discover]},discovered:discover};
}
export function researchStatus(state,key,context) {
  const n=getNode(key);
  checkList(context,contexts,'contexto no válido');
  if(!state.ideas.includes(key))return {allowed:false,reason:'idea no descubierta'};
  if(state.known.includes(key))return {allowed:false,reason:'ya conocida'};
  if(!pathsMet(n.requires,state.known))return {allowed:false,reason:'requisitos pendientes'};
  if(!has(context,n.studyContext))return {allowed:false,reason:'faltan medios de experimentación'};
  return {allowed:true,remaining:n.studyHours-(state.study[key]??0)};
}
export function studyKnowledge(state,event) {
  if(!event||!integer(event.personHours,1,1_000_000)||!integer(event.people,1,8)||event.personHours%event.people!==0)throw Error('horas o equipo no válidos');
  getNode(event.key);checkList(event.context,contexts,'contexto no válido');
  const next=receipt(state,event,'study');
  if(!next)return {state,completed:false};
  const status=researchStatus(state,event.key,event.context);
  if(!status.allowed)throw Error(status.reason);
  const completed=event.personHours>=status.remaining;
  const study={...state.study};
  if(completed)delete study[event.key];
  else study[event.key]=(study[event.key]??0)+event.personHours;
  return {state:{...next,study,known:completed?[...state.known,event.key]:state.known},completed};
}
export function capabilityStatus(state,key,context) {
  const n=getNode(key);
  checkList(context,contexts,'contexto no válido');
  if(!state.known.includes(key))return {allowed:false,reason:'conocimiento pendiente'};
  if(!has(context,n.useContext))return {allowed:false,reason:'faltan recursos u objetos reales'};
  // Eligibility evidence only, not a production modifier. A later adapter
  // must consume actual inputs and record adoption/diffusion with the ledger.
  return {allowed:true,effect:n.effect};
}

export function restoreKnowledge(serialized) {
  const s=JSON.parse(serialized);
  const invalid=()=>{throw Error('guardado de conocimiento no válido');};
  if(!s||s.version!==1||!id(s.site)||!integer(s.sequence)||!(s.sequence===0?s.last===null:typeof s.last==='string'))invalid();
  for(const list of [s.ideas,s.known]) {
    if(!Array.isArray(list)||new Set(list).size!==list.length||list.some(k=>!keys.includes(k)))invalid();
  }
  if(s.ideas.some((k,i)=>!pathsMet(ATLAS_PILOT[k].idea,s.ideas.slice(0,i))))invalid();
  if(s.known.some((k,i)=>!s.ideas.includes(k)||!pathsMet(ATLAS_PILOT[k].requires,s.known.slice(0,i))))invalid();
  for(const field of ['evidence','study']) {
    if(!s[field]||typeof s[field]!=='object'||Array.isArray(s[field]))invalid();
    for(const [k,v] of Object.entries(s[field])) {
      if(!keys.includes(k)||!integer(v,1,field==='study'?ATLAS_PILOT[k].studyHours-1:ATLAS_PILOT[k].threshold))invalid();
    }
  }
  if(s.ideas.some(k=>s.evidence[k]!==ATLAS_PILOT[k].threshold))invalid();
  if(Object.keys(s.evidence).some(k=>!s.ideas.includes(k)&&s.evidence[k]===ATLAS_PILOT[k].threshold))invalid();
  if(Object.keys(s.study).some(k=>!s.ideas.includes(k)||s.known.includes(k)||!pathsMet(ATLAS_PILOT[k].requires,s.known)))invalid();
  return s;
}
