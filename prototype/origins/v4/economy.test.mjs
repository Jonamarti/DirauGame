import test from 'node:test';
import assert from 'node:assert/strict';
import {day, harvest, outlook} from './economy.mjs';
import {town, free, give, take, hold, release} from './stock.mjs';

test('la producción, el consumo y la salida se concilian en raciones', () => {
  const t = town(0, 'Alba', 'meadow', 'home', 30, 30, 100, 0);
  hold(t, {food: 40});
  const result = day(t, 10);
  assert.deepEqual(result, {food: 20, wood: 1, consumed: 30, births: 0, deficit: 0});
  assert.equal(t.food, 90);
  assert.equal(t.held.food, 40);
  release(t, {food: 40});
  take(t, {food: 40});
  assert.equal(t.food, 50);
  assert.equal(t.wood, 1);
  assert.equal(t.people, 30);
  assert.equal(t.tools, 0);
});

test('las reservas compiten por stock libre y sus residentes comen', () => {
  const t = town(1, 'Pinar', 'forest', 'home', 8, 8, 12, 0);
  hold(t, {people: 3, food: 10});
  assert.throws(() => hold(t, {food: 3}));
  const before = structuredClone(t);
  assert.throws(() => day(t, 6));
  assert.throws(() => day(t, 1.5));
  assert.deepEqual(t, before);
  assert.deepEqual(outlook(t), {days: 0, deficit: 0, prosperity: 0, deficitDays: 0});
  assert.deepEqual(t, before);
  assert.deepEqual(day(t, 5), {food: 3, wood: 10, consumed: 5, births: 0, deficit: 3});
  assert.equal(t.food, 10);
  assert.equal(free(t, 'food'), 0);
  assert.equal(t.deficit, 3);
  assert.equal(outlook(t).deficitDays, 1);
  assert.equal(day(t, 0).deficit, 8);
  assert.equal(outlook(t).deficitDays, 2);
  release(t, {food: 10});
  assert.equal(t.food, 10);
  assert.equal(outlook(t).days, 1);
  assert.equal(outlook(t).deficit, 8);
  assert.equal(day(t, 0).consumed, 8);
  assert.deepEqual(outlook(t), {days: 0, deficit: 0, prosperity: 0, deficitDays: 0});
});

test('los campamentos consumen y el suministro oportuno evita el déficit', () => {
  const t = town(2, 'Vega', 'meadow', 'home', 10, 20, 20, 0);
  t.operational = false;
  give(t, {tools: 5});
  const supplied = structuredClone(t);
  for (const [stock, deficit] of [[10, 0], [0, 0], [0, 10]]) {
    assert.deepEqual(day(t, 0), {food: 0, wood: 0, consumed: 10 - deficit, births: 0, deficit});
    assert.equal(t.food, stock);
    give(supplied, {food: 10});
    assert.deepEqual(day(supplied, 0), {food: 0, wood: 0, consumed: 10, births: 0, deficit: 0});
    assert.equal(supplied.food, 20);
  }
  assert.equal(outlook(t).deficitDays, 1);
  assert.equal(outlook(supplied).days, 2);
  assert.equal(outlook(supplied).prosperity, 0);
  assert.equal(supplied.tools, 5);
});

test('Alba y Pinar tienen excedentes complementarios con el mismo cálculo entre titulares', () => {
  const alba = town(0, 'Alba', 'meadow', 'home', 8, 8, 0, 0);
  const pinar = town(1, 'Pinar', 'forest', 'home', 8, 8, 0, 0);
  const nara = town(3, 'Nara', 'forest', 'nara', 8, 8, 0, 0);
  assert.deepEqual(day(alba, 8), {food: 16, wood: 1, consumed: 8, births: 0, deficit: 0});
  assert.deepEqual(day(pinar, 8), {food: 6, wood: 16, consumed: 6, births: 0, deficit: 2});
  assert.deepEqual(day(nara, 8), {food: 6, wood: 16, consumed: 6, births: 0, deficit: 2});
  for (let i = 1; i <= 720; i++) {
    const foodBefore = alba.food + pinar.food;
    take(alba, {food: 2});
    give(pinar, {food: 2});
    const a = day(alba, 8);
    const p = day(pinar, 8);
    assert.equal(p.deficit, 0);
    assert.equal(pinar.food, 0);
    const seasonalFood = i % 30 === 0 ? harvest(alba).food + harvest(pinar).food : 0;
    assert.equal(
      alba.food + pinar.food,
      foodBefore + a.food + p.food + seasonalFood - a.consumed - p.consumed,
    );
  }
  assert.equal(pinar.wood, 721 * 16);
  assert.equal(alba.wood, 721);
  assert.equal(alba.food, 8 + 720 * 6 + 24 * 32);
});

