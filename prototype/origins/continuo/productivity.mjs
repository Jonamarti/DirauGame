import {createRegional,regionalHour,accrueRegional,regionalSurveyHour} from './regional-food.mjs';
import {accrueSources} from './source-receipts.mjs';
import {cropHour} from './crop-cycle.mjs';
import {createWild,wildHour,SOURCES,allocateWildWorkers} from './wild-food.mjs';
import {isCropProfile,WILD_PROFILE} from './lab-profile.mjs';
import { observeCompletedHour } from './knowledge-campaign.mjs';
import { careerStep, validateCareers } from './careers.mjs';
import { resourceHour, validateResources } from './resources.mjs';
import { freeJobs, reservations } from './jobs.mjs';
import { census } from './census.mjs';
import { campFoodNeed, productionBonuses } from './development.mjs';
import { laborRates } from './labor.mjs';

export function validateWork(camp, cell, hour) {
  const { careers, resources, retraining, fueled } = camp;
  if (careers === undefined && resources === undefined && retraining === undefined && fueled === undefined) return;
  if (!camp.shift || (careers === undefined) !== (resources === undefined)
    || (retraining !== undefined && retraining !== true)
    || (fueled !== undefined && (fueled !== true || !camp.buildings?.includes('workshop') || !resources || hour % 24 === 0))) {
    throw Error('Estado de trabajo incompatible con las jornadas.');
  }
  validateCareers(careers);
  if (careers) {
    const jobs = Object.values(careers.jobs);
    if (careers.hours > hour || jobs.some(job => job.hours > hour)
      || jobs.reduce((sum, job) => sum + job.people, 0) > camp.capacity) {
      throw Error('Las carreras superan el tiempo o las plazas de la localidad.');
    }
  }
  if (resources) validateResources(resources, cell);
}

// Commands and events split the calendar into intervals of constant staffing.
export function workplace(game, camp, cell, base, plan = camp.labor) {
  const { builders, researchers, militia, available } = census(game, camp);
  const staff = { ...freeJobs(game, camp, plan), ...reservations(game, camp), builders, researchers, militia };
  const bonus = productionBonuses(game.tech, camp.buildings, base);
  const need = campFoodNeed(camp);
  const fed = need ? Math.max(0, need - camp.shortage) / need : 0;
  const balanced = !plan || plan.mode === 'balanced';
  return { staff, cell, base, bonus, tech: game.tech, available, balanced, fed, cropMode:isCropProfile(game.labProfile),wildMode:game.labProfile===WILD_PROFILE };
}

function ratesFor(site, factors, fuel) {
  const { staff, cell, base, bonus, tech, available, balanced, fed, cropMode } = site;
  // Generalists rotate, so a quarter of the labour time belongs to each activity.
  const effective = key => (balanced ? available / 4 : staff[key]) * factors[key];
  const jobs = { farmers: cropMode?0:effective('farmers'), gatherers: effective('gatherers'),
    loggers: effective('loggers'), miners: effective('miners') };
  const tools = tech.includes('tools') ? 1.05 : 1;
  const rates = laborRates({
    food: base.food, wood: base.wood + bonus.wood,
    copper: cell.copper * 0.055 + (fuel ? bonus.copper : 0),
  }, jobs, bonus.food);
  // A hungry community can still gather food to recover.
  rates.food *= tools * (0.6 + 0.4 * fed);
  rates.wood *= 0.5 + 0.5 * fed;
  rates.copper *= tools * fed;
  return {rates,foodWeights:{
    farmers:base.food*(jobs.farmers/12)+bonus.food*(jobs.farmers/6),
    gatherers:base.food*(jobs.gatherers/12),
  }};
}

// #234 stage 1: accounting for the existing abstract food formula, not a crop
// harvest. Allocate the actual capped integer work units, not extra resources.
// No state, RNG, output rate or save meaning changes in this diagnostic step.
export function attributeLegacyFood(total,{farmers,gatherers}) {
  if(!Number.isSafeInteger(total)||total<0||![farmers,gatherers].every(n=>Number.isFinite(n)&&n>=0))
    throw Error('Atribución de alimento no válida.');
  const weight=farmers+gatherers;
  if(total>0&&weight===0)throw Error('Producción sin origen de trabajo.');
  const farming=weight?Math.round(total*farmers/weight):0;
  return {total,farmers:farming,gatherers:total-farming,kind:'legacy-abstract'};
}

