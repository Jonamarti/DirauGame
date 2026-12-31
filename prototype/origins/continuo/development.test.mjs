import assert from 'node:assert/strict';
import test from 'node:test';
import {
  advanceDevelopment, build, canStudy, developmentOptions, eraName, plotSummary, prerequisites,
  productionBonuses, research, researchPhase, restoreDevelopment, studyDays, studyExperience, technologies, TECHNOLOGIES, urbanOwner,
} from './development.mjs';

const world = { cells: [{ food: 80, wood: 80, copper: 80 }] };
function settlement() {
  const camp = {
    id: 0, name: 'Alba', population: 24, capacity: 24, shortage: 0,
    buildings: [], construction: null, stock: { wood: 100, food: 100, copper: 20 },
  };
  return { version: 3, camps: [camp], tech: [], study: null, events: [] };
}

test('el atlas muestra todos los saberes y solo los edificios desbloqueados', () => {
  const game = settlement();
  const options = developmentOptions(game, world, 0);
  assert.deepEqual(options.buildings.map(({ key }) => key), ['housing']);
  assert.deepEqual(options.technologies.slice(0, 6).map(({ key, requires }) => [key, requires]), [
    ['tools', null], ['fire', null], ['sowing', 'tools'], ['rotation', 'sowing'],
    ['roads', 'tools'], ['copperwork', 'tools'],
  ]);
  assert.equal(options.technologies.length, 15);
  assert.throws(() => build(game, world, 0, 'woodshed'), /Requiere Herramientas/);
  const known = developmentOptions({ ...game, tech: ['tools'] }, world, 0);
  assert(known.buildings.some(({ key }) => key === 'woodshed'));
});

test('el grafo tiene referencias válidas y ninguna dependencia circular', () => {
  const keys = Object.keys(TECHNOLOGIES);
  function visit(key, path) {
    assert(!path.includes(key), `Ciclo en ${[...path, key].join(' → ')}`);
    assert(keys.includes(key), `Tecnología desconocida: ${key}`);
    for (const dependency of prerequisites(key)) visit(dependency, [...path, key]);
  }
  for (const key of keys) visit(key, []);
  assert.equal(canStudy('desconocida', keys), false);
  assert.deepEqual(prerequisites('iron'), ['bronze', 'carpentry', 'kilns', 'copperwork']);
});

test('la investigación acepta rutas completas y el guardado exige que precedan al conocimiento', () => {
  const initial = settlement();
  const legacy = ['tools', 'fire', 'sowing', 'rotation', 'roads', 'copperwork'];
  assert.deepEqual(restoreDevelopment({ ...initial, tech: legacy }, initial.camps, world).tech, legacy);
  const alternative = { ...initial, tech: ['tools', 'fire', 'copperwork', 'carpentry', 'kilns'] };
  assert.equal(canStudy('iron', ['bronze']), true);
  assert.equal(canStudy('iron', alternative.tech), true);
  assert.equal(canStudy('iron', [...alternative.tech].filter((key) => key !== 'kilns')), false);
  const blocked = { ...alternative, tech: alternative.tech.filter((key) => key !== 'kilns') };
  assert.throws(() => research(blocked, world, 0, 'iron'), /Requiere Bronce o Carpintería, Hornos y Cobre trabajado/);
  assert.equal(blocked.camps[0].stock.copper, 20);
  let started = research(alternative, world, 0, 'iron');
  assert.equal(started.camps[0].stock.copper, 12);
  assert.deepEqual(restoreDevelopment(started, started.camps, world).study, started.study);
  assert.throws(() => restoreDevelopment({ ...blocked, study: started.study }, started.camps, world), /investigación no válida/);
  assert.equal(eraName([]), 'Edad de Piedra');
  assert.equal(eraName(started.tech), 'Edad de Piedra');
  while (started.study) started = advanceDevelopment(started, []);
  assert.equal(eraName(started.tech), 'Edad del Hierro');
  assert.deepEqual(restoreDevelopment(started, started.camps, world).tech, started.tech);
  assert.throws(() => restoreDevelopment({ ...started, tech: ['iron', ...alternative.tech] }, started.camps, world), /conocimientos no válidos/);
  assert.equal(eraName(['sowing']), 'Piedra · agricultura temprana');
  assert.equal(eraName(['bronze']), 'Edad del Bronce');
  assert.equal(eraName(['iron', 'steel']), 'Edad del Acero');
});

