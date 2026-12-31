import {OPENING_50,openingPopulation,openingHousing,openingChildren,openingElders} from './opening-profile.mjs';
import { tribalOrigin, rememberExploration, scoutRange, defaultScoutRadius, maxScoutRadius, minScoutRadius } from './visibility.mjs';
import { transportPath } from './game.mjs';
import { INITIAL_POPULATION, urbanOwner } from './development.mjs';
import { addMovement, appendLedger, recordChanges } from './ledger.mjs';
import { adultPopulation, workOccupants, initialFamilies, splitFamilies, mergeFamilies, validateFamilies, splitElders, validateElders } from './demography.mjs';
import {
  bestKit, raidKits, beginRaid, finishRaid, initialBattle, interact, isNeighborCell, neighbors,
  raidPeople, raidRound, raidRoundHours, raidRounds, raidTerrain,
} from './politics.mjs';

const goods = ['food', 'wood', 'copper'];
const cargo = (food = 0, wood = 0, copper = 0) => ({ food, wood, copper });
const stockWith = (stock, change, sign = 1) => Object.fromEntries(
  (stock.bronzeGear !== undefined || change.bronzeGear !== undefined ? [...goods, 'bronzeGear'] : goods)
    .map(good => [good, (stock[good] ?? 0) + sign * (change[good] ?? 0)]));
const has = (camp, stock) => goods.every(good => camp.stock[good] >= (stock[good] ?? 0));
const pending = game => game.missions ?? [];
const now = game => game.hour ?? 0;
const log = (game, text) => ({ ...game, events: [text, ...game.events].slice(0, 24) });
const surveyHours = 12;
const workHours = 24;
export const foundationHours = surveyHours + workHours;
export const expansionPeople = 8;
const talksHours = 48;
export const initialPopulation = openingPopulation;
const supplies = people => cargo(8 + Math.ceil(people / 2), 10);
const tripHours = (game, effort) => 2 + Math.ceil(effort / (game.tech?.includes('roads') ? 8 : 6));
const pathCache = new WeakMap();
const raidMission = mission => mission?.kind === 'contact' && mission.key === 'attack';



function journeyBetween(world, from, to) {
  if (!pathCache.has(world)) pathCache.set(world, new Map());
  const paths = pathCache.get(world);
  const key = from * world.cells.length + to;
  if (!paths.has(key)) {
    if (paths.size >= 128) paths.delete(paths.keys().next().value);
    paths.set(key, transportPath(world, from, to));
  }
  return paths.get(key);
}

function changeCamp(game, id, population, stock, sign, families, elders) {
  return {
    ...game,
    camps: game.camps.map(camp => camp.id === id ? {
      ...camp, ...(families ? {families, elders:(camp.elders ?? 0) + sign * elders} : {}), population: camp.population + sign * population, stock: { ...camp.stock, ...stockWith(camp.stock, stock, sign) },
    } : camp),
  };
}

function siteReason(game, world, id) {
  const cell = world.cells[id];
  if (!cell || cell.region < 0 || cell.river) return 'Elige tierra firme fuera del cauce.';
  if (game.camps.some(camp => camp.id === id)) return 'Ya hay un campamento aquí.';
  if (urbanOwner(game, id)) {
    return 'El emplazamiento está ocupado por un edificio o una obra.';
  }
  if (isNeighborCell(world, id)) return 'Aquí vive una comunidad vecina.';
  return '';
}

function openingJourney(game, world, id) {
  const origin = tribalOrigin(game, world);
  if (origin === null) return null;
  return origin === id ? { path: [id], effort: 0 } : journeyBetween(world, origin, id);
}

function legacyOpeningMission(game, world, mission) {
  const { x, y } = world.cells[mission.to];
  const options = world.cells.filter(cell => cell.region >= 0 && !cell.river && cell.biome === 'Costa' && cell.id !== mission.to)
    .map(cell => ({ id: cell.id, distance: Math.abs(cell.x - x) + Math.abs(cell.y - y) }))
    .sort((a, b) => a.distance - b.distance || a.id - b.id);
  let journey = null;
  for (const cell of options.slice(0, 8)) {
    journey = journeyBetween(world, cell.id, mission.to);
    if (journey) break;
  }
  journey ??= { path: [mission.to], effort: 18 };
  return mission.travel === tripHours(game, journey.effort) &&
    mission.path.length === journey.path.length &&
    mission.path.every((id, i) => id === journey.path[i]);
}

