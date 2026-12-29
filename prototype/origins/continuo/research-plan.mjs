import {TECHNOLOGIES, availableWorkers, prerequisites, canStudy, campFoodNeed} from './development.mjs';

export const sectors = {
  balanced: 'Necesidades actuales',
  food: 'Agricultura y alimentación',
  craft: 'Producción y transporte',
  military: 'Defensa y armamento',
};
const branches = {
  food:['fire','sowing','rotation','horticulture','husbandry'],
  craft:['tools','roads','carpentry','kilns','copperwork'],
  military:['spears','archery','bronze','iron','steel'],
};

export function validatePlan(game, plan) {
  if (!plan || !game.camps.some(c=>c.id === plan.campId) || !Object.hasOwn(sectors,plan.sector)
    || typeof plan.sector !== 'string' || ![1,2].includes(plan.people) || ![2,5,10].includes(plan.reserve)) {
    throw Error('Plan de investigación no válido.');
  }
  const {campId,sector,people,reserve} = plan;
  return {campId,sector,people,reserve};
}

function priorities(game, camp, sector) {
  const foodDays = camp.stock.food / Math.max(1,campFoodNeed(camp));
  const war = Object.values(game.politics ?? {}).some(n=>n.stance==='war');
  const urgency = sector !== 'balanced' ? sector : foodDays < 5 ? 'food' : war ? 'military' : 'craft';
  const targets = sector === 'balanced' ? Object.keys(TECHNOLOGIES) : branches[sector];
  const scores = new Map();
  function add(key, score) {
    if (game.tech.includes(key) || scores.get(key) >= score) return;
    scores.set(key,score);
    if (!canStudy(key,game.tech)) for (const dep of prerequisites(key)) add(dep,score-1);
  }
  for (const key of targets) add(key,branches[urgency].includes(key) ? 100 : 50);
  return [...scores].filter(([key])=>canStudy(key,game.tech))
    .sort(([a,x],[b,y])=>y-x || TECHNOLOGIES[a].turns-TECHNOLOGIES[b].turns);
}

export function previewPlan(game, input) {
  const plan = validatePlan(game,input);
  const camp = game.camps.find(c=>c.id===plan.campId);
  if (game.study) return {reason:'Al terminar ' + game.study.name + ' se reevaluarán las prioridades.'};
  const candidates = priorities(game,camp,plan.sector);
  if (!candidates.length) return {reason:'Rama completada. Puedes elegir otro objetivo.'};
  const free = availableWorkers(game,camp);
  if (free < plan.people) return {reason:`Se necesitan ${plan.people} adultos libres. Disponibles: ${free}.`};
  const floor = campFoodNeed(camp)*plan.reserve;
  if (camp.shortage) return {reason:'En espera hasta cubrir las raciones diarias.'};
  const labels = {food:'alimento',wood:'madera',copper:'cobre'};
  let reason;
  for (const [key] of candidates) {
    const {name,cost} = TECHNOLOGIES[key];
    const missing = Object.keys(labels).map(good=>[good,(cost[good]??0)+(good==='food'?floor:0)-camp.stock[good]])
      .filter(([,n])=>n>0).map(([g,n])=>n+' '+labels[g]);
    if (!missing.length) return {key,name,cost:Object.entries(cost).map(([g,n])=>n+' '+labels[g]).join(', ')};
    reason ??= `Para ${name} faltan ${missing.join(', ')} contando la reserva.`;
  }
  return {reason};
}
