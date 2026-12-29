export const INITIAL_POPULATION = 24;
const HOUSING_PLACES = 16;
const PLOTS_BY_BIOME = {
  Montaña: 4, Costa: 4, Bosque: 5, Estepa: 5, Llanura: 6, 'Valle fluvial': 7,
};

const TECHNOLOGIES = {
  tools: {
    name: 'Herramientas', cost: { wood: 5 }, turns: 2,
    description: 'Añade 2 de madera por día donde ya se obtiene madera. Habilita el cobertizo forestal, la siembra y la formación en transporte.',
  },
  fire: {
    name: 'Fuego', cost: { wood: 3, food: 3 }, turns: 2,
    description: 'Añade 1 de alimento por día en los campamentos que ya producen alimento.',
  },
  sowing: {
    name: 'Siembra', cost: { wood: 4, food: 6 }, turns: 3, requires: 'tools',
    description: 'Habilita las parcelas cultivadas en suelos con al menos 40 de alimento potencial.',
  },
  rotation: {
    name: 'Rotación', cost: { wood: 7, food: 8 }, turns: 3, requires: 'sowing',
    description: 'Añade 2 de alimento por día a cada parcela cultivada.',
  },
  roads: {
    name: 'Cargas y caminos', cost: { wood: 12, food: 5 }, turns: 3, requires: 'tools',
    description: 'Cada bloque de transporte admite 12 unidades de carga y 32 puntos de esfuerzo.',
  },
  copperwork: {
    name: 'Cobre trabajado', cost: { wood: 8, copper: 4 }, turns: 3, requires: 'tools',
    description: 'Habilita el taller de cobre en yacimientos con al menos 45 de cobre potencial.',
  },
};

const BUILDINGS = {
  housing: {
    name: 'Cabañas', turns: 2, cost: { wood: 10 },
    description: 'Cada conjunto de cabañas añade 16 plazas. Con alimento de reserva, el campamento puede crecer.',
  },
  woodshed: {
    name: 'Cobertizo forestal', turns: 2, cost: { wood: 8 }, requires: 'tools', terrain: ['wood', 30],
    description: 'Añade 2 de madera por día en terrenos con al menos 30 de madera potencial.',
  },
  field: {
    name: 'Parcela cultivada', turns: 3, cost: { wood: 6, food: 4 }, requires: 'sowing', terrain: ['food', 40],
    description: 'Añade 3 de alimento por día, más 2 si se conoce Rotación.',
  },
  workshop: {
    name: 'Taller de cobre', turns: 4, cost: { wood: 10, copper: 3 }, requires: 'copperwork', terrain: ['copper', 45],
    description: 'Añade 2 de cobre por día en yacimientos con al menos 45 de cobre potencial.',
  },
};

const RESOURCE_NAMES = { food: 'alimento', wood: 'madera', copper: 'cobre' };
const validNatural = (value) => Number.isSafeInteger(value) && value >= 0;

export function campFoodNeed(camp) {
  return Math.ceil(camp.population / 4);
}

const countBuilt = (buildings, key) => buildings.reduce((count, item) => count + Number(item === key), 0);

function plotsOn(cell) {
  if (!cell || cell.river || cell.region === -1 || cell.biome === 'Mar') return 0;
  return PLOTS_BY_BIOME[cell.biome] ?? 6;
}

function typeLimit(cell, key) {
  const total = plotsOn(cell);
  if (!total) return 0;
  if (key === 'housing') return total;
  const [resource, minimum] = BUILDINGS[key].terrain;
  return Math.max(0, Math.min(3, 1 + Math.floor(((cell[resource] ?? 0) - minimum) / 25)));
}

export function plotSummary(cell, camp) {
  const total = plotsOn(cell);
  if (!total) return 'El terreno no admite parcelas de obra.';
  const active = Number(Boolean(camp?.construction));
  const free = total - (camp?.buildings?.length ?? 0) - active;
  const terrain = cell.biome ? ` · ${cell.biome}` : '';
  return `Parcelas de obra: ${free} de ${total} libres${active ? ' · 1 reservada por la obra en curso' : ''}${terrain}.`;
}

export function campHousing(buildings) {
  return INITIAL_POPULATION + HOUSING_PLACES * countBuilt(buildings, 'housing');
}

export function productionBonuses(tech, buildings, base) {
  return {
    food: (tech.includes('fire') && base.food > 0 ? 1 : 0)
      + countBuilt(buildings, 'field') * (tech.includes('rotation') ? 5 : 3),
    wood: (tech.includes('tools') && base.wood > 0 ? 2 : 0)
      + countBuilt(buildings, 'woodshed') * 2,
    copper: countBuilt(buildings, 'workshop') * 2,
  };
}

function plannedCost(item) {
  return Object.entries(item.cost).map(([resource, amount]) => `${amount} ${RESOURCE_NAMES[resource]}`).join(' · ');
}

