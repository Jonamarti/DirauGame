import {free, give, take} from './stock.mjs';

const growthDays = 7;
const foodReserveDays = 2;

export function day(t, workers) {
  if (!Number.isSafeInteger(workers) || workers < 0 || workers > free(t, 'people')) {
    throw Error('Cantidad de trabajadores inválida');
  }
  if (!t.operational) workers = 0;

  const meadow = t.terrain === 'meadow';
  const equipped = Math.min(workers, free(t, 'tools'));
  const food = meadow ? 2 * workers + equipped : workers - Math.ceil(workers / 4);
  const wood = meadow ? Math.floor(workers / 8) : 2 * workers + equipped;
  give(t, {food, wood});

  const consumed = Math.min(t.people, free(t, 'food'));
  take(t, {food: consumed});
  const deficit = t.people - consumed;
  t.deficit = deficit;
  t.deficitDays = deficit > 0 ? (t.deficitDays ?? 0) + 1 : 0;

  const canGrow = t.operational && t.people > 0 && t.people < t.housing && deficit === 0 &&
    Math.floor(free(t, 'food') / foodReserveDays) > t.people;
  const prosperity = canGrow ? (t.prosperity ?? 0) + 1 : 0;
  const births = prosperity >= growthDays ? 1 : 0;
  t.prosperity = births ? 0 : prosperity;
  give(t, {people: births});

  return {food, wood, consumed, births, deficit};
}

export function harvest(t) {
  const food = t.operational && t.terrain === 'meadow' ? 4 * free(t, 'people') : 0;
  give(t, {food});
  return {food};
}

export function outlook(t) {
  return {
    days: t.people > 0 ? Math.floor(free(t, 'food') / t.people) : null,
    deficit: t.deficit,
    prosperity: t.prosperity ?? 0,
    deficitDays: t.deficitDays ?? 0,
  };
}
