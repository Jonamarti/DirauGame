// A single registered experiment axis with separate, validated campaign identity.
const variants=Object.freeze({'soil-00':0,'soil-05':5,'soil-10':10,'soil-20':20});
export const LAB_PROFILES=Object.freeze(Object.entries(variants).map(([id,percent])=>Object.freeze({id,percent})));
export const CROP_PROFILE='crop-01';
export const WILD_PROFILE='wild-01';
export const isCropProfile=id=>id===CROP_PROFILE||id===WILD_PROFILE;
const valid=id=>typeof id==='string'&&(Object.hasOwn(variants,id)||isCropProfile(id));
export function validateLabProfile(game){
  if(game.labProfile!==undefined&&(!valid(game.labProfile)||game.version!==2||game.pace!==2))throw Error('Perfil experimental no válido.');
}
export function selectLabProfile(game,id){
  if(!valid(id)||game.hour!==0||game.camps.length||game.missions?.length||game.labProfile!==undefined)throw Error('Selecciona el experimento antes de fundar y no lo cambies en una partida.');
  const next={...game,labProfile:id};validateLabProfile(next);return next;
}
export function soilEffectBps(game){validateLabProfile(game);return !Object.hasOwn(variants,game.labProfile)?1000:variants[game.labProfile]*100;}
export function labSaveKey(base,id){if(id===undefined)return base;if(!valid(id))throw Error('Perfil experimental no válido.');return `${base}:lab:${id}`;}
export function assertLabMatch(game,id){if(game.labProfile!==id)throw Error('El guardado corresponde a otra variante o a la campaña normal.');return game;}