test('herramientas de stock libre elevan el producto principal y quedan en stock', () => {
  for (const [terrain, food, wood] of [['meadow', 10, 0], ['forest', 3, 10]]) {
    const t = town(0, 'Taller', terrain, 'home', 4, 4, 0, 0);
    give(t, {tools: 5});
    hold(t, {tools: 3});
    const result = day(t, 4);
    assert.equal(result.food, food);
    assert.equal(result.wood, wood);
    assert.equal(t.tools, 5);
    assert.equal(t.held.tools, 3);
  }
});

test('la cosecha utiliza residentes libres de una pradera operativa', () => {
  const t = town(0, 'Alba', 'meadow', 'home', 8, 8, 5, 0);
  hold(t, {people: 3, food: 4});
  assert.deepEqual(harvest(t), {food: 20});
  assert.equal(t.food, 25);
  assert.equal(t.held.food, 4);
  t.operational = false;
  assert.deepEqual(harvest(t), {food: 0});
  t.operational = true;
  t.terrain = 'forest';
  assert.deepEqual(harvest(t), {food: 0});
  assert.equal(t.food, 25);
});

test('la prosperidad se interrumpe por comida o vivienda y los nacimientos quedan en balance', () => {
  const t = town(1, 'Pinar', 'forest', 'home', 2, 3, 50, 0);
  for (let i = 1; i <= 6; i++) {
    assert.equal(day(t, 0).births, 0);
    assert.equal(outlook(t).prosperity, i);
  }
  t.housing = 2;
  assert.equal(day(t, 0).births, 0);
  assert.equal(outlook(t).prosperity, 0);
  t.housing = 3;
  hold(t, {food: 30});
  assert.equal(day(t, 0).births, 0);
  assert.equal(t.deficit, 0);
  assert.equal(outlook(t).prosperity, 0);
  release(t, {food: 30});
  for (let i = 1; i <= 7; i++) {
    const population = t.people;
    const result = day(t, 0);
    assert.equal(result.consumed, population);
    assert.equal(result.births, i === 7 ? 1 : 0);
    assert.equal(t.people, population + result.births);
  }
  assert.equal(t.people, 3);
  assert.equal(outlook(t).prosperity, 0);
  assert.equal(day(t, 0).consumed, 3);
});

test('un lugar vacío carece de demanda y de días de autonomía aplicables', () => {
  const t = town(2, 'Vega', 'meadow', 'home', 0, 5, 100, 0);
  assert.deepEqual(day(t, 0), {food: 0, wood: 0, consumed: 0, births: 0, deficit: 0});
  assert.deepEqual(harvest(t), {food: 0});
  assert.deepEqual(outlook(t), {days: null, deficit: 0, prosperity: 0, deficitDays: 0});
});

test('el crecimiento conserva el progreso al restaurar y acepta el umbral exacto', () => {
  const t = town(1, 'Pinar', 'forest', 'home', 2, 3, 20, 0);
  for (let i = 0; i < 6; i++) assert.equal(day(t, 0).births, 0);
  const restored = JSON.parse(JSON.stringify(t));
  assert.deepEqual(day(restored, 0), day(t, 0));
  assert.deepEqual(restored, t);
  assert.equal(t.people, 3);
  assert.equal(t.food, 6);
});

test('la producción que desbordaría el stock se rechaza sin un crédito parcial', () => {
  const t = town(0, 'Alba', 'meadow', 'home', 8, 8, 8, Number.MAX_SAFE_INTEGER);
  const before = structuredClone(t);
  assert.throws(() => day(t, 8));
  assert.deepEqual(t, before);
  t.food = Number.MAX_SAFE_INTEGER;
  assert.throws(() => harvest(t));
  assert.equal(t.food, Number.MAX_SAFE_INTEGER);
});
