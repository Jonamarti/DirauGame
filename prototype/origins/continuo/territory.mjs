import { campFoodNeed } from './development.mjs';

// Esfuerzo entero por cada paso cardinal. También lo utilizan las rutas.
export function accessEffort(here, next) {
  const slope = Math.floor(Math.abs(here.elevation - next.elevation) / 12);
  const highGround = Math.floor((here.elevation + next.elevation) / 60);
  const mountain = here.biome === 'Montaña' || next.biome === 'Montaña' ? 3 : 0;
  const riverCrossing = Boolean(here.river) !== Boolean(next.river) ? 2 : 0;
  return 1 + slope + highGround + mountain + riverCrossing;
}

/**
 * La población disponible se reduce en la proporción del último déficit alimentario.
 * Sobre esta base, el presupuesto local es 2 + ⌊población disponible / 4⌋
 * y el exterior es 5 + ⌊población disponible / 2⌋. Cargas y caminos amplía
 * ambos presupuestos por el factor 32/24 que aplica al transporte.
 * Una celda recibe la mayor zona, luego el menor esfuerzo y el menor id.
 * La consulta no modifica la partida ni define derechos sobre una región.
 */
export function territory(game, world, neighbors = []) {
  const { cells, width } = world;
  const zones = new Uint8Array(cells.length);
  const owners = new Int32Array(cells.length).fill(-1);
  const winningCost = new Int16Array(cells.length);
  const excluded = new Set(neighbors.map(({ id }) => id));
  const roads = game.tech?.includes('roads') ? 32 / 24 : 1;
  const eligible = id => cells[id]?.region >= 0 && !excluded.has(id);
  const seen = new Int32Array(cells.length);
  const distances = new Int16Array(cells.length);
  let search = 0;

  for (const camp of game.camps) {
    if (!eligible(camp.id) || camp.population <= 0) continue;
    const need = campFoodNeed(camp);
    const people = Math.floor(camp.population * Math.max(0, need - camp.shortage) / need);
    const local = Math.floor((2 + Math.floor(people / 4)) * roads);
    const exterior = Math.floor((5 + Math.floor(people / 2)) * roads);
    const frontier = Array.from({ length: exterior + 1 }, () => []);
    search++;
    seen[camp.id] = search;
    distances[camp.id] = 0;
    frontier[0].push(camp.id);

    for (let effort = 0; effort <= exterior; effort++) {
      for (const id of frontier[effort]) {
        if (distances[id] !== effort) continue;
        const zone = effort <= local ? 2 : 1;
        if (zone > zones[id] || (zone === zones[id] && (effort < winningCost[id]
          || (effort === winningCost[id] && camp.id < owners[id])))) {
          zones[id] = zone;
          owners[id] = camp.id;
          winningCost[id] = effort;
        }

        const here = cells[id];
        const adjacent = [here.x > 0 ? id - 1 : -1, here.x < width - 1 ? id + 1 : -1, id - width, id + width];
        for (const next of adjacent) {
          if (!eligible(next)) continue;
          const cost = effort + accessEffort(here, cells[next]);
          if (cost > exterior || (seen[next] === search && distances[next] <= cost)) continue;
          seen[next] = search;
          distances[next] = cost;
          frontier[cost].push(next);
        }
      }
    }
  }
  return { zones, owners };
}
