import test from 'node:test';
import assert from 'node:assert/strict';
import { generate } from './terrain.mjs';
import { start, elapse, loadCampaign } from './calendar.mjs';
import { build, campProduction, developmentOptions, enableShifts, foodSchedule, foundCamp, research, saveGame,
  setLabor, shipmentQuote, workReport } from './game.mjs';
import { craftQuote, startCraft } from './craft.mjs';
import { UNIT } from './shifts.mjs';

const world = generate('dirau-115');
const vega = 5157;
const mine = 4546;
const create = (id = vega) => enableShifts(foundCamp(start(world.seed), world, id), id);
const advance = (game, hours) => elapse(game, world, hours);
const resume = game => loadCampaign(saveGame(game), world);
const report = game => workReport(game, world, game.camps[0]);
const role = (game, key) => report(game).rows.find(row => row.key === key);
const campWith = (game, patch) => ({ ...game, camps: [{ ...game.camps[0], ...patch }] });

test('Vega alcanza oficial mediante estudio, obras y práctica, y cruza la primavera al recargar', () => {
  let game = create();
  const farmer = () => role(game, 'farmers').rank;
  assert.equal(farmer(), 'generalista');
  game = advance(game, 48);
  assert.equal(farmer(), 'aprendiz');
  for (const [key, days] of [['tools', 2], ['sowing', 3], ['roads', 3]]) {
    game = advance(research(game, world, vega, key, 1), days * 24);
    assert.ok(game.tech.includes(key));
  }
  assert.equal(farmer(), 'especialista');
  game = advance(build(game, world, vega, 'housing'), 5 * 24);
  assert.equal(farmer(), 'maestro');
  game = advance(build(game, world, vega, 'woodshed'), 15 * 24);
  assert.equal(farmer(), 'encargado');
  game = advance(build(game, world, vega, 'field'), 29 * 24);
  assert.equal(report(game).season, 'Primavera');
  const predicted = foodSchedule(game, world, game.camps[0], 2);
  const old = game.camps[0].stock.food;
  game = advance(resume(game), 24);
  assert.equal(game.camps[0].stock.food - old + 6, predicted[0]);
  assert.equal(farmer(), 'oficial');
  assert.equal(role(game, 'farmers').factor, 1.2);
  assert.deepEqual(resume(game), game);
});

test('el cambio de oficio penaliza solo a los nuevos y la previsión incluye las 12 h de adaptación', () => {
  let game = advance(create(), 24);
  game = setLabor(game, vega, { mode:'manual', farmers:0, gatherers:0, loggers:24, miners:0 });
  assert.equal(role(game, 'loggers').adapting, 18);
  const forecast = campProduction(game, world, game.camps[0]);
  assert.equal(forecast.wood, 14);
  const started = advance(game, 7);
  assert.equal(role(resume(started), 'loggers').remaining, 5);
  const trained = advance(resume(started), 5);
  assert.equal(role(trained, 'loggers').factor, 1);
  const end = advance(trained, 12);
  assert.deepEqual(advance(game, 24), end);
  assert.equal(end.camps[0].stock.wood - game.camps[0].stock.wood, forecast.wood);
  assert.equal(end.camps[0].careers.jobs.farmers.hours, 24);
  assert.equal(end.camps[0].practice.farming, 1);
});

test('el taller consume una madera solo si aumenta la extracción y no trabaja con la veta agotada', () => {
  const base = create(mine);
  const game = { ...campWith(base, { buildings:['workshop'], buildingCells:[mine] }), tech:['tools','copperwork'] };
  const without = campWith(game, { stock:{...game.camps[0].stock, wood:0} });
  const coal = campWith(game, {stock:{...game.camps[0].stock, charcoal:2}});
  const lit = advance(coal, 1);
  assert.equal(lit.camps[0].stock.charcoal, 1);
  assert.equal(lit.camps[0].stock.wood, game.camps[0].stock.wood);
  assert.deepEqual(advance(coal, 24), advance(resume(lit), 23));
  const first = advance(game, 1);
  assert.equal(first.camps[0].stock.wood, game.camps[0].stock.wood - 1);
  assert.ok(first.camps[0].shift.copper > advance(without, 1).camps[0].shift.copper);
  const end = advance(resume(first), 23);
  assert.deepEqual(advance(game, 24), end);
  assert.equal(end.ledger.filter(e => e.label.includes('Combustible')).length, 1);
  const dry = campWith(game, { resources:{food:UNIT, wood:UNIT, copper:0}, careers:{hours:0,jobs:{}} });
  const noOre = advance(dry, 1).camps[0];
  assert.equal(noOre.stock.wood, game.camps[0].stock.wood);
  assert.equal(noOre.shift.copper, 0);
  assert.equal(noOre.careers.jobs.miners, undefined);
});

