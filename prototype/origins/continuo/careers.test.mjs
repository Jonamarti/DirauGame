import assert from 'node:assert/strict';
import { test } from 'node:test';
import { careerStep, taskFactor, validateCareers } from './careers.mjs';

const row = (result, key) => result.rows.find(entry => entry.key === key);
const work = (hours, staff, camp = {}, tech = []) => {
  for (let hour = 0; hour < hours; hour++) {
    camp = { ...camp, careers: careerStep(camp, tech, staff, false).careers };
  }
  return camp;
};

test('la práctica de cada oficio acumula horas colectivas, con o sin cambio de dotación', () => {
  const staff = { farmers: 3, researchers: 1 };
  const camp = work(24, staff);
  const result = careerStep(camp, [], { farmers: 6, militia: 2 });
  assert.equal(result.rows.length, 9);
  assert.deepEqual(result.careers.jobs.farmers, { hours: 25, people: 6 });
  assert.deepEqual(result.careers.jobs.researchers, { hours: 24, people: 0 });
  assert.equal(result.careers.jobs.loggers, undefined);
  assert.equal(row(result, 'farmers').rank, 'aprendiz');
  assert.equal(row(result, 'farmers').factor, 1);
  assert.equal(row(result, 'militia').rank, 'generalista');
  assert.equal(row(result, 'militia').factor, 0.8);
  assert.deepEqual(careerStep(camp, [], staff, false).rows, []);
});

test('los ascensos requieren práctica, conocimientos afines y organización local', () => {
  const staff = { farmers: 1 };
  const before = work(119, staff);
  const close = careerStep(before, ['sowing'], staff);
  assert.equal(close.factors.farmers, 1);
  assert.equal(row(close, 'farmers').hours, 119);
  const practiced = { careers: close.careers };
  const waiting = row(careerStep(practiced, [], staff), 'farmers');
  assert.equal(waiting.rank, 'aprendiz');
  assert.match(waiting.next, /Siembra/);
  const specialized = row(careerStep(practiced, ['sowing'], staff), 'farmers');
  assert.equal(specialized.rank, 'especialista');
  assert.equal(specialized.factor, 1.05);

  const experienced = work(1_440, staff);
  const at = (buildings, capacity, tech) => row(careerStep({ ...experienced, buildings, capacity }, tech, staff), 'farmers');
  assert.match(at([], 24, ['sowing']).next, /un edificio terminado/);
  assert.equal(at(['field'], 24, ['sowing']).rank, 'maestro');
  assert.equal(at(['field', 'woodshed'], 24, ['sowing']).rank, 'encargado');
  const candidate = at(['field', 'woodshed', 'housing'], 40, ['sowing']);
  assert.equal(candidate.rank, 'encargado');
  assert.match(candidate.next, /Cargas y caminos/);
  const officer = at(['field', 'woodshed', 'housing'], 40, ['sowing', 'roads']);
  assert.equal(officer.rank, 'oficial');
  assert.equal(officer.factor, 1.20);
});

test('la adaptación solo penaliza a las incorporaciones tras consolidar la actividad local', () => {
  const staff = { farmers: 2 };
  const before = work(23, staff);
  const firstDay = careerStep({ ...before, retraining: true }, [], { farmers: 4 });
  assert.equal(firstDay.factors.farmers, 1);
  const established = { careers: firstDay.careers };
  assert.equal(careerStep(established, [], { farmers: 8 }).factors.farmers, 1);
  const training = careerStep({ ...established, retraining: true }, [], { farmers: 8 });
  assert.equal(row(training, 'farmers').adapting, 4);
  assert.equal(row(training, 'farmers').remaining, 12);
  assert.equal(training.factors.farmers, 0.9);
  assert.deepEqual(training.careers.jobs.farmers.pending, [[11, 4]]);

  const restored = { careers: JSON.parse(JSON.stringify(training.careers)) };
  validateCareers(restored.careers);
  assert.equal(careerStep(restored, [], { farmers: 4 }).factors.farmers, 1);
  const last = work(10, { farmers: 8 }, restored);
  assert.equal(careerStep(last, [], { farmers: 8 }).factors.farmers, 0.9);
  assert.equal(row(careerStep(last, [], { farmers: 8 }), 'farmers').remaining, 1);
  const complete = work(1, { farmers: 8 }, last);
  assert.equal(careerStep(complete, [], { farmers: 8 }).factors.farmers, 1);
  assert.equal(complete.careers.jobs.farmers.pending, undefined);
});

test('una tarea discreta conserva la práctica inicial aunque se interrumpa o cambie de dotación', () => {
  const background = work(24, { farmers: 1 }, { shift: {} });
  const first = work(4, { artisans: 1 }, background);
  const reinforced = careerStep(first, [], { artisans: 2 });
  assert.equal(row(reinforced, 'artisans').remaining, 8);
  assert.deepEqual(reinforced.careers.jobs.artisans.pending, [[7, 2]]);
  validateCareers(reinforced.careers);
  const interrupted = work(1, {}, first);
  assert.equal(row(careerStep(interrupted, [], { artisans: 1 }), 'artisans').remaining, 8);
  const complete = work(8, { artisans: 1 }, interrupted);
  const paused = work(24, {}, complete);
  assert.equal(taskFactor(paused, [], 'artisans'), 1);
  const specialist = work(108, { artisans: 1 }, paused);
  assert.equal(taskFactor(specialist, ['carpentry'], 'artisans'), 1.05);
  assert.equal(taskFactor({ careers: specialist.careers }, ['carpentry'], 'artisans'), 1);
});

test('el guardado rechaza estados imposibles y admite partidas previas', () => {
  validateCareers(undefined);
  validateCareers({ hours: 0, jobs: {} });
  for (const careers of [
    { hours: 25, jobs: {} },
    { hours: 1, jobs: { unknown: { hours: 1, people: 1 } } },
    { hours: 2, jobs: { farmers: { hours: 3, people: 1 } } },
    { hours: 24, jobs: { farmers: { hours: 3, people: 1, pending: [[2, 2]] } } },
    { hours: 24, jobs: { farmers: { hours: 3, people: 2, pending: [[2, 1], [1, 1]] } } },
  ]) {
    assert.throws(() => validateCareers(careers), /historial de oficios/);
  }
});