test('las técnicas productivas solo dan bonificaciones en actividades pertinentes', () => {
  const learned = ['husbandry', 'horticulture', 'carpentry', 'kilns'];
  assert.deepEqual(productionBonuses(learned, [], {}), { food: 0, wood: 0, copper: 0 });
  const active = ['field', 'woodshed', 'workshop'];
  assert.deepEqual(productionBonuses(learned, active, { food: 1 }), { food: 7, wood: 3, copper: 3 });
  assert.deepEqual(productionBonuses([...learned, 'rotation'], active, { food: 1 }), { food: 9, wood: 3, copper: 3 });
});

test('la investigación dedica personas a experimentar y difundir antes de aplicar el saber', () => {
  const initial = { ...settlement(), tech: ['tools'] };
  const ordinary = research(initial, world, 0, 'sowing');
  const accelerated = research(initial, world, 0, 'sowing', 2);
  assert.equal(ordinary.study.remaining, 3);
  assert.equal(accelerated.study.remaining, 2);
  assert.equal(accelerated.camps[0].stock.food, 94);
  assert.equal(researchPhase(accelerated.study), 'Experimentación');
  const experiments = advanceDevelopment(accelerated, []);
  assert.equal(researchPhase(experiments.study), 'Difusión');
  assert(!experiments.tech.includes('sowing'));
  const finished = advanceDevelopment(experiments, []);
  assert(finished.tech.includes('sowing'));
  assert.equal(finished.study, null);
});

test('más personas acortan una obra, conservan el material y limitan asignaciones simultáneas', () => {
  const initial = settlement();
  const started = build(initial, world, 0, 'housing', 2);
  assert.equal(started.camps[0].construction.remaining, 1);
  assert.equal(started.camps[0].stock.wood, 90);
  assert.equal(started.camps[0].capacity, 24);
  assert.deepEqual(restoreDevelopment(started, started.camps, world).camps, started.camps);
  assert.equal(advanceDevelopment(started, []).camps[0].capacity, 40);
  const small = { ...started, camps: [{ ...started.camps[0], population: 2 }] };
  assert.throws(() => research(small, world, 0, 'fire'), /personas libres/);
  assert.throws(() => build(initial, world, 0, 'housing', 3), /personas libres/);
});

test('solo la población adulta puede asignarse a obra o investigación', () => {
  const game = settlement();
  Object.assign(game.camps[0], { population: 2, children: [5000] });
  assert.equal(developmentOptions(game, world, 0).freeWorkers, 1);
  assert.throws(() => build(game, world, 0, 'housing', 2), /personas libres/);
  assert.throws(() => research(game, world, 0, 'fire', 2), /personas libres/);
  const started = build(game, world, 0, 'housing');
  assert.equal(developmentOptions(started, world, 0).freeWorkers, 0);
});

test('el crecimiento conserva plazas para el regreso de las expediciones de contacto', () => {
  const game = settlement();
  game.camps[0].population = 20;
  game.camps[0].birthProgress = 364999;
  game.missions = [{ kind: 'contact', from: 0, people: 3 }];
  const after = advanceDevelopment(game, []);
  assert.equal(after.camps[0].population, 21);
  after.camps[0].birthProgress = 364999;
  assert.equal(advanceDevelopment(after, []).camps[0].population, 21);
});

