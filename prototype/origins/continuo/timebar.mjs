import { driver } from '../v4/clock.mjs';

import {dateLabel} from './civil.mjs';
const BASE_INTERVAL = 1000;
const active = game => game?.camps.length || game?.missions?.length;
const now = game => game.hour ?? (game.turn-1)*24;
const speeds = [
  [0.5, '½×'], [2, '2×'], [4, '4×'], [10, '10×'],
];
const hasShortage = (game) => game.camps.some(({ shortage }) => shortage > 0);

function nextMilestone(game) {
  const study = game?.study?.kind==='idea' ? Infinity : game?.study?.remaining ?? Infinity;
  const construction = (game?.camps ?? []).reduce(
    (earliest, camp) => Math.min(earliest, camp.construction?.kind==='field-hour'?Infinity:camp.construction?.remaining ?? Infinity),
    Infinity,
  );
  const turns = Math.min(study, construction);
  const due = Math.min(...(game.missions ?? []).concat(game.shipments ?? [], game.returns ?? []).map(m => m.due),
    ...game.camps.map(camp => camp.craft?.due ?? Infinity), ...game.camps.map(c=>c.construction?.kind==='field-hour'?c.construction.due:Infinity), game.study?.kind==='idea'?game.study.due:Infinity);
  if (Number.isFinite(due) && due <= now(game) + turns * 24 - now(game)%24) {
    return {hours:due-now(game), label:'▷|', hint:'Avanzar al siguiente evento'};
  }
  if (!Number.isFinite(turns)) return { hours: 120, label: '+5d', hint: 'Avanzar cinco días' };
  let event = 'el próximo hito de investigación';
  if (construction < study) event = 'la finalización de la próxima obra';
  if (construction === study) event = 'la finalización de una obra y una investigación';
  return { hours: turns * 24 - now(game)%24, label: '▷|', hint: `Avanzar hasta ${event}` };
}

export function mountTimebar(root, step) {
  const page = root.ownerDocument;
  const time = page.defaultView;
  root.classList.add('timebar');
  root.setAttribute('role', 'group');
  root.setAttribute('aria-label', 'Tiempo de juego');
  root.innerHTML = `
    <span id="turn-label">00:00 · 01/01/1</span>
    <div class="timebar-controls">
      <button id="pause-turns" type="button" aria-label="Pausa" title="Pausa">⏸</button>
      <button id="play-turns" type="button" aria-label="Reproducir a velocidad normal" title="Una hora por segundo">1×</button>
      <select id="pace" aria-label="Otras velocidades">
        <option value="" disabled>Más</option>
        ${speeds.map(([value, name]) => `<option value="${value}">${name}</option>`).join('')}
        <option value="skip-days">Avanzar 30 días</option>
        <option value="skip-year">Avanzar 365 días</option>
      </select>
    </div>
    <div class="timebar-controls">
      <button id="hour-step" type="button" aria-label="Avanzar una hora">+1h</button>
      <button id="turn" type="button" aria-label="Avanzar un día" title="Avanzar un día">+1d</button>
      <button id="next-milestone" type="button">+5</button>
    </div>`;
  const find = (id) => root.querySelector('#' + id);
  const label = find('turn-label');
  const stopButton = find('pause-turns');
  const playButton = find('play-turns');
  const pace = find('pace');
  const turnButton = find('turn');
  const milestone = find('next-milestone');
  let game;
  let speed = 0;
  let jumpTimer;
  let jumpEnd = null;
  const run = driver(
    () => { tick(); },
    (callback, delay) => time.setTimeout(callback, delay * BASE_INTERVAL / 1_000),
    (timer) => time.clearTimeout(timer),
  );

  function setSpeed(next) {
    if (jumpTimer !== undefined) time.clearTimeout(jumpTimer);
    jumpTimer = undefined;
    jumpEnd = null;
    speed = next && active(game) && !page.hidden ? next : 0;
    run(speed);
    stopButton.setAttribute('aria-pressed', String(speed === 0));
    playButton.setAttribute('aria-pressed', String(speed === 1));
    pace.value = speed !== 0 && speed !== 1 ? String(speed) : '';
  }

  function pause() {
    setSpeed(0);
  }

  function render(next) {
    game = next;
    label.textContent = dateLabel(now(game));
    const occupied = Boolean(active(game));
    for (const control of [playButton, pace, find('hour-step'), turnButton, milestone]) control.disabled = !occupied;
    const { hint, label: milestoneLabel } = nextMilestone(game);
    milestone.textContent = milestoneLabel;
    milestone.title = hint;
    milestone.setAttribute('aria-label', hint);
    if ((speed || jumpEnd !== null) && (!occupied || hasShortage(game))) pause();
  }

  function tick(hours = 1) {
    if (page.hidden || !active(game)) {
      pause();
      return false;
    }
    const before = now(game);
    // Keep decision points reachable even during a month-long skip.
    const battleDue = Math.min(Infinity, ...(game.missions ?? [])
      .filter(m => m.key === 'attack' && m.stage !== 'return').map(m => m.due));
    let next;
    try {
      next = step(Math.min(hours, battleDue - before));
    } catch (error) {
      pause();
      throw error;
    }
    if (!next || now(next) <= before) {
      pause();
      return false;
    }
    if (game !== next) render(next);
    if (now(next) >= battleDue || hasShortage(next)) {
      pause();
      return false;
    }
    return true;
  }

  function manual(hours) {
    pause();
    if (hours <= 90 * 24) return tick(hours);
    // Each batch goes through the normal render/save path and yields to pause.
    jumpEnd = now(game) + hours;
    stopButton.setAttribute('aria-pressed', 'false');
    function batch() {
      jumpTimer = undefined;
      const before = now(game);
      const duration = Math.min(90 * 24, jumpEnd - before);
      if (!tick(duration) || jumpEnd === null || now(game) !== before + duration || now(game) >= jumpEnd) {
        pause();
        return;
      }
      const expected = game;
      jumpTimer = time.setTimeout(() => {
        if (game !== expected) pause();
        else batch();
      }, 16);
    }
    batch();
  }
  find('hour-step').addEventListener('click', () => manual(1));

  stopButton.addEventListener('click', pause);
  playButton.addEventListener('click', () => setSpeed(1));
  pace.addEventListener('change', () => {
    if (pace.value === 'skip-days') manual(30 * 24);
    else if (pace.value === 'skip-year') manual(365 * 24);
    else setSpeed(Number(pace.value));
  });
  turnButton.addEventListener('click', () => manual(24));
  milestone.addEventListener('click', () => manual(nextMilestone(game).hours));
  page.addEventListener('visibilitychange', () => {
    if (page.hidden) pause();
  });
  pause();
  return { render, pause };
}
