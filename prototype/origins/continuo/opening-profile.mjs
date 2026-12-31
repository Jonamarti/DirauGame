// #233/B: distinct opening parameters; the old pace and save format stay intact.
export const OPENING_50 = '50-v1';
export const openingPopulation = game => game.openingProfile === OPENING_50 ? 50 : game.pace === 2 ? 40 : 24;
export const openingHousing = game => game.openingProfile === OPENING_50 ? 64 : game.pace === 2 ? 48 : 24;
export const openingChildren = elapsed => [15,13,11,8,5,2].map(years=>years*365-elapsed).filter(days=>days>0);
export const openingElders = 4;
export function validateOpeningProfile(game) {
  if(game.openingProfile !== undefined && (game.version!==2 || game.pace!==2 || game.openingProfile!==OPENING_50))
    throw Error('Perfil inicial no válido.');
}
export function selectOpeningProfile(game,profile) {
  if(game.pace!==2 || game.camps.length || game.missions?.length)
    throw Error('Elige el perfil antes de enviar la primera expedición.');
  const next={...game};
  if(profile===undefined)delete next.openingProfile;
  else next.openingProfile=profile;
  validateOpeningProfile(next);
  return next;
}
