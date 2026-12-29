import test from 'node:test';
import assert from 'node:assert/strict';
import { generate } from './terrain.mjs';
import { start, elapse, loadCampaign } from './calendar.mjs';
import { planFoundation, planScout } from './missions.mjs';
import { campProduction, campFoodNeed, saveGame, setLabor, setWatch, setRoute, removeRoute } from './game.mjs';
import { census } from './census.mjs';
import { laborPlan } from './labor.mjs';

const world = generate('dirau-115');
const vega = 25 * world.width + 157;
const mine = 22 * world.width + 146;
function found(game, id) {
  const next = planFoundation(game, world, id);
  return elapse(next, world, next.missions[0].complete - next.hour);
}
const farmers = {mode:'manual', farmers:8, gatherers:0, loggers:0, miners:0};

test('Albor · movilizar, importar en tránsito, recargar y recuperar la cosecha', () => {
  let game = found(elapse(found(start(world.seed), vega), world, 48), mine);
  const local = () => game.camps.find(c => c.id === mine);
  const harvest = () => campProduction(game, world, local()).food;
  game = setLabor(game, mine, farmers);
  assert.equal(harvest(), campFoodNeed(local()));
  game = setWatch(game, mine, 4);
  assert.equal(harvest(), 1);
  const before = saveGame(game);
  assert.throws(() => setLabor(game, mine, farmers));
  assert.throws(() => setLabor(game, -1, {mode:'food'}));
  assert.equal(saveGame(game), before);
  const corrupt = JSON.parse(before);
  corrupt.camps[1].labor.farmers = -1;
  assert.throws(() => loadCampaign(JSON.stringify(corrupt), world));
  game = elapse(game, world, 24 - game.hour % 24);
  const low = local().stock.food;
  game = setRoute(game, world, vega, mine, 'food', 3);
  game = elapse(game, world, 24);
  assert.equal(local().stock.food, low - 1);
  game = removeRoute(game, game.routes[0].id);
  const hours = game.shipments[0].due - game.hour;
  const loaded = loadCampaign(saveGame(game), world);
  let hourly = loaded;
  for (let i=0; i<hours; i++) hourly = elapse(hourly, world, 1);
  game = elapse(game, world, hours);
  assert.deepEqual(hourly, game);
  assert.equal(game.shipments.length, 0);
  assert.ok(local().stock.food > low);
  game = planScout(game, world, mine + 1);
  const { available, absent, occupied } = census(game, local());
  assert.deepEqual([available, absent, occupied], [2, 2, 4]);
  assert.equal(laborPlan(local(), available).farmers, 2);
  game = elapse(loadCampaign(saveGame(game), world), world, game.missions[0].complete - game.hour);
  assert.equal(census(game, local()).available, 4);
  game = setWatch(game, mine, 0);
  assert.equal(harvest(), 2);
  assert.equal(census(game, local()).available, 8);
});