function foundationPlan(game, world, id, people = game.pace === 2 ? 10 : expansionPeople) {
  const reason = siteReason(game, world, id);
  if (game.camps.length && (!Number.isInteger(people) || people < 6 || people > 24)) {
    return {cost:'', reason:'Elige entre 6 y 24 adultos.'};
  }
  const kit = supplies(people);
  const cost = `Expedición: ${people} adultos, ${kit.food} alimento y 10 madera.`;
  if (reason) return { cost, reason };
  if (pending(game).some(mission => mission.kind === 'foundation' && mission.to === id)) {
    return { cost, reason: 'Una expedición ya se dirige a este emplazamiento.' };
  }
  if (!game.camps.length) {
    if (pending(game).some(mission => mission.kind === 'foundation')) return { cost, reason: 'La primera expedición sigue en marcha.' };
    const journey = openingJourney(game, world, id);
    if (!journey) return { cost, reason: 'No hay un trayecto terrestre desde el origen tribal.' };
    const travel = tripHours(game, journey.effort);
    return { cost: `Dotación externa: ${initialPopulation(game)} personas, ${initialPopulation(game)/2} alimento y 10 madera · ${travel + surveyHours + workHours} h.`,
      reason: '', journey, travel, from: null, people: initialPopulation(game) };
  }
  let best;
  for (const camp of game.camps) {
    if (adultPopulation(camp) < people + Math.max(6, workOccupants(game, camp)) || !has(camp, kit)) continue;
    const journey = journeyBetween(world, camp.id, id);
    if (!journey) continue;
    if (!best || journey.effort < best.journey.effort || (journey.effort === best.journey.effort && camp.id < best.from)) {
      const travel = tripHours(game, journey.effort);
      best = { cost: `${camp.name}: ${people} adultos, ${kit.food} alimento y 10 madera · ${travel + surveyHours + workHours} h.`,
        reason: '', journey, travel, from: camp.id, people };
    }
  }
  return best ?? { cost, reason: `Necesitas ${people} adultos libres, dejar al menos 6 adultos en origen y disponer de ${kit.food} alimento y 10 madera en una localidad conectada.` };
}

export function foundationQuote(game, world, id, people) {
  const { cost, reason } = foundationPlan(game, world, id, people);
  return { cost, reason };
}

function dispatch(game, world, mission, payment, message) {
  game = rememberExploration(game,world);
  const origin = game.camps.find(camp => camp.id === mission.from);
  let stay;
  if (game.pace === 2) {
    const newOpening = !origin && game.openingProfile===OPENING_50;
    const children = newOpening ? openingChildren(0) : [];
    const groups = origin ? splitFamilies(origin.families, mission.people, adultPopulation(origin))
      : {move:initialFamilies(mission.people-children.length)};
    stay = groups.stay;
    const elders = origin
      ? splitElders(origin.elders, origin.families, adultPopulation(origin), groups.move, mission.people).move : newOpening ? openingElders : 0;
    mission = {...mission, families:groups.move, elders, ...(newOpening?{children}:{})};
  }
  const after = mission.from === null ? game : changeCamp(game, mission.from, mission.people, payment, -1, stay, mission.elders);
  return recordChanges(game, log({ ...after, missions: [...pending(game), mission] }, message), message, 'expedition');
}

export function planFoundation(game, world, id, name = '', size) {
  const plan = foundationPlan(game, world, id, size);
  if (plan.reason) throw new Error(plan.reason);
  const { journey, travel, from, people } = plan;
  const title = name.trim().slice(0, 40) || `Campamento ${game.camps.length + pending(game).filter(entry => entry.kind === 'foundation').length + 1}`;
  const start = now(game);
  const due = start + travel;
  const mission = { kind: 'foundation', stage: 'travel', to: id, from, people, travel, path: [...journey.path], title, start, due,
    cargo: cargo(foundationFood(from, travel, people), 10), complete: due + surveyHours + workHours };
  return dispatch(game, world, mission, supplies(people), `${title}: salió la expedición. Llegada en ${travel} h, luego reconocimiento y obra.`);
}

const foundationFood = (from, travel, people) => from === null ? people / 2 : Math.max(0, supplies(people).food - Math.ceil(travel / 24));

