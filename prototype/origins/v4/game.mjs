import {expand,simulateLocals,reports} from './world.mjs';
import {neighbors,observe,interpret,negotiate,decide,visible} from './contact.mjs';
import {clock,schedule,advance,next} from './clock.mjs';
import {town,free,give,take,hold,release} from './stock.mjs';
import {initLearning,lessons,assign,study} from './learning.mjs';
import {plan,reserve,depart,cancel,travelEvent,build} from './travel.mjs';
import {day,harvest,outlook} from './economy.mjs';

const goods=['people','food','wood','tools'];
function initial(rules){
  const home=initLearning(town(0,'Alba','meadow','home',50,56,150,40));
  const s={clock:clock(),towns:[home],trips:[],nextTrip:1,
    balance:{people:50,food:150,wood:40,tools:0}};
  schedule(s.clock,24,1,'day');
  schedule(s.clock,720,2,'harvest');
  if(rules>=2)neighbors(s);
  if(rules===3)expand(s);
  return s;
}

function check(s){
  const totals={people:0,food:0,wood:0,tools:0};
  for(const t of s.towns){
    for(const k of goods){
      if(!Number.isSafeInteger(t[k])||!Number.isSafeInteger(t.held[k])||t.held[k]<0||free(t,k)<0)
        throw Error('Saldo inválido en '+t.name);
      totals[k]+=t[k];
    }
  }
  for(const p of s.trips){
    if(p.cargo)for(const k of goods)totals[k]+=p.cargo[k];
    totals.wood+=p.woodBuilt-p.gathered;
  }
  for(const k of goods)if(totals[k]!==s.balance[k])
    throw Error('Descuadre de '+k+' en hora '+s.clock.now);
}

function workshop(s,t){
  const job=t.job;
  if(!job||!free(t,'people'))return 0;
  if(!job.work){
    const wood=job.item==='house'?8:2;
    if(free(t,'wood')<wood)return 0;
    take(t,{wood});
    s.balance.wood-=wood;
  }
  if(++job.work===job.required){
    if(job.item==='house')t.housing+=4;
    else{
      give(t,{tools:1});
      s.balance.tools++;
    }
    t.job=null;
  }
  return 1;
}

function daily(s){
  const ready=new Set(s.towns.filter(t=>t.operational));
  build(s);
  observe(s);
  for(const t of s.towns){
    let workers=0;
    if(ready.has(t)){
      const interpreter=interpret(s,t);
      hold(t,{people:interpreter});
      workers=free(t,'people')-workshop(s,t);
      release(t,{people:interpreter});
      const {wood,food}=t;
      // The artisan cannot also study during this shift.
      const busy=free(t,'people')-workers;
      hold(t,{people:busy});
      workers-=study(t);
      release(t,{people:busy});
      s.balance.wood-=wood-t.wood;
      s.balance.food-=food-t.food;
    }
    const result=day(t,workers);
    s.balance.food+=result.food-result.consumed;
    s.balance.wood+=result.wood;
    s.balance.people+=result.births;
    t.last=result;
  }
}

function resolve(s,event){
  if(event.kind==='travel'){
    travelEvent(s,event);
    for(const t of s.towns)initLearning(t);
  }else if(event.kind==='decision'){
    decide(s,event);
  }else if(event.kind==='day'){
    daily(s);
    simulateLocals(s,false);
    schedule(s.clock,24,1,'day');
  }else if(event.kind==='harvest'){
    simulateLocals(s,true);
    for(const t of s.towns)s.balance.food+=harvest(t).food;
    schedule(s.clock,720,2,'harvest');
  }else throw Error('Evento desconocido');
  check(s);
}

function apply(s,a){
  const t=s.towns.find(t=>t.id===a.id&&t.owner==='home'&&t.operational);
  switch(a.type){
    case 'advance':
    case 'next':{
      const h=a.type==='next'?next(s.clock):a.hours;
      if(s.clock.now+h>360000)throw Error('Fin del escenario');
      advance(s.clock,h,e=>resolve(s,e));
      break;
    }
    case 'expand':expand(s);break;
    case 'contact':negotiate(s,a.action);break;
    case 'plan':plan(s,a);break;
    case 'reserve':reserve(s,a.id);break;
    case 'depart':depart(s,a.id);break;
    case 'cancel':cancel(s,a.id);break;
    case 'assign':
      if(!t)throw Error('Sin escuela local');
      assign(t,a.node,a.people);
      break;
    case 'craft':
      if(!t||t.job||!['tool','house'].includes(a.item))throw Error('Taller no disponible');
      if(a.item==='tool'&&!lessons(t)[0].done)throw Error('Primero difunde Herramientas');
      t.job={item:a.item,work:0,required:a.item==='house'?4:1};
      break;
    default:throw Error('Orden desconocida');
  }
  check(s);
}

export function game(file){
  const saved=file===undefined?undefined:JSON.parse(file);
  const rules=file===undefined?3:saved?.rules??1;
  if(![1,2,3].includes(rules))throw Error('Reglas incompatibles');
  let state=initial(rules);
  const commands=[];
  function run(seq,command){
    if(!Number.isSafeInteger(seq)||seq<0||seq>commands.length)throw Error('Secuencia inválida');
    const a=JSON.parse(JSON.stringify(command));
    if(seq<commands.length){
      if(JSON.stringify(a)!==JSON.stringify(commands[seq]))throw Error('Conflicto de orden');
      return;
    }
    if(seq>=50000)throw Error('Límite de órdenes');
    const draft=structuredClone(state);
    apply(draft,a);
    state=draft;
    commands.push(a);
  }
  if(file!==undefined){
    if(saved?.version!==4||!Array.isArray(saved.commands)||saved.commands.length>50000)
      throw Error('Archivo incompatible');
    saved.commands.forEach((a,i)=>run(i,a));
    if(JSON.stringify(state)!==JSON.stringify(saved.state))throw Error('El archivo no coincide con la reproducción');
  }
  function view(){
    const {locals,...playable}=state;
    const snapshot=structuredClone(playable);
    if(locals)snapshot.reports=reports(state);
    visible(snapshot);
    for(const t of snapshot.towns){
      t.outlook=outlook(t);
      t.lessons=lessons(t);
    }
    return {...snapshot,seq:commands.length};
  }
  return {run,view,save:()=>JSON.stringify({version:4,...(rules>=2?{rules}:{}),commands,state})};
}
