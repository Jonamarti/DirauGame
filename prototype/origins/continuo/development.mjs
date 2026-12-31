import {soilEffectBps} from './lab-profile.mjs';
import {validateIdeaStudy,localSoilAdoptionBps,soilFieldHours} from './knowledge-campaign.mjs';
import {openingHousing} from './opening-profile.mjs';
import { taskFactor } from './careers.mjs';
import { isNeighborCell, neighbors } from './politics.mjs';
import { territory } from './territory.mjs';

import { workOccupants, adultPopulation, campFoodNeed, growCamp } from './demography.mjs';
export {campFoodNeed};
export const INITIAL_POPULATION = 24;
const HOUSING_PLACES = 16;
const PLOTS_BY_BIOME = {
  Montaña: 4, Costa: 4, Bosque: 5, Estepa: 6, Llanura: 8, 'Valle fluvial': 7,
};

export const TECHNOLOGIES = {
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
    description: 'Permite 12 unidades por 32 puntos de esfuerzo y añade dos parcelas por celda en llanuras y valles, una en otros terrenos edificables.',
  },
  copperwork: {
    name: 'Cobre trabajado', cost: { wood: 8, copper: 4 }, turns: 3, requires: 'tools',
    description: 'Permite equipar una incursión por 1 cobre (+1 de presión) y construir talleres en celdas con al menos 45 de cobre potencial.',
  },
  husbandry: {
    name: 'Cría de animales', cost: { wood: 8, food: 12 }, turns: 4, requires: [['tools', 'fire']],
    description: 'Añade 2 de alimento por día donde el asentamiento ya obtiene alimento del terreno.',
  },
  horticulture: {
    name: 'Horticultura', cost: { wood: 9, food: 14 }, turns: 5,
    requires: [['sowing', 'husbandry'], ['rotation']],
    description: 'Añade 2 de alimento por día a cada parcela cultivada. El aumento se suma al de Rotación.',
  },
  carpentry: {
    name: 'Carpintería', cost: { wood: 16, food: 6 }, turns: 4, requires: [['roads'], ['copperwork']],
    description: 'Añade 1 de madera por día a cada cobertizo forestal y permite estudiar Arco.',
  },
  kilns: {
    name: 'Hornos', cost: { wood: 14, food: 8 }, turns: 5, requires: [['tools', 'fire']],
    description: 'Añade 1 de cobre por día a cada taller de cobre y habilita técnicas metalúrgicas.',
  },
  spears: {
    name: 'Lanzas', cost: { wood: 9, food: 5 }, turns: 3, requires: 'tools',
    description: 'Protege a la expedición propia de la primera herida no mortal del encuentro.',
  },
  archery: {
    name: 'Arco', cost: { wood: 15, food: 9 }, turns: 4, requires: [['spears', 'carpentry']],
    description: 'Reduce en 8 puntos la moral inicial del rival en una incursión.',
  },
  bronze: {
    name: 'Bronce', cost: { wood: 16, food: 10, copper: 6 }, turns: 5, requires: [['copperwork', 'kilns']],
    description: 'Permite alear cobre y estaño y fabricar equipos de bronce. Cada incursión equipada consume un equipo y aporta 2 de presión.',
  },
  iron: {
    name: 'Hierro', cost: { wood: 22, food: 12, copper: 8 }, turns: 6,
    requires: [['bronze'], ['carpentry', 'kilns', 'copperwork']],
    description: 'El equipo de incursión aporta 3 de presión por 2 de cobre. La prueba usa cobre como insumo de taller.',
  },
  steel: {
    name: 'Acero', cost: { wood: 28, food: 16, copper: 12 }, turns: 7, requires: [['iron', 'kilns']],
    description: 'El equipo de incursión aporta 4 de presión por 3 de cobre. La prueba usa cobre como insumo de taller.',
  },
};