test('el plazo del tablón conserva la adaptación contratada y el porte experto reduce el coste', () => {
  let game = advance(create(), 48);
  game = advance(research(game, world, vega, 'tools'), 48);
  game = advance(build(game, world, vega, 'woodshed'), 48);
  game = setLabor(game, vega, { mode:'industry' });
  assert.equal(craftQuote(game, vega).hours, 15);
  const active = startCraft(game, vega);
  assert.equal(advance(resume(advance(active, 8)), 7).camps[0].stock.boards, 1);
  const route = {from:vega, good:'food', effort:70, quantity:3};
  const trained = structuredClone(game);
  trained.tech.push('roads');
  const initialCost = shipmentQuote(trained, route).cost;
  trained.camps[0].careers.jobs.porters = { hours:120, people:0 };
  assert.equal(shipmentQuote(trained, route).cost, initialCost - 1);
});

test('el guardado rechaza reservas y carreras imposibles sin cambiar la campaña', () => {
  const game = advance(create(), 2);
  const saved = saveGame(game);
  const { careers, resources } = game.camps[0];
  for (const patch of [{resources:{...resources, wood:-1}}, {careers:{...careers, hours:24}},
    {fueled:true}, {retraining:0}, {careers:undefined}, {shift:undefined}]) {
    assert.throws(() => resume(campWith(game, patch)));
  }
  assert.equal(saveGame(game), saved);
});

test('la experiencia de obra y estudio acorta el plazo mostrado y el contratado', () => {
  let game = advance(create(), 7 * 24);
  game = advance(research(game, world, vega, 'tools'), 48);
  const local = game.camps[0];
  const skilled = {hours:120, people:0};
  const jobs = {...local.careers.jobs, builders:skilled, researchers:skilled};
  game = campWith(game, {careers:{...local.careers, jobs}});
  const options = developmentOptions(game, world, vega);
  assert.equal(options.buildings.find(o => o.key === 'housing').days, 1);
  assert.equal(options.technologies.find(o => o.key === 'roads').days, 2);
  assert.equal(resume(build(game, world, vega, 'housing')).camps[0].construction.total, 1);
  assert.equal(resume(research(game, world, vega, 'roads')).study.remaining, 2);
});

test('la alimentación y las herramientas cambian el rendimiento antes de aplicar topes', () => {
  const base = create();
  const fed = advance(base, 1).camps[0].shift;
  const hungry = advance(campWith(base, {shortage:6}), 1).camps[0].shift;
  const equipped = advance({...base, tech:['tools']}, 1).camps[0].shift;
  assert.ok(hungry.food > 0 && hungry.food < fed.food && fed.food < equipped.food);
  assert.ok(hungry.wood < fed.wood && fed.wood < equipped.wood);
  assert.equal(hungry.copper, 0);
});

test('Mineral recuperado al cierre · previsión, veta agotada y fundición recargable', () => {
  const base = create(mine);
  const game = {...campWith(base,{buildings:['workshop'],buildingCells:[mine],
    stock:{...base.camps[0].stock,charcoal:5}}),tech:['tools','fire','kilns','copperwork']};
  const predicted = campProduction(game,world,game.camps[0]);
  assert.ok(predicted.ore > 0);
  assert.equal(predicted.ore,Math.floor(predicted.copper/2));
  const first = advance(game,24);
  assert.equal(first.camps[0].stock.ore,predicted.ore);
  const dry = campWith(game,{resources:{food:UNIT,wood:UNIT,copper:0},careers:{hours:0,jobs:{}}});
  assert.equal(advance(dry,24).camps[0].stock.ore,0);
  const ready = setLabor(advance(game,48),mine,{mode:'industry'});
  const batch = startCraft(ready,mine,'copper');
  const end = advance(batch,24);
  assert.deepEqual(end,advance(resume(advance(batch,6)),18));
  assert.ok(end.ledger.some(e=>e.good==='copper' && e.label.includes('lote terminado')));
});

test('El estaño se recupera de la misma veta sin descontar dos veces la extracción', () => {
  const base = campWith(create(mine), {
    buildings:['workshop'], buildingCells:[mine],
    resources:{food:UNIT, wood:UNIT, copper:5 * UNIT}, careers:{hours:0,jobs:{}},
  });
  const game = {...base, tech:['tools','fire','kilns','copperwork']};
  const predicted = campProduction(game, world, game.camps[0]);
  assert.equal(predicted.copper, 5);
  assert.equal(predicted.tinOre, 1);
  assert.equal(campProduction(base, world, base.camps[0]).tinOre ?? 0, 0);
  const first = advance(game, 24);
  assert.equal(first.camps[0].stock.tinOre, predicted.tinOre);
  assert.equal(first.camps[0].resources.copper, 0);
  assert.equal(advance(first, 24).camps[0].stock.tinOre, 1);
  assert.deepEqual(first, advance(resume(advance(game, 12)), 12));
});
