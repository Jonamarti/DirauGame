import {regionalScenario,selectRegionalGroup,startRegionalSurvey,cancelRegionalSurvey,startAcornProcessing,ACORN_BATCH,createRegional,visibleRegional,regionalGroupLabel} from './regional-food.mjs';
import {CROP_PROFILE,WILD_PROFILE,isCropProfile, LAB_PROFILES, selectLabProfile, labSaveKey, assertLabMatch} from './lab-profile.mjs';
import {ATLAS_PILOT} from './knowledge-pilot.mjs';
import {OPENING_50,selectOpeningProfile} from './opening-profile.mjs';
import { startCraft, cancelCraft } from './craft.mjs';
import { awayPorters } from './demography.mjs';
import {mountPopulation, rateLabel} from './population-ui.mjs';
import {mountResearchPlan} from './research-ui.mjs';
import {eraName, technologies} from './development.mjs';
import {start, elapse, loadCampaign} from './calendar.mjs';
import {dateLabel,civil} from './civil.mjs';
import {CROP_SPEC} from './crop-cycle.mjs';
import {SOURCES,sourceSpec} from './wild-food.mjs';
import {UNIT} from './shifts.mjs';
import {visibility, tribalOrigin, observedNeighbors, minScoutRadius, maxScoutRadius, defaultScoutRadius} from './visibility.mjs';
import {foundationHours, initialPopulation, scoutQuote, planScout, planFoundation, planContact, foundationQuote, contactQuote, orderCharge, retreatRaid} from './missions.mjs';
import {mountEconomy} from './economy-ui.mjs';
import { mountTimebar } from './timebar.mjs';
import {adultPopulation, demographicOutlook, reservedPlaces, setFamilyAid} from "./demography.mjs";
import { territory, territoryReach, fedPopulation } from './territory.mjs';
import { generate } from './terrain.mjs';
import { neighbors, bestKit, raidKits } from './politics.mjs';
import { mountDevelopment } from './campaign-ui.mjs';
import { urbanOwner, plotSummary } from './development.mjs';
import { createMap, foreignMapColor, neighborMapColors, tribeColors } from './map.mjs';
import {
  TRIBES, setLabor, setWatch, chooseTribe, SAVE_KEY as BASE_SAVE_KEY, DEFAULT_SEED, GOODS, setRoute, removeRoute,
  campFoodNeed, campProduction, enableShifts, enableCropParcel, sowCropParcel, selectWildSource, shipmentQuote, saveGame,
} from './game.mjs';

const element = (id) => document.getElementById(id);
const escape = (value) => String(value).replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);
const smallScreen = window.matchMedia('(max-width: 720px)');
function fitDetails() {
  for (const id of ['map-extra','site-extra']) element(id).open = !smallScreen.matches;
}
fitDetails();
smallScreen.addEventListener('change', fitDetails);
const option = (value, label) => new Option(label, value);
const map = createMap(element('map'), selectCell);
const renderDevelopment = mountDevelopment(element('development'), apply);
const renderPopulation = mountPopulation(element('camps'), apply);
const renderResearchPlan = mountResearchPlan(element('research-plan'),apply);
const renderEconomy = mountEconomy(element('balances'), (id, plan) =>
  apply(() => setLabor(game, id, plan), 'Reparto de trabajo actualizado.'),
  (id, cancel, product) => apply(() => cancel ? cancelCraft(game, id) : startCraft(game, id, product),
    cancel ? 'Madera devuelta.' : 'Encargo iniciado.'),
  id => apply(() => enableShifts(game, id), 'Jornadas por horas configuradas.'));
const labId = new URLSearchParams(location.search).get('lab') ?? undefined;
const SAVE_KEY = labSaveKey(BASE_SAVE_KEY,labId);
function newGame(seed,tribe){const base=start(seed,tribe,2,OPENING_50);return labId===undefined?base:selectLabProfile(base,labId);}
if(labId!==undefined){const p=LAB_PROFILES.find(p=>p.id===labId);element('lab-mode').hidden=false;element('lab-mode').textContent=labId===WILD_PROFILE?'LABORATORIO · Fuentes silvestres y cultivo · guardado independiente':labId===CROP_PROFILE?'LABORATORIO · Cultivo y cosecha experimental · guardado independiente':`LABORATORIO · Preparación del terreno: hasta ${p.percent} % menos tiempo · guardado independiente`;}
let game = newGame(DEFAULT_SEED,0);
let world;
let selectedId;
let feedbackTimer;
let pendingSeed;
let unreadableSave = false;
let confirmedBytes = null;
let writerState = 'pending';
let releaseWriter;
let storageReadable = true;
const conflictText = 'Guardado protegido: otra pestaña tiene cambios. Exporta esta copia o recarga.';

const lowReserve = camp => camp.stock.food < 2 * campFoodNeed(camp);
const stopAtClose = state => element('reserve-pause').checked && state.camps.some(lowReserve);

const timebar = mountTimebar(element('clock'), hours => {
  const previous = game;
  const next = apply(() => elapse(game, world, hours, stopAtClose));
  if (next) announceChanges(previous, next);
  if (next?.camps.some(camp => camp.shortage)) {
    feedback('Tiempo en pausa por falta de alimento. Revisa los suministros.', true);
  } else if (next && next.hour % 24 === 0 && stopAtClose(next)) {
    timebar.pause();
    feedback('Tiempo en pausa por reservas bajas. Consulta el registro.', true);
  }
  return next;
});
const pause = timebar.pause;
const tabs = Array.from(element('tabs').querySelectorAll('[role=tab]'));
const panels = tabs.map(tab => element(tab.getAttribute('aria-controls')));
function openTab(id, focus = false) {
  const index = panels.findIndex(panel => panel.id === id);
  if (index < 0) return;
  tabs.forEach((tab, i) => {
    tab.setAttribute('aria-selected', String(i === index));
    tab.tabIndex = i === index ? 0 : -1;
    panels[i].hidden = i !== index;
  });
  if (id === 'war' || id === 'relations') {
    element(id).append(element('foreign-actions'));
    renderContact();
  }
  if (focus) tabs[index].focus({preventScroll:true});
  if (location.hash !== '#' + id && (id !== 'territory' || location.hash)) history.replaceState(null, '', '#' + id);
  if (element('tabs').getBoundingClientRect().top < 0) element('clock').parentElement.scrollIntoView();
}
tabs.forEach((tab, i) => {
  const panel = panels[i];
  tab.id = 'tab-' + panel.id;
  panel.setAttribute('role','tabpanel');
  panel.setAttribute('aria-labelledby',tab.id);
  panel.tabIndex = 0;
  tab.addEventListener('click', () => openTab(panel.id));
  tab.addEventListener('keydown', event => {
    const next = {ArrowRight:i+1, ArrowLeft:i-1, Home:0, End:tabs.length-1}[event.key];
    if (next === undefined) return;
    event.preventDefault();
    openTab(panels[(next + tabs.length) % tabs.length].id, true);
  });
});
document.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"]');
  if (!link || !panels.some(panel => '#' + panel.id === link.hash)) return;
  event.preventDefault();
  openTab(link.hash.slice(1), true);
});
element('manage').addEventListener('click', () => {
  pause();
  element('settings').showModal();
});
element('settings').addEventListener('close', () => { element('seed').value = game.seed; });

