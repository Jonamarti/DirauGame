import assert from 'node:assert/strict';
import { test } from 'node:test';
import { elapse, loadCampaign, start } from './calendar.mjs';
import { saveGame } from './game.mjs';
import { planFoundation, planScout, scoutQuote } from './missions.mjs';
import { generate } from './terrain.mjs';
import { observedNeighbors, rememberExploration, restoreSeen, visibility, tribalOrigin, minScoutRadius } from './visibility.mjs';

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

test('el último avistamiento de una comunidad cruzada se conserva al avanzar por horas o de una vez', () => {
  const queued = planFoundation(game, world, distant, 'Vega');
  const [{due}] = queued.missions;
  const arrived = elapse(queued, world, due);
  let step = queued;
  for (let hour = 0; hour < due; hour++) step = elapse(step, world, 1);
  assert.deepEqual(arrived.neighborSightings, step.neighborSightings);
  const memory = observedNeighbors(arrived, world).find(({id}) => id === 10127);
  assert.equal(visibility(arrived, world)[memory.id], 1);
  assert.equal(memory.remembered, true);
  assert.equal(memory.observedHour, 13);
  assert.equal(memory.status, 'Sin contacto');
  assert.deepEqual(memory.actions, []);
  const current = observedNeighbors(arrived, world).find(({id}) => id === 5557);
  assert.equal(current.remembered, false);
  assert.equal(current.observedHour, due);
  assert.deepEqual(loadCampaign(saveGame(arrived), world).neighborSightings, arrived.neighborSightings);
  const {neighborSightings, ...oldSave} = arrived;
  const oldMemory = observedNeighbors(loadCampaign(saveGame(oldSave), world), world).find(({id}) => id === memory.id);
  assert.equal(oldMemory.observedHour, null);
  assert.equal(oldMemory.status, 'Estado desconocido');
  const future = neighborSightings.map(entry => ({...entry, observedHour:due+1}));
  assert.throws(() => loadCampaign(saveGame({...arrived, neighborSightings:future}), world), /avistamientos/);
});

test('los cambios de estado de una comunidad sin visión se registran solo al volver a verla', () => {
  const queued = planFoundation(game, world, distant, 'Vega');
  const arrived = elapse(queued, world, queued.missions[0].due);
  const id = 10127;
  const before = observedNeighbors(arrived, world).find(neighbor => neighbor.id === id);
  const relation = {stance:'allied', trust:3, guard:4, defenses:0, strain:0, acted:0,
    target:null, warStart:0, truceUntil:0, stock:{food:14, wood:12, copper:0}};
  const after = elapse({...arrived, politics:{[id]:relation}}, world, 1);
  assert.deepEqual(observedNeighbors(after, world).find(neighbor => neighbor.id === id), before);
  const nearby = {...after, missions:[...after.missions, {stage:'survey', path:[id]}]};
  const seenAgain = rememberExploration(nearby, world);
  const latest = observedNeighbors(seenAgain, world).find(neighbor => neighbor.id === id);
  assert.equal(latest.status, 'Aliada');
  assert.equal(latest.observedHour, after.hour);
  assert.equal(latest.remembered, false);
  const gone = {...seenAgain, missions:after.missions};
  const refreshedMemory = observedNeighbors(gone, world).find(neighbor => neighbor.id === id);
  assert.deepEqual(refreshedMemory, {...latest, remembered:true, actions:[]});
});

