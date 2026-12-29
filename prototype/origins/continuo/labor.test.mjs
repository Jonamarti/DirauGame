import test from 'node:test';
import assert from 'node:assert/strict';
import { laborPlan, laborProduction, validateLabor } from './labor.mjs';

const balanced = { farmers: 6, gatherers: 6, loggers: 6, miners: 6 };
const empty = { farmers: 0, gatherers: 0, loggers: 0, miners: 0 };
const manual = Object.freeze({ mode: 'manual', farmers: 4, gatherers: 2, loggers: 0, miners: 2 });

test('el reparto equilibrado conserva la referencia de 24 adultos', () => {
  assert.deepEqual(laborPlan({}, 24), balanced);
  assert.deepEqual(laborPlan({ labor: { mode: 'balanced' } }, 24), balanced);
  assert.deepEqual(laborPlan({}, 2), { ...empty, farmers: 1, gatherers: 1 });
  assert.deepEqual(laborPlan({}, 0), empty);
  assert.deepEqual(laborProduction({ food: 13, wood: 7, copper: 5.5 }, balanced), { food: 13, wood: 7, copper: 5 });
});

test('cada prioridad incrementa su recurso y conserva el total de adultos', () => {
  const base = { food: 12, wood: 6, copper: 6 };
  for (const mode of ['food', 'wood', 'copper']) {
    const jobs = laborPlan({}, 24, { mode });
    assert.ok(laborProduction(base, jobs)[mode] > base[mode]);
    assert.equal(Object.values(jobs).reduce((total, count) => total + count, 0), 24);
  }
});

test('el reparto manual conserva cupos y los reajusta al cambiar la mano de obra', () => {
  const camp = { labor: manual };
  assert.deepEqual(laborPlan(camp, 8), { farmers: 4, gatherers: 2, loggers: 0, miners: 2 });
  assert.deepEqual(laborPlan(camp, 4), { farmers: 2, gatherers: 1, loggers: 0, miners: 1 });
  assert.deepEqual(laborPlan(camp, 16), { farmers: 8, gatherers: 4, loggers: 0, miners: 4 });
  assert.deepEqual(laborPlan(camp, 0), empty);
  assert.deepEqual(laborPlan({ labor: { mode: 'manual', ...empty } }, 24), balanced);
  assert.deepEqual(laborPlan(camp, 24, { mode: 'balanced' }), balanced);
  const maximum = Number.MAX_SAFE_INTEGER;
  assert.equal(Object.values(laborPlan(camp, maximum)).reduce((total, count) => total + count, 0), maximum);
});

test('al movilizar adultos un oficio conserva o reduce su dotación', () => {
  const plan = { mode: 'manual', farmers: 5, gatherers: 3, loggers: 1, miners: 7 };
  let previous = laborPlan({}, 0, plan);
  for (let available = 1; available <= 48; available++) {
    const jobs = laborPlan({}, available, plan);
    for (const key of Object.keys(jobs)) assert.ok(jobs[key] >= previous[key]);
    previous = jobs;
  }
  const base = { food: 13, wood: 7, copper: 5.5 };
  assert.ok(laborProduction(base, laborPlan({}, 18)).food < laborProduction(base, laborPlan({}, 24)).food);
});

test('la recolección obtiene alimento local y los agricultores aprovechan el cultivo', () => {
  const base = { food: 11.5, wood: 7.9, copper: 5.5 };
  assert.deepEqual(laborProduction(base, { ...empty, farmers: 6 }, 3), { food: 8, wood: 0, copper: 0 });
  assert.deepEqual(laborProduction(base, { ...empty, gatherers: 6 }, 3), { food: 5, wood: 0, copper: 0 });
  assert.deepEqual(laborProduction(base, { ...empty, miners: 11 }), { food: 0, wood: 0, copper: 10 });
});

test('validar rechaza modos y cupos inválidos y permite restaurar cupos históricos', () => {
  assert.deepEqual(validateLabor(manual, 8), manual);
  assert.deepEqual(validateLabor(manual), manual);
  assert.deepEqual(validateLabor({ mode: 'wood' }, 24), { mode: 'wood' });
  assert.throws(() => validateLabor(manual, 7), /sumar los 7 adultos/);
  for (const plan of [null, undefined, [], {}, { mode: 'toString' }]) {
    assert.throws(() => validateLabor(plan), /no válid[ao]/);
  }
  for (const farmers of [undefined, -1, 0.5, '4', Infinity, 4n, Number.MAX_SAFE_INTEGER]) {
    assert.throws(() => validateLabor({ ...manual, farmers }), /enteros no negativos/);
  }
});
