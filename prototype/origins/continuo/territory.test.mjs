import assert from 'node:assert/strict';
import { test } from 'node:test';
import { accessEffort, territory, territoryReach } from './territory.mjs';
import { visibility } from './visibility.mjs';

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
  assert.ok(result.reinforced instanceof Uint8Array);
  assert.deepEqual([...result.zones], [...Array(9).fill(2), ...Array(9).fill(1), ...Array(10).fill(0)]);
  assert.deepEqual([...result.owners], [...Array(18).fill(0), ...Array(10).fill(-1)]);
  assert.ok(result.reinforced.every(value => value === 0));
  assert.deepEqual({ world, session }, original);
});

test('el déficit encoge el alcance y caminos amplía el presupuesto', () => {
  const world = grid(28);
  const short = territory(game([camp(0, 24, 3)]), world);
  const roads = territory(game([camp(0)], ['roads']), world);
  assert.equal(short.zones[5], 2);
  assert.equal(short.zones[6], 1);
  assert.equal(short.zones[12], 1);
  assert.equal(short.zones[13], 0);
  assert.equal(roads.zones[9], 2);
  assert.equal(roads.zones[19], 1);
  assert.equal(roads.zones[20], 0);
  assert.ok(territory(game([camp(0, 0)]), world).owners.every(id => id === -1));
});

test('el alcance crece con rendimientos decrecientes y caminos conserva los topes', () => {
  const baseline = territoryReach(24);
  const doubled = territoryReach(48);
  assert(doubled.local > baseline.local && doubled.local < baseline.local * 2);
  assert(doubled.exterior > baseline.exterior && doubled.exterior < baseline.exterior * 2);
  assert.deepEqual(territoryReach(24, true), { local: 9, exterior: 19 });
  assert.deepEqual(territoryReach(10_000), { local: 16, exterior: 30 });
  assert.deepEqual(territoryReach(10_000, true), { local: 16, exterior: 30 });
});

test('un vecino y un campamento con igual población proyectan el mismo alcance', () => {
  const world = grid(82);
  const result = territory(game([camp(0, 40)]), world, [{ id: 81, population: 40 }]);
  for (let distance = 0; distance <= 30; distance++) {
    assert.equal(result.zones[distance], result.zones[81 - distance]);
    if (result.zones[distance]) {
      assert.equal(result.owners[distance], 0);
      assert.equal(result.foreign[81 - distance], 81);
    }
  }
});

test('la población y los caminos amplían la vista hasta un radio de 16 celdas', () => {
  const world = grid(100, 4);
  const id = 121;
  const ordinary = visibility(game([camp(id)]), world);
  const large = visibility(game([camp(id, 10_000)], ['roads']), world);
  assert.equal(ordinary[id + 13], 2);
  assert.notEqual(ordinary[id + 14], 2);
  assert.equal(large[id + 16], 2);
  assert.notEqual(large[id + 17], 2);
});

