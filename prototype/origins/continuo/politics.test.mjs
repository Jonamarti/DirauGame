import {planContact, restoreMissions, resolveMissions} from './missions.mjs';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { generate } from './terrain.mjs';
import { advancePolitics, initialBattle, interact, isNeighborCell, neighbors, raidPeople, raidRound, raidTerrain, restorePolitics } from './politics.mjs';

const world = generate('dirau-115');
const empty = { turn: 1, camps: [], events: [], tech: [], politics: {} };
const community = neighbors(empty, world)[0];
const village = world.cells[community.id];
const site = world.cells.find(cell => cell.region === village.region && cell.viable && !isNeighborCell(world, cell.id));
const camp = {
  id: site.id, name: 'Faro', population: 36, shortage: 0,
  stock: { food: 60, wood: 30, copper: 10 },
};
const ready = { ...empty, camps: [camp] };
const apply = (game, key) => interact(game, world, camp.id, community.id, key);
const tick = game => advancePolitics({ ...game, turn: game.turn + 1 }, world);
const current = game => neighbors(game, world, camp.id).find(entry => entry.id === community.id);
const state = game => game.politics[community.id];
const reason = (game, key) => current(game).actions.find(action => action.key === key).reason;

test('las comunidades se ubican en tierra firme y una partida previa conserva sus campamentos', () => {
  const markers = neighbors(empty, world);
  assert.ok(markers.length > 4);
  assert.deepEqual(markers, neighbors(empty, generate(world.seed)));
  assert.equal(new Set(markers.map(marker => marker.id)).size, markers.length);
  for (const marker of markers) {
    assert.ok(world.cells[marker.id].region >= 0);
    assert.equal(world.cells[marker.id].river, false);
    assert.equal(marker.status, 'Sin contacto');
    assert.ok(marker.actions.every(action => action.reason));
  }
  assert.ok(isNeighborCell(world, village.id));
  const prior = { ...empty, camps: [{ ...camp, id: village.id }] };
  assert.equal(neighbors(prior, world).some(entry => entry.id === village.id), false);
  assert.deepEqual(restorePolitics(undefined, world), {});
});

test('contacto, intercambio y alianza validan el estado y concilian existencias', () => {
  assert.match(reason(ready, 'trade'), /Explora/);
  assert.throws(() => apply(ready, 'trade'), /Explora/);
  const contact = apply(ready, 'explore');
  assert.equal(current(contact).status, 'Neutral');
  assert.equal(contact.camps[0].stock.food, camp.stock.food - 1);
  assert.match(reason(contact, 'pact'), /confianza/);
  const traded = apply(contact, 'trade');
  assert.equal(state(traded).trust, 1);
  for (const good of Object.keys(camp.stock)) {
    assert.equal(contact.camps[0].stock[good] + state(contact).stock[good],
      traded.camps[0].stock[good] + state(traded).stock[good]);
  }
  assert.throws(() => apply(traded, 'trade'), /este día/);
  assert.equal(state(traded).trust, 1);
  const twoTrades = apply(tick(traded), 'trade');
  const alliance = apply(twoTrades, 'pact');
  assert.equal(current(alliance).status, 'Aliada');
  assert.equal(alliance.camps[0].stock.food, twoTrades.camps[0].stock.food - 3);
  assert.equal(state(alliance).stock.food, state(twoTrades).stock.food + 3);
  assert.throws(() => apply(alliance, 'declare'), /neutral/);
  assert.equal(current(apply(alliance, 'leave')).status, 'Neutral');
});

test('guerra, defensas y paz cambian las reservas y dejan recuperar a la comunidad', () => {
  const contact = apply(ready, 'explore');
  const depleted = { ...contact, camps: [{ ...camp, population: 3, shortage: 4, stock: { food: 20, wood: 5, copper: 0 } }] };
  assert.match(reason(depleted, 'declare'), /capacidad/);
  const war = apply(contact, 'declare');
  assert.equal(current(war).status, 'En guerra');
  assert.match(reason(war, 'trade'), /pacífica/);
  assert.throws(() => apply(war, 'attack'), /expedición/);
  const deployed = planContact({...war, hour:0, missions:[]}, world, camp.id, community.id, 'attack');
  const attack = resolveMissions({...deployed, hour:deployed.missions[0].complete}, world);
  assert.equal(attack.missions.length, 0);
  assert.equal(attack.camps[0].stock.copper, war.camps[0].stock.copper);
  assert.equal(attack.camps[0].stock.wood, war.camps[0].stock.wood - 2);
  assert.ok(state(attack).guard < state(war).guard);
  assert.ok(state(attack).strain > 0);
  const defending = apply(tick(attack), 'defend');
  assert.equal(state(defending).defenses, 1);
  // The guard spends two days reinforcing before it can raid again.
  const losses = tick(tick(tick(tick(attack))));
  const reduced = tick(tick(tick(defending)));
  assert.ok(reduced.camps[0].stock.food > losses.camps[0].stock.food);
  const peace = apply(reduced, 'peace');
  assert.equal(current(peace).status, 'Tregua');
  assert.match(reason(peace, 'declare'), /neutral/);
  const recovered = tick(tick(tick(peace)));
  assert.equal(current(recovered).status, 'Neutral');
  assert.equal(state(recovered).strain, 0);
  assert.equal(state(recovered).defenses, 0);
  assert.equal(state(recovered).guard, state(contact).guard);
  assert.equal(recovered.camps[0].stock.food, peace.camps[0].stock.food);
  assert.ok(recovered.events.some(event => event.includes('Concluyó la tregua')));
});

