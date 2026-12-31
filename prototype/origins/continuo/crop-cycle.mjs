// Experimental #234: a small temperate spring-grain parcel. The quantities
// are gameplay hypotheses, not a balance or history claim. No normal
// campaign consumes this state: only the opt-in native hourly crop profile.
import {civil} from './civil.mjs';
const seedCost=2, sowWork=12, careTarget=24, harvestWork=12, maturity=90*24*100;
const natural=n=>Number.isSafeInteger(n)&&n>=0;
const phases=['empty','sowing','growing','ripe','harvesting','harvested','lost'];
const inSowing=m=>m>=3&&m<=5;
const inHarvest=m=>m>=7&&m<=10;
const growing=m=>m>=3&&m<=10;
export const CROP_SPEC=Object.freeze({id:'spring-grain-pilot',seedCost,sowWork,careTarget,harvestWork,maturity});
export function createCropTrial({siteId,parcelId,hour,seeds}){
 if(!natural(siteId)||!natural(parcelId)||!natural(hour)||!natural(seeds))throw Error('Parcela experimental no válida.');
 civil(hour);
 return {version:1,siteId,parcelId,nextHour:hour,seeds,phase:'empty',sownAt:null,sow:0,growth:0,care:0,harvest:0,harvestedFood:0,harvestedSeeds:0,lost:0};
}
export function beginSowing(trial,hour){
 if(trial.nextHour!==hour||!['empty','harvested','lost'].includes(trial.phase)||!inSowing(civil(hour).month)||trial.seeds<seedCost)
  throw Error('Siembra fuera de ventana, parcela ocupada o sin semilla.');
 return {...trial,seeds:trial.seeds-seedCost,phase:'sowing',sownAt:hour,sow:0,growth:0,care:0,harvest:0};
}
function climate(cell,month){
 // A deliberately inspectable moisture/elevation rating from existing terrain.
 const moisture=cell.moisture, altitude=cell.elevation;
 if(!natural(moisture)||moisture>100||!natural(altitude)||altitude>100)throw Error('Clima no válido.');
 if(!growing(month)||cell.biome==='Mar'||cell.river)return 0;
 const temperate=Math.max(0,Math.min(120,50+moisture-Math.floor(altitude/2)));
 return month>=9?Math.floor(temperate/2):temperate;
}
export function cropHour(trial,cell,hour,people){
 if(trial.nextHour!==hour||cell.id!==trial.siteId||!natural(people))throw Error('Tramo agrícola no válido.');
 const month=civil(hour).month, next={...trial,nextHour:hour+1};
 const receipt={food:0,seeds:0};
 if(['empty','harvested','lost'].includes(trial.phase))return {trial:next,receipt};
 if(civil(hour).year!==civil(trial.sownAt).year||month>10||(!inSowing(month)&&trial.phase==='sowing')){
   return {trial:{...next,phase:'lost',lost:next.lost+1},receipt};
 }
 if(trial.phase==='sowing'){
  next.sow=Math.min(sowWork,trial.sow+people);
  if(next.sow===sowWork)next.phase='growing';
 }else if(trial.phase==='growing'){
  next.growth=Math.min(maturity,trial.growth+climate(cell,month));
  next.care=Math.min(careTarget,trial.care+people);
  if(next.growth===maturity)next.phase='ripe';
 }else if(inHarvest(month)&&people>0){
  next.phase='harvesting';
  next.harvest=Math.min(harvestWork,trial.harvest+people);
  if(next.harvest===harvestWork){
   // A crop produces grain; reserve seed first, then edible remainder.
   const grain=8+Math.floor(8*trial.care/careTarget);
   receipt.seeds=seedCost;receipt.food=grain-receipt.seeds;
   next.seeds+=receipt.seeds;next.harvestedSeeds+=receipt.seeds;next.harvestedFood+=receipt.food;
   next.phase='harvested';
  }
 }
 return {trial:next,receipt};
}
export function restoreCropTrial(raw,{siteId,parcelId,hour}){
 const fail=()=>{throw Error('Estado de cultivo no válido.');};
 if(!raw||raw.version!==1||raw.siteId!==siteId||raw.parcelId!==parcelId||raw.nextHour!==hour||!phases.includes(raw.phase)
 ||!['siteId','parcelId','nextHour','seeds','sow','growth','care','harvest','harvestedFood','harvestedSeeds','lost'].every(k=>natural(raw[k]))
 ||raw.sow>sowWork||raw.growth>maturity||raw.care>careTarget||raw.harvest>harvestWork)fail();
 if(raw.phase==='empty'){
  if(raw.sownAt!==null||raw.sow||raw.growth||raw.care||raw.harvest)fail();
 }else{
  if(!natural(raw.sownAt)||raw.sownAt>hour||!inSowing(civil(raw.sownAt).month))fail();
  if(raw.phase==='sowing'&&(raw.sow>=sowWork||raw.growth||raw.care||raw.harvest))fail();
  if(['growing','ripe','harvesting','harvested'].includes(raw.phase)&&raw.sow!==sowWork)fail();
  if(raw.phase==='growing'&&(raw.growth>=maturity||raw.harvest))fail();
  if(['ripe','harvesting','harvested'].includes(raw.phase)&&raw.growth!==maturity)fail();
  if(raw.phase==='ripe'&&raw.harvest!==0||raw.phase==='harvesting'&&!(raw.harvest>0&&raw.harvest<harvestWork)||raw.phase==='harvested'&&raw.harvest!==harvestWork)fail();
 }
 return {...raw};
}

