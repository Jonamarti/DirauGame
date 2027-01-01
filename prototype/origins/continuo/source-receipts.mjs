import {UNIT} from './shifts.mjs';
import {SOURCES} from './wild-food.mjs';
const valid=n=>Number.isSafeInteger(n)&&n>=0;
const error=()=>{throw Error('Acumulador de fuentes no válido');};
const sum=map=>SOURCES.reduce((n,k)=>n+map[k],0);
export const emptySources=()=>Object.fromEntries(SOURCES.map(k=>[k,0]));
export function validateSources(map,total){
 if(!map||Object.keys(map).length!==SOURCES.length||SOURCES.some(k=>!Object.hasOwn(map,k)||!valid(map[k]))||
    !valid(sum(map))||!valid(total)||sum(map)!==total)error();
 return {...map};
}
export function accrueSources(prior,gains,total){
 const from=validateSources(prior,sum(prior));
 const step=validateSources(gains,total);
 const result=Object.fromEntries(SOURCES.map(k=>[k,from[k]+step[k]]));
 return validateSources(result,sum(from)+total);
}
export function settleSources(accumulated,aggregate){
 const remainder=validateSources(accumulated,aggregate),receipts=[];
 // Whole source units remain identifiable. Cross-source fractional rations
 // are explicitly mixed with exact contributions, not relabeled as one source.
 for(const k of SOURCES){
  const n=Math.floor(remainder[k]/UNIT);
  if(n){receipts.push({source:k,quantity:n});remainder[k]-=n*UNIT;}
 }
 while(sum(remainder)>=UNIT){
  const components=emptySources();let need=UNIT;
  for(const k of SOURCES){
   const use=Math.min(need,remainder[k]);components[k]=use;remainder[k]-=use;need-=use;
  }
  if(need!==0)error();
  receipts.push({source:'mixed',quantity:1,components});
 }
 const quantity=receipts.reduce((n,r)=>n+r.quantity,0);
 if(quantity!==Math.floor(aggregate/UNIT)||sum(remainder)!==aggregate%UNIT)error();
 return {receipts,remainder,quantity};
}

export function sourceReceiptLabel(receipt){
 const labels={plants:'plantas',game:'fauna',fish:'pesca'};
 return receipt.source==='mixed'?
   'Producción silvestre mixta ('+SOURCES.map(k=>labels[k]+': '+receipt.components[k]).join('; ')+')':
   'Producción silvestre: '+labels[receipt.source];
}
