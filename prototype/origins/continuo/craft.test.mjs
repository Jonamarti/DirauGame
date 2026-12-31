import test from 'node:test';
import assert from 'node:assert/strict';
import { cancelCraft, craftQuote, resolveCraft, startCraft, validateCraft } from './craft.mjs';

function fixture() {
  const labor = { mode: 'manual', farmers: 0, gatherers: 0, loggers: 0, miners: 0, artisans: 1, porters: 0 };
  return { hour: 21, turn: 1, tech: ['tools'], camps: [
    { id: 8, population: 1, labor, buildings: ['woodshed'], stock: { wood: 2 } },
  ] };
}

test('Cobertizo · faltan materiales, instalación o adultos libres', () => {
  for (const change of [{ stock: { wood: 1 } }, { buildings: [] }, { watch: 1 },
    { children: [0] }, { population: 0 }, { labor: { mode: 'balanced' } }]) {
    const game = fixture();
    Object.assign(game.camps[0], change);
    const before = structuredClone(game);
    assert.ok(craftQuote(game, 8).reason);
    assert.throws(() => startCraft(game, 8));
    assert.deepEqual(game, before);
  }
  assert.throws(() => startCraft(fixture(), 99));
  assert.throws(() => cancelCraft(fixture(), 8));
});

test('Cobertizo · reserva exacta y cancelación sin duplicar la madera', () => {
  const game = fixture();
  const active = startCraft(game, 8);
  assert.equal(game.camps[0].stock.wood, 2);
  assert.equal(active.camps[0].stock.wood, 0);
  assert.throws(() => startCraft(active, 8));
  const cancelled = cancelCraft({ ...active, hour: 22 }, 8);
  assert.deepEqual(cancelled.camps, game.camps);
  assert.equal(cancelled.ledger.reduce((sum, e) => sum + e.delta, 0), 0);
  assert.throws(() => cancelCraft(cancelled, 8));
  assert.equal(craftQuote(cancelled, 8).reason, '');
});

test('Cobertizo · un tablón al cumplirse doce horas, una sola vez', () => {
  const active = startCraft(fixture(), 8);
  validateCraft(active);
  assert.deepEqual(active.camps[0].craft, { start: 21, due: 33 });
  const early = { ...active, hour: 32, turn: 2 };
  assert.equal(resolveCraft(early), early);
  assert.equal(early.camps[0].stock.boards, undefined);
  const completed = resolveCraft({ ...early, hour: 33 });
  assert.equal(resolveCraft(completed), completed);
  assert.deepEqual(completed.camps[0].stock, { wood: 0, boards: 1 });
  assert.equal(completed.camps[0].craft, undefined);
  assert.deepEqual(completed.ledger.map(e => [e.good, e.delta]), [['wood', -2], ['boards', 1]]);
  for (const craft of [null, { start: 21, due: 34 }, { start: 22, due: 34 }, { start: 9, due: 21 }]) {
    assert.throws(() => validateCraft({ ...active, camps: [{ ...active.camps[0], craft }] }));
  }
});

test('Cobertizos independientes · mismo vencimiento con cancelación local', () => {
  const game = fixture();
  game.camps.push({ ...fixture().camps[0], id: 9 });
  const active = startCraft(startCraft(game, 8), 9);
  const close = state => resolveCraft({ ...state, hour: 33, turn: 2 });
  const both = close(active);
  assert.deepEqual(both.camps.map(camp => camp.stock.boards), [1, 1]);
  assert.deepEqual(both.ledger.map(entry => entry.site), [8, 9, 8, 9]);
  const one = close(cancelCraft(active, 8));
  assert.deepEqual(one.camps[0], game.camps[0]);
  assert.deepEqual(one.camps[1], both.camps[1]);
});

test('Carbón vegetal · compromiso, devolución, recarga y producto único', () => {
  const game = fixture();
  assert.throws(() => startCraft(game, 8, 'unknown'));
  const active = startCraft(game, 8, 'charcoal');
  assert.equal(active.camps[0].stock.wood, 0);
  assert.deepEqual(cancelCraft(active, 8).camps, game.camps);
  const loaded = JSON.parse(JSON.stringify(active));
  validateCraft(loaded);
  const done = resolveCraft({...loaded, hour:33});
  assert.equal(done.camps[0].stock.charcoal, 3);
  assert.equal(resolveCraft(done), done);
  loaded.camps[0].craft.product = 'unknown';
  assert.throws(() => validateCraft(loaded));
});

