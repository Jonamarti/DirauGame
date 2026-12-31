import { taskFactor } from './careers.mjs';
import { campFoodNeed } from './demography.mjs';
import { civil } from './civil.mjs';
import { freeJobs } from './jobs.mjs';
import { GOODS, addMovement, appendLedger } from './ledger.mjs';

import { RECIPE, products, materials } from './recipes.mjs';
export { RECIPE, products };

function checkProduct(product) {
  if (typeof product !== 'string' || !Object.hasOwn(products, product)) throw Error('Producto desconocido.');
}

function requirements(game, buildings, product) {
  if (product !== 'boards' && product !== 'charcoal') {
    if (!game.tech.includes('kilns') || !game.tech.includes('copperwork')) return 'Investiga Hornos y Cobre trabajado.';
    if ((product === 'bronze' || product === 'bronzeGear') && !game.tech.includes('bronze')) return 'Investiga Bronce.';
    return buildings.includes('workshop') ? '' : 'Construye un taller de cobre.';
  }
  return buildings.includes('woodshed') ? '' : 'Construye un cobertizo forestal.';
}

function moveInputs(game, camp, product, sign) {
  const stock = {...camp.stock};
  const entries = [];
  for (const [good, amount] of Object.entries(materials(product))) {
    stock[good] += sign * amount;
    if (!Number.isSafeInteger(stock[good]) || stock[good] < 0) throw Error('Saldo de taller inválido.');
    addMovement(entries, game.turn, camp.id, good, sign * amount, 'consumption',
      GOODS[product] + (sign < 0 ? ' · reserva' : ' · devolución por cancelación'));
  }
  return {stock, entries};
}

// A batch keeps the working conditions quoted when its materials are reserved.
function metalDiscount(game, product) {
  if (game.pace !== 2 || !['copper','tin','bronze','bronzeGear'].includes(product)) return 0;
  return ['bronzeHeat','ironHeat','steelHeat'].filter(key => game.tech.includes(key)).length;
}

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
    : Math.max(7, duration(game, camp) - metalDiscount(game,product));
  const due = game.hour + hours;
  const inputs = materials(product);
  const missing = Object.entries(inputs).filter(([good,n]) => (camp?.stock[good] ?? 0) < n);
  let reason = '';
  if (!camp) reason = 'Localidad desconocida.';
  else if (!Number.isSafeInteger(due)) reason = 'La fabricación requiere el reloj de campaña.';
  else if (camp.craft) reason = 'Ya hay un encargo en curso.';
  else if (requirements(game, camp.buildings, product)) reason = requirements(game, camp.buildings, product);
  else if (product === 'bronzeGear' && game.pace === 2 && !game.tech.includes('bronzeWeapons')) reason = 'Investiga Armas de bronce.';
  else if (!(freeJobs(game, camp).artisans >= RECIPE.artisans)) reason = 'Falta un artesano disponible.';
  else if (missing.length) reason = 'Falta ' + missing.map(([g,n]) => (n - (camp.stock[g] ?? 0)) + ' de ' + GOODS[g]).join(', ') + '.';
  else if (!Number.isSafeInteger((camp.stock[product] ?? 0) + products[product])) reason = 'No hay espacio para el producto.';
  return { inputs, ...inputs, artisans: RECIPE.artisans, [product]: products[product], hours, reason, due };
}

export function startCraft(game, id, product = 'boards') {
  const { reason, due, hours } = craftQuote(game, id, product);
  if (reason) throw Error(reason);
  const {stock, entries} = moveInputs(game, game.camps.find(c => c.id === id), product, -1);
  const camps = game.camps.map(camp => camp.id !== id ? camp : {
    ...camp, craft: { ...(product === 'boards' ? {} : { product }), start: game.hour, due, ...(hours === RECIPE.hours ? {} : { hours }) },
    stock,
  });
  return appendLedger({ ...game, camps }, entries);
}

export function cancelCraft(game, id) {
  const camp = game.camps.find(site => site.id === id);
  if (!camp?.craft || camp.craft.due <= game.hour) throw Error('No hay encargo pendiente.');
  const { craft, ...released } = camp;
  const {stock, entries} = moveInputs(game, camp, craft.product ?? 'boards', 1);
  const camps = game.camps.map(site => site === camp ? { ...released, stock } : site);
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
    // Honor earlier reservations even when a new discovery is now required.
    const discount = metalDiscount(game,craft?.product);
    const minimum = (shift ? 10 : RECIPE.hours) - discount;
    if (requirements(game, buildings, craft?.product ?? 'boards') || !Number.isSafeInteger(craft?.start) || craft.start < 0
      || !Number.isSafeInteger(craft.due) || craft.due !== craft.start + (craft.hours ?? RECIPE.hours)
      || (craft.hours !== undefined && (!Number.isSafeInteger(craft.hours) || craft.hours < minimum || craft.hours > (shift ? 32 : RECIPE.hours) || (!shift && !discount)))
      || !(craft.start <= game.hour && game.hour < craft.due)) {
      throw Error('Encargo de fabricación no válido.');
    }
  }
}
