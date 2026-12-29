import { tribalOrigin, rememberExploration } from './visibility.mjs';
import { transportPath } from './game.mjs';
import { INITIAL_POPULATION, urbanOwner } from './development.mjs';
import { addMovement, appendLedger, recordChanges } from './ledger.mjs';
import { interact, isNeighborCell, neighbors, raidPeople } from './politics.mjs';

const goods = ['food', 'wood', 'copper'];
const cargo = (food = 0, wood = 0, copper = 0) => ({ food, wood, copper });
const stockWith = (stock, change, sign = 1) => Object.fromEntries(goods.map(good => [good, stock[good] + sign * (change[good] ?? 0)]));
const has = (camp, stock) => goods.every(good => camp.stock[good] >= (stock[good] ?? 0));
const pending = game => game.missions ?? [];
const now = game => game.hour ?? 0;
const log = (game, text) => ({ ...game, events: [text, ...game.events].slice(0, 24) });
const surveyHours = 12;
const workHours = 24;
export const foundationHours = surveyHours + workHours;
export const expansionPeople = 8;
const talksHours = 48;
const externalKit = cargo(12, 10);
const tripHours = (game, effort) => 2 + Math.ceil(effort / (game.tech?.includes('roads') ? 8 : 6));
const pathCache = new WeakMap();
const raidMission = mission => mission?.kind === 'contact' && mission.key === 'attack' && mission.people === raidPeople;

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

