import test from 'node:test';
import assert from 'node:assert/strict';
import {give, hold, release, take, town} from './stock.mjs';
import {assign, initLearning, lessons, study} from './learning.mjs';

const create = (people = 10, food = 30, wood = 20) => {
  const t = town(0, 'Alba', 'meadow', 'home', people, people, food, wood);
  initLearning(t);
  return t;
};

function finish(t, id) {
  assign(t, id, 10);
  const {eta} = lessons(t)[id];
  assert.ok(eta > 0);
  for (let day = 0; day < eta; day++) assert.ok(study(t) > 0);
  assert.equal(lessons(t)[id].done, true);
}

test('muestra dependencias AND/OR sin desbloquear por ver o asignar una idea', () => {
  const t = create();
  assign(t, 4, 10);
  const before = structuredClone(t);
  const smoke = lessons(t)[4];
  assert.equal(smoke.stage, 'Idea');
  assert.match(smoke.block, /Fuego/);
  assert.match(smoke.block, /Herramientas o Conservación/);
  assert.equal(smoke.eta, null);
  assert.equal(study(t), 0);
  assert.deepEqual(t, before);

  finish(t, 1);
  assert.doesNotMatch(lessons(t)[4].block, /Fuego/);
  assert.match(lessons(t)[4].block, /Herramientas o Conservación/);
  finish(t, 2);
  assert.equal(lessons(t)[0].done, false);
  assert.equal(lessons(t)[3].done, false);
  assert.match(lessons(t)[7].block, /Siembra.*Oficios/);
  assign(t, 4, 10);
  assert.equal(lessons(t)[4].block, '');
  assert.equal(study(t), 5);
  assert.equal(t.wood, 10);
  assert.equal(t.food, 15);
});

test('la escasez y las reservas bloquean sin cobrar ni ocupar a nadie', () => {
  const t = create(10, 13, 2);
  finish(t, 1);
  assign(t, 2, 4);
  hold(t, {wood: 1, food: 1, people: 10});
  const before = structuredClone(t);
  const recipe = lessons(t)[2];
  assert.match(recipe.block, /personal libre/);
  assert.match(recipe.block, /1 haz/);
  assert.match(recipe.block, /1 ración/);
  assert.equal(recipe.eta, null);
  assert.equal(study(t), 0);
  assert.deepEqual(t, before);

  release(t, {wood: 1, food: 1, people: 1});
  assert.equal(study(t), 1);
  assert.equal(lessons(t)[2].stage, 'Experimentación');
  assert.equal(t.food, 10);
  assert.equal(t.wood, 0);
  assert.equal(study(t), 1);
  assert.equal(t.food, 10);
  assert.equal(t.wood, 0);

  t.operational = false;
  const paused = structuredClone(t);
  assert.match(lessons(t)[2].block, /inoperativa/);
  assert.equal(study(t), 0);
  assert.deepEqual(t, paused);
});

test('reasignar, suspender y reinicializar conserva las horas y los pagos', () => {
  const t = create();
  finish(t, 1);
  assign(t, 2, 1);
  study(t);
  const recipe = lessons(t)[2];
  const {food, wood} = t;

  assign(t, 0, 1);
  assert.equal(study(t), 1);
  assign(t, 0, 0);
  assert.equal(study(t), 0);
  assert.equal(lessons(t)[0].assigned, 0);
  assert.match(lessons(t)[0].block, /asignad/);
  assert.equal(lessons(t)[2].progress, recipe.progress);

  initLearning(t);
  assign(t, 2, 2);
  assign(t, 0, 0);
  assert.ok(lessons(t)[2].eta < recipe.eta);
  assert.equal(study(t), 2);
  assert.ok(lessons(t)[2].progress > recipe.progress);
  assert.equal(t.food, food);
  assert.equal(t.wood, wood);
});

test('el dominio precede a la difusión y ninguna fase crea herramientas', () => {
  const t = create();
  assign(t, 0, 10);
  assert.equal(lessons(t)[0].eta, 2);
  assert.equal(study(t), 3);
  assert.equal(lessons(t)[0].stage, 'Dominio');
  assert.equal(lessons(t)[0].done, false);
  assert.match(lessons(t)[3].block, /Herramientas/);
  assign(t, 0, 1);
  assert.equal(study(t), 1);
  assert.equal(lessons(t)[0].stage, 'Difusión');
  assert.equal(study(t), 1);
  const tools = lessons(t)[0];
  assert.equal(tools.stage, 'Difundido');
  assert.equal(tools.done, true);
  assert.equal(tools.available, false);
  assert.equal(tools.assigned, 0);
  assert.equal(tools.progress, 100);
  assert.equal(tools.eta, 0);
  assert.match(tools.block, /herramienta/);
  assert.equal(t.tools, 0);

  give(t, {tools: 1});
  assert.equal(lessons(t)[0].available, true);
  hold(t, {tools: 1});
  assert.equal(lessons(t)[0].available, false);
  assign(t, 5, 1);
  assert.equal(study(t), 0);
  assert.match(lessons(t)[5].block, /herramienta/);
  release(t, {tools: 1});
  assert.equal(study(t), 1);
  take(t, {tools: 1});
  assert.equal(study(t), 0);
  give(t, {tools: 1});
  assert.equal(study(t), 1);
  assert.equal(t.wood, 17);
  assert.equal(t.tools, 1);
});

test('la XP por disciplina aporta horas efectivas y el límite de personas se respeta', () => {
  const fresh = create();
  const trained = create();
  finish(trained, 0);
  assert.equal(lessons(trained)[1].xp, 5);
  assert.equal(lessons(trained)[2].xp, 0);

  for (const t of [fresh, trained]) {
    assign(t, 1, 10);
    hold(t, {people: 9});
    assert.equal(study(t), 1);
    assert.equal(t.people, 10);
  }
  assert.ok(lessons(trained)[1].progress > lessons(fresh)[1].progress);
});

test('un rechazo preserva el estado y la consulta no expone referencias mutables', () => {
  const t = create();
  finish(t, 1);
  const before = structuredClone(t);
  for (const args of [[-1, 1], ['0', 1], [10, 1], [0, -1], [0, 1.5], [0, 11], [1, 1]]) {
    assert.throws(() => assign(t, ...args));
    assert.deepEqual(t, before);
  }
  lessons(t)[0].stage = 'Modificado';
  assert.equal(lessons(t)[0].stage, 'Idea');
  assert.deepEqual(t, before);
});

test('guardar durante un ensayo permite reproducir las mismas jornadas y consultas', () => {
  const t = create();
  finish(t, 1);
  assign(t, 2, 1);
  study(t);
  const loaded = JSON.parse(JSON.stringify(t));
  const trace = state => {
    const snapshots = [];
    for (const id of [0, 2, 2, 2, 2, 2, 2, 2]) {
      if (!lessons(state)[id].done) assign(state, id, 1);
      const used = study(state);
      snapshots.push({used, state: structuredClone(state), lessons: lessons(state)});
    }
    return snapshots;
  };
  assert.deepEqual(trace(loaded), trace(t));
  assert.equal(lessons(t)[2].done, true);
  assert.equal(t.wood, 18);
  assert.equal(t.food, 27);
});
