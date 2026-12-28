export const INITIAL_POPULATION = 24;
const MAX_CAPACITY = 40;

const TECHNOLOGIES = {
  tools: {
    name: 'Herramientas', cost: { wood: 5 }, turns: 2,
    description: 'Añade 2 de madera por turno donde ya se obtiene madera. Habilita el cobertizo forestal, la siembra y la formación en transporte.',
  },
  fire: {
    name: 'Fuego', cost: { wood: 3, food: 3 }, turns: 2,
    description: 'Añade 1 de alimento por turno en los campamentos que ya producen alimento.',
  },
  sowing: {
    name: 'Siembra', cost: { wood: 4, food: 6 }, turns: 3, requires: 'tools',
    description: 'Habilita las parcelas cultivadas en suelos con al menos 40 de alimento potencial.',
  },
  rotation: {
    name: 'Rotación', cost: { wood: 7, food: 8 }, turns: 3, requires: 'sowing',
    description: 'Añade 2 de alimento por turno a cada parcela cultivada.',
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
    description: 'Añade 16 plazas. Con alimento de reserva, el campamento puede crecer.',
  },
  woodshed: {
    name: 'Cobertizo forestal', turns: 2, cost: { wood: 8 }, requires: 'tools', terrain: ['wood', 30],
    description: 'Añade 2 de madera por turno en terrenos con al menos 30 de madera potencial.',
  },
  field: {
    name: 'Parcela cultivada', turns: 3, cost: { wood: 6, food: 4 }, requires: 'sowing', terrain: ['food', 40],
    description: 'Añade 3 de alimento por turno, más 2 si se conoce Rotación.',
  },
  workshop: {
    name: 'Taller de cobre', turns: 4, cost: { wood: 10, copper: 3 }, requires: 'copperwork', terrain: ['copper', 45],
    description: 'Añade 2 de cobre por turno en yacimientos con al menos 45 de cobre potencial.',
  },
};

const RESOURCE_NAMES = { food: 'alimento', wood: 'madera', copper: 'cobre' };
const validNatural = (value) => Number.isSafeInteger(value) && value >= 0;

export function campFoodNeed(camp) {
  return Math.ceil(camp.population / 4);
}

export function campHousing(buildings) {
  return buildings.includes('housing') ? MAX_CAPACITY : INITIAL_POPULATION;
}

export function productionBonuses(tech, buildings, base) {
  return {
    food: (tech.includes('fire') && base.food > 0 ? 1 : 0)
      + (buildings.includes('field') ? tech.includes('rotation') ? 5 : 3 : 0),
    wood: (tech.includes('tools') && base.wood > 0 ? 2 : 0)
      + (buildings.includes('woodshed') ? 2 : 0),
    copper: buildings.includes('workshop') ? 2 : 0,
  };
}

function plannedCost(item) {
  return Object.entries(item.cost).map(([resource, amount]) => `${amount} ${RESOURCE_NAMES[resource]}`).join(' · ');
}

function prerequisite(item, tech, cell) {
  if (item.requires && !tech.includes(item.requires)) {
    return `Requiere ${TECHNOLOGIES[item.requires].name}.`;
  }
  if (item.terrain) {
    const [resource, minimum] = item.terrain;
    if (cell[resource] < minimum) return `Requiere al menos ${minimum} de ${RESOURCE_NAMES[resource]} potencial.`;
  }
  return '';
}

function available(game, cell, camp, key, catalog) {
  const item = Object.hasOwn(catalog, key) ? catalog[key] : null;
  if (!item) return 'Opción desconocida.';
  if (!camp) return 'Selecciona un campamento.';
  if (catalog === BUILDINGS) {
    if (camp.buildings.includes(key)) return 'Ya está construido.';
    if (camp.construction) return 'Ya hay una obra en curso en este campamento.';
  }
  if (catalog === TECHNOLOGIES) {
    if (game.tech.includes(key)) return 'Ya se conoce.';
    if (game.study) return 'Hay una investigación en curso.';
  }
  const requirement = prerequisite(item, game.tech, cell);
  if (requirement) return requirement;
  if (Object.entries(item.cost).some(([resource, amount]) => camp.stock[resource] < amount)) {
    return 'Faltan existencias aquí.';
  }
  return '';
}

