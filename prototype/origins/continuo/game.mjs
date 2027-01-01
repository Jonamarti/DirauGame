import {emptyRegionalFood,settleRegional,validateRegionalSite,regionalReceiptLabel} from './regional-food.mjs';
import {emptySources,validateSources,settleSources,sourceReceiptLabel} from './source-receipts.mjs';
import {validateCropParcel} from './crop-cycle.mjs';
import {validateWildSite} from './wild-food.mjs';
export {selectWildSource} from './wild-food.mjs';
export {enableCropParcel,sowCropParcel} from './crop-cycle.mjs';
import {validateLabProfile,isCropProfile,WILD_PROFILE} from './lab-profile.mjs';
import {validateOpeningProfile} from './opening-profile.mjs';
import { validateKnowledgeObservations } from './knowledge-campaign.mjs';
export { enableKnowledgeObservations, startIdeaResearch, ideaResearchOptions, localCropConditions } from './knowledge-campaign.mjs';
import { workplace, projectWork, workHour, validateWork } from './productivity.mjs';
import { taskFactor } from './careers.mjs';
import { settle, validateShift } from './shifts.mjs';
import { PORTER_CAPACITY, travelHours, portersNeeded, returnLeg } from './logistics.mjs';
import { dispatchWorkers, freeJobs, reservations } from './jobs.mjs';
import { laborRates, validateLabor } from './labor.mjs';
import {validatePlan, previewPlan} from './research-plan.mjs';
import {adultPopulation, workOccupants, validateDemography, ageTravelers} from './demography.mjs';
import { accessEffort } from './territory.mjs';
import {
  INITIAL_POPULATION, availableWorkers, urbanOwner, advanceDevelopment, campFoodNeed, productionBonuses, restoreDevelopment, completeHourlyField, hourlyFieldLabel,
  build as startBuilding, research as startResearch,
} from './development.mjs';
import { advancePolitics, isNeighborCell, restorePolitics } from './politics.mjs';

import { addMovement, appendLedger, GOODS, recordChanges, restoreLedger } from './ledger.mjs';

export { developmentOptions, campFoodNeed } from './development.mjs';
export { GOODS };

export const SAVE_KEY = 'dirau.origins.continuo.civil.v1';
export const DEFAULT_SEED = 'dirau-115';
export const FOOD_NEED = 6;
export const TRIBES = [
  { id: 0, name: 'Dirau', home: 'Alba' },
  { id: 1, name: 'Ardan', home: 'Ocaso' },
  { id: 2, name: 'Lume', home: 'Aurora' },
  { id: 3, name: 'Nara', home: 'Nevero' },
];
const TRIBE_REGIONS = ['Valle', 'Ocaso', 'Albor', 'Nival'];

const START_STOCK = { food: 12, wood: 8, copper: 0 };
const EXPANSION_COST = { food: START_STOCK.food, wood: START_STOCK.wood + 2 };
const OPENING_CAMPS = 2;
const MAX_AMOUNT = 99;
const MAX_TURN = 1_000_000;

function validTribe(tribe) {
  return Number.isInteger(tribe) && TRIBES.some(({ id }) => id === tribe);
}

export function createGame(seed, tribe = 0) {
  if (!validTribe(tribe)) throw new Error('Elige una tribu válida.');
  return {
    version: 2, seed, tribe, turn: 1, camps: [], routes: [], events: [],
    tech: [], study: null, politics: {}, ledger: [],
  };
}

const cellAt = (world, id) => Number.isInteger(id) ? world.cells[id] : undefined;
const onLand = (cell) => cell && cell.region >= 0;
const goodName = (good) => GOODS[good].toLowerCase();
const validGood = (good) => Object.hasOwn(GOODS, good);
const validQuantity = (value) => Number.isInteger(value) && value >= 1 && value <= MAX_AMOUNT;

export function chooseTribe(game, tribe) {
  if (!validTribe(tribe)) throw new Error('Elige una tribu válida.');
  if (game.camps.length) throw new Error('La tribu queda fijada al fundar el primer campamento.');
  return { ...game, tribe };
}