let lastGame, coverage, sightGame, sight;
function vision() {
  if (sightGame !== game) {
    sight = visibility(game,world);
    sightGame = game;
  }
  return sight;
}
const starting = () => !game.camps.length && !game.missions.length;
const knownNeighbors = () => observedNeighbors(game,world);
const coordinates = id => {
  const cell = world.cells[id];
  return `(${cell.x+1}, ${cell.y+1})`;
};
const foundationStages = {travel:'En camino', survey:'La tribu ha llegado. Reconociendo el terreno', work:'Construyendo el campamento', return:'De regreso'};
const raidMilestones = {travel:'Llegada', battle:'Próxima ronda', return:'Regreso'};
const raidEta = (mission, hour) => `${raidMilestones[mission.stage]} en ${mission.due-hour} h`;
function announceChanges(before, after) {
  const messages = [];
  for (const key of after.tech.filter(k=>!before.tech.includes(k))) {
    messages.push(`Descubrimiento · ${technologies(after.pace)[key].name}.`);
  }
  if (eraName(before.tech)!==eraName(after.tech)) messages.push(`Nueva etapa · ${eraName(after.tech)}.`);
  for (const camp of before.camps) {
    const current = after.camps.find(c=>c.id===camp.id);
    for(const key of current?.knowledgeObservation?.state.known??[]) {
      if(!camp.knowledgeObservation?.state.known.includes(key))messages.push(`Conocimiento local adquirido · ${ATLAS_PILOT[key].name} en ${camp.name}.`);
    }
    if (camp.construction && current?.buildings.length > camp.buildings.length) {
      messages.push(`Obra terminada · ${camp.construction.name} en ${camp.name} ${coordinates(camp.construction.cellId ?? camp.id)}.`);
    }
  }
  for (const mission of before.missions) {
    if (mission.key !== 'attack' || mission.stage === 'return') continue;
    const current = after.missions.find(m => m.key === 'attack' && m.to === mission.to);
    const report = after.politics[mission.to]?.lastRaid;
    if (report && report !== before.politics[mission.to]?.lastRaid && current?.stage !== 'battle') messages.push(report.message);
    else if (mission.stage === 'travel' && current?.stage === 'battle') {
      pause();
      messages.push(`${mission.title} · Comienza el combate.`);
    }
  }
  for (const old of before.missions.filter(m => m.kind === 'foundation')) {
    const current = after.missions.find(m => m.kind === 'foundation' && m.to === old.to);
    if (current?.stage === old.stage) continue;
    if (current) messages.push(old.title + ' · ' + foundationStages[current.stage] + '.');
    else if (after.camps.some(camp => camp.id === old.to)) messages.push(`Se ha fundado ${old.title} en ${coordinates(old.to)}.`);
    else messages.push(`La expedición a ${old.title} ha terminado sin fundar.`);
  }
  if (!before.camps.length && after.camps.length && element('layer').value === 'score') {
    element('layer').value = 'terrain';
    renderLayer();
  }
  if (!messages.length) return;
  const box = element('arrival');
  box.querySelector('span').textContent = messages.join(' ');
  box.hidden = false;
  if (box.getBoundingClientRect().top < 42) feedback(box.querySelector('span').textContent);
}
element('arrival').querySelector('button').onclick = () => { element('arrival').hidden = true; };
element('locate-origin').onclick = () => showOnMap(tribalOrigin(game,world));
element('agenda').onclick = event => {
  const charge = event.target.closest('[data-charge]');
  if (charge) {
    pause();
    const to = Number(charge.dataset.charge);
    confirmAction('Asalto en la próxima ronda', 'Una vez por combate. +2 de presión y −18 de moral adicional. Si la moral queda en 25 o menos, la milicia se retirará.', () =>
      apply(() => orderCharge(game, to), 'Asalto ordenado para la próxima ronda.'));
    return;
  }
  const retreat = event.target.closest('[data-retreat]');
  if (retreat) {
    pause();
    const before = game;
    const after = apply(() => retreatRaid(game, world, Number(retreat.dataset.retreat)), 'Retirada ordenada. El grupo regresa al campamento.');
    if (after) announceChanges(before, after);
    return;
  }
  const raidButton = event.target.closest('[data-raid]');
  if (raidButton) {
    const raid = game.missions.find(m => m.key === 'attack' && m.to === Number(raidButton.dataset.raid));
    if (raid) {
      openTab('territory');
      map.focusMission(raid);
      element('map').focus({preventScroll:true});
      element('map').scrollIntoView({block:'center'});
    }
    return;
  }
  const target = event.target.closest('[data-destination]');
  if (target) showOnMap(Number(target.dataset.destination));
};
element('scout-radius').replaceChildren(...Array.from({length:maxScoutRadius-3}, (_, i) =>
  option(i+4, (i+4) + ' celdas')));
element('camp-people').replaceChildren(...Array.from({length:19}, (_, i) => option(i+6, i+6)));
const scoutRadius = () => Number(element('scout-radius').value);
const settlers = () => game.camps.length ? Number(element('camp-people').value) : undefined;
element('scout-radius').onchange = renderSite;
element('camp-people').onchange = renderSite;
element('scout').onclick = () => apply(() => planScout(game, world, selectedId, scoutRadius()), 'Exploradores en camino.');

function renderTerritory(contacts) {
  if (lastGame?.camps !== game.camps || lastGame?.tech !== game.tech || lastGame?.tribe !== game.tribe) {
    coverage = {...territory(game,world,neighbors(game,world)), color:tribeColors[game.tribe]};
    lastGame = game;
    document.documentElement.style.setProperty('--tribe', coverage.color);
  }
  const foreign = coverage.foreign[selectedId];
  const neighbor = contacts.find(n => n.id === foreign);
  const visible = vision();
  const zone = visible[selectedId] === 2 ? coverage.zones[selectedId] : 0;
  element('foreign-key').hidden = !coverage.foreign.some((id,i) => id >= 0 && visible[i] === 2 && coverage.zones[i] === 2);
  const source = game.camps.find(c => c.id === coverage.owners[selectedId]);
  const info = element('zone-info');
  info.hidden = !visible[selectedId];
  info.style.setProperty('--tribe', foreign >= 0 ? foreignMapColor : coverage.color);
  info.dataset.zone = String(zone === 2 ? 2 : 0);
  info.textContent = zone === 2 ? 'Control de ' + ((neighbor ?? source)?.name ?? 'otra comunidad')
    : visible[selectedId] === 2 ? 'En visión · Sin control civil' : 'Última exploración · Sin visión actual';
  if (zone === 2 && coverage.reinforced[selectedId]) info.textContent += ' · Refuerzo entre asentamientos';
  map.update(world, game.camps, selectedId, game.routes, contacts,
    element('show-zones').checked ? coverage : null, game.missions.concat(game.shipments.concat(game.returns ?? []).map(s => ({...s, stage:"travel"}))), game.hour, vision(), starting() ? tribalOrigin(game,world) : null);
}
element('show-zones').addEventListener('change', () => renderTerritory(knownNeighbors()));

