import {origins} from '../core.mjs';
import {free, take} from './stock.mjs';

const physicalHours = 8;
const diffusionHours = 16;
const maxXP = 16;
const toolPractice = new Set([5, 6, 7]);
const catalog = origins().view().science.nodes.map(({name, field, requires, wood, food}, id) => ({
  id, name, field, requires, wood, food, hours: requires.length ? 40 : 24
}));

export function initLearning(t) {
  t.learning ??= {
    node: null,
    people: 0,
    xp: [0, 0, 0, 0],
    progress: catalog.map(() => ({experiment: 0, diffusion: 0}))
  };
  return t;
}

function complete(progress) {
  return progress.diffusion === diffusionHours;
}

export function assign(t, node, people) {
  const local = t.learning;
  if (!Number.isSafeInteger(node) || !catalog[node]) throw Error('Saber desconocido');
  if (!Number.isSafeInteger(people) || people < 0 || people > free(t, 'people')) {
    throw Error('Cantidad de personal de estudio inválida');
  }
  if (people > 0) {
    if (complete(local.progress[node])) throw Error('El saber ya está difundido');
    local.node = node;
    local.people = people;
  } else if (local.node === node) {
    local.node = null;
    local.people = 0;
  }
}

function shortage(amount, singular, plural) {
  return amount === 1 ? 'Falta 1 ' + singular : 'Faltan ' + amount + ' ' + plural;
}

function blockage(t, lesson, progress, assigned) {
  const {id, requires, wood, food, hours} = lesson;
  if (complete(progress)) {
    return (id === 0 || toolPractice.has(id)) && free(t, 'tools') < 1
      ? 'Falta 1 herramienta libre' : '';
  }
  const reasons = [];
  if (!t.operational) reasons.push('Localidad inoperativa');
  if (assigned === 0) reasons.push('Sin personal asignado');
  else if (free(t, 'people') === 0) reasons.push('Sin personal libre');
  if (progress.experiment < hours) {
    for (const clause of requires) {
      if (!clause.some(node => complete(t.learning.progress[node]))) {
        reasons.push('Requiere ' + clause.map(node => catalog[node].name).join(' o '));
      }
    }
    if (toolPractice.has(id) && free(t, 'tools') < 1) reasons.push('Falta 1 herramienta libre');
    if (progress.experiment === 0) {
      const missingWood = wood - free(t, 'wood');
      const missingFood = food + t.people - free(t, 'food');
      if (missingWood > 0) reasons.push(shortage(missingWood, 'haz libre', 'haces libres'));
      if (food > 0 && missingFood > 0) {
        reasons.push(shortage(missingFood, 'ración libre', 'raciones libres') + ' sobre la reserva');
      }
    }
  }
  return reasons.join(' · ');
}

function work(lesson, progress, xp, capacity) {
  const phase = progress.experiment < lesson.hours ? 'experiment' : 'diffusion';
  const limit = phase === 'experiment' ? lesson.hours : diffusionHours;
  const rate = physicalHours + Math.floor(xp / 4);
  const remaining = limit - progress[phase];
  const used = Math.min(capacity, Math.ceil(remaining / rate));
  return {
    used,
    progress: {...progress, [phase]: progress[phase] + Math.min(remaining, used * rate)},
    xp: Math.min(maxXP, xp + used)
  };
}

export function study(t) {
  const local = t.learning;
  const id = local.node;
  if (id === null) return 0;
  const lesson = catalog[id];
  const progress = local.progress[id];
  if (blockage(t, lesson, progress, local.people)) return 0;

  const capacity = Math.min(local.people, free(t, 'people'));
  const day = work(lesson, progress, local.xp[lesson.field], capacity);
  if (progress.experiment === 0) take(t, {wood: lesson.wood, food: lesson.food});
  local.progress[id] = day.progress;
  local.xp[lesson.field] = day.xp;
  if (complete(day.progress)) assign(t, id, 0);
  return day.used;
}

function remainingDays(lesson, progress, xp, capacity) {
  let days = 0;
  while (!complete(progress)) {
    const day = work(lesson, progress, xp, capacity);
    progress = day.progress;
    xp = day.xp;
    days++;
  }
  return days;
}

function stage(lesson, progress) {
  if (complete(progress)) return 'Difundido';
  if (progress.diffusion > 0) return 'Difusión';
  if (progress.experiment === lesson.hours) return 'Dominio';
  if (progress.experiment > 0) return 'Experimentación';
  return 'Idea';
}

export function lessons(t) {
  const local = t.learning;
  return catalog.map(lesson => {
    const {id, name, field, hours} = lesson;
    const progress = local.progress[id];
    const assigned = local.node === id ? local.people : 0;
    const block = blockage(t, lesson, progress, assigned);
    const xp = local.xp[field];
    const done = complete(progress);
    const capacity = Math.min(assigned, free(t, 'people'));
    return {
      requires: structuredClone(lesson.requires), wood: lesson.wood, food: lesson.food,
      unlocked: lesson.requires.every(group => group.some(i => complete(local.progress[i]))),
      id, name, stage: stage(lesson, progress), block, assigned, xp, done,
      available: done && !block,
      progress: Math.floor((progress.experiment + progress.diffusion) * 100 / (hours + diffusionHours)),
      eta: done ? 0 : block ? null : remainingDays(lesson, progress, xp, capacity)
    };
  });
}