function contactPlan(game, world, campId, neighborId, key, copperKit = false) {
  const camp = game.camps.find(entry => entry.id === campId);
  const neighbor = neighbors(game, world, campId).find(entry => entry.id === neighborId);
  const action = neighbor?.actions.find(entry => entry.key === key);
  if (!camp || !action) throw new Error('Elige un campamento y una acción de la comunidad vecina.');
  if (action.reason && key !== 'attack') throw new Error(action.reason);
  if (pending(game).some(mission => mission.kind === 'contact' && mission.to === neighborId)) throw new Error('Ya hay una misión pendiente con esta comunidad.');
  const journey = journeyBetween(world, campId, neighborId);
  if (!journey) throw new Error('La comunidad no tiene acceso terrestre desde ese campamento.');
  const travel = tripHours(game, journey.effort);
  const actionCargo = stockWith(cargo(), action.supplies ?? {});
  if (copperKit) {
    if (key !== 'attack' || !game.tech.includes('copperwork')) throw new Error('El equipo requiere metalurgia y una incursión.');
    const kit = bestKit(game.tech);
    if (kit === 'bronze') actionCargo.bronzeGear = 1;
    else actionCargo.copper = raidKits[kit].cost;
  }
  const negotiation = key === 'attack' ? 0 : talksHours;
  const travelAndTalks = travel * 2 + negotiation;
  const duration = travelAndTalks + (key === 'attack' ? raidRounds * raidRoundHours : 0);
  const rations = Math.ceil(travelAndTalks / 24);
  const payment = stockWith(actionCargo, { food: rations });
  const people = action.needs?.people ?? 2;
  const remaining = action.needs?.remaining ?? 2;
  const requiredPopulation = people + Math.max(remaining, workOccupants(game, camp));
  const missing = { people: Math.max(0, requiredPopulation - adultPopulation(camp)) };
  for (const good of goods) missing[good] = Math.max(0, payment[good] - camp.stock[good]);
  if (payment.bronzeGear) missing.bronzeGear = Math.max(0, payment.bronzeGear - (camp.stock.bronzeGear ?? 0));
  const labels = { bronzeGear: 'equipo de bronce', people: 'adultos disponibles', food: 'alimento', wood: 'madera', copper: 'cobre' };
  const shortages = Object.entries(missing).filter(([, amount]) => amount > 0).map(([field, amount]) => `${amount} ${labels[field]}`);
  const reason = [action.reason, shortages.length ? `Faltan ${shortages.join(', ')}.` : ''].filter(Boolean).join(' ');
  const requirements = { people, remaining, ...payment, travelFood: rations, operationFood: actionCargo.food };
  const itinerary = key === 'attack' ? `${travel} h de ida, hasta ${raidRounds * raidRoundHours} h de encuentro y ${travel} h de regreso` : `${duration} h, incluidas 48 h de negociación`;
  const cost = key === 'attack'
    ? `${people} residentes salen y al menos ${remaining} permanecen · ${payment.food} alimento (${rations} de viaje y ${actionCargo.food} operativos), ${payment.wood} madera y ${payment.bronzeGear ? "1 equipo de bronce" : payment.copper + " cobre"} · ${itinerary}.`
    : `${people} residentes · ${payment.food} alimento, ${payment.wood} madera y ${payment.copper} cobre · ${itinerary}.`;
  return { action, neighbor, journey, travel, duration, people, actionCargo, payment, requirements, missing, reason, cost };
}

export function contactQuote(game, world, campId, neighborId, key, copperKit = false) {
  try {
    const { cost, reason, requirements, missing, travel, duration } = contactPlan(game, world, campId, neighborId, key, copperKit);
    return { cost, reason, requirements, missing, travel, duration };
  } catch (error) {
    return { cost: '', reason: error.message };
  }
}

