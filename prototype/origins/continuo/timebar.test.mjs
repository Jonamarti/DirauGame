import assert from 'node:assert/strict';
import test from 'node:test';
import { mountTimebar } from './timebar.mjs';

class Control extends EventTarget {
  attributes = new Map();

  setAttribute(name, value) {
    this.attributes.set(name, value);
  }

  getAttribute(name) {
    return this.attributes.get(name);
  }

  trigger(type = 'click') {
    this.dispatchEvent(new Event(type));
  }
}

function timebar(start, onTurn) {
  const timers = new Map();
  let nextTimer = 0;
  let game = start;
  const page = new EventTarget();
  page.hidden = false;
  page.defaultView = {
    setTimeout(callback, delay) {
      timers.set(++nextTimer, { callback, delay });
      return nextTimer;
    },
    clearTimeout(id) { timers.delete(id); },
  };

  const controls = new Map();
  const control = (id) => {
    if (!controls.has(id)) controls.set(id, new Control());
    return controls.get(id);
  };
  const root = new Control();
  root.ownerDocument = page;
  root.querySelector = (selector) => control(selector.slice(1));
  root.classList = new Set();

  const bar = mountTimebar(root, hours => {
    const end = (game.hour ?? (game.turn-1)*24) + hours;
    if (!onTurn) game = {...game, hour:end, turn:1+Math.floor(end/24)};
    else while (game.turn*24 <= end) {
      const updated = onTurn(game);
      if (!updated) return null;
      game = updated;
      if (game.camps.some(c=>c.shortage)) break;
    }
    bar.render(game);
    return game;
  });
  bar.render(game);

  function fire() {
    const [id, timer] = timers.entries().next().value;
    timers.delete(id);
    timer.callback();
  }
  return { bar, page, control, timers, fire, current: () => game };
}

const campaign = (study = null) => ({ turn: 1, camps: [{ shortage: 0 }], study });

test('reproduce horas cada segundo y descarta temporizadores cancelados', () => {
  const h = timebar(campaign());
  h.control('play-turns').trigger();
  assert.equal(h.control('play-turns').getAttribute('aria-pressed'), 'true');
  assert.equal([...h.timers.values()][0].delay, 1000);
  h.fire();
  assert.equal(h.current().hour, 1);
  assert.equal(h.control('turn-label').textContent, '01:00 · 01/01/1');

  h.control('pace').value = '4';
  h.control('pace').trigger('change');
  assert.equal(h.timers.size, 1);
  assert.equal([...h.timers.values()][0].delay, 250);
  const stale = [...h.timers.values()][0].callback;
  h.control('pause-turns').trigger();
  stale();
  assert.equal(h.current().hour, 1);
  assert.equal(h.timers.size, 0);
});

test('la página oculta pausa la reproducción y el regreso no la reanuda', () => {
  const h = timebar(campaign());
  h.control('play-turns').trigger();
  h.page.hidden = true;
  h.page.dispatchEvent(new Event('visibilitychange'));
  assert.equal(h.timers.size, 0);
  assert.equal(h.control('pause-turns').getAttribute('aria-pressed'), 'true');
  h.page.hidden = false;
  h.page.dispatchEvent(new Event('visibilitychange'));
  assert.equal(h.timers.size, 0);
});

test('el avance manual pausa y se detiene al completar la investigación', () => {
  const h = timebar(campaign({ remaining: 3 }), (game) => {
    const remaining = game.study?.remaining - 1;
    return { ...game, turn: game.turn + 1, study: remaining > 0 ? { remaining } : null };
  });
  h.control('play-turns').trigger();
  h.control('turn').trigger();
  assert.equal(h.current().turn, 2);
  assert.equal(h.timers.size, 0);
  assert.equal(h.control('next-milestone').textContent, '▷|');
  h.control('next-milestone').trigger();
  assert.equal(h.current().turn, 4);
  assert.equal(h.control('next-milestone').textContent, '+5d');
  h.control('next-milestone').trigger();
  assert.equal(h.current().turn, 9);
});

function progressProjects(game) {
  const progress = (job) => job?.remaining > 1 ? { ...job, remaining: job.remaining - 1 } : null;
  return {
    ...game,
    turn: game.turn + 1,
    camps: game.camps.map((camp) => ({ ...camp, construction: progress(camp.construction) })),
    study: progress(game.study),
  };
}

test('el salto elige el hito más cercano entre obras de varios campamentos y el estudio', () => {
  const h = timebar({
    ...campaign({ remaining: 4 }),
    camps: [{ shortage: 0, construction: { remaining: 5 } }, { shortage: 0, construction: { remaining: 2 } }],
  }, progressProjects);
  const milestone = h.control('next-milestone');
  assert.equal(milestone.textContent, '▷|');
  assert.match(milestone.getAttribute('aria-label'), /próxima obra/);
  milestone.trigger();
  assert.equal(h.current().turn, 3);
  assert.equal(h.current().camps[1].construction, null);
  assert.equal(h.current().camps[0].construction.remaining, 3);
  assert.match(milestone.getAttribute('aria-label'), /investigación/);
  milestone.trigger();
  assert.equal(h.current().turn, 5);
  assert.equal(h.current().study, null);
  assert.match(milestone.getAttribute('aria-label'), /próxima obra/);
  milestone.trigger();
  assert.equal(h.current().turn, 6);
  assert.equal(h.current().camps[0].construction, null);
  assert.equal(milestone.textContent, '+5d');
});

