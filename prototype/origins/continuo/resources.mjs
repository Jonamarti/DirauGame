import { civil } from './civil.mjs';
import { UNIT } from './shifts.mjs';

const hoursPerDay = 24;
const hourlyScale = UNIT / hoursPerDay;
const kinds = ['food', 'wood', 'copper'];
const installations = {
  food: { label: 'Alimento', base: 20, building: 'field', extra: 8 },
  wood: { label: 'Madera', base: 16, building: 'woodshed', extra: 6 },
  copper: { label: 'Cobre', base: 12, building: 'workshop', extra: 5 },
};

const winter = { name: 'Invierno', food: 1, wood: 1, copper: 1 };
const spring = { name: 'Primavera', food: 1.1, wood: 1, copper: 0.95 };
const summer = { name: 'Verano', food: 0.85, wood: 0.95, copper: 1.1 };
const autumn = { name: 'Otoño', food: 1.05, wood: 1.1, copper: 1.05 };
const seasons = [winter, winter, spring, spring, spring, summer, summer, summer, autumn, autumn, autumn, winter];
export function seasonalFoodConditions(hour){
  const current=seasons[civil(Math.min(hour,24_000_000)).month-1];
  const report=season=>({name:season.name,percent:Math.round(season.food*100)});
  return {current:report(current),seasons:[winter,spring,summer,autumn].map(report)};
}

function capacities(cell) {
  return {
    food: Math.round((4 * (cell.food ?? 0) + (cell.water ?? 0)) * UNIT),
    wood: Math.round(4 * (cell.wood ?? 0) * UNIT),
    copper: Math.round(4 * (cell.copper ?? 0) * UNIT),
  };
}

function dailyRegeneration(cell) {
  return {
    food: (cell.food ?? 0) * 0.12 + (cell.water ?? 0) * 0.04,
    wood: (cell.wood ?? 0) * 0.08,
    copper: 0,
  };
}

function stockLabel(points) {
  const amount = points / UNIT;
  if (amount > 0 && amount < 0.01) return 'menos de 0,01';
  return Number(amount.toFixed(2)).toString().replace('.', ',');
}

// Process [hour, hour + 1). Renewable reserves recover at the start of the civil day.
export function resourceHour(camp, cell, hour, rates, describe = true) {
  if (!Number.isSafeInteger(hour) || hour < 0) throw Error('Hora de extracción no válida.');
  const { month } = civil(Math.min(hour, 24_000_000));
  const midnight = hour % hoursPerDay === 0;
  const season = seasons[month - 1];
  const capacity = capacities(cell);
  const regeneration = midnight || describe ? dailyRegeneration(cell) : undefined;
  const before = camp.resources ?? capacity;
  const resources = {};
  const gains = {};
  const limits = [];

  for (const kind of kinds) {
    const { label, base, building, extra } = installations[kind];
    const count = (camp.buildings ?? []).reduce((total, item) => total + Number(item === building), 0);
    const dailyLimit = base + count * extra;
    const recovered = regeneration ? Math.round(regeneration[kind] * season[kind] * UNIT) : 0;
    const available = Math.min(capacity[kind], before[kind] + (midnight ? recovered : 0));
    const requested = Math.round(rates[kind] * season[kind] * hourlyScale);
    const hourlyLimit = dailyLimit * hourlyScale;
    gains[kind] = Math.min(requested, hourlyLimit, available);
    resources[kind] = available - gains[kind];

    if (describe) {
      const recovery = recovered ? `Regenera ${stockLabel(recovered)} al día hasta su capacidad.` : 'Sin regeneración.';
      const installation = requested > hourlyLimit ? ' El límite de las instalaciones reduce la producción.' : '';
      const depleted = available === 0 ? ' Sin reserva natural disponible.'
        : available < Math.min(requested, hourlyLimit) ? ' La reserva natural limita la producción.' : '';
      const percent = Math.round(season[kind] * 100);
      limits.push(`${label} · reserva natural ${stockLabel(available)} de ${stockLabel(capacity[kind])} · rendimiento estacional ${percent} % · tope ${dailyLimit} al día. ${recovery}${installation}${depleted}`);
    }
  }

  return { resources, gains, season: season.name, limits };
}

export function validateResources(resources, cell) {
  if (resources === undefined) return;
  const capacity = capacities(cell);
  if (!resources || typeof resources !== 'object' || Object.keys(resources).length !== kinds.length
    || kinds.some(kind => !Object.hasOwn(resources, kind) || !Number.isSafeInteger(resources[kind])
      || resources[kind] < 0 || resources[kind] > capacity[kind])) {
    throw Error('Reservas naturales no válidas.');
  }
}