element('tribe').replaceChildren(...TRIBES.map(t => option(t.id, t.name)));
element('tribe').addEventListener('change', event => {
  if (!canWrite()) { event.target.value = game.tribe; return; }
  game = {...chooseTribe(game, Number(event.target.value)), seen:[], neighborSightings:[]};
  selectedId = defaultSite();
  element('camp-name').value = '';
  render();
  map.focusCell(tribalOrigin(game,world),true);
  store();
});

const TERRAIN_KEY = [
  ['#406a6d', 'Mar'], ['#baa87e', 'Costa'], ['#a9a670', 'Llanura'],
  ['#b4a170', 'Estepa'], ['#a7a26c', 'Valle fluvial'], ['#648564', 'Bosque'],
  ['#999082', 'Montaña'],
];
const LAYER_KEYS = {
  terrain: TERRAIN_KEY,
  score: [['#c56351', 'Aptitud baja'], ['#d6bd65', 'Media'], ['#5da574', 'Alta']],
  copper: [['#777d6c', 'Cobre escaso'], ['#a7875d', 'Medio'], ['#d8914e', 'Abundante']],
};

function feedback(message, error = false) {
  const box = element('feedback');
  box.textContent = message;
  box.dataset.error = error;
  window.clearTimeout(feedbackTimer);
  feedbackTimer = window.setTimeout(() => { box.textContent = ''; }, error ? 8000 : 4000);
}

function protect(message = conflictText) {
  pause();
  element('save-status').textContent = message;
  feedback(message, true);
}
function canWrite(replaceUnreadable = false) {
  if (writerState !== 'owner') {
    protect(writerState === 'pending' ? 'Comprobando guardado, vuelve a intentar.' :
      writerState === 'unavailable' ? 'Guardado no disponible: exporta o recarga en un navegador compatible.' : conflictText);
    return false;
  }
  try {
    // Compare exact bytes, not turn: a deliberate import/restart may go backwards.
    if (localStorage.getItem(SAVE_KEY) !== confirmedBytes) {
      writerState = 'stale'; protect(); return false;
    }
  } catch {
    writerState = 'unavailable'; protect('Guardado local no disponible. Exporta tu copia.'); return false;
  }
  if (unreadableSave && !replaceUnreadable) {
    protect('El guardado anterior se conserva. Cambia de semilla para sustituirlo.'); return false;
  }
  return true;
}
function store() {
  if (!canWrite()) return false;
  try {
    const bytes = saveGame(game);
    localStorage.setItem(SAVE_KEY, bytes);
    confirmedBytes = bytes;
    unreadableSave = false;
    element('save-status').textContent = 'Guardado en este navegador';
    return true;
  } catch {
    protect('El navegador no pudo guardar los cambios. Exporta tu copia.');
    return false;
  }
}
function acquireWriter() {
  // Every cooperating document uses the same slot-specific lock. Never let a
  // stale reader silently take ownership of an older in-memory state.
  if (!storageReadable || !navigator.locks?.request) {
    writerState = 'unavailable'; protect('Guardado no disponible: exporta o recarga en un navegador compatible.'); return;
  }
  navigator.locks.request(SAVE_KEY, { ifAvailable: true }, lock => {
    if (writerState !== 'pending') return;
    if (!lock) { writerState = 'blocked'; protect(); return; }
    writerState = 'owner';
    if (!canWrite(true)) return;
    if (!unreadableSave) element('save-status').textContent = 'Guardado en este navegador';
    return new Promise(resolve => { releaseWriter = resolve; });
  }).catch(() => { writerState = 'unavailable'; protect('Guardado local no disponible. Exporta tu copia.'); });
}
window.addEventListener('storage', event => {
  if (event.key !== SAVE_KEY && event.key !== null) return;
  try {
    if (localStorage.getItem(SAVE_KEY) !== confirmedBytes) { writerState = 'stale'; protect(); }
  } catch {
    writerState = 'unavailable'; protect('Guardado local no disponible. Exporta tu copia.');
  }
});
window.addEventListener('pagehide', () => {
  // Pending acquisition must not turn a restored document into a writer.
  writerState = 'stale';
  releaseWriter?.(); releaseWriter = undefined;
});
window.addEventListener('pageshow', event => {
  if (event.persisted && writerState !== 'owner') protect('Guardado protegido: recarga para continuar.');
});

function updateWorld() {
  pause();
  element('scout-radius').value = String(defaultScoutRadius);
  element('camp-people').value = '10';
  const regions = element('region');
  regions.replaceChildren(option('', 'Todas las regiones'), ...world.regions.map(({ id, name }) => option(id, name)));
  element('seed').value = game.seed;
  element('coord-x').max = world.width;
  element('coord-y').max = world.height;
  element('map-count').textContent = `${world.regions.length} regiones · ${world.width} × ${world.height}`;
  element('neighbor').replaceChildren();
  element('envoy').replaceChildren();
  element('camp-name').value = '';
  render();
  element('arrival').hidden = true;
  element('layer').value = starting() ? 'score' : 'terrain';
  renderLayer();
  map.focusCell(starting() ? tribalOrigin(game,world) : selectedId, starting());
}

function regionCenter(region) {
  return Math.round(region.y) * world.width + Math.round(region.x);
}

function defaultSite() {
  const current = game.camps[0]?.id ?? game.missions.find(m => m.kind === 'foundation')?.to;
  if (current != null) return current;
  const origin = world.cells[tribalOrigin(game,world)];
  const visible = vision();
  const reserved = new Set(knownNeighbors().map(n => n.id));
  let best = origin, rating = -Infinity;
  for (const cell of world.cells) {
    if (!visible[cell.id] || cell.river || cell.region < 0 || reserved.has(cell.id)) continue;
    const distance = Math.hypot(cell.x-origin.x, cell.y-origin.y);
    if (distance > 6 || distance < 2) continue;
    const value = cell.score - distance + (cell.viable ? 100 : 0);
    if (value > rating) { best = cell; rating = value; }
  }
  return best.id;
}

function workStatus(camp) {
  const work = camp?.construction;
  if (!work) return '';
  const time = work.remaining === 1 ? '1 día' : work.remaining + ' días';
  return `<p class="forecast"><strong>En obra</strong> · ${escape(work.name)} · ${time}</p>`;
}