test('el salto informa de ambos hitos que coinciden en el mismo turno', () => {
  const h = timebar({
    ...campaign({ remaining: 2 }),
    camps: [{ shortage: 0 }, { shortage: 0, construction: { remaining: 2 } }],
  }, progressProjects);
  const milestone = h.control('next-milestone');
  assert.match(milestone.getAttribute('aria-label'), /obra y una investigación/);
  milestone.trigger();
  assert.equal(h.current().turn, 3);
  assert.equal(h.current().study, null);
  assert.equal(h.current().camps[1].construction, null);
});

test('la escasez interrumpe el avance por lotes y el error pausa un turno programado', () => {
  const scarcity = timebar(campaign(), (game) => ({
    ...game, turn: game.turn + 1, camps: [{ shortage: game.turn >= 2 ? 3 : 0 }],
  }));
  scarcity.control('next-milestone').trigger();
  assert.equal(scarcity.current().turn, 3);

  const error = timebar(campaign(), () => null);
  error.control('play-turns').trigger();
  error.control('turn').trigger();
  assert.equal(error.current().turn, 1);
  assert.equal(error.timers.size, 0);
  assert.equal(error.control('pause-turns').getAttribute('aria-pressed'), 'true');
});

test('sin campamentos la barra no programa turnos', () => {
  const h = timebar({ turn: 1, camps: [], study: null });
  assert.equal(h.control('turn').disabled, true);
  assert.equal(h.control('play-turns').disabled, true);
  assert.equal(h.control('pace').disabled, true);
  h.control('play-turns').trigger();
  assert.equal(h.timers.size, 0);
});

test('el salto de 30 días mantiene la hora y pausa el reloj', () => {
  const h = timebar({...campaign(), hour:7});
  h.control('play-turns').trigger();
  h.control('pace').value = 'skip-days';
  h.control('pace').trigger('change');
  assert.equal(h.current().hour,727);
  assert.equal(h.timers.size,0);
  assert.equal(h.control('pace').value,'');
});

test('un salto de treinta días respeta llegada y órdenes de cada encuentro', () => {
  for (const stage of ['travel','battle']) {
    const h = timebar({...campaign(), missions:[{key:'attack', stage, due:5}]});
    h.control('pace').value = 'skip-days';
    h.control('pace').trigger('change');
    assert.equal(h.current().hour,5);
  }
});

test('un estudio plurianual avanza en lotes cancelables y termina al cierre previsto', () => {
  const h = timebar(campaign({remaining:1100}), progressProjects);
  h.control('next-milestone').trigger();
  assert.equal(h.current().turn,91);
  h.control('pause-turns').trigger();
  assert.equal(h.timers.size,0);
  h.control('next-milestone').trigger();
  while (h.timers.size) h.fire();
  assert.equal(h.current().turn,1101);
  assert.equal(h.current().study,null);
  assert.equal(h.control('pause-turns').getAttribute('aria-pressed'),'true');
});

test('salto anual conserva hora y se interrumpe al ocultar la página o por hambre', () => {
  const h = timebar({...campaign(), hour:9});
  h.control('pace').value = 'skip-year';
  h.control('pace').trigger('change');
  while (h.timers.size) h.fire();
  assert.equal(h.current().hour,365*24+9);
  h.control('pace').value = 'skip-year';
  h.control('pace').trigger('change');
  h.page.hidden = true;
  h.page.dispatchEvent(new Event('visibilitychange'));
  assert.equal(h.timers.size,0);
  const low = timebar(campaign({remaining:500}), game => ({
    ...game,turn:game.turn+1,camps:[{shortage:game.turn === 100 ? 1 : 0}],
  }));
  low.control('next-milestone').trigger();
  low.fire();
  assert.equal(low.current().turn,101);
  assert.equal(low.timers.size,0);
});

test('el salto de un ensayo local usa su hora exacta, no el cierre de día',()=>{
  const h=timebar({...campaign({kind:'idea',due:15}),hour:11});
  h.control('next-milestone').trigger();
  assert.equal(h.current().hour,15);
});

test('hito de una parcela horaria: el reloj va al vencimiento y no a medianoche',()=>{
  const h=timebar({...campaign(),hour:11,camps:[{shortage:0,construction:{kind:'field-hour',due:37}}]});
  h.control('next-milestone').trigger();
  assert.equal(h.current().hour,37);
});