// Keep the original catalogue unchanged for campaigns without the long timeline.
const modern = {
  ...TECHNOLOGIES,
  learning: {
    name: 'Aprendizaje', turns: 3, cost: { food: 6, wood: 3 }, requires: 'tools',
    description: 'Los aprendices documentan los ensayos. Reduce un 5 % el plazo de los estudios posteriores.',
  },
  division: {
    name: 'División del trabajo', turns: 4, cost: { food: 8, wood: 8 }, requires: [['learning', 'roads']],
    description: 'Repartir tareas especializadas ahorra otro 5 % con dos investigadores.',
  },
  transmission: {
    name: 'Transmisión de saberes', turns: 5, cost: { food: 10, wood: 12 }, requires: [['division', 'carpentry']],
    description: 'Cada especialidad puede aprovechar la mitad de la experiencia de la localidad más avanzada si supera la experiencia local.',
  },
};
const metals = [
  ['copper', 'copperwork', 'cobre', 'Beneficio del mineral', 'Moldes de cobre', 'Forja de cobre', ['kilns', 'learning']],
  ['bronze', 'bronze', 'bronce', 'Colada de bronce', 'Moldes de precisión', 'Forja de bronce', ['division']],
  ['iron', 'iron', 'hierro', 'Horno de reducción', 'Fuelle de fragua', 'Forja por martillado', ['transmission']],
  ['steel', 'steel', 'acero', 'Carburación', 'Temple', 'Forja y revenido', []],
];
for (const [index, [metal, base, label, heat, shape, forge, extra]] of metals.entries()) {
  const prior = metals[index - 1];
  modern[base] = { ...TECHNOLOGIES[base], field: metal,
    ...(prior ? { requires: [[prior[0] + 'Tools', ...extra]] } : {}) };
  const phases = [
    ['Heat', heat, index === 0 ? 'El mejor control del horno añade 1 de cobre por taller.'
      : 'Reduce una hora los lotes metalúrgicos, por ejemplo de 12 a 11 horas. Se acumula hasta un mínimo de 7 horas.'],
    ['Mould', shape, 'Preparar las piezas permite investigar la forja.'],
    ['Forge', forge, 'La forja permite investigar herramientas especializadas.'],
    ['Tools', 'Herramientas de ' + label, 'Las herramientas mejoradas añaden 1 de madera por cobertizo forestal.'],
  ];
  let previous = base;
  for (const [i, [suffix, name, description]] of phases.entries()) {
    const key = metal + suffix;
    modern[key] = {
      name, description, field: metal, turns: modern[base].turns + i + 1,
      requires: [[previous, ...(i === 0 && !prior ? extra : [])]],
      cost: { wood: 8 + 4 * index, food: 6 + 2 * i, copper: 2 + index },
    };
    previous = key;
  }
}
modern.copperwork.description = 'Se martilla cobre nativo. ' + modern.copperwork.description;
modern.bronze.description = 'Permite alear cobre y estaño. Investiga Armas de bronce para fabricar equipos de incursión.';
modern.iron.description = 'Se identifica el hierro de pantano. ' + modern.iron.description;
modern.bronzeWeapons = {
  name: 'Armas de bronce', field: 'bronze', turns: 8,
  cost: { wood: 12, food: 10, copper: 4 }, requires: [['bronzeForge', 'spears']],
  description: 'Permite fabricar equipo de bronce. Cada incursión equipada consume un equipo y aporta 2 de presión.',
};

export function technologies(pace) {
  return pace === 2 ? modern : TECHNOLOGIES;
}

function requirementPaths(item) {
  if (!item?.requires) return [];
  return typeof item.requires === 'string' ? [[item.requires]] : item.requires;
}

function technology(key, pace) {
  const catalog = technologies(pace);
  return typeof key === 'string' && Object.hasOwn(catalog, key) ? catalog[key] : undefined;
}
const meetsRequirements = (paths, tech) => !paths.length
  || paths.some((path) => path.every((dependency) => tech.includes(dependency)));

export function prerequisites(key, pace) {
  return [...new Set(requirementPaths(technology(key, pace)).flat())];
}

export function canStudy(key, tech, pace) {
  const item = technology(key, pace);
  return Boolean(item && meetsRequirements(requirementPaths(item), tech));
}

export function eraName(tech) {
  if (tech.includes('steel')) return 'Edad del Acero';
  if (tech.includes('iron')) return 'Edad del Hierro';
  if (tech.includes('bronze')) return 'Edad del Bronce';
  if (tech.includes('sowing') || tech.includes('husbandry')) return 'Piedra · agricultura temprana';
  return 'Edad de Piedra';
}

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
    description: 'Añade 3 de alimento por día. Rotación y Horticultura añaden 2 cada una.',
  },
  workshop: {
    name: 'Taller de cobre', turns: 4, cost: { wood: 10, copper: 3 }, requires: 'copperwork', terrain: ['copper', 45],
    description: 'Añade 2 de cobre por día en yacimientos con al menos 45 de cobre potencial.',
  },
};

const RESOURCE_NAMES = { food: 'alimento', wood: 'madera', copper: 'cobre' };
const validNatural = (value) => Number.isSafeInteger(value) && value >= 0;



const countBuilt = (buildings, key) => buildings.reduce((count, item) => count + Number(item === key), 0);

function plotsOn(cell, tech = []) {
  if (!cell || cell.river || cell.region === -1 || cell.biome === 'Mar') return 0;
  const density = tech.includes('roads') ? ['Llanura', 'Valle fluvial'].includes(cell.biome) ? 2 : 1 : 0;
  return (PLOTS_BY_BIOME[cell.biome] ?? 6) + density;
}

