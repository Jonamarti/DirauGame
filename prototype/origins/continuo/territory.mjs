import { campFoodNeed } from './demography.mjs';

// Esfuerzo entero por cada paso cardinal. También lo utilizan las rutas.
export function accessEffort(here, next) {
  const slope = Math.floor(Math.abs(here.elevation - next.elevation) / 12);
  const highGround = Math.floor((here.elevation + next.elevation) / 60);
  const mountain = here.biome === 'Montaña' || next.biome === 'Montaña' ? 3 : 0;
  const riverCrossing = Boolean(here.river) !== Boolean(next.river) ? 2 : 0;
  return 1 + slope + highGround + mountain + riverCrossing;
}

const unit = 10;
const support = 3 * unit;

export function territoryReach(population, roads = false) {
  const growth = Math.max(0, Math.sqrt(population) - 1);
  const factor = roads ? 1.15 : 1;
  return {
    local: Math.min(16, Math.floor((2 + Math.floor(growth * 1.55)) * factor)),
    exterior: Math.min(30, Math.floor((5 + Math.floor(growth * 3.1)) * factor)),
  };
}

export function fedPopulation(camp) {
  const need = campFoodNeed(camp);
  return need > 0 ? Math.floor(camp.population * Math.max(0, need - (camp.shortage ?? 0)) / need) : 0;
}

function territoryEffort(here, next, diagonal) {
  const rise = next.elevation - here.elevation;
  const slope = rise > 0 ? rise : Math.floor(-rise / 3);
  const woods = 3 * (Number(here.biome === 'Bosque') + Number(next.biome === 'Bosque'));
  const highGround = Math.floor((here.elevation + next.elevation) / 70);
  const mountain = here.biome === 'Montaña' || next.biome === 'Montaña' ? 5 : 0;
  const riverCrossing = Boolean(here.river) !== Boolean(next.river) ? 15 : 0;
  const cost = unit + slope + woods + highGround + mountain + riverCrossing;
  return diagonal ? Math.round(cost * Math.SQRT2) : cost;
}

function reach(world, origin, limit, eligible) {
  const { cells, width } = world;
  const distances = new Map([[origin, 0]]);
  const frontier = [[origin]];
  for (let effort = 0; effort <= limit; effort++) {
    for (const id of frontier[effort] ?? []) {
      if (distances.get(id) !== effort) continue;
      const here = cells[id];
      for (let dx = -1; dx <= 1; dx++) {
        if (here.x + dx < 0 || here.x + dx >= width) continue;
        for (let dy = -1; dy <= 1; dy++) {
          if (dx === 0 && dy === 0) continue;
          const next = id + dx + dy * width;
          if (!eligible(next)) continue;
          const diagonal = dx !== 0 && dy !== 0;
          if (diagonal && (!eligible(id + dx) || !eligible(id + dy * width))) continue;
          const cost = effort + territoryEffort(here, cells[next], diagonal);
          if (cost > limit || cost >= (distances.get(next) ?? Infinity)) continue;
          distances.set(next, cost);
          const bucket = frontier[cost] ??= [];
          bucket.push(next);
        }
      }
    }
  }
  return distances;
}

function between(cell, a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const projection = (cell.x - a.x) * dx + (cell.y - a.y) * dy;
  return projection >= 0 && projection <= dx ** 2 + dy ** 2;
}

