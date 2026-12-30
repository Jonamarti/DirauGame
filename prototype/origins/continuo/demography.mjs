// Fixed-point births. Rates are per thousand residents per 365 days.
const threshold = 365_000;
const baseRate = 40;
const aidedRate = 50;
const moderatedRate = 30;
const aidPeriod = 30;
export const familyPolicyDelay = 270;
const delay = familyPolicyDelay;
const childhood = 16 * 365;

// Each entry stores the days remaining until a resident joins the workforce.
export function adultPopulation(camp) {
  return (camp.population ?? 24) - (camp.children?.length ?? 0);
}

export function campFoodNeed(camp) {
  return Math.ceil(camp.population / 4);
}

export function reservedPlaces(game, camp) {
  return (game.missions ?? []).reduce((reserved, mission) =>
    reserved + (mission.from === camp.id && mission.kind !== 'foundation' ? mission.people : 0), 0);
}

function policyRate(aid, moderation) {
  return moderation === '1' ? moderatedRate : aid === '1' ? aidedRate : baseRate;
}

function advanceHistory(history, active) {
  const updated = (history + (active ? '1' : '0')).slice(-delay);
  return updated.includes('1') ? updated : '';
}

function dailyConditions(camp, reserved) {
  const reserve = campFoodNeed(camp) * 2;
  const freeHousing = Math.max(0, camp.capacity - camp.population - reserved);
  const blocked = adultPopulation(camp) < 2 ? 'Hacen falta dos adultos.' :
    !freeHousing ? 'Sin plazas libres. Amplía las cabañas.' :
    camp.shortage || camp.stock.food < reserve ? 'Se necesitan dos días de alimento en reserva.' : '';
  const price = Math.ceil(camp.population / 10);
  const prepaid = camp.aidDays ?? 0;
  const supported = Boolean(camp.familyAid && !blocked && (prepaid || camp.stock.food >= reserve + price));
  const history = camp.aidHistory ?? '';
  const moderationHistory = camp.moderationHistory ?? '';
  const rate = policyRate(history.length === delay ? history[0] : '0',
    moderationHistory.length === delay ? moderationHistory[0] : '0');
  const progress = camp.birthProgress ?? 0;
  const step = blocked ? 0 : camp.population * rate;
  return { blocked, reserve, freeHousing, price, prepaid, supported, rate, progress, step, history, moderationHistory,
    percent: Math.floor(progress * 100 / threshold) };
}

// Hold current circumstances fixed while reading delayed policy effects.
export function demographicOutlook(camp, reserved = 0) {
  const conditions = dailyConditions(camp, reserved);
  const aid = conditions.history.padStart(delay, '0') + (conditions.supported ? '1' : '0');
  const moderation = conditions.moderationHistory.padStart(delay, '0') + (camp.familyModeration ? '1' : '0');
  let left = threshold - conditions.progress;
  let days = null;
  let nextPolicyChange = null;
  let rate;
  for (let index = 0; index <= delay; index++) {
    rate = policyRate(aid[index], moderation[index]);
    if (rate !== conditions.rate && !nextPolicyChange) nextPolicyChange = { days: index + 1, rate };
    if (!days && conditions.step) {
      left -= camp.population * rate;
      if (left <= 0) days = index + 1;
    }
  }
  if (conditions.step && !days) days = delay + 1 + Math.ceil(left / (camp.population * rate));
  return { ...conditions, days, nextPolicyChange };
}

// Project only local production and confirmed food deliveries. Transit arriving
// exactly at midnight enters stock after that day's production and consumption.
export function populationOutlook(camp, { reserved = 0, dailyFood, deliveries = [], schedule }) {
  const horizon = 30;
  const localBalance = dailyFood - campFoodNeed(camp);
  const arrivals = new Map();
  for (const { day, quantity, afterRations } of deliveries) {
    const entry = arrivals.get(day) ?? { before: 0, after: 0 };
    entry[afterRations ? 'after' : 'before'] += quantity;
    arrivals.set(day, entry);
  }
  let projected = camp;
  let reserveRisk = null;
  let deficit = null;
  let arriving = 0;
  for (let day = 1; day <= horizon; day++) {
    const { before = 0, after = 0 } = arrivals.get(day) ?? {};
    const foodAfterRations = projected.stock.food + before + (schedule?.[day - 1] ?? dailyFood) - campFoodNeed(projected);
    projected = {
      ...projected, shortage: Math.max(0, -foodAfterRations),
      stock: { ...projected.stock, food: Math.max(0, foodAfterRations) },
    };
    if (projected.shortage && !deficit) deficit = { day, amount: projected.shortage };
    projected = growCamp(projected, [], reserved);
    arriving += before + after;
    if (after) projected = { ...projected, stock: { ...projected.stock, food: projected.stock.food + after } };
    if (!reserveRisk && projected.stock.food < campFoodNeed(projected) * 2) reserveRisk = day;
  }
  return { horizon, localBalance, reserveRisk, deficit, arriving, foodAtHorizon: projected.stock.food };
}

