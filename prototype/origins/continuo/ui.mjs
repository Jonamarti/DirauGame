import { generate } from './terrain.mjs';
import { createMap } from './map.mjs';
import {
  SAVE_KEY, DEFAULT_SEED, GOODS, FOOD_NEED, createGame, foundCamp, setRoute, removeRoute,
  advanceTurn, production, transportCost, restoreGame, saveGame,
} from './game.mjs';

const element = (id) => document.getElementById(id);
const escape = (value) => String(value).replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);
const option = (value, label) => new Option(label, value);
const map = createMap(element('map'), selectCell);
let game = createGame(DEFAULT_SEED);
let world;
let selectedId;
let feedbackTimer;
let pendingSeed;
let unreadableSave = false;

const TERRAIN_KEY = [
  ['#406a6d', 'Mar'], ['#baa87e', 'Costa'], ['#a9a670', 'Llanura'],
  ['#b4a170', 'Estepa'], ['#a7a26c', 'Valle fluvial'], ['#648564', 'Bosque'],
  ['#999082', 'Montaña'],
];
const LAYER_KEYS = {
  terrain: TERRAIN_KEY,
  score: [['#926046', 'Aptitud baja'], ['#847d53', 'Media'], ['#759a60', 'Alta']],
  copper: [['#777d6c', 'Cobre escaso'], ['#a7875d', 'Medio'], ['#d8914e', 'Abundante']],
};

function feedback(message, error = false) {
  const box = element('feedback');
  box.textContent = message;
  box.dataset.error = error;
  window.clearTimeout(feedbackTimer);
  feedbackTimer = window.setTimeout(() => { box.textContent = ''; }, error ? 8000 : 4000);
}

function store() {
  if (unreadableSave) {
    feedback('El guardado anterior se conserva. Cambia de semilla para sustituirlo.', true);
    return;
  }
  try {
    localStorage.setItem(SAVE_KEY, saveGame(game));
    unreadableSave = false;
    element('save-status').textContent = 'Guardado en este navegador';
  } catch {
    element('save-status').textContent = 'Guardado local no disponible';
    feedback('El navegador no pudo guardar los cambios.', true);
  }
}

function updateWorld() {
  const regions = element('region');
  regions.replaceChildren(option('', 'Todas las regiones'), ...world.regions.map(({ id, name }) => option(id, name)));
  element('seed').value = game.seed;
  element('coord-x').max = world.width;
  element('coord-y').max = world.height;
  element('map-count').textContent = `${world.regions.length} regiones · ${world.width} × ${world.height}`;
  render();
  map.home();
}

function regionCenter(region) {
  return Math.round(region.y) * world.width + Math.round(region.x);
}

function defaultSite() {
  return game.camps[0]?.id ?? world.cells.reduce((best, cell) => cell.region >= 0 && cell.score > best.score ? cell : best, { score: -Infinity }).id;
}

function renderSite() {
  const cell = world.cells[selectedId];
  if (!cell) return;
  const camp = game.camps.find((entry) => entry.id === selectedId);
  const region = world.regions.find((entry) => entry.id === cell.region);
  const water = cell.region < 0 || cell.river;
  let apt = cell.viable ? 'Buena aptitud para fundar' : 'Aptitud limitada para fundar';
  if (water) apt = cell.river ? 'Cauce fluvial' : 'Mar abierto';
  const forecast = production(cell);
  const balance = forecast.food - FOOD_NEED;
  const signedBalance = balance > 0 ? '+' + balance : String(balance).replace('-', '−');
  const resources = [['Alimento', cell.food], ['Madera', cell.wood], ['Cobre', cell.copper], ['Agua', cell.water]];
  const metrics = resources.map(([label, amount]) =>
    `<div class="metric"><dt>${label}</dt><dd><span class="meter" aria-hidden="true"><i style="width:${amount}%"></i></span><strong>${amount}</strong></dd></div>`,
  ).join('');

  element('site').innerHTML = `
    <div class="site-intro">
      <div><h3>${escape(cell.biome)}</h3><p>${escape(region?.name ?? 'Mar abierto')} · (${cell.x + 1}, ${cell.y + 1})</p><p>${apt}</p></div>
      <div class="score"><strong>${cell.score}</strong><span>de 100</span></div>
    </div>
    <dl class="metrics" aria-label="Recursos estimados sobre 100">${metrics}</dl>
    ${water ? '' : `<p class="forecast"><strong>Alimento por turno</strong> · Produce ${forecast.food}, consume ${FOOD_NEED} · Saldo <strong class="${balance < 0 ? 'negative' : ''}">${signedBalance}</strong></p>`}
    <div class="notices">
      <div class="notice"><strong>Oportunidad</strong>${escape(cell.opportunity)}</div>
      <div class="notice risk"><strong>Riesgo</strong>${escape(cell.risk)}</div>
    </div>`;
  element('coord-x').value = cell.x + 1;
  element('coord-y').value = cell.y + 1;
  element('camp-name').disabled = Boolean(camp) || water;
  element('found-camp').disabled = Boolean(camp) || water;
  element('found-camp').textContent = camp ? `${camp.name} · fundado` : water ? 'Se requiere tierra firme' : 'Fundar campamento';
  element('inspect-region').hidden = element('region').value === '';
}

