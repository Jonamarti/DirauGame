import { isNeighborCell } from './politics.mjs';
import { accessEffort, fedPopulation, territoryReach } from './territory.mjs';

const originCache = new WeakMap();
const homes = ['Valle', 'Ocaso', 'Albor', 'Nival'];

export function tribalOrigin(game, world) {
  if (!originCache.has(world)) originCache.set(world, new Map());
  const cached = originCache.get(world);
  const key = `${game.tribe ?? 0}:${game.seed ?? world.seed ?? ''}`;
  if (cached.has(key)) return cached.get(key);
  const { cells, width, height } = world;
  const home = world.regions?.find(region => region.name === homes[game.tribe ?? 0]);
  let hash = 2166136261;
  for (const letter of key) hash = Math.imul(hash ^ letter.codePointAt(0), 16777619) >>> 0;
  const x = (home?.x ?? width / 2) + (hash % 15 - 7);
  const y = (home?.y ?? height / 2) + (Math.floor(hash / 256) % 15 - 7);
  // Distance from sea and map edges, measured along cardinal grid steps.
  const distances = new Uint8Array(cells.length).fill(13);
  const queue = [];
  for (const cell of cells) {
    if (cell.region >= 0 && cell.x > 0 && cell.y > 0 && cell.x < width - 1 && cell.y < height - 1) continue;
    distances[cell.id] = 0;
    queue.push(cell.id);
  }
  for (let i = 0; i < queue.length; i++) {
    const id = queue[i], cell = cells[id];
    if (distances[id] >= 12) continue;
    const adjacent = [cell.x > 0 ? id - 1 : -1, cell.x < width - 1 ? id + 1 : -1, id - width, id + width];
    for (const next of adjacent) {
      if (distances[next] !== 13) continue;
      distances[next] = distances[id] + 1;
      queue.push(next);
    }
  }
  let best = null, bestScore = -Infinity;
  for (const cell of cells) {
    if (cell.region < 0 || cell.river || isNeighborCell(world, cell.id)) continue;
    const inland = distances[cell.id];
    const score = -Math.hypot(cell.x - x, cell.y - y) - Math.max(0, 9 - inland) * 8 + (cell.score ?? 0) * 0.06;
    if (score > bestScore) {
      best = cell.id;
      bestScore = score;
    }
  }
  cached.set(key, best);
  return best;
}

const travelerRadius = 4;

function reveal(world, result, id, radius, value) {
  const center = world.cells[id];
  if (!center) return;
  const { x, y } = center;
  for (let dy = -radius; dy <= radius; dy++) {
    if (y + dy < 0 || y + dy >= world.height) continue;
    const horizontal = Math.floor(Math.sqrt(radius ** 2 - dy ** 2));
    for (let dx = -horizontal; dx <= horizontal; dx++) {
      if (x + dx < 0 || x + dx >= world.width) continue;
      const cell = id + dx + dy * world.width;
      if (result[cell] < value) result[cell] = value;
    }
  }
}

// The map and reconnaissance use the same fractional index along the route.
export function journeyStep(world, trip, hour) {
  const {path, stage, start, due} = trip;
  if (stage && stage !== 'travel' && stage !== 'return') return path.length - 1;
  const duration = Math.max(1, due - start);
  const elapsed = Math.min(duration, Math.max(0, hour - start));
  const effort = i => accessEffort(world.cells[path[i-1]], world.cells[path[i]]);
  let total = 0;
  for (let i=1; i<path.length; i++) total += effort(i);
  let remaining = total * (stage === 'return' ? duration - elapsed : elapsed);
  for (let i=1; i<path.length; i++) {
    const cost = effort(i) * duration;
    if (remaining <= cost) return i - 1 + remaining / cost;
    remaining -= cost;
  }
  return path.length - 1;
}

function sight(trip, cell) {
  if (trip.key !== 'attack') return travelerRadius;
  if (cell.biome === 'Bosque') return 2;
  return cell.elevation >= 60 ? 6 : travelerRadius;
}

const journeys = game => [...(game.missions ?? []), ...(game.shipments ?? [])];

export function visibility(game, world) {
  const result = new Uint8Array(world.cells.length);
  for (const id of game.seen ?? []) result[id] = 1;
  const origin = tribalOrigin(game, world);
  const originOccupied = !game.camps.length && !(game.missions ?? []).some(mission => mission.from === null);
  if (origin !== null) reveal(world, result, origin, 10, originOccupied ? 2 : 1);
  const roads = game.tech?.includes('roads') ?? false;
  for (const camp of game.camps) {
    if (camp.population <= 0) continue;
    const { exterior } = territoryReach(fedPopulation(camp), roads);
    const radius = Math.min(16, 5 + Math.floor(exterior / 2));
    reveal(world, result, camp.id, radius, 2);
    for (const id of camp.buildingCells ?? []) result[id] = 2;
    if (camp.construction?.cellId != null) result[camp.construction.cellId] = 2;
  }
  for (const id of Object.keys(game.politics ?? {})) reveal(world, result, Number(id), 3, 1);
  for (const trip of journeys(game)) {
    const id = trip.path[Math.round(journeyStep(world, trip, game.hour ?? 0))];
    reveal(world, result, id, sight(trip, world.cells[id]), 2);
  }
  return result;
}

export function rememberExploration(game, world, previousHour = game.hour) {
  const visible = visibility(game, world);
  for (const trip of journeys(game)) {
    const present = Math.round(journeyStep(world, trip, game.hour));
    const previous = Math.round(journeyStep(world, trip, previousHour));
    for (let i = Math.min(present, previous); i <= Math.max(present, previous); i++) {
      reveal(world, visible, trip.path[i], sight(trip, world.cells[trip.path[i]]), 1);
    }
  }
  const seen = [];
  for (const [id, value] of visible.entries()) {
    if (value) seen.push(id);
  }
  return { ...game, seen };
}

export function restoreSeen(raw, world) {
  if (raw === undefined) return [];
  if (!Array.isArray(raw) || raw.length > world.cells.length || raw.some((id, index) =>
    !Number.isSafeInteger(id) || id < 0 || id >= world.cells.length || (index > 0 && id <= raw[index - 1]))) {
    throw new Error('El mapa de exploración guardado no es válido.');
  }
  return [...raw];
}