export function growCamp(camp, events, reserved = 0) {
  if (camp.children?.length) {
    const children = camp.children.filter(days => days > 1).map(days => days - 1);
    const adults = camp.children.length - children.length;
    if (adults) events.push(`${camp.name} · Nuevos adultos disponibles: ${adults}.`);
    camp = {...camp, children};
  }
  const { step, progress, supported, prepaid, price, history, moderationHistory } = dailyConditions(camp, reserved);
  if (history || supported) camp = { ...camp, aidHistory: advanceHistory(history, supported) };
  if (moderationHistory || camp.familyModeration) {
    camp = { ...camp, moderationHistory: advanceHistory(moderationHistory, camp.familyModeration) };
  }
  if (!step) return camp;
  const births = Math.min(camp.capacity - reserved - camp.population, Math.floor((progress + step) / threshold));
  const next = { ...camp, population: camp.population + births, birthProgress: (progress + step) % threshold };
  if (supported) {
    if (!prepaid) next.stock = { ...camp.stock, food: camp.stock.food - price };
    next.aidDays = (prepaid || aidPeriod) - 1;
  }
  if (births) next.children = [...(camp.children ?? []), ...Array(births).fill(childhood)];
  if (births) events.push(`${camp.name} · ${births === 1 ? 'Un nacimiento' : births + ' nacimientos'}. Población de ${next.population} habitantes.`);
  return next;
}

function setFamilyPolicy(game, id, enabled, policy, otherPolicy, name) {
  const camp = game.camps.find(c => c.id === id);
  if (!camp || typeof enabled !== 'boolean') throw Error('La política de natalidad no es válida.');
  if (Boolean(camp[policy]) === enabled) return game;
  const next = { ...camp, [policy]: enabled };
  const replaced = enabled && camp[otherPolicy];
  if (replaced) next[otherPolicy] = false;
  const message = `${camp.name} · ${name} ${enabled ? 'activada' : 'suspendida'}.${replaced ? ' Se suspendió la otra política.' : ''} El cambio tarda ${delay} días.`;
  return { ...game, camps: game.camps.map(c => c === camp ? next : c),
    events: [message, ...game.events].slice(0, 24) };
}

export function setFamilyAid(game, id, enabled) {
  return setFamilyPolicy(game, id, enabled, 'familyAid', 'familyModeration', 'Ayuda a la natalidad');
}

export function setFamilyModeration(game, id, enabled) {
  return setFamilyPolicy(game, id, enabled, 'familyModeration', 'familyAid', 'Moderación voluntaria');
}

export function validateDemography(camp) {
  if (camp.children !== undefined && (!Array.isArray(camp.children) || !Number.isSafeInteger(camp.population) || camp.children.length > camp.population ||
      camp.children.some(days => !Number.isInteger(days) || days < 1 || days > childhood))) {
    throw Error('El censo infantil no es válido.');
  }
  for (const [field, max] of [['birthProgress',threshold], ['aidDays',aidPeriod]]) {
    if (camp[field] !== undefined && (!Number.isInteger(camp[field]) || camp[field] < 0 || camp[field] >= max)) {
      throw Error('El progreso demográfico no es válido.');
    }
  }
  for (const field of ['aidHistory', 'moderationHistory']) {
    const history = camp[field];
    if (history !== undefined && (typeof history !== 'string' || history.length > delay || /[^01]/.test(history))) {
      throw Error('El historial de natalidad no es válido.');
    }
  }
  if ([camp.familyAid, camp.familyModeration].some(policy => policy !== undefined && typeof policy !== 'boolean')
    || (camp.familyAid && camp.familyModeration)) throw Error('La política de natalidad no es válida.');
  const aid = (camp.aidHistory ?? '').padStart(delay, '0');
  const moderation = (camp.moderationHistory ?? '').padStart(delay, '0');
  if (Array.from(aid).some((entry, index) => entry === '1' && moderation[index] === '1')) {
    throw Error('El historial de natalidad contiene políticas incompatibles.');
  }
}

export function awayPorters(game, camp) {
  if (!game.shipments?.length && !game.returns?.length) return 0;
  let people = 0;
  for (const trips of [game.shipments, game.returns]) {
    for (const trip of trips ?? []) if (trip.from === camp.id) people += trip.people ?? 0;
  }
  return people;
}

export function workOccupants(game, camp) {
  const builders = camp.construction ? camp.construction.people ?? 1 : 0;
  const researchers = game.study?.campId === camp.id ? game.study.people ?? 1 : 0;
  return Number(Boolean(camp.craft)) + awayPorters(game, camp) + builders + researchers + (camp.watch ?? 0);
}

// A daily ration unit feeds up to four residents. Ignore stock and one-off deliveries.
export function carryingCapacity(camp, schedule, reserved = 0) {
  const food = 4 * Math.floor(schedule.reduce((sum, units) => sum + units, 0) / schedule.length);
  const housing = camp.capacity;
  const margin = Math.min(food, housing) - camp.population - reserved;
  const limit = food === housing ? 'vivienda y alimento' : food < housing ? 'alimento' : 'vivienda';
  return { food, housing, margin, limit };
}
