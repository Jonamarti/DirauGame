import test from 'node:test';
import assert from 'node:assert/strict';
import { generate } from './terrain.mjs';
import { start, elapse, loadCampaign } from './calendar.mjs';
import { planFoundation } from './missions.mjs';
import { enableShifts, build, research, saveGame, setLabor, setWatch, setRoute, removeRoute, GOODS } from './game.mjs';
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

function alborWithWorkshop() {
  let game = found(elapse(found(start(world.seed), vega), world, 48), mine);
  game = elapse(research(game, world, vega, 'tools', 1), world, 48);
  game = elapse(build(game, world, vega, 'woodshed', 1), world, 48);
  game = setRoute(game, world, vega, mine, 'food', 4);
  game = elapse(research(game, world, mine, 'copperwork', 1), world, 144);
  game = elapse(build(game, world, mine, 'workshop', 1), world, 96);
  game = setLabor(game, vega, {mode:'industry'});
  game = enableShifts(game, mine);
  return game;
}

test('Albor · carbón de Vega a Mina, saldo horario y consumo tras recargar', () => {
  let game = alborWithWorkshop();
  const initial = game;
  game = startCraft(game, vega, 'charcoal');
  game = setRoute(game, world, vega, mine, 'charcoal', 3);
  const batch = elapse(game, world, 96);
  for (let h=1; h<=96; h++) {
    if (h===7 || game.shipments.length) game = loadCampaign(saveGame(game), world);
    game = elapse(game, world, 1);
    reconcile(game, initial);
  }
  assert.deepEqual(game, batch);
  const moves = game.ledger.filter(entry=>entry.good==='charcoal');
  assert.deepEqual(moves.slice(0,3).map(entry=>entry.delta),[3,-3,3]);
  assert.ok(moves.some(entry=>entry.kind==='consumption' && entry.site===mine));
});

test('Albor · de la veta y el carbón transportado al equipo de bronce sin añadir existencias', () => {
  let game = alborWithWorkshop();
  game = setRoute(game, world, vega, mine, 'wood', 3);
  game = elapse(research(game, world, mine, 'fire', 1), world, 120);
  game = elapse(research(game, world, mine, 'kilns', 1), world, 144);
  game = removeRoute(game, game.routes.find(route => route.good === 'wood').id);
  game = elapse(research(game, world, mine, 'bronze', 1), world, 144);
  game = setLabor(game, mine, {
    mode:'manual', farmers:0, gatherers:0, loggers:0, miners:7, artisans:1, porters:0,
  });
  game = setRoute(game, world, vega, mine, 'charcoal', 3);
  const initial = game;
  const advance = hours => {
    const batch = elapse(game, world, hours);
    for (let h = 0; h < hours; h++) {
      if (h === 3 || h === hours - 1) game = loadCampaign(saveGame(game), world);
      game = elapse(game, world, 1);
      reconcile(game, initial);
    }
    assert.deepEqual(game, batch);
  };
  for (let i = 0; i < 4; i++) {
    game = startCraft(game, vega, 'charcoal');
    advance(24);
  }
  const stock = () => game.camps[1].stock;
  assert.ok(stock().tinOre >= 2 && stock().charcoal >= 3);
  for (const product of ['copper', 'tin', 'bronze', 'bronzeGear']) {
    game = startCraft(game, mine, product);
    advance(game.camps[1].craft.due - game.hour);
    assert.ok(stock()[product] > 0);
  }
  assert.equal(stock().tin, 0);
  assert.equal(stock().bronze, 3);
  assert.equal(stock().bronzeGear, 1);
  game = setLabor(game, mine, {mode:'manual', farmers:0, gatherers:0, loggers:1, miners:5, artisans:1, porters:1});
  game = setRoute(game, world, mine, vega, 'bronzeGear', 1);
  advance(48);
  assert.equal(stock().bronzeGear, 0);
  assert.equal(game.camps[0].stock.bronzeGear, 1);
});