/**
 * La población disponible se reduce en la proporción del último déficit alimentario.
 * Los presupuestos crecen con la raíz de la población disponible y tienen
 * topes de 16 para el control y 30 para la influencia. Cargas y caminos
 * amplía ambos un 15 % antes del tope, sin afectar a los vecinos.
 * La proyección cobra décimos de esfuerzo y permite diagonales sin cortar esquinas.
 * El refuerzo requiere acceso mutuo a los centros dentro de ambos radios exteriores
 * más 3 y como máximo la suma de radios locales más 3. Solo asciende la influencia doble
 * entre ambos centros, hasta 3 sobre cada presupuesto local y a no más de 2 de
 * desvío respecto a la conexión entre campamentos. Nunca crea influencia exterior.
 * Una celda recibe la mayor zona, luego el menor esfuerzo y el menor id.
 * Las comunidades vecinas usan la misma fórmula y se estiman en 24
 * habitantes si no hay un censo.
 * Cada centro conserva su control local. Un solo bando gana cada celda:
 * owners identifica el campamento propio y foreign la comunidad vecina.
 * La consulta no modifica la partida ni define derechos sobre una región.
 */
export function territory(game, world, neighbors = []) {
  const { cells } = world;
  const zones = new Uint8Array(cells.length);
  const owners = new Int32Array(cells.length).fill(-1);
  const foreign = new Int32Array(cells.length).fill(-1);
  const reinforced = new Uint8Array(cells.length);
  const winningCost = new Int16Array(cells.length);
  const ownCenters = new Set(game.camps.filter(({ population }) => population > 0).map(({ id }) => id));
  const excluded = new Set(neighbors.map(({ id }) => id).filter((id) => !ownCenters.has(id)));
  const roads = game.tech?.includes('roads') ?? false;
  const eligible = id => cells[id]?.region >= 0 && !excluded.has(id);
  const camps = [];
  function claim(id, owner, effort, zone, rival = false) {
    const current = foreign[id] >= 0 ? foreign[id] : owners[id];
    if (zone > zones[id] || (zone === zones[id] && (effort < winningCost[id]
      || (effort === winningCost[id] && owner < current)))) {
      zones[id] = zone;
      owners[id] = rival ? -1 : owner;
      foreign[id] = rival ? owner : -1;
      if (rival) reinforced[id] = 0;
      winningCost[id] = effort;
    }
  }

  for (const camp of game.camps) {
    if (!eligible(camp.id) || camp.population <= 0) continue;
    const budgets = territoryReach(fedPopulation(camp), roads);
    const local = budgets.local * unit;
    const exterior = budgets.exterior * unit;
    const distances = reach(world, camp.id, exterior + support, eligible);
    camps.push({ id: camp.id, local, exterior, distances });
    for (const [id, effort] of distances) {
      if (effort > exterior) continue;
      claim(id, camp.id, effort, effort <= local ? 2 : 1);
    }
  }

  for (const [index, a] of camps.entries()) {
    for (let j = index + 1; j < camps.length; j++) {
      const b = camps[j];
      const link = Math.max(a.distances.get(b.id) ?? Infinity, b.distances.get(a.id) ?? Infinity);
      if (link > a.local + b.local + support) continue;
      for (const [id, effortA] of a.distances) {
        if ((zones[id] === 2 && !reinforced[id]) || effortA > Math.min(a.exterior, a.local + support)) continue;
        const effortB = b.distances.get(id) ?? Infinity;
        if (effortB > Math.min(b.exterior, b.local + support) || effortA + effortB > link + 2 * unit) continue;
        if (!between(cells[id], cells[a.id], cells[b.id])) continue;
        claim(id, a.id, effortA, 2);
        claim(id, b.id, effortB, 2);
        reinforced[id] = 1;
      }
    }
  }
  for (const { id: origin, population = 24 } of neighbors) {
    if (!(cells[origin]?.region >= 0) || ownCenters.has(origin) || population <= 0) continue;
    const budgets = territoryReach(population);
    const local = budgets.local * unit;
    const exterior = budgets.exterior * unit;
    const open = id => cells[id]?.region >= 0 && !ownCenters.has(id) && (id === origin || !excluded.has(id));
    for (const [id, effort] of reach(world, origin, exterior, open)) {
      claim(id, origin, effort, effort <= local ? 2 : 1, true);
    }
  }
  return { zones, owners, reinforced, foreign };
}