test('las cabañas suman plazas al concluir cada obra y se restauran con una ampliación pendiente', () => {
  const mountain = { cells: [{ ...world.cells[0], biome: 'Montaña' }] };
  let game = settlement();
  for (let count = 1; count <= 4; count++) {
    game = build(game, mountain, 0, 'housing', 2);
    assert.equal(game.camps[0].capacity, 24 + 16 * (count - 1));
    assert.deepEqual(restoreDevelopment(game, game.camps, mountain).camps, game.camps);
    assert.match(plotSummary(mountain.cells[0], game.camps[0]), /1 reservada/);
    game = advanceDevelopment(game, []);
    assert.equal(game.camps[0].capacity, 24 + 16 * count);
  }
  assert.match(plotSummary(mountain.cells[0], game.camps[0]), /0 de 4 libres/);
  assert.throws(() => build(game, mountain, 0, 'housing'), /no quedan parcelas/i);
  assert.equal(restoreDevelopment(game, game.camps, mountain).camps[0].capacity, 88);
  assert.match(plotSummary({ biome: 'Mar' }), /no admite parcelas/);
});

test('la aptitud limita cada tipo y las parcelas productivas se suman', () => {
  const soil = { cells: [{ food: 79, wood: 30, copper: 44, biome: 'Valle fluvial' }] };
  let game = { ...settlement(), tech: ['tools', 'sowing', 'copperwork'] };
  const offerings = () => Object.fromEntries(developmentOptions(game, soil, 0).buildings.map((item) => [item.key, item]));
  assert.match(plotSummary(soil.cells[0]), /7 de 7/);
  assert.equal(offerings().field.limit, 2);
  assert.equal(offerings().housing.limit, 7);
  assert.equal(offerings().woodshed.limit, 1);
  assert.equal(offerings().workshop.site, null);
  assert.match(offerings().workshop.reason, /requisitos del terreno/);
  assert.match(offerings().workshop.limitReason, /45 de cobre/);

  for (let count = 0; count < 2; count++) {
    game = build(game, soil, 0, 'field', 2);
    game = advanceDevelopment(advanceDevelopment(game, []), []);
  }
  assert.equal(offerings().field.used, 2);
  assert.match(offerings().field.reason, /no quedan parcelas/i);
  const completed = game.camps[0].buildings;
  assert.equal(productionBonuses(game.tech, completed, {}).food, 6);
  assert.equal(productionBonuses([...game.tech, 'rotation'], completed, {}).food, 10);
  const tampered = { ...game.camps[0], buildings: [...completed, 'field'], buildingCells: [0, 0, 0] };
  assert.throws(() => restoreDevelopment(game, [tampered], soil), /edificios no válidos/);
});

test('el crecimiento conserva plazas para una exploración de regreso', () => {
  const game = settlement();
  game.camps[0].population = 21;
  game.camps[0].birthProgress = 364999;
  game.missions = [{ kind: 'scout', from: 0, people: 2 }];
  const after = advanceDevelopment(game, []);
  assert.equal(after.camps[0].population, 22);
  after.camps[0].birthProgress = 364999;
  assert.equal(advanceDevelopment(after, []).camps[0].population, 22);
});

test('la expansión ocupa una celda ortogonal libre y no salta agua ni una fundación planificada', () => {
  const atlas = {
    width: 3, height: 2,
    cells: Array.from({ length: 6 }, (_, id) => ({
      ...world.cells[0], id, x: id % 3, y: Math.floor(id / 3), elevation: 25, region: 0, biome: 'Montaña',
      river: id === 3,
    })),
  };
  const game = settlement();
  Object.assign(game.camps[0], { capacity: 88, buildings: Array(4).fill('housing'), buildingCells: Array(4).fill(0) });
  game.missions = [{ kind: 'foundation', to: 1 }];
  assert.throws(() => build(game, atlas, 0, 'housing'), /celdas contiguas libres/);
  game.missions = [];
  assert.throws(() => build(game, atlas, 0, 'housing', 1, () => false), /control propio/);
  const started = build(game, atlas, 0, 'housing', 2);
  assert.equal(started.camps[0].construction.cellId, 1);
  assert.equal(urbanOwner(started, 1).id, 0);
  assert.deepEqual(restoreDevelopment(started, started.camps, atlas).camps, started.camps);
  const completed = advanceDevelopment(started, []);
  assert.deepEqual(completed.camps[0].buildingCells, [0, 0, 0, 0, 1]);
  assert.equal(completed.camps[0].capacity, 104);
  const invalid = { ...completed.camps[0], buildingCells: [0, 0, 0, 0, 4] };
  assert.throws(() => restoreDevelopment(completed, [invalid], atlas), /fuera de su localidad/);
  const rival = { ...settlement().camps[0], id: 1 };
  assert.throws(() => restoreDevelopment(completed, [...completed.camps, rival], atlas), /fuera de su localidad/);
});

