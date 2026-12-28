import { driver } from '../v4/clock.mjs';

const BASE_INTERVAL = 8_000;
const speeds = [
  [0.5, '½×'], [2, '2×'], [4, '4×'], [10, '10×'],
];
const hasShortage = (game) => game.camps.some(({ shortage }) => shortage > 0);

function nextMilestone(game) {
  const study = game?.study?.remaining ?? Infinity;
  const construction = (game?.camps ?? []).reduce(
    (earliest, camp) => Math.min(earliest, camp.construction?.remaining ?? Infinity),
    Infinity,
  );
  const turns = Math.min(study, construction);
  if (!Number.isFinite(turns)) return { turns: 5, label: '+5', hint: 'Avanzar cinco turnos' };
  let event = 'el próximo hito de investigación';
  if (construction < study) event = 'la finalización de la próxima obra';
  if (construction === study) event = 'la finalización de una obra y una investigación';
  return { turns, label: '▷|', hint: `Avanzar hasta ${event}` };
}

export function mountTimebar(root, step) {
  const page = root.ownerDocument;
  const time = page.defaultView;
  root.classList.add('timebar');
  root.setAttribute('role', 'group');
  root.setAttribute('aria-label', 'Tiempo de juego');
  root.innerHTML = `
    <span id="turn-label">Turno 1</span>
    <div class="timebar-controls">
      <button id="pause-turns" type="button" aria-label="Pausa" title="Pausa">⏸</button>
      <button id="play-turns" type="button" aria-label="Reproducir a velocidad normal" title="Un turno cada 8 segundos">1×</button>
      <select id="pace" aria-label="Otras velocidades">
        <option value="" disabled>Más</option>
        ${speeds.map(([value, name]) => `<option value="${value}">${name}</option>`).join('')}
      </select>
    </div>
    <div class="timebar-controls">
      <button id="turn" type="button" aria-label="Avanzar turno" title="Avanzar un turno">+1</button>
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
  const run = driver(
    () => { tick(); },
    (callback, delay) => time.setTimeout(callback, delay * BASE_INTERVAL / 1_000),
    (timer) => time.clearTimeout(timer),
  );

  function setSpeed(next) {
    speed = next && game?.camps.length && !page.hidden ? next : 0;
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
    label.textContent = `Turno ${game.turn}`;
    const occupied = game.camps.length > 0;
    for (const control of [playButton, pace, turnButton, milestone]) control.disabled = !occupied;
    const { hint, label: milestoneLabel } = nextMilestone(game);
    milestone.textContent = milestoneLabel;
    milestone.title = hint;
    milestone.setAttribute('aria-label', hint);
    if (speed && (!occupied || hasShortage(game))) pause();
  }

  function tick() {
    if (page.hidden || !game?.camps.length) {
      pause();
      return false;
    }
    const before = game.turn;
    let next;
    try {
      next = step();
    } catch (error) {
      pause();
      throw error;
    }
    if (!next || next.turn <= before) {
      pause();
      return false;
    }
    if (game !== next) render(next);
    if (hasShortage(next)) {
      pause();
      return false;
    }
    return true;
  }

  function manual(turns) {
    pause();
    for (let count = 0; count < turns; count++) {
      if (!tick()) break;
    }
  }

  stopButton.addEventListener('click', pause);
  playButton.addEventListener('click', () => setSpeed(1));
  pace.addEventListener('change', () => setSpeed(Number(pace.value)));
  turnButton.addEventListener('click', () => manual(1));
  milestone.addEventListener('click', () => manual(nextMilestone(game).turns));
  page.addEventListener('visibilitychange', () => {
    if (page.hidden) pause();
  });
  pause();
  return { render, pause };
}
