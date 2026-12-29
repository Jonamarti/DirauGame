const hoursPerDay = 24;
const rateScale = 120_000;
const maxDailyRate = 100_000;
const resources = ['food', 'wood', 'copper'];
const emptyShift = { food: 0, wood: 0, copper: 0 };

export const UNIT = hoursPerDay * rateScale;

const validCount = (value) => Number.isSafeInteger(value) && value >= 0;

export function accrue(shift = emptyShift, rates, hours) {
  if (!validCount(hours)) throw Error('Horas de trabajo no válidas.');
  const updated = {};
  for (const resource of resources) {
    const rate = rates[resource];
    if (!Number.isFinite(rate) || rate < 0 || rate > maxDailyRate) {
      throw Error('Rendimiento de trabajo no válido.');
    }
    const total = shift[resource] + Math.round(rate * rateScale) * hours;
    if (!validCount(total)) throw Error('Producción acumulada no válida.');
    updated[resource] = total;
  }
  return updated;
}

export function settle(shift = emptyShift) {
  const goods = {};
  const remainder = {};
  for (const resource of resources) {
    const accumulated = shift[resource];
    remainder[resource] = accumulated % UNIT;
    goods[resource] = (accumulated - remainder[resource]) / UNIT;
  }
  return { goods, remainder };
}

export function validateShift(shift, hour) {
  if (!validCount(hour)) throw Error('Hora de la jornada no válida.');
  if (shift === undefined) return;
  const elapsed = hour % hoursPerDay;
  // The day can begin with just under one unit carried over from prior work.
  const maximum = UNIT - 1 + elapsed * maxDailyRate * rateScale;
  if (!shift || typeof shift !== 'object' || Object.keys(shift).length !== resources.length
    || resources.some(resource => !Object.hasOwn(shift, resource)
      || !validCount(shift[resource]) || shift[resource] > maximum)) {
    throw Error('Producción acumulada no válida.');
  }
}
