import { freeJobs } from './jobs.mjs';
import { addMovement, appendLedger } from './ledger.mjs';

// Provisional batch size and duration. One active batch per locality.
export const RECIPE = Object.freeze({ wood: 2, boards: 1, hours: 12, artisans: 1 });

export function craftQuote(game, id) {
  const camp = game.camps.find(site => site.id === id);
  const due = game.hour + RECIPE.hours;
  let reason = '';
  if (!camp) reason = 'Localidad desconocida.';
  else if (!Number.isSafeInteger(due)) reason = 'La fabricación requiere el reloj de campaña.';
  else if (camp.craft) reason = 'Ya hay un encargo en curso.';
  else if (!camp.buildings.includes('woodshed')) reason = 'Construye un cobertizo forestal.';
  else if (!(freeJobs(game, camp).artisans >= RECIPE.artisans)) reason = 'Falta un artesano disponible.';
  else if (camp.stock.wood < RECIPE.wood) reason = `Se necesitan ${RECIPE.wood} de madera.`;
  else if (!Number.isSafeInteger((camp.stock.boards ?? 0) + RECIPE.boards)) reason = 'No caben más tablones.';
  return { ...RECIPE, reason, due };
}

export function startCraft(game, id) {
  const { reason, due } = craftQuote(game, id);
  if (reason) throw Error(reason);
  const camps = game.camps.map(camp => camp.id !== id ? camp : {
    ...camp, craft: { start: game.hour, due },
    stock: { ...camp.stock, wood: camp.stock.wood - RECIPE.wood },
  });
  // Debit once at reservation. A cancellation reverses the same ledger category.
  const entries = [];
  addMovement(entries, game.turn, id, 'wood', -RECIPE.wood, 'consumption', 'Tablón · madera comprometida');
  return appendLedger({ ...game, camps }, entries);
}

export function cancelCraft(game, id) {
  const camp = game.camps.find(site => site.id === id);
  if (!camp?.craft || camp.craft.due <= game.hour) throw Error('No hay encargo pendiente.');
  const { craft, ...released } = camp;
  const stock = { ...camp.stock, wood: camp.stock.wood + RECIPE.wood };
  const camps = game.camps.map(site => site === camp ? { ...released, stock } : site);
  const entries = [];
  addMovement(entries, game.turn, id, 'wood', RECIPE.wood, 'consumption', 'Tablón · devolución por cancelación');
  return appendLedger({ ...game, camps }, entries);
}

export function resolveCraft(game) {
  const entries = [];
  const camps = game.camps.map(camp => {
    if (!camp.craft || camp.craft.due > game.hour) return camp;
    const { craft, ...released } = camp;
    const stock = { ...camp.stock, boards: (camp.stock.boards ?? 0) + RECIPE.boards };
    addMovement(entries, game.turn, camp.id, 'boards', RECIPE.boards, 'production', 'Tablón terminado');
    return { ...released, stock };
  });
  return entries.length ? appendLedger({ ...game, camps }, entries) : game;
}

export function validateCraft(game) {
  for (const { craft, buildings } of game.camps) {
    if (craft === undefined) continue;
    if (!buildings.includes('woodshed') || !Number.isSafeInteger(craft?.start) || craft.start < 0
      || !Number.isSafeInteger(craft.due) || craft.due !== craft.start + RECIPE.hours
      || !(craft.start <= game.hour && game.hour < craft.due)) {
      throw Error('Encargo de fabricación no válido.');
    }
  }
}