export function planContact(game, world, campId, neighborId, key, copperKit = false) {
  const { action, neighbor, journey, travel, duration, people, actionCargo, payment, reason } = contactPlan(game, world, campId, neighborId, key, copperKit);
  if (reason) throw new Error(reason);
  const start = now(game);
  const due = start + travel;
  const title = `${action.name} · ${neighbor.name}`;
  const mission = { kind: 'contact', stage: 'travel', to: neighborId, from: campId, people, key, title,
    path: [...journey.path], travel, start, due, complete: start + duration, cargo: actionCargo };
  if (key === 'attack') Object.assign(mission, {
    kit:copperKit ? bestKit(game.tech) : null,
    tools:game.tech.includes('tools'), spears:game.tech.includes('spears'), archery:game.tech.includes('archery'),
  });
  const message = key === 'attack' ? `La incursión llegará en ${travel} h.` : `Se espera respuesta tras ${travel + talksHours} h.`;
  return dispatch(game, world, mission, payment, `${title}: partida en marcha. ${message}`);
}

// The two scouts cover eight effort points per hour. Elevated views need no extra walking.
function scoutHours(world, id, radius) {
  if (radius === undefined) return 0; // Older trips returned immediately.
  // Saved parties retain the radius under which they left, including 1–3.
  const {x, y} = world.cells[id];
  let effort = 0;
  for (let dy = -radius; dy <= radius; dy++) {
    const span = Math.floor(Math.sqrt(radius ** 2 - dy ** 2));
    for (let dx = -span; dx <= span; dx++) {
      if (x + dx < 0 || x + dx >= world.width) continue;
      const cell = world.cells[(y + dy) * world.width + x + dx];
      if (!cell || cell.region < 0) continue;
      effort += 1 + Number(Boolean(cell.river)) + (cell.biome === 'Montaña' ? 2 : Number(cell.biome === 'Bosque'));
    }
  }
  return Math.ceil(effort / 8);
}

function scoutPlan(game, world, id, radius) {
  const site = world.cells[id];
  if (!site || site.region < 0) throw new Error('Elige tierra firme para explorar.');
  if (game.camps.some(camp => camp.id === id)) throw new Error('El emplazamiento ya tiene un campamento.');
  if (pending(game).some(mission => mission.kind === 'scout' && mission.to === id)) throw new Error('Ya hay exploradores en camino.');
  const minimum = minScoutRadius(site);
  if (radius !== undefined && (!Number.isInteger(radius) || radius < minimum || radius > maxScoutRadius)) {
    throw Error(`Elige un radio entero de ${minimum} a ${maxScoutRadius} para este terreno.`);
  }
  const survey = scoutHours(world, id, radius);
  let best;
  for (const camp of game.camps) {
    if (adultPopulation(camp) < 2 + Math.max(2, workOccupants(game, camp))) continue;
    const journey = journeyBetween(world, camp.id, id);
    if (!journey) continue;
    const travel = tripHours(game, journey.effort);
    const hours = travel * 2 + survey;
    const food = Math.ceil(hours / 24);
    if (camp.stock.food < food || (best && (travel > best.travel || (travel === best.travel && camp.id > best.from)))) continue;
    best = { from: camp.id, journey, travel, food, survey, hours };
  }
  if (!best) throw new Error('Hace falta un campamento conectado con residentes y raciones para la ida, el reconocimiento y la vuelta.');
  return best;
}

export function scoutQuote(game, world, id, radius = game.pace === 2 ? defaultScoutRadius : undefined) {
  try {
    const { travel, food, survey, hours } = scoutPlan(game, world, id, radius);
    if (survey) {
      const cost = `2 residentes y ${food} alimento · ${hours} h (${travel} h ida, ${survey} h reconocimiento, ${travel} h vuelta) · visión ${scoutRange(world.cells[id], radius)}.`;
      return { cost, reason:'', radius, travel, food, survey, hours };
    }
    return { cost: `2 residentes y ${food} alimento · ${travel * 2} h de ida y vuelta.`, reason: '' };
  } catch (error) {
    return { cost: '', reason: error.message };
  }
}

export function planScout(game, world, id, radius = game.pace === 2 ? defaultScoutRadius : undefined) {
  const { from, journey, travel, food, hours } = scoutPlan(game, world, id, radius);
  const site = world.cells[id];
  const start = now(game);
  const title = `Exploración del emplazamiento (${site.x + 1}, ${site.y + 1})`;
  const mission = { kind: 'scout', stage: 'travel', to: id, from, people: 2, title,
    ...(radius === undefined ? {} : {radius}), path: [...journey.path], travel, start, due: start + travel, complete: start + hours, cargo: cargo() };
  return dispatch(game, world, mission, cargo(food), `${title}: salió la partida de reconocimiento.`);
}