export function recommendedSite(game, world) {
  const localName = TRIBE_REGIONS[game.tribe];
  const region = world.regions?.find(({ name }) => name === localName);
  const camps = new Set(game.camps.map(({ id }) => id));
  let local = null;
  let global = null;
  for (const cell of world.cells) {
    if (!onLand(cell) || !cell.viable || cell.river || camps.has(cell.id) || isNeighborCell(world, cell.id)) continue;
    if (global === null || cell.score > global.score) global = cell;
    if (cell.region === region?.id && (local === null || cell.score > local.score)) local = cell;
  }
  return (local ?? global)?.id ?? null;
}

export function production(cell, previousShortage = 0) {
  return {
    food: Math.floor((cell.food * 0.1) + (cell.water * 0.03)),
    wood: Math.floor(cell.wood * 0.07),
    copper: Math.floor(cell.copper * 0.055 * (FOOD_NEED - previousShortage) / FOOD_NEED),
  };
}

export function setLabor(game, id, plan) {
  const camp = game.camps.find(site => site.id === id);
  if (!camp) throw Error('Localidad desconocida.');
  const labor = validateLabor(plan, availableWorkers(game, camp));
  if (labor.mode === 'manual') {
    for (const [key, count] of Object.entries(reservations(game, camp))) {
      if (count) labor[key] = (labor[key] ?? 0) + count;
    }
  }
  return { ...game, camps: game.camps.map(site =>
    site === camp ? { ...camp, labor, ...(camp.shift ? { retraining: true } : {}) } : site) };
}

function productionRates(game, world, camp, plan = camp.labor) {
  const campCell = world.cells[camp.id];
  const base = production(campCell);
  const bonus = productionBonuses(game.tech, camp.buildings, base);
  const available = availableWorkers(game, camp);
  const need = campFoodNeed(camp);
  const fed = need === 0 ? 0 : Math.max(0, need - camp.shortage) / need;
  const cropMode=isCropProfile(game.labProfile);
  const wildMode=game.labProfile===WILD_PROFILE;
  if (plan && plan.mode !== 'balanced') {
    const jobs=freeJobs(game,camp,plan);
    if(cropMode)jobs.farmers=0;
    if(wildMode)jobs.gatherers=0;
    return laborRates({
      food: base.food, wood: base.wood + bonus.wood,
      copper: (campCell.copper * 0.055 + bonus.copper) * fed,
    }, jobs, cropMode?0:bonus.food);
  }
  // Generalists rotate within the day, retaining the original campaign yields.
  const workers = available / INITIAL_POPULATION;
  return {
    food: wildMode?0:cropMode?base.food*available/48:(base.food + bonus.food) * workers,
    wood: (base.wood + bonus.wood) * workers,
    copper: (campCell.copper * 0.055 + bonus.copper) * workers * fed,
  };
}

const emptyShift = () => ({ food: 0, wood: 0, copper: 0 });

export function enableShifts(game, id) {
  const site = game.camps.find(c => c.id === id);
  if (!site || !Number.isSafeInteger(game.hour)) throw Error('Se requiere una localidad con reloj.');
  if (site.shift || site.shiftsPending) throw Error('Jornadas ya activadas.');
  const change = game.hour % 24 ? { shiftsPending: true } : { shift: emptyShift(), ...(game.labProfile===WILD_PROFILE?{wildShift:emptySources()}:{}) ,...(site.regionalConfig?{regionalShift:emptyRegionalFood()}:{}) };
  return { ...game, camps: game.camps.map(c => c === site ? { ...c, ...change } : c) };
}

function context(game, world, camp, plan) {
  const cell = world.cells[camp.id];
  return workplace(game, camp, cell, production(cell), plan);
}

export function workReport(game, world, camp) {
  return workHour(camp, context(game, world, camp), game.hour, true);
}

// Integrate before an arrival, midnight or another event changes staffing.
export function workInterval(game, world, hours) {
  if (!game.camps.some(c => c.shift)) return game;
  const entries = [];
  const camps = game.camps.map(camp => {
    if (!camp.shift) return camp;
    const updated = projectWork(camp, context(game, world, camp), game.hour, hours, true);
    addMovement(entries,game.turn,camp.id,'food',updated.stock.food-camp.stock.food,'production','Cosecha experimental');
    for (const good of ['wood', 'charcoal']) addMovement(entries, game.turn, camp.id, good, (updated.stock[good] ?? 0) - (camp.stock[good] ?? 0),
      'consumption', 'Combustible del taller de cobre');
    return updated;
  });
  const next = { ...game, camps };
  return entries.length ? appendLedger(next, entries) : next;
}

