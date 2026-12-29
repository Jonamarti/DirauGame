import assert from 'node:assert/strict';
import test from 'node:test';
import { accrue, settle, UNIT, validateShift } from './shifts.mjs';

const zero = { food: 0, wood: 0, copper: 0 };

test('acumular un tramo entero equivale a acumular cada hora por separado', () => {
  const rates = { food: 13, wood: 7.25, copper: 5.49999999 };
  const start = Object.freeze({ food: 100, wood: 500, copper: 1000 });
  let hourly = start;
  for (let hour = 0; hour < 24; hour++) hourly = accrue(hourly, rates, 1);
  assert.deepEqual(accrue(start, rates, 24), hourly);
  assert.deepEqual(hourly, { food: 13 * UNIT + 100, wood: 7.25 * UNIT + 500, copper: 5.5 * UNIT + 1000 });
  assert.deepEqual(accrue(undefined, rates, 0), zero);
});

test('el cierre entrega unidades enteras y conserva la fracción para el día siguiente', () => {
  const rates = { food: 2, wood: 0.25, copper: 0.5 };
  const first = settle(accrue(undefined, rates, 24));
  assert.deepEqual(first.goods, { food: 2, wood: 0, copper: 0 });
  assert.deepEqual(first.remainder, { food: 0, wood: UNIT / 4, copper: UNIT / 2 });
  const second = settle(accrue(first.remainder, rates, 24));
  assert.deepEqual(second.goods, { food: 2, wood: 0, copper: 1 });
  assert.deepEqual(second.remainder, { food: 0, wood: UNIT / 2, copper: 0 });
  assert.deepEqual(settle(), { goods: zero, remainder: zero });
});

test('cada tramo usa el rendimiento de las horas en que se trabaja', () => {
  const started = accrue(undefined, { food: 13, wood: 8, copper: 5 }, 6);
  const ended = accrue(started, { food: 9, wood: 2, copper: 1 }, 18);
  assert.deepEqual(settle(ended), {
    goods: { food: 10, wood: 3, copper: 2 },
    remainder: { food: 0, wood: UNIT / 2, copper: 0 },
  });
});

test('al restaurar se validan los tres recursos, el límite horario y el resto de medianoche', () => {
  assert.doesNotThrow(() => validateShift(undefined, 0));
  assert.doesNotThrow(() => validateShift({ ...zero, wood: UNIT - 1 }, 48));
  assert.doesNotThrow(() => validateShift({ ...zero, wood: UNIT }, 49));
  assert.throws(() => validateShift({ ...zero, wood: UNIT }, 48), /acumulada no válida/);
  assert.throws(() => validateShift({ ...zero, food: Number.MAX_SAFE_INTEGER }, 49), /acumulada no válida/);
  for (const invalid of [null, [], { food: 0 }, { ...zero, fish: 1 }, { ...zero, copper: -1 }, { ...zero, wood: 0.5 }]) {
    assert.throws(() => validateShift(invalid, 49), /acumulada no válida/);
  }
  assert.throws(() => validateShift(zero, -1), /Hora/);
  assert.throws(() => accrue(zero, zero, 0.5), /Horas/);
  assert.throws(() => accrue(zero, { ...zero, food: NaN }, 1), /Rendimiento/);
});