function nextStage(game, mission, stage, duration, text, carried = mission.cargo) {
  return log({ ...game, missions: [...pending(game), {
    ...mission, stage, start: mission.due, due: mission.due + duration, cargo: carried,
    complete: stage === 'return' ? mission.due + duration : mission.complete,
  }] }, `${mission.title}: ${text}`);
}

function finishFoundation(game, world, mission) {
  const reason = siteReason(game, world, mission.to);
  if (reason) {
    if (mission.from !== null) return nextStage(game, mission, 'return', mission.travel, `fundación cancelada. ${reason} Regresa la expedición.`);
    return log(game, `Expedición externa cancelada para ${mission.title}. ${reason}`);
  }
  const camp = { id: mission.to, name: mission.title, population: mission.people,
    capacity: game.pace === 2 && mission.from === null ? openingHousing(game) : INITIAL_POPULATION,
    ...(game.pace === 2 ? {baseHousing:mission.from === null ? openingHousing(game) : INITIAL_POPULATION, families:mission.families, elders:mission.elders ?? 0, ...(mission.children!==undefined?{children:mission.children,...(mission.adultCycle!==undefined?{adultCycle:mission.adultCycle}:{})}:{})} : {}),
    stock: stockWith(mission.cargo, { wood: 2 }, -1), shortage: 0, buildings: [], construction: null };
  return recordChanges(game, log({ ...game, camps: [...game.camps, camp] }, `Se fundó ${camp.name} tras el reconocimiento y la obra.`), camp.name, 'foundation');
}

function respond(game, world, mission) {
  const original = game.camps.find(camp => camp.id === mission.from);
  if (!original) return log(game, `${mission.title}: el campamento de origen ya no existe.`);
  const expedition = { ...original, population: original.population + mission.people, stock: { ...mission.cargo } };
  const probe = { ...game, camps: game.camps.map(camp => camp.id === original.id ? expedition : camp) };
  try {
    const resolved = interact(probe, world, mission.from, mission.to, mission.key);
    const outcome = resolved.camps.find(camp => camp.id === original.id).stock;
    let response = { ...game, politics: resolved.politics, events: resolved.events };
    if (mission.key === 'trade') {
      const entries = [];
      for (const good of goods) {
        const sold = mission.cargo[good] - outcome[good];
        if (sold <= 0) continue;
        addMovement(entries, game.turn, mission.from, good, sold, 'expedition', 'Liquidación de carga reservada', mission.to);
        addMovement(entries, game.turn, mission.from, good, -sold, 'trade', mission.title, mission.to);
      }
      response = appendLedger(response, entries);
    }
    return nextStage(response, { ...mission, traded: mission.key === 'trade' }, 'return', mission.travel,
      'respuesta recibida. Regresa la delegación.', outcome);
  } catch (error) {
    return nextStage(game, mission, 'return', mission.travel, `la acción no pudo completarse. ${error.message} Regresa la delegación.`);
  }
}

function arriveRaid(game, world, mission) {
  try {
    const contact = beginRaid(game, world, mission.from, mission.to, mission.path.at(-2), mission);
    return nextStage(contact.game, { ...mission, battle: contact.battle,
      complete: mission.due + raidRounds * raidRoundHours + mission.travel },
    'battle', raidRoundHours, 'la expedición entró en contacto. Empieza el encuentro.', cargo());
  } catch (error) {
    return nextStage(game, mission, 'return', mission.travel, `la incursión se canceló. ${error.message} Regresa la expedición.`);
  }
}

function closeRaid(game, world, mission, message) {
  const result = finishRaid(game, world, mission.from, mission.to, mission.battle);
  return nextStage(result.game, mission, 'return', mission.travel, message, cargo(result.loot));
}