// Recover low-grade ore from the same material already extracted during shifts.
function recoverOre(game, camp, goods) {
  if (!camp.shift || !game.tech.includes('kilns') || !camp.buildings.includes('workshop')) return goods;
  return {...goods, ore: Math.floor(goods.copper / 2), tinOre: Math.floor(goods.copper / 4)};
}

// Split only experimental hourly deadlines. The projected copy changes
// staffing and infrastructure but never observes, pays or records knowledge.
function forecastWork(game,world,camp,hour,hours,plan=camp.labor){
  const end=hour+hours;
  let localGame=game;
  const study=game.study?.kind==='idea'&&game.study.campId===camp.id?game.study:null;
  if(study&&study.due<=hour)localGame={...localGame,study:null};
  while(hour<end){
    const field=camp.construction?.kind==='field-hour'?camp.construction:null;
    if(field&&field.due<=hour){camp=completeHourlyField(camp);continue;}
    const boundary=Math.min(end,localGame.study===study&&study?study.due:Infinity,field?.due??Infinity);
    camp=projectWork(camp,context(localGame,world,camp,plan),hour,boundary-hour);
    hour=boundary;
    if(study?.due===hour)localGame={...localGame,study:null};
    if(field?.due===hour)camp=completeHourlyField(camp);
  }
  return camp;
}

export function campProduction(game, world, camp, plan = camp.labor) {
  if (camp.shift) {
    const projected=forecastWork(game,world,camp,game.hour,24-game.hour%24,plan);
    const goods=settle(projected.shift).goods;
    goods.food+=projected.stock.food-camp.stock.food;
    return recoverOre(game,camp,goods);
  }
  const rates = productionRates(game, world, camp, plan);
  return { food: Math.floor(rates.food), wood: Math.floor(rates.wood), copper: Math.floor(rates.copper) };
}

// Project the current allocation, including future seasons, practice and depletion.
export function foodSchedule(game, world, camp, days) {
  const dailyFood = Math.floor(productionRates(game, world, camp).food);
  if (!camp.shift && !camp.shiftsPending) return Array(days).fill(dailyFood);
  const site = context(game, world, camp);
  const hourly=game.study?.kind==='idea'&&game.study.campId===camp.id||camp.construction?.kind==='field-hour';
  let hour = game.hour;
  return Array.from({ length: days }, () => {
    const hours = 24 - hour % 24;
    if (!camp.shift) {
      hour += hours;
      camp = { ...camp, shift: emptyShift(), ...(game.labProfile===WILD_PROFILE?{wildShift:emptySources()}:{}) ,...(camp.regionalConfig?{regionalShift:emptyRegionalFood()}:{}) };
      return dailyFood;
    }
    const foodBefore=camp.stock.food;
    camp = hourly
      ? forecastWork(game,world,camp,hour,hours) : projectWork(camp, site, hour, hours);
    const { goods, remainder } = settle(camp.shift);
    hour += hours;
    camp = { ...camp, shift: remainder, ...(game.labProfile===WILD_PROFILE?{wildShift:settleSources(camp.wildShift,camp.shift.food).remainder}:{}), ...(camp.regionalConfig?{regionalShift:settleRegional(camp.regionalShift).remainder}:{}), stock: { ...camp.stock, wood: camp.stock.wood + goods.wood } };
    return goods.food+camp.stock.food-foodBefore;
  });
}

export function foundationOptions(game, world, id) {
  const cell = cellAt(world, id);
  const opening = game.camps.length < OPENING_CAMPS;
  const cost = opening
    ? 'Dotación inicial: 12 alimento y 8 madera.'
    : 'Expedición: 12 alimento y 10 madera desde un campamento.';
  let reason = '';
  if (!onLand(cell) || cell.river) reason = 'Elige tierra firme fuera del cauce.';
  else if (urbanOwner(game,id)) reason = 'Ya hay un campamento aquí.';
  else if (isNeighborCell(world, id)) reason = 'Aquí vive una comunidad vecina.';
  if (reason || opening) return { cost, reason, source: null };

  let source = null;
  let nearest = Infinity;
  for (const camp of game.camps) {
    if (camp.stock.food < EXPANSION_COST.food || camp.stock.wood < EXPANSION_COST.wood) continue;
    const origin = cellAt(world, camp.id);
    const distance = Math.abs(origin.x - cell.x) + Math.abs(origin.y - cell.y);
    if (distance < nearest) {
      source = camp;
      nearest = distance;
    }
  }
  return source
    ? { cost: `Expedición desde ${source.name}: 12 alimento y 10 madera.`, reason: '', source: { id: source.id, name: source.name } }
    : { cost, reason: 'Hace falta un campamento con 12 alimento y 10 madera.', source: null };
}