function typeLimit(cell, key, tech) {
  const total = plotsOn(cell, tech);
  if (!total) return 0;
  if (key === 'housing') return total;
  const [resource, minimum] = BUILDINGS[key].terrain;
  return Math.max(0, Math.min(3, 1 + Math.floor(((cell[resource] ?? 0) - minimum) / 25)));
}

const sitesOf = (camp) => camp.buildingCells ?? (camp.buildings ?? []).map(() => camp.id);
const projectSite = (camp) => camp.construction ? camp.construction.cellId ?? camp.id : null;

export function urbanOwner(game, cellId) {
  return game.camps.find((camp) => camp.id === cellId || sitesOf(camp).includes(cellId) || projectSite(camp) === cellId);
}

function touching(world, id) {
  const width = world.width ?? world.cells.length;
  const east = id % width < width - 1 ? id + 1 : -1;
  const west = id % width > 0 ? id - 1 : -1;
  return [id - width, west, east, id + width].filter((next) => next >= 0 && next < world.cells.length);
}

function localBuildings(camp, id) {
  const sites = sitesOf(camp);
  return camp.buildings.filter((_, index) => sites[index] === id);
}

function landAvailable(game, world, camp, id) {
  const owner = urbanOwner(game, id);
  return plotsOn(world.cells[id]) && (!owner || owner.id === camp.id)
    && (id === camp.id || !isNeighborCell(world, id))
    && !(game.missions ?? []).some((mission) => mission.kind === 'foundation' && mission.to === id);
}

const coverageCache = new WeakMap();
function controlsCell(game, world, camp, id) {
  // Synthetic one-cell development fixtures lack cartography.
  if (!world.regions?.length) return true;
  let coverage = coverageCache.get(game);
  if (coverage?.world !== world) {
    coverage = { world, ...territory(game, world, neighbors(game, world)) };
    coverageCache.set(game, coverage);
  }
  return coverage.zones[id] === 2 && coverage.owners[id] === camp.id;
}

function inspectSite(game, world, camp, key, canExpand, footprint, id) {
  if (!landAvailable(game, world, camp, id)) {
    return { id: null, reason: 'Esa celda no admite obras, pertenece a otra localidad o está reservada.' };
  }
  if (id !== camp.id && !(canExpand ? canExpand(id, camp) : controlsCell(game, world, camp, id))) {
    return { id: null, reason: 'La celda debe estar bajo control propio.' };
  }
  const cell = world.cells[id];
  const buildings = localBuildings(camp, id);
  const limit = typeLimit(cell, key, game.tech);
  if (!limit) return { id: null, reason: prerequisite(BUILDINGS[key], game.tech, cell) };
  const used = countBuilt(buildings, key);
  if (buildings.length >= plotsOn(cell, game.tech) || used >= limit) {
    return { id: null, limit, reason: 'No quedan parcelas para este tipo en esa celda.' };
  }
  return { id, cell, used, limit, expands: !footprint.has(id) };
}

function sitesFor(game, world, camp, key, canExpand, siteId) {
  if (!camp || !Object.hasOwn(BUILDINGS, key)) return { site: null, sites: [] };
  const footprint = new Set([camp.id, ...sitesOf(camp)]);
  const perimeter = [...footprint].flatMap((id) => touching(world, id)).filter((id) => !footprint.has(id));
  const candidates = new Set([...footprint, ...perimeter]);
  const inspect = (id) => inspectSite(game, world, camp, key, canExpand, footprint, id);
  if (siteId !== undefined) {
    const site = candidates.has(siteId) ? inspect(siteId)
      : { id: null, reason: 'La celda debe ser parte de la localidad o tocarla por un lado.' };
    return { site };
  }
  const inspected = [...candidates].map(inspect);
  const sites = inspected.filter(({ id }) => id !== null);
  const site = sites[0] ?? { id: null, reason: inspected.some(({ limit }) => limit)
    ? 'No quedan parcelas para este tipo en la localidad ni en sus celdas contiguas libres bajo control propio.'
    : 'Ninguna celda disponible de la localidad o de su borde cumple los requisitos del terreno.' };
  return { site, sites };
}

export function urbanFootprint(game, world, camp) {
  const sites = new Set([camp.id, ...sitesOf(camp)]);
  if (camp.construction) sites.add(projectSite(camp));
  const parcels = [...sites].map(id => ({
    id, capacity:plotsOn(world.cells[id],game.tech), used:localBuildings(camp,id).length,
    reserved:projectSite(camp) === id
  }));
  return { parcels, total: parcels.reduce((sum,cell) => sum + cell.capacity,0) };
}