export function workHour(camp, site, hour, describe = false, observe = false) {
  const { staff, cell, tech, bonus, fed, cropMode,wildMode } = site;
  const source = camp.stock.charcoal ? 'charcoal' : 'wood';
  const fuel = Boolean(camp.fueled || camp.stock[source]);
  const observing = observe && camp.knowledgeObservation !== undefined;
  const { factors, careers, rows } = careerStep(camp, tech, staff, describe || observing);
  const {rates,foodWeights} = ratesFor(site, factors, fuel);
  const extractionCamp=cropMode?{...camp,buildings:camp.buildings.filter(key=>key!=='field')}:camp;
  const { gains, resources, season, limits } = resourceHour(extractionCamp, cell, hour,wildMode?{...rates,food:0}:rates, describe);
  const cfg=camp.regionalConfig;
  const regional=wildMode&&camp.shift&&cfg?regionalHour(camp.regionalTrial??createRegional(cell,cfg.habitat,hour),cell,staff.gatherers,
      cfg.group?{[cfg.group]:staff.gatherers}:{},cfg.known):null;
  const survey=regional&&cfg.survey?regionalSurveyHour(cfg,regional.state,hour,staff.gatherers):null;
  const wild=regional?{state:{version:1,siteId:cell.id,hour:hour+1,stocks:regional.parentStocks},gains:regional.edibleSources,total:regional.edibleTotal}
    :wildMode&&camp.shift?wildHour(camp.wildTrial??createWild(cell,hour),cell,hour,staff.gatherers,
      allocateWildWorkers(cell,hour,staff.gatherers,camp.wildSource??'mixed')):null;
  if(wild){
    gains.food=wild.total;
    resources.food=SOURCES.reduce((n,k)=>n+wild.state.stocks[k],0);
    if(describe)limits[0]='Fuente seleccionada: '+(cfg?cfg.group??'sin seleccionar':camp.wildSource??'mixed')+' · reserva por origen (puntos de alimento).';
  }
  const crop=cropMode&&camp.cropTrial?cropHour(camp.cropTrial,cell,hour,staff.farmers):null;
  const cropWork=Boolean(crop&&(crop.trial.sow!==camp.cropTrial.sow||crop.trial.care!==camp.cropTrial.care||crop.trial.harvest!==camp.cropTrial.harvest));
  const soilPersonHours=crop?crop.trial.sow-camp.cropTrial.sow:0;
  // Charge the workshop once, only when it increases actual output after caps.
  let burn = false;
  if (bonus.copper && !camp.fueled && fuel && gains.copper) {
    const basic = resourceHour(extractionCamp, cell, hour, ratesFor(site, factors, false).rates, false);
    burn = gains.copper > basic.gains.copper;
  }
  if (describe) {
    limits.push(`Alimentación cubierta al ${Math.round(fed * 100)} %. ${tech.includes('tools') ? 'Herramientas disponibles.' : 'Sin herramientas.'}`);
    if (bonus.copper) limits.push(camp.fueled ? 'Taller abastecido hasta medianoche.'
      : fuel ? 'El taller consume una unidad de combustible el primer tramo en que mejora la extracción.'
        : 'Falta carbón vegetal o madera para el taller. Solo se extrae el cobre básico.');
    return { rows, season, limits, foodAttribution: cropMode?{total:gains.food,farmers:0,gatherers:gains.food,kind:wildMode?'wild-separated':'wild-gathering'}:attributeLegacyFood(gains.food,foodWeights), ...(cropMode?{cropTrial:camp.cropTrial??null}:{}),...(wild?{wildGains:wild.gains,wildStocks:wild.state.stocks}:{}) };
  }
  const next = { ...camp, resources, careers, shift: {
    food: camp.shift.food + gains.food, wood: camp.shift.wood + gains.wood, copper: camp.shift.copper + gains.copper,
  } };
  if(wild){next.wildTrial=wild.state;next.wildShift=accrueSources(camp.wildShift,wild.gains,wild.total);}
  if(regional){next.regionalTrial=regional.state;next.regionalShift=accrueRegional(camp.regionalShift,regional.edibleGroups,regional.edibleTotal);if(survey)next.regionalConfig=survey.config;}
  if(crop){
    next.cropTrial=crop.trial;
    if(crop.receipt.food)next.stock={...camp.stock,food:camp.stock.food+crop.receipt.food};
  }
  // No practice on an exhausted site or in an inactive mine.
  if (cropMode||(!gains.food && (staff.farmers || staff.gatherers)) || (!gains.wood && staff.loggers) || (!gains.copper && staff.miners)) {
    const active = { ...staff };
    if(cropMode){
      if(!cropWork)active.farmers=0;
      if(camp.regionalTrial?.processing?.active)active.gatherers=regional?.processedWork??0;
      else if(!gains.food&&!survey?.worked&&!regional?.rawAcorns)active.gatherers=0;
    }else if (!gains.food) active.farmers = active.gatherers = 0;
    if (!gains.wood) active.loggers = 0;
    if (!gains.copper) active.miners = 0;
    next.careers = careerStep(camp, tech, active, false).careers;
  }
  if (observing) next.knowledgeObservation = observeCompletedHour(camp, site, hour, wild?{...gains,food:wild.gains.plants-(regional?.edibleGroups.acorn??0)}:gains, rows,cropMode?{soilPersonHours,rawAcornPersonHours:regional?.rawAcorns>0?staff.gatherers:0}:undefined);
  if (camp.retraining) delete next.retraining;
  if (burn) {
    next.stock = { ...(next.stock??camp.stock), [source]: camp.stock[source] - 1 };
    next.fueled = true;
  }
  if ((hour + 1) % 24 === 0) delete next.fueled;
  return next;
}

export function projectWork(camp, site, hour, hours, observe = false) {
  for (let h = hour; h < hour + hours; h++) camp = workHour(camp, site, h, false, observe);
  return camp;
}
