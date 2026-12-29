const occupations = ['farmers', 'gatherers', 'loggers', 'miners', 'artisans', 'porters'];
const priorities = {
  industry: [6, 6, 4, 2, 3, 3],
  balanced: [6, 6, 6, 6],
  food: [9, 9, 3, 3],
  wood: [5, 4, 11, 4],
  copper: [5, 4, 4, 11],
};

const validCount = (value) => Number.isSafeInteger(value) && value >= 0;
const sum = (counts) => counts.reduce((total, count) => total + count, 0);
const byOccupation = (counts) => Object.fromEntries(occupations.slice(0, counts.length).map((key, index) => [key, counts[index]]));

export function validateLabor(plan, available) {
  if (!plan || typeof plan !== 'object' || Array.isArray(plan) || typeof plan.mode !== 'string') {
    throw new Error('Plan de trabajo no válido.');
  }
  if (Object.hasOwn(priorities, plan.mode)) return { mode: plan.mode };
  if (plan.mode !== 'manual') throw new Error('Prioridad de trabajo no válida.');

  const extended = 'artisans' in plan || 'porters' in plan;
  const counts = occupations.slice(0, extended ? 6 : 4).map((key, i) =>
    i >= 4 && !Object.hasOwn(plan, key) ? 0 : plan[key]);
  if (!counts.every(validCount) || !validCount(sum(counts))) {
    throw new Error('Los cupos de los oficios deben ser enteros no negativos.');
  }
  if (available !== undefined && sum(counts) !== available) {
    throw new Error(`Los cupos deben sumar los ${available} adultos disponibles.`);
  }
  return { mode: 'manual', ...byOccupation(counts) };
}

// First round each exact quota, then reconcile at the closest rounding boundaries.
// Stable occupation order breaks ties so changes in staffing do not reshuffle prior seats.
function apportion(weights, available) {
  const weight = weights.map(BigInt);
  const total = weight.reduce((acc, count) => acc + count, 0n);
  const seats = BigInt(available);
  const counts = weight.map((count) => (2n * seats * count + total) / (2n * total));
  let assigned = counts.reduce((acc, count) => acc + count, 0n);

  while (assigned !== seats) {
    const change = assigned < seats ? 1n : -1n;
    let best = -1;
    for (let index = 0; index < weight.length; index++) {
      if (weight[index] === 0n || (change < 0n && counts[index] === 0n)) continue;
      if (best < 0) {
        best = index;
        continue;
      }
      const candidate = (2n * counts[index] + change) * weight[best];
      const current = (2n * counts[best] + change) * weight[index];
      if (change > 0n ? candidate < current : candidate >= current) best = index;
    }
    counts[best] += change;
    assigned += change;
  }

  return byOccupation(counts.map(Number));
}

export function laborPlan(camp, available, plan = camp.labor) {
  if (!validCount(available)) throw new Error('Número de adultos disponibles no válido.');
  const normalized = plan === undefined ? undefined : validateLabor(plan);
  const mode = normalized?.mode ?? 'balanced';
  const weights = mode === 'manual' ? occupations.slice(0, 'artisans' in normalized ? 6 : 4).map((key) => normalized[key]) : priorities[mode];
  return apportion(weights.some(Boolean) ? weights : priorities.balanced, available);
}

export function laborRates(base, { farmers, gatherers, loggers, miners }, farmBonus = 0) {
  return {
    food: base.food * ((farmers + gatherers) / 12) + farmBonus * (farmers / 6),
    wood: base.wood * (loggers / 6),
    copper: base.copper * (miners / 6),
  };
}

export function laborProduction(...args) {
  const { food, wood, copper } = laborRates(...args);
  return { food: Math.floor(food), wood: Math.floor(wood), copper: Math.floor(copper) };
}