function renderCamps() {
  element('turn-label').textContent = `TURNO ${game.turn}`;
  element('turn').disabled = game.camps.length === 0;
  const camps = game.camps.map((camp) => {
    const cell = world.cells[camp.id];
    const produces = production(cell, camp.shortage);
    const stock = Object.entries(GOODS).map(([key, label]) => `${label} ${camp.stock[key]}`).join(' · ');
    const output = `Produce ${produces.food} alimento, ${produces.wood} madera y ${produces.copper} cobre · Consume ${FOOD_NEED} alimento`;
    const shortage = camp.shortage ? `<p class="shortage">Faltaron ${camp.shortage} de alimento en el último turno. La extracción de cobre baja este turno.</p>` : '';
    return `<li class="row-card camp-row"><div><button type="button" class="quiet" data-camp-id="${camp.id}">${escape(camp.name)}</button><span class="camp-coordinates">(${cell.x + 1}, ${cell.y + 1})</span><p>${output}</p><p><strong>Existencias</strong> · ${stock}</p>${shortage}</div></li>`;
  });
  element('camps').innerHTML = camps.length
    ? `<ul class="list">${camps.join('')}</ul>`
    : '<p class="empty">Funda un campamento en tierra firme para empezar a producir.</p>';
}

function renderLogistics() {
  const enoughCamps = game.camps.length > 1;
  element('route-form').hidden = !enoughCamps;
  if (enoughCamps) {
    const selects = [element('route-from'), element('route-to')];
    selects.forEach((select, index) => {
      const current = select.value;
      select.replaceChildren(...game.camps.map(({ id, name }) => option(id, name)));
      select.value = game.camps.some(({ id }) => String(id) === current) ? current : game.camps[index].id;
    });
  }

  const campNames = new Map(game.camps.map(({ id, name }) => [id, name]));
  const routes = game.routes.map(({ id, from, to, good, quantity, path, effort }) => {
    const cost = transportCost(effort, quantity);
    return `<li class="row-card route-row"><div><strong>${escape(campNames.get(from))} → ${escape(campNames.get(to))}</strong><p>${GOODS[good]} · hasta ${quantity} por turno</p><p>${path.length - 1} pasos · ${effort} de esfuerzo · ${cost} de madera al enviar la carga completa</p></div><button type="button" class="quiet" data-route-id="${id}" aria-label="Cancelar ruta de ${GOODS[good]}">Cancelar</button></li>`;
  });
  element('routes').innerHTML = routes.length
    ? `<ul class="list">${routes.join('')}</ul>`
    : `<p class="empty">${enoughCamps ? 'El coste en madera depende de la carga y del terreno atravesado.' : 'Con dos campamentos conectados por tierra puedes programar suministros cada turno.'}</p>`;
}

function renderEvents() {
  element('events').innerHTML = game.events.length
    ? `<ol class="events">${game.events.map((event) => `<li>${escape(event)}</li>`).join('')}</ol>`
    : '<p class="empty">Aquí se anotan las fundaciones, los envíos y las faltas de alimento.</p>';
}

function render() {
  renderSite();
  renderCamps();
  renderLogistics();
  renderEvents();
  map.update(world, game.camps, selectedId, game.routes);
}

function selectCell(id, focus = false) {
  if (!world?.cells[id]) return;
  selectedId = id;
  element('camp-name').value = '';
  renderSite();
  map.update(world, game.camps, selectedId, game.routes);
  if (focus) map.focusCell?.(id);
}

function apply(command, message) {
  try {
    game = command();
    render();
    feedback(message);
    store();
  } catch (error) {
    feedback(error.message, true);
  }
}