export function plotSummary(cell, camp, game, world) {
  const id = cell?.id ?? camp?.id;
  const owner = camp ?? (game && id != null ? urbanOwner(game, id) : undefined);
  const total = plotsOn(cell, game?.tech);
  if (!total) return 'El terreno no admite parcelas de obra.';
  const active = Number(Boolean(owner && projectSite(owner) === id));
  const buildings = owner ? localBuildings(owner, id) : [];
  const free = total - buildings.length - active;
  const terrain = cell.biome ? ` · ${cell.biome}` : '';
  const coordinates = world && Number.isInteger(cell.x) ? ` en (${cell.x + 1}, ${cell.y + 1})` : '';
  const productive = [['field', 'cultivo'], ['woodshed', 'forestal'], ['workshop', 'cobre']]
    .map(([key, name]) => `${name} ${countBuilt(buildings, key)}/${typeLimit(cell, key, game?.tech)}`).join(' · ');
  return `Parcelas de obra${coordinates} · ${free} de ${total} libres${active ? ' · 1 reservada por la obra en curso' : ''}${terrain}. Uso y límite en la celda · ${productive}.`;
}

export function campHousing(buildings, base = INITIAL_POPULATION) {
  return base + HOUSING_PLACES * countBuilt(buildings, 'housing');
}

export function productionBonuses(tech, buildings, base) {
  const localFood = base.food > 0;
  const toolUpgrades = metals.filter(([metal]) => tech.includes(metal + 'Tools')).length;
  const cropYield = 3 + 2 * Number(tech.includes('rotation')) + 2 * Number(tech.includes('horticulture'));
  return {
    food: (localFood ? Number(tech.includes('fire')) + 2 * Number(tech.includes('husbandry')) : 0)
      + countBuilt(buildings, 'field') * cropYield,
    wood: (tech.includes('tools') && base.wood > 0 ? 2 : 0)
      + countBuilt(buildings, 'woodshed') * (2 + Number(tech.includes('carpentry')) + toolUpgrades),
    copper: countBuilt(buildings, 'workshop') * (2 + Number(tech.includes('kilns')) + Number(tech.includes('copperHeat'))),
  };
}

function plannedCost(item) {
  return Object.entries(item.cost).map(([resource, amount]) => `${amount} ${RESOURCE_NAMES[resource]}`).join(' · ');
}

const fields = {
  farming:['sowing','rotation','horticulture','husbandry'],
  defense:['spears','archery'],
  craft:['roads','carpentry','kilns','copperwork','bronze','iron','steel'],
};
const occupations = {farming:'Agricultores',defense:'Milicia',craft:'Artesanos'};
const practiceDays = 5;

function train(camp,game) {
  if (camp.shift) {
    const jobs = camp.careers?.jobs ?? {};
    const practice = { ...camp.practice };
    for (const [area, key] of Object.entries({farming:'farmers', defense:'militia', craft:'artisans'})) {
      const days = Math.min(practiceDays, Math.floor((jobs[key]?.hours ?? 0) / 24));
      if (days > (practice[area] ?? 0)) practice[area] = days;
    }
    return Object.keys(practice).length ? { ...camp, practice } : camp;
  }
  if (camp.shortage) return camp;
  const producing = availableWorkers(game,camp) > 0;
  const active = {
    farming:producing && camp.buildings.includes('field'),
    defense:camp.watch > 0,
    craft:producing && (camp.buildings.includes('woodshed') || camp.buildings.includes('workshop')),
  };
  if (!Object.values(active).some(Boolean)) return camp;
  const practice = {...camp.practice};
  for (const [area,on] of Object.entries(active)) {
    if (on) practice[area] = Math.min(practiceDays,(practice[area] ?? 0)+1);
  }
  return {...camp,practice};
}

export function expertise(camp,key) {
  const area = modern[key]?.field ? 'craft' : Object.keys(fields).find(field=>fields[field].includes(key));
  const days = camp?.practice?.[area] ?? 0;
  return {trained:days >= practiceDays, label:area ? occupations[area] + ' · ' + days + '/' + practiceDays : ''};
}

export const hourlyFieldLabel=job=>`Obra: ${job.name} · hora ${job.start} · ${job.prepared?'suelo preparado':'método ordinario'} · ${job.baselineHours} h base${job.adoptionBps!==undefined?' · difusión '+job.adoptionBps+' pb':''}`;
function fieldHours(game,camp,key,days){
  if(game.pace!==2||key!=='field'||!camp?.shift||!camp.knowledgeObservation)return null;
  const baselineHours=days*24,adoptionBps=localSoilAdoptionBps(camp);
  return {baselineHours,hours:soilFieldHours(baselineHours,adoptionBps,soilEffectBps(game)),prepared:adoptionBps>0,
    ...(camp.knowledgeObservation.version===2?{adoptionBps}:{})};
}

function buildDays(camp, tech, item, people) {
  const discount = Number(taskFactor(camp, tech, 'builders', people) >= 1.05);
  return Math.max(1, projectDays(item, people) - discount);
}

