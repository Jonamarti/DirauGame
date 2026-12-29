const consolidationHours = 24;
const adaptationHours = 12;

const occupations = {
  farmers: ['sowing', 'Siembra', false],
  gatherers: ['fire', 'Fuego', false],
  loggers: ['tools', 'Herramientas', false],
  miners: ['copperwork', 'Cobre trabajado', false],
  artisans: ['carpentry', 'Carpintería', true],
  porters: ['roads', 'Cargas y caminos', true],
  builders: ['tools', 'Herramientas', true],
  researchers: ['tools', 'Herramientas', true],
  militia: ['spears', 'Lanzas', true],
};
const jobsByKey = Object.entries(occupations);

const ranks = [
  { name: 'generalista', hours: 0, bonus: 0 },
  { name: 'aprendiz', hours: 24, bonus: 0 },
  { name: 'especialista', hours: 120, bonus: 5 },
  { name: 'maestro', hours: 360, bonus: 10 },
  { name: 'encargado', hours: 720, bonus: 15 },
  { name: 'oficial', hours: 1440, bonus: 20 },
];

const emptyJob = { hours: 0, people: 0 };
const settled = { adapting: 0, remaining: 0, pending: [] };
const natural = value => Number.isSafeInteger(value) && value >= 0;
const record = value => value && typeof value === 'object' && !Array.isArray(value);

function practiceLevel(hours, knowsTrade, buildings, organized) {
  if (hours < 24) return 0;
  if (hours < 120 || !knowsTrade) return 1;
  if (hours < 360 || buildings < 1) return 2;
  if (hours < 720 || buildings < 2) return 3;
  if (hours < 1440 || !organized) return 4;
  return 5;
}

function nextRank(level, hours, technology, knowsTrade, buildings, camp, roads) {
  if (level === ranks.length - 1) return 'Rango máximo.';
  const { name, hours: requiredHours } = ranks[level + 1];
  const missing = [];
  if (requiredHours > hours) missing.push(`${requiredHours - hours} h de práctica`);
  if (level === 1 && !knowsTrade) missing.push(`conocer ${technology}`);
  if (level === 2 && buildings < 1) missing.push('un edificio terminado');
  if (level === 3 && buildings < 2) missing.push('dos edificios terminados');
  if (level === 4) {
    if (buildings < 3) missing.push('tres edificios terminados');
    if ((camp.capacity ?? 0) < 40) missing.push('alojamiento para 40 personas');
    if (!roads) missing.push('conocer Cargas y caminos');
  }
  return `Para ascender a ${name} necesitas ${missing.join(', ')}.`;
}

function adapt(job, people, entryHours) {
  const newcomers = entryHours > 0 ? Math.max(0, people - job.people) : 0;
  if (!people || (!job.pending && !newcomers)) return settled;
  const pending = job.pending ?? [];
  const previous = pending.reduce((total, [, count]) => total + count, 0);
  const established = job.people - previous;
  // When staffing falls, keep established workers and those nearest to completing adaptation.
  let retained = Math.max(0, Math.min(people, job.people) - established);
  const adapting = retained + newcomers;
  const next = [];
  let remainingHours = 0;
  for (const [remaining, count] of pending) {
    const active = Math.min(retained, count);
    if (active) remainingHours = remaining;
    if (active && remaining > 1) next.push([remaining - 1, active]);
    retained -= active;
  }
  if (newcomers) {
    remainingHours = Math.max(remainingHours, entryHours);
    const last = next.at(-1);
    if (entryHours > 1 && last?.[0] === entryHours - 1) last[1] += newcomers;
    else if (entryHours > 1) next.push([entryHours - 1, newcomers]);
  }
  return { adapting, remaining: remainingHours, pending: next };
}

// Rows and multipliers describe the current hour; the saved state includes its completed practice.
export function careerStep(camp, tech, staff, includeRows = true) {
  const before = camp.careers;
  const consolidated = (before?.hours ?? 0) >= consolidationHours;
  const buildings = camp.buildings?.length ?? 0;
  const roads = tech.includes('roads');
  const organized = buildings >= 3 && (camp.capacity ?? 0) >= 40 && roads;
  const jobs = {};
  const factors = {};
  const rows = [];
  let worked = false;

  for (const [key, [knowledge, technology, task]] of jobsByKey) {
    const job = before?.jobs[key] ?? emptyJob;
    const people = staff[key] ?? 0;
    if (!natural(people)) throw Error('Dotación de oficio no válida.');
    const knowsTrade = tech.includes(knowledge);
    const level = practiceLevel(job.hours, knowsTrade, buildings, organized);
    const entryHours = !consolidated ? 0
      : task ? Math.max(0, adaptationHours - job.hours)
        : camp.retraining ? adaptationHours : 0;
    const { adapting, remaining, pending } = adapt(job, people, entryHours);
    const bonus = ranks[level].bonus;
    const factor = (1 + bonus / 100) * (people ? 1 - 0.2 * adapting / people : 1);
    factors[key] = factor;
    if (includeRows) rows.push({
      key, rank: ranks[level].name, hours: job.hours, people, adapting, remaining, factor,
      next: nextRank(level, job.hours, technology, knowsTrade, buildings, camp, roads),
    });

    if (job.hours || people) {
      jobs[key] = { hours: Math.min(Number.MAX_SAFE_INTEGER, job.hours + Number(people > 0)), people };
      if (pending.length) jobs[key].pending = pending;
    }
    worked ||= people > 0;
  }

  const hours = Math.min(consolidationHours, (before?.hours ?? 0) + Number(worked));
  return { careers: { hours, jobs }, factors, rows };
}

export function taskFactor(camp, tech, key, people = 1) {
  return camp?.shift ? careerStep(camp, tech, { [key]: people }, false).factors[key] : 1;
}

export function validateCareers(careers) {
  if (careers === undefined) return;
  const invalid = () => { throw Error('El historial de oficios no es válido.'); };
  if (!record(careers) || Object.keys(careers).length !== 2 || !natural(careers.hours)
    || careers.hours > consolidationHours || !record(careers.jobs)) invalid();
  for (const [key, job] of Object.entries(careers.jobs)) {
    if (!Object.hasOwn(occupations, key) || !record(job) || !natural(job.hours) || !job.hours
      || !natural(job.people) || Object.keys(job).some(field => !['hours', 'people', 'pending'].includes(field))
      || (careers.hours < consolidationHours && job.hours > careers.hours)) invalid();
    if (job.pending === undefined) continue;
    if (careers.hours < consolidationHours || !Array.isArray(job.pending) || !job.pending.length
      || job.pending.length >= adaptationHours) invalid();
    let previous = 0;
    let count = 0;
    const limit = occupations[key][2] ? adaptationHours - job.hours : adaptationHours - 1;
    for (const group of job.pending) {
      if (!Array.isArray(group) || group.length !== 2) invalid();
      const [remaining, people] = group;
      if (!natural(remaining) || remaining <= previous || remaining > limit
        || !natural(people) || !people) invalid();
      previous = remaining;
      count += people;
    }
    if (count > job.people) invalid();
  }
}
