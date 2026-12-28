import { campProduction, campFoodNeed } from './game.mjs';
import { civil } from './civil.mjs';
import { LEDGER_DAYS, summarizeLedger } from './ledger.mjs';

const escape = (value) => String(value).replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);
const date = (turn) => {
  const { day, month, year } = civil((turn - 1) * 24);
  return `${day}/${month}/${year}`;
};
const amount = (quantity) => quantity < 0 ? `−${-quantity}` : String(quantity);

export function mountEconomy(root) {
  root.classList.add('economy');
  root.innerHTML = `
    <div class="economy-filters">
      <label>Ámbito <select id="economy-scope"></select></label>
      <label>Período <select id="economy-period"><option value="1">1 día</option><option value="7">7 días</option><option value="30">30 días</option></select></label>
      <div class="economy-navigation">
        <button id="economy-earlier" type="button" aria-label="Período anterior">←</button>
        <span id="economy-dates"></span>
        <button id="economy-later" type="button" aria-label="Período siguiente">→</button>
      </div>
    </div>
    <div class="economy-table" tabindex="0" role="region" aria-label="Balance de recursos">
      <table>
        <thead><tr><th scope="col">Recurso</th><th scope="col">Producción</th><th scope="col">Consumo</th><th scope="col">Apertura</th><th scope="col">Importado</th><th scope="col">Exportado</th><th scope="col">Traslado interno</th><th scope="col">Otros movimientos</th><th scope="col">Cierre</th><th scope="col" title="Fuera del almacén hasta la llegada">En tránsito ahora</th></tr></thead>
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
    dates.textContent = summary.from === summary.to ? date(end) : `${date(summary.from)} – ${date(end)}`;
    earlier.disabled = summary.from <= oldest;
    later.disabled = offset === 0;
    const outlook = end === game.turn ? game.camps
      .filter(camp => scopeName === 'all' || (scopeName === 'camp' ? camp.id : world.cells[camp.id].region) === Number(scopeId))
      .map(camp => ({camp, yield:campProduction(game, world, camp), need:campFoodNeed(camp)})) : [];
    const cell = (row, column) => {
      const current = amount(row[column]);
      if (!outlook.length || !['production','consumption'].includes(column)) return current;
      const expected = outlook.reduce((sum, item) => sum + (column === 'production' ? item.yield[row.key] : row.key === 'food' ? item.need : 0), 0);
      return current + `<small>Prev. ${expected}/día</small>`;
    };
    rows.innerHTML = summary.rows.map((row) => `
      <tr>
        <th scope="row"><button type="button" class="quiet" data-ledger-good="${row.key}" aria-pressed="${row.key === selected}">${row.name}</button></th>
        ${['production', 'consumption', 'opening', 'imports', 'exports', 'internal', 'other', 'closing', 'inTransit'].map((column) => `<td>${cell(row,column)}</td>`).join('')}
      </tr>`).join('');
    const resource = summary.rows.find((row) => row.key === selected);
    const campNames = new Map(game.camps.map(({ id, name }) => [id, name]));
    const movements = [...resource.details].reverse();
    const forecast = outlook.length ? `<h3>Previsión diaria · ${resource.name}</h3>
      <ul class="economy-events">${outlook.map(item =>
        `<li><span>${escape(item.camp.name)} · ${escape(world.cells[item.camp.id].biome)}</span><strong>+${item.yield[selected]}${selected === 'food' ? ' · −' + item.need + ' en raciones' : ''}</strong></li>`
      ).join('')}</ul>` : '';
    details.innerHTML = forecast + `<h3>Movimientos · ${resource.name}</h3>` + (movements.length
      ? `<ul class="economy-events">${movements.map(({ turn, site, delta, label }) => {
        const cell = world.cells[site];
        const name = campNames.get(site) ?? `(${cell.x + 1}, ${cell.y + 1})`;
        return `<li><span><time>${date(turn)}</time> · ${escape(name)} · ${escape(label)}</span><strong>${delta > 0 ? '+' : ''}${amount(delta)}</strong></li>`;
      }).join('')}</ul>`
      : '<p class="empty">No se registraron movimientos en este período.</p>');
  }

  scope.addEventListener('change', update);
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
      && game?.shipments === next.shipments && game?.turn === next.turn) return;
    if (game?.seed !== next.seed) {
      offset = 0;
      selected = 'food';
    }
    game = next;
    world = atlas;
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
