import test from 'node:test';
import assert from 'node:assert/strict';
import { generate } from './terrain.mjs';
import { start, elapse, loadCampaign } from './calendar.mjs';
import { campProduction, enableShifts, setRoute, removeRoute, foodSchedule, foundCamp, saveGame, setLabor, setWatch } from './game.mjs';
import { UNIT } from './shifts.mjs';
import { populationOutlook } from './demography.mjs';

const world = generate('dirau-115');
const id = 25 * world.width + 157;
const initial = () => foundCamp(start(world.seed), world, id);
const resume = game => loadCampaign(saveGame(game), world);
const advance = (game, hours) => elapse(game, world, hours);

test('Vega conserva media jornada de cultivo aun si todos pasan a talar', () => {
  let game = enableShifts(initial(), id);
  game = setLabor(game, id, {mode:'manual', farmers:24, gatherers:0, loggers:0, miners:0});
  game = advance(game, 12);
  assert.equal(game.camps[0].shift.food, 10 * UNIT);
  game = setLabor(resume(game), id, {mode:'manual', farmers:0, gatherers:0, loggers:24, miners:0});
  assert.deepEqual(campProduction(game, world, game.camps[0]), {food:10, wood:8, copper:0});
  const end = advance(game, 12);
  assert.equal(end.camps[0].stock.food, 16);
  assert.equal(end.camps[0].stock.wood, 16);
  let hourly = game;
  for (let h=0; h<12; h++) hourly = advance(resume(hourly), 1);
  assert.deepEqual(hourly, end);
});

test('la guardia solo descuenta sus horas y el pronóstico conserva fracciones entre cierres', () => {
  const game = setWatch(advance(enableShifts(initial(), id), 12), id, 4);
  const schedule = foodSchedule(game, world, game.camps[0], 30);
  assert.deepEqual(schedule.slice(0, 4), [9, 8, 8, 9]);
  const outlook = populationOutlook(game.camps[0], {dailyFood:schedule[0], schedule});
  const first = advance(game, 12);
  assert.equal(first.camps[0].shift.food, UNIT / 6);
  const end = advance(resume(first), 29 * 24);
  assert.equal(end.camps[0].stock.food, outlook.foodAtHorizon);
  assert.deepEqual(advance(game, 12 + 29 * 24), end);
});

test('activar durante el día respeta el cierre anterior y rechaza duplicados o guardados inválidos', () => {
  const old = advance(initial(), 7);
  const pending = enableShifts(old, id);
  const snapshot = saveGame(pending);
  assert.throws(() => enableShifts(pending, id));
  assert.throws(() => enableShifts(pending, -1));
  assert.equal(saveGame(pending), snapshot);
  const active = advance(resume(pending), 17);
  assert.deepEqual(active.camps[0].stock, advance(old, 17).camps[0].stock);
  assert.equal(active.camps[0].shift.food, 0);
  assert.equal(active.camps[0].shiftsPending, undefined);
  for (const patch of [{shiftsPending:true}, {shift:null}, {shift:{food:UNIT, wood:0, copper:0}}]) {
    assert.throws(() => resume({...active, camps:[{...active.camps[0], ...patch}]}));
  }
});

test('un porteador vuelve a producir desde la hora exacta de regreso, incluso tras recargar', () => {
  const mine = 22 * world.width + 146;
  let game = enableShifts(initial(), id);
  game = foundCamp(advance(game, 48), world, mine);
  game = setRoute(game, world, id, mine, 'food', 3);
  game = advance(game, 24);
  game = removeRoute(game, game.routes[0].id);
  const local = state => state.camps.find(c => c.id === id);
  assert.equal(game.shipments[0].people, 1);
  const arriving = advance(game, 14);
  assert.equal(arriving.returns[0].due, game.hour + 28);
  const nextDay = advance(resume(arriving), 10);
  const back = advance(resume(nextDay), 4);
  const after = advance(back, 1);
  const hourlyRate = workers => Math.round(10 * workers / 24 * UNIT / 24);
  const adults = local(game).population;
  assert.equal(local(back).shift.food - local(nextDay).shift.food, hourlyRate(adults - 1) * 4);
  assert.equal(local(after).shift.food - local(back).shift.food, hourlyRate(adults));
  assert.deepEqual(after, advance(game, 29));
});
