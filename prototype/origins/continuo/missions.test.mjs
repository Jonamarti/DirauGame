import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createGame, recommendedSite } from './game.mjs';
import { contactQuote, foundationQuote, planContact, planFoundation, planScout, resolveMissions, restoreMissions, retreatRaid } from './missions.mjs';
import { interact, neighbors, raidRoundHours, raidRounds } from './politics.mjs';
import { generate } from './terrain.mjs';
import { initialFamilies, mergeFamilies, splitFamilies } from './demography.mjs';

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
  assert.match(shortage.reason, /2 adultos disponibles.*alimento.*1 madera/);
  const queued = planContact(starting, world, site, target.id, 'attack');
  const [expedition] = queued.missions;
  assert.equal(queued.camps[0].population, 20);
  assert.deepEqual(queued.camps[0].stock, { food: 12 - quote.requirements.food, wood: 6, copper: 0 });
  assert.equal(queued.politics[target.id], undefined);
  assert.equal(tick(queued, expedition.due - 1).politics[target.id], undefined);
  const arrived = tick(queued, expedition.due);
  assert.equal(arrived.politics[target.id].stance, 'war');
  const [battle] = arrived.missions;
  assert.equal(battle.stage, 'battle');
  assert.equal(battle.battle.round, 0);
  assert.equal(battle.due, expedition.due + raidRoundHours);
  assert.equal(expedition.complete, expedition.due + raidRounds * raidRoundHours + expedition.travel);
  assert.deepEqual(arrived.camps[0].stock, queued.camps[0].stock);
  assert.deepEqual(battle.cargo, { food: 0, wood: 0, copper: 0 });
  assert.deepEqual(restoreMissions(arrived.missions, arrived, world), arrived.missions);
  const advanced = tick(arrived, battle.due);
  assert.equal(advanced.missions[0].battle.round, 1);
  assert.ok(advanced.missions[0].battle.morale < battle.battle.morale);
  const restored = restoreMissions(JSON.parse(JSON.stringify(advanced.missions)), advanced, world);
  assert.deepEqual(restored, advanced.missions);
  const tampered = [{ ...restored[0], battle: { ...restored[0].battle, morale: 100 } }];
  assert.throws(() => restoreMissions(tampered, advanced, world), /misiones/);
  const returning = tick(advanced, expedition.complete - expedition.travel);
  if (returning.missions.length) assert.equal(returning.missions[0].stage, 'return');
  const finished = tick(advanced, expedition.complete);
  assert.deepEqual(finished, tick({ ...advanced, missions: restored }, expedition.complete));
  assert.equal(finished.missions.length, 0);
  assert.equal(finished.camps[0].stock.wood, 6);
  assert.equal(finished.camps[0].stock.copper, 0);
  assert.equal(finished.events.filter(message => message.includes('regreso al campamento')).length, 1);
  assert.ok(finished.politics[target.id].lastRaid);
  assert.equal(tick(finished, expedition.complete + 1).politics[target.id].lastRaid, finished.politics[target.id].lastRaid);
});

test('la retirada durante el encuentro conserva a los supervivientes y no vuelve a gastar ni combatir', () => {
  const target = neighbors(stocked, world, site).find(entry => !contactQuote(stocked, world, site, entry.id, 'attack').reason);
  const queued = planContact(stocked, world, site, target.id, 'attack');
  const [travel] = queued.missions;
  assert.throws(() => retreatRaid(queued, world, target.id), /encuentro activo/);
  const engaged = tick(queued, travel.due + raidRoundHours);
  assert.equal(engaged.missions[0].stage, 'battle');
  const withdrawn = retreatRaid(engaged, world, target.id);
  const [returning] = withdrawn.missions;
  assert.equal(returning.stage, 'return');
  assert.equal(returning.start, engaged.hour);
  assert.equal(returning.due, engaged.hour + travel.travel);
  assert.equal(returning.battle.outcome, 'withdrawn');
  assert.equal(returning.battle.round, 1);
  assert.deepEqual(restoreMissions(withdrawn.missions, withdrawn, world), withdrawn.missions);
  assert.throws(() => retreatRaid(withdrawn, world, target.id), /encuentro activo/);
  const finished = tick(withdrawn, returning.due);
  assert.equal(finished.camps[0].population, stocked.camps[0].population - returning.battle.fallen);
  assert.deepEqual(finished.camps[0].stock, queued.camps[0].stock);
  assert.equal(finished.politics[target.id].lastRaid, withdrawn.politics[target.id].lastRaid);
});

