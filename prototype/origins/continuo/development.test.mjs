import assert from 'node:assert/strict';
import test from 'node:test';
import { advanceDevelopment, build, developmentOptions, research, researchPhase, restoreDevelopment, plotSummary, productionBonuses } from './development.mjs';

const world = { cells: [{ food: 80, wood: 80, copper: 80 }] };
function settlement() {
  const camp = {
    id: 0, name: 'Alba', population: 24, capacity: 24, shortage: 0,
    buildings: [], construction: null, stock: { wood: 100, food: 100, copper: 20 },
  };
  return { version: 3, camps: [camp], tech: [], study: null, events: [] };
}

test('el atlas muestra todos los saberes y solo los edificios desbloqueados', () => {
  const game = settlement();
  const options = developmentOptions(game, world, 0);
  assert.deepEqual(options.buildings.map(({ key }) => key), ['housing']);
  assert.deepEqual(options.technologies.map(({ key, requires }) => [key, requires]), [
    ['tools', null], ['fire', null], ['sowing', 'tools'], ['rotation', 'sowing'],
    ['roads', 'tools'], ['copperwork', 'tools'],
  ]);
  assert.throws(() => build(game, world, 0, 'woodshed'), /Requiere Herramientas/);
  const known = developmentOptions({ ...game, tech: ['tools'] }, world, 0);
  assert(known.buildings.some(({ key }) => key === 'woodshed'));
});

test('la investigación dedica personas a experimentar y difundir antes de aplicar el saber', () => {
  const initial = { ...settlement(), tech: ['tools'] };
  const ordinary = research(initial, world, 0, 'sowing');
  const accelerated = research(initial, world, 0, 'sowing', 2);
  assert.equal(ordinary.study.remaining, 3);
  assert.equal(accelerated.study.remaining, 2);
  assert.equal(accelerated.camps[0].stock.food, 94);
  assert.equal(researchPhase(accelerated.study), 'Experimentación');
  const experiments = advanceDevelopment(accelerated, []);
  assert.equal(researchPhase(experiments.study), 'Difusión');
  assert(!experiments.tech.includes('sowing'));
  const finished = advanceDevelopment(experiments, []);
  assert(finished.tech.includes('sowing'));
  assert.equal(finished.study, null);
});

test('más personas acortan una obra, conservan el material y limitan asignaciones simultáneas', () => {
  const initial = settlement();
  const started = build(initial, world, 0, 'housing', 2);
  assert.equal(started.camps[0].construction.remaining, 1);
  assert.equal(started.camps[0].stock.wood, 90);
  assert.equal(started.camps[0].capacity, 24);
  assert.deepEqual(restoreDevelopment(started, started.camps, world).camps, started.camps);
  assert.equal(advanceDevelopment(started, []).camps[0].capacity, 40);
  const small = { ...started, camps: [{ ...started.camps[0], population: 2 }] };
  assert.throws(() => research(small, world, 0, 'fire'), /personas libres/);
  assert.throws(() => build(initial, world, 0, 'housing', 3), /personas libres/);
});

test('el crecimiento conserva plazas para el regreso de las expediciones de contacto', () => {
  const game = settlement();
  game.camps[0].population = 20;
  game.missions = [{ kind: 'contact', from: 0, people: 3 }];
  assert.equal(advanceDevelopment(game, []).camps[0].population, 21);
});

test('las cabañas suman plazas al concluir cada obra y se restauran con una ampliación pendiente', () => {
  const mountain = { cells: [{ ...world.cells[0], biome: 'Montaña' }] };
  let game = settlement();
  for (let count = 1; count <= 4; count++) {
    game = build(game, mountain, 0, 'housing', 2);
    assert.equal(game.camps[0].capacity, 24 + 16 * (count - 1));
    assert.deepEqual(restoreDevelopment(game, game.camps, mountain).camps, game.camps);
    assert.match(plotSummary(mountain.cells[0], game.camps[0]), /1 reservada/);
    game = advanceDevelopment(game, []);
    assert.equal(game.camps[0].capacity, 24 + 16 * count);
  }
  assert.match(plotSummary(mountain.cells[0], game.camps[0]), /0 de 4 libres/);
  assert.throws(() => build(game, mountain, 0, 'housing'), /no quedan parcelas/);
  assert.equal(restoreDevelopment(game, game.camps, mountain).camps[0].capacity, 88);
  assert.match(plotSummary({ biome: 'Mar' }), /no admite parcelas/);
});

test('la aptitud limita cada tipo y las parcelas productivas se suman', () => {
  const soil = { cells: [{ food: 79, wood: 30, copper: 44, biome: 'Valle fluvial' }] };
  let game = { ...settlement(), tech: ['tools', 'sowing', 'copperwork'] };
  const offerings = () => Object.fromEntries(developmentOptions(game, soil, 0).buildings.map((item) => [item.key, item]));
  assert.match(plotSummary(soil.cells[0]), /7 de 7/);
  assert.equal(offerings().field.limit, 2);
  assert.equal(offerings().housing.limit, 7);
  assert.equal(offerings().woodshed.limit, 1);
  assert.equal(offerings().workshop.limit, 0);
  assert.match(offerings().workshop.reason, /al menos 45/);

  for (let count = 0; count < 2; count++) {
    game = build(game, soil, 0, 'field', 2);
    game = advanceDevelopment(advanceDevelopment(game, []), []);
  }
  assert.equal(offerings().field.used, 2);
  assert.match(offerings().field.reason, /máximo 2/);
  const completed = game.camps[0].buildings;
  assert.equal(productionBonuses(game.tech, completed, {}).food, 6);
  assert.equal(productionBonuses([...game.tech, 'rotation'], completed, {}).food, 10);
  const tampered = { ...game.camps[0], buildings: [...completed, 'field'] };
  assert.throws(() => restoreDevelopment(game, [tampered], soil), /edificios no válidos/);
});

test('el crecimiento conserva plazas para una exploración de regreso', () => {
  const game = settlement();
  game.camps[0].population = 20;
  game.missions = [{ kind: 'scout', from: 0, people: 2 }];
  assert.equal(advanceDevelopment(game, []).camps[0].population, 22);
});
