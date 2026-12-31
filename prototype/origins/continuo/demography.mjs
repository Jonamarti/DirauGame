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

// Aggregate women sharing an age band, birth count and lifetime limit.
// The game admits workers at 16. Fertility starts two years later and ends at 43.
const windowDays = 27 * 365;
const limits = [3, 2, 4, 1, 5, 6, 8, 7, 9, 10];
const order = (a,b) => a.born - b.born || a.days - b.days || a.limit - b.limit;
export function mergeFamilies(a,b) {
  const merged = [];
  for (const group of [...a,...b].sort(order)) {
    const last = merged.at(-1);
    if (last && order(last,group) === 0) last.count += group.count;
    else merged.push({...group});
  }
  return merged;
}

export function initialFamilies(adults) {
  const women = Math.floor(adults / 2);
  return limits.flatMap((limit,i) => {
    const count = Math.ceil((women-i)/limits.length);
    return count > 0 ? [{days:(9+(i%5)*4)*365, limit, born:0, count}] : [];
  });
}

export function validateFamilies(groups,adults) {
  const invalid = () => { throw Error('Cohortes familiares no válidas.'); };
  if (!Array.isArray(groups) || groups.length > adults) invalid();
  let total = 0;
  for (const g of groups) {
    if (!g || ![g.days,g.limit,g.born,g.count].every(Number.isSafeInteger) ||
        g.days < 1 || g.days > windowDays || g.count < 1 || g.limit < 1 ||
        g.limit > 10 || g.born < 0 || g.born > g.limit) invalid();
    total += g.count;
    if (total > adults) invalid();
  }
}

// Round cumulative shares so splitting several small groups conserves the total.
export function splitFamilies(groups,people,adults) {
  const stay = [], move = [];
  let total = 0, taken = 0;
  for (const g of groups) {
    total += g.count;
    const count = Math.round(total * people / adults) - taken;
    if (count) move.push({...g,count});
    if (count < g.count) stay.push({...g,count:g.count-count});
    taken += count;
  }
  return {stay,move};
}

export const isFertileAge = (g, elapsed = 0) => g.days > elapsed && g.days - elapsed <= 25*365;
const eligible = (g, elapsed = 0) => g.born < g.limit && isFertileAge(g,elapsed);
export function ageTravelers(mission) {
  if(mission.children!==undefined){
    const children=mission.children.filter(days=>days>1).map(days=>days-1);
    return advanceFamilies({...mission,children},0,mission.children.length-children.length);
  }
  return {...mission, families:mission.families.filter(g => g.days > 1).map(g => ({...g,days:g.days-1}))};
}
function contributors(camp, elapsed = 0) {
  return camp.families?.reduce((sum,g) => sum + (eligible(g,elapsed) ? g.count : 0),0) ?? camp.population;
}

function advanceFamilies(camp, births, adults) {
  let remaining = births;
  const groups = [];
  for (const g of camp.families) {
    const mothers = eligible(g) ? Math.min(g.count,remaining) : 0;
    remaining -= mothers;
    if (g.days === 1) continue;
    if (mothers) groups.push({...g,days:g.days-1,born:g.born+1,count:mothers});
    if (g.count > mothers) groups.push({...g,days:g.days-1,count:g.count-mothers});
  }
  // Alternate entrants in pairs, cycling family limits across generations.
  let index = camp.adultCycle ?? 0;
  for (let i=0; i<adults; i++) {
    if (index % 2 === 0) groups.push({days:windowDays,limit:limits[index/2],born:0,count:1});
    index = (index+1) % (2*limits.length);
  }
  return {...camp, families:mergeFamilies(groups,[]), ...(adults ? {adultCycle:index} : {})};
}

// Only residents outside the reproductive cohorts can be elders. When the
// cohorts move, apportion elders among the remaining seats, never twice.
const familyCount = groups => groups.reduce((sum,group) => sum + group.count, 0);
export function splitElders(elders = 0, groups, adults, movingGroups, people) {
  const others = adults - familyCount(groups);
  const move = others ? Math.round(elders * (people - familyCount(movingGroups)) / others) : 0;
  return {stay:elders - move, move};
}

export function validateElders(elders, groups, adults) {
  if (!Number.isSafeInteger(elders) || elders < 0 || elders > adults - familyCount(groups)) {
    throw Error('Censo de mayores no válido.');
  }
}

// Fixed-point adult-days outside the family cohorts, then elder-days.
// These are aggregate transitions, not individual dates of birth or death.
const seniorThreshold = 32 * 365;
const deathThreshold = 10 * 365;
function ageResidents(camp, events, occupied) {
  const adults = adultPopulation(camp);
  const elders = camp.elders ?? 0;
  const younger = adults - familyCount(camp.families) - elders;
  const aging = (camp.aging ?? 0) + younger;
  const older = Math.floor(aging / seniorThreshold);
  const mortality = (camp.mortality ?? 0) + elders;
  // Postpone a death when every adult is committed to a task.
  const deaths = Math.min(Math.floor(mortality / deathThreshold), elders, Math.max(0,adults - occupied));
  if (deaths) events.push(`${camp.name} · Fallecimientos por vejez (${deaths}).`);
  return {...camp, population:camp.population - deaths, elders:elders + older - deaths,
    aging:aging % seniorThreshold, mortality:Math.min(deathThreshold-1, mortality-deaths*deathThreshold),
    deaths:(camp.deaths ?? 0) + deaths};
}

