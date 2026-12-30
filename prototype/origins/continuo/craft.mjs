import { taskFactor } from './careers.mjs';
import { campFoodNeed } from './demography.mjs';
import { civil } from './civil.mjs';
import { freeJobs } from './jobs.mjs';
import { GOODS, addMovement, appendLedger } from './ledger.mjs';

import { RECIPE, products } from './recipes.mjs';
export { RECIPE, products };

function checkProduct(product) {
  if (typeof product !== 'string' || !Object.hasOwn(products, product)) throw Error('Producto desconocido.');
}

// A batch keeps the working conditions quoted when its materials are reserved.
function duration(game, camp) {
  if (!camp?.shift || !Number.isSafeInteger(game.hour)) return RECIPE.hours;
  const month = civil(game.hour).month;
  const heat = month >= 6 && month <= 8 ? 0.95 : 1;
  const fed = Math.max(0.5, 1 - (camp.shortage || 0) / Math.max(1, campFoodNeed(camp)) / 2);
  const tools = game.tech.includes('carpentry') ? 1.1 : 1;
  const skill = taskFactor(camp, game.tech, 'artisans');
  return Math.ceil(RECIPE.hours / (skill * heat * fed * tools));
}

export function craftQuote(game, id, product = 'boards') {
  checkProduct(product);
  const camp = game.camps.find(site => site.id === id);
  const hours = camp?.craft ? camp.craft.due - camp.craft.start
    : duration(game, camp);
  const due = game.hour + hours;
  let reason = '';
  if (!camp) reason = 'Localidad desconocida.';
  else if (!Number.isSafeInteger(due)) reason = 'La fabricación requiere el reloj de campaña.';
  else if (camp.craft) reason = 'Ya hay un encargo en curso.';
  else if (!camp.buildings.includes('woodshed')) reason = 'Construye un cobertizo forestal.';
  else if (!(freeJobs(game, camp).artisans >= RECIPE.artisans)) reason = 'Falta un artesano disponible.';
  else if (camp.stock.wood < RECIPE.wood) reason = `Se necesitan ${RECIPE.wood} de madera.`;
  else if (!Number.isSafeInteger((camp.stock[product] ?? 0) + products[product])) reason = 'No hay espacio para el producto.';
  return { wood: RECIPE.wood, artisans: RECIPE.artisans, [product]: products[product], hours, reason, due };
}

export function startCraft(game, id, product = 'boards') {
  const { reason, due, hours } = craftQuote(game, id, product);
  if (reason) throw Error(reason);
  const camps = game.camps.map(camp => camp.id !== id ? camp : {
    ...camp, craft: { ...(product === 'boards' ? {} : { product }), start: game.hour, due, ...(hours === RECIPE.hours ? {} : { hours }) },
    stock: { ...camp.stock, wood: camp.stock.wood - RECIPE.wood },
  });
  // Debit once at reservation. A cancellation reverses the same ledger category.
  const entries = [];
  addMovement(entries, game.turn, id, 'wood', -RECIPE.wood, 'consumption', GOODS[product] + ' · madera comprometida');
  return appendLedger({ ...game, camps }, entries);
}

export function cancelCraft(game, id) {
  const camp = game.camps.find(site => site.id === id);
  if (!camp?.craft || camp.craft.due <= game.hour) throw Error('No hay encargo pendiente.');
  const { craft, ...released } = camp;
  const stock = { ...camp.stock, wood: camp.stock.wood + RECIPE.wood };
  const camps = game.camps.map(site => site === camp ? { ...released, stock } : site);
  const entries = [];
  addMovement(entries, game.turn, id, 'wood', RECIPE.wood, 'consumption', GOODS[craft.product ?? 'boards'] + ' · devolución por cancelación');
  return appendLedger({ ...game, camps }, entries);
}

export function resolveCraft(game) {
  const entries = [];
  const camps = game.camps.map(camp => {
    if (!camp.craft || camp.craft.due > game.hour) return camp;
    const { craft, ...released } = camp;
    const product = craft.product ?? 'boards';
    const stock = { ...camp.stock, [product]: (camp.stock[product] ?? 0) + products[product] };
    addMovement(entries, game.turn, camp.id, product, products[product], 'production', GOODS[product] + ' · lote terminado');
    return { ...released, stock };
  });
  return entries.length ? appendLedger({ ...game, camps }, entries) : game;
}

export function validateCraft(game) {
  for (const { craft, buildings, shift } of game.camps) {
    if (craft === undefined) continue;
    if (craft?.product !== undefined) checkProduct(craft.product);
    if (!buildings.includes('woodshed') || !Number.isSafeInteger(craft?.start) || craft.start < 0
      || !Number.isSafeInteger(craft.due) || craft.due !== craft.start + (craft.hours ?? RECIPE.hours)
      || (craft.hours !== undefined && (!shift || !Number.isSafeInteger(craft.hours) || craft.hours < 10 || craft.hours > 32))
      || !(craft.start <= game.hour && game.hour < craft.due)) {
      throw Error('Encargo de fabricación no válido.');
    }
  }
}