test('Fundición · reserva ambos insumos, devuelve al cancelar y exige taller y tecnología', () => {
  const game = fixture();
  const camp = game.camps[0];
  camp.stock = { copper:0, ore:2, charcoal:1 };
  assert.throws(()=>startCraft(game,8,'copper'));
  camp.buildings = ['workshop'];
  assert.throws(()=>startCraft(game,8,'copper'));
  game.tech.push('copperwork','kilns');
  const batch = startCraft(game,8,'copper');
  assert.deepEqual(batch.camps[0].stock,{copper:0,ore:0,charcoal:0});
  assert.deepEqual(cancelCraft(batch,8).camps, game.camps);
  validateCraft(batch);
  assert.throws(()=>validateCraft({...batch,tech:['tools']}));
  const done = resolveCraft({...batch,hour:33});
  assert.equal(done.camps[0].stock.copper,1);
  assert.throws(()=>startCraft(done,8,'copper'));
  assert.deepEqual(done.ledger.map(e=>e.delta),[-2,-1,1]);
});

for (const [product, inputs, amount] of [
  ['tin', { tinOre: 2, charcoal: 1 }, 1],
  ['bronze', { copper: 3, tin: 1, charcoal: 1 }, 4],
  ['bronzeGear', { bronze: 1 }, 1],
]) {
  test('Metalurgia · ' + product + ' exige tecnología, reserva y devuelve cada material y acredita un único lote', () => {
    const game = fixture();
    const camp = game.camps[0];
    camp.stock = { ...inputs };
    game.tech.push('kilns', 'copperwork');
    camp.buildings = ['workshop'];
    if (product !== 'tin') {
      assert.throws(() => startCraft(game, 8, product), /Bronce/);
      game.tech.push('bronze');
    }
    const before = structuredClone(game);
    for (const good of Object.keys(inputs)) {
      camp.stock[good]--;
      assert.throws(() => startCraft(game, 8, product), /Falta/);
      camp.stock[good]++;
    }
    const active = JSON.parse(JSON.stringify(startCraft(game, 8, product)));
    assert.deepEqual(game, before);
    validateCraft(active);
    assert.throws(() => validateCraft({ ...active, tech: game.tech.slice(0, -1) }));
    assert.throws(() => validateCraft({ ...active, camps: [{ ...active.camps[0], buildings: [] }] }));
    for (const good of Object.keys(inputs)) assert.equal(active.camps[0].stock[good], 0);
    assert.deepEqual(cancelCraft(active, 8).camps, game.camps);
    const done = resolveCraft({ ...active, hour: 33 });
    assert.equal(done.camps[0].stock[product], amount);
    assert.equal(resolveCraft(done), done);
    assert.deepEqual(done.ledger.map(e => [e.good, e.delta]), [
      ...Object.entries(inputs).map(([good, n]) => [good, -n]), [product, amount],
    ]);
  });
}

test('Armas de bronce y mejoras térmicas afectan a los nuevos lotes sin cambiar los reservados', () => {
  const game = {...fixture(),pace:2};
  game.tech.push('kilns','copperwork','bronze');
  game.camps[0].buildings = ['workshop'];
  game.camps[0].stock = {bronze:1};
  assert.throws(()=>startCraft(game,8,'bronzeGear'),/Armas de bronce/);
  const old = startCraft({...game,pace:undefined},8,'bronzeGear');
  validateCraft({...old,pace:2});
  game.tech.push('bronzeWeapons');
  for (const [index,key] of ['bronzeHeat','ironHeat','steelHeat'].entries()) {
    game.tech.push(key);
    const active = startCraft(game,8,'bronzeGear');
    assert.equal(active.camps[0].craft.hours,11-index);
    validateCraft(active);
    assert.equal(craftQuote(game,8,'boards').hours,12);
  }
});
