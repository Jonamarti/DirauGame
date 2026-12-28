export const SAVE_KEY = 'dirau.origins.continuo.v1';
export const DEFAULT_SEED = 'dirau-115';
export const GOODS = { food: 'Alimento', wood: 'Madera', copper: 'Cobre' };
export const FOOD_NEED = 6;
const START_STOCK = { food: 12, wood: 8, copper: 0 };
const MAX_AMOUNT = 99;
const MAX_TURN = 1_000_000;

export function createGame(seed) {
  return { version: 1, seed, turn: 1, camps: [], routes: [], events: [] };
}

const cellAt = (world, id) => Number.isInteger(id) ? world.cells[id] : undefined;
const onLand = (cell) => cell && cell.region >= 0;
const goodName = (good) => GOODS[good].toLowerCase();
const validGood = (good) => Object.hasOwn(GOODS, good);
const validQuantity = (value) => Number.isInteger(value) && value >= 1 && value <= MAX_AMOUNT;

export function production(cell, previousShortage = 0) {
  return {
    food: Math.floor((cell.food * 0.1) + (cell.water * 0.03)),
    wood: Math.floor(cell.wood * 0.07),
    copper: Math.floor(cell.copper * 0.055 * (FOOD_NEED - previousShortage) / FOOD_NEED),
  };
}

export function foundCamp(game, world, id, label = '') {
  const cell = cellAt(world, id);
  if (!onLand(cell) || cell.river) throw new Error('Elige tierra firme fuera del cauce.');
  if (game.camps.some((camp) => camp.id === id)) throw new Error('Ya hay un campamento aquí.');

  const name = label.trim().slice(0, 40) || `Campamento ${game.camps.length + 1}`;
  return {
    ...game,
    camps: [...game.camps, { id, name, stock: { ...START_STOCK }, shortage: 0 }],
    events: [`Se fundó ${name} en (${cell.x + 1}, ${cell.y + 1}).`, ...game.events].slice(0, 24),
  };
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
      const slope = Math.floor(Math.abs(here.elevation - next.elevation) / 12);
      const highGround = Math.floor((here.elevation + next.elevation) / 60);
      const difficult = here.biome === 'Montaña' || next.biome === 'Montaña' ? 3 : 0;
      const riverCrossing = Boolean(here.river) !== Boolean(next.river) ? 2 : 0;
      const cost = current.cost + 1 + slope + highGround + difficult + riverCrossing;
      if (cost >= distances[id]) continue;
      distances[id] = cost;
      previous[id] = current.id;
      push(frontier, { id, cost });
    }
  }
  return null;
}

export function transportCost(effort, quantity) {
  if (!quantity) return 0;
  return Math.ceil(effort / 24) * Math.ceil(quantity / 8);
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

export function advanceTurn(game, world) {
  if (game.turn >= MAX_TURN) throw new Error('Se alcanzó el límite de turnos.');
  const events = [];
  const camps = game.camps.map((camp) => {
    const yieldThisTurn = production(world.cells[camp.id], camp.shortage);
    const stock = Object.fromEntries(Object.keys(GOODS).map((good) => [good, camp.stock[good] + yieldThisTurn[good]]));
    const shortage = Math.max(0, FOOD_NEED - stock.food);
    stock.food = Math.max(0, stock.food - FOOD_NEED);
    return { ...camp, stock, shortage };
  });

  const byId = new Map(camps.map((camp) => [camp.id, camp]));
  const arrivals = [];
  for (const route of game.routes) {
    const source = byId.get(route.from);
    const target = byId.get(route.to);
    let quantity = Math.min(route.quantity, source.stock[route.good]);
    while (quantity > 0 && transportCost(route.effort, quantity) + (route.good === 'wood' ? quantity : 0) > source.stock.wood) {
      quantity--;
    }

    const cost = transportCost(route.effort, quantity);
    source.stock[route.good] -= quantity;
    source.stock.wood -= cost;
    if (quantity > 0) arrivals.push({ target, good: route.good, quantity });

    const delivery = `${source.name} → ${target.name}`;
    events.push(quantity > 0
      ? `${delivery}: ${quantity}/${route.quantity} de ${goodName(route.good)} entregado, ${cost} de madera de transporte.`
      : `${delivery}: sin envío de ${goodName(route.good)} por falta de existencias o de madera.`);
  }

  for (const { target, good, quantity } of arrivals) {
    target.stock[good] += quantity;
  }
  for (const camp of camps) {
    const receivedForMeals = Math.min(camp.shortage, camp.stock.food);
    camp.stock.food -= receivedForMeals;
    camp.shortage -= receivedForMeals;
    if (camp.shortage) events.push(`${camp.name} tuvo un déficit de ${camp.shortage} de alimento.`);
  }
  return {
    ...game,
    turn: game.turn + 1,
    camps,
    events: [`Turno ${game.turn + 1} · ${events.length ? 'producción, consumo y suministros' : 'sin incidencias'}`, ...events, ...game.events].slice(0, 24),
  };
}

export function restoreGame(snapshot, world) {
  const saved = JSON.parse(snapshot);
  const validNatural = (value) => Number.isSafeInteger(value) && value >= 0;
  if (!saved || saved.version !== 1 || typeof saved.seed !== 'string' || saved.seed !== world.seed
    || !validNatural(saved.turn) || saved.turn < 1 || saved.turn > MAX_TURN || !Array.isArray(saved.camps)
    || !Array.isArray(saved.routes) || !Array.isArray(saved.events)
    || saved.events.length > 24 || !saved.events.every((event) => typeof event === 'string')) {
    throw new Error('El guardado no es válido.');
  }

  const seen = new Set();
  for (const camp of saved.camps) {
    if (!camp || !onLand(cellAt(world, camp.id)) || world.cells[camp.id].river || seen.has(camp.id)
      || typeof camp.name !== 'string' || camp.name.length < 1 || camp.name.length > 40
      || !camp.stock || !Object.keys(GOODS).every((good) => validNatural(camp.stock[good]))
      || !validNatural(camp.shortage) || camp.shortage > FOOD_NEED) {
      throw new Error('El guardado contiene un campamento no válido.');
    }
    seen.add(camp.id);
  }

  let game = { ...createGame(saved.seed), turn: saved.turn, camps: saved.camps, events: saved.events };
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