function resolveRaidRound(game, world, mission) {
  const battle = raidRound(mission.battle);
  const updated = { ...mission, battle, people: raidPeople - battle.fallen };
  if (game.pace === 2 && updated.people < mission.people) {
    // Remove only this round's dead. The wounded return with their original cohort.
    const losses = mission.people - updated.people;
    const groups = splitFamilies(mission.families, losses, mission.people);
    updated.families = groups.stay;
    updated.elders = splitElders(mission.elders, mission.families, mission.people, groups.move, losses).stay;
  }
  const message = `Ronda ${battle.round}. Diferencia de presión ${battle.margin}, terreno ${battle.terrain}, fortificación ${battle.fortification}, guardia vecina ${battle.enemyGuard}. Moral ${battle.morale}/100, rival ${battle.enemyMorale}/100. ${battle.fallen} fallecidos y ${battle.wounded} heridos en total.`;
  if (battle.outcome) return closeRaid(game, world, updated, `${message} Regresa la expedición.`);
  return nextStage(game, updated, 'battle', raidRoundHours, message);
}

export function orderCharge(game, to) {
  const mission = pending(game).find(m => m.to === to && m.stage === 'battle' && raidMission(m));
  if (!mission || mission.due <= now(game)) throw new Error('No hay combate activo.');
  if (mission.battle.chargeRound !== null) throw new Error('Ya se ordenó un asalto en este combate.');
  const battle = {...mission.battle, chargeRound: mission.battle.round + 1};
  return {...game, missions: game.missions.map(m => m === mission ? {...m, battle} : m)};
}

export function retreatRaid(game, world, to) {
  const mission = pending(game).find(entry => entry.to === to && entry.stage === 'battle' && raidMission(entry));
  if (!mission || mission.due <= now(game)) throw new Error('No hay un encuentro activo del que retirarse.');
  const state = { ...game, missions: pending(game).filter(entry => entry !== mission) };
  return closeRaid(state, world, { ...mission, due: now(game), battle: { ...mission.battle, outcome: 'withdrawn' } },
    'retirada ordenada. Regresa la expedición.');
}

export function resolveMissions(game, world) {
  let state = game;
  while (true) {
    const mission = pending(state).filter(entry => entry.due <= now(state))
      .sort((a, b) => a.due - b.due || a.to - b.to)[0];
    if (!mission) return state;
    state = { ...state, missions: pending(state).filter(entry => entry !== mission) };
    switch (mission.stage) {
      case 'travel':
        if (mission.kind === 'foundation') state = nextStage(state, mission, 'survey', surveyHours, 'llegó la expedición. Empieza el reconocimiento.');
        else if (mission.kind === 'scout' && mission.radius !== undefined) {
          state = nextStage(state, mission, 'survey', scoutHours(world, mission.to, mission.radius), 'empieza el reconocimiento de la zona.');
        }
        else if (mission.kind === 'scout') state = nextStage(state, mission, 'return', mission.travel, 'exploración realizada. La partida regresa.');
        else if (raidMission(mission)) state = arriveRaid(state, world, mission);
        else state = nextStage(state, mission, 'talks', talksHours, 'llegó la delegación. La comunidad responderá en 48 h.');
        break;
      case 'survey':
        if (mission.kind === 'scout') {
          state = nextStage(state, mission, 'return', mission.travel, 'exploración realizada. La partida regresa.');
          break;
        }
        state = nextStage(state, mission, 'work', workHours, 'reconocimiento terminado. Empieza la obra.');
        break;
      case 'work':
        state = finishFoundation(state, world, mission);
        break;
      case 'battle':
        state = resolveRaidRound(state, world, mission);
        break;
      case 'talks':
        state = respond(state, world, mission);
        break;
      case 'return': {
        const label = `${mission.title}: regreso al campamento.`;
        const families = state.pace === 2
          ? mergeFamilies(state.camps.find(camp => camp.id === mission.from).families, mission.families) : undefined;
        state = recordChanges(state, log(changeCamp(state, mission.from, mission.people, mission.cargo, 1, families, mission.elders ?? 0), label), label,
          mission.traded ? 'trade' : 'expedition');
        break;
      }
    }
  }
}

