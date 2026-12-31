import test from 'node:test';
import assert from 'node:assert/strict';
import {
  adultPopulation, campFoodNeed, demographicOutlook, growCamp, populationOutlook, setFamilyAid,
  setFamilyModeration, validateDemography, initialFamilies, splitFamilies, mergeFamilies, validateFamilies, householdSummary,
} from './demography.mjs';
import {createGame, foundCamp, saveGame, restoreGame, advanceTurn} from './game.mjs';
import {mountPopulation} from './population-ui.mjs';

const world = {seed:'aid',width:1,height:1,cells:[{id:0,x:0,y:0,region:0,food:100,water:100,wood:50,copper:0,biome:'Llanura'}]};
const village = {population:20, capacity:100, name:'Vega', stock:{food:100}, shortage:0};
function run(camp, days) {
  for (let i=0;i<days;i++) camp=growCamp(camp,[],0);
  return camp;
}

test('la población aporta fracciones diarias y el primer nacimiento depende del censo',()=>{
  for (const [population, days] of [[20,457],[40,229],[80,115]]) {
    const start = {...village,population};
    assert.equal(demographicOutlook(start).days, days);
    const before = run(start,days-1);
    assert.equal(before.population,population);
    assert.equal(run(before,1).population,population+1);
  }
  const near = {...village,birthProgress:364999};
  for (const blocked of [{shortage:1},{stock:{food:9}},{capacity:20},{population:1}]) {
    assert.deepEqual(run({...near,...blocked},31),{...near,...blocked});
  }
  assert.equal(growCamp(near,[],80).population,20);
});

test('la ayuda llega a los nacimientos 270 días después y conserva el gasto ya comprometido',()=>{
  const aided = {...village,familyAid:true};
  const paid=run(aided,270);
  assert.equal(paid.stock.food,82);
  assert.equal(paid.birthProgress,run(village,270).birthProgress);
  const stopped=run({...paid,familyAid:false},1);
  assert.equal(stopped.birthProgress-paid.birthProgress,1000);
  assert.equal(stopped.stock.food,82);
  const days=demographicOutlook(aided).days;
  assert.equal(days,419);
  assert.equal(run(aided,days-1).population,20);
  assert.equal(run(aided,days).population,21);
  const low=run({...aided,stock:{food:10}},1);
  assert.equal(low.stock.food,10);
  assert.equal(low.birthProgress,800);
});

test('el gasto de natalidad queda en el libro y el guardado conserva el avance',()=>{
  const game=foundCamp(createGame(world.seed),world,0);
  game.camps[0].population=20;
  const first=advanceTurn(setFamilyAid(game,0,true),world);
  assert.equal(first.ledger.find(e=>e.label==='Ayuda a la natalidad').delta,-2);
  const restored=restoreGame(saveGame(first),world);
  assert.deepEqual(advanceTurn(restored,world).camps,advanceTurn(first,world).camps);
  for(const field of [{birthProgress:365000},{aidDays:30},{familyAid:'yes'},{aidHistory:'10a'}]){
    assert.throws(()=>restoreGame(saveGame({...first,camps:[{...first.camps[0],...field}]}),world));
  }
});

test('los menores consumen y ocupan vivienda sin producir hasta cumplir 16 años', () => {
  const newborn = run({...village,birthProgress:364999},1);
  assert.equal(adultPopulation(newborn),20);
  assert.equal(campFoodNeed(newborn),6);
  const full = {...newborn,capacity:21};
  const eve = run(full,16*365-1);
  assert.equal(adultPopulation(eve),20);
  assert.equal(adultPopulation(run(eve,1)),21);
  for (const children of [[0],[5841],[1.5],Array(22).fill(1),'3']) {
    assert.throws(()=>validateDemography({...full,children}));
  }
});