function renderSite() {
  const cell = world.cells[selectedId];
  if (!cell) return;
  const camp = urbanOwner(game, selectedId);
  const known = vision()[selectedId];
  const pending = game.missions.find(m => m.to === selectedId && m.kind === 'foundation');
  const scouting = game.missions.some(m => m.kind === 'scout' && m.to === selectedId);
  element('coord-x').value = cell.x + 1;
  element('coord-y').value = cell.y + 1;
  element('inspect-region').hidden = element('region').value === '';
  element('site-extra').hidden = !known;
  element('expansion-size').hidden = !game.camps.length;
  element('scout-plan').hidden = !game.camps.length || known === 2 || Boolean(pending) || scouting;
  if (!element('scout-plan').hidden) {
    const minimum = minScoutRadius(cell);
    const select = element('scout-radius');
    for (const opt of select.options) opt.disabled = Number(opt.value) < minimum;
    if (scoutRadius() < minimum) select.value = String(minimum);
    const quote = scoutQuote(game, world, selectedId, scoutRadius());
    element('scout-cost').textContent = `Mínimo por terreno · ${minimum} celdas. ${quote.reason || quote.cost}`;
    element('scout').disabled = Boolean(quote.reason);
  }
  if (!known) {
    const message = pending ? 'Expedición en marcha.' : scouting ? 'Exploradores en camino.' :
      'Se desconocen el terreno y sus recursos. Fundar aquí supone viajar a ciegas.';
    element('site').innerHTML = `<h3>Sin explorar · ${coordinates(selectedId)}</h3><p class="forecast">${message}</p>`;
    element('potential').replaceChildren();
    element('camp-form').hidden = Boolean(pending) || (!game.camps.length && !starting());
    element('camp-name').disabled = element('found-camp').disabled = false;
    element('found-camp').textContent = 'Fundar campamento';
    return;
  }
  const region = world.regions.find((entry) => entry.id === cell.region);
  const water = cell.region < 0 || cell.river;
  let apt = cell.viable ? 'Buena aptitud para fundar' : 'Aptitud limitada para fundar';
  if (water) apt = cell.river ? 'Cauce fluvial' : 'Mar abierto';
  const other = knownNeighbors().find(n => n.id === selectedId);
  const proposal = foundationQuote(game, world, selectedId, settlers());
  const reach = camp && territoryReach(fedPopulation(camp),game.tech.includes('roads'));
  const district = camp && camp.id !== selectedId;
  const siteCamp = camp ?? {id:cell.id, population:settlers() ?? initialPopulation(game), shortage:0, buildings:[]};
  const forecast = campProduction(game, world, siteCamp);
  const need = campFoodNeed(siteCamp);
  const balance = forecast.food - need;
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

    ${water || other ? '' : `<p class="forecast"><strong>Alimento por día</strong> · Produce ${forecast.food}, consume ${need} · Saldo <strong class="${balance < 0 ? 'negative' : ''}">${signedBalance}</strong></p>`}
    ${other ? `<div class="notice"><strong>${escape(other.name)} · ${escape(other.status)}</strong>${lastSeen(other)}<a href="#relations">Diplomacia</a> · <a href="#war">Guerra</a></div>` : ''}
    ${pending ? `<p class="forecast">${foundationStages[pending.stage]} · Faltan ${pending.complete-game.hour} h</p>` : !camp && !other && !water ? `<p class="forecast">${escape(proposal.reason || proposal.cost)}</p>` : ''}
    ${!water && !other ? `<p class="forecast">${escape(plotSummary(cell,camp,game,world))}</p>` : ''}
    ${known === 1 ? '<p class="forecast">Terreno explorado · Sin visión actual</p>' : ''}
    ${camp ? `<p class="forecast"><strong>${district ? 'Barrio de ' : ''}${escape(camp.name)}</strong> · <a href="#construction">Ver obras</a></p>
      <p class="forecast">Control civil · ${reach.local} puntos. Permite ampliar barrios contiguos. Depende de la población abastecida, los caminos y el terreno. Ver una celda o cruzarla con milicias no concede control.</p>` : ''}
    ${workStatus(camp)}
    ${camp ? '<a class="camp-link" href="#economy">Ver campamento y suministros →</a>' : ''}`;
  element('potential').innerHTML = `
    <dl class="metrics" aria-label="Recursos estimados sobre 100">${metrics}</dl>
    <div class="notices">
      <div class="notice"><strong>Oportunidad</strong>${escape(cell.opportunity)}</div>
      <div class="notice risk"><strong>Riesgo</strong>${escape(cell.risk)}</div>
    </div>`;
  element('camp-form').hidden = Boolean(camp || other || water || pending || (!game.camps.length && !starting()));
  element('camp-name').disabled = Boolean(camp || other || proposal.reason) || water;
  element('found-camp').disabled = Boolean(camp || other || proposal.reason) || water;
  element('found-camp').textContent = camp ? `${camp.name} · fundado` : other ? 'Comunidad vecina' : water ? 'Se requiere tierra firme' : 'Fundar campamento';
}

function renderCamps() {
  element('tribe').value = game.tribe;
  element('tribe').disabled = Boolean(game.camps.length || game.missions.length);
  element('camp-name').placeholder = game.camps.length ? 'Campamento' : TRIBES[game.tribe].home;
  const camps = game.camps.map((camp) => {
    const cell = world.cells[camp.id];

    const reserved = reservedPlaces(game,camp);
    const outlook = demographicOutlook(camp,reserved);
    const timing = outlook.blocked || (outlook.days === null
      ? 'La etapa fértil de las cohortes actuales termina antes del próximo nacimiento previsto.'
      : `Próximo nacimiento en unos ${outlook.days} días si se mantienen las condiciones.`);
    const aid = camp.familyAid && !outlook.supported ? ' · En pausa por falta de espacio o reservas' : '';
    const shortage = camp.shortage ? `<p class="shortage">Faltaron ${camp.shortage} de alimento en el último día. La extracción de cobre baja este día.</p>` : '';
    return `<li class="row-card camp-row"><div><button type="button" class="quiet" data-camp-id="${camp.id}">${escape(camp.name)}</button><span class="camp-coordinates">(${cell.x + 1}, ${cell.y + 1})</span><p>${camp.population} residentes · ${adultPopulation(camp)} adultos · ${camp.children?.length ?? 0} menores de 16 años · ${camp.capacity} plazas${reserved ? ' · ' + reserved + ' reservadas para el regreso' : ''}</p>
      <div class="births">
        <p><strong>Natalidad</strong> · ${outlook.blocked ? 'En pausa' : rateLabel(camp, outlook.rate)}</p>
        <progress value="${outlook.percent}" max="100" aria-label="Progreso hasta el próximo nacimiento"></progress>
        <p>${timing}</p>
        <label><input type="checkbox" data-aid="${camp.id}" ${camp.familyAid ? 'checked' : ''}> Ayuda a la natalidad${aid}</label>
        <p>+25 % tras 270 días · ${outlook.price} de alimento por 30 días de ayuda. Se conservan dos días de reserva.${outlook.prepaid ? ' Quedan ' + outlook.prepaid + ' días pagados.' : ''}</p>
      </div>${renderPopulation(game,world,camp)}${shortage}${workStatus(camp)}</div></li>`;
  });
  element('camps').innerHTML = camps.length
    ? `<ul class="list">${camps.join('')}</ul>`
    : '<p class="empty">Funda un campamento en tierra firme para empezar a producir.</p>';
}

element('camps').addEventListener('change', event => {
  const box = event.target.closest('[data-aid]');
  if (!box) return;
  const enabled = box.checked;
  if (!apply(() => setFamilyAid(game, Number(box.dataset.aid), enabled))) box.checked = !enabled;
  element('camps').querySelector(`[data-aid="${box.dataset.aid}"]`)?.focus({preventScroll:true});
});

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
  const routes = game.routes.map(route => {
    const { id, from, to, good, quantity, path, effort } = route;
    const quote = shipmentQuote(game, route);
    const capacity = quote.reason ? 'Faltan ' + quote.reason : quote.quantity + ' unidades';
    const cost = quote.fullCost;
    return `<li class="row-card route-row"><div><strong>${escape(campNames.get(from))} → ${escape(campNames.get(to))}</strong><p>${GOODS[good]} · hasta ${quantity} por día</p><p>${path.length - 1} pasos · ${effort} de esfuerzo · ${cost} de madera al enviar la carga completa</p><p>Con reservas actuales y sin otras rutas · ${capacity}</p></div><button type="button" class="quiet" data-route-id="${id}" aria-label="Cancelar ruta de ${GOODS[good]}">Cancelar</button></li>`;
  });
  element('routes').innerHTML = routes.length
    ? `<ul class="list">${routes.join('')}</ul>`
    : `<p class="empty">${enoughCamps ? 'El coste en madera depende de la carga y del terreno atravesado.' : 'Con dos campamentos conectados por tierra puedes programar suministros cada día.'}</p>`;
}

element('warnings').addEventListener('click', event => {
  const button = event.target.closest('[data-warning]');
  if (button) showOnMap(Number(button.dataset.warning));
});

function renderEvents() {
  const risks = game.camps.filter(c => c.shortage || lowReserve(c))
    .sort((a,b) => b.shortage - a.shortage);
  element('warnings').innerHTML = risks.map(c => {
    const message = c.shortage ? `Crisis · faltaron ${c.shortage} de alimento`
      : `Reserva baja · ${c.stock.food} de ${2 * campFoodNeed(c)}`;
    return `<button class="quiet" data-warning="${c.id}">${escape(c.name)} · ${message} · Ver en mapa</button>`;
  }).join('');
  element('events').innerHTML = game.events.length
    ? `<ol class="events">${game.events.map((event) => `<li>${escape(event)}</li>`).join('')}</ol>`
    : '<p class="empty">Aquí se anotan las fundaciones, los envíos y las faltas de alimento.</p>';
}

function renderCrop(){
  const panel=element('crop-panel');panel.hidden=!isCropProfile(labId);
  if(panel.hidden)return;
  const phases={empty:'Sin sembrar',sowing:'Sembrando',growing:'Creciendo',ripe:'Maduro',harvesting:'Cosechando',harvested:'Cosechado',lost:'Perdido'};
  element('crop-camps').innerHTML=game.camps.map(camp=>{
    const f=camp.buildings.findIndex((key,i)=>key==='field'&&(camp.buildingCells?.[i]??camp.id)===camp.id);
    const t=camp.cropTrial;
    const title=`<strong>${escape(camp.name)}</strong>`;
    if(!camp.shift)return `<li>${title}<p>Activa las jornadas por horas para sembrar; los agricultores no producen alimento instantáneo.</p></li>`;
    if(!t)return `<li>${title}<p>${f<0?'Construye primero un campo en la celda de la localidad.':'Una parcela terminada; kit experimental de dos semillas.'}</p><button type="button" class="quiet" data-crop-enable="${camp.id}" data-plot="${f}" ${f<0?'disabled':''}>Preparar parcela experimental</button></li>`;
    const month=civil(game.hour).month;
    const canSow=['empty','harvested','lost'].includes(t.phase)&&t.seeds>=CROP_SPEC.seedCost&&month>=3&&month<=5;
    return `<li>${title}<p>${phases[t.phase]} · Semillas: ${t.seeds} · Cosecha acumulada: ${t.harvestedFood}</p>
      <p>Siembra ${t.sow}/${CROP_SPEC.sowWork} h-persona · Crecimiento ${Math.floor(100*t.growth/CROP_SPEC.maturity)} % · Cuidados ${t.care}/${CROP_SPEC.careTarget} · Recolección ${t.harvest}/${CROP_SPEC.harvestWork}</p>
      <button type="button" class="quiet" data-crop-sow="${camp.id}" ${canSow?'':'disabled'}>Sembrar 2 semillas</button><p>Siembra marzo–mayo; recolección julio–octubre. Asigna agricultores para trabajar la parcela.</p></li>`;
  }).join('')||'<li>Funda una localidad para comenzar.</li>';
}
element('crop-panel').addEventListener('click',event=>{
  const enable=event.target.closest('[data-crop-enable]'),sow=event.target.closest('[data-crop-sow]');
  if(enable&&!enable.disabled)apply(()=>enableCropParcel(game,Number(enable.dataset.cropEnable),Number(enable.dataset.plot)),'Parcela experimental preparada.');
  if(sow&&!sow.disabled)apply(()=>sowCropParcel(game,Number(sow.dataset.cropSow)),'Siembra iniciada. No se ha producido alimento.');
});

function renderWild(){
 const panel=element('wild-panel');panel.hidden=labId!==WILD_PROFILE;
 if(panel.hidden)return;
 const labels={plants:'Recolectar plantas',game:'Cazar',fish:'Pescar',mixed:'Reparto estacional mixto'};
 element('wild-camps').innerHTML=game.camps.map(camp=>{
  const cell=world.cells[camp.id],capacity=sourceSpec(cell),stocks=camp.wildTrial?.stocks??capacity;
  if(camp.regionalConfig){
    const c=camp.regionalConfig,r=camp.regionalTrial??createRegional(cell,c.habitat,game.hour);
    const variant=c.habitat.includes('estuaryBedAccess')?'Estuario':'Interior';
    const active=r.processing?.active,ideas=camp.knowledgeObservation?.state.ideas??[],known=camp.knowledgeObservation?.state.known??[];
    const canProcess=known.includes('acornProcessing')&&camp.shift&&!active&&!c.survey&&r.pendingAcorns>=ACORN_BATCH.raw&&cell.water>0;
    return `<li><strong>${escape(camp.name)}</strong><p>Catálogo regional · ${variant} (escenario sintético).</p>
      <p>${camp.shift?'Fuente actual: '+escape(active?'tratando bellotas':c.survey?'reconociendo entorno':c.group?regionalGroupLabel(c.group):'sin seleccionar'):'Activa las jornadas por horas.'}</p>
      <p><button type="button" class="quiet" data-regional-site="${camp.id}" data-regional-survey="true" ${!camp.shift||c.survey||active?'disabled':''}>Reconocer entorno</button>
      ${c.survey?'Observación ('+c.survey.hours+'/8 horas-persona). No recolecta. <button type="button" class="quiet" data-regional-site="'+camp.id+'" data-regional-cancel="true">Cancelar reconocimiento</button>':''}</p>
      ${visibleRegional(r,c.known).map(k=>`<p>${escape(regionalGroupLabel(k))} · Reserva ${(r.stocks[k]/UNIT).toFixed(1)} / ${(r.capacity[k]/UNIT).toFixed(1)}
       <button type="button" class="quiet" data-regional-site="${camp.id}" data-regional-group="${k}" ${!camp.shift||active||k===c.group?'disabled':''}>${escape(regionalGroupLabel(k))}</button></p>`).join('')}
      ${r.pendingAcorns?`<p>Bellotas sin procesar: ${(r.pendingAcorns/UNIT).toFixed(1)} · no cuentan como raciones.</p>`:''}
      ${active?`<p>Tratamiento en curso: ${active.work}/${ACORN_BATCH.hours} horas-persona, requiere recolectores. No produce hasta completarse.</p>`:''}
      ${r.processing?.consumed?`<p>Tratadas: ${r.processing.output/UNIT} raciones · merma: ${r.processing.loss/UNIT}.</p>`:''}
      ${known.includes('acornProcessing')?`<button type="button" class="quiet" data-regional-site="${camp.id}" data-regional-process="true" ${canProcess?'':'disabled'}>Tratar 2 unidades de bellota</button>`:ideas.includes('acornProcessing')?'<p>Hay una idea de tratamiento disponible en Investigación.</p>':''}</li>`;
  }
  const scenario=!camp.shift&&!camp.shiftsPending&&!camp.resources&&capacity.fish>0?`<p>Catálogo regional de prueba: misma celda; elige conocimiento inicial o identifica recursos trabajando. No presupone presencia histórica.
   <button type="button" data-regional-site="${camp.id}" data-regional-scenario="coast">Estuario</button>
   <button type="button" data-regional-site="${camp.id}" data-regional-scenario="inland">Interior</button>
   <button type="button" data-regional-site="${camp.id}" data-regional-scenario="coast-unknown">Estuario sin explorar</button>
   <button type="button" data-regional-site="${camp.id}" data-regional-scenario="inland-unknown">Interior sin explorar</button></p>`:'';
  const chosen=camp.wildSource??'mixed';
  return `<li><strong>${escape(camp.name)}</strong>${scenario}<p>${camp.shift?'Fuente actual: '+labels[chosen]:'Activa primero las jornadas por horas (no hay alimento silvestre antes de activarlas).'}</p>${SOURCES.map(k=>`<p>${labels[k]} · Reserva ${(stocks[k]/UNIT).toFixed(1)} / ${(capacity[k]/UNIT).toFixed(1)} <button type="button" class="quiet" data-wild-site="${camp.id}" data-wild-source="${k}" ${!camp.shift||k===chosen||capacity[k]===0?'disabled':''}>${labels[k]}</button></p>`).join('')}<button type="button" class="quiet" data-wild-site="${camp.id}" data-wild-source="mixed" ${!camp.shift||chosen==='mixed'?'disabled':''}>Reparto estacional mixto</button></li>`;
 }).join('')||'<li>Funda una localidad para comenzar.</li>';
}
element('wild-panel').addEventListener('click',event=>{
 const regional=event.target.closest('[data-regional-site]');
 if(regional&&!regional.disabled){
   const cell=world.cells[Number(regional.dataset.regionalSite)];
   if(regional.dataset.regionalScenario)apply(()=>regionalScenario(game,cell,regional.dataset.regionalScenario),'Catálogo regional de prueba activado.');
   else if(regional.dataset.regionalCancel)apply(()=>cancelRegionalSurvey(game,cell),'Reconocimiento regional cancelado.');
   else if(regional.dataset.regionalSurvey)apply(()=>startRegionalSurvey(game,cell),'Reconocimiento regional iniciado: requiere recolectores.');
   else if(regional.dataset.regionalProcess)apply(()=>startAcornProcessing(game,cell),'Tratamiento iniciado: requiere recolectores y tiempo.');
   else if(regional.dataset.regionalGroup)apply(()=>selectRegionalGroup(game,cell,regional.dataset.regionalGroup),'Fuente regional actualizada.');
   return;
 }
 const button=event.target.closest('[data-wild-source]');
 if(button&&!button.disabled)apply(()=>selectWildSource(game,Number(button.dataset.wildSite),button.dataset.wildSource),'Fuente silvestre actualizada.');
});
function render() {
  renderCrop();
  renderWild();
  renderSite();
  renderCamps();
  renderLogistics();
  renderEvents();
  renderCampaign();
}

function selectCell(id, focus = false) {
  if (!world?.cells[id]) return;
  selectedId = id;
  const owner = urbanOwner(game,id);
  if (owner) element('envoy').value = owner.id;
  if (knownNeighbors().some(n => n.id === id)) element('neighbor').value = id;
  element('camp-name').value = '';
  renderSite();
  renderCampaign();
  if (focus) map.focusCell(id);
}

function apply(command, message) {
  if (!canWrite()) return null;
  try {
    game = command();
    render();
    if (message) feedback(message);
    store();
    return game;
  } catch (error) {
    pause();
    feedback(error.message, true);
    return null;
  }
}

function begin(seed) {
  if (!canWrite(true)) return;
  element('settings').close();
  openTab('territory');
  const nextWorld = generate(seed);
  world = nextWorld;
  unreadableSave = false;
  game = newGame(seed,game.tribe);
  selectedId = defaultSite();
  updateWorld();
  feedback('Mundo generado.');
  store();
}

element('opening-profile').addEventListener('change', event => {
  const profile=event.target.value || undefined;
  if(!apply(()=>selectOpeningProfile(game,profile),'Perfil inicial actualizado.'))
    event.target.value=game.openingProfile ?? '';
});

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
  if (game.camps.length || game.missions.length || unreadableSave) {
    pause();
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
  element('fitness-key').hidden = key !== 'score';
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
  const name = element('camp-name').value.trim() || (game.camps.length ? '' : TRIBES[game.tribe].home);
  if (apply(() => planFoundation(game, world, selectedId, name, settlers()), 'Expedición en marcha.')) {
    map.focusCell(selectedId);
    element('clock').parentElement.scrollIntoView();
  }
});
element('camps').addEventListener('click', (event) => {
  const button = event.target.closest('[data-camp-id]');
  if (button) showOnMap(Number(button.dataset.campId));
});
element('route-good').replaceChildren(...Object.entries(GOODS).map(([id, label]) => option(id, label)));
element('route-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const from = Number(element('route-from').value);
  const to = Number(element('route-to').value);
  const good = element('route-good').value;
  const quantity = element('route-amount').valueAsNumber;
  apply(() => setRoute(game, world, from, to, good, quantity), 'Suministro programado para cada día.');
});
element('routes').addEventListener('click', (event) => {
  const button = event.target.closest('[data-route-id]');
  if (button) apply(() => removeRoute(game, button.dataset.routeId), 'Ruta cancelada.');
});

function choose(select, entries) {
  const prior = select.value;
  select.replaceChildren(...entries.map(({ id, name }) => option(id, name)));
  if (entries.some(item => String(item.id) === prior)) select.value = prior;
  select.disabled = !entries.length;
}

function renderCampaign() {
  const away = game.missions.reduce((sum,m) => sum + m.people,0);
  const outside = away + game.camps.reduce((sum,c) => sum + awayPorters(game,c),0);
  const people = game.camps.reduce((sum,c) => sum + c.population, 0) + away;
  const reserves = Object.keys(GOODS).map(key =>
    `<span><strong>${game.camps.reduce((sum,c) => sum + (c.stock[key] ?? 0), 0)}</strong> ${GOODS[key].toLowerCase()}</span>`);
  const contacts = knownNeighbors();
  element('starting-population').textContent = initialPopulation(game);
  element('opening-profile-label').hidden = game.pace !== 2;
  element('opening-profile').value = game.openingProfile ?? '';
  element('welcome').hidden = !starting();
  if (starting()) element('locate-origin').textContent = 'Ver mi tribu · ' + coordinates(tribalOrigin(game,world));
  const works = game.camps.filter(camp => camp.construction);
  const wars = contacts.filter(n => n.status === 'En guerra').length;
  element('overview').innerHTML = [
    `<a href="#science">${escape(eraName(game.tech))}</a>`,
    ...(game.camps.length ? [`<span>${people} habitantes${outside ? ' · ' + outside + ' fuera del campamento' : ''}</span>`, ...reserves] : [starting() ? 'Elige dónde establecerte' : 'Primera expedición en curso']),
    ...(works.length ? [`<a href="#construction">${works.length === 1 ? '1 obra' : works.length + ' obras'} en curso</a>`] : []),
    ...(game.study ? [`<a href="#science">${escape(game.study.name)} · ${game.study.kind==='idea'?(game.study.due-game.hour)+' h':game.study.remaining+' días'}</a>`] : []),
    ...(wars ? [`<a href="#war" class="negative">En guerra · ${wars}</a>`] : []),
  ].join('');
  const stages = {travel:'Viaje', survey:'Reconocimiento', work:'Obra', talks:'Negociación', return:'Regreso'};
  const agenda = game.missions.concat(game.shipments, (game.returns ?? []).map(leg => ({
    ...leg, title: 'Porteadores a ' + game.camps.find(c => c.id === leg.from).name, stage: 'return',
  }))).sort((a,b) =>
    Number(b.kind === 'foundation') - Number(a.kind === 'foundation') || a.due-b.due);
  element('agenda').hidden = !agenda.length;
  element('agenda').innerHTML = agenda.map(m => {
    if (m.kind === 'foundation') {
      const remaining = m.complete-game.hour;
      const total = m.stage === 'return' ? m.travel : m.travel + foundationHours;
      const finish = m.stage === 'return' ? 'Regreso' : 'Fundación';
      return `<div class="foundation"><button type="button" class="quiet" data-destination="${m.to}">${escape(m.title)} ↗</button>
        <strong>${foundationStages[m.stage]} · ${m.due-game.hour} h</strong>
        <progress aria-label="Progreso de la expedición" max="${total}" value="${total-remaining}"></progress>
        <span>${finish} en ${remaining} h · ${m.people} personas · ${dateLabel(m.complete)}</span></div>`;
    }
    if (m.key === 'attack') {
      const {battle, people, stage} = m;
      return `<div class="raid" data-stage="${stage}">
        <strong>${escape(m.title)}</strong><span>${stage === 'battle' ? 'Combate' : `${people} personas`} · ${raidEta(m, game.hour)}</span>
        ${stage === 'battle' ? `<span class="battle-status">
          <span><b class="own-force">${people-battle.wounded}</b> Fuerza propia · Moral ${battle.morale}%</span>
          <span><b class="enemy-force">${battle.enemyGuard}</b> Guardia rival · Moral ${battle.enemyMorale}%</span>
          <span>Preparación +${battle.preparation}${battle.spears ? (battle.protected ? ' · Herida evitada' : ' · Lanzas en guardia') : ''}${battle.archery ? ' · Arco' : ''}</span>
          <span>Rondas completadas ${battle.round} · Terreno +${battle.terrain} · Fortificación +${battle.fortification}</span>
          ${battle.chargeRound === null ? '<button type="button" class="quiet" data-charge="' + m.to + '">Asaltar · +2 presión / −18 moral</button>' : `<span>Asalto · ronda ${battle.chargeRound}</span>`}</span>` : ''}
        <span class="raid-controls"><button type="button" class="quiet" data-raid="${m.to}">Localizar incursión ↗</button>
          ${stage === 'battle' ? `<button type="button" class="quiet" data-retreat="${m.to}">Ordenar retirada</button>` : ''}</span></div>`;
    }
    const details = m.good ? `${m.quantity} de ${GOODS[m.good]} en tránsito${m.people ? ` · ${m.people} porteadores · regreso ${dateLabel(m.due + m.due - m.start)}` : ""}` : `${stages[m.stage]} · ${m.people} personas`;
    return `<div><strong>${escape(m.title)}</strong> · ${details}${m.kind === 'scout' && m.radius ? ' · Radio ' + m.radius : ''} · ${dateLabel(m.due)} · faltan ${m.due-game.hour} h</div>`;
  }).join('');
  timebar.render(game);
  renderEconomy(game,world);
  renderResearchPlan(game,world);
  renderDevelopment(game, world, urbanOwner(game,selectedId)?.id ?? selectedId);
  choose(element('envoy'), game.camps);
  const base = world.cells[Number(element('envoy').value)];
  const distance = n => Math.hypot(world.cells[n.id].x - base.x, world.cells[n.id].y - base.y);
  const ordered = game.camps.length ? [...contacts].sort((a,b) => distance(a) - distance(b)) : contacts;
  const firstContact = game.camps.length && element('envoy').dataset.active !== 'true';
  if (firstContact && !contacts.some(n => n.id === selectedId)) element('neighbor').replaceChildren();
  element('envoy').dataset.active = String(Boolean(game.camps.length));
  choose(element('neighbor'), ordered.map(n => ({id:n.id, name:`${n.name} · ${n.status}`})));
  renderContact();
  renderTerritory(contacts);
}

function currentContact() {
  const campId = element('envoy').value;
  return observedNeighbors(game, world, campId === '' ? undefined : Number(campId))
    .find(n => String(n.id) === element('neighbor').value);
}

function lastSeen(n) {
  return n.remembered ? `<p>Última observación · ${n.observedHour == null ? 'fecha desconocida' : dateLabel(n.observedHour) + ' · hace ' + (game.hour - n.observedHour) + ' h'}. Envía exploradores para actualizarla.</p>` : '';
}

function renderContact() {
  const n = currentContact();
  element('locate').disabled = !n;
  const panel = element('contact');
  const military = element('foreign-actions').parentElement.id === 'war';
  const source = game.camps.find(c => c.id === Number(element('envoy').value));
  element('watch-panel').hidden = !source;
  if (source) {
    element('watch-camp').textContent = source.name;
    element('watch').value = String(source.watch ?? 0);
    element('watch-note').textContent = `Cada pareja deja de producir y reduce 1 punto de presión en el primer hostigamiento del día si hay raciones. Práctica de milicia · ${source.practice?.defense ?? 0}/5 días. Usa «Desde» para cambiar de localidad.`;
  }
  const fronts = knownNeighbors().filter(other => other.status === 'En guerra' && game.politics[other.id]?.target != null);
  element('fronts').innerHTML = fronts.length ? fronts.map(other => {
    const target = game.camps.find(c => c.id === game.politics[other.id].target);
    return `<button class="quiet small" data-front="${other.id}">${escape(other.name)} · Frente de ${escape(target?.name ?? 'tu pueblo')}</button>`;
  }).join('') : 'No hay frentes abiertos.';
  if (!n || !game.camps.length) {
    panel.innerHTML = game.camps.length ? '<p class="empty">Selecciona terreno oscuro en el mapa y envía exploradores para encontrar otras comunidades.</p>' : '<p class="empty">Funda un campamento para enviar una expedición a otra comunidad.</p>';
    return;
  }
  const pending = game.missions.find(m => m.kind === 'contact' && m.to === n.id);
  const report = game.politics[n.id]?.lastRaid;
  const keys = military ? ['attack','declare','defend','peace','longPeace'] :
    n.status === 'Sin contacto' ? ['explore'] : ['pact','leave','trade','peace','longPeace'];
  const kit = raidKits[bestKit(game.tech)];
  const actions = keys.map(key => n.actions.find(a => a.key === key)).filter(Boolean)
    .flatMap(a => a.key === 'attack' && game.tech.includes('copperwork')
      ? [a, {...a, copperKit:true, name:`Equipo de taller · ${kit.name} (+${kit.pressure} presión)`}] : [a])
    .map(action => ({
    ...action, ...contactQuote(game, world, Number(element('envoy').value), n.id, action.key, action.copperKit)
  })).map(action => `<div class="row-card">
    <button class="quiet" type="button" data-action="${escape(action.key)}" ${action.copperKit ? 'data-copper-kit' : ''} ${action.reason ? 'disabled' : ''}>${escape(action.name)}</button>
    <span>${escape(action.cost)}</span>
    ${action.key === 'attack' && n.status !== 'En guerra' && !action.reason ? '<small>La incursión iniciará una guerra al llegar. No hace falta declararla antes.</small>' : ''}
    ${action.reason ? `<small>${escape(action.reason)}</small>` : ''}
  </div>`).join('');
  panel.innerHTML = `<div class="notice"><strong>${escape(n.name)} · ${escape(n.status)}</strong>
    ${escape(n.description)}${lastSeen(n)}</div>
    ${military ? `<p class="readiness"><strong>${escape(source.name)}</strong> · ${source.population} residentes · ${source.stock.food} alimento · ${source.stock.wood} madera · ${source.stock.copper} cobre · ${source.stock.bronzeGear ?? 0} equipos de bronce</p>` : ''}
    ${military && report ? `<p class="readiness"><b>Última incursión · ${dateLabel((report.turn-1)*24).split(' · ')[1]}</b> ${escape(report.message)}</p>` : ''}
    ${pending ? `<p class="readiness">${escape(pending.title)} · ${pending.key === 'attack' ? raidEta(pending, game.hour) : `${pending.stage === 'return' ? 'Regreso' : pending.stage === 'travel' ? 'Llegada' : 'Respuesta'} en ${pending.due-game.hour} h`}</p>` : ''}
    <div class="contact-actions">${actions}</div>`;
  panel.firstElementChild.style.borderLeftColor = neighborMapColors[n.status];
}

element('development').addEventListener('click', event => {
  const button = event.target.closest('[data-district]');
  if (!button) return;
  const id = Number(button.dataset.district);
  showOnMap(id);
  map.focusDistrict(id);
  element('map').scrollIntoView({block:'center'});
});

function showOnMap(id) {
  openTab('territory');
  selectCell(id, true);
}

function confirmAction(title, info, accept) {
  pause();
  const dialog = element('approve');
  dialog.returnValue = '';
  element('approve-title').textContent = title;
  element('approve-info').textContent = info;
  // Commit on submit. The dialog's close event runs in a later browser task.
  dialog.querySelector('form').onsubmit = event => {
    event.preventDefault();
    const confirmed = event.submitter?.value === 'yes';
    dialog.close();
    if (confirmed) accept();
  };
  dialog.showModal();
}

element('fronts').addEventListener('click', event => {
  const button = event.target.closest('[data-front]');
  if (!button) return;
  element('neighbor').value = button.dataset.front;
  element('envoy').value = game.politics[button.dataset.front].target;
  renderContact();
});
element('watch').onchange = event => {
  const campId = Number(element('envoy').value);
  if (!apply(()=>setWatch(game,campId,Number(event.target.value)), 'Guardia local actualizada.')) renderContact();
};
element('envoy').addEventListener('change', renderContact);
element('neighbor').addEventListener('change', renderContact);
element('locate').addEventListener('click', () => showOnMap(Number(element('neighbor').value)));
element('contact').addEventListener('click', event => {
  const button = event.target.closest('[data-action]');
  if (!button) return;
  const n = currentContact();
  const action = n.actions.find(a => a.key === button.dataset.action);
  const source = Number(element('envoy').value);
  const copperKit = button.hasAttribute('data-copper-kit');
  const quote = contactQuote(game, world, source, n.id, action.key, copperKit);
  const execute = () => apply(() => planContact(game, world, source, n.id, action.key, copperKit), 'Misión enviada · ' + n.name);
  const consequence = action.key === 'attack' && n.status !== 'En guerra' ? ' La incursión iniciará una guerra al llegar.' : '';
  if (['declare', 'attack'].includes(action.key)) confirmAction(action.name, n.name + ' · ' + quote.cost + consequence, execute);
  else execute();
});

element('restart').addEventListener('click', () => confirmAction('Reiniciar campaña',
  'Se conservará la geografía y se perderán los campamentos y su historia. Puedes exportar una copia antes de reiniciar.',
  () => { begin(game.seed); }));
element('download').addEventListener('click', () => {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([saveGame(game)], {type:'application/json'}));
  link.download = `dirau-origenes${labId===undefined?'':'-'+labId}-hora-${game.hour}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 5000);
});
element('upload').addEventListener('click', () => { pause(); element('snapshot').click(); });
let pendingRead = 0;
element('snapshot').addEventListener('change', async event => {
  const file = event.target.files[0];
  const sequence = ++pendingRead;
  event.target.value = '';
  if (!file) return;
  try {
    if (file.size > 8 * 1024 * 1024) throw Error();
    const text = await file.text();
    if (sequence !== pendingRead) return;
    const { seed } = JSON.parse(text);
    if (typeof seed !== 'string' || !seed.trim() || seed.length > 64) throw Error();
    const target = generate(seed);
    const incoming = assertLabMatch(loadCampaign(text,target),labId);
    confirmAction('Importar campaña', `Semilla ${seed} · ${dateLabel(incoming.hour)} · ${incoming.camps.length} campamentos. Sustituirá la partida actual.`, () => {
      if (!canWrite(true)) { element('settings').close(); return; }
      element('settings').close();
      game = incoming;
      world = target;
      unreadableSave = false;
      selectedId = defaultSite();
      updateWorld();
      store();
      openTab('territory');
    });
  } catch {
    element('settings').close();
    feedback('Archivo de Orígenes continuo no válido. Se conserva tu partida.', true);
  }
});

try {
  const saved = localStorage.getItem(SAVE_KEY);
  confirmedBytes = saved;
  if (saved !== null) {
    unreadableSave = true;
    const { seed } = JSON.parse(saved);
    if (typeof seed !== 'string' || !seed.trim() || seed.length > 64) throw new Error('Semilla no válida.');
    const savedWorld = generate(seed);
    game = assertLabMatch(loadCampaign(saved,savedWorld),labId);
    world = savedWorld;
    unreadableSave = false;
  }
} catch {
  if (!unreadableSave) storageReadable = false;
  element('save-status').textContent = unreadableSave ? 'Guardado local no recuperado' : 'Guardado local no disponible';
  feedback(unreadableSave ? 'El guardado anterior no se pudo abrir.' : 'El navegador no permite leer el guardado.', true);
}

world ??= generate(game.seed);
selectedId = defaultSite();
updateWorld();

openTab(panels.find(p => '#' + p.id === location.hash)?.id ?? 'territory');

acquireWriter();
