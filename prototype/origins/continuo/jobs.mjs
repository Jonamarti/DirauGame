import { availableWorkers } from './development.mjs';
import { awayPorters } from './demography.mjs';
import { laborPlan } from './labor.mjs';

export function reservations(game, camp) {
  return { artisans: Number(Boolean(camp.craft)), porters: awayPorters(game, camp) };
}

// Manual quotas include commitments. Apportion only the remaining weights.
export function freeJobs(game, camp, plan = camp.labor) {
  const available = availableWorkers(game, camp);
  const busy = reservations(game, camp);
  const weights = plan?.mode === 'manual' ? {
    ...plan, artisans: Math.max(0, (plan.artisans ?? 0) - busy.artisans),
    porters: Math.max(0, (plan.porters ?? 0) - busy.porters),
  } : plan;
  return { artisans: 0, porters: 0, ...laborPlan(camp, available, weights) };
}

// Generalists may leave after the daily close. Their next yield excludes the crew.
export function dispatchWorkers(game, camp) {
  return !camp.labor || camp.labor.mode === 'balanced'
    ? availableWorkers(game, camp) : freeJobs(game, camp).porters;
}
