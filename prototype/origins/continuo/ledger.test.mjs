import assert from 'node:assert/strict';
import test from 'node:test';
import {
  advanceTurn, createGame, foundCamp, saveGame, restoreGame, setRoute, build, removeRoute,
  resolveShipments, restoreShipments,
} from './game.mjs';
import { recordChanges, summarizeLedger } from './ledger.mjs';

function fixture() {
  const seed = 'balance';
  const world = {
    seed, width: 2, regions: [{ id: 0 }, { id: 1 }],
    cells: Array.from({ length: 2 }, (_, id) => ({
      id, x: id, y: 0, region: id, river: false, elevation: 0,
      food: id === 0 ? 100 : 0, copper: 0, wood: 80, water: 0,
    })),
  };
  const game = foundCamp(foundCamp(createGame(seed), world, 0, 'Vega'), world, 1, 'Mina');
  return { world, game };
}

const good = (game, world, key, options) => summarizeLedger(game, world, options).rows.find((row) => row.key === key);

test('el día de cierre concilia producción, consumo, transferencias y coste de transporte', () => {
  const setup = fixture();
  const { world } = setup;
  let game = setRoute(setup.game, world, 0, 1, 'food', 4);
  game = advanceTurn(game, world);
  const old = { end: 1 };
  const total = good(game, world, 'food', old);
  assert.deepEqual([total.opening, total.production, total.consumption, total.imports, total.exports, total.closing], [0, 10, -12, 24, 0, 22]);
  const region = good(game, world, 'food', { ...old, scope: 'region', id: 0 });
  assert.equal(region.exports, -4);
  assert.equal(region.closing, 12);
  const camp = good(game, world, 'food', { ...old, scope: 'camp', id: 1 });
  assert.equal(camp.imports, 16);
  assert.equal(camp.closing, 10);
  assert.equal(good(game, world, 'wood', old).consumption, -1);

  game = advanceTurn(game, world);
  assert.equal(good(game, world, 'food', old).closing, 22);
  assert.equal(good(game, world, 'food').opening, 20);
  assert.deepEqual(restoreGame(saveGame(game), world).ledger, game.ledger);
});

test('la contabilidad guarda los costos de obra y no duplica el registro al envolver una acción', () => {
  const { world, game } = fixture();
  const played = advanceTurn(game, world);
  const after = build(played, world, 0, 'housing');
  const again = recordChanges(played, after, 'Cabañas', 'build');
  assert.equal(again, after);
  const wood = good(again, world, 'wood', { scope: 'camp', id: 0 });
  assert.equal(wood.consumption, -10);
  assert.equal(wood.closing, 3);
});

test('un intercambio externo aparece como importación y exportación en todos los ámbitos afectados', () => {
  const { world, game } = fixture();
  const traded = {
    ...game,
    camps: [{ ...game.camps[0], stock: { food: 8, wood: 8, copper: 2 } }, game.camps[1]],
  };
  const recorded = recordChanges(game, traded, 'Intercambio con una comunidad', 'trade');
  assert.equal(good(recorded, world, 'food').exports, -4);
  assert.equal(good(recorded, world, 'copper').imports, 2);
  assert.equal(good(recorded, world, 'copper', { scope: 'region', id: 1 }).imports, 0);
  const invalid = JSON.parse(saveGame(recorded));
  invalid.ledger[0].site = 999;
  assert.throws(() => restoreGame(JSON.stringify(invalid), world), /libro de existencias/);
});

test('las cargas pasan al tránsito, se restauran y se contabilizan al llegar aunque se cancele la ruta', () => {
  const { world, game } = fixture();
  const scheduled = setRoute({ ...game, hour: 24, shipments: [] }, world, 0, 1, 'food', 4);
  const closed = advanceTurn(scheduled, world);
  assert.equal(closed.shipments.length, 1);
  assert.deepEqual(closed.shipments[0], {
    from: 0, to: 1, good: 'food', quantity: 4, people: 1, start: 24, due: 31, path: [0, 1], title: 'Vega → Mina',
  });
  assert.equal(closed.camps[1].stock.food, 6);
  assert.equal(good(closed, world, 'food').closing, 18);
  assert.equal(good(closed, world, 'food').inTransit, 4);
  assert.equal(good(closed, world, 'food', { end: 1 }).internal, -4);
  assert.equal(good(closed, world, 'food', { scope: 'camp', id: 1 }).inTransit, 0);
  assert.equal(good(closed, world, 'wood', { end: 1 }).consumption, -1);

  const canceled = removeRoute(closed, closed.routes[0].id);
  const snapshot = saveGame(canceled);
  const raw = JSON.parse(snapshot);
  const restored = { ...restoreGame(snapshot, world), hour: raw.hour };
  assert.deepEqual(restoreShipments(raw.shipments, restored, world), closed.shipments);
  const invalid = [{ ...raw.shipments[0], due: 30 }];
  assert.throws(() => restoreShipments(invalid, restored, world), /cargas guardadas no son válidas/);
  const before = { ...restored, hour: 30, shipments: restoreShipments(raw.shipments, restored, world) };
  assert.equal(resolveShipments(before), before);
  const arrived = resolveShipments({ ...before, hour: 31 });
  assert.equal(arrived.shipments.length, 0);
  assert.equal(arrived.camps[1].stock.food, 10);
  assert.equal(good(arrived, world, 'food').internal, 4);
  assert.equal(good(arrived, world, 'food').closing, 22);
  assert.equal(good(arrived, world, 'food').inTransit, 0);
  assert.equal(good(arrived, world, 'food', { scope: 'camp', id: 1 }).imports, 4);
  assert.equal(resolveShipments(arrived), arrived);
});

test('El compromiso del cobertizo y la entrega no duplican el cierre libre', () => {
  const {game,world} = fixture();
  game.camps[0].craft = {start:0,due:12,product:'charcoal'};
  game.camps[0].stock.wood -= 2;
  game.camps[1].stock.charcoal = 1;
  game.ledger.push({site:1,peer:0,turn:game.turn,good:'charcoal',delta:1,kind:'transfer',label:'Entrega'});
  assert.equal(good(game,world,'wood').committed,2);
  assert.equal(good(game,world,'wood',{scope:'camp',id:1}).committed,0);
  assert.equal(good(game,world,'charcoal').delivered,1);
  assert.equal(good(game,world,'charcoal').closing,1);
});
