import { craftQuote, products } from './craft.mjs';
import { freeJobs, dispatchWorkers, reservations } from './jobs.mjs';
import { PORTER_CAPACITY } from './logistics.mjs';
import { campProduction, campFoodNeed, setLabor, workReport } from './game.mjs';
import { census } from './census.mjs';
import { civil } from './civil.mjs';
import { validateLabor } from './labor.mjs';
import { GOODS, LEDGER_DAYS, summarizeLedger } from './ledger.mjs';
import { UNIT } from './shifts.mjs';

const escape = (value) => String(value).replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);
const date = (turn) => {
  const { day, month, year } = civil((turn - 1) * 24);
  return `${day}/${month}/${year}`;
};
const amount = (quantity) => quantity < 0 ? `−${-quantity}` : String(quantity);
const shiftGoods = { food: GOODS.food, wood: GOODS.wood, copper: GOODS.copper };
const shiftAmount = new Intl.NumberFormat('es', { minimumFractionDigits: 2, maximumFractionDigits: 4 });
const productivity = new Intl.NumberFormat('es', { style: 'percent', maximumFractionDigits: 1 });
const adaptation = ({ adapting, remaining }) => adapting ? `${adapting} en adaptación (hasta ${remaining} h)` : 'Sin adaptación';

const craftActions = {
  boards: 'Fabricar tablón', charcoal: 'Fabricar carbón vegetal', copper: 'Fundir cobre',
  tin: 'Fundir estaño', bronze: 'Alear bronce', bronzeGear: 'Fabricar equipo de bronce',
};
const occupations = {
  farmers: 'Agricultura', gatherers: 'Recolección', loggers: 'Tala', miners: 'Minería',
  artisans: 'Artesanos', porters: 'Porteadores',
};
const careerLabels = { ...occupations, builders: 'Construcción', researchers: 'Investigación', militia: 'Milicia' };
const modes = {
  balanced: 'Automático · Equilibrado', food: 'Automático · Alimento', wood: 'Automático · Madera',
  copper: 'Automático · Cobre', industry: 'Automático · Taller y transporte', manual: 'Manual · Por cantidades',
};
const censusLabels = {
  residents: 'Residentes', present: 'Presentes', children: 'Menores',
  absent: 'Ausentes aptos', incapacitated: 'Incapacitados en expedición',
  available: 'Adultos disponibles para producir', occupied: 'Adultos reservados',
};
const stats = (labels, values, attribute) => Object.entries(labels).map(([key, label]) =>
  `<div><dt>${label}</dt><dd data-${attribute}="${key}">${values[key]}</dd></div>`).join('');

