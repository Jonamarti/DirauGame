import {technologies, studyDays, availableWorkers, prerequisites, canStudy, campFoodNeed} from './development.mjs';

function makeSectors(pace) {
  return {
    balanced: 'Necesidades actuales',
    food: 'Agricultura y alimentación',
    craft: 'Producción y transporte',
    military: 'Defensa y armamento',
    ...(pace === 2 ? { education: 'Organización y aprendizaje', metallurgy: 'Metalurgia' } : {}),
    ...Object.fromEntries(Object.entries(technologies(pace)).map(([key, item]) => ['goal:' + key, 'Objetivo · ' + item.name])),
  };
}
const originalSectors = makeSectors();
const modernSectors = makeSectors(2);
export const sectorsFor = pace => pace === 2 ? modernSectors : originalSectors;

const branches = {
  food:['fire','sowing','rotation','horticulture','husbandry'],
  craft:['tools','roads','carpentry','kilns','copperwork'],
  military:['spears','archery','bronze','iron','steel'],
};

const extended = {
  ...branches, education: ['learning', 'division', 'transmission'],
  metallurgy: Object.keys(technologies(2)).filter(k => technologies(2)[k].field),
  military: [...branches.military, 'bronzeWeapons'],
};

export function validatePlan(game, plan) {
  if (!plan || !game.camps.some(c=>c.id === plan.campId) || !Object.hasOwn(sectorsFor(game.pace),plan.sector)
    || typeof plan.sector !== 'string' || ![1,2].includes(plan.people) || ![2,5,10].includes(plan.reserve)) {
    throw Error('Plan de investigación no válido.');
  }
  const {campId,sector,people,reserve} = plan;
  return {campId,sector,people,reserve};
}

// Compare alternative prerequisite paths by estimated study days, counting shared work once.
function studyRoute(key, known, estimate, catalog) {
  if (known.includes(key)) return [];
  const { requires } = catalog[key];
  if (!requires) return [key];
  const paths = typeof requires === 'string' ? [[requires]] : requires;
  const routes = paths.map(path => {
    const route = [];
    for (const dep of path) route.push(...studyRoute(dep, [...known, ...route], estimate, catalog));
    return [...route, key];
  });
  const days = route => route.reduce((total, item) => total + estimate(item), 0);
  return routes.sort((a,b) => days(a) - days(b))[0];
}

function priorities(game, camp, sector, people) {
  const catalog = technologies(game.pace);
  const groups = game.pace === 2 ? extended : branches;
  const estimate = key => game.pace === 2 ? studyDays(game, camp, key, people) : catalog[key].turns;
  if (sector.startsWith('goal:')) {
    const route = studyRoute(sector.slice(5), game.tech, estimate, catalog);
    return route.filter(key => canStudy(key, game.tech, game.pace)).map(key => [key, 1]);
  }
  const foodDays = camp.stock.food / Math.max(1,campFoodNeed(camp));
  const war = Object.values(game.politics ?? {}).some(n=>n.stance==='war');
  const urgency = sector !== 'balanced' ? sector : foodDays < 5 ? 'food' : war ? 'military' : 'craft';
  const targets = sector === 'balanced' ? Object.keys(catalog) : groups[sector];
  const scores = new Map();
  function add(key, score) {
    if (game.tech.includes(key) || scores.get(key) >= score) return;
    scores.set(key,score);
    if (!canStudy(key,game.tech,game.pace)) for (const dep of prerequisites(key, game.pace)) add(dep,score-1);
  }
  for (const key of targets) add(key,groups[urgency].includes(key) ? 100 : 50);
  return [...scores].filter(([key])=>canStudy(key,game.tech,game.pace))
    .sort(([a,x],[b,y])=>y-x || estimate(a)-estimate(b));
}

export function previewPlan(game, input) {
  const plan = validatePlan(game,input);
  const camp = game.camps.find(c=>c.id===plan.campId);
  if (game.study) return {reason:'Al terminar ' + game.study.name + ' se reevaluarán las prioridades.'};
  const candidates = priorities(game,camp,plan.sector,plan.people);
  if (!candidates.length && plan.sector.startsWith('goal:')) return {reason:'Objetivo alcanzado.'};
  if (!candidates.length) return {reason:'Rama completada. Puedes elegir otro objetivo.'};
  const free = availableWorkers(game,camp);
  if (free < plan.people) return {reason:`Se necesitan ${plan.people} adultos libres. Disponibles: ${free}.`};
  const floor = campFoodNeed(camp)*plan.reserve;
  if (camp.shortage) return {reason:'En espera hasta cubrir las raciones diarias.'};
  const labels = {food:'alimento',wood:'madera',copper:'cobre'};
  let reason;
  for (const [key] of candidates) {
    const {name,cost} = technologies(game.pace)[key];
    const missing = Object.keys(labels).map(good=>[good,(cost[good]??0)+(good==='food'?floor:0)-camp.stock[good]])
      .filter(([,n])=>n>0).map(([g,n])=>n+' '+labels[g]);
    if (!missing.length) return {key,name,days:studyDays(game,camp,key,plan.people),cost:Object.entries(cost).map(([g,n])=>n+' '+labels[g]).join(', ')};
    reason ??= `Para ${name} faltan ${missing.join(', ')} contando la reserva.`;
  }
  return {reason};
}
