import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createGame, recommendedSite } from './game.mjs';
import { contactQuote, foundationQuote, planContact, planFoundation, resolveMissions, restoreMissions } from './missions.mjs';
import { interact, neighbors } from './politics.mjs';
import { generate } from './terrain.mjs';

const world = generate('dirau-115');
const start = { ...createGame(world.seed), hour: 0, missions: [] };
const site = recommendedSite(start, world);
const tick = (game, hour) => resolveMissions({ ...game, hour }, world);
const newcomers = planFoundation(start, world, site, 'Vega');
const first = newcomers.missions[0];
const founded = tick(newcomers, first.complete);
const stocked = { ...founded, camps: founded.camps.map(camp => ({ ...camp, stock: { food: 50, wood: 30, copper: 8 } })) };

test('el primer grupo viaja, reconoce y construye antes de fundar', () => {
  assert.equal(newcomers.camps.length, 0);
  assert.ok(first.due > 0);
  assert.equal(tick(newcomers, first.due).missions[0].stage, 'survey');
  assert.equal(tick(newcomers, first.due + 12).missions[0].stage, 'work');
  assert.equal(tick(newcomers, first.complete - 1).camps.length, 0);
  assert.deepEqual(founded.camps.map(({ name, population, stock }) => ({ name, population, stock })), [
    { name: 'Vega', population: 24, stock: { food: 12, wood: 8, copper: 0 } },
  ]);
  assert.equal(founded.missions.length, 0);
  assert.match(foundationQuote(newcomers, world, site).reason, /ya se dirige/);
});

test('la siguiente expedición descuenta población y provisiones antes de partir', () => {
  const second = world.cells.find(({ id, region, river }) => Math.abs(id - site) < 10 && id !== site && region >= 0 && !river
    && !foundationQuote(stocked, world, id).reason);
  assert.ok(second);
  const queued = planFoundation(stocked, world, second.id, 'Alba');
  const [expedition] = queued.missions;
  assert.equal(queued.camps[0].population, 16);
  assert.deepEqual(queued.camps[0].stock, { food: 38, wood: 20, copper: 8 });
  const complete = tick(queued, expedition.complete);
  assert.equal(complete.camps[1].population, 8);
  assert.ok(complete.camps[1].stock.food < 12);
  assert.equal(complete.camps[1].stock.wood, 8);
});

test('la comunidad responde tras 48 horas de negociación y el grupo después regresa', () => {
  const neighbor = neighbors(stocked, world, site).find(entry => !contactQuote(stocked, world, site, entry.id, 'explore').reason);
  assert.ok(neighbor);
  const dispatched = planContact(stocked, world, site, neighbor.id, 'explore');
  const [mission] = dispatched.missions;
  assert.equal(dispatched.camps[0].population, 22);
  assert.ok(dispatched.camps[0].stock.food < stocked.camps[0].stock.food);
  const talks = tick(dispatched, mission.due);
  assert.equal(talks.missions[0].due, mission.due + 48);
  assert.equal(tick(dispatched, mission.due + 47).politics[neighbor.id], undefined);
  const answer = tick(dispatched, mission.due + 48);
  assert.equal(answer.politics[neighbor.id].stance, 'neutral');
  assert.equal(answer.missions[0].stage, 'return');
  assert.equal(answer.camps[0].population, 22);
  const returned = tick(answer, mission.complete);
  assert.equal(returned.camps[0].population, 24);
  assert.equal(returned.missions.length, 0);
  const trade = planContact(returned, world, site, neighbor.id, 'trade');
  const result = tick(trade, trade.missions[0].complete);
  assert.ok(result.ledger.some(entry => entry.kind === 'trade' && entry.delta < 0));
  assert.ok(result.ledger.some(entry => entry.kind === 'trade' && entry.delta > 0));
});