export function foundCamp(game, world, id, label = '') {
  if(game.openingProfile!==undefined)throw Error('El perfil de 50 requiere fundación mediante expedición.');
  const { reason, source } = foundationOptions(game, world, id);
  if (reason) throw new Error(reason);
  const cell = cellAt(world, id);
  const camps = source ? game.camps.map((camp) => camp.id === source.id ? {
    ...camp,
    stock: {
      ...camp.stock, food: camp.stock.food - EXPANSION_COST.food, wood: camp.stock.wood - EXPANSION_COST.wood,
    },
  } : camp) : game.camps;
  const name = label.trim().slice(0, 40) || `Campamento ${game.camps.length + 1}`;
  const settled = {
    ...game,
    camps: [...camps, {
      id, name, stock: { ...START_STOCK }, shortage: 0,
      population: INITIAL_POPULATION, capacity: INITIAL_POPULATION, buildings: [], construction: null,
    }],
    events: [
      `Se fundó ${name} en (${cell.x + 1}, ${cell.y + 1})${source ? ` con suministros de ${source.name}` : ''}.`,
      ...game.events,
    ].slice(0, 24),
  };
  if (!source) return recordChanges(game, settled, `Dotación inicial de ${name}`, 'foundation');

  const entries = [];
  for (const [good, quantity] of Object.entries(START_STOCK)) {
    const label = `Fundación de ${name}`;
    addMovement(entries, game.turn, source.id, good, -quantity, 'transfer', label, id);
    addMovement(entries, game.turn, id, good, quantity, 'transfer', label, source.id);
  }
  addMovement(entries, game.turn, source.id, 'wood', START_STOCK.wood - EXPANSION_COST.wood, 'consumption', 'Coste de fundación');
  return appendLedger(settled, entries);
}

export function build(game, world, id, key, people, siteId) {
  const next = startBuilding(game, world, id, key, people, undefined, siteId);
  const project = next.camps.find((camp) => camp.id === id).construction;
  return recordChanges(game, next, project.kind==='field-hour'? hourlyFieldLabel(project) : `Obra: ${project.name}`, 'build');
}

export function research(game, world, id, key, people) {
  const next = startResearch(game, world, id, key, people);
  return recordChanges(game, next, `Investigación: ${next.study.name}`, 'research');
}

export function setWatch(game,id,watch) {
  const camp = game.camps.find(c=>c.id===id);
  if (!camp || ![0,2,4].includes(watch)) throw Error('Guardia local no válida.');
  const free = availableWorkers(game,camp) + (camp.watch ?? 0);
  if (watch > free) throw Error(`Faltan ${watch-free} adultos libres para la guardia.`);
  return {...game,camps:game.camps.map(c=>c===camp ? {...c,watch} : c)};
}

function continueResearch(game,world) {
  if (!game.researchPlan || game.study) return game;
  const {key} = previewPlan(game,game.researchPlan);
  const {campId,people} = game.researchPlan;
  return key ? research(game,world,campId,key,people) : game;
}

export function setResearchPlan(game,world,plan) {
  if (plan === null) {
    const next = {...game};
    delete next.researchPlan;
    return next;
  }
  return continueResearch({...game,researchPlan:validatePlan(game,plan)},world);
}

function push(queue, item) {
  let index = queue.length;
  while (index > 0) {
    const parent = Math.floor((index - 1) / 2);
    if (queue[parent].cost <= item.cost) break;
    queue[index] = queue[parent];
    index = parent;
  }
  queue[index] = item;
}

