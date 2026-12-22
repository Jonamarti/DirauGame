import { begin, step } from '../g1-contract/contract.js';
import { TAP_RUNS, TAP_WARMUP, LIMITS, assertFrame, measureCore, transferReport, tapSample, evaluate } from './metrics.mjs';
const el = id => document.getElementById(id);
const set = (id, value) => { el(id).textContent = String(value); };
const button = el('tap');
let initial, core, transfer, manifest, granularityMs = 0;
let taps = [], warmups = 0, discarded = 0, gesture = null, interrupted = false, measuring = false, busy = false;
const startedAt = new Date().toISOString();
const now = () => performance.now();
const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
function render(s) {
  const w = s.world;
  set('tick', w.clock.tick); set('score', w.score); set('date', w.clock.date);
  set('population', w.identities.population.total); set('draws', w.rng.draws); set('pending', s.pending.length);
  for (const [i, p] of w.identities.population.residents.entries()) set(p.provinceId, 'P' + (i + 1) + ' · ' + p.people);
}
function timerPrecision() {
  let previous = now(), minimum = Infinity;
  for (let i = 0; i < 100000; i++) {
    const current = now(), delta = current - previous;
    if (delta > 0) minimum = Math.min(minimum, delta);
    previous = current;
  }
  return Number.isFinite(minimum) ? minimum : 0;
}
function progress() { set('status', warmups < TAP_WARMUP ? 'Calentamiento: ' + warmups + '/' + TAP_WARMUP : 'Toques medidos: ' + taps.length + '/' + TAP_RUNS); }
function invalidate(message) { interrupted = true; measuring = false; gesture = null; button.disabled = true; set('status', message + ' Abre una pestaña privada nueva para repetir.'); }
document.addEventListener('visibilitychange', () => {
  if (measuring && document.visibilityState !== 'visible') invalidate('La página dejó de estar visible.');
});
button.addEventListener('pointerdown', e => {
  if (!measuring || busy || !e.isTrusted || !e.isPrimary || e.pointerType !== 'touch') return;
  gesture = { id: e.pointerId, down: e.timeStamp };
});
button.addEventListener('pointercancel', e => { if (gesture?.id === e.pointerId) { gesture = null; discarded++; } });
button.addEventListener('pointerup', async e => {
  if (!measuring || busy || !e.isTrusted || !e.isPrimary || e.pointerType !== 'touch' || gesture?.id !== e.pointerId) return;
  const { down } = gesture, up = e.timeStamp;
  gesture = null; busy = true;
  try {
    const next = step(initial); render(next);
    // Two frame callbacks provide a conservative presentation proxy, not a sensor of screen pixels.
    await frame(); await frame(); const painted = now();
    if (interrupted || document.visibilityState !== 'visible') { invalidate('Medición interrumpida.'); return; }
    const sample = tapSample(down, up, painted);
    assertFrame(next, 1);
    if (warmups < TAP_WARMUP) warmups++; else taps.push(sample);
    progress(); button.disabled = true;
    if (taps.length === TAP_RUNS) { measuring = false; set('status', 'Medición táctil completa. Genera el informe.'); return; }
    await new Promise(resolve => setTimeout(resolve, 220));
    if (!interrupted) { render(initial); button.disabled = false; }
  } catch (error) { invalidate(String(error.message ?? error)); }
  finally { busy = false; }
});
function device() { return { model: el('model').value, os: el('os').value, browser: el('browser').value, conditions: el('conditions').value, physicalAndroid: el('physical').checked, freshPrivateTab: el('cold').checked, userAgent: navigator.userAgent, viewport: { width: innerWidth, height: innerHeight, dpr: devicePixelRatio } }; }
el('export').addEventListener('click', () => {
  if (busy) return;
  const input = { transfer, core, taps, granularityMs, interrupted, device: device() };
  const assessment = evaluate(input);
  const report = { format: 1, manifest, fixture: 'lab-contract-001', seed: 1, startedAt, finishedAt: new Date().toISOString(), limits: LIMITS, method: 'pointerup-to-second-raf-proxy', ...input, warmups, discarded, assessment };
  el('report').value = JSON.stringify(report, null, 2);
  const label = v => v === null ? 'pendiente' : v ? 'dentro del límite' : 'fuera del límite';
  set('results', 'Transferencia: ' + label(assessment.checks.transfer) + '; tick: ' + label(assessment.checks.tick) + '; respuesta: ' + label(assessment.checks.touch) + '. ' + (assessment.complete ? 'Datos completos para revisión.' : 'Evidencia incompleta.') + ' G0 no se aprueba automáticamente.');
});
async function readJson(path) { const r = await fetch(path, { cache: 'no-store' }); if (!r.ok) throw Error('Asset no disponible: ' + path); return r.json(); }
async function init() {
  try {
    performance.setResourceTimingBufferSize(150);
    const [fixture, info] = await Promise.all([readJson('./fixture.json'), readJson('./manifest.json')]); manifest = info;
    initial = begin(JSON.stringify(fixture.scenario)); assertFrame(initial, 0); render(initial);
    if (document.readyState !== 'complete') await new Promise(resolve => window.addEventListener('load', resolve, { once: true }));
    await frame(); await frame();
    transfer = transferReport([...performance.getEntriesByType('navigation'), ...performance.getEntriesByType('resource')], location.origin, manifest);
    granularityMs = timerPrecision();
    if (document.visibilityState !== 'visible') throw Error('Página no visible');
    core = measureCore(initial, step, now);
    set('results', 'Transferencia observada: ' + (transfer.transferBytes / 1024).toFixed(2) + ' KiB (' + (transfer.valid ? 'válida' : 'no verificable') + '). Peor p95 de tick: ' + core.worstP95.toFixed(3) + ' ms. Pendiente respuesta táctil.');
    el('export').disabled = false; measuring = true; button.disabled = false; progress();
  } catch (error) { invalidate(String(error.message ?? error)); }
}
void init();
