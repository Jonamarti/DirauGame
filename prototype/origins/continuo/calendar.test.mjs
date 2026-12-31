import test from 'node:test';
import assert from 'node:assert/strict';
import {civil} from './civil.mjs';
import {start, elapse, loadCampaign} from './calendar.mjs';
import {planFoundation} from './missions.mjs';
import {saveGame, setRoute, removeRoute} from './game.mjs';
import {generate} from './terrain.mjs';
test('calendario civil, medianoche, febrero y años bisiestos',()=>{
  assert.deepEqual(civil(0),{year:1,month:1,day:1,hour:0});
  assert.deepEqual(civil(24*59),{year:1,month:3,day:1,hour:0});
  assert.deepEqual(civil(24*(365*3+59)),{year:4,month:2,day:29,hour:0});
  const w=generate('civil'), g=start(w.seed), a=elapse(g,w,23);
  assert.equal(a.turn,1);
  assert.deepEqual(elapse(loadCampaign(saveGame(a),w),w,1),elapse(g,w,24));
  assert.throws(()=>loadCampaign(saveGame({...a,hour:24}),w));
});

test('Albor · fundar, despachar y recuperar una carga en camino al quitar la ruta',()=>{
  const world = generate('dirau-115');
  const vega = 25 * world.width + 157;
  const mina = 22 * world.width + 146;
  function found(game, id) {
    const next = planFoundation(game,world,id);
    return elapse(next,world,next.missions[0].complete - next.hour);
  }
  let game = found(start(world.seed),vega);
  game = found(elapse(game,world,48),mina);
  game = setRoute(game,world,vega,mina,'food',3);
  game = elapse(game,world,24-game.hour%24);
  const shipment = game.shipments[0];
  assert.equal(shipment.quantity,3);
  game = removeRoute(game,game.routes[0].id);
  const before = elapse(game,world,shipment.due-game.hour-1);
  const after = elapse(loadCampaign(saveGame(before),world),world,1);
  assert.equal(after.shipments.length,0);
  assert.equal(after.camps[1].stock.food,before.camps[1].stock.food+3);
  assert.deepEqual(after,elapse(game,world,shipment.due-game.hour));
});

test('Pausa opcional · interrumpe el salto al primer cierre solicitado sin cambiar el resultado', () => {
  const world = generate('civil');
  const game = start(world.seed);
  const stopped = elapse(game, world, 720, state => state.turn === 3);
  assert.deepEqual(stopped, elapse(game, world, 48));
});

test('Albor · población inicial, nacimiento, conservación y límites de nuevos grupos', () => {
  const world = generate('dirau-115');
  const reload = state => loadCampaign(saveGame(state), world);
  const opening = planFoundation(start(world.seed,0,2), world, 5157);
  const base = elapse(reload(opening), world, opening.missions[0].complete);
  assert.equal(base.camps[0].capacity,48);
  assert.equal(base.camps[0].families[0].days,opening.missions[0].families[0].days-(base.turn-1));
  const before = elapse(base, world, 91*24);
  assert.equal(before.camps[0].population,40);
  const after = elapse(reload(before), world, 24);
  assert.equal(after.camps[0].population,41);
  assert.equal(after.camps[0].children.length,1);
  assert.equal(elapse(base,world,365*24).camps[0].population,44);
  for (const size of [6,10,24]) {
    const sent = planFoundation(after,world,4546,'Mina',size);
    assert.equal(sent.camps[0].population,41-size);
    assert.equal(sent.camps[0].children.length,1);
    assert.equal(sent.camps[0].stock.food,after.camps[0].stock.food-8-Math.ceil(size/2));
    const founded = elapse(reload(sent),world,sent.missions[0].complete-sent.hour);
    assert.deepEqual(reload(founded).camps.map(c=>c.population),[41-size,size]);
  }
  for (const size of [5,6.1,25]) assert.throws(()=>planFoundation(after,world,4546,'Mina',size));
  assert.throws(()=>reload({...after,pace:3}));
  assert.throws(()=>reload({...after,camps:[{...after.camps[0],baseHousing:24}]}));
});

test('Vejez · un cierre con fallecimiento coincide al recargar y protege la guardia', () => {
  const world = generate('dirau-115');
  const opening = planFoundation(start(world.seed,0,2), world, 5157);
  const game = elapse(opening,world,opening.missions[0].complete);
  const camp = game.camps[0];
  Object.assign(camp, {population:4, families:[], elders:1, mortality:3649, watch:4});
  const held = elapse(game,world,24 - game.hour % 24);
  assert.equal(held.camps[0].population, 4);
  assert.equal(held.camps[0].deaths, 0);
  const free = {...held, camps:[{...held.camps[0], watch:2}]};
  const reload = state => loadCampaign(saveGame(state), world);
  const result = elapse(reload(free),world,24);
  assert.deepEqual(result, elapse(free,world,24));
  assert.equal(result.camps[0].deaths,1);
  assert.equal(result.camps[0].population,3);
  assert.deepEqual(reload(result),result);
  assert.throws(() => reload({...free, camps:[{...free.camps[0], mortality:3650}]}));
});