function pop(queue) {
  const first = queue[0];
  const last = queue.pop();
  if (queue.length === 0) return first;

  let index = 0;
  while (index * 2 + 1 < queue.length) {
    let child = index * 2 + 1;
    if (child + 1 < queue.length && queue[child + 1].cost < queue[child].cost) child++;
    if (queue[child].cost >= last.cost) break;
    queue[index] = queue[child];
    index = child;
  }
  queue[index] = last;
  return first;
}

export function transportPath(world, from, to) {
  if (!onLand(cellAt(world, from)) || !onLand(cellAt(world, to)) || from === to) return null;

  const frontier = [];
  const distances = new Float64Array(world.cells.length).fill(Infinity);
  const previous = new Int32Array(world.cells.length).fill(-1);
  distances[from] = 0;
  push(frontier, { id: from, cost: 0 });

  while (frontier.length) {
    const current = pop(frontier);
    if (current.cost !== distances[current.id]) continue;
    if (current.id === to) {
      const path = [];
      for (let id = to; id !== -1; id = previous[id]) path.push(id);
      return { effort: current.cost, path: path.reverse() };
    }

    const here = world.cells[current.id];
    const neighbors = [
      here.x > 0 ? current.id - 1 : -1,
      here.x < world.width - 1 ? current.id + 1 : -1,
      current.id - world.width,
      current.id + world.width,
    ];
    for (const id of neighbors) {
      const next = world.cells[id];
      if (!onLand(next)) continue;
      const cost = current.cost + accessEffort(here, next);
      if (cost >= distances[id]) continue;
      distances[id] = cost;
      previous[id] = current.id;
      push(frontier, { id, cost });
    }
  }
  return null;
}

export function transportCost(effort, quantity, tech = []) {
  if (!quantity) return 0;
  const roads = tech.includes('roads');
  return Math.ceil(effort / (roads ? 32 : 24)) * Math.ceil(quantity / (roads ? 12 : 8));
}

// Isolated quote at current stocks. Actual closes pass the remaining pool after earlier routes.
export function shipmentQuote(game, route, source = game.camps.find(c => c.id === route.from),
  available = dispatchWorkers(game, source)) {
  let quantity = Math.min(route.quantity, source.stock[route.good] ?? 0, available * PORTER_CAPACITY);
  const discount = Number(taskFactor(source, game.tech, 'porters') >= 1.05);
  const costOf = amount => amount ? Math.max(1, transportCost(route.effort, amount, game.tech) - discount) : 0;
  while (quantity > 0 && costOf(quantity)
    + (route.good === 'wood' ? quantity : 0) > source.stock.wood) quantity--;
  const reason = quantity ? '' : !available ? 'porteadores'
    : !source.stock[route.good] ? 'existencias' : 'madera de transporte';
  return { quantity, reason, cost: costOf(quantity), fullCost: costOf(route.quantity) };
}

export function setRoute(game, world, from, to, good, quantity) {
  const ids = new Set(game.camps.map((camp) => camp.id));
  if (!ids.has(from) || !ids.has(to) || from === to) {
    throw new Error('Selecciona dos campamentos distintos.');
  }
  if (!validGood(good) || !validQuantity(quantity)) {
    throw new Error('Elige un recurso y una cantidad entera entre 1 y 99.');
  }

  const id = `${from}-${to}-${good}`;
  const previous = game.routes.find((route) => route.id === id);
  const journey = previous || transportPath(world, from, to);
  if (!journey) throw new Error('Los dos campamentos no están conectados por tierra.');
  const route = { id, from, to, good, quantity, path: journey.path, effort: journey.effort };
  const routes = previous
    ? game.routes.map((entry) => entry.id === id ? route : entry)
    : [...game.routes, route];
  return { ...game, routes };
}

export function removeRoute(game, id) {
  return { ...game, routes: game.routes.filter((route) => route.id !== id) };
}