test('una celda elegida prevalece sobre la propuesta automática y conserva su parcela al cargar y terminar', () => {
  const atlas = {
    width: 3, height: 2,
    cells: Array.from({ length: 6 }, (_, id) => ({
      ...world.cells[0], id, x: id % 3, y: Math.floor(id / 3), elevation: 25, region: 0, biome: 'Montaña',
    })),
  };
  const game = settlement();
  const offer = developmentOptions(game, atlas, 0).buildings[0];
  assert.equal(offer.site, 0);
  assert.deepEqual(offer.sites.map(({ id, expands }) => [id, expands]), [[0, false], [1, true], [3, true]]);
  assert.equal(build(game, atlas, 0, 'housing').camps[0].construction.cellId, 0);
  const started = build(game, atlas, 0, 'housing', 2, undefined, 3);
  assert.equal(started.camps[0].construction.cellId, 3);
  assert.equal(started.camps[0].stock.wood, 90);
  assert.deepEqual(restoreDevelopment(started, started.camps, atlas).camps, started.camps);
  assert.deepEqual(advanceDevelopment(started, []).camps[0].buildingCells, [3]);
});

test('rechaza una celda elegida fuera del borde, reservada, sin control o sin cupo sin trasladar la obra', () => {
  const atlas = {
    width: 3, height: 2,
    cells: Array.from({ length: 6 }, (_, id) => ({
      ...world.cells[0], id, x: id % 3, y: Math.floor(id / 3), elevation: 25, region: 0, biome: 'Montaña',
      food: id === 3 ? 0 : 80,
    })),
  };
  const game = { ...settlement(), tech: ['tools', 'sowing'], missions: [{ kind: 'foundation', to: 1 }] };
  Object.assign(game.camps[0], { capacity: 88, buildings: Array(4).fill('housing'), buildingCells: Array(4).fill(0) });
  const original = structuredClone(game);
  assert.throws(() => build(game, atlas, 0, 'housing', 1, undefined, 4), /tocarla por un lado/);
  assert.throws(() => build(game, atlas, 0, 'housing', 1, undefined, 1), /reservada/);
  assert.throws(() => build(game, atlas, 0, 'housing', 1, () => false, 3), /control propio/);
  assert.throws(() => build(game, atlas, 0, 'housing', 1, undefined, 0), /No quedan parcelas/);
  assert.throws(() => build(game, atlas, 0, 'field', 1, undefined, 3), /Requiere al menos 40/);
  assert.deepEqual(game, original);
  assert.equal(build(game, atlas, 0, 'housing').camps[0].construction.cellId, 3);
});

test('la llanura tiene más espacio y caminos densifica la misma celda sin expandir', () => {
  const meadow = { cells: [{ ...world.cells[0], id: 0, biome: 'Llanura' }] };
  const game = settlement();
  Object.assign(game.camps[0], { capacity: 152, buildings: Array(8).fill('housing') });
  assert.match(plotSummary(meadow.cells[0], game.camps[0]), /0 de 8/);
  assert.throws(() => build(game, meadow, 0, 'housing'), /no quedan parcelas/i);
  game.tech = ['tools', 'roads'];
  assert.match(plotSummary(meadow.cells[0], game.camps[0], game, meadow), /2 de 10/);
  const building = build(game, meadow, 0, 'housing', 2);
  assert.equal(building.camps[0].construction.cellId, 0);
  assert.equal(advanceDevelopment(building, []).camps[0].capacity, 168);
});