test('la moderación voluntaria es gratuita, se difiere y conserva los efectos comprometidos al suspenderla', () => {
  const camp = { ...village, id: 8, familyAid: true };
  const game = { camps: [camp], events: [] };
  const enacted = setFamilyModeration(game, 8, true);
  assert.equal(enacted.camps[0].familyAid, false);
  assert.equal(setFamilyModeration(enacted, 8, true), enacted);
  assert.equal(setFamilyAid(enacted, 8, true).camps[0].familyModeration, false);
  assert.deepEqual(demographicOutlook(enacted.camps[0]).nextPolicyChange, { days: 271, rate: 30 });
  const queued = run(enacted.camps[0], 270);
  assert.equal(queued.stock.food, camp.stock.food);
  assert.equal(queued.birthProgress, run(village, 270).birthProgress);
  const stopped = setFamilyModeration({ ...enacted, camps: [queued] }, 8, false);
  assert.equal(run(stopped.camps[0], 1).birthProgress - queued.birthProgress, 600);
  assert.equal(demographicOutlook(run(stopped.camps[0], 270)).rate, 40);
  assert.throws(() => setFamilyModeration(game, 9, true), /no es válida/);
});

test('el pronóstico distingue saldo local, reserva y déficit según cuándo llegan las provisiones', () => {
  const camp = { ...village, stock: { food: 4 } };
  const projected = populationOutlook(camp, { dailyFood: 4 });
  assert.equal(projected.localBalance, -1);
  assert.equal(projected.reserveRisk, 1);
  assert.deepEqual(projected.deficit, { day: 5, amount: 1 });
  const early = populationOutlook(camp, { dailyFood: 4, deliveries: [{ day: 5, quantity: 36 }] });
  assert.equal(early.deficit, null);
  assert.equal(early.arriving, 36);
  assert.equal(early.foodAtHorizon, 10);
  const midnight = populationOutlook(camp, { dailyFood: 4, deliveries: [{ day: 5, quantity: 36, afterRations: true }] });
  assert.deepEqual(midnight.deficit, { day: 5, amount: 1 });
  assert.equal(midnight.foodAtHorizon, 11);
  assert.equal(demographicOutlook(village, 80).freeHousing, 0);
  assert.equal(demographicOutlook({ ...village, children: Array(19).fill(1) }).days, null);
});

test('el guardado conserva la política diferida y rechaza historiales incompatibles', () => {
  const fresh = foundCamp(createGame(world.seed), world, 0);
  const enabled = run({ ...fresh.camps[0], population: 20, familyModeration: true }, 12);
  const game = { ...fresh, camps: [enabled] };
  const restored = restoreGame(saveGame(game), world);
  assert.deepEqual(restored.camps, game.camps);
  assert.deepEqual(advanceTurn(restored, world).camps, advanceTurn(game, world).camps);
  for (const invalid of [
    { familyModeration: 'sí' }, { familyAid: true }, { moderationHistory: '2' },
    { moderationHistory: '1'.repeat(271) }, { aidHistory: '1' },
  ]) assert.throws(() => validateDemography({ ...enabled, ...invalid }));
});

test('la tarjeta de población aplica el control delegado y muestra el cambio previsto', () => {
  let game = foundCamp(createGame(world.seed), world, 0);
  let onChange;
  let focused = false;
  const root = {
    addEventListener(type, handler) {
      assert.equal(type, 'change');
      onChange = handler;
    },
    querySelector(selector) {
      assert.equal(selector, '[data-moderation="0"]');
      return { focus() { focused = true; } };
    },
  };
  const render = mountPopulation(root, command => game = command());
  assert.match(render(game, world, game.camps[0]), /saldo local/);
  const box = { checked: true, dataset: { moderation: '0' } };
  onChange({ target: { closest() { return box; } } });
  assert.equal(game.camps[0].familyModeration, true);
  assert.equal(focused, true);
  assert.match(render(game, world, game.camps[0]), /data-moderation="0" checked/);
  assert.match(render(game, world, game.camps[0]), /30 por mil al año en 271 días/);
});