export function resolveShipments(game) {
  const shipments = game.shipments ?? [];
  const arriving = shipments.filter(({ due }) => due <= game.hour);
  const returns = (game.returns ?? []).filter(({ due }) => due > game.hour);
  const home = (game.returns ?? []).filter(({ due }) => due <= game.hour);
  if (!arriving.length && !home.length) return game;

  const camps = new Map(game.camps.map((camp) => [camp.id, camp]));
  const entries = [];
  const events = [];
  for (const { from, people } of home) {
    events.push(`${camps.get(from).name}: regresaron ${people} porteadores.`);
  }
  for (const shipment of arriving) {
    const { to, from, good, quantity, title } = shipment;
    const camp = camps.get(to);
    if (!camp) throw new Error('El destino de la carga no existe.');
    camps.set(to, { ...camp, stock: { ...camp.stock, [good]: (camp.stock[good] ?? 0) + quantity } });
    // Older saves already dispatched the cargo without any crew reservation.
    if (shipment.people) returns.push(returnLeg(shipment));
    addMovement(entries, game.turn, to, good, quantity, 'transfer', title, from);
    events.push(`${title}: llegaron ${quantity} de ${goodName(good)}.`);
  }
  return appendLedger({
    ...game,
    returns,
    shipments: shipments.filter(({ due }) => due > game.hour),
    camps: [...camps.values()],
    events: [...events, ...game.events].slice(0, 24),
  }, entries);
}

export function restoreShipments(raw, game, world) {
  if (raw === undefined) return [];
  const sites = new Set(game.camps.map(({ id }) => id));
  const seen = new Set();
  if (!Array.isArray(raw)) throw new Error('Las cargas guardadas no son válidas.');
  for (const shipment of raw) {
    const { from, to, good, quantity, start, due, path, title } = shipment ?? {};
    const id = `${from}-${to}-${good}-${start}`;
    const journey = sites.has(from) && sites.has(to) ? transportPath(world, from, to) : null;
    if ((shipment?.people !== undefined && shipment.people !== portersNeeded(quantity))
      || !journey || !validGood(good) || !validQuantity(quantity) || !Number.isSafeInteger(start)
      || start < 0 || start > game.hour || start % 24 !== 0 || due !== start + travelHours(journey.effort)
      || due <= game.hour || !Array.isArray(path) || path.length !== journey.path.length
      || !path.every((cell, index) => cell === journey.path[index]) || typeof title !== 'string'
      || !title.trim() || title.length > 100 || seen.has(id)) throw new Error('Las cargas guardadas no son válidas.');
    seen.add(id);
  }
  return raw;
}

export function restoreReturns(raw, game, world) {
  if (raw === undefined) return undefined;
  const invalid = () => { throw Error('Los regresos de porteadores no son válidos.'); };
  if (!Array.isArray(raw)) invalid();
  const sites = new Set(game.camps.map(({ id }) => id));
  const seen = new Set();
  return raw.map(leg => {
    const { from, to, start, due, path, people, cargoGood, quantity } = leg ?? {};
    const journey = sites.has(from) && sites.has(to) ? transportPath(world, from, to) : null;
    if (!journey || !validGood(cargoGood) || !validQuantity(quantity)
      || people !== portersNeeded(quantity)) invalid();
    const hours = travelHours(journey.effort);
    const id = `${from}-${to}-${cargoGood}-${start}`;
    if (!Number.isSafeInteger(start) || start < hours || (start - hours) % 24 !== 0
      || start > game.hour || due !== start + hours || due <= game.hour
      || !Array.isArray(path) || path.length !== journey.path.length
      || !path.every((cell, index) => cell === journey.path.at(-1 - index)) || seen.has(id)) invalid();
    seen.add(id);
    return { from, to, start, due, path, people, cargoGood, quantity };
  });
}

