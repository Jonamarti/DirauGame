import test from 'node:test';
import assert from 'node:assert/strict';
import { generate } from './terrain.mjs';
import { start, elapse, loadCampaign } from './calendar.mjs';
import { planFoundation } from './missions.mjs';
import { build, research, saveGame, setLabor, setWatch, setRoute, removeRoute, GOODS } from './game.mjs';
import { startCraft } from './craft.mjs';
import { census } from './census.mjs';
import { freeJobs } from './jobs.mjs';

const world = generate('dirau-115');
const vega = 25 * world.width + 157;
const mine = 22 * world.width + 146;

function found(game, id) {
  const next = planFoundation(game, world, id);
  return elapse(next, world, next.missions[0].complete - next.hour);
}

function reconcile(game, initial) {
  let total = 0;
  for (const camp of game.camps) {
    const c = census(game, camp);
    total += c.residents;
    assert.equal(c.residents, c.present + c.absent + c.incapacitated);
    assert.equal(c.present, c.children + c.available + c.occupied);
    const opening = initial.camps.find(site => site.id === camp.id).stock;
    const entries = game.ledger.slice(initial.ledger.length).filter(entry => entry.site === camp.id);
    for (const good of Object.keys(GOODS)) {
      const net = entries.filter(entry => entry.good === good).reduce((sum, entry) => sum + entry.delta, 0);
      assert.equal(camp.stock[good] ?? 0, (opening[good] ?? 0) + net, `h${game.hour} · ${camp.name} · ${good}`);
    }
  }
  assert.equal(total, 24);
}

test('Albor · de la madera al tablón entregado y al regreso del porteador', () => {
  const initial = found(elapse(found(start(world.seed), vega), world, 48), mine);
  let game = initial;
  const local = () => game.camps[0];
  const jobs = () => freeJobs(game, local());
  const advance = hours => {
    const batch = elapse(game, world, hours);
    let hourly = loadCampaign(saveGame(game), world);
    assert.deepEqual(hourly, game);
    for (let i = 0; i < hours; i++) {
      hourly = elapse(hourly, world, 1);
      reconcile(hourly, initial);
    }
    assert.deepEqual(hourly, batch);
    game = batch;
  };

  game = research(game, world, vega, 'tools', 1);
  advance(48);
  game = build(game, world, vega, 'woodshed', 1);
  advance(48);
  game = setLabor(game, vega, {
    mode: 'manual', farmers: 4, gatherers: 3, loggers: 3, miners: 1, artisans: 1, porters: 4,
  });
  const wood = local().stock.wood;
  advance(24);
  assert.ok(local().stock.wood > wood);
  assert.ok(game.camps[1].stock.copper > 0);
  const materials = local().stock.wood;
  game = startCraft(game, vega);
  assert.equal(local().stock.wood, materials - 2);
  assert.equal(census(game, local()).available, 15);
  advance(6);
  game = setWatch(game, vega, 4);
  assert.equal(census(game, local()).available, 11);
  advance(5);
  assert.equal(local().stock.boards ?? 0, 0);
  advance(1);
  assert.equal(local().stock.boards, 1);
  assert.equal(census(game, local()).available, 12);
  game = setWatch(game, vega, 0);
  game = setRoute(game, world, vega, mine, 'boards', 1);
  advance(24 - game.hour % 24);
  const [shipment] = game.shipments;
  assert.equal(shipment.quantity, 1);
  assert.equal(shipment.people, 1);
  assert.equal(shipment.good, 'boards');
  assert.equal(jobs().porters, 3);
  assert.equal(census(game, local()).available, 15);
  assert.equal(local().stock.boards ?? 0, 0);
  game = removeRoute(game, game.routes[0].id);
  assert.equal(shipment.due - game.hour, 14);
  advance(7);
  game = setWatch(game, vega, 4);
  assert.equal(census(game, local()).available, 11);
  assert.equal(census(game, local()).absent, 1);
  game = setWatch(game, vega, 0);
  advance(shipment.due - game.hour - 1);
  assert.equal(census(game, local()).absent, 1);
  assert.equal(game.camps[1].stock.boards ?? 0, 0);
  advance(1);
  assert.equal(game.shipments.length, 0);
  assert.equal(game.camps[1].stock.boards, 1);
  assert.equal(census(game, local()).absent, 1);
  assert.equal(game.returns[0].due - game.hour, 14);
  advance(7);
  assert.equal(jobs().porters, 3);
  assert.equal(census(game, local()).available, 15);
  advance(game.returns[0].due - game.hour);
  assert.equal(census(game, local()).available, 16);
  assert.equal(census(game, local()).absent, 0);
  assert.equal(game.camps[1].stock.boards, 1);
  assert.equal(jobs().porters, 4);
  game = setWatch(game, vega, 4);
  assert.ok(jobs().porters < 4);
  game = setWatch(game, vega, 0);
  assert.equal(jobs().porters, 4);
  reconcile(game, initial);
});