// The first native pilot owns one completed field in the locality's own cell.
// Two seeds are an explicit one-time experimental opening kit, not food,
// and cannot be granted by re-enabling a harvested or failed plot.
import {isCropProfile} from './lab-profile.mjs';
function fieldAt(camp,index) {
 return Number.isSafeInteger(index)&&index>=0&&camp.buildings[index]==='field'&&
   (camp.buildingCells?.[index]??camp.id)===camp.id;
}
export function enableCropParcel(game,id,index){
 const camp=game.camps.find(c=>c.id===id);
 if(!isCropProfile(game.labProfile)||!camp?.shift||camp.cropTrial!==undefined||!fieldAt(camp,index))
  throw Error('Se requiere una parcela terminada en el laboratorio de cultivo.');
 const cropTrial=createCropTrial({siteId:id,parcelId:index,hour:game.hour,seeds:2});
 return {...game,camps:game.camps.map(c=>c===camp?{...c,cropTrial}:c)};
}
export function sowCropParcel(game,id){
 const camp=game.camps.find(c=>c.id===id);
 if(!isCropProfile(game.labProfile)||!camp?.cropTrial||!fieldAt(camp,camp.cropTrial.parcelId))
  throw Error('Prepara primero una parcela del laboratorio.');
 const cropTrial=beginSowing(camp.cropTrial,game.hour);
 return {...game,camps:game.camps.map(c=>c===camp?{...c,cropTrial}:c)};
}
export function validateCropParcel(camp,game){
 if(camp.cropTrial===undefined)return;
 if(!isCropProfile(game.labProfile)||!camp.shift||!fieldAt(camp,camp.cropTrial?.parcelId))
  throw Error('Cultivo experimental fuera de su parcela o perfil.');
 const t=restoreCropTrial(camp.cropTrial,{siteId:camp.id,parcelId:camp.cropTrial.parcelId,hour:game.hour});
 if(t.seeds>2||t.harvestedSeeds%2!==0||
   t.harvestedFood<t.harvestedSeeds*3||t.harvestedFood>t.harvestedSeeds*7||
   (['empty','harvested'].includes(t.phase)?t.seeds!==2:t.seeds!==0)||
   (t.phase==='empty'&&(t.harvestedSeeds||t.harvestedFood||t.lost))||
   (t.phase==='harvested'&&t.harvestedSeeds<2)||t.lost>1)
  throw Error('Reserva de semilla o cosecha incoherente.');
}