const subjects = {
  farming: 'Agricultura', defense: 'Defensa', craft: 'Oficios', education: 'Organización',
  copper: 'Cobre', bronze: 'Bronce', iron: 'Hierro', steel: 'Acero',
};

function subject(key) {
  return modern[key].field ?? Object.keys(fields).find(area => fields[area].includes(key))
    ?? (['tools', 'fire'].includes(key) ? 'craft' : 'education');
}

// Depth follows the shortest complete alternative. Cooperating researchers
// share the experiments, but diffusion always takes one final day.
function complexity(key) {
  const paths = requirementPaths(modern[key]);
  const depth = paths.length ? 1 + Math.min(...paths.map(path =>
    Math.max(...path.map(dep => complexity(dep).depth)))) : 0;
  const extra = paths.length ? Math.min(...paths.map(path => path.length)) - 1 : 0;
  return { depth, days: modern[key].turns * 45 + depth ** 2 * 72 + extra * 120 };
}
const workload = Object.fromEntries(Object.keys(modern).map(key => [key, complexity(key)]));

export function studyExperience(game, camp, key, people) {
  const field = subject(key);
  const local = camp?.researchDays?.[field] ?? 0;
  const shared = game.tech.includes('transmission')
    ? Math.floor(Math.max(0, ...game.camps.map(c => c.researchDays?.[field] ?? 0)) / 2) : 0;
  const experience = Math.min(15, Math.floor(Math.max(local, shared) / 365));
  const training = game.tech.includes('learning') ? 5 : 0;
  const teamwork = people === 2 && game.tech.includes('division') ? 5 : 0;
  return { name: subjects[field], local, shared, experience, training, teamwork, ...workload[key] };
}

function nominalStudyDays(key, people, pace) {
  const days = pace === 2 ? workload[key].days : TECHNOLOGIES[key].turns;
  return Math.ceil((days - 1) / people) + 1;
}

export function studyDays(game, camp, key, people) {
  let duration = nominalStudyDays(key, people, game.pace);
  if (game.pace === 2) {
    const { experience, training, teamwork } = studyExperience(game, camp, key, people);
    duration = 1 + Math.ceil((duration - 1) * (100 - experience - training - teamwork) / 100);
  }
  const practice = Number(expertise(camp, key).trained);
  const skill = Number(taskFactor(camp, game.tech, 'researchers', people) >= 1.05);
  return Math.max(2, duration - practice - skill);
}

function projectDays(item, people) {
  return Math.ceil(item.turns / people);
}

export function availableWorkers(game, camp) {
  if (!camp) return 0;
  return Math.max(0, adultPopulation(camp) - workOccupants(game, camp));
}

export function researchPhase(study) {
  return study.kind==='idea' ? 'Experimentación local' : study.remaining === 1 ? 'Difusión' : 'Experimentación';
}

function prerequisite(item, tech, cell, checkTerrain = true) {
  const paths = requirementPaths(item);
  if (!meetsRequirements(paths, tech)) {
    const format = new Intl.ListFormat('es', { type: 'conjunction' });
    const routes = paths.map((path) => format.format(path.map((key) => modern[key].name)));
    return `Requiere ${routes.join(' o ')}.`;
  }
  if (checkTerrain && item.terrain) {
    const [resource, minimum] = item.terrain;
    if ((cell[resource] ?? 0) < minimum) return `Requiere al menos ${minimum} de ${RESOURCE_NAMES[resource]} potencial.`;
  }
  return '';
}

function available(game, camp, key, catalog, people = 1, site) {
  const item = Object.hasOwn(catalog, key) ? catalog[key] : null;
  if (!item) return 'Opción desconocida.';
  if (!camp) return 'Selecciona un campamento.';
  if (catalog === BUILDINGS) {
    if (camp.construction) return 'Ya hay una obra en curso en este campamento.';
  }
  if (catalog !== BUILDINGS) {
    if (game.tech.includes(key)) return 'Ya se conoce.';
    if (game.study) return 'Hay una investigación en curso.';
  }
  const requirement = prerequisite(item, game.tech, site?.cell, false);
  if (requirement) return requirement;
  if (catalog === BUILDINGS && site.id === null) return site.reason;
  if (!Number.isInteger(people) || people < 1 || people > 2 || people > availableWorkers(game, camp)) {
    return 'No hay suficientes personas libres para este equipo.';
  }
  const missing = Object.entries(item.cost).filter(([good,amount]) => camp.stock[good] < amount)
    .map(([good,amount]) => `${amount - camp.stock[good]} de ${RESOURCE_NAMES[good]}`);
  if (missing.length) return 'Faltan ' + missing.join(', ') + ' en esta localidad.';
  return '';
}