// Occupied cells include the founding site. Sparse settlements keep the
// village rate, dense ones approach half that rate without an abrupt cutoff.
function densityPercent(camp) {
  const cells = new Set([camp.id, ...(camp.buildingCells ?? [])]).size;
  const excess = Math.max(0, camp.population / cells - 48);
  return Math.round(50 + 50 * 48 / (48 + excess));
}

export function householdSummary(camp) {
  return {households:Math.ceil(camp.population / 4), elders:camp.elders ?? 0, deaths:camp.deaths ?? 0,
    densityPercent:densityPercent(camp), eligibleWomen:contributors(camp)};
}

function policyRate(camp, aid, moderation, density = 100) {
  if (camp.families) return Math.round((moderation === '1' ? 150 : aid === '1' ? 250 : 200) * density / 100);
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
    !contributors(camp) ? 'No quedan mujeres en edad fértil con capacidad para más hijos.' :
    !freeHousing ? 'Sin plazas libres. Amplía las cabañas.' :
    camp.shortage || camp.stock.food < reserve ? 'Se necesitan dos días de alimento en reserva.' : '';
  const price = Math.ceil(camp.population / 10);
  const prepaid = camp.aidDays ?? 0;
  const supported = Boolean(camp.familyAid && !blocked && (prepaid || camp.stock.food >= reserve + price));
  const history = camp.aidHistory ?? '';
  const moderationHistory = camp.moderationHistory ?? '';
  const density = camp.families ? densityPercent(camp) : 100;
  const rate = policyRate(camp, history.length === delay ? history[0] : '0',
    moderationHistory.length === delay ? moderationHistory[0] : '0', density);
  const progress = camp.birthProgress ?? 0;
  const step = blocked ? 0 : contributors(camp) * rate;
  return { density, blocked, reserve, freeHousing, price, prepaid, supported, rate, progress, step, history, moderationHistory,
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
    rate = policyRate(camp, aid[index], moderation[index], conditions.density);
    if (rate !== conditions.rate && !nextPolicyChange) nextPolicyChange = { days: index + 1, rate };
    if (!days && conditions.step) {
      left -= contributors(camp,index) * rate;
      if (left <= 0) days = index + 1;
    }
  }
  if (conditions.step && !days) {
    let elapsed = delay + 1;
    const changes = (camp.families ?? []).flatMap(g => [g.days - 25*365, g.days])
      .filter(day => day > elapsed).sort((a,b) => a-b);
    for (const end of [...changes, Infinity]) {
      const step = contributors(camp,elapsed) * rate;
      if (step && left <= step * (end-elapsed)) {
        days = elapsed + Math.ceil(left/step);
        break;
      }
      if (!Number.isFinite(end)) break;
      left -= step * (end-elapsed);
      elapsed = end;
    }
  }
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

export function growCamp(camp, events, reserved = 0, occupied = workOccupants({},camp)) {
  if (camp.families) camp = ageResidents(camp, events, occupied);
  let adults = 0;
  if (camp.children?.length) {
    const children = camp.children.filter(days => days > 1).map(days => days - 1);
    adults = camp.children.length - children.length;
    if (adults) events.push(`${camp.name} · Nuevos adultos disponibles: ${adults}.`);
    camp = {...camp, children};
  }
  const { step, progress, supported, prepaid, price, history, moderationHistory } = dailyConditions(camp, reserved);
  if (history || supported) camp = { ...camp, aidHistory: advanceHistory(history, supported) };
  if (moderationHistory || camp.familyModeration) {
    camp = { ...camp, moderationHistory: advanceHistory(moderationHistory, camp.familyModeration) };
  }
  if (!step) return camp.families ? advanceFamilies(camp,0,adults) : camp;
  const births = Math.min(camp.capacity - reserved - camp.population, Math.floor((progress + step) / threshold));
  const next = { ...camp, population: camp.population + births, birthProgress: (progress + step) % threshold };
  if (supported) {
    if (!prepaid) next.stock = { ...camp.stock, food: camp.stock.food - price };
    next.aidDays = (prepaid || aidPeriod) - 1;
  }
  if (births) next.children = [...(camp.children ?? []), ...Array(births).fill(childhood)];
  if (births) events.push(`${camp.name} · ${births === 1 ? 'Un nacimiento' : births + ' nacimientos'}. Población de ${next.population} habitantes.`);
  return camp.families ? advanceFamilies(next,births,adults) : next;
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
  if (camp.baseHousing !== undefined) {
    validateFamilies(camp.families,adultPopulation(camp));
    validateElders(camp.elders === undefined ? 0 : camp.elders, camp.families, adultPopulation(camp));
    for (const [field, max] of [['aging', seniorThreshold-1], ['mortality', deathThreshold-1], ['deaths', Number.MAX_SAFE_INTEGER]]) {
      const value = camp[field];
      if (value !== undefined && (!Number.isSafeInteger(value) || value < 0 || value > max)) {
        throw Error('Envejecimiento no válido.');
      }
    }
  } else if (['families','adultCycle','elders','aging','mortality','deaths'].some(field => camp[field] !== undefined)) {
    throw Error('Cohortes inesperadas.');
  }
  for (const [field, max] of [['adultCycle',2*limits.length],['birthProgress',threshold], ['aidDays',aidPeriod]]) {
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
  const researchers = game.study && game.study.campId === camp.id ? game.study.people ?? 1 : 0;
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
