import assert from 'node:assert/strict';
import test from 'node:test';
import { resourceHour, validateResources } from './resources.mjs';
import { UNIT } from './shifts.mjs';
import { generate } from './terrain.mjs';

const empty = { food: 0, wood: 0, copper: 0 };
const cell = { food: 50, water: 25, wood: 50, copper: 50 };
const vega = generate('dirau-115').cells[5157];

test('Vega mantiene 10 de alimento durante 30 días y admite 20 de alimento y 16 de madera el primero', () => {
  let camp = {};
  const rates = { food: 10, wood: 4, copper: 0 };
  let food = 0;
  for (let hour = 0; hour < 30 * 24; hour++) {
    const result = resourceHour(camp, vega, hour, rates, false);
    camp = { resources: result.resources };
    food += result.gains.food;
    assert.equal(result.season, 'Invierno');
    assert.deepEqual(result.limits, []);
  }
  assert.equal(food, 300 * UNIT);

  let high = { ...empty };
  camp = {};
  for (let hour = 0; hour < 24; hour++) {
    const result = resourceHour(camp, vega, hour, { food: 20, wood: 16, copper: 0 }, false);
    camp = { resources: result.resources };
    high = { food: high.food + result.gains.food, wood: high.wood + result.gains.wood, copper: 0 };
  }
  assert.deepEqual(high, { food: 20 * UNIT, wood: 16 * UNIT, copper: 0 });
});

test('febrero conserva rendimientos y la primavera civil empieza el primero de marzo', () => {
  const rates = { food: 10, wood: 12, copper: 6 };
  const february = resourceHour({}, cell, (31 + 28) * 24 - 1, rates);
  const march = resourceHour({}, cell, (31 + 28) * 24, rates);
  assert.equal(february.season, 'Invierno');
  assert.equal(march.season, 'Primavera');
  assert.equal(february.gains.food, 10 * UNIT / 24);
  assert.equal(march.gains.food, 11 * UNIT / 24);
  assert.equal(march.gains.copper, february.gains.copper * 0.95);
  assert.match(march.limits[2], /rendimiento estacional 95 %/);
});

test('las instalaciones amplían el tope horario sin crear reservas', () => {
  const rates = { food: 60, wood: 60, copper: 60 };
  const plain = resourceHour({}, cell, 1, rates);
  const improved = resourceHour({ buildings: ['field', 'woodshed', 'workshop', 'field', 'housing'] }, cell, 1, rates);
  assert.deepEqual(plain.gains, { food: 20 * UNIT / 24, wood: 16 * UNIT / 24, copper: 12 * UNIT / 24 });
  assert.deepEqual(improved.gains, { food: 36 * UNIT / 24, wood: 22 * UNIT / 24, copper: 17 * UNIT / 24 });
  assert.ok(plain.limits.every(text => text.includes('instalaciones reduce')));
  const noForest = resourceHour({ buildings: ['woodshed'] }, { ...cell, wood: 0 }, 1, rates);
  assert.equal(noForest.gains.wood, 0);
  assert.match(noForest.limits[1], /Sin reserva natural/);
});

test('las reservas conservan puntos, los renovables se recuperan a medianoche y el cobre se agota', () => {
  const camp = { resources: Object.freeze({ ...empty, copper: 1 }) };
  const partial = resourceHour(camp, cell, 23, { food: 2, wood: 2, copper: 2 });
  assert.deepEqual(partial.gains, { ...empty, copper: 1 });
  assert.match(partial.limits[2], /reserva natural limita/);
  const renewed = resourceHour({ resources: partial.resources }, cell, 24, { food: 24, wood: 0, copper: 0 });
  assert.deepEqual(renewed.resources, { food: 7 * UNIT - 20 * UNIT / 24, wood: 4 * UNIT, copper: 0 });
  assert.match(renewed.limits[0], /reserva natural 7 de 225/);
  assert.match(renewed.limits[2], /Sin regeneración/);
  assert.deepEqual(resourceHour({ resources: empty }, cell, 24_000_001, empty).resources, empty);
});

test('la restauración comprueba la capacidad del terreno y los puntos enteros', () => {
  assert.doesNotThrow(() => validateResources(undefined, cell));
  assert.doesNotThrow(() => validateResources(resourceHour({}, cell, 1, empty).resources, cell));
  for (const invalid of [null, [], { food: 1 }, { ...empty, food: -1 }, { ...empty, wood: 0.1 }, { ...empty, copper: 200 * UNIT + 1 }]) {
    assert.throws(() => validateResources(invalid, cell), /Reservas naturales no válidas/);
  }
});
