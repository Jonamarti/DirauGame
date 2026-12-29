import assert from 'node:assert/strict';
import { test } from 'node:test';
import { census } from './census.mjs';
import { availableWorkers } from './development.mjs';
import { createGame, recommendedSite } from './game.mjs';
import { contactQuote, planContact, planFoundation, resolveMissions } from './missions.mjs';
import { neighbors } from './politics.mjs';
import { generate } from './terrain.mjs';

test('el censo separa menores, adultos disponibles y reservas locales', () => {
  const camp = { id: 1, population: 24, children: [1, 84, 220], construction: { people: 2 }, watch: 4 };
  const game = { study: { campId: camp.id, people: 2 } };
  const tally = census(game, camp);
  assert.deepEqual(tally, {
    residents: 24, present: 24, children: 3, absent: 0, incapacitated: 0,
    available: 13, occupied: 8, builders: 2, researchers: 2, militia: 4,
  });
  assert.equal(tally.available, availableWorkers(game, camp));
  assert.equal(tally.present, tally.children + tally.available + tally.occupied);
});

test('las reservas antiguas toman un adulto y el estudio solo cuenta en su localidad', () => {
  const camp = { id: 0, population: 1, construction: {} };
  const elsewhere = { id: 1, population: 2 };
  const game = { study: { campId: elsewhere.id } };
  assert.deepEqual(census(game, camp), {
    residents: 1, present: 1, children: 0, absent: 0, incapacitated: 0,
    available: 0, occupied: 1, builders: 1, researchers: 0, militia: 0,
  });
  assert.deepEqual(census(game, elsewhere), {
    residents: 2, present: 2, children: 0, absent: 0, incapacitated: 0,
    available: 1, occupied: 1, builders: 0, researchers: 1, militia: 0,
  });
});

test('la fundación activa se descuenta del origen y la cancelada vuelve a contar al regresar', () => {
  const camp = { id: 0, population: 16 };
  const foundation = { from: camp.id, kind: 'foundation', people: 8 };
  const game = {
    missions: [{ ...foundation, stage: 'work' }, { ...foundation, from: null, stage: 'travel', people: 24 }],
    shipments: [{ from: camp.id, to: 1, good: 'food', quantity: 3 }],
  };
  assert.deepEqual(census(game, camp), {
    residents: 16, present: 16, children: 0, absent: 0, incapacitated: 0,
    available: 16, occupied: 0, builders: 0, researchers: 0, militia: 0,
  });
  const returning = census({ ...game, missions: [{ ...foundation, stage: 'return' }] }, camp);
  assert.equal(returning.residents, 24);
  assert.equal(returning.present, 16);
  assert.equal(returning.absent, 8);
});

test('las expediciones cuentan a sus supervivientes una sola vez', () => {
  const camp = { id: 1, population: 18 };
  const game = { missions: [
    { from: camp.id, kind: 'contact', stage: 'return', key: 'attack', people: 3, battle: { fallen: 1, wounded: 2 } },
    { from: camp.id, kind: 'scout', stage: 'return', people: 2 },
    { from: 2, kind: 'scout', stage: 'travel', people: 2 },
  ] };
  const tally = census(game, camp);
  assert.deepEqual(tally, {
    residents: 23, present: 18, children: 0, absent: 3, incapacitated: 2,
    available: 18, occupied: 0, builders: 0, researchers: 0, militia: 0,
  });
  assert.equal(tally.residents, tally.present + tally.absent + tally.incapacitated);
});

test('la delegación conserva sus residentes durante el viaje y vuelve a trabajar al regresar', () => {
  const world = generate('dirau-115');
  const start = { ...createGame(world.seed), hour: 0, missions: [] };
  const site = recommendedSite(start, world);
  const opening = planFoundation(start, world, site);
  const advance = (game, hour) => resolveMissions({ ...game, hour }, world);
  const founded = advance(opening, opening.missions[0].complete);
  const target = neighbors(founded, world, site).find(entry => !contactQuote(founded, world, site, entry.id, 'explore').reason);
  assert.ok(target);
  const dispatched = planContact(founded, world, site, target.id, 'explore');
  const [mission] = dispatched.missions;
  for (const away of [dispatched, advance(dispatched, mission.due), advance(dispatched, mission.complete - 1)]) {
    const tally = census(away, away.camps[0]);
    assert.equal(tally.residents, 24);
    assert.equal(tally.present, 22);
    assert.equal(tally.absent, 2);
    assert.equal(tally.available, 22);
  }
  const returned = advance(dispatched, mission.complete);
  assert.deepEqual(census(returned, returned.camps[0]), census(founded, founded.camps[0]));
});
