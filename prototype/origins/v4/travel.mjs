import {schedule} from './clock.mjs';
import {can,free,give,hold,release,take,town} from './stock.mjs';

const places=[
  {name:'Alba',terrain:'meadow',distance:0},
  {name:'Pinar',terrain:'forest',distance:12},
  {name:'Vega',terrain:'meadow',distance:18},
  {name:'Nevero',terrain:'meadow',distance:24}
];
const hoursPerWood=6;
const woodPerSettler=4;
const carrying=8;
export const capacityFor=people=>people*carrying;
const campPhases=['arrived','recognition','camp','building'];
const activeSupply=['reserved','outbound','returning','waiting'];
const quantity=n=>Number.isSafeInteger(n)&&n>=0;
const location=(s,id)=>s.towns.find(t=>t.id===id);
const distance=(from,to)=>Math.abs(places[to].distance-places[from].distance);
const outward=t=>({people:t.people,food:t.food,wood:t.wood,tools:t.tools});
const returning=(people,wood)=>({people,food:0,wood,tools:0});

function project(s,id){
  const t=s.trips.find(t=>t.id===id);
  if(!t)throw Error('Viaje inexistente');
  return t;
}

function source(s,id){
  const origin=location(s,id);
  if(origin?.owner!=='home'||!origin.operational)throw Error('Origen propio no operativo');
  return origin;
}

function verifyRoute(s,t){
  const target=location(s,t.to);
  if(t.kind==='supply'){
    if(target?.owner!=='home'||target.abandoned)throw Error('Destino propio no disponible');
    return;
  }
  const claimed=s.trips.some(other=>other.id!==t.id&&other.to===t.to&&
    other.kind==='foundation'&&['reserved','outbound'].includes(other.phase));
  if(target||claimed)throw Error('El sitio ya está ocupado o reservado');
}

export function plan(s,{from,to,people,food=0,wood=0,tools=0,backWood=0,repeat=false}){
  if(!Number.isInteger(from)||!Number.isInteger(to)||!places[from]||!places[to]||from===to)
    throw Error('Ruta a pie inválida');
  if((from===3||to===3)&&location(s,3)?.owner!=='home')throw Error('Ruta a pie inválida');
  source(s,from);
  if(![people,food,wood,tools,backWood].every(quantity)||people<1||typeof repeat!=='boolean'||
    !Number.isSafeInteger(people*woodPerSettler*hoursPerWood))
    throw Error('Cantidades del viaje inválidas');
  if(food+wood+tools>capacityFor(people))throw Error('La carga de ida supera la capacidad a pie');

  const target=location(s,to);
  const kind=target?'supply':'foundation';
  if(target?(target.owner!=='home'||target.abandoned):(![1,2].includes(to)||repeat||backWood))
    throw Error('Destino inválido para este viaje');
  if(!Number.isSafeInteger(s.nextTrip+1))throw Error('No hay identificadores disponibles');

  const id=s.nextTrip++;
  const woodRequired=kind==='foundation'?people*woodPerSettler:0;
  s.trips.push({
    id,from,to,kind,people,food,wood,tools,backWood,repeat,
    phase:'planned',eta:null,eventId:null,startedAt:null,cargo:null,
    cancelled:false,runs:0,deliveredWood:0,workDone:0,workRequired:woodRequired*hoursPerWood,
    woodBuilt:0,woodRequired,gathered:0,blocked:null
  });
  return id;
}

export function reserve(s,id){
  const t=project(s,id);
  if(t.phase!=='planned')throw Error('El viaje no está planificado');
  const origin=source(s,t.from);
  verifyRoute(s,t);
  hold(origin,outward(t));
  t.phase='reserved';
}

function nextPhase(s,t,phase,hours){
  t.eventId=schedule(s.clock,hours,0,'travel',t.id);
  t.eta=s.clock.now+hours;
  t.phase=phase;
}

function startOutward(s,t,origin,bundle){
  nextPhase(s,t,'outbound',distance(t.from,t.to));
  release(origin,bundle);
  take(origin,bundle);
  t.startedAt=s.clock.now;
  t.cargo=bundle;
  t.blocked=null;
}

export function depart(s,id){
  const t=project(s,id);
  if(t.phase!=='reserved')throw Error('El viaje no está reservado');
  const origin=source(s,t.from);
  verifyRoute(s,t);
  startOutward(s,t,origin,outward(t));
}

function startReturn(s,t,cargo,hours){
  nextPhase(s,t,'returning',hours);
  t.cargo=cargo;
}

function finish(t,phase){
  t.phase=phase;
  t.eta=null;
  t.eventId=null;
  t.startedAt=null;
  t.cargo=null;
  t.blocked=null;
}