export function developmentOptions(game, world, id, canExpand) {
  const camp = game.camps.find((entry) => entry.id === id);
  const options = (catalog) => Object.entries(catalog)
    .filter(([, item]) => catalog !== BUILDINGS || !item.requires || game.tech.includes(item.requires))
    .map(([key, item]) => {
      const construction = catalog === BUILDINGS;
      const { site, sites } = construction ? sitesFor(game, world, camp, key, canExpand) : {};
      const cell = site?.cell;
      const days = construction ? buildDays(camp, game.tech, item, 1) : studyDays(game, camp, key, 1);
      const fastDays=construction?buildDays(camp,game.tech,item,2):studyDays(game,camp,key,2);
      const hourly=construction?fieldHours(game,camp,key,days):null;
      const fastHourly=construction?fieldHours(game,camp,key,fastDays):null;
      return {
        key, name: item.name, description: item.description,
        requires: typeof item.requires === 'string' ? item.requires : null,
        ...(construction ? {} : { paths: requirementPaths(item), locked: !canStudy(key, game.tech, game.pace) }),
        materials: plannedCost(item), cost: `${plannedCost(item)} · ${construction ? item.turns : days} días`,
        days,
        fastDays, ...(hourly?{hours:hourly.hours,fastHours:fastHourly.hours,prepared:hourly.prepared,...(hourly.adoptionBps!==undefined?{adoptionBps:hourly.adoptionBps}:{})}:{}),
        reason: available(game, camp, key, catalog, 1, site),
        ...(construction ? {
          used: countBuilt(camp?.buildings ?? [], key),
          site: site?.id ?? null,
          cellUsed: site?.used ?? null,
          limit: site?.limit ?? null,
          expands: site?.expands ?? false,
          coordinates: cell && Number.isInteger(cell.x) && Number.isInteger(cell.y) ? `(${cell.x + 1}, ${cell.y + 1})` : '',
          sites: sites.map(({ id, cell, used, limit, expands }) => ({
            id, used, limit, expands,
            coordinates: Number.isInteger(cell.x) && Number.isInteger(cell.y) ? `(${cell.x + 1}, ${cell.y + 1})` : '',
          })),
          limitReason: item.terrain
            ? `Requiere ${item.terrain[1]} de ${RESOURCE_NAMES[item.terrain[0]]} potencial para la primera parcela. Cada 25 puntos adicionales permiten otra, hasta tres por celda.`
            : 'Cada conjunto ocupa una parcela de la celda. Cargas y caminos añade dos parcelas por celda en llanuras y valles, y una en los demás terrenos.',
        } : {}),
      };
    });
  return { buildings: options(BUILDINGS), technologies: options(technologies(game.pace)), freeWorkers: availableWorkers(game, camp) };
}

function spend(camp, cost) {
  const stock = { ...camp.stock };
  for (const [resource, amount] of Object.entries(cost)) stock[resource] -= amount;
  return { ...camp, stock };
}

export function build(game, world, id, key, people = 1, canExpand, siteId) {
  const camp = game.camps.find((entry) => entry.id === id);
  const { site } = sitesFor(game, world, camp, key, canExpand, siteId);
  const reason = available(game, camp, key, BUILDINGS, people, site);
  if (reason) throw new Error(reason);
  const item = BUILDINGS[key];
  const { name, cost } = item;
  const days = buildDays(camp, game.tech, item, people);
  const hourly=fieldHours(game,camp,key,days);
  const construction = { key, name, cellId: site.id, ...(people > 1 ? { people } : {}),
    ...(hourly?{kind:'field-hour',start:game.hour,due:game.hour+hourly.hours,baselineHours:hourly.baselineHours,prepared:hourly.prepared,...(hourly.adoptionBps!==undefined?{adoptionBps:hourly.adoptionBps}:{})}:{remaining:days,total:days}) };
  const started = { ...spend(camp, cost), construction };
  return {
    ...game,
    camps: game.camps.map((entry) => entry.id === id ? started : entry),
    events: [`${camp.name} inició la obra de ${name} (${hourly?hourly.hours+' h':days === 1 ? '1 día' : `${days} días`}).`, ...game.events].slice(0, 24),
  };
}

export function research(game, world, id, key, people = 1) {
  const camp = game.camps.find((entry) => entry.id === id);
  const reason = available(game, camp, key, technologies(game.pace), people);
  if (reason) throw new Error(reason);
  const item = technology(key, game.pace);
  const { name, cost } = item;
  return {
    ...game,
    camps: game.camps.map((entry) => entry.id === id ? spend(entry, cost) : entry),
    study: { key, name, campId: id, remaining: studyDays(game, camp, key, people), ...(people > 1 ? { people } : {}) },
    events: [`${camp.name} inició la investigación de ${name}.`, ...game.events].slice(0, 24),
  };
}