test('Capacidad recurrente · excluye existencias y descuenta las plazas de regreso', async () => {
  const { carryingCapacity } = await import('./demography.mjs');
  const camp = {population:10,capacity:16,stock:{food:1000}};
  assert.deepEqual(carryingCapacity(camp, [2,3], 1),
    {food:8,housing:16,margin:-3,limit:'alimento'});
  assert.equal(carryingCapacity(camp,[6],2).margin,4);
  assert.equal(carryingCapacity(camp,[4],0).limit,'vivienda y alimento');
});

test('Cohortes · balance a 10, 20, 50 y 100 años con raciones constantes o escasez', () => {
  for (const food of [0,100]) {
    let camp = {population:24,capacity:60,stock:{food},shortage:food ? 0 : 6};
    let births = 0;
    for (let day=1; day<=36500; day++) {
      camp = growCamp(camp, []);
      births += (camp.children ?? []).filter(days=>days===16*365).length;
      if ([3650,7300,18250,36500].includes(day)) {
        assert.equal(camp.population,24+births);
        assert.equal(food ? camp.population > 24 : camp.population === 24,true);
        assert.ok(camp.population<=60);
      }
    }
  }
});

test('Ritmo nuevo · cada diez adultos aportan un nacimiento anual aunque se repartan', () => {
  for (const [population, days] of [[10,365],[24,153],[40,92]]) {
    const site = {...village, baseHousing:48, capacity:48, population, families:initialFamilies(population)};
    assert.equal(demographicOutlook(site).days,days);
    assert.equal(run(site, days-1).population,population);
    assert.equal(run(site, days).population,population+1);
    assert.equal(run(site,365).population,population+Math.floor(population/10));
  }
});

test('Cohortes · admite los límites y rechaza edades, hijos y censos imposibles', () => {
  const oldest = { days: 1, limit: 1, born: 0, count: 1 };
  const youngest = { days: 27 * 365, limit: 10, born: 10, count: 1 };
  validateFamilies([oldest, youngest], 10);
  for (const change of [
    { days: 0 }, { days: 27 * 365 + 1 }, { days: 2.5 },
    { limit: -1 }, { limit: 0 }, { limit: 11 }, { limit: 1.5 },
    { born: -1 }, { born: 2 }, { born: 0.5, limit: 2 },
    { count: 0 }, { count: 11 }, { count: 1.5 },
  ]) assert.throws(() => validateFamilies([{ ...oldest, ...change }], 10));
  assert.throws(() => validateFamilies([oldest, youngest], 1));
  assert.throws(() => validateFamilies([null], 10));
});

test('Cohortes · el último hijo agota el cupo y el grupo permanece hasta el final de su edad fértil', () => {
  const camp = { ...village, baseHousing: 48, birthProgress: 364999,
    families: [{ days: 4, limit: 5, born: 4, count: 1 }] };
  const first = run(camp, 1);
  assert.equal(first.population, camp.population + 1);
  assert.deepEqual(first.families, [{ days: 3, limit: 5, born: 5, count: 1 }]);
  const eve = run({ ...first, birthProgress: 364999 }, 2);
  assert.equal(eve.population, first.population);
  assert.deepEqual(eve.families, [{ days: 1, limit: 5, born: 5, count: 1 }]);
  assert.deepEqual(run(eve, 1).families, []);
  assert.equal(run(eve, 30).population, first.population);
  assert.deepEqual(run({ ...camp, shortage: 1 }, 4).families, []);
});

test('Cohortes · dividir y reunir conserva edad, cupos, hijos y mujeres sin mutar el origen', () => {
  const groups = [
    { days: 30, limit: 1, born: 0, count: 2 },
    { days: 365, limit: 3, born: 2, count: 6 },
    { days: 730, limit: 3, born: 3, count: 4 },
  ];
  const original = structuredClone(groups);
  const ordered = list => [...list].sort((a, b) => a.days - b.days);
  for (let people = 0; people <= 24; people++) {
    const { stay, move } = splitFamilies(groups, people, 24);
    validateFamilies(stay, 24 - people);
    validateFamilies(move, people);
    if (people === 12) assert.equal(move.reduce((sum, group) => sum + group.count, 0), 6);
    assert.deepEqual(ordered(mergeFamilies(stay, move)), original);
    assert.deepEqual(groups, original);
  }
});

