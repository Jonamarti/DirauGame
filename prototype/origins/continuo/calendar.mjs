import {resolveHourlyFields} from './development.mjs';
import {resolveIdeaResearch} from './knowledge-campaign.mjs';
import {selectOpeningProfile} from './opening-profile.mjs';
import { resolveCraft, validateCraft } from './craft.mjs';
import { adultPopulation, workOccupants } from './demography.mjs';
import {clock, schedule, advance} from '../v4/clock.mjs';
import {workInterval, advanceTurn, createGame, restoreGame, resolveShipments, restoreShipments, restoreReturns} from './game.mjs';
import {resolveMissions, restoreMissions} from './missions.mjs';
import {civil} from './civil.mjs';
import {rememberExploration, restoreSeen, restoreSightings} from './visibility.mjs';

export function start(seed, tribe = 0, pace, openingProfile) {
  const game={...createGame(seed, tribe), ...(pace === 2 ? {pace} : {}), hour:0, missions:[], shipments:[], seen:[], neighborSightings:[]};
  return openingProfile===undefined ? game : selectOpeningProfile(game,openingProfile);
}
export function loadCampaign(text, world) {
  const raw = JSON.parse(text);
  civil(raw.hour);
  if (raw.turn !== 1 + Math.floor(raw.hour / 24)) throw Error('Fecha incoherente.');
  const game = {...restoreGame(text, world), hour: raw.hour};
  const seen = restoreSeen(raw.seen, world);
  validateCraft(game);
  const returns = restoreReturns(raw.returns, game, world);
  const loaded = {...game, ...(returns ? {returns} : {}), missions:restoreMissions(raw.missions, game, world), shipments:restoreShipments(raw.shipments, game, world),
    seen, neighborSightings:restoreSightings(raw.neighborSightings, world, seen, raw.hour)};
  if (loaded.camps.some(camp => workOccupants(loaded, camp) > adultPopulation(camp))) {
    throw Error('Reservas incompatibles con el censo adulto.');
  }
  return loaded;
}

// Rebuild the v4 agenda from persistent deadlines. At midnight close the
// preceding day before new settlements start consuming or producing.
export function elapse(game, world, hours, stopAtClose) {
  if (!Number.isSafeInteger(hours) || hours < 1 || hours > 24*365) throw Error('Plazo inválido.');
  const agenda = clock();
  agenda.now = game.hour;
  const end = game.hour + hours;
  let next = game;
  while (agenda.now < end) {
    const midnight = agenda.now + 24 - agenda.now % 24;
    let craftDue = Infinity;
    for (const camp of next.camps) if (camp.craft) craftDue = Math.min(craftDue, camp.craft.due);
    const ideaDue=next.study?.kind==='idea'?next.study.due:Infinity;
    const fieldDue=Math.min(Infinity,...next.camps.map(c=>c.construction?.kind==='field-hour'?c.construction.due:Infinity));
    const due = Math.min(end, midnight, craftDue, ideaDue,fieldDue,
      ...next.missions.concat(next.shipments, next.returns ?? []).map(m => m.due));
    const delta = due - agenda.now;
    schedule(agenda,delta,0,'boundary');
    advance(agenda,delta,() => {
      const beforeEvents = rememberExploration({...workInterval(next, world, delta), hour:due}, world, next.hour);
      next = beforeEvents;
      if (due === midnight) next = advanceTurn(next, world);
      if (due === ideaDue) next = resolveIdeaResearch(next);
      if (due === fieldDue) next = resolveHourlyFields(next);
      if (craftDue === due) next = resolveCraft(next);
      if (next.shipments.some(s => s.due === due) || next.returns?.some(s => s.due === due)) next = resolveShipments(next, world);
      if (next.missions.some(m => m.due === due)) next = resolveMissions(next, world);
      if (next !== beforeEvents) next = rememberExploration(next, world);
    });
    if (due === midnight && (next.camps.some(c => c.shortage) || stopAtClose?.(next))) break;
  }
  return next;
}