function completeConstruction(camp) {
  const construction=camp.construction;
  const buildings=[...camp.buildings,construction.key];
  const buildingCells=[...sitesOf(camp),construction.cellId??camp.id];
  return {...camp,buildings,buildingCells,capacity:campHousing(buildings,camp.baseHousing),construction:null};
}
export function completeHourlyField(camp){
  if(camp.construction?.kind!=='field-hour')return camp;
  return completeConstruction(camp);
}
export function resolveHourlyFields(game){
  const events=[];
  const camps=game.camps.map(camp=>{
    if(camp.construction?.kind!=='field-hour'||camp.construction.due!==game.hour)return camp;
    events.push(`${camp.name} terminó la obra: ${camp.construction.name}.`);
    return completeHourlyField(camp);
  });
  return events.length?{...game,camps,events:[...events,...game.events].slice(0,24)}:game;
}
function advanceConstruction(camp,events) {
  if(!camp.construction||camp.construction.kind==='field-hour')return camp;
  const construction={...camp.construction,remaining:camp.construction.remaining-1};
  if(construction.remaining)return {...camp,construction};
  events.push(`${camp.name} terminó la obra: ${construction.name}.`);
  return completeConstruction(camp);
}

export function advanceDevelopment(game, events) {
  const housing = new Map();
  for (const mission of game.missions ?? []) {
    if (mission.kind === 'contact' || mission.kind === 'scout') housing.set(mission.from, (housing.get(mission.from) ?? 0) + mission.people);
  }
  const camps = game.camps.map((camp) => advanceConstruction(growCamp(train(camp,game), events, housing.get(camp.id) ?? 0, workOccupants(game, camp)), events));
  if (!game.study || game.study.kind==='idea') return { ...game, camps };
  if (game.pace === 2) {
    const index = camps.findIndex(c => c.id === game.study.campId);
    const site = camps[index];
    const field = subject(game.study.key);
    const days = (site.researchDays?.[field] ?? 0) + (game.study.people ?? 1);
    // growCamp may have returned the original object. Replace it before recording experience.
    camps[index] = { ...site, researchDays: { ...site.researchDays, [field]: days } };
  }
  const study = { ...game.study, remaining: game.study.remaining - 1 };
  if (study.remaining === 1) events.push(`${study.name} entró en la fase de difusión.`);
  if (study.remaining > 0) return { ...game, camps, study };
  events.push(`Conocimiento adquirido: ${study.name}.`);
  return { ...game, camps, study: null, tech: [...game.tech, study.key] };
}