test('Cohortes · la entrada al trabajo a los 16 precede dos años a la edad fértil', () => {
  const camp = { ...village, baseHousing: 48, birthProgress: 364999, families: [], children: [1, 1] };
  const working = run(camp, 1);
  assert.equal(adultPopulation(working), camp.population);
  assert.equal(working.families.length, 1);
  assert.equal(working.families[0].days, 27 * 365);
  const fertile = run(working, 2 * 365);
  assert.equal(fertile.population, camp.population);
  assert.equal(demographicOutlook(fertile).days, 1);
  assert.equal(run(fertile, 1).population, camp.population + 1);
  validateDemography(fertile);
  assert.throws(() => validateDemography({ ...fertile, adultCycle: 20 }));
  assert.throws(() => validateDemography({ ...fertile, baseHousing: undefined }));
});

test('Densidad urbana · cuenta celdas distintas y mantiene la tasa alta en aldeas', () => {
  const town = { ...village, id:1, population:96, capacity:120, baseHousing:48, families:initialFamilies(96) };
  assert.deepEqual(initialFamilies(40).map(g => g.limit).sort((a,b) => a-b), [1,2,3,4,5,6,7,8,9,10]);
  assert.deepEqual(householdSummary(town), {
    households:24, elders:0, deaths:0, densityPercent:75, eligibleWomen:48,
  });
  assert.equal(demographicOutlook({...town, buildingCells:[1,1]}).rate, 150);
  assert.equal(demographicOutlook({...town, buildingCells:[1,2]}).rate, 200);
  assert.equal(demographicOutlook({...town, population:64}).rate, 176);
  assert.equal(demographicOutlook({...town, population:120}).rate, 140);
});

test('Vejez · una reserva de trabajo aplaza el fallecimiento hasta liberar un adulto', () => {
  const camp = {...village, population:4, baseHousing:48, elders:1, mortality:3649, families:[]};
  const held = growCamp(camp, [], 0, 4);
  assert.equal(held.deaths, 0);
  assert.equal(held.population, 4);
  const events = [];
  const released = growCamp(held, events, 0, 3);
  assert.equal(released.population, 3);
  assert.equal(released.elders, 0);
  assert.equal(released.deaths, 1);
  assert.match(events[0], /vejez/);
  validateDemography(released);
  for (const patch of [{elders:5}, {elders:null}, {aging:32*365}, {mortality:3650},
    {deaths:-1}, {elders:3, families:initialFamilies(4)}]) {
    assert.throws(() => validateDemography({...camp, ...patch}));
  }
});

test('Cien años · población conciliada y relevo generacional con provisiones constantes', () => {
  for (const capacity of [48,300]) {
    let camp = {...village, population:40, capacity, baseHousing:48, stock:{food:1000}, families:initialFamilies(40)};
    let births = 0;
    for (let day=1; day<=36500; day++) {
      camp = growCamp(camp, []);
      births += (camp.children ?? []).filter(days => days === 16*365).length;
      assert.equal(camp.population, 40 + births - camp.deaths);
      assert.ok(camp.population <= capacity);
      if (day % 365 === 0) validateDemography(camp);
      if ([3650,7300,18250,36500].includes(day)) {
        const restored = JSON.parse(JSON.stringify(camp));
        assert.deepEqual(growCamp(restored, []), growCamp(camp, []));
        assert.ok(camp.elders > 0 && camp.deaths > 0);
        assert.ok(householdSummary(camp).eligibleWomen > 0 && camp.children.length > 0);
      }
    }
    assert.ok(camp.population >= 40 && camp.deaths > 40);
  }
});