function mountLabor(root, onLabor, onCraft, onShifts) {
  root.innerHTML = `<summary>Censo y reparto de oficios</summary>
    <p id="economy-labor-empty" class="empty">Funda un campamento para repartir los oficios.</p>
    <form id="economy-labor-form" novalidate hidden>
      <label>Localidad <select id="economy-labor-camp"></select></label>
      <dl id="economy-census" class="economy-stats" aria-label="Censo de la localidad"></dl>
      <p id="economy-labor-reserved" class="economy-note"></p>
      <label>Modo de reparto
        <select id="economy-labor-mode">${Object.entries(modes).map(([mode, label]) =>
          `<option value="${mode}">${label}</option>`).join('')}</select>
      </label>
      <fieldset id="economy-labor-counts" aria-describedby="economy-labor-status" hidden>
        <legend>Personas por oficio</legend>
        <div class="economy-labor-inputs">${Object.entries(occupations).map(([key, label]) =>
          `<label>${label}<input type="number" id="economy-labor-${key}" min="0" step="1" inputmode="numeric" required></label>`).join('')}</div>
      </fieldset>
      <div id="economy-labor-preview"></div>
      <details id="economy-work-preview" class="economy-work-details" hidden>
        <summary>Efecto del reparto en los oficios</summary>
        <p class="economy-note">Cambiar de oficio puede reducir temporalmente la productividad durante la adaptación.</p>
        <div id="economy-work-changes"></div>
      </details>
      <p id="economy-labor-status" role="status"></p>
      <button id="economy-labor-apply" type="submit" aria-describedby="economy-labor-status">Aplicar reparto</button>
      <section id="economy-labor-shifts" aria-labelledby="economy-labor-shifts-title">
        <h3 id="economy-labor-shifts-title">Jornadas por horas</h3>
        <p id="economy-labor-shifts-status" role="status"></p>
        <div id="economy-labor-shifts-progress" hidden>
          <label for="economy-labor-shifts-meter">Horas de jornada transcurridas
            <span id="economy-labor-shifts-hours"></span>
          </label>
          <progress id="economy-labor-shifts-meter" max="24" value="0"></progress>
          <p>Producción acumulada con el remanente de la jornada anterior</p>
          <dl id="economy-labor-shifts-goods" class="economy-stats" aria-label="Producción acumulada"></dl>
          <p class="economy-note">La previsión al cierre conserva lo ya trabajado y estima las horas restantes con las condiciones actuales. Los cambios durante la jornada pueden modificar el resultado.</p>
          <details id="economy-work-report" class="economy-work-details">
            <summary>Estación, recursos y carreras</summary>
            <p id="economy-work-season"></p>
            <ul id="economy-work-limits"></ul>
            <p class="economy-note">Con jornadas activas, la experiencia se acumula por oficio en esta localidad. La productividad determina el rendimiento de la extracción y el plazo del tablón.</p>
            <p class="economy-note">El taller de cobre consume 1 de carbón vegetal o, si falta, 1 de madera en los días de producción mejorada. Sin combustible, solo hay extracción básica.</p>
            <p class="economy-note">Con productividad efectiva de al menos 105 %, los porteadores ahorran 1 de madera por viaje (mínimo 1), la obra y la investigación ahorran 1 día (mínimos de 1 y 2 días) y la guardia cubre 1 punto adicional frente al hostigamiento.</p>
            <ul id="economy-work-careers" class="economy-work-careers"></ul>
          </details>
        </div>
        <button id="economy-labor-shifts-activate" type="button" aria-describedby="economy-labor-shifts-status">Activar jornadas por horas</button>
      </section>
      <h3>Taller y transporte</h3>
      <label>Producto<select id="economy-labor-product">${Object.keys(products).map(key =>
        `<option value="${key}">${craftActions[key]}</option>`).join('')}</select></label>
      <p id="economy-labor-output"></p>
      <button id="economy-labor-craft" type="button" aria-describedby="economy-labor-output"></button>
    </form>`;
  const find = (suffix) => root.querySelector('#economy-labor-' + suffix);
  const form = find('form');
  const locality = find('camp');
  const mode = find('mode');
  const preview = find('preview');
  const status = find('status');
  const apply = find('apply');
  const shiftsStatus = find('shifts-status');
  const shiftsActivate = find('shifts-activate');
  const work = (suffix) => root.querySelector('#economy-work-' + suffix);
  const workPreview = work('preview');
  const inputs = Object.keys(occupations).map(key => [key, find(key)]);
  let game, world, camp, activePlan, available, currentWork;
  let dirty = false;
  let campOptions;

  function showShifts() {
    const active = Boolean(camp.shift);
    const pending = Boolean(camp.shiftsPending);
    const elapsed = game.hour % 24;
    const nextStatus = active
      ? 'Jornadas activas en esta localidad. La producción se suma al almacén al cierre y las fracciones se conservan.'
      : pending ? 'Activación programada para la próxima medianoche.'
        : `Se activarán las estaciones, las reservas naturales y el aprendizaje por oficio. La producción se acumulará cada hora. La activación es permanente para esta localidad y ${elapsed === 0 ? 'empieza ahora' : 'empieza a la próxima medianoche'}.`;
    if (shiftsStatus.textContent !== nextStatus) shiftsStatus.textContent = nextStatus;
    shiftsActivate.setAttribute('aria-disabled', String(active || pending));
    shiftsActivate.textContent = active ? 'Jornadas activas' : pending ? 'Activación programada' : 'Activar jornadas por horas';
    find('shifts-progress').hidden = !active;
    currentWork = active ? workReport(game, world, camp) : null;
    if (!active) return;
    find('shifts-hours').textContent = `${elapsed} de 24 h`;
    find('shifts-meter').value = elapsed;
    const accumulated = Object.fromEntries(Object.keys(shiftGoods).map(key => [key, shiftAmount.format(camp.shift[key] / UNIT)]));
    find('shifts-goods').innerHTML = stats(shiftGoods, accumulated, 'shift-good');
    work('season').textContent = `Estación · ${currentWork.season}`;
    const limits = work('limits');
    limits.hidden = !currentWork.limits.length;
    limits.innerHTML = currentWork.limits.map(limit => `<li>${escape(limit)}</li>`).join('');
    work('careers').innerHTML = currentWork.rows.map(row => {
      const { key, rank, hours, people, factor, next } = row;
      return `<li data-work-career="${escape(key)}">
        <strong>${careerLabels[key]} · ${escape(rank)}</strong>
        <span>${people} en el oficio · ${hours} h de experiencia</span>
        <span>Productividad ${productivity.format(factor)} · ${adaptation(row)}</span>
        ${next ? `<span>${escape(next)}</span>` : ''}
      </li>`;
    }).join('');
  }

  function showWorkProposal(proposal, proposedCamp) {
    if (!proposal && workPreview.contains(root.ownerDocument.activeElement)) mode.focus({ preventScroll: true });
    workPreview.hidden = !proposal;
    if (!proposal) return;
    const before = new Map(currentWork.rows.map(row => [row.key, row]));
    const changes = workReport(proposal, world, proposedCamp).rows.filter(row => {
      const current = before.get(row.key);
      return row.people !== current.people || row.rank !== current.rank || row.factor !== current.factor
        || row.adapting !== current.adapting || row.remaining !== current.remaining;
    });
    work('changes').innerHTML = changes.length ? `<ul class="economy-work-careers">${changes.map(row => {
      const current = before.get(row.key);
      return `<li data-work-proposal="${escape(row.key)}">
        <strong>${careerLabels[row.key]}</strong>
        <span>Personas ${current.people} → ${row.people} · Productividad ${productivity.format(current.factor)} → ${productivity.format(row.factor)}</span>
        <span>${adaptation(current)} → ${adaptation(row)}</span>
        ${row.rank !== current.rank ? `<span>Rango ${escape(current.rank)} → ${escape(row.rank)}</span>` : ''}
      </li>`;
    }).join('')}</ul>` : '<p class="economy-note">El reparto conserva las asignaciones y la productividad por oficio.</p>';
  }

  function showPreview() {
    if (!camp) return null;
    const plan = { mode: mode.value };
    const manual = plan.mode === 'manual';
    find('counts').hidden = !manual;
    if (manual) {
      for (const [key, input] of inputs) plan[key] = input.valueAsNumber;
    }

    let reason = '';
    try { validateLabor(plan, available); }
    catch (error) { reason = error.message; }
    const valid = !reason;
    const unchanged = Object.entries(plan).every(([key, value]) => value === activePlan[key]);
    apply.setAttribute('aria-disabled', String(!valid || unchanged));
    const nextStatus = reason || (unchanged ? 'Este reparto ya está activo.' : '');
    if (nextStatus !== status.textContent) status.textContent = nextStatus;
    if (!valid) {
      showWorkProposal();
      preview.replaceChildren();
      return null;
    }

    const current = campProduction(game, world, camp);
    const proposal = setLabor(game, camp.id, plan);
    const proposedCamp = proposal.camps.find(c => c.id === camp.id);
    const proposed = campProduction(proposal, world, proposedCamp);
    showWorkProposal(currentWork && !unchanged ? proposal : null, proposedCamp);
    const foodNeed = campFoodNeed(camp);
    const foodAfterRations = camp.stock.food + proposed.food - foodNeed;
    preview.innerHTML = `<h3>Previsión del próximo cierre</h3>
      ${plan.mode === 'balanced' ? '<p class="economy-note">Los adultos rotan entre oficios durante la jornada. En manual, cada persona mantiene un oficio.</p>' : ''}
      ${plan.mode !== 'balanced' ? '<p class="economy-note">Agricultores y recolectores obtienen alimento del terreno. Solo los agricultores aprovechan las mejoras alimentarias.</p>' : ''}
      ${manual || plan.mode === 'balanced' ? '' : `<dl class="economy-stats" aria-label="Personas por oficio">${stats(occupations, freeJobs(game, camp, plan), 'occupation')}</dl>`}
      <dl class="economy-stats" aria-label="Producción diaria vigente y propuesta">${Object.keys(current).map(key => [key, GOODS[key]]).map(([key, label]) =>
        `<div><dt>${label} producido</dt><dd>${current[key]} → <strong>${proposed[key]}</strong></dd></div>`).join('')}</dl>
      <p class="economy-note">Raciones necesarias: ${foodNeed}. Reserva de alimento sin movimientos de almacén: ${camp.stock.food}
        → ${Math.max(0, foodAfterRations)}.${foodAfterRations < 0 ? ` Faltarían ${-foodAfterRations} raciones.` : ''}</p>
      ${proposed.food < foodNeed ? `<p class="economy-note">Faltan ${foodNeed - proposed.food} de alimento para cubrir el próximo cierre. Refuerza los oficios de alimentación, reduce la guardia o importa alimento por una ruta.</p>` : ''}`;
    return unchanged ? null : plan;
  }

  function showCamp() {
    const previous = camp;
    camp = game.camps.find(({ id }) => String(id) === locality.value);
    form.hidden = !camp;
    find('empty').hidden = Boolean(camp);
    if (!camp) {
      dirty = false;
      return;
    }
    const count = census(game, camp);
    available = count.available;
    root.querySelector('#economy-census').innerHTML = stats(censusLabels, count, 'census');
    find('reserved').textContent = `Reservas de adultos · Obra ${count.builders} · Estudio ${count.researchers} · Guardia ${count.militia}.`;
    for (const [, input] of inputs) input.max = available;
    if (camp.id !== previous?.id || camp.labor !== previous.labor) dirty = false;
    activePlan = { mode: camp.labor?.mode ?? 'balanced', ...freeJobs(game, camp) };
    const selector = find('product');
    selector.disabled = Boolean(camp.craft);
    if (camp.craft) selector.value = camp.craft.product ?? 'boards';
    const product = selector.value;
    const quote = craftQuote(game, camp.id, product);
    const busy = reservations(game, camp);
    const workers = dispatchWorkers(game, camp);
    const button = find('craft');
    button.textContent = camp.craft ? 'Cancelar encargo' : craftActions[product];
    button.setAttribute('aria-disabled', String(!camp.craft && !!quote.reason));
    const inputLabel = Object.entries(quote.inputs).map(([g,n]) => n + ' de ' + GOODS[g]).join(' + ');
    const progress = camp.craft
      ? `${busy.artisans} artesano ocupado · Reserva de ${inputLabel} · termina en ${camp.craft.due - game.hour} h.`
      : quote.reason || 'Taller disponible.';
    const stocks = [...Object.keys(quote.inputs), product]
      .map(key => `${GOODS[key]} ${camp.stock[key] ?? 0}`).join(' · ');
    find('output').textContent = `Existencias libres · ${stocks}. `
      + `${inputLabel} → ${products[product]} ${product === 'boards' ? 'tablón' : 'de ' + GOODS[product]} en ${quote.hours} h. Artesanos libres ${activePlan.artisans}. ${progress} `
      + (product === 'copper' ? 'Con jornadas, Hornos y taller se recupera un mineral por cada dos cobres extraídos al cierre. ' : '')
      + (product === 'tin' ? 'Con jornadas, Hornos y taller se recupera un mineral de estaño por cada cuatro cobres extraídos al cierre. ' : '')
      + (product === 'bronzeGear' ? 'Envía el equipo a la localidad desde la que partirá la incursión. ' : '')
      + `Porteadores al cierre ${workers} · fuera ${busy.porters} · capacidad ${workers * PORTER_CAPACITY} unidades. `
      + (workers ? '' : 'Sin porteadores disponibles.');
    if (!dirty) {
      mode.value = activePlan.mode;
      for (const [key, input] of inputs) input.value = activePlan[key];
    }
    showShifts();
    showPreview();
  }

  shiftsActivate.addEventListener('click', () => {
    if (camp && !camp.shift && !camp.shiftsPending) onShifts(camp.id);
  });
  find('product').addEventListener('change', () => showCamp());
  find('craft').addEventListener('click', () => {
    if (camp.craft || !craftQuote(game, camp.id, find('product').value).reason) onCraft(camp.id, Boolean(camp.craft), find('product').value);
  });
  locality.addEventListener('change', showCamp);
  mode.addEventListener('change', () => {
    dirty = true;
    showPreview();
  });
  find('counts').addEventListener('input', () => {
    dirty = true;
    showPreview();
  });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const plan = showPreview();
    if (plan) onLabor(camp.id, plan);
  });

  return (next, atlas) => {
    if (world !== atlas) {
      camp = undefined;
      campOptions = undefined;
    }
    game = next;
    world = atlas;
    const options = JSON.stringify(game.camps.map(({ id, name }) => [id, name]));
    if (options !== campOptions) {
      const current = locality.value;
      const Option = root.ownerDocument.defaultView.Option;
      locality.replaceChildren(...game.camps.map(({ id, name }) => new Option(name, String(id))));
      if (game.camps.some(({ id }) => String(id) === current)) locality.value = current;
      campOptions = options;
    }
    showCamp();
  };
}