function changeCamp(game, id, population, stock, sign) {
  return {
    ...game,
    camps: game.camps.map(camp => camp.id === id ? {
      ...camp, population: camp.population + sign * population, stock: stockWith(camp.stock, stock, sign),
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

function foundationPlan(game, world, id) {
  const reason = siteReason(game, world, id);
  const cost = 'Expedición: 8 residentes, 12 alimento y 10 madera.';
  if (reason) return { cost, reason };
  if (pending(game).some(mission => mission.kind === 'foundation' && mission.to === id)) {
    return { cost, reason: 'Una expedición ya se dirige a este emplazamiento.' };
  }
  if (!game.camps.length) {
    if (pending(game).some(mission => mission.kind === 'foundation')) return { cost, reason: 'La primera expedición sigue en marcha.' };
    const journey = openingJourney(game, world, id);
    if (!journey) return { cost, reason: 'No hay un trayecto terrestre desde el origen tribal.' };
    const travel = tripHours(game, journey.effort);
    return { cost: `Dotación externa: 24 personas, 12 alimento y 10 madera · ${travel + surveyHours + workHours} h.`,
      reason: '', journey, travel, from: null, people: INITIAL_POPULATION };
  }
  let best;
  for (const camp of game.camps) {
    if (camp.population < 16 || !has(camp, externalKit)) continue;
    const journey = journeyBetween(world, camp.id, id);
    if (!journey) continue;
    if (!best || journey.effort < best.journey.effort || (journey.effort === best.journey.effort && camp.id < best.from)) {
      const travel = tripHours(game, journey.effort);
      best = { cost: `${camp.name}: 8 residentes, 12 alimento y 10 madera · ${travel + surveyHours + workHours} h.`,
        reason: '', journey, travel, from: camp.id, people: expansionPeople };
    }
  }
  return best ?? { cost, reason: 'Hace falta un campamento conectado con al menos 16 residentes, 12 alimento y 10 madera.' };
}

export function foundationQuote(game, world, id) {
  const { cost, reason } = foundationPlan(game, world, id);
  return { cost, reason };
}

function dispatch(game, world, mission, payment, message) {
  game = rememberExploration(game,world);
  const after = mission.from === null ? game : changeCamp(game, mission.from, mission.people, payment, -1);
  return recordChanges(game, log({ ...after, missions: [...pending(game), mission] }, message), message, 'expedition');
}

export function planFoundation(game, world, id, name = '') {
  const plan = foundationPlan(game, world, id);
  if (plan.reason) throw new Error(plan.reason);
  const { journey, travel, from, people } = plan;
  const title = name.trim().slice(0, 40) || `Campamento ${game.camps.length + pending(game).filter(entry => entry.kind === 'foundation').length + 1}`;
  const start = now(game);
  const due = start + travel;
  const mission = { kind: 'foundation', stage: 'travel', to: id, from, people, travel, path: [...journey.path], title, start, due,
    cargo: cargo(foundationFood(from, travel), 10), complete: due + surveyHours + workHours };
  return dispatch(game, world, mission, externalKit, `${title}: salió la expedición. Llegada en ${travel} h, luego reconocimiento y obra.`);
}

const foundationFood = (from, travel) => from === null ? 12 : Math.max(0, 12 - Math.ceil(travel / 24));

function contactPlan(game, world, campId, neighborId, key) {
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
  const negotiation = key === 'attack' ? 0 : talksHours;
  const duration = travel * 2 + negotiation;
  const rations = Math.ceil(duration / 24);
  const payment = stockWith(actionCargo, { food: rations });
  const people = action.needs?.people ?? 2;
  const remaining = action.needs?.remaining ?? 2;
  const builders = camp.construction ? camp.construction.people ?? 1 : 0;
  const researchers = game.study?.campId === camp.id ? game.study.people ?? 1 : 0;
  const requiredPopulation = people + Math.max(remaining, builders + researchers);
  const missing = { people: Math.max(0, requiredPopulation - camp.population) };
  for (const good of goods) missing[good] = Math.max(0, payment[good] - camp.stock[good]);
  const labels = { people: 'residentes disponibles', food: 'alimento', wood: 'madera', copper: 'cobre' };
  const shortages = Object.entries(missing).filter(([, amount]) => amount > 0).map(([field, amount]) => `${amount} ${labels[field]}`);
  const reason = [action.reason, shortages.length ? `Faltan ${shortages.join(', ')}.` : ''].filter(Boolean).join(' ');
  const requirements = { people, remaining, ...payment, travelFood: rations, operationFood: actionCargo.food };
  const itinerary = key === 'attack' ? `${travel} h de ida y ${travel} h de regreso` : `${duration} h, incluidas 48 h de negociación`;
  const cost = key === 'attack'
    ? `${people} residentes salen y al menos ${remaining} permanecen · ${payment.food} alimento (${rations} de viaje y ${actionCargo.food} operativos), ${payment.wood} madera y ${payment.copper} cobre · ${itinerary}.`
    : `${people} residentes · ${payment.food} alimento, ${payment.wood} madera y ${payment.copper} cobre · ${itinerary}.`;
  return { action, neighbor, journey, travel, duration, people, actionCargo, payment, requirements, missing, reason, cost };
}

export function contactQuote(game, world, campId, neighborId, key) {
  try {
    const { cost, reason, requirements, missing, travel, duration } = contactPlan(game, world, campId, neighborId, key);
    return { cost, reason, requirements, missing, travel, duration };
  } catch (error) {
    return { cost: '', reason: error.message };
  }
}

export function planContact(game, world, campId, neighborId, key) {
  const { action, neighbor, journey, travel, duration, people, actionCargo, payment, reason } = contactPlan(game, world, campId, neighborId, key);
  if (reason) throw new Error(reason);
  const start = now(game);
  const due = start + travel;
  const title = `${action.name} · ${neighbor.name}`;
  const mission = { kind: 'contact', stage: 'travel', to: neighborId, from: campId, people, key, title,
    path: [...journey.path], travel, start, due, complete: start + duration, cargo: actionCargo };
  const message = key === 'attack' ? `La incursión llegará en ${travel} h.` : `Se espera respuesta tras ${travel + talksHours} h.`;
  return dispatch(game, world, mission, payment, `${title}: partida en marcha. ${message}`);
}

function scoutPlan(game, world, id) {
  const site = world.cells[id];
  if (!site || site.region < 0) throw new Error('Elige tierra firme para explorar.');
  if (game.camps.some(camp => camp.id === id)) throw new Error('El emplazamiento ya tiene un campamento.');
  if (pending(game).some(mission => mission.kind === 'scout' && mission.to === id)) throw new Error('Ya hay exploradores en camino.');
  let best;
  for (const camp of game.camps) {
    if (camp.population < 4) continue;
    const journey = journeyBetween(world, camp.id, id);
    if (!journey) continue;
    const travel = tripHours(game, journey.effort);
    const food = Math.ceil(2 * travel / 24);
    if (camp.stock.food < food || (best && (travel > best.travel || (travel === best.travel && camp.id > best.from)))) continue;
    best = { from: camp.id, journey, travel, food };
  }
  if (!best) throw new Error('Hace falta un campamento conectado con residentes y raciones para la ida y la vuelta.');
  return best;
}

export function scoutQuote(game, world, id) {
  try {
    const { travel, food } = scoutPlan(game, world, id);
    return { cost: `2 residentes y ${food} alimento · ${travel * 2} h de ida y vuelta.`, reason: '' };
  } catch (error) {
    return { cost: '', reason: error.message };
  }
}

export function planScout(game, world, id) {
  const { from, journey, travel, food } = scoutPlan(game, world, id);
  const site = world.cells[id];
  const start = now(game);
  const title = `Exploración del emplazamiento (${site.x + 1}, ${site.y + 1})`;
  const mission = { kind: 'scout', stage: 'travel', to: id, from, people: 2, title,
    path: [...journey.path], travel, start, due: start + travel, complete: start + travel * 2, cargo: cargo() };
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
  const camp = { id: mission.to, name: mission.title, population: mission.people, capacity: INITIAL_POPULATION,
    stock: stockWith(mission.cargo, { wood: 2 }, -1), shortage: 0, buildings: [], construction: null };
  return recordChanges(game, log({ ...game, camps: [...game.camps, camp] }, `Se fundó ${camp.name} tras el reconocimiento y la obra.`), camp.name, 'foundation');
}

function respond(game, world, mission) {
  const original = game.camps.find(camp => camp.id === mission.from);
  if (!original) return log(game, `${mission.title}: el campamento de origen ya no existe.`);
  const expedition = { ...original, population: original.population + mission.people, stock: { ...mission.cargo } };
  const probe = { ...game, camps: game.camps.map(camp => camp.id === original.id ? expedition : camp) };
  try {
    const resolved = interact(probe, world, mission.from, mission.to, mission.key, raidMission(mission) ? mission.people : undefined);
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
      raidMission(mission) ? 'se resolvió la incursión. Regresa el grupo.' : 'respuesta recibida. Regresa la delegación.', outcome);
  } catch (error) {
    return nextStage(game, mission, 'return', mission.travel, `la acción no pudo completarse. ${error.message} Regresa la delegación.`);
  }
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
        else if (mission.kind === 'scout') state = nextStage(state, mission, 'return', mission.travel, 'exploración realizada. La partida regresa.');
        else if (raidMission(mission)) state = respond(state, world, mission);
        else state = nextStage(state, mission, 'talks', talksHours, 'llegó la delegación. La comunidad responderá en 48 h.');
        break;
      case 'survey':
        state = nextStage(state, mission, 'work', workHours, 'reconocimiento terminado. Empieza la obra.');
        break;
      case 'work':
        state = finishFoundation(state, world, mission);
        break;
      case 'talks':
        state = respond(state, world, mission);
        break;
      case 'return': {
        const label = `${mission.title}: regreso al campamento.`;
        state = recordChanges(state, log(changeCamp(state, mission.from, mission.people, mission.cargo, 1), label), label,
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
  const stages = { foundation: ['travel', 'survey', 'work', 'return'], contact: ['travel', 'talks', 'return'], scout: ['travel', 'return'] };
  const seen = new Set();
  if (!Array.isArray(raw)) throw new Error('Las misiones guardadas no son válidas.');
  for (const mission of raw) {
    const absent = mission?.from === null;
    const camp = game.camps.find(entry => entry.id === mission?.from);
    const duration = mission?.stage === 'survey' ? surveyHours : mission?.stage === 'work' ? workHours
      : mission?.stage === 'talks' ? talksHours : mission?.travel;
    const future = mission?.stage === 'travel' ? mission.kind === 'contact' && !raidMission(mission) ? talksHours + mission.travel
      : mission.kind === 'scout' || raidMission(mission) ? mission.travel : surveyHours + workHours
      : mission?.stage === 'survey' ? workHours : mission?.stage === 'talks' ? mission.travel : 0;
    if (!mission || !Object.hasOwn(stages, mission.kind) || !stages[mission.kind].includes(mission.stage)
      || !land(mission.to) || (absent ? mission.kind !== 'foundation' || mission.stage === 'return' : !camp)
      || (raidMission(mission) ? mission.stage === 'talks' : mission.people !== (mission.kind !== 'foundation' ? 2 : absent ? INITIAL_POPULATION : expansionPeople))
      || !valid(mission.travel, 2, 1_000_000) || !valid(mission.start, 0, now(game))
      || mission.due !== mission.start + duration || mission.due <= now(game)
      || !valid(mission.complete, 0, 1_000_000_000)
      || mission.complete !== mission.due + future
      || typeof mission.title !== 'string' || !mission.title.trim() || mission.title.length > 200
      || (mission.traded !== undefined && (typeof mission.traded !== 'boolean' || mission.stage !== 'return' || mission.kind !== 'contact'))
      || !goods.every(good => valid(mission.cargo?.[good], 0, 30))
      || !Array.isArray(mission.path) || !mission.path.length || mission.path.length > world.cells.length
      || mission.path.at(-1) !== mission.to || mission.path[0] !== (absent ? tribalOrigin(game, world) : mission.from)
      || mission.path.some((id, i) => !land(id) || (i > 0 && Math.abs(world.cells[id].x - world.cells[mission.path[i - 1]].x)
        + Math.abs(world.cells[id].y - world.cells[mission.path[i - 1]].y) !== 1))
      || seen.has(`${mission.kind}:${mission.to}`)
      || (mission.kind === 'contact' ? !isNeighborCell(world, mission.to) || !['explore', 'pact', 'leave', 'trade', 'declare', 'attack', 'defend', 'peace'].includes(mission.key)
        : mission.kind === 'scout' ? goods.some(good => mission.cargo[good] !== 0)
          : mission.cargo.wood !== 10 || mission.cargo.copper !== 0 || mission.cargo.food !== foundationFood(mission.from, mission.travel))) {
      throw new Error('Las misiones guardadas no son válidas.');
    }
    seen.add(`${mission.kind}:${mission.to}`);
  }
  return raw;
}