function projectDays(item, people, study = false) {
  if (study) return Math.ceil((item.turns - 1) / people) + 1;
  return Math.ceil(item.turns / people);
}

function availableWorkers(game, camp) {
  if (!camp) return 0;
  const builders = camp.construction ? camp.construction.people ?? 1 : 0;
  const researchers = game.study?.campId === camp.id ? game.study.people ?? 1 : 0;
  return Math.max(0, camp.population - builders - researchers);
}

export function researchPhase(study) {
  return study.remaining === 1 ? 'Difusión' : 'Experimentación';
}

function prerequisite(item, tech, cell) {
  if (item.requires && !tech.includes(item.requires)) {
    return `Requiere ${TECHNOLOGIES[item.requires].name}.`;
  }
  if (item.terrain) {
    const [resource, minimum] = item.terrain;
    if ((cell[resource] ?? 0) < minimum) return `Requiere al menos ${minimum} de ${RESOURCE_NAMES[resource]} potencial.`;
  }
  return '';
}

function available(game, cell, camp, key, catalog, people = 1) {
  const item = Object.hasOwn(catalog, key) ? catalog[key] : null;
  if (!item) return 'Opción desconocida.';
  if (!camp) return 'Selecciona un campamento.';
  if (catalog === BUILDINGS) {
    if (camp.construction) return 'Ya hay una obra en curso en este campamento.';
  }
  if (catalog === TECHNOLOGIES) {
    if (game.tech.includes(key)) return 'Ya se conoce.';
    if (game.study) return 'Hay una investigación en curso.';
  }
  const requirement = prerequisite(item, game.tech, cell);
  if (requirement) return requirement;
  if (catalog === BUILDINGS) {
    const limit = typeLimit(cell, key);
    if (camp.buildings.length >= plotsOn(cell)) return 'Ya no quedan parcelas de obra libres en este terreno.';
    if (countBuilt(camp.buildings, key) >= limit) return `El terreno admite como máximo ${limit} de este tipo.`;
  }
  if (!Number.isInteger(people) || people < 1 || people > 2 || people > availableWorkers(game, camp)) {
    return 'No hay suficientes personas libres para este equipo.';
  }
  if (Object.entries(item.cost).some(([resource, amount]) => camp.stock[resource] < amount)) {
    return 'Faltan existencias aquí.';
  }
  return '';
}

export function developmentOptions(game, world, id) {
  const camp = game.camps.find((entry) => entry.id === id);
  const cell = world.cells[id];
  const options = (catalog) => Object.entries(catalog)
    .filter(([, item]) => catalog !== BUILDINGS || !item.requires || game.tech.includes(item.requires))
    .map(([key, item]) => ({
    key, name: item.name, description: item.description, requires: item.requires ?? null,
    materials: plannedCost(item), cost: `${plannedCost(item)} · ${item.turns} días`,
    days: item.turns, fastDays: projectDays(item, 2, catalog === TECHNOLOGIES),
    reason: available(game, cell, camp, key, catalog),
    ...(catalog === BUILDINGS ? {
      used: countBuilt(camp?.buildings ?? [], key),
      limit: typeLimit(cell, key),
      limitReason: item.terrain
        ? `El terreno tiene ${cell?.[item.terrain[0]] ?? 0} de ${RESOURCE_NAMES[item.terrain[0]]} potencial. Admite una parcela a partir de ${item.terrain[1]} y otra por cada 25 puntos adicionales, hasta tres.`
        : 'Cada conjunto ocupa una parcela. Las viviendas comparten el espacio disponible con las demás obras.',
    } : {}),
  }));
  return { buildings: options(BUILDINGS), technologies: options(TECHNOLOGIES), freeWorkers: availableWorkers(game, camp) };
}

function spend(camp, cost) {
  const stock = { ...camp.stock };
  for (const [resource, amount] of Object.entries(cost)) stock[resource] -= amount;
  return { ...camp, stock };
}

export function build(game, world, id, key, people = 1) {
  const camp = game.camps.find((entry) => entry.id === id);
  const reason = available(game, world.cells[id], camp, key, BUILDINGS, people);
  if (reason) throw new Error(reason);
  const item = BUILDINGS[key];
  const { name, cost } = item;
  const days = projectDays(item, people);
  const construction = { key, name, remaining: days, total: days, ...(people > 1 ? { people } : {}) };
  const started = { ...spend(camp, cost), construction };
  return {
    ...game,
    camps: game.camps.map((entry) => entry.id === id ? started : entry),
    events: [`${camp.name} inició la obra de ${name} (${days === 1 ? '1 día' : `${days} días`}).`, ...game.events].slice(0, 24),
  };
}