export function advanceTurn(game, world) {
  if (game.turn >= MAX_TURN) throw new Error('Se alcanzó el límite de días.');
  const events = [];
  const entries = [];
  const movement = (site, good, delta, kind, label, peer) =>
    addMovement(entries, game.turn, site, good, delta, kind, label, peer);
  const camps = game.camps.map((camp) => {
    const closedShift = camp.shift && settle(camp.shift);
    const regionalClose=camp.regionalConfig&&camp.shift?settleRegional(camp.regionalShift):null;
    const sourceClose=regionalClose?.legacy??(game.labProfile===WILD_PROFILE&&camp.shift?settleSources(camp.wildShift,camp.shift.food):null);
    const yieldThisTurn = closedShift ? recoverOre(game, camp, closedShift.goods) : campProduction(game, world, camp);
    const foodNeed = campFoodNeed(camp);
    const stock = { ...camp.stock };
    for (const [good, quantity] of Object.entries(yieldThisTurn)) {
      stock[good] = (stock[good] ?? 0) + quantity;
      if(good==='food'&&sourceClose){
        for(const receipt of regionalClose?.receipts??sourceClose.receipts){
          movement(camp.id,'food',receipt.quantity,'production',regionalClose?regionalReceiptLabel(receipt):sourceReceiptLabel(receipt));
          if(regionalClose&&receipt.quantity)entries.at(-1).regionalGroups=receipt.groups;
        }
      }else movement(camp.id, good, quantity, 'production', 'Producción local');
    }
    const shortage = Math.max(0, foodNeed - stock.food);
    movement(camp.id, 'food', -(foodNeed - shortage), 'consumption', 'Raciones consumidas');
    stock.food = Math.max(0, stock.food - foodNeed);
    const updated = { ...camp, stock, shortage };
    if (closedShift) updated.shift = closedShift.remainder;
    if(sourceClose)updated.wildShift=sourceClose.remainder;
    if(regionalClose)updated.regionalShift=regionalClose.remainder;
    if (camp.shiftsPending) {
      delete updated.shiftsPending;
      updated.shift = emptyShift();
      if(game.labProfile===WILD_PROFILE)updated.wildShift=emptySources();
      if(camp.regionalConfig)updated.regionalShift=emptyRegionalFood();
    }
    return updated;
  });

  const byId = new Map(camps.map((camp) => [camp.id, camp]));
  const arrivals = [];
  const civilClock = Number.isSafeInteger(game.hour);
  const shipments = [...(game.shipments ?? [])];
  // One allocation per origin. Later routes cannot reuse crews sent earlier this midnight.
  const remaining = new Map();
  for (const route of game.routes) {
    const source = byId.get(route.from);
    const target = byId.get(route.to);
    const available = remaining.get(source.id) ?? dispatchWorkers(game, source);
    const { quantity, cost, reason } = shipmentQuote(game, route, source, available);
    const title = `${source.name} → ${target.name}`;
    if (!quantity) {
      events.push(`${title}: sin envío de ${goodName(route.good)} por falta de ${reason}.`);
      continue;
    }

    const people = portersNeeded(quantity);
    remaining.set(source.id, available - people);
    source.stock[route.good] -= quantity;
    source.stock.wood -= cost;
    movement(source.id, route.good, -quantity, 'transfer', title, target.id);
    movement(source.id, 'wood', -cost, 'consumption', `Transporte · ${title}`);
    if (civilClock) {
      const hours = travelHours(route.effort);
      shipments.push({
        from: source.id, to: target.id, good: route.good, quantity, people, start: game.hour,
        due: game.hour + hours, path: route.path, title,
      });
      events.push(`${title}: salieron ${quantity} de ${goodName(route.good)}. Llegada en ${hours} h.`);
    } else {
      arrivals.push({ target, good: route.good, quantity });
      movement(target.id, route.good, quantity, 'transfer', title, source.id);
      events.push(`${title}: ${quantity}/${route.quantity} de ${goodName(route.good)} entregado, ${cost} de madera de transporte.`);
    }
  }

  for (const { target, good, quantity } of arrivals) {
    target.stock[good] = (target.stock[good] ?? 0) + quantity;
  }
  for (const camp of camps) {
    const receivedForMeals = Math.min(camp.shortage, camp.stock.food);
    camp.stock.food -= receivedForMeals;
    camp.shortage -= receivedForMeals;
    movement(camp.id, 'food', -receivedForMeals, 'consumption', 'Raciones de suministro consumidas');
    if (camp.shortage) events.push(`${camp.name} tuvo un déficit de ${camp.shortage} de alimento.`);
  }
  const daily = { ...game, turn: game.turn + 1, camps, ...(civilClock ? { shipments } : {}) };
  if (game.pace === 2 && game.missions) daily.missions = game.missions.map(ageTravelers);
  const next = advanceDevelopment(daily, events);
  for (const [index, camp] of next.camps.entries()) {
    movement(camp.id, 'food', camp.stock.food - camps[index].stock.food, 'consumption', 'Ayuda a la natalidad');
  }
  next.events = [
    `Día ${next.turn} · ${events.length ? 'actividad de los campamentos' : 'sin incidencias'}`,
    ...events, ...game.events,
  ].slice(0, 24);
  const closed = appendLedger(next, entries);
  const settled = recordChanges(closed, advancePolitics(closed, world), 'Consecuencias de las relaciones exteriores', 'politics');
  return continueResearch(settled,world);
}

