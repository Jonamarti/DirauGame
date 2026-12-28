import assert from 'node:assert/strict';
import { test } from 'node:test';
import { accessEffort, territory } from './territory.mjs';

function grid(width, height = 1, overrides = {}) {
  const cells = Array.from({ length: width * height }, (_, id) => ({
    id, x: id % width, y: Math.floor(id / width), region: id < 8 ? 0 : 1,
    biome: 'Llanura', elevation: 0, river: false, ...overrides[id],
  }));
  return { width, height, cells };
}

const camp = (id, population = 24, shortage = 0) => ({ id, population, shortage });
const game = (camps, tech = []) => ({ camps, tech });

test('el esfuerzo suma pendiente, altura, montaña y el cruce del cauce', () => {
  const { cells: [plain, summit] } = grid(2, 1, {
    1: { biome: 'Montaña', elevation: 72, river: true },
  });
  assert.equal(accessEffort(plain, summit), 13);
  assert.equal(accessEffort(summit, plain), 13);
});

test('control e influencia siguen el presupuesto, cruzan regiones y no cambian la partida', () => {
  const world = grid(28);
  const session = game([camp(0)]);
  const original = structuredClone({ world, session });
  const result = territory(session, world);
  assert.ok(result.zones instanceof Uint8Array);
  assert.ok(result.owners instanceof Int32Array);
  assert.deepEqual([...result.zones], [...Array(9).fill(2), ...Array(9).fill(1), ...Array(10).fill(0)]);
  assert.deepEqual([...result.owners], [...Array(18).fill(0), ...Array(10).fill(-1)]);
  assert.deepEqual({ world, session }, original);
});

test('el déficit encoge el alcance y caminos amplía el presupuesto', () => {
  const world = grid(28);
  const short = territory(game([camp(0, 24, 3)]), world);
  const roads = territory(game([camp(0)], ['roads']), world);
  assert.equal(short.zones[5], 2);
  assert.equal(short.zones[6], 1);
  assert.equal(short.zones[12], 0);
  assert.equal(roads.zones[10], 2);
  assert.equal(roads.zones[22], 1);
  assert.equal(roads.zones[23], 0);
  assert.ok(territory(game([camp(0, 0)]), world).owners.every(id => id === -1));
});

test('un camino puede rodear la altura, pero no atraviesa mar ni comunidades', () => {
  const world = grid(5, 2, { 1: { biome: 'Montaña', elevation: 72 }, 2: { biome: 'Mar', region: -1 } });
  const avoided = territory(game([camp(0)]), world);
  assert.equal(avoided.zones[1], 1);
  assert.equal(avoided.zones[2], 0);
  assert.equal(avoided.zones[3], 2);

  const blocked = territory(game([camp(0)]), world, [{ id: 7 }]);
  assert.equal(blocked.zones[7], 0);
  assert.equal(blocked.owners[7], -1);
  assert.equal(blocked.zones[3], 0);
});

test('el control supera la influencia y los empates son independientes del orden', () => {
  const world = grid(17);
  const local = territory(game([camp(13, 4), camp(0)]), world);
  assert.equal(local.zones[8], 2);
  assert.equal(local.owners[8], 0);
  const camps = [camp(0), camp(10)];
  const overlap = territory(game(camps), world);
  assert.equal(overlap.owners[5], 0);
  assert.equal(overlap.owners[6], 10);
  assert.deepEqual(territory(game([...camps].reverse()), world), overlap);
});