test('Los exploradores reconocen el área, avistan desde altura y conservan la fecha al recargar', () => {
  const foundation = planFoundation(game, world, distant, 'Vega');
  const ready = elapse(foundation, world, foundation.missions[0].complete);
  ready.camps[0].stock.food = 100;
  const target = 3282, town = 1281; // Distancia √101, fuera del radio base de diez.
  const small = scoutQuote(ready, world, target, minScoutRadius(world.cells[target]));
  const quote = scoutQuote(ready, world, target, 10);
  assert.equal(quote.reason, '');
  assert.equal(small.travel, quote.travel);
  assert.ok(quote.survey > small.survey && quote.food > small.food);
  assert.equal(quote.hours, 2 * quote.travel + quote.survey);
  const reload = state => loadCampaign(saveGame(state), world);
  const sent = planScout(ready, world, target, 10);
  assert.equal(sent.camps[0].stock.food, 100 - quote.food);
  assert.equal(sent.missions[0].complete, ready.hour + quote.hours);
  const surveying = elapse(reload(sent), world, quote.travel);
  assert.equal(surveying.missions[0].stage, 'survey');
  const before = elapse(reload(surveying), world, quote.survey - 1);
  assert.equal(visibility(before, world)[town], 0);
  const returning = elapse(before, world, 1);
  assert.equal(returning.missions[0].stage, 'return');
  assert.equal(visibility(returning, world)[town], 2);
  const home = elapse(reload(returning), world, quote.travel);
  assert.equal(home.camps[0].population, 24);
  assert.equal(visibility(home, world)[town], 1);
  const memory = observedNeighbors(home, world).find(entry => entry.id === town);
  assert.equal(memory.observedHour, returning.hour);
  const known = observedNeighbors(home, world, home.camps[0].id).find(n => n.id === town);
  assert.deepEqual(known.actions.map(action => action.key), ['explore']);
  assert.equal(memory.remembered, true);
  assert.deepEqual(home, elapse(sent, world, quote.hours));
  let stepped = sent;
  for (let h = 0; h < quote.hours; h++) stepped = elapse(stepped, world, 1);
  assert.deepEqual(home, stepped);
});

test('El radio rechaza límites y guardados manipulados, el terreno determina el esfuerzo', () => {
  const foundation = planFoundation(game, world, distant, 'Vega');
  const ready = elapse(foundation, world, foundation.missions[0].complete);
  ready.camps[0].stock.food = 100;
  const target = 3282;
  const sent = planScout(ready, world, target, 10);
  const saved = saveGame(ready);
  for (const radius of [0, 17, 1.5, '2', null]) {
    assert.match(scoutQuote(ready, world, target, radius).reason, /radio/);
    assert.throws(() => planScout(ready, world, target, radius), /radio/);
    const invalid = {...sent, missions:[{...sent.missions[0], radius}]};
    assert.throws(() => loadCampaign(saveGame(invalid), world), /misiones/);
  }
  assert.equal(saveGame(ready), saved);
  const plain = {...world, cells:world.cells.map(cell => ({...cell, biome:'Llanura', river:false}))};
  assert.ok(scoutQuote(ready, plain, target, 10).survey < scoutQuote(ready, world, target, 10).survey);
});

test('Radio de 4 a 16 según terreno, siete por defecto en campañas nuevas', () => {
  const opening = planFoundation(start(world.seed,0,2), world, distant, 'Vega');
  const ready = elapse(opening, world, opening.missions[0].complete);
  ready.camps[0].stock.food = 100;
  const target = 3282;
  for (const [biome, elevation, minimum] of [['Bosque',59,4], ['Llanura',59,5], ['Bosque',60,6]]) {
    const cells = [...world.cells];
    cells[target] = {...cells[target], biome, elevation};
    const area = {...world,cells};
    assert.throws(() => planScout(ready, area, target, minimum - 1), /radio/);
    const small = scoutQuote(ready, area, target, minimum);
    const wide = scoutQuote(ready, area, target, 16);
    assert.equal(small.reason, '');
    assert.equal(wide.reason, '');
    assert.ok(wide.food > small.food && wide.survey > small.survey);
  }
  assert.equal(scoutQuote(ready, world, target).radius, 7);
  assert.equal(planScout(ready, world, target).missions[0].radius, 7);
  const sent = planScout(ready, world, target, 16);
  assert.deepEqual(loadCampaign(saveGame(sent), world), sent);
});

test('Partidas anteriores conservan el radio dos y las cuatro horas de reconocimiento en vuelo', () => {
  const opening = planFoundation(game, world, distant);
  const ready = elapse(opening, world, opening.missions[0].complete);
  ready.camps[0].stock.food = 100;
  const archived = planScout(ready, world, 3282);
  const mission = archived.missions[0];
  mission.radius = 2;
  mission.complete += 4; // 13 celdas, 30 puntos de esfuerzo en esta semilla.
  const arrived = elapse(loadCampaign(saveGame(archived),world),world,mission.travel);
  assert.equal(arrived.missions[0].stage, 'survey');
  assert.equal(arrived.missions[0].due, arrived.hour + 4);
  const returning = elapse(loadCampaign(saveGame(arrived),world),world,4);
  assert.equal(returning.missions[0].stage, 'return');
  const home = elapse(loadCampaign(saveGame(returning),world),world,mission.travel);
  assert.equal(home.missions.length, 0);
  assert.equal(home.camps[0].population,24);
});