test('se restauran relaciones y se rechazan estados incompatibles', () => {
  const war = apply(apply(ready, 'explore'), 'declare');
  const raw = JSON.parse(JSON.stringify(war.politics));
  assert.deepEqual(restorePolitics(raw, world, war.camps, war.turn), war.politics);
  assert.throws(() => restorePolitics(raw, world, [], war.turn), /no son válidas/);
  raw[community.id].guard = -1;
  assert.throws(() => restorePolitics(raw, world, war.camps, war.turn), /no son válidas/);
  const peace = apply(war, 'peace');
  assert.deepEqual(restorePolitics(peace.politics, world), peace.politics);
  assert.throws(() => restorePolitics(peace.politics, world, peace.camps, peace.turn + 3), /no son válidas/);
});

test('el terreno de la aproximación y la guardia pueden cambiar el resultado de las rondas', () => {
  const flat = { biome: 'Llanura', river: false, elevation: 20 };
  const entry = { ...flat, river: true };
  const difficult = { ...flat, biome: 'Bosque', elevation: 36 };
  assert.equal(raidTerrain({ cells: [flat, flat] }, 1, 0), 0);
  assert.equal(raidTerrain({ cells: [entry, difficult] }, 1, 0), 3);
  const result = battle => {
    while (!battle.outcome) battle = raidRound(battle);
    return battle;
  };
  assert.equal(result(initialBattle(8, 0, 0)).outcome, 'victory');
  assert.equal(result(initialBattle(8, 3, 0)).outcome, 'retreat');
  assert.equal(result(initialBattle(12, 0, 0)).outcome, 'retreat');
});

test('las heridas y la retirada no eliminan supervivientes y las rondas cerradas se rechazan', () => {
  const first = raidRound(initialBattle(12, 3, 0));
  assert.equal(first.fallen, 1);
  assert.equal(first.wounded, 1);
  assert.equal(raidPeople - first.fallen, 3);
  assert.equal(raidPeople - first.fallen - first.wounded, 2);
  const last = raidRound(first);
  assert.equal(last.outcome, 'retreat');
  assert.ok(raidPeople - last.fallen > 0);
  assert.throws(() => raidRound(last), /ya terminó/);
});

test('la formación de lanzas evita una sola herida por encuentro', () => {
  const first = raidRound(initialBattle(11,0,0,true));
  assert.equal(first.wounded,0);
  assert.equal(first.protected,true);
  assert.equal(raidRound(first).wounded,1);
});

test('la guardia reduce el hostigamiento cuando está abastecida', () => {
  const war = apply(apply(ready, 'explore'),'declare');
  const losses = watch => {
    const result = tick(tick({...war,camps:war.camps.map(c=>({...c,watch}))}));
    return war.camps[0].stock.food - result.camps[0].stock.food;
  };
  assert.equal(losses(4),losses(0)-2);
});

test('la comunidad invierte madera en refuerzos después de una incursión y tarda dos días', () => {
  const war = apply(apply(ready,'explore'),'declare');
  const alert = {...war,politics:{[community.id]:{...state(war),lastRaid:{turn:war.turn,message:'Incursión'}}}};
  const first = tick(alert);
  assert.equal(state(first).stock.wood,state(tick(war)).stock.wood-4);
  assert.equal(state(first).fortifying,true);
  assert.equal(state(first).fortification ?? 0,0);
  const completed = tick(first);
  assert.equal(state(completed).fortification,1);
  assert.equal(state(completed).fortifying,false);
  const engaged = tick({...first,missions:[{to:community.id,stage:'battle'}]});
  assert.equal(state(engaged).fortifying,true);
  assert.equal(state(engaged).fortification ?? 0,0);
  const start = initialBattle(8,0,0);
  assert.equal(raidRound(start).margin-raidRound({...start,fortification:1}).margin,1);
  assert.throws(()=>restorePolitics({[community.id]:{...state(completed),fortification:5}},world));
});

test('Paz prolongada · ocho raciones entregadas por diez días de tregua', () => {
  const war = apply(apply(ready, 'explore'), 'declare');
  const peace = apply(war, 'longPeace');
  assert.equal(peace.camps[0].stock.food, war.camps[0].stock.food - 8);
  assert.equal(state(peace).stock.food, state(war).stock.food + 8);
  assert.deepEqual(restorePolitics(peace.politics, world, peace.camps, peace.turn), peace.politics);
  assert.throws(() => apply(peace, 'longPeace'));
  let next = peace;
  for (let day=1;day<=10;day++) {
    next = tick(next);
    assert.equal(state(next).stance, day===10 ? 'neutral' : 'truce');
  }
});

test('Reparaciones en tránsito · el vecino recibe la oferta al concluir la negociación', () => {
  const war = apply(apply(ready, 'explore'), 'declare');
  let game = planContact({...war, hour:0, missions:[]}, world, camp.id, community.id, 'longPeace');
  assert.equal(game.missions[0].cargo.food,8);
  assert.deepEqual(restoreMissions(structuredClone(game.missions), game, world),game.missions);
  const due = () => resolveMissions({...game,hour:game.missions[0].due},world);
  game = due();
  assert.equal(state(game).stance,'war');
  assert.equal(state(game).stock.food,state(war).stock.food);
  game = due();
  assert.equal(state(game).stance,'truce');
  assert.equal(state(game).stock.food,state(war).stock.food+8);
  assert.equal(game.missions[0].cargo.food,0);
  game = due();
  assert.equal(game.camps[0].population,camp.population);
});