function evacuate(s,t){
  const camp=location(s,t.to);
  const hasSupply=s.trips.some(other=>other.to===t.to&&other.kind==='supply'&&
    activeSupply.includes(other.phase));
  if(hasSupply||Object.values(camp.held).some(Boolean))
    throw Error('Hay portes o reservas activos en el campamento');

  const tools=Math.min(camp.tools,camp.people*carrying);
  const food=Math.min(camp.food,camp.people*carrying-tools);
  const wood=Math.min(camp.wood,camp.people*carrying-tools-food);
  const cargo={people:camp.people,tools,food,wood};
  startReturn(s,t,cargo,distance(t.from,t.to));
  take(camp,cargo);
  camp.abandoned=true;
}

export function cancel(s,id){
  const t=project(s,id);
  if(t.cancelled)return;
  if(['completed','operational'].includes(t.phase))throw Error('El viaje ya terminó');
  if(t.phase==='outbound'){
    startReturn(s,t,t.cargo,Math.max(1,s.clock.now-t.startedAt));
  }else if(campPhases.includes(t.phase)){
    evacuate(s,t);
  }else if(t.phase!=='returning'){
    if(t.phase==='reserved')release(location(s,t.from),outward(t));
    finish(t,'cancelled');
  }
  t.cancelled=true;
  t.blocked=null;
}

function arrive(s,t){
  if(t.kind==='foundation'){
    if(location(s,t.to)){
      startReturn(s,t,t.cargo,distance(t.from,t.to));
      t.cancelled=true;
      t.blocked='site';
      return;
    }
    const {name,terrain}=places[t.to];
    const camp=town(t.to,name,terrain,'home',0,0,0,0);
    give(camp,t.cargo);
    camp.operational=false;
    nextPhase(s,t,'arrived',4);
    s.towns.push(camp);
    t.cargo=null;
    return;
  }

  const target=location(s,t.to);
  const {food,wood,tools}=t.cargo;
  give(target,{food,wood,tools});
  const load=Math.min(free(target,'wood'),t.backWood,t.people*carrying);
  startReturn(s,t,returning(t.people,load),distance(t.from,t.to));
  take(target,{wood:load});
  t.runs++;
  t.deliveredWood=load;
}

function returnHome(s,t){
  give(location(s,t.from),t.cargo);
  finish(t,t.cancelled?'cancelled':'completed');
  if(t.repeat&&!t.cancelled)nextPhase(s,t,'waiting',24);
}

function repeatTrip(s,t){
  const origin=location(s,t.from);
  const bundle=outward(t);
  if(!can(origin,bundle)){
    nextPhase(s,t,'waiting',24);
    t.blocked='stock';
    return;
  }
  hold(origin,bundle);
  startOutward(s,t,origin,bundle);
}

export function travelEvent(s,event){
  if(event.kind!=='travel'||event.priority!==0||event.at!==s.clock.now)return;
  const t=s.trips.find(t=>t.id===event.data);
  if(!t||t.eventId!==event.id||t.eta!==event.at)return;

  switch(t.phase){
    case 'outbound':
      arrive(s,t);
      break;
    case 'returning':
      returnHome(s,t);
      break;
    case 'waiting':
      repeatTrip(s,t);
      break;
    case 'arrived':
      nextPhase(s,t,'recognition',6);
      break;
    case 'recognition':
      finish(t,'camp');
      break;
  }
}

export function build(s){
  for(const t of s.trips){
    if(t.phase==='camp'){
      t.phase='building';
      continue;
    }
    if(t.phase!=='building')continue;
    const camp=location(s,t.to);
    let work=free(camp,'people')*8;
    const remainingWood=t.woodRequired-t.woodBuilt;
    if(camp.terrain==='forest'&&work>=4&&free(camp,'wood')<remainingWood){
      give(camp,{wood:1});
      t.gathered++;
      work-=4;
    }

    const fundedHours=(t.woodBuilt+Math.min(free(camp,'wood'),remainingWood))*hoursPerWood;
    const nextWork=t.workDone+Math.min(work,t.workRequired-t.workDone,fundedHours-t.workDone);
    const usedWood=Math.ceil(nextWork/hoursPerWood);
    take(camp,{wood:usedWood-t.woodBuilt});
    const shortOfWood=nextWork-t.workDone<work;
    t.workDone=nextWork;
    t.woodBuilt=usedWood;
    if(nextWork===t.workRequired){
      camp.housing=t.people;
      camp.operational=true;
      finish(t,'operational');
    }else{
      t.blocked=shortOfWood?'wood':null;
    }
  }
}
