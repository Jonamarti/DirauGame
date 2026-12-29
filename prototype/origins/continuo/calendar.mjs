import {clock, schedule, advance} from '../v4/clock.mjs';
import {advanceTurn, createGame, restoreGame, resolveShipments, restoreShipments} from './game.mjs';
import {resolveMissions, restoreMissions} from './missions.mjs';
import {civil} from './civil.mjs';
import {rememberExploration, restoreSeen, restoreSightings} from './visibility.mjs';

export function start(seed, tribe = 0) {
  return {...createGame(seed, tribe), hour:0, missions:[], shipments:[], seen:[], neighborSightings:[]};
}
export function loadCampaign(text, world) {
  const raw = JSON.parse(text);
  civil(raw.hour);
  if (raw.turn !== 1 + Math.floor(raw.hour / 24)) throw Error('Fecha incoherente.');
  const game = {...restoreGame(text, world), hour: raw.hour};
  const seen = restoreSeen(raw.seen, world);
  return {...game, missions:restoreMissions(raw.missions, game, world), shipments:restoreShipments(raw.shipments, game, world),
    seen, neighborSightings:restoreSightings(raw.neighborSightings, world, seen, raw.hour)};
}

// Rebuild the v4 agenda from persistent deadlines. At midnight close the
// preceding day before new settlements start consuming or producing.
export function elapse(game, world, hours) {
  if (!Number.isSafeInteger(hours) || hours < 1 || hours > 24*365) throw Error('Plazo inválido.');
  const agenda = clock();
  agenda.now = game.hour;
  const end = game.hour + hours;
  let next = game;
  while (agenda.now < end) {
    const midnight = agenda.now + 24 - agenda.now % 24;
    const due = Math.min(end, midnight, ...next.missions.concat(next.shipments).map(m => m.due));
    const delta = due - agenda.now;
    schedule(agenda,delta,0,'boundary');
    advance(agenda,delta,() => {
      const beforeEvents = rememberExploration({...next, hour:due}, world, next.hour);
      next = beforeEvents;
      if (due === midnight) next = advanceTurn(next, world);
      if (next.shipments.some(s => s.due === due)) next = resolveShipments(next, world);
      if (next.missions.some(m => m.due === due)) next = resolveMissions(next, world);
      if (next !== beforeEvents) next = rememberExploration(next, world);
    });
    if (due === midnight && next.camps.some(c => c.shortage)) break;
  }
  return next;
}