test('la influencia territorial no basta para construir fuera del centro', () => {
  const atlas = {
    width: 2, height: 1, regions: [{ id: 0, name: 'Valle', x: 0, y: 0 }],
    cells: [
      { ...world.cells[0], id: 0, x: 0, y: 0, elevation: 0, region: 0, biome: 'Montaña' },
      { ...world.cells[0], id: 1, x: 1, y: 0, elevation: 100, region: 0, biome: 'Montaña' },
    ],
  };
  const game = settlement();
  Object.assign(game.camps[0], { capacity: 88, buildings: Array(4).fill('housing') });
  assert.throws(() => build(game, atlas, 0, 'housing'), /control propio/);
  const low = { ...atlas, cells: [atlas.cells[0], { ...atlas.cells[1], elevation: 0 }] };
  assert.equal(build(game, low, 0, 'housing').camps[0].construction.cellId, 1);
});

test('Ritmo 2 · duración prevista y guardados respetan el equipo y la difusión final', () => {
  const game = { ...settlement(), pace: 2 };
  Object.assign(game.camps[0], { capacity: 48, baseHousing: 48 });
  const tools = developmentOptions(game, world, 0).technologies.find(item => item.key === 'tools');
  assert.equal(tools.days, 90);
  assert.equal(tools.fastDays, 46);
  assert.match(tools.cost, /90 días/);
  for (const people of [1, 2]) {
    const active = research(game, world, 0, 'tools', people);
    assert.equal(active.study.remaining, people === 1 ? tools.days : tools.fastDays);
    assert.deepEqual(restoreDevelopment(active, active.camps, world).study, active.study);
    const legacy = { ...settlement(), study: active.study };
    assert.throws(() => restoreDevelopment(legacy, legacy.camps, world), /investigación no válida/);
    const invalid = { ...active.study, remaining: active.study.remaining + 1 };
    assert.throws(() => restoreDevelopment({ ...active, study: invalid }, active.camps, world), /investigación no válida/);
    let state = active;
    while (state.study.remaining > 1) state = advanceDevelopment(state, []);
    assert.deepEqual(state.tech, []);
    assert.equal(researchPhase(state.study), 'Difusión');
    assert.deepEqual(advanceDevelopment(state, []).tech, ['tools']);
  }
});

test('Ritmo 2 · dos investigadores con existencias estables alcanzan el bronce y completan siglos de investigación', async () => {
  const { previewPlan } = await import('./research-plan.mjs');
  let game = { ...settlement(), pace: 2 };
  game.camps[0].stock = { food: 1000, wood: 1000, copper: 1000 };
  const keys = Object.keys(technologies(2));
  assert.equal(keys.length, 35);
  let elapsed = 0;
  for (const sector of ['goal:bronze', 'balanced']) {
    const plan = { campId: 0, sector, people: 2, reserve: 2 };
    for (let i = 0; i < keys.length; i++) {
      const next = previewPlan(game, plan);
      if (!next.key) break;
      game = research(game, world, 0, next.key, plan.people);
      assert.equal(game.study.remaining, next.days);
      while (game.study) {
        game = advanceDevelopment(game, []);
        elapsed++;
      }
    }
    if (sector === 'goal:bronze') {
      assert.equal(eraName(game.tech), 'Edad del Bronce');
      assert.equal(elapsed, 4526);
    }
  }
  assert.deepEqual([...game.tech].sort(), keys.sort());
  assert.equal(elapsed, 88528);
  assert.equal(Object.values(game.camps[0].researchDays).reduce((a,b) => a+b, 0), elapsed * 2);
});