test('restaura las fases en curso y rechaza mapas y horarios corruptos', () => {
  const raw = JSON.parse(JSON.stringify(newcomers.missions));
  assert.deepEqual(restoreMissions(raw, newcomers, world), newcomers.missions);
  assert.throws(() => restoreMissions([{ ...first, due: 0 }], newcomers, world), /misiones/);
  assert.throws(() => restoreMissions([{ ...first, path: [first.to, first.to] }], newcomers, world), /misiones/);
  assert.throws(() => restoreMissions([...raw, ...raw], newcomers, world), /misiones/);
});

test('si cambia el estado de la comunidad, la misión vuelve sin repetir la acción', () => {
  const neighbor = neighbors(stocked, world, site).find(entry => !contactQuote(stocked, world, site, entry.id, 'explore').reason);
  const dispatched = planContact(stocked, world, site, neighbor.id, 'explore');
  const known = interact(dispatched, world, site, neighbor.id, 'explore');
  const [mission] = known.missions;
  const returned = tick(known, mission.complete);
  assert.ok(returned.events.some(event => event.includes('Ya hay contacto')));
  assert.equal(returned.camps[0].stock.food, known.camps[0].stock.food + mission.cargo.food);
  assert.equal(returned.camps[0].population, stocked.camps[0].population);
});

test('una incursión parte sin cobre ni declaración y abre la guerra al llegar', () => {
  const starting = { ...founded, camps: founded.camps.map(camp => ({ ...camp, stock: { food: 12, wood: 8, copper: 0 } })) };
  const target = neighbors(starting, world, site).find(entry => !contactQuote(starting, world, site, entry.id, 'attack').reason);
  assert.ok(target);
  const quote = contactQuote(starting, world, site, target.id, 'attack');
  assert.deepEqual(quote.requirements, { people: 4, remaining: 4, food: quote.requirements.travelFood + 2,
    wood: 2, copper: 0, travelFood: quote.requirements.travelFood, operationFood: 2 });
  assert.deepEqual(quote.missing, { people: 0, food: 0, wood: 0, copper: 0 });
  const depleted = { ...starting, camps: [{ ...starting.camps[0], population: 6, stock: { food: 0, wood: 1, copper: 0 } }] };
  const shortage = contactQuote(depleted, world, site, target.id, 'attack');
  assert.deepEqual(shortage.missing, { people: 2, food: quote.requirements.food, wood: 1, copper: 0 });
  assert.match(shortage.reason, /2 residentes disponibles.*alimento.*1 madera/);
  const queued = planContact(starting, world, site, target.id, 'attack');
  const [expedition] = queued.missions;
  assert.equal(queued.camps[0].population, 20);
  assert.deepEqual(queued.camps[0].stock, { food: 12 - quote.requirements.food, wood: 6, copper: 0 });
  assert.equal(queued.politics[target.id], undefined);
  assert.equal(tick(queued, expedition.due - 1).politics[target.id], undefined);
  const arrived = tick(queued, expedition.due);
  assert.equal(arrived.politics[target.id].stance, 'war');
  assert.equal(arrived.missions[0].stage, 'return');
  assert.deepEqual(arrived.camps[0].stock, queued.camps[0].stock);
  assert.deepEqual(restoreMissions(arrived.missions, arrived, world), arrived.missions);
  const finished = tick(arrived, expedition.complete);
  assert.equal(finished.camps[0].population, 24);
  assert.equal(finished.camps[0].stock.wood, 6);
  assert.equal(finished.camps[0].stock.copper, 0);
});

test('una obra o edificio urbano reserva la celda para la fundación', () => {
  const occupied = world.cells.find(({ id, region, river }) => Math.abs(id - site) < 10 && id !== site && region >= 0 && !river
    && !foundationQuote(stocked, world, id).reason).id;
  for (const urban of [{ buildingCells: [occupied] }, { construction: { cellId: occupied } }]) {
    const game = { ...stocked, camps: [{ ...stocked.camps[0], ...urban }] };
    assert.match(foundationQuote(game, world, occupied).reason, /edificio o una obra/);
    assert.throws(() => planFoundation(game, world, occupied), /edificio o una obra/);
  }
});
