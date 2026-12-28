import assert from 'node:assert/strict';
import test from 'node:test';
import { generate } from './terrain.mjs';
import {
  createGame, foundCamp, production, setRoute, removeRoute, advanceTurn,
  transportPath, transportCost, saveGame, restoreGame,
} from './game.mjs';

function smallWorld(width, cells) {
  return {
    seed: 'fixture',
    width,
    cells: cells.map((cell, id) => ({
      id, x: id % width, y: Math.floor(id / width),
      biome: 'Llanura', region: 0, elevation: 0, river: false,
      viable: false, food: 0, water: 0, wood: 0, copper: 0, ...cell,
    })),
  };
}

test('la fundación acepta tierra pobre y rechaza el mar, el cauce y la ocupación repetida', () => {
  const world = smallWorld(3, [{}, { region: -1 }, { river: true }]);
  const start = createGame(world.seed);
  const game = foundCamp(start, world, 0, '  Paso Alto  ');
  assert.deepEqual(start.camps, []);
  assert.deepEqual(game.camps, [{
    id: 0, name: 'Paso Alto', stock: { food: 12, wood: 8, copper: 0 }, shortage: 0,
  }]);
  assert.throws(() => foundCamp(game, world, 0), /Ya hay/);
  assert.throws(() => foundCamp(game, world, 1), /fuera del cauce/);
  assert.throws(() => foundCamp(game, world, 2), /fuera del cauce/);
});

test('la ruta prefiere rodear una cumbre y no cruza el mar', () => {
  const world = smallWorld(3, [{}, { biome: 'Montaña', elevation: 100 }, {}, {}, {}, {}]);
  assert.deepEqual(transportPath(world, 0, 2), { effort: 4, path: [0, 3, 4, 5, 2] });
  const strait = smallWorld(3, [{}, { region: -1 }, {}]);
  const game = foundCamp(foundCamp(createGame(strait.seed), strait, 0), strait, 2);
  assert.equal(transportPath(strait, 0, 2), null);
  assert.throws(() => setRoute(game, strait, 0, 2, 'food', 3), /conectados por tierra/);
  assert.equal(transportCost(24, 8), 1);
  assert.equal(transportCost(25, 9), 4);
  assert.equal(transportCost(25, 0), 0);
});

test('Albor registra el coste de Vega, el consumo de Mina y el efecto de quedarse aislada', () => {
  const world = generate('dirau-115');
  const mine = world.cells[(23 - 1) * world.width + 147 - 1];
  const vega = world.cells[(26 - 1) * world.width + 158 - 1];
  assert.deepEqual(production(mine), { food: 3, wood: 3, copper: 4 });
  assert.deepEqual(production(vega), { food: 10, wood: 4, copper: 0 });
  const start = foundCamp(foundCamp(createGame(world.seed), world, mine.id, 'Mina'), world, vega.id, 'Vega');
  let served = setRoute(start, world, vega.id, mine.id, 'food', 3);
  assert.equal(served.routes[0].effort, 24);
  let isolated = start;
  for (let turn = 0; turn < 6; turn++) {
    served = advanceTurn(served, world);
    isolated = advanceTurn(isolated, world);
  }
  assert.deepEqual(served.camps[0].stock, { food: 12, wood: 26, copper: 24 });
  assert.equal(served.camps[0].shortage, 0);
  assert.deepEqual(served.camps[1].stock, { food: 18, wood: 26, copper: 0 });
  assert.equal(isolated.camps[0].shortage, 3);
  assert.equal(isolated.camps[0].stock.copper, 22);
  assert.match(isolated.events.join('\n'), /Mina tuvo un déficit de 3/);

  const reconnected = advanceTurn(setRoute(isolated, world, vega.id, mine.id, 'food', 3), world);
  assert.equal(reconnected.camps[0].shortage, 0);
  assert.equal(reconnected.camps[0].stock.food, 0);
  assert.equal(reconnected.camps[0].stock.copper - isolated.camps[0].stock.copper, 2);
  assert.equal(advanceTurn(reconnected, world).camps[0].stock.copper - reconnected.camps[0].stock.copper, 4);
});

test('las salidas consideran reservas y coste de carga, y no reenvían las llegadas', () => {
  const world = smallWorld(3, [{ copper: 100 }, {}, {}]);
  let game = createGame(world.seed);
  for (const id of [0, 1, 2]) game = foundCamp(game, world, id);
  game = setRoute(game, world, 0, 1, 'wood', 8);
  game = setRoute(game, world, 0, 2, 'copper', 5);
  game = setRoute(game, world, 1, 2, 'copper', 5);
  game = setRoute(game, world, 1, 0, 'wood', 8);
  const result = advanceTurn(game, world);
  assert.deepEqual(result.camps.map(({ stock }) => stock), [
    { food: 6, wood: 7, copper: 5 },
    { food: 6, wood: 7, copper: 0 },
    { food: 6, wood: 8, copper: 0 },
  ]);
  assert.equal(game.camps[0].stock.wood, 8);
  assert.ok(result.events.some((event) => event.includes('7/8 de madera')));
  assert.ok(result.events.some((event) => event.includes('sin envío de cobre')));
});

test('el guardado restaura las rutas derivadas y rechaza datos inválidos', () => {
  const world = smallWorld(2, [{ food: 100 }, {}]);
  let game = foundCamp(foundCamp(createGame(world.seed), world, 0), world, 1);
  game = setRoute(game, world, 0, 1, 'food', 3);
  game = setRoute(game, world, 0, 1, 'food', 4);
  assert.equal(game.routes.length, 1);
  assert.throws(() => setRoute(game, world, 0, 1, 'food', 0), /cantidad entera/);
  assert.throws(() => setRoute(game, world, 0, 0, 'food', 4), /distintos/);
  game = advanceTurn(game, world);
  assert.deepEqual(restoreGame(saveGame(game), world), game);
  assert.deepEqual(removeRoute(game, game.routes[0].id).routes, []);
  const saved = JSON.parse(saveGame(game));
  saved.camps[0].stock.wood = -1;
  assert.throws(() => restoreGame(JSON.stringify(saved), world), /campamento no válido/);
});