test('un camino puede rodear la altura, pero no atraviesa mar ni comunidades', () => {
  const world = grid(5, 2, { 1: { biome: 'Montaña', elevation: 72 }, 2: { biome: 'Mar', region: -1 } });
  const avoided = territory(game([camp(0)]), world);
  assert.equal(avoided.zones[1], 1);
  assert.equal(avoided.zones[2], 0);
  assert.equal(avoided.zones[3], 2);

  const blocked = territory(game([camp(0)]), world, [{ id: 7 }]);
  assert.equal(blocked.zones[7], 2);
  assert.equal(blocked.foreign[7], 7);
  assert.equal(blocked.owners[7], -1);
  assert.equal(blocked.owners[3], -1);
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

test('la proyección permite diagonales y conserva cerradas las esquinas', () => {
  const world = grid(5, 5);
  const diagonal = territory(game([camp(0, 4)]), world);
  assert.equal(diagonal.zones[12], 2);
  assert.equal(diagonal.zones[18], 1);
  const narrow = grid(2, 2, { 2: { biome: 'Mar', region: -1 } });
  const corner = territory(game([camp(0)]), narrow, [{ id: 1 }]);
  assert.equal(corner.owners[3], -1);
  assert.equal(corner.foreign[3], 1);
});

test('el esfuerzo cambia con la dirección de la pendiente y con el bosque', () => {
  const width = 17;
  const slopes = Object.fromEntries(Array.from({ length: width }, (_, id) => [id, { elevation: id * 2 }]));
  const world = grid(width, 1, slopes);
  const uphill = territory(game([camp(0)]), world);
  const downhill = territory(game([camp(16)]), world);
  assert.equal(uphill.zones[7], 1);
  assert.equal(downhill.zones[9], 2);
  const woods = Object.fromEntries(Array.from({ length: width }, (_, id) => [id, { biome: 'Bosque' }]));
  assert.equal(territory(game([camp(0)]), grid(width, 1, woods)).zones[6], 1);
  assert.equal(territory(game([camp(0)]), grid(width)).zones[6], 2);
});

test('dos centros cercanos refuerzan el tramo intermedio dentro de su huella existente', () => {
  const world = grid(42, 3);
  const ids = [45, 63];
  const [a, b] = ids.map(id => territory(game([camp(id)]), world));
  const pair = territory(game(ids.map(id => camp(id))), world);
  assert.equal(a.zones[54], 1);
  assert.equal(b.zones[54], 1);
  assert.equal(pair.zones[54], 2);
  assert.equal(pair.reinforced[54], 1);
  assert.equal(pair.owners[54], 45);
  for (const [id, zone] of pair.zones.entries()) {
    assert.equal(zone > 0, Boolean(a.zones[id] || b.zones[id]));
    if (pair.reinforced[id]) {
      assert.equal(a.zones[id], 1);
      assert.equal(b.zones[id], 1);
      assert.ok(world.cells[id].x > 3 && world.cells[id].x < 21);
    }
  }
  assert.deepEqual(territory(game(ids.toReversed().map(id => camp(id))), world), pair);
});

test('la distancia y las barreras impiden refuerzos', () => {
  const distant = territory(game([camp(0), camp(22)]), grid(24));
  assert.equal(distant.zones[11], 1);
  assert.ok(distant.reinforced.every(value => value === 0));
  const walled = territory(game([camp(0), camp(18)]), grid(20), [{ id: 9 }]);
  assert.equal(walled.foreign[9], 9);
  assert.equal(walled.reinforced[9], 0);
  assert.ok(walled.reinforced.every(value => value === 0));
  const rough = grid(20, 1, { 9: { elevation: 70, biome: 'Montaña' } });
  const inaccessible = territory(game([camp(0), camp(18)]), rough);
  assert.ok(inaccessible.reinforced.every(value => value === 0));
});

test('el vecino compite por zona y esfuerzo sin reclamar un centro propio', () => {
  const world = grid(28, 1, { 22: { biome: 'Mar', region: -1 } });
  const session = game([camp(1)]);
  const neighbors = [{ id: 15 }, { id: 24 }];
  const result = territory(session, world, neighbors);
  assert.ok(result.foreign instanceof Int32Array);
  assert.equal(result.owners[1], 1);
  assert.equal(result.owners[8], 1);
  assert.equal(result.zones[8], 2);
  assert.equal(result.foreign[9], 15);
  assert.equal(result.zones[9], 2);
  assert.equal(result.owners[9], -1);
  assert.equal(result.foreign[21], 15);
  assert.equal(result.zones[22], 0);
  assert.equal(result.foreign[23], 24);
  assert.deepEqual(territory(session, world, neighbors.toReversed()), result);
  for (const [id, zone] of result.zones.entries()) {
    assert.equal(Number(result.foreign[id] >= 0) + Number(result.owners[id] >= 0), Number(zone > 0));
  }
});