export function restoreDevelopment(saved, camps, world) {
  const tech = saved.version === 1 ? [] : saved.tech;
  // A pre-expansion save can contain a prefix studied against the old graph.
  const allowed = (key, known) => canStudy(key, known, saved.pace)
    || (saved.pace === 2 && known.every(k => Object.hasOwn(TECHNOLOGIES, k)) && canStudy(key, known));
  if (!Array.isArray(tech) || tech.some((key, index) => {
    return tech.indexOf(key) !== index || !allowed(key, tech.slice(0, index));
  })) throw new Error('El guardado contiene conocimientos no válidos.');

  const claimed = new Map(camps.map(({ id }) => [id, id]));
  const reservations = new Set((Array.isArray(saved.missions) ? saved.missions : [])
    .filter((mission) => mission?.kind === 'foundation').map(({ to }) => to));
  const restoredCamps = camps.map((camp, index) => {
    if (camp.researchDays !== undefined && (saved.pace !== 2 || !camp.researchDays ||
        typeof camp.researchDays !== 'object' || Array.isArray(camp.researchDays) ||
        Object.entries(camp.researchDays).some(([field, n]) =>
          !Object.hasOwn(subjects, field) || !Number.isSafeInteger(n) || n < 0 || n > 2_000_000))) {
      throw Error('Experiencia de investigación no válida.');
    }
    const expectedBase = saved.pace === 2 ? (index === 0 ? openingHousing(saved) : INITIAL_POPULATION) : undefined;
    if (camp.baseHousing !== expectedBase) throw Error('Vivienda inicial no válida.');
    if (saved.version === 1) {
      return { ...camp, population: INITIAL_POPULATION, capacity: INITIAL_POPULATION, buildings: [], construction: null };
    }
    if (![0,2,4].includes(camp.watch ?? 0) || (camp.practice !== undefined &&
        (!camp.practice || typeof camp.practice !== 'object' || Array.isArray(camp.practice) ||
          Object.entries(camp.practice).some(([field,n])=>!Object.hasOwn(fields,field) || !validNatural(n) || n>practiceDays)))) {
      throw Error('Guardia o experiencia local no válida.');
    }
    const { buildings, population, capacity } = camp;
    if (!Array.isArray(buildings) || capacity !== campHousing(buildings, camp.baseHousing) || !validNatural(population)
      || population > capacity || camp.shortage > Math.ceil(capacity / 4)) {
      throw new Error('El guardado contiene población o edificios no válidos.');
    }
    const buildingCells = camp.buildingCells === undefined ? buildings.map(() => camp.id) : camp.buildingCells;
    if (!Array.isArray(buildingCells) || buildingCells.length !== buildings.length) {
      throw new Error('El guardado contiene edificios sin celda válida.');
    }

    const layout = new Map([[camp.id, []]]);
    function place(key, id) {
      const item = Object.hasOwn(BUILDINGS, key) ? BUILDINGS[key] : null;
      const cell = Number.isInteger(id) ? world.cells[id] : undefined;
      const holder = claimed.get(id);
      const local = layout.get(id) ?? [];
      if (!item || local.length >= plotsOn(cell, tech) || prerequisite(item, tech, cell)
        || countBuilt(local, key) >= typeLimit(cell, key, tech)
        || (holder !== undefined && holder !== camp.id)
        || (id !== camp.id && (reservations.has(id) || isNeighborCell(world, id)))
        || (!layout.has(id) && !touching(world, id).some((neighbor) => layout.has(neighbor)))) return false;
      local.push(key);
      layout.set(id, local);
      claimed.set(id, camp.id);
      return true;
    }

    if (!buildings.every((key, index) => place(key, buildingCells[index]))) {
      throw new Error('El guardado contiene edificios no válidos o fuera de su localidad.');
    }
    const construction = camp.construction === undefined || camp.construction === null ? null : {
      ...camp.construction, cellId: Object.hasOwn(camp.construction, 'cellId') ? camp.construction.cellId : camp.id,
    };
    if (construction !== null) {
      const item = Object.hasOwn(BUILDINGS, construction.key) ? BUILDINGS[construction.key] : null;
      const people = construction.people ?? 1;
      const invalid=()=>{throw Error('El guardado contiene una obra no válida.');};
      if(!item||!place(construction.key,construction.cellId)||![1,2].includes(people)||construction.name!==item.name)invalid();
      if(construction.kind==='field-hour'){
        const {start,due,baselineHours,prepared,adoptionBps}=construction;
        const v=camp.knowledgeObservation?.version;
        const bps=v===2?adoptionBps:prepared?10000:0;
        if(v===2?(!Number.isSafeInteger(bps)||bps<0||bps>localSoilAdoptionBps(camp)||prepared!==(bps>0))
          :adoptionBps!==undefined)invalid();
        if(saved.pace!==2||construction.key!=='field'||!camp.shift||!camp.knowledgeObservation
          ||!Number.isSafeInteger(start)||start<camp.knowledgeObservation.startedAt||start>saved.hour
          ||!Number.isSafeInteger(baselineHours)||![24*projectDays(item,people),24*Math.max(1,projectDays(item,people)-1)].includes(baselineHours)
          ||typeof prepared!=='boolean'||(prepared&&localSoilAdoptionBps(camp)===0)
          ||due!==start+soilFieldHours(baselineHours,bps,soilEffectBps(saved))||due<=saved.hour)invalid();
        for(const [good,qty] of Object.entries(item.cost)){
          const entries=(saved.ledger??[]).filter(e=>e.kind==='build'&&e.site===camp.id&&e.good===good
            &&e.turn===1+Math.floor(start/24)&&e.label===hourlyFieldLabel(construction));
          if(entries.length!==1||entries[0].delta!==-qty)invalid();
        }
      } else if(construction.kind!==undefined||![projectDays(item,people),buildDays(camp,tech,item,people)].includes(construction.total)
        ||!Number.isInteger(construction.remaining)||construction.remaining<1||construction.remaining>construction.total) {
        throw new Error('El guardado contiene una obra no válida.');
      }
    }
    return {
      ...camp, ...(buildingCells.length || camp.buildingCells !== undefined ? { buildingCells } : {}), construction,
    };
  });
  const study = saved.version === 1 ? null : saved.study;
  if(study?.kind==='idea')return {camps:restoredCamps,tech,study:validateIdeaStudy(saved,restoredCamps,world)};
  if (study !== null) {
    const project = study && technology(study.key, saved.pace);
    const people = study?.people ?? 1;
    const historical = project && !canStudy(study.key, tech, saved.pace);
    if (!project || ![1, 2].includes(people) || tech.includes(study.key) || study.name !== project.name
      || !allowed(study.key, tech) || !camps.some(({ id }) => id === study.campId)
      || !Number.isInteger(study.remaining) || study.remaining < 1
      || study.remaining > (historical ? Math.ceil((project.turns * 45 - 1) / people) + 1
        : nominalStudyDays(study.key, people, saved.pace))) {
      throw new Error('El guardado contiene una investigación no válida.');
    }
  }
  return { camps: restoredCamps, tech, study };
}
