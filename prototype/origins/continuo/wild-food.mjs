// Detached #234 model: provisional source budgets for a single physical cell.
// Shares divide, never duplicate, the historical natural food capacity.
// Quantities/test seasonal factors are hypotheses, not actual ecology.
import {civil} from './civil.mjs';
import {UNIT} from './shifts.mjs';
export const SOURCES=Object.freeze(['plants','game','fish']);
const valid=n=>Number.isSafeInteger(n)&&n>=0;
const factors=Object.freeze({
 plants:[30,30,65,75,90,100,115,125,125,110,60,30],
 game:[120,120,75,70,70,65,65,80,95,115,120,120],
 fish:[55,55,80,100,105,110,115,100,90,80,65,55],
});
export function sourceSpec(cell){
 if(!valid(cell.id)||![cell.food,cell.water].every(n=>valid(n)&&n<=100))throw Error('Celda no válida');
 if(cell.biome==='Mar')return Object.fromEntries(SOURCES.map(k=>[k,0]));
 const total=(4*cell.food+cell.water)*UNIT;
 // Fish requires a water-bearing biome, not just a generic moisture rating.
 const fish=['Costa','Valle fluvial'].includes(cell.biome)||cell.river?Math.floor(total*0.15):0;
 const share=cell.biome==='Bosque'||cell.biome==='Estepa'?0.3:cell.biome==='Montaña'?0.25:0.15;
 const game=Math.floor((total-fish)*share);
 return {plants:total-fish-game,game,fish};
}
// Preserve the historical total renewable budget, then partition it between
// sources without creating stock. Renewal is distinct from harvestability.
const renewal=Object.freeze({
 plants:[50,50,125,140,130,130,120,110,100,90,75,50],
 game:[30,30,70,100,110,100,80,65,55,45,35,30],
 fish:[60,60,90,110,120,110,100,90,80,75,65,60],
});
const oldSeason=[100,100,110,110,110,85,85,85,105,105,105,100];
function splitInteger(total,weights){
 const sum=SOURCES.reduce((n,k)=>n+BigInt(weights[k]),0n);
 if(!sum)return Object.fromEntries(SOURCES.map(k=>[k,0]));
 const raw=SOURCES.map((k,i)=>({k,i,n:BigInt(total)*BigInt(weights[k])}));
 const result=Object.fromEntries(raw.map(({k,n})=>[k,Number(n/sum)]));
 const remainder=total-SOURCES.reduce((n,k)=>n+result[k],0);
 raw.sort((a,b)=>a.n%sum>b.n%sum?-1:a.n%sum<b.n%sum?1:a.i-b.i);
 for(const x of raw.slice(0,remainder))result[x.k]++;
 return result;
}
export function dailyWildBudget(cell,hour){
 const cap=sourceSpec(cell),m=civil(hour).month-1;
 const total=Math.round((cell.food*0.12+cell.water*0.04)*UNIT*oldSeason[m]/100);
 return splitInteger(total,Object.fromEntries(SOURCES.map(k=>[k,cap[k]*renewal[k][m]])));
}
export const WILD_CHOICES=Object.freeze([...SOURCES,'mixed']);
export function allocateWildWorkers(cell,hour,workers,source){
 if(!valid(workers)||!WILD_CHOICES.includes(source))throw Error('Horas-persona no válidas');
 if(source!=='mixed')return Object.fromEntries(SOURCES.map(k=>[k,k===source?workers:0]));
 const cap=sourceSpec(cell),m=civil(hour).month-1;
 return splitInteger(workers,Object.fromEntries(SOURCES.map(k=>[k,cap[k]*factors[k][m]])));
}
export function createWild(cell,hour=0){
 if(!valid(hour))throw Error('Hora no válida');civil(hour);
 return {version:1,siteId:cell.id,hour,stocks:sourceSpec(cell)};
}
export function restoreWild(state,cell,hour){
 const cap=sourceSpec(cell);
 if(!state||state.version!==1||state.siteId!==cell.id||state.hour!==hour||!valid(hour)||
 !state.stocks||Object.keys(state.stocks).length!==3||
 !SOURCES.every(k=>valid(state.stocks[k])&&state.stocks[k]<=cap[k]))throw Error('Reserva silvestre no válida');
 civil(hour);
 return {...state,stocks:{...state.stocks}};
}
// Each assignment uses a real worker-hour from one shared gatherer labour
// budget. Gains are native fixed-point food units, not an extra bonus.
export function wildHour(state,cell,hour,workers,assignments){
 state=restoreWild(state,cell,hour);
 if(!valid(workers)||!assignments||Object.keys(assignments).length!==3||
 !SOURCES.every(k=>valid(assignments[k]))||SOURCES.reduce((n,k)=>n+assignments[k],0)>workers)throw Error('Horas-persona no válidas');
 const month=civil(hour).month-1, cap=sourceSpec(cell);
 const gains={},recovered={},stock={};
 const budget=hour%24===0?dailyWildBudget(cell,hour):undefined;
 for(const k of SOURCES){
  const recovery=budget?.[k]??0;
  recovered[k]=Math.min(cap[k]-state.stocks[k],recovery);
  const available=state.stocks[k]+recovered[k];
  // Provisional per-worker rate from habitat budget; game is a separate
  // slow-renewing pool, not unlimited winter food.
  const possible=Math.floor(assignments[k]*cap[k]*factors[k][month]/(2400*100));
  gains[k]=Math.min(available,possible);
  stock[k]=available-gains[k];
 }
 return {state:{...state,hour:hour+1,stocks:stock},gains,recovered,total:SOURCES.reduce((n,k)=>n+gains[k],0)};
}

import {WILD_PROFILE} from './lab-profile.mjs';
export function selectWildSource(game,siteId,source){
 if(game.labProfile!==WILD_PROFILE||!WILD_CHOICES.includes(source))throw Error('Fuente silvestre no válida');
 const camp=game.camps.find(c=>c.id===siteId);
 if(!camp?.shift)throw Error('Activa las jornadas primero');
 if(camp.regionalConfig)throw Error('Selecciona el grupo del catálogo regional.');
 return {...game,camps:game.camps.map(c=>c===camp?{...c,wildSource:source}:c)};
}
export function validateWildSite(camp,game,cell){
 const wildMode=game.labProfile===WILD_PROFILE;
 if(!wildMode&&(camp.wildTrial!==undefined||camp.wildSource!==undefined))throw Error('Fuente silvestre fuera del laboratorio');
 if(!wildMode)return;
 if(camp.wildSource!==undefined&&(!camp.shift||!WILD_CHOICES.includes(camp.wildSource)))throw Error('Fuente silvestre no válida');
 if(camp.wildTrial===undefined){
  if(camp.resources!==undefined)throw Error('Falta reserva silvestre');
  return;
 }
 if(!camp.shift||!camp.resources)throw Error('Reserva silvestre sin jornadas');
 const trial=restoreWild(camp.wildTrial,cell,game.hour);
 if(SOURCES.reduce((n,k)=>n+trial.stocks[k],0)!==camp.resources.food)throw Error('Reserva silvestre no conciliada');
}