export function restoreGame(snapshot, world) {
  const saved = JSON.parse(snapshot);
  const validNatural = (value) => Number.isSafeInteger(value) && value >= 0;
  if (!saved || (saved.pace !== undefined && (saved.pace !== 2 || saved.version !== 2)) || ![1, 2].includes(saved.version) || typeof saved.seed !== 'string' || saved.seed !== world.seed
    || !validNatural(saved.turn) || saved.turn < 1 || saved.turn > MAX_TURN || !Array.isArray(saved.camps)
    || !Array.isArray(saved.routes) || !Array.isArray(saved.events)
    || saved.events.length > 24 || !saved.events.every((event) => typeof event === 'string')) {
    throw new Error('El guardado no es válido.');
  }

  validateOpeningProfile(saved);
  validateLabProfile(saved);
  const tribe = Object.hasOwn(saved, 'tribe') ? saved.tribe : 0;
  if (!validTribe(tribe)) throw new Error('El guardado contiene una tribu no válida.');

  const seen = new Set();
  for (const camp of saved.camps) {
    if (!camp || !onLand(cellAt(world, camp.id)) || world.cells[camp.id].river || seen.has(camp.id)
      || typeof camp.name !== 'string' || camp.name.length < 1 || camp.name.length > 40
      || !camp.stock || !Object.keys(GOODS).every((good) => (['boards', 'charcoal', 'ore', 'tinOre', 'tin', 'bronze', 'bronzeGear'].includes(good) && camp.stock[good] === undefined) || validNatural(camp.stock[good]))
      || !validNatural(camp.shortage) || (saved.version === 1 && camp.shortage > FOOD_NEED)) {
      throw new Error('El guardado contiene un campamento no válido.');
    }
    validateDemography(camp);
    validateWork(camp, world.cells[camp.id], saved.hour);
    validateCropParcel(camp,saved);
    validateWildSite(camp,saved,world.cells[camp.id]);
    validateRegionalSite(camp,saved,world.cells[camp.id]);
    if(saved.labProfile===WILD_PROFILE&&camp.shift)validateSources(camp.wildShift,camp.shift.food);
    else if(camp.wildShift!==undefined)throw Error('Acumulador silvestre fuera del laboratorio o sin jornadas');
    validateKnowledgeObservations(camp, saved);
    if (camp.shift !== undefined || camp.shiftsPending !== undefined) {
      if (!validNatural(saved.hour) || (camp.shiftsPending !== undefined &&
          (camp.shiftsPending !== true || camp.shift !== undefined || saved.hour % 24 === 0))) {
        throw Error('Activación de jornadas no válida.');
      }
      validateShift(camp.shift, saved.hour);
    }
    if (camp.labor !== undefined) camp.labor = validateLabor(camp.labor);
    seen.add(camp.id);
  }

  const development = restoreDevelopment(saved, saved.camps, world);
  if (development.camps.some(camp => workOccupants(development, camp) > adultPopulation(camp))) {
    throw new Error("No hay suficientes adultos para los trabajos guardados.");
  }
  let game = {
    ...createGame(saved.seed, tribe), ...(saved.pace === 2 ? {pace:2} : {}), ...(saved.openingProfile!==undefined?{openingProfile:saved.openingProfile}:{}), ...(saved.labProfile!==undefined?{labProfile:saved.labProfile}:{}), ...development, turn: saved.turn, events: saved.events,
    politics: restorePolitics(saved.politics, world, development.camps, saved.turn),
    ledger: restoreLedger(saved.ledger, world, saved.turn),
  };
  if (saved.researchPlan !== undefined) game.researchPlan = validatePlan(game,saved.researchPlan);
  for (const route of saved.routes) {
    const routeCount = game.routes.length;
    game = setRoute(game, world, route.from, route.to, route.good, route.quantity);
    if (game.routes.length === routeCount) throw new Error('El guardado contiene rutas repetidas.');
  }
  return game;
}

export function saveGame(game) {
  const { routes, ...snapshot } = game;
  return JSON.stringify({
    ...snapshot,
    routes: routes.map(({ from, to, good, quantity }) => ({ from, to, good, quantity })),
  });
}