export function restoreMissions(raw, game, world) {
  if (raw === undefined) return [];
  const valid = (value, min, max) => Number.isSafeInteger(value) && value >= min && value <= max;
  const land = id => Number.isInteger(id) && world.cells[id]?.region >= 0;
  const stages = { foundation: ['travel', 'survey', 'work', 'return'], contact: ['travel', 'talks', 'battle', 'return'], scout: ['travel', 'survey', 'return'] };
  const seen = new Set();
  if (!Array.isArray(raw)) throw new Error('Las misiones guardadas no son válidas.');
  // Earlier raids recorded only a copper cargo or the resulting pressure bonus.
  raw = raw.map(m => {
    if (!raidMission(m) || m.kit !== undefined) return m;
    const tools = game.tech.includes('tools') && (!m.battle || m.battle.preparation > 0);
    const metal = m.battle ? m.battle.preparation > Number(tools) : m.cargo?.copper === 1;
    return {...m, tools, kit:metal ? 'copperwork' : null, spears:false, archery:false,
      ...(m.battle ? {battle:{spears:false,archery:false,protected:false,fortification:0,...m.battle}} : {})};
  });
  for (const mission of raw) {
    const absent = mission?.from === null;
    const camp = game.camps.find(entry => entry.id === mission?.from);
    const scout = mission?.kind === 'scout';
    if ((mission?.radius !== undefined && (!scout || !valid(mission.radius, 1, maxScoutRadius) || !land(mission.to)))
      || (scout && mission.stage === 'survey' && mission.radius === undefined)) {
      throw new Error('Las misiones guardadas no son válidas.');
    }
    const scouting = scout ? scoutHours(world, mission.to, mission.radius) : 0;
    const duration = mission?.stage === 'survey' ? (scout ? scouting : surveyHours) : mission?.stage === 'work' ? workHours
      : mission?.stage === 'talks' ? talksHours : mission?.stage === 'battle' ? raidRoundHours : mission?.travel;
    const future = mission?.stage === 'travel' ? mission.kind === 'contact' && !raidMission(mission) ? talksHours + mission.travel
      : raidMission(mission) ? mission.travel + raidRoundHours * raidRounds : scout ? mission.travel + scouting : surveyHours + workHours
      : mission?.stage === 'battle' ? mission.travel + raidRoundHours * (raidRounds - 1 - mission.battle?.round)
        : mission?.stage === 'survey' ? (scout ? mission.travel : workHours) : mission?.stage === 'talks' ? mission.travel : 0;
    const legacyRaid = raidMission(mission) && mission.stage === 'travel' && mission.complete === mission.due + mission.travel;
    if (!mission || !Object.hasOwn(stages, mission.kind) || !stages[mission.kind].includes(mission.stage)
      || !land(mission.to) || (absent ? mission.kind !== 'foundation' || mission.stage === 'return' : !camp)
      || (raidMission(mission) ? mission.stage === 'talks' || !valid(mission.people, 1, raidPeople) : mission.stage === 'battle' || (mission.kind !== 'foundation' ? mission.people !== 2 : absent ? mission.people !== initialPopulation(game) : !valid(mission.people, 6, 24)))
      || !valid(mission.travel, 2, 1_000_000) || !valid(mission.start, 0, now(game))
      || mission.due !== mission.start + duration || mission.due <= now(game)
      || !valid(mission.complete, 0, 1_000_000_000)
      || (!legacyRaid && mission.complete !== mission.due + future)
      || typeof mission.title !== 'string' || !mission.title.trim() || mission.title.length > 200
      || (mission.traded !== undefined && (typeof mission.traded !== 'boolean' || mission.stage !== 'return' || mission.kind !== 'contact'))
      || !goods.every(good => valid(mission.cargo?.[good], 0, 30))
      || !Array.isArray(mission.path) || !mission.path.length || mission.path.length > world.cells.length
      || mission.path.at(-1) !== mission.to || (mission.path[0] !== (absent ? tribalOrigin(game, world) : mission.from)
        && !(absent && game.pace!==2 && game.openingProfile===undefined && legacyOpeningMission(game, world, mission)))
      || mission.path.some((id, i) => !land(id) || (i > 0 && Math.abs(world.cells[id].x - world.cells[mission.path[i - 1]].x)
        + Math.abs(world.cells[id].y - world.cells[mission.path[i - 1]].y) !== 1))
      || seen.has(`${mission.kind}:${mission.to}`)
      || (mission.kind === 'contact' ? mission.from === mission.to || !isNeighborCell(world, mission.to) || !['explore', 'pact', 'leave', 'trade', 'declare', 'attack', 'defend', 'peace', 'longPeace'].includes(mission.key)
        : mission.kind === 'scout' ? goods.some(good => mission.cargo[good] !== 0)
          : mission.cargo.wood !== 10 || mission.cargo.copper !== 0 || mission.cargo.food !== foundationFood(mission.from, mission.travel, mission.people))) {
      throw new Error('Las misiones guardadas no son válidas.');
    }
    if (game.pace === 2) {
      const newOpening=absent && game.openingProfile===OPENING_50;
      if(newOpening){
        const departure=mission.start-(mission.stage==='survey'?mission.travel:mission.stage==='work'?mission.travel+surveyHours:0);
        const elapsed=Math.floor(now(game)/24)-Math.floor(departure/24);
        const expectedChildren=openingChildren(elapsed);
        const matured=openingChildren(0).length-expectedChildren.length;
        if(departure<0||JSON.stringify(mission.children)!==JSON.stringify(expectedChildren)||mission.elders!==openingElders
          ||(mission.adultCycle??0)!==matured)
          throw Error('Censo de expedición inicial no válido.');
      }else if(mission.children!==undefined||mission.adultCycle!==undefined)throw Error('Cohortes infantiles inesperadas.');
      const adults=mission.people-(mission.children?.length??0);
      validateFamilies(mission.families, adults);
      if (mission.elders !== undefined) validateElders(mission.elders, mission.families, adults);
    } else if (mission.families !== undefined || mission.elders !== undefined) throw new Error('Las misiones guardadas no son válidas.');
    if (!validRaidSave(mission, game, world, valid)) throw new Error('Las misiones guardadas no son válidas.');
    seen.add(`${mission.kind}:${mission.to}`);
  }
  return raw.map(mission => raidMission(mission) && mission.stage === 'travel' && mission.complete === mission.due + mission.travel
    ? { ...mission, complete: mission.complete + raidRoundHours * raidRounds } : mission);
}