test('una orden guardada previa conserva el viaje y se migra a las rondas', () => {
  const target = neighbors(stocked, world, site).find(entry => !contactQuote(stocked, world, site, entry.id, 'attack').reason);
  const queued = planContact(stocked, world, site, target.id, 'attack');
  const [travel] = queued.missions;
  assert.deepEqual(restoreMissions([{ ...travel, complete: travel.due + travel.travel }], queued, world), queued.missions);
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

test('el asalto se ejecuta una sola vez en la ronda elegida y se reproduce al cargar', async () => {
  const {orderCharge} = await import('./missions.mjs');
  const target = neighbors(stocked, world, site).find(n => !contactQuote(stocked, world, site, n.id, 'attack').reason);
  const queued = planContact(stocked, world, site, target.id, 'attack');
  assert.throws(() => orderCharge(queued, target.id), /combate/);
  const entered = tick(queued, queued.missions[0].due);
  const ordered = orderCharge(entered, target.id);
  assert.deepEqual(restoreMissions(ordered.missions, ordered, world), ordered.missions);
  const due = ordered.missions[0].due;
  const normal = tick(entered, due).missions[0].battle;
  const after = tick(ordered, due);
  const battle = after.missions[0].battle;
  assert.equal(battle.margin, normal.margin + 2);
  assert.ok(battle.morale < normal.morale);
  assert.throws(() => orderCharge(after, target.id));
  assert.deepEqual(restoreMissions(after.missions, after, world), after.missions);
  const forged = structuredClone(after.missions);
  forged[0].battle.chargeRound = null;
  assert.throws(() => restoreMissions(forged, after, world));
});

test('el equipo de cobre requiere metalurgia y viaja con la milicia hasta consumirse', () => {
  const id = neighbors(stocked, world, site).find(n => !contactQuote(stocked, world, site, n.id, 'attack').reason).id;
  const equipped = {...stocked,tech:['tools','copperwork']};
  const send = g => planContact(g,world,site,id,'attack',true);
  assert.throws(()=>send(stocked), /metalurgia/);
  assert.throws(()=>send({...equipped,camps:equipped.camps.map(c=>({...c,stock:{...c.stock,copper:0}}))}), /1 cobre/);
  const deployed = send(equipped);
  assert.equal(deployed.camps[0].stock.copper,7);
  assert.equal(deployed.missions[0].cargo.copper,1);
  assert.deepEqual(restoreMissions(deployed.missions,deployed,world),deployed.missions);
  const arrived = tick(deployed,deployed.missions[0].due);
  assert.equal(arrived.missions[0].battle.preparation,2);
  assert.equal(arrived.missions[0].cargo.copper,0);
  const back = tick(retreatRaid(arrived,world,id),deployed.missions[0].complete);
  assert.equal(back.camps[0].stock.copper,7);
  const plain = planContact(equipped,world,site,id,'attack');
  assert.equal(plain.camps[0].stock.copper,8);
  assert.equal(tick(plain,plain.missions[0].due).missions[0].battle.preparation,1);
});

test('la milicia conserva la técnica y los materiales de salida, incluso al recargar', () => {
  const id = neighbors(stocked,world,site).find(n=>!contactQuote(stocked,world,site,n.id,'attack').reason).id;
  const tech = ['tools','fire','copperwork','kilns','spears','carpentry','archery','bronze','iron','steel'];
  for (const [level,cost,pressure] of [[8,0,3],[9,2,4],[10,3,5]]) {
    const base = {...stocked,tech:tech.slice(0,level)};
    const camp = base.camps[0];
    const deployed = planContact({...base,camps:[{...camp, stock:{...camp.stock, bronzeGear:1}}]},world,site,id,'attack',true);
    if (level === 8) {
      assert.throws(()=>planContact(base,world,site,id,'attack',true), /equipo de bronce/);
      assert.equal(deployed.camps[0].stock.bronzeGear,0);
      assert.equal(deployed.ledger.at(-1).good,'bronzeGear');
      const [m] = deployed.missions;
      assert.equal(m.cargo.bronzeGear,1);
      assert.deepEqual(restoreMissions([m],deployed,world),[m]);
      const legacy = {...m,cargo:{food:2,wood:2,copper:1}};
      assert.deepEqual(restoreMissions([legacy],deployed,world),[legacy]);
      assert.throws(()=>restoreMissions([{...m,cargo:{...m.cargo,copper:1}}],deployed,world));
    }
    assert.equal(deployed.missions[0].cargo.copper,cost);
    const arrived = tick({...deployed,tech},deployed.missions[0].due);
    const [mission] = arrived.missions;
    assert.equal(mission.battle.preparation,pressure);
    assert.equal(mission.battle.enemyMorale,57);
    assert.deepEqual(restoreMissions(arrived.missions,arrived,world),arrived.missions);
    assert.throws(()=>restoreMissions([{...mission,kit:'invalid'}],arrived,world));
  }
});

function newCampaign() {
  const opening = planFoundation({...start, pace:2}, world, site);
  const [expedition] = opening.missions;
  assert.deepEqual(expedition.families, initialFamilies(40));
  assert.deepEqual(restoreMissions(opening.missions, opening, world), opening.missions);
  const settled = tick(opening, expedition.complete);
  assert.deepEqual(settled.camps[0].families, expedition.families);
  return {...settled, camps:[{...settled.camps[0], stock:{food:50, wood:30, copper:8}}]};
}

test('Cohortes · la fundación distribuye por adultos, sin contar menores ni renovar los cupos', () => {
  const game = newCampaign();
  const camp = game.camps[0];
  camp.population += 8;
  camp.children = Array(8).fill(100);
  camp.families = [{days:140, limit:3, born:2, count:20}];
  const second = world.cells.find(({id}) => Math.abs(id - site) < 10 && !foundationQuote(game, world, id).reason);
  const sent = planFoundation(game, world, second.id, 'Alba', 12);
  assert.deepEqual(sent.camps[0].families, [{days:140, limit:3, born:2, count:14}]);
  assert.deepEqual(sent.missions[0].families, [{days:140, limit:3, born:2, count:6}]);
  const settled = tick(sent, sent.missions[0].complete);
  assert.deepEqual(settled.camps[1].families, sent.missions[0].families);
  assert.deepEqual(mergeFamilies(...settled.camps.map(c => c.families)), camp.families);
});

test('Cohortes · exploración y delegación devuelven sus grupos una sola vez', () => {
  const game = newCampaign();
  const neighbor = neighbors(game, world, site).find(entry => !contactQuote(game, world, site, entry.id, 'explore').reason);
  for (const sent of [planScout(game, world, neighbor.id, 7), planContact(game, world, site, neighbor.id, 'explore')]) {
    const [mission] = sent.missions;
    const {stay, move} = splitFamilies(game.camps[0].families, 2, 40);
    assert.deepEqual(mission.families, move);
    assert.deepEqual(sent.camps[0].families, stay);
    for (const families of [undefined, [{days:30, limit:2, born:0, count:3}]]) {
      assert.throws(() => restoreMissions([{...mission, families}], sent, world));
    }
    const restored = restoreMissions(structuredClone(sent.missions), sent, world);
    const home = tick({...sent, missions:restored}, mission.complete);
    assert.deepEqual(home.camps[0].families, mergeFamilies(stay, move));
    assert.deepEqual(tick(home, mission.complete + 1).camps, home.camps);
  }
  assert.throws(() => restoreMissions([{...first, families:[]}], newcomers, world));
});

test('Cohortes · en la retirada regresan las heridas y se descuentan las bajas', () => {
  const game = newCampaign();
  game.camps[0].families = [{days:140, limit:3, born:2, count:40}];
  const sent = planContact(game, world, site, 13347, 'attack');
  const [mission] = sent.missions;
  const retreat = tick(sent, mission.complete - mission.travel);
  const [party] = retreat.missions;
  assert.equal(party.stage, 'return');
  assert.equal(party.battle.fallen, 1);
  assert.equal(party.battle.wounded, 3);
  assert.deepEqual(party.families, [{days:140, limit:3, born:2, count:3}]);
  assert.deepEqual(restoreMissions(retreat.missions, retreat, world), retreat.missions);
  const home = tick(retreat, party.due);
  assert.deepEqual(home.camps[0].families, [{days:140, limit:3, born:2, count:39}]);
});

test('Mayores · se reparten entre adultos sin duplicar grupos y regresan tras explorar', () => {
  const game = newCampaign();
  game.camps[0].elders = 20;
  const target = neighbors(game, world, site)[0].id;
  const sent = planScout(game, world, target, 8);
  const [mission] = sent.missions;
  assert.equal(sent.camps[0].elders, 19);
  assert.equal(mission.elders, 1);
  assert.throws(() => restoreMissions([{...mission, elders:2}], sent, world), /mayores/);
  const returned = tick(sent, mission.complete);
  assert.equal(returned.camps[0].elders, 20);
  assert.equal(returned.camps[0].population, 40);
});
