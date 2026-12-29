// Fixed-point births. Rates are per thousand residents per 365 days.
const threshold = 365_000;
const baseRate = 40;
const aidedRate = 50;
const aidPeriod = 30;
const delay = 270;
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

function dailyConditions(camp, reserved) {
  const reserve = campFoodNeed(camp) * 2;
  const blocked = camp.population < 2 ? 'Hacen falta dos residentes.' :
    camp.population + reserved >= camp.capacity ? 'Sin plazas libres. Amplía las cabañas.' :
    camp.shortage || camp.stock.food < reserve ? 'Se necesitan dos días de alimento en reserva.' : '';
  const price = Math.ceil(camp.population / 10);
  const prepaid = camp.aidDays ?? 0;
  const supported = Boolean(camp.familyAid && !blocked && (prepaid || camp.stock.food >= reserve + price));
  const history = camp.aidHistory ?? '';
  const rate = history.length === delay && history[0] === '1' ? aidedRate : baseRate;
  const progress = camp.birthProgress ?? 0;
  const step = blocked ? 0 : camp.population * rate;
  return { blocked, reserve, price, prepaid, supported, rate, progress, step, history,
    percent: Math.floor(progress * 100 / threshold) };
}

// Estimate at today's population and funding, accounting for grants already paid.
export function demographicOutlook(camp, reserved = 0) {
  const conditions = dailyConditions(camp, reserved);
  if (!conditions.step) return {...conditions, days:null};
  let left = threshold - conditions.progress;
  const pipeline = conditions.history.padStart(delay, '0');
  let days = 0;
  for (const grant of pipeline) {
    left -= camp.population * (grant === '1' ? aidedRate : baseRate);
    days++;
    if (left <= 0) break;
  }
  if (left > 0) days += Math.ceil(left / (camp.population * (conditions.supported ? aidedRate : baseRate)));
  return {...conditions, days};
}

export function growCamp(camp, events, reserved) {
  if (camp.children?.length) {
    const children = camp.children.filter(days => days > 1).map(days => days - 1);
    const adults = camp.children.length - children.length;
    if (adults) events.push(`${camp.name} · Nuevos adultos disponibles: ${adults}.`);
    camp = {...camp, children};
  }
  const { step, progress, supported, prepaid, price, history } = dailyConditions(camp, reserved);
  if (history || supported) {
    const aidHistory = (history + (supported ? '1' : '0')).slice(-delay);
    camp = {...camp, aidHistory:aidHistory.includes('1') ? aidHistory : ''};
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

export function setFamilyAid(game, id, enabled) {
  const camp = game.camps.find(c => c.id === id);
  if (!camp || typeof enabled !== 'boolean') throw Error('Ayuda a la natalidad no válida.');
  if (Boolean(camp.familyAid) === enabled) return game;
  return {...game, camps:game.camps.map(c => c === camp ? {...c, familyAid:enabled} : c),
    events:[`${camp.name} · Ayuda a la natalidad ${enabled ? 'activada' : 'suspendida'}.`, ...game.events].slice(0,24)};
}

export function validateDemography(camp) {
  if (camp.children !== undefined && (!Array.isArray(camp.children) || camp.children.length > camp.population ||
      camp.children.some(days => !Number.isInteger(days) || days < 1 || days > childhood))) {
    throw Error('El censo infantil no es válido.');
  }
  for (const [field, max] of [['birthProgress',threshold], ['aidDays',aidPeriod]]) {
    if (camp[field] !== undefined && (!Number.isInteger(camp[field]) || camp[field] < 0 || camp[field] >= max)) {
      throw Error('El progreso demográfico no es válido.');
    }
  }
  if (camp.aidHistory !== undefined && (typeof camp.aidHistory !== 'string' || camp.aidHistory.length > delay || /[^01]/.test(camp.aidHistory))) {
    throw Error('El historial de ayudas no es válido.');
  }
  if (camp.familyAid !== undefined && typeof camp.familyAid !== 'boolean') throw Error('Ayuda a la natalidad no válida.');
}

export function workOccupants(game, camp) {
  const builders = camp.construction ? camp.construction.people ?? 1 : 0;
  const researchers = game.study?.campId === camp.id ? game.study.people ?? 1 : 0;
  return builders + researchers;
}