test('Metalurgia · cada rama avanza por técnicas sucesivas y las armas necesitan forja y lanzas', async () => {
  const { previewPlan } = await import('./research-plan.mjs');
  const game = { ...settlement(), pace: 2 };
  const keys = Object.keys(technologies(2));
  for (const key of keys) {
    for (const dep of prerequisites(key, 2)) assert.ok(keys.includes(dep));
  }
  for (const [metal, base] of [['copper','copperwork'], ['bronze','bronze'], ['iron','iron'], ['steel','steel']]) {
    const chain = [base, ...['Heat','Mould','Forge','Tools'].map(suffix => metal + suffix)];
    chain.slice(1).forEach((key,i) => {
      assert.ok(prerequisites(key, 2).includes(chain[i]));
      assert.ok(studyDays(game, game.camps[0], key, 1) > studyDays(game, game.camps[0], chain[i], 1));
      assert.equal(canStudy(key, keys), false);
    });
  }
  assert.ok(!canStudy('bronze', ['copperwork','kilns'], 2));
  assert.ok(!canStudy('bronzeWeapons', ['bronzeForge'], 2));
  assert.ok(canStudy('bronzeWeapons', ['bronzeForge', 'spears'], 2));
  assert.deepEqual(productionBonuses(['copperHeat','copperTools','bronzeTools'], ['workshop','woodshed'], {}),
    { food: 0, wood: 4, copper: 3 });
  const plan = { campId: 0, people: 1, reserve: 2, sector: 'goal:steelTools' };
  assert.throws(() => previewPlan(settlement(), plan));
  assert.ok(previewPlan(game, plan).key);
  assert.throws(() => research(settlement(), world, 0, 'learning'));
});

test('Especialidades · el equipo acumula jornadas locales y la transmisión comparte la mitad sin sumarlas', () => {
  const game = { ...settlement(), pace: 2 };
  const local = game.camps[0];
  Object.assign(local, { capacity: 48, baseHousing: 48 });
  const active = research(game, world, 0, 'tools', 2);
  const updated = advanceDevelopment(active, []);
  assert.equal(active.camps[0].researchDays, undefined);
  assert.deepEqual(updated.camps[0].researchDays, { craft: 2 });
  assert.deepEqual(restoreDevelopment(updated, updated.camps, world).camps, updated.camps);
  for (const researchDays of [{ steel: -1 }, { iron: 2.5 }, { first: 3 }, { craft: 2000001 }, []]) {
    assert.throws(() => restoreDevelopment(updated, [{ ...local, researchDays }], world), /Experiencia/);
  }
  game.camps.push({ id: 1, researchDays: { steel: 20 * 365 } });
  assert.equal(studyExperience(game, local, 'steelHeat', 2).experience, 0);
  game.tech = ['learning', 'division', 'transmission'];
  const shared = studyExperience(game, local, 'steelHeat', 2);
  assert.equal(shared.shared, 10 * 365);
  assert.equal(shared.experience, 10);
  assert.equal(shared.teamwork, 5);
  assert.equal(shared.training, 5);
  assert.equal(studyExperience(game, local, 'steelHeat', 1).teamwork, 0);
  assert.equal(studyExperience(game, local, 'bronzeForge', 2).experience, 0);
  local.researchDays = { steel: 19 * 365 };
  assert.equal(studyExperience(game, local, 'steelHeat', 2).experience, 15);
});

test('Guardado · el bronce del grafo anterior conserva plazo y desbloqueos sin permitir nuevas investigaciones antiguas', () => {
  const game = { ...settlement(), pace: 2, tech: ['tools','fire','kilns','copperwork'] };
  Object.assign(game.camps[0], { capacity: 48, baseHousing: 48 });
  assert.throws(() => research(game, world, 0, 'bronze'), /Requiere/);
  const study = { key: 'bronze', name: 'Bronce', campId: 0, remaining: 112, people: 2 };
  const loaded = restoreDevelopment({ ...game, study }, game.camps, world);
  assert.deepEqual(loaded.study, study);
  assert.throws(() => restoreDevelopment({ ...game, study: { ...study, remaining: 114 } }, game.camps, world));
  assert.deepEqual(restoreDevelopment({ ...game, tech: [...game.tech, 'bronze'] }, game.camps, world).tech,
    [...game.tech, 'bronze']);
  assert.throws(() => restoreDevelopment({ ...game, tech: [...game.tech, 'learning', 'bronze'] }, game.camps, world));
});