export function research(game, world, id, key, people = 1) {
  const camp = game.camps.find((entry) => entry.id === id);
  const reason = available(game, world.cells[id], camp, key, TECHNOLOGIES, people);
  if (reason) throw new Error(reason);
  const item = TECHNOLOGIES[key];
  const { name, cost } = item;
  return {
    ...game,
    camps: game.camps.map((entry) => entry.id === id ? spend(entry, cost) : entry),
    study: { key, name, campId: id, remaining: projectDays(item, people, true), ...(people > 1 ? { people } : {}) },
    events: [`${camp.name} inició la investigación de ${name}.`, ...game.events].slice(0, 24),
  };
}

function growCamp(camp, events, reservedHousing) {
  const ceiling = camp.capacity - reservedHousing;
  if (camp.population === 0 || camp.population >= ceiling || camp.shortage || camp.stock.food < campFoodNeed(camp) * 2) {
    return camp;
  }
  const population = Math.min(ceiling, camp.population + 4);
  events.push(`${camp.name} creció de ${camp.population} a ${population} habitantes.`);
  return { ...camp, population };
}

function advanceConstruction(camp, events) {
  if (!camp.construction) return camp;
  const construction = { ...camp.construction, remaining: camp.construction.remaining - 1 };
  if (construction.remaining) return { ...camp, construction };

  const buildings = [...camp.buildings, construction.key];
  events.push(`${camp.name} terminó la obra: ${construction.name}.`);
  return { ...camp, buildings, capacity: campHousing(buildings), construction: null };
}

export function advanceDevelopment(game, events) {
  const housing = new Map();
  for (const mission of game.missions ?? []) {
    if (mission.kind === 'contact' || mission.kind === 'scout') housing.set(mission.from, (housing.get(mission.from) ?? 0) + mission.people);
  }
  const camps = game.camps.map((camp) => advanceConstruction(growCamp(camp, events, housing.get(camp.id) ?? 0), events));
  if (!game.study) return { ...game, camps };
  const study = { ...game.study, remaining: game.study.remaining - 1 };
  if (study.remaining === 1) events.push(`${study.name} entró en la fase de difusión.`);
  if (study.remaining > 0) return { ...game, camps, study };
  events.push(`Conocimiento adquirido: ${study.name}.`);
  return { ...game, camps, study: null, tech: [...game.tech, study.key] };
}

export function restoreDevelopment(saved, camps, world) {
  const tech = saved.version === 1 ? [] : saved.tech;
  if (!Array.isArray(tech) || tech.some((key, index) => {
    const item = Object.hasOwn(TECHNOLOGIES, key) ? TECHNOLOGIES[key] : null;
    return !item || tech.indexOf(key) !== index || (item.requires && !tech.slice(0, index).includes(item.requires));
  })) throw new Error('El guardado contiene conocimientos no válidos.');

  const restoredCamps = camps.map((camp) => {
    if (saved.version === 1) {
      return { ...camp, population: INITIAL_POPULATION, capacity: INITIAL_POPULATION, buildings: [], construction: null };
    }
    const { buildings, population, capacity } = camp;
    const cell = world.cells[camp.id];
    const validBuildings = Array.isArray(buildings) && buildings.length <= plotsOn(cell) && buildings.every((key) => {
      const item = Object.hasOwn(BUILDINGS, key) ? BUILDINGS[key] : null;
      return item && countBuilt(buildings, key) <= typeLimit(cell, key) && !prerequisite(item, tech, cell);
    });
    if (!validBuildings || capacity !== campHousing(buildings) || !validNatural(population) || population > capacity
      || camp.shortage > Math.ceil(capacity / 4)) throw new Error('El guardado contiene población o edificios no válidos.');
    const construction = Object.hasOwn(camp, 'construction') ? camp.construction : null;
    if (construction !== null) {
      const item = construction && Object.hasOwn(BUILDINGS, construction.key) ? BUILDINGS[construction.key] : null;
      const people = construction?.people ?? 1;
      if (!item || buildings.length >= plotsOn(cell) || countBuilt(buildings, construction.key) >= typeLimit(cell, construction.key)
        || prerequisite(item, tech, cell)
        || ![1, 2].includes(people) || construction.name !== item.name || construction.total !== projectDays(item, people)
        || !Number.isInteger(construction.remaining) || construction.remaining < 1 || construction.remaining > construction.total) {
        throw new Error('El guardado contiene una obra no válida.');
      }
    }
    return { ...camp, construction };
  });
  const study = saved.version === 1 ? null : saved.study;
  if (study !== null) {
    const project = study && Object.hasOwn(TECHNOLOGIES, study.key) ? TECHNOLOGIES[study.key] : null;
    const people = study?.people ?? 1;
    if (!project || ![1, 2].includes(people) || tech.includes(study.key) || study.name !== project.name
      || (project.requires && !tech.includes(project.requires)) || !camps.some(({ id }) => id === study.campId)
      || !Number.isInteger(study.remaining) || study.remaining < 1 || study.remaining > projectDays(project, people, true)) {
      throw new Error('El guardado contiene una investigación no válida.');
    }
  }
  return { camps: restoredCamps, tech, study };
}
