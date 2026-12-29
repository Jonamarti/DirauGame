import test from 'node:test';
import assert from 'node:assert/strict';
import { start, elapse, loadCampaign } from './calendar.mjs';
import { shipmentQuote, foundCamp, setLabor, setRoute, removeRoute, saveGame } from './game.mjs';
import { census } from './census.mjs';

const world = {
  seed: 'portes', width: 2, regions: [{ id: 0 }, { id: 1 }],
  cells: [0, 1].map(id => ({
    id, x: id, y: 0, region: id, river: false, elevation: 0,
    food: 100, copper: 0, wood: 80, water: 0,
  })),
};

function prepare(porters, quantity) {
  let game = foundCamp(foundCamp(start(world.seed), world, 0), world, 1);
  game = setLabor(game, 0, {
    mode: 'manual', farmers: 24 - porters, gatherers: 0, loggers: 0, miners: 0, artisans: 0, porters,
  });
  return setRoute(game, world, 0, 1, 'food', quantity);
}

test('capacidad por adulto y competencia entre dos rutas al cierre', () => {
  const close = game => elapse(game, world, 24);
  assert.deepEqual(close(prepare(0, 1)).shipments, []);
  assert.equal(close(prepare(1, 5)).shipments[0].quantity, 5);
  const partial = close(setRoute(prepare(1, 6), world, 0, 1, 'wood', 1));
  assert.deepEqual(partial.shipments.map(s => [s.good, s.quantity, s.people]), [['food', 5, 1]]);
  assert.equal(partial.camps[0].stock.wood, 7);
  assert.equal(close(prepare(2, 6)).shipments[0].people, 2);
});

test('la entrega no libera a los ausentes hasta terminar el camino de vuelta', () => {
  const sent = elapse(prepare(2, 6), world, 24);
  const game = removeRoute(sent, sent.routes[0].id);
  const tally = state => census(state, state.camps[0]);
  const reload = state => loadCampaign(saveGame(state), world);
  assert.equal(tally(game).absent, 2);
  assert.throws(() => reload({ ...game, shipments: [{ ...game.shipments[0], people: 1 }] }));
  const before = elapse(reload(game), world, 6);
  assert.equal(before.camps[1].stock.food, 16);
  const delivered = elapse(before, world, 1);
  assert.equal(delivered.camps[1].stock.food, 22);
  assert.deepEqual(delivered.returns[0].path, [1, 0]);
  assert.equal(tally(delivered).absent, 2);
  assert.throws(() => reload({ ...delivered, returns: [{ ...delivered.returns[0], people: 1 }] }),
    /regresos de porteadores/);
  assert.throws(() => reload({ ...delivered, returns: [{ ...delivered.returns[0], quantity: undefined }] }),
    /regresos de porteadores/);
  assert.equal(delivered.returns[0].quantity, game.shipments[0].quantity);
  assert.throws(() => reload({ ...delivered, returns: [{ ...delivered.returns[0], due: 39 }] }));
  assert.throws(() => reload({ ...delivered, returns: delivered.returns.concat(delivered.returns) }));
  const away = elapse(reload(delivered), world, 6);
  assert.equal(tally(away).available, 22);
  const home = elapse(away, world, 1);
  assert.equal(tally(home).available, 24);
  assert.equal(tally(home).absent, 0);
  assert.equal(home.camps[1].stock.food, 22);
  assert.deepEqual(home, elapse(game, world, 14));
});

test('cancelación previa y ausencia de adultos evitan toda salida o coste', () => {
  const planned = prepare(2, 6);
  const canceled = removeRoute(planned, planned.routes[0].id);
  const baseline = elapse(canceled, world, 24);
  assert.deepEqual(baseline.shipments, []);
  assert.equal(baseline.camps[0].stock.wood, 8);
  const children = Array.from({ length: 24 }, () => 365);
  const camps = [{ ...planned.camps[0], children }, planned.camps[1]];
  const closed = elapse({ ...planned, camps }, world, 24);
  assert.deepEqual(closed.shipments, []);
  assert.equal(closed.camps[0].stock.wood, 8);
  assert.equal(census(closed, closed.camps[0]).available, 0);
});

test('la carga histórica ya en tránsito llega una vez sin crear nuevos habitantes', () => {
  const sent = elapse(prepare(2, 6), world, 24);
  const legacy = JSON.parse(saveGame(removeRoute(sent, sent.routes[0].id)));
  delete legacy.shipments[0].people;
  delete legacy.camps[0].labor;
  const game = loadCampaign(JSON.stringify(legacy), world);
  assert.equal(census(game, game.camps[0]).absent, 0);
  const delivered = elapse(game, world, 14);
  assert.deepEqual(delivered.shipments, []);
  assert.deepEqual(delivered.returns ?? [], []);
  assert.equal(delivered.camps[1].stock.food, 22);
  assert.equal(census(delivered, delivered.camps[0]).residents, 24);
});

test('previsión de una ruta con el almacén actual y cupo limitado', () => {
  const planned = prepare(1, 6);
  const quote = game => shipmentQuote(game, game.routes[0]);
  assert.equal(quote(planned).quantity, 5);
  assert.match(quote(prepare(0, 6)).reason, /porteadores/);
  planned.camps[0].stock.wood = 0;
  assert.match(quote(planned).reason, /madera/);
  planned.camps[0].stock.food = 0;
  assert.match(quote(planned).reason, /existencias/);
});
