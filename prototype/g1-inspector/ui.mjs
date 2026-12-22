import { createLabSession } from '../g1-lab/lab.js';
const el = id => document.getElementById(id);
const select = el('scenario'), step = el('step'), reset = el('reset');
let session;
function lines(list, entries, empty) {
  list.replaceChildren();
  for (const text of entries.length ? entries : [empty]) {
    const li = document.createElement('li'); li.textContent = text; list.append(li);
  }
}
function render(frame) {
  const state = frame.state;
  el('tick').textContent = frame.scheduleTick === null ? '—' : `${frame.scheduleTick} / ${frame.duration}`;
  el('score').textContent = state?.score ?? '—';
  el('accepted').textContent = state?.tick ?? '—';
  el('rng').textContent = state?.rng ?? '—';
  el('checked').textContent = frame.checked;
  el('event-count').textContent = frame.events.length;
  lines(el('commands'), frame.receipts.map(c => `Tick ${c.scheduleTick} · #${c.sequence} · ${c.id} · ${c.status}`), 'Sin comandos todavía.');
  lines(el('events'), frame.events.map(e => `Acción aceptada ${e.tick} · causa ${e.cause} · delta ${e.delta}`), 'Sin eventos todavía.');
  const result = frame.result, status = el('result');
  status.dataset.status = result?.status ?? 'running';
  if (!result) status.textContent = 'En curso · avance manual, sin temporizador.';
  else if (result.status === 'passed') status.textContent = `Aprobado · ${result.checked} aserciones.`;
  else if (result.status === 'assertion_failed') status.textContent = `Fallo en tick ${result.tick} · ${result.assertionId} · esperado ${result.expected}, observado ${result.observed}.`;
  else if (result.status === 'not_exercised') status.textContent = `No ejercitado · tick ${result.tick} · ${result.assertionId}.`;
  else if (result.status === 'unsupported_rules') status.textContent = `Reglas no compatibles: ${result.rules}.`;
  else status.textContent = `Fixture inválida: ${result.path}.`;
  step.disabled = Boolean(result);
}
function start(base, variant) {
  const fixture = structuredClone(base);
  if (variant === 'red') fixture.assertions.find(a => a.id === 'score-one').expected = 6;
  if (variant === 'missing') {
    const assertion = fixture.assertions.find(a => a.id === 'rejected');
    assertion.query = { kind: 'event-delta', cause: 'bad' }; assertion.expected = 0;
  }
  session = createLabSession(JSON.stringify(fixture)); render(session.snapshot());
}
try {
  const response = await fetch('../g1-lab/example.json');
  if (!response.ok) throw new Error('Fixture no disponible');
  const base = await response.json();
  select.value = 'baseline'; start(base, select.value);
  select.disabled = false; reset.disabled = false;
  select.addEventListener('change', () => start(base, select.value));
  step.addEventListener('click', () => render(session.step()));
  reset.addEventListener('click', () => render(session.reset()));
} catch {
  el('result').dataset.status = 'load-error'; el('result').textContent = 'No se pudo cargar el laboratorio.';
  select.disabled = step.disabled = reset.disabled = true;
}
