import {validateRegionalReceipt} from './regional-food.mjs';
import { materials } from './recipes.mjs';
export const GOODS = { food: 'Alimento', wood: 'Madera', copper: 'Cobre', boards: 'Tablones', charcoal: 'Carbón vegetal', ore: 'Mineral de cobre',
  tinOre: 'Mineral de estaño', tin: 'Estaño', bronze: 'Bronce', bronzeGear: 'Equipo de bronce' };
export const LEDGER_DAYS = 90;

export function addMovement(entries, turn, site, good, delta, kind, label, peer = null) {
  if (delta) entries.push({ turn, site, good, delta, kind, label, peer });
}

export function appendLedger(game, entries) {
  const oldest = Math.max(1, game.turn - LEDGER_DAYS + 1);
  const ledger = [...(game.ledger ?? []), ...entries].filter(({ turn }) => turn >= oldest);
  return { ...game, ledger };
}

export function recordChanges(before, after, label, kind) {
  if (!after || after === before || (after.ledger && after.ledger !== before.ledger)) return after;
  const previous = new Map(before.camps.map(({ id, stock }) => [id, stock]));
  const sites = new Map(after.camps.map(({ id, stock }) => [id, stock]));
  const entries = [];
  for (const id of new Set([...previous.keys(), ...sites.keys()])) {
    for (const good of Object.keys(GOODS)) {
      const delta = (sites.get(id)?.[good] ?? 0) - (previous.get(id)?.[good] ?? 0);
      addMovement(entries, before.turn, id, good, delta, kind, label);
    }
  }
  return entries.length ? appendLedger(after, entries) : after;
}

export function restoreLedger(raw, world, turn) {
  if (raw === undefined) return [];
  const validEntry = (entry) => entry && Number.isSafeInteger(entry.turn) && entry.turn >= 1
    && entry.turn <= turn && Number.isInteger(entry.site) && world.cells[entry.site]?.region >= 0
    && Object.hasOwn(GOODS, entry.good) && Number.isSafeInteger(entry.delta) && entry.delta !== 0
    && typeof entry.kind === 'string' && entry.kind.length > 0 && entry.kind.length <= 40
    && typeof entry.label === 'string' && entry.label.length > 0 && entry.label.length <= 200
    && validateRegionalReceipt(entry)
    && (entry.peer === null || (Number.isInteger(entry.peer) && world.cells[entry.peer]?.region >= 0));
  if (!Array.isArray(raw) || !raw.every(validEntry)) throw new Error('El libro de existencias no es válido.');
  return raw.filter((entry) => entry.turn >= turn - LEDGER_DAYS + 1);
}

function classify(entry, includes) {
  if (entry.kind === 'production' || entry.kind === 'consumption') return entry.kind;
  if (entry.kind === 'transfer' && includes(entry.peer)) return 'internal';
  if (['transfer', 'trade', 'foundation'].includes(entry.kind)) {
    return entry.delta > 0 ? 'imports' : 'exports';
  }
  if (entry.kind === 'expedition') return 'other';
  return entry.delta < 0 ? 'consumption' : 'other';
}

export function summarizeLedger(game, world, { scope = 'all', id, days = 1, end = game.turn } = {}) {
  const includes = (site) => site !== null && (scope === 'camp' ? site === id
    : scope === 'region' ? world.cells[site]?.region === id : true);
  const oldest = Math.max(1, game.turn - LEDGER_DAYS + 1);
  const closingDay = Math.max(oldest, Math.min(end, game.turn));
  const from = Math.max(oldest, closingDay - days + 1);
  const rows = Object.entries(GOODS).map(([key, name]) => ({
    key, name, opening: 0, production: 0, consumption: 0, imports: 0, exports: 0,
    internal: 0, other: 0, closing: 0, inTransit: 0, committed: 0, delivered: 0, details: [],
  }));
  const byGood = Object.fromEntries(rows.map((row) => [row.key, row]));

  for (const { id: site, stock, craft } of game.camps) {
    if (!includes(site)) continue;
    if (craft) for (const [key,n] of Object.entries(materials(craft.product))) byGood[key].committed += n;
    for (const row of rows) row.closing += stock[row.key] ?? 0;
  }
  for (const shipment of game.shipments ?? []) {
    if (includes(shipment.from)) byGood[shipment.good].inTransit += shipment.quantity;
  }
  for (const entry of game.ledger ?? []) {
    if (!includes(entry.site) || entry.turn < from) continue;
    const row = byGood[entry.good];
    if (entry.turn > closingDay) {
      row.closing -= entry.delta;
      continue;
    }
    if (entry.kind === 'transfer' && entry.delta > 0) row.delivered += entry.delta;
    const category = classify(entry, includes);
    row[category] += entry.delta;
    row.details.push(entry);
  }
  for (const row of rows) {
    row.opening = row.closing - row.production - row.consumption - row.imports - row.exports - row.internal - row.other;
  }
  return { from, to: closingDay, rows };
}
