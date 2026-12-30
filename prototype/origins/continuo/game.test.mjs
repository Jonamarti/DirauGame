import assert from 'node:assert/strict';
import test from 'node:test';
import { generate } from './terrain.mjs';
import {
  TRIBES, createGame, chooseTribe, recommendedSite, foundCamp, production, setRoute, removeRoute, advanceTurn,
  transportPath, transportCost, saveGame, restoreGame,
  build, research, developmentOptions, campFoodNeed, campProduction, foundationOptions,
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
    population: 24, capacity: 24, buildings: [], construction: null,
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
  for (const id of [0, 1]) game = foundCamp(game, world, id);
  const oldCamp = ({ id, name, stock, shortage }) => ({ id, name, stock, shortage });
  game = restoreGame(JSON.stringify({
    ...game, version: 1, camps: [...game.camps.map(oldCamp), { ...oldCamp(game.camps[1]), id: 2 }],
  }), world);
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

test('la investigación cobra recursos, dura turnos y aplica sus efectos al completarse', () => {
  const world = smallWorld(2, [{ food: 90, wood: 100 }, {}]);
  let game = foundCamp(createGame(world.seed), world, 0, 'Vega');
  const reasons = () => Object.fromEntries(developmentOptions(game, world, 0)
    .technologies.map(({ key, reason }) => [key, reason]));
  assert.equal(reasons().tools, '');
  assert.match(reasons().roads, /Requiere Herramientas/);
  assert.equal(campProduction(game, world, game.camps[0]).wood, 7);
  game = research(game, world, 0, 'tools');
  assert.equal(game.camps[0].stock.wood, 3);
  assert.equal(game.study.remaining, 2);
  assert.throws(() => research(game, world, 0, 'fire'), /en curso/);
  assert.deepEqual(restoreGame(saveGame(game), world), game);
  game = advanceTurn(game, world);
  assert.equal(game.study.remaining, 1);
  game = advanceTurn(game, world);
  assert.deepEqual(game.tech, ['tools']);
  assert.equal(game.study, null);
  assert.equal(campProduction(game, world, game.camps[0]).wood, 9);
  assert.equal(reasons().roads, '');
  game = research(game, world, 0, 'roads');
  for (let i = 0; i < 3; i++) game = advanceTurn(game, world);
  assert.equal(transportCost(30, 12), 4);
  assert.equal(transportCost(30, 12, game.tech), 1);
});

test('la vivienda limita el crecimiento y las expediciones se pagan con existencias', () => {
  const world = smallWorld(3, [{ food: 100, water: 100, wood: 100 }, {}, {}]);
  let game = foundCamp(foundCamp(createGame(world.seed), world, 0, 'Vega'), world, 1, 'Mina');
  assert.match(foundationOptions(game, world, 2).reason, /Hace falta/);
  game = advanceTurn(game, world);
  assert.equal(game.camps[0].population, 24);
  game = build(game, world, 0, 'housing');
  assert.equal(game.camps[0].capacity, 24);
  assert.equal(game.camps[0].stock.wood, 5);
  assert.deepEqual(game.camps[0].construction, { key: 'housing', name: 'Cabañas', remaining: 2, total: 2, cellId: 0 });
  assert.throws(() => build(game, world, 0, 'housing'), /obra en curso/);
  assert.throws(() => build(game, world, 0, 'woodshed'), /obra en curso/);
  game = advanceTurn(game, world);
  assert.equal(game.camps[0].construction.remaining, 1);
  assert.equal(game.camps[0].capacity, 24);
  game = restoreGame(saveGame(game), world);
  game = advanceTurn(game, world);
  assert.equal(game.camps[0].capacity, 40);
  assert.equal(game.camps[0].population, 24);
  assert.equal(game.camps[0].construction, null);
  assert.equal(developmentOptions(game, world, 0).buildings.find(({ key }) => key === 'housing').reason, '');
  assert.match(game.events.join(' '), /terminó la obra: Cabañas/);
  game = advanceTurn(game, world);
  assert.equal(game.camps[0].population, 24);
  assert.equal(game.camps[0].birthProgress, 960);
  assert.equal(campFoodNeed(game.camps[0]), 6);
  assert.match(foundationOptions(game, world, 2).cost, /desde Vega/);
  const before = game.camps[0].stock;
  game = foundCamp(game, world, 2, 'Paso');
  assert.equal(game.camps[0].stock.food, before.food - 12);
  assert.equal(game.camps[0].stock.wood, before.wood - 10);
  assert.deepEqual(game.camps[2].stock, { food: 12, wood: 8, copper: 0 });
  assert.equal(game.version, 2);
});

test('Cargas y caminos reduce el gasto de madera de una ruta ya programada', () => {
  const world = smallWorld(2, [{ food: 100 }, {}]);
  let game = foundCamp(foundCamp(createGame(world.seed), world, 0), world, 1);
  game = setRoute(game, world, 0, 1, 'food', 12);
  const ordinary = advanceTurn(game, world);
  const improved = advanceTurn({ ...game, tech: ['tools', 'roads'] }, world);
  assert.equal(ordinary.camps[0].stock.wood, 6);
  assert.equal(improved.camps[0].stock.wood, 7);
  assert.deepEqual(ordinary.camps[1].stock, improved.camps[1].stock);
});

test('la tribu se elige antes de fundar y se conserva al volver a cargar', () => {
  const world = smallWorld(1, [{}]);
  const start = createGame(world.seed);
  const selected = chooseTribe(start, 2);
  assert.equal(start.tribe, 0);
  assert.equal(selected.tribe, 2);
  assert.equal(createGame(world.seed, 3).tribe, 3);
  assert.throws(() => chooseTribe(start, '3'), /tribu válida/);
  assert.throws(() => createGame(world.seed, 4), /tribu válida/);
  const settled = foundCamp(selected, world, 0);
  assert.equal(restoreGame(saveGame(settled), world).tribe, 2);
  assert.throws(() => chooseTribe(settled, 3), /queda fijada/);

  const old = JSON.parse(saveGame(settled));
  delete old.tribe;
  assert.equal(restoreGame(JSON.stringify(old), world).tribe, 0);
  old.tribe = null;
  assert.throws(() => restoreGame(JSON.stringify(old), world), /tribu no válida/);
});

test('la recomendación favorece la región de origen y excluye celdas ocupadas y cauces', () => {
  const world = generate('dirau-115');
  const regionNames = ['Valle', 'Ocaso', 'Albor', 'Nival'];
  for (const { id } of TRIBES) {
    const game = createGame(world.seed, id);
    const cell = world.cells[recommendedSite(game, world)];
    assert.equal(world.regions.find((region) => region.id === cell.region).name, regionNames[id]);
    assert.ok(cell.viable);
    assert.equal(cell.river, false);
    assert.equal(foundationOptions(game, world, cell.id).reason, '');
    const settled = foundCamp(game, world, cell.id);
    assert.notEqual(recommendedSite(settled, world), cell.id);
  }

  const fixture = smallWorld(4, [
    { viable: true, score: 100, river: true },
    { viable: false, score: 95 },
    { viable: true, score: 50 },
    { viable: true, score: 82 },
  ]);
  let game = createGame(fixture.seed, 3);
  assert.equal(recommendedSite(game, fixture), 3);
  game = foundCamp(foundCamp(game, fixture, 3), fixture, 2);
  assert.equal(recommendedSite(game, fixture), null);
});

test('las obras de producción avanzan por campamento y aplican sus bonificaciones al completarse', () => {
  const world = smallWorld(2, [
    { food: 100, water: 100, wood: 100, copper: 100 },
    { food: 100, water: 100, wood: 100, copper: 100 },
  ]);
  let game = foundCamp(foundCamp(createGame(world.seed), world, 0), world, 1);
  game = { ...game, tech: ['tools', 'sowing', 'copperwork'] };
  game = advanceTurn(game, world);
  const options = Object.fromEntries(developmentOptions(game, world, 0).buildings.map(({ key, days }) => [key, days]));
  assert.equal(options.woodshed, 2);
  assert.equal(options.field, 3);
  assert.equal(options.workshop, 4);
  const original = campProduction(game, world, game.camps[0]);
  game = build(game, world, 0, 'field');
  game = build(game, world, 1, 'workshop');
  assert.equal(game.camps[0].stock.food, 15);
  assert.equal(game.camps[1].stock.copper, 2);
  assert.deepEqual(campProduction(game, world, game.camps[0]), {food:12,wood:8,copper:5}); // 23 productores y un constructor
  game = advanceTurn(advanceTurn(game, world), world);
  assert.equal(game.camps[0].construction.remaining, 1);
  assert.equal(game.camps[1].construction.remaining, 2);
  assert.deepEqual(campProduction(game, world, game.camps[0]), {food:12,wood:8,copper:5});

  const saved = JSON.parse(saveGame(game));
  saved.camps[0].construction.total = 4;
  assert.throws(() => restoreGame(JSON.stringify(saved), world), /obra no válida/);

  game = advanceTurn(game, world);
  assert.equal(campProduction(game, world, game.camps[0]).food, original.food + 3);
  assert.equal(campProduction(game, world, game.camps[1]).copper, original.copper);
  game = advanceTurn(game, world);
  assert.equal(campProduction(game, world, game.camps[1]).copper, original.copper + 2);
});

test('los guardados v1 y v2 anteriores a las obras se normalizan', () => {
  const world = smallWorld(1, [{}]);
  const game = foundCamp(createGame(world.seed), world, 0);
  const saved = JSON.parse(saveGame(game));
  delete saved.camps[0].construction;
  assert.equal(restoreGame(JSON.stringify(saved), world).camps[0].construction, null);
  const { id, name, stock, shortage } = saved.camps[0];
  const v1 = { ...saved, version: 1, camps: [{ id, name, stock, shortage }] };
  assert.deepEqual(restoreGame(JSON.stringify(v1), world).camps, game.camps);
});

test('el plan investiga, cobra una vez y reserva alimento y adultos', async () => {
  const {setResearchPlan} = await import('./game.mjs');
  const world = smallWorld(1,[{food:100,water:100,wood:100,copper:100}]);
  const start = foundCamp(createGame(world.seed),world,0);
  const plan = {sector:'military',campId:0,people:2,reserve:2};
  const first = setResearchPlan(start,world,plan);
  assert.equal(first.study.key,'tools');
  assert.equal(first.camps[0].stock.wood,3);
  assert.equal(first.study.people,2);
  assert.deepEqual(setResearchPlan(first,world,plan),first);
  const next = advanceTurn(advanceTurn(first,world),world);
  assert.equal(next.study.key,'spears');
  assert.equal(next.camps[0].stock.wood,6);
  assert.equal(next.ledger.filter(e=>e.kind==='research' && e.good==='wood').length,2);
  assert.deepEqual(advanceTurn(restoreGame(saveGame(next),world),world),advanceTurn(next,world));
  const manual = setResearchPlan(next,world,null);
  assert.equal(manual.study.key,'spears');
  assert.equal(advanceTurn(advanceTurn(manual,world),world).study,null);
  const waiting = setResearchPlan(start,world,{...plan,reserve:5});
  assert.equal(waiting.study,null);
  assert.deepEqual(waiting.camps,start.camps);
  assert.throws(()=>restoreGame(saveGame({...first,researchPlan:{...plan,people:3}}),world));
  assert.throws(()=>setResearchPlan(start,world,{...plan,sector:'unknown'}));
});

test('la rama agrícola se completa y no compra tecnología de otras ramas', async () => {
  const {setResearchPlan} = await import('./game.mjs');
  const world = smallWorld(1,[{food:100,water:100,wood:100,copper:100}]);
  let game = foundCamp(createGame(world.seed),world,0);
  game = setResearchPlan(game,world,{sector:'food',campId:0,people:1,reserve:2});
  for (let i=0;i<60;i++) game = advanceTurn(game,world);
  assert.ok(['tools','fire','sowing','rotation','horticulture','husbandry'].every(k=>game.tech.includes(k)));
  assert.equal(game.study,null);
  assert.ok(!game.tech.includes('spears'));
});

test('la guardia ocupa adultos y enseña técnicas sin contar dos veces a sus integrantes', async () => {
  const {setWatch} = await import('./game.mjs');
  const world = smallWorld(1,[{food:100,wood:100,water:100,copper:100}]);
  let game = foundCamp(createGame(world.seed),world,0);
  game.tech=['tools'];
  const original = campProduction(game,world,game.camps[0]);
  game = setWatch(game,0,2);
  assert.equal(developmentOptions(game,world,0).freeWorkers,22);
  assert.ok(campProduction(game,world,game.camps[0]).food < original.food);
  assert.throws(()=>setWatch(game,0,3));
  assert.throws(()=>setWatch({...game,camps:[{...game.camps[0],population:3}]},0,4));
  for (let i=0;i<5;i++) game = advanceTurn(game,world);
  assert.equal(game.camps[0].practice.defense,5);
  game = setWatch(game,0,0);
  assert.equal(developmentOptions(game,world,0).freeWorkers,24);
  game = research(game,world,0,'spears');
  assert.equal(game.study.remaining,2);
  assert.equal(developmentOptions(game,world,0).freeWorkers,23);
  assert.deepEqual(restoreGame(saveGame(game),world).camps,game.camps);
  assert.throws(()=>restoreGame(saveGame({...game,camps:[{...game.camps[0],watch:99}]}),world));
});

test('el plan general completa el grafo sin fecha mínima y se reproduce tras guardar cada día', async () => {
  const {setResearchPlan} = await import('./game.mjs');
  const {TECHNOLOGIES,eraName} = await import('./development.mjs');
  const world = smallWorld(1,[{food:100,wood:100,water:100,copper:100}]);
  let game = setResearchPlan(foundCamp(createGame(world.seed),world,0),world,
    {sector:'balanced',campId:0,people:1,reserve:2});
  for (let day=0;day<90;day++) {
    const restored = restoreGame(saveGame(game),world);
    game = advanceTurn(game,world);
    assert.deepEqual(advanceTurn(restored,world),game);
  }
  assert.equal(eraName(game.tech),'Edad del Acero');
  assert.equal(game.tech.length,Object.keys(TECHNOLOGIES).length);
  assert.equal(game.study,null);
});

test('Objetivo tecnológico · programa requisitos y se detiene al alcanzar el objetivo', async () => {
  const {setResearchPlan} = await import('./game.mjs');
  const world = smallWorld(1,[{food:100,water:100,wood:100,copper:100}]);
  const start = foundCamp(createGame(world.seed),world,0);
  const plan = {sector:'goal:spears',campId:0,people:1,reserve:2};
  let state = setResearchPlan(start,world,plan);
  assert.equal(state.study.key,'tools');
  state = restoreGame(saveGame(state), world);
  for (let i=0;i<8;i++) state = advanceTurn(state,world);
  assert.deepEqual(state.tech,['tools','spears']);
  assert.equal(state.study,null);
  assert.throws(()=>setResearchPlan(start,world,{...plan,sector:'goal:missing'}));
});