function validRaidSave(mission, game, world, valid) {
  const { battle, stage, people, cargo: carried } = mission;
  const physical = carried.bronzeGear !== undefined;
  if (physical && (!raidMission(mission) || mission.kit !== 'bronze' || carried.bronzeGear !== 1 || battle !== undefined)) return false;
  if (!raidMission(mission)) return battle === undefined;
  if (mission.kit !== null && (!Object.hasOwn(raidKits,mission.kit) || !game.tech.includes(mission.kit))) return false;
  for (const key of ['tools','spears','archery']) {
    if (typeof mission[key] !== 'boolean' || (mission[key] && !game.tech.includes(key))) return false;
  }
  const equipment = raidKits[mission.kit];
  if (stage === 'travel' || battle === undefined) {
    const fullKit = carried.food === 2 && carried.wood === 2 &&
      carried.copper === (physical ? 0 : (equipment?.cost ?? 0)); // Legacy bronze raids prepaid copper.
    const formerReturn = !physical && stage === 'return' && valid(carried.food, 0, 4) && carried.wood === 0 && carried.copper === 0;
    return battle === undefined && people === raidPeople && (stage === 'travel' ? fullKit : fullKit || formerReturn)
      && stage !== 'battle';
  }
  if (!battle || !valid(battle.round, 0, raidRounds) || !valid(battle.initialGuard, 0, 12) || battle.preparation !== Number(mission.tools) + (equipment?.pressure ?? 0)
    || !valid(battle.fortification,0,4)
    || (stage === 'battle' && battle.fortification !== (game.politics?.[mission.to]?.fortification ?? 0))
    || battle.terrain !== raidTerrain(world, mission.to, mission.path.at(-2))
    || people !== raidPeople - battle.fallen || carried.wood !== 0 || carried.copper !== 0
    || !valid(carried.food, 0, battle.outcome === 'victory' ? 4 : 0)) return false;
  let expected = initialBattle(battle.initialGuard, battle.terrain, battle.preparation,mission.spears,mission.archery,battle.fortification);
  if (battle.chargeRound !== null && !valid(battle.chargeRound, 1, Math.min(raidRounds, battle.round + 1))) return false;
  expected.chargeRound = battle.chargeRound;
  for (let round = 0; round < battle.round; round++) {
    if (expected.outcome) return false;
    expected = raidRound(expected);
  }
  if (!expected.outcome && stage === 'return') expected.outcome = 'withdrawn';
  if (!Object.entries(expected).every(([key, value]) => battle[key] === value)) return false;
  const relation = game.politics?.[mission.to];
  return stage === 'return' || (!battle.outcome && relation?.stance === 'war' && relation.guard === battle.initialGuard);
}