function begin(seed) {
  const nextWorld = generate(seed);
  world = nextWorld;
  unreadableSave = false;
  game = createGame(seed);
  selectedId = defaultSite();
  updateWorld();
  feedback('Mundo generado.');
  store();
}

element('seed-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const seed = element('seed').value.trim();
  if (!seed) {
    feedback('Escribe una semilla.', true);
    return;
  }
  if (seed === game.seed && !unreadableSave) {
    feedback('Ya estás explorando esta semilla.');
    return;
  }
  if (game.camps.length || unreadableSave) {
    pendingSeed = seed;
    element('seed-dialog').showModal();
  } else {
    begin(seed);
  }
});
element('seed-dialog').addEventListener('close', () => {
  if (element('seed-dialog').returnValue === 'generate') begin(pendingSeed);
  else element('seed').value = game.seed;
  element('seed-dialog').returnValue = '';
});

element('region').addEventListener('change', () => {
  const value = element('region').value;
  if (value === '') {
    map.home();
    renderSite();
    return;
  }
  const region = world.regions.find(({ id }) => id === Number(value));
  selectCell(regionCenter(region));
  map.focus(region.id);
});
element('inspect-region').addEventListener('click', () => {
  const region = world.regions.find(({ id }) => id === Number(element('region').value));
  if (region) {
    selectCell(regionCenter(region));
    map.focus(region.id);
  }
});
element('layer').addEventListener('change', renderLayer);
function renderLayer() {
  const key = element('layer').value;
  const items = LAYER_KEYS[key];
  element('legend').innerHTML = items.map(([color, name]) =>
    `<span class="legend-item"><i class="legend-sample" style="background:${color}"></i>${name}</span>`,
  ).join('');
  map.layer(key);
}
element('map-home').addEventListener('click', () => {
  element('region').value = '';
  renderSite();
  map.home();
});
element('zoom-in').addEventListener('click', () => map.zoom(1.35));
element('zoom-out').addEventListener('click', () => map.zoom(1 / 1.35));
element('coordinates-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const x = Number(element('coord-x').value) - 1;
  const y = Number(element('coord-y').value) - 1;
  selectCell(y * world.width + x, true);
});

element('map').addEventListener('keydown', (event) => {
  const delta = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
  if (!delta) return;
  event.preventDefault();
  const cell = world.cells[selectedId];
  const x = Math.max(0, Math.min(world.width - 1, cell.x + delta[0]));
  const y = Math.max(0, Math.min(world.height - 1, cell.y + delta[1]));
  selectCell(y * world.width + x, true);
});

element('camp-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const name = element('camp-name').value;
  apply(() => foundCamp(game, world, selectedId, name), 'Campamento fundado.');
});
element('camps').addEventListener('click', (event) => {
  const button = event.target.closest('[data-camp-id]');
  if (button) selectCell(Number(button.dataset.campId), true);
});
element('turn').addEventListener('click', () => apply(() => advanceTurn(game, world), 'Turno resuelto.'));
element('route-good').replaceChildren(...Object.entries(GOODS).map(([id, label]) => option(id, label)));
element('route-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const from = Number(element('route-from').value);
  const to = Number(element('route-to').value);
  const good = element('route-good').value;
  const quantity = element('route-amount').valueAsNumber;
  apply(() => setRoute(game, world, from, to, good, quantity), 'Suministro programado para cada turno.');
});
element('routes').addEventListener('click', (event) => {
  const button = event.target.closest('[data-route-id]');
  if (button) apply(() => removeRoute(game, button.dataset.routeId), 'Ruta cancelada.');
});

try {
  const saved = localStorage.getItem(SAVE_KEY);
  if (saved !== null) {
    unreadableSave = true;
    const { seed } = JSON.parse(saved);
    if (typeof seed !== 'string' || !seed.trim() || seed.length > 64) throw new Error('Semilla no válida.');
    const savedWorld = generate(seed);
    game = restoreGame(saved, savedWorld);
    world = savedWorld;
    unreadableSave = false;
  }
} catch {
  element('save-status').textContent = unreadableSave ? 'Guardado local no recuperado' : 'Guardado local no disponible';
  feedback(unreadableSave ? 'El guardado anterior no se pudo abrir.' : 'El navegador no permite leer el guardado.', true);
}

world ??= generate(game.seed);
selectedId = defaultSite();
updateWorld();
renderLayer();