export function mountEconomy(root, onLabor, onCraft, onShifts) {
  root.classList.add('economy');
  root.innerHTML = `
    <details id="economy-labor"></details>
    <div class="economy-filters">
      <label>Ámbito <select id="economy-scope"></select></label>
      <label>Ordenar<select id="economy-sort"><option value="">Catálogo</option><option value="closing">Más existencias</option><option value="production">Mayor producción</option><option value="consumption">Mayor consumo</option><option value="inTransit">Más en tránsito</option></select></label>
      <label>Período <select id="economy-period"><option value="1">1 día</option><option value="7">7 días</option><option value="30">30 días</option></select></label>
      <div class="economy-navigation">
        <button id="economy-earlier" type="button" aria-label="Período anterior">←</button>
        <span id="economy-dates"></span>
        <button id="economy-later" type="button" aria-label="Período siguiente">→</button>
      </div>
    </div>
    <div class="economy-table" tabindex="0" role="region" aria-label="Balance de recursos">
      <table>
        <thead><tr><th scope="col">Recurso</th><th scope="col">Producción</th><th scope="col">Consumo</th><th scope="col">Apertura</th><th scope="col">Importado</th><th scope="col">Exportado</th><th scope="col">Traslado interno</th><th scope="col">Otros movimientos</th><th scope="col">Cierre libre</th><th scope="col">En taller ahora</th><th scope="col">Entregado en el período</th><th scope="col" title="Fuera del almacén hasta la llegada">En tránsito ahora</th></tr></thead>
        <tbody id="economy-rows"></tbody>
      </table>
    </div>
    <p class="economy-note">La previsión diaria estima la producción y las raciones necesarias al próximo cierre. Los movimientos se contabilizan al ocurrir. Las cargas salen del origen al despacharse y entran en destino al llegar. Mientras viajan figuran en tránsito en el ámbito de origen.</p>
    <div id="economy-detail" aria-live="polite"></div>`;
  const find = (id) => root.querySelector('#' + id);
  const scope = find('economy-scope');
  const period = find('economy-period');
  const earlier = find('economy-earlier');
  const later = find('economy-later');
  const dates = find('economy-dates');
  const rows = find('economy-rows');
  const details = find('economy-detail');
  const renderLabor = mountLabor(find('economy-labor'), onLabor, onCraft, onShifts);
  let game, world;
  let offset = 0;
  let selected = 'food';

  function update() {
    if (!game) return;
    const days = Number(period.value);
    const oldest = Math.max(1, game.turn - LEDGER_DAYS + 1);
    const end = Math.max(oldest, game.turn - offset);
    const [scopeName, scopeId] = scope.value.split(':');
    const summary = summarizeLedger(game, world, { scope: scopeName, id: Number(scopeId), days, end });
    const sort = find("economy-sort").value;
    if (sort) summary.rows.sort((a,b) => sort === "consumption" ? a[sort] - b[sort] : b[sort] - a[sort]);
    dates.textContent = summary.from === summary.to ? date(end) : `${date(summary.from)} – ${date(end)}`;
    earlier.disabled = summary.from <= oldest;
    later.disabled = offset === 0;
    const outlook = end === game.turn ? game.camps
      .filter(camp => scopeName === 'all' || (scopeName === 'camp' ? camp.id : world.cells[camp.id].region) === Number(scopeId))
      .map(camp => ({camp, yield:campProduction(game, world, camp), need:campFoodNeed(camp)})) : [];
    const cell = (row, column) => {
      const current = amount(row[column]);
      if (!outlook.length || !['production','consumption'].includes(column)) return current;
      const expected = outlook.reduce((sum, item) => sum + (column === 'production' ? (item.yield[row.key] ?? 0) : row.key === 'food' ? item.need : 0), 0);
      return current + `<small>Prev. ${expected}/día</small>`;
    };
    const focusedGood = root.ownerDocument.activeElement?.dataset.ledgerGood;
    rows.innerHTML = summary.rows.map((row) => `
      <tr>
        <th scope="row"><button type="button" class="quiet" data-ledger-good="${row.key}" aria-pressed="${row.key === selected}">${row.name}</button></th>
        ${['production', 'consumption', 'opening', 'imports', 'exports', 'internal', 'other', 'closing', 'committed', 'delivered', 'inTransit'].map((column) => `<td>${cell(row,column)}</td>`).join('')}
      </tr>`).join('');
    if (focusedGood) rows.querySelector(`[data-ledger-good="${focusedGood}"]`)?.focus({ preventScroll: true });
    const resource = summary.rows.find((row) => row.key === selected);
    const campNames = new Map(game.camps.map(({ id, name }) => [id, name]));
    const movements = [...resource.details].reverse();
    const forecast = outlook.length ? `<h3>Previsión diaria · ${resource.name}</h3>
      <ul class="economy-events">${outlook.map(item =>
        `<li><span>${escape(item.camp.name)} · ${escape(world.cells[item.camp.id].biome)}</span><strong>+${item.yield[selected] ?? 0}${selected === 'food' ? ' · −' + item.need + ' en raciones' : ''}</strong></li>`
      ).join('')}</ul>` : '';
    details.innerHTML = forecast + `<h3>Movimientos · ${resource.name}</h3>` + (movements.length
      ? `<ul class="economy-events">${movements.map(({ turn, site, delta, label, peer }) => {
        const cell = world.cells[site];
        const name = campNames.get(site) ?? `(${cell.x + 1}, ${cell.y + 1})`;
        const other = peer == null ? null : campNames.get(peer) ?? `Celda ${peer}`;
        const route = other == null ? name : delta > 0 ? `${other} → ${name}` : `${name} → ${other}`;
        return `<li><span><time>${date(turn)}</time> · ${escape(route)} · ${escape(label)}</span><strong>${delta > 0 ? '+' : ''}${amount(delta)}</strong></li>`;
      }).join('')}</ul>`
      : '<p class="empty">No se registraron movimientos en este período.</p>');
  }

  scope.addEventListener('change', update);
  find("economy-sort").addEventListener("change", update);
  period.addEventListener('change', () => { offset = 0; update(); });
  earlier.addEventListener('click', () => { offset += Number(period.value); update(); });
  later.addEventListener('click', () => { offset = Math.max(0, offset - Number(period.value)); update(); });
  rows.addEventListener('click', (event) => {
    const button = event.target.closest('[data-ledger-good]');
    if (!button) return;
    selected = button.dataset.ledgerGood;
    update();
    rows.querySelector(`[data-ledger-good="${selected}"]`).focus();
  });

  return (next, atlas) => {
    if (world === atlas && game?.camps === next.camps && game?.ledger === next.ledger && game?.study === next.study && game?.tech === next.tech
      && game?.shipments === next.shipments && game?.missions === next.missions && game?.turn === next.turn && game?.hour === next.hour) return;
    if (game?.seed !== next.seed) {
      offset = 0;
      selected = 'food';
    }
    game = next;
    world = atlas;
    renderLabor(game, world);
    const currentScope = scope.value;
    const make = (name, value) => new root.ownerDocument.defaultView.Option(name, value);
    scope.replaceChildren(
      make('Toda la campaña', 'all'),
      ...world.regions.map(({ name, id }) => make(`Región · ${name}`, `region:${id}`)),
      ...game.camps.map(({ name, id }) => make(`Localidad · ${name}`, `camp:${id}`)),
    );
    scope.value = [...scope.options].some(({ value }) => value === currentScope) ? currentScope : 'all';
    update();
  };
}