export function developmentOptions(game, world, id) {
  const camp = game.camps.find((entry) => entry.id === id);
  const cell = world.cells[id];
  const options = (catalog) => Object.entries(catalog).map(([key, item]) => ({
    key, name: item.name, description: item.description,
    cost: `${plannedCost(item)} · ${item.turns} turnos`,
    reason: available(game, cell, camp, key, catalog),
  }));
  return { buildings: options(BUILDINGS), technologies: options(TECHNOLOGIES) };
}

function spend(camp, cost) {
  const stock = { ...camp.stock };
  for (const [resource, amount] of Object.entries(cost)) stock[resource] -= amount;
  return { ...camp, stock };
}

export function build(game, world, id, key) {
  const camp = game.camps.find((entry) => entry.id === id);
  const reason = available(game, world.cells[id], camp, key, BUILDINGS);
  if (reason) throw new Error(reason);
  const { name, cost, turns } = BUILDINGS[key];
  const construction = { key, name, remaining: turns, total: turns };
  const started = { ...spend(camp, cost), construction };
  return {
    ...game,
    camps: game.camps.map((entry) => entry.id === id ? started : entry),
    events: [`${camp.name} inició la obra: ${name} (${turns} turnos).`, ...game.events].slice(0, 24),
  };
}

export function research(game, world, id, key) {
  const camp = game.camps.find((entry) => entry.id === id);
  const reason = available(game, world.cells[id], camp, key, TECHNOLOGIES);
  if (reason) throw new Error(reason);
  const { name, cost, turns } = TECHNOLOGIES[key];
  return {
    ...game,
    camps: game.camps.map((entry) => entry.id === id ? spend(entry, cost) : entry),
    study: { key, name, campId: id, remaining: turns },
    events: [`${camp.name} inició la investigación de ${name}.`, ...game.events].slice(0, 24),
  };
}

function growCamp(camp, events) {
  if (camp.population === 0 || camp.population === camp.capacity || camp.shortage || camp.stock.food < campFoodNeed(camp) * 2) {
    return camp;
  }
  const population = Math.min(camp.capacity, camp.population + 4);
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
  const camps = game.camps.map((camp) => advanceConstruction(growCamp(camp, events), events));
  if (!game.study) return { ...game, camps };
  const study = { ...game.study, remaining: game.study.remaining - 1 };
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
    const validBuildings = Array.isArray(buildings) && buildings.every((key, index) => {
      const item = Object.hasOwn(BUILDINGS, key) ? BUILDINGS[key] : null;
      return item && buildings.indexOf(key) === index && !prerequisite(item, tech, world.cells[camp.id]);
    });
    if (!validBuildings || capacity !== campHousing(buildings) || !validNatural(population) || population > capacity
      || camp.shortage > Math.ceil(capacity / 4)) throw new Error('El guardado contiene población o edificios no válidos.');
    const construction = Object.hasOwn(camp, 'construction') ? camp.construction : null;
    if (construction !== null) {
      const item = construction && Object.hasOwn(BUILDINGS, construction.key) ? BUILDINGS[construction.key] : null;
      if (!item || buildings.includes(construction.key) || prerequisite(item, tech, world.cells[camp.id])
        || construction.name !== item.name || construction.total !== item.turns
        || !Number.isInteger(construction.remaining) || construction.remaining < 1 || construction.remaining > item.turns) {
        throw new Error('El guardado contiene una obra no válida.');
      }
    }
    return { ...camp, construction };
  });
  const study = saved.version === 1 ? null : saved.study;
  if (study !== null) {
    const project = study && Object.hasOwn(TECHNOLOGIES, study.key) ? TECHNOLOGIES[study.key] : null;
    if (!project || tech.includes(study.key) || study.name !== project.name
      || (project.requires && !tech.includes(project.requires)) || !camps.some(({ id }) => id === study.campId)
      || !Number.isInteger(study.remaining) || study.remaining < 1 || study.remaining > project.turns) {
      throw new Error('El guardado contiene una investigación no válida.');
    }
  }
  return { camps: restoredCamps, tech, study };
}
