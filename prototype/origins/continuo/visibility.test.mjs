import assert from 'node:assert/strict';
import { test } from 'node:test';
import { elapse, loadCampaign, start } from './calendar.mjs';
import { saveGame } from './game.mjs';
import { planFoundation, planScout } from './missions.mjs';
import { generate } from './terrain.mjs';
import { restoreSeen, visibility, tribalOrigin } from './visibility.mjs';

const world = generate('dirau-115');
const game = start(world.seed);
const origin = tribalOrigin(game, world);
const distant = 25 * world.width + 157;

test('el origen tribal es estable, interior y distinto del destino elegido', () => {
  const { x, y } = world.cells[origin];
  assert.equal(tribalOrigin(game, generate(world.seed)), origin);
  assert.equal(new Set([0, 1, 2, 3].map(tribe => tribalOrigin(start(world.seed, tribe), world))).size, 4);
  assert.ok(x > 8 && y > 8 && x < world.width - 9 && y < world.height - 9);
  assert.ok(world.cells.every(cell => cell.region >= 0 || Math.abs(cell.x - x) + Math.abs(cell.y - y) > 8));
  assert.equal(visibility(game, world)[origin], 2);
  assert.equal(visibility(game, world)[distant], 0);
  const queued = planFoundation(game, world, distant, 'Vega');
  assert.equal(queued.missions[0].path[0], origin);
  assert.equal(queued.missions[0].path.at(-1), distant);
  assert.equal(visibility(queued, world)[distant], 0);
});

test('el viaje revela solo lo recorrido y guarda la huella al llegar', () => {
  const queued = planFoundation(game, world, distant, 'Vega');
  const [expedition] = queued.missions;
  const middle = expedition.path[Math.floor(expedition.path.length / 2)];
  assert.equal(visibility(queued, world)[middle], 0);
  const arrived = elapse(queued, world, expedition.due);
  assert.equal(visibility(arrived, world)[distant], 2);
  assert.equal(visibility(arrived, world)[middle], 1);
  assert.equal(visibility(arrived, world)[origin], 1);
  assert.deepEqual(loadCampaign(saveGame(arrived), world).seen, arrived.seen);
  assert.throws(() => restoreSeen([middle, middle], world), /exploración/);
});

test('los exploradores despejan una celda desconocida y vuelven al campamento', () => {
  const queued = planFoundation(game, world, distant, 'Vega');
  const settled = elapse(queued, world, queued.missions[0].complete);
  const available = { ...settled, camps: settled.camps.map(camp => ({ ...camp, stock: { ...camp.stock, food: 100 } })) };
  const known = visibility(available, world);
  const { x, y } = world.cells[distant];
  const target = world.cells.find(cell => cell.region >= 0 && known[cell.id] === 0 && Math.hypot(cell.x - x, cell.y - y) < 25);
  assert.ok(target);
  const scouting = planScout(available, world, target.id);
  assert.equal(scouting.camps[0].population, 22);
  const [party] = scouting.missions;
  const scouted = elapse(scouting, world, party.due - scouting.hour);
  assert.equal(scouted.missions[0].stage, 'return');
  assert.equal(visibility(scouted, world)[target.id], 2);
  const back = elapse(scouted, world, party.complete - scouted.hour);
  assert.equal(visibility(back, world)[target.id], 1);
  assert.equal(back.camps[0].population, 24);
});

test('la posición usa esfuerzo acumulado y el regreso invierte el mismo recorrido', async () => {
  const {journeyStep} = await import('./visibility.mjs');
  const flat = {elevation:0, biome:'Llanura'};
  const terrain = {cells:[flat,flat,{...flat,river:true}]};
  const trip = {path:[0,1,2],start:0,due:4,stage:'travel'};
  assert.equal(journeyStep(terrain,trip,1),1);
  assert.equal(journeyStep(terrain,{...trip,stage:'return'},3),1);
  assert.equal(journeyStep(terrain,{...trip,stage:'battle'},0),2);
  assert.equal(journeyStep(terrain,trip,4),2);
});

test('el reconocimiento de milicia pierde alcance en bosque y gana altura en montaña', () => {
  const id = distant;
  for (const [biome, elevation, radius] of [['Bosque',35,2],['Llanura',10,4],['Montaña',65,6]]) {
    const cells = [...world.cells];
    cells[id] = {...cells[id], biome, elevation};
    const view = visibility({...game,missions:[{key:'attack',stage:'battle',path:[id]}]}, {...world,cells});
    assert.equal(view[id+radius],2);
    assert.equal(view[id+radius+1],0);
  }
});
