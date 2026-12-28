import {civilTime,checkHours} from './clock.mjs';
import {marketModel} from './market.mjs';
// Cabinet v1. All inputs are serializable. Only the adapter reads a wall clock or UI.
const sum = values => values.reduce((a,b)=>a+b,0);
const total = object => sum(Object.values(object));
const clamp = (n,min=0,max=100) => Math.min(max,Math.max(min,n));
const pct = (n,rate) => Math.floor(n*rate/100);
const clone = value => JSON.parse(JSON.stringify(value));
function requireRule(value,message){
  if(!value)throw new Error(message);
}
function integer(value,max=100,min=0){
  requireRule(Number.isSafeInteger(value)&&value>=min&&value<=max,'Importe fuera de rango');
  return value;
}
function member(object,key){
  requireRule(typeof key==='string'&&Object.hasOwn(object,key),'Identificador desconocido');
  return object[key];
}
export function tax(base,rate,collection=90){
  const expected=pct(integer(base,1e10),integer(rate));
  const received=pct(expected,integer(collection));
  return {expected,received,gap:expected-received};
}

export function settle(opening,principal,arrears,income,due,limit){
  for(const n of [opening,principal,arrears,limit,...Object.values(income),...Object.values(due)])integer(n,1e10);
  const receipts=total(income), committed=total(due);
  const borrowed=clamp(arrears+committed-opening-receipts,0,Math.max(0,limit-principal));
  let cash=opening+receipts+borrowed;
  const paidBacklog=Math.min(cash,arrears);
  cash-=paidBacklog;
  const paid={};
  for(const [key,cost] of Object.entries(due)){
    paid[key]=Math.min(cost,cash);
    cash-=paid[key];
  }
  const executed=total(paid)+paidBacklog;
  const pending=arrears+committed-executed;
  requireRule(opening+receipts-executed+borrowed===cash,'Descuadre de caja');
  return {opening,income,due,paid,paidBacklog,receipts,committed,executed,borrowed,
    result:receipts-committed,cashFlow:receipts-executed,cash,debt:principal+borrowed,pending};
}

const sectors={
  health:{price:8,sales:80,cost:130},
  energy:{price:12,sales:240,cost:130},
  transport:{price:6,sales:100,cost:70}
};
const equipment={trucks:40,defense:75,clinics:100};
const budgets={pensions:110,wages:95,health:85,education:65,defense:55,borders:20,
  aid:10,industry:20,parties:5,sports:10};
// Capacity limits the contracts signed this month, even with a larger appropriation.
export function commitBudget(approved,capacity){
  return Object.fromEntries(Object.entries(approved).map(([key,amount])=>[key,
    Math.min(integer(amount,500),integer(member(capacity,key),500))]));
}
const capacity={inspection:100,firstChild:500,nextChild:500,pensions:250,wages:240,health:220,education:200,defense:300,borders:120,
  aid:100,industry:160,parties:50,sports:80};
const groups=['farm','industry','ports','trade','forest','retired','staff','defense'];
const relations=(name,power,trust,ally=false,guarantor=null)=>({
  name,power,trust,ally,guarantor,war:false,conflicts:0,backing:false,tribute:0,reserve:2000
});
const baseProvinces={
    alto:['Alto',12400,72,'Montaña'],bosque:['Bosque',8500,61,'Bosque interior'],
    ria:['Ría',21600,80,'Estuario'],valle:['Valle',16900,76,'Valle agrícola'],
    costa:['Costa',19200,68,'Litoral']
  };
const baseSurvey = {
    alto: [['forest','Sierra',40,36,32],['farm','Pastos',60,61,12]],
    bosque: [['forest','Monte',60,45,20],['works','Aserraderos',40,55,15]],
    ria: [['port','Puerto',40,65,10],['works','Industria',60,40,25]],
    valle: [['farm','Cultivos',80,70,5],['town','Mercado',20,50,15]],
    costa: [['town','Comercio',50,58,14],['port','Astilleros',50,46,22]]
  };

function poll(s){
  const survey=clone(baseSurvey),coverage={};
  const sector={forest:'forest',farm:'farm',works:'industry',port:'ports',town:'trade'};
  const common=Math.round((s.pressure.retired+s.pressure.staff+s.pressure.defense)/6);
  let yes=0,people=0;
  const sizes=regionSizes(s);
  for(const [key,areas] of Object.entries(survey)){
    const population=sizes.shift(),base=baseProvinces[key][2];
    coverage[key]=clamp(base+Math.round((s.services-70+s.education-65)/2));
    const counts=splitPopulation(population,areas.map(a=>a[2]));
    for(const row of areas){
      const [art,,weight,gov,reb]=row;
      row[3]=clamp(gov+Math.round(s.pressure[sector[art]]/2)+common,0,100-reb);
      const n=counts.shift();
      yes+=row[3]*n;
      people+=n;
    }
  }
  return {survey,coverage,support:Math.round(yes/people)};
}
export function serviceCoverage(supply,demand,limit){
  for(const n of [supply,demand,limit])integer(n,1000000);
  return demand?Math.floor(Math.min(limit,supply,demand)*100/demand):100;
}
const baselineCare={education:65,health:70,security:75,pensions:88};
const exposure={industry:1,farm:2,forest:3,ports:1,trade:2,retired:3,staff:2,defense:1};
function deliver(previous,paid,health,prices){
  const delivered={...previous.queued};
  const queued={
    education:serviceCoverage(paid.education,100,90),
    health:serviceCoverage(health,100,100),
    security:serviceCoverage(paid.defense+paid.borders,100,95),
    pensions:serviceCoverage(Math.floor(paid.pensions*10000/prices),125,125)
  };
  return {delivered,queued,welfare:Math.round(total(delivered)/4),
    productivity:Math.trunc((previous.delivered.education-65)/6)};
}

function tribalNeighbors(){
  const tribe=(name,power,trust,sites)=>({
    ...relations(name,power,trust),sites,control:1,march:false,truceUntil:0
  });
  return {
    west:tribe('Ardan',78,35,['Faro','Canal','Peñón']),
    east:tribe('Lume',38,45,['Vado','Vega','Robledal']),
    union:tribe('Nara',58,55,['Collado','Nevero','Cumbre'])
  };
}
function ceasefire(other,month){
  other.war=false;
  other.march=false;
  other.truceUntil=month+3;
}
// Resolve all fronts from the same paid ledger. A newly won position can
// only influence the next close. Positions do not transfer civilian titles.
function resolveFronts(s,paid,due,protection,iron){
  const fronts=Object.entries(s.foreign).filter(([,o])=>o.war);
  const supplied=iron>=10*fronts.length&&paid.conflict===due.conflict;
  const battles=[];
  for(const [key,o] of fronts){
    const before=o.control,attack=o.march;
    const shared=Math.floor((s.power+protection)/fronts.length);
    const force=Math.max(0,shared+(attack?0:10)-(supplied?0:20));
    const resistance=o.power+Math.max(0,before-1)*8;
    const delta=force<resistance?-1:attack&&supplied&&force>resistance?1:0;
    o.control=clamp(before+delta,0,3);
    o.march=false;
    const ended=(delta<0&&o.control===0)||o.control===3;
    battles.push({key,before,after:o.control,force,resistance,supplied,attack,ended});
    if(ended){
      ceasefire(o,s.month+1);
      record(s,delta>0?'victory':'retreat',key,o.control);
    }
  }
  return battles;
}

function initial(scenario,seed,rules,shock){
  const autonomy=scenario==='autonomy';
  requireRule(autonomy||scenario==='republic'||(scenario==='tribes'&&rules===7),'Escenario desconocido');
  return {
    ...(rules===7?{market:marketModel.initial(autonomy)}:{}),
    ...(rules>=6?{council:newCouncil()}:{}),
    ...(rules>=5?{politics:newPolitics()}:{}),
    ...(rules>=4?{care:{queued:{...baselineCare},delivered:{...baselineCare},welfare:75,productivity:0}}:{}),
    ...(rules>=3?{shock,imports:0,macro:{jobless:600,employment:37600,inflation:0,index:10000}}:{}),
    scenario,seed,rules,interestCarry:0,potential:100,hour:0,weekHour:0,week:0,month:0,year:2028,day:1,period:1,term:1,government:'Unión',
    cash:1500,debt:0,backlog:[],activity:100,price:25,shares:0,
    rates:{income:18,consumption:10,corporate:20},budget:{...budgets,...(rules>=6?{firstChild:0,nextChild:0}:{}),...(rules===7?{inspection:10}:{})},
    ownership:{health:75,energy:50,transport:25},assets:{trucks:4,defense:0,clinics:0},
    power:54,services:70,education:65,iron:40,independent:!autonomy,
    foreign:scenario==='tribes'?tribalNeighbors():autonomy?{parent:relations('España',100,40),west:relations('Francia',85,55,false,'union'),
      union:relations('Unión Europea',120,55,true),east:relations('Lume',30,20)}:
      {west:relations('Oria',85,55,false,'union'),east:relations('Lume',30,20),union:relations('Liga del Norte',90,45,true)},
    pressure:Object.fromEntries(groups.map(k=>[k,0])),support:54,
    history:[],reports:[],trades:[],lastElection:null
  };
}
const backlogTotal=s=>sum(s.backlog.map(x=>x.amount));
const record=(s,action,key,value=0)=>s.history.push({week:s.week,month:s.month,action,key,value});
function move(s,kind,key,value){
  requireRule(s.cash+value>=0,'Caja insuficiente');
  s.cash+=value;
  s.trades.push({week:s.week,month:s.month,kind,key,value,cash:s.cash});
}
function negotiate(s,{action,key,value}){
  const other=member(s.foreign,key);
  const trust=n=>other.trust=clamp(other.trust+n,-100);
  if(s.scenario==='tribes'&&action==='march'){
    requireRule(other.war&&!other.march,'Se necesita un frente en guerra sin orden pendiente');
    other.march=true;
    record(s,action,key);
    return;
  }
  if(other.war)requireRule(action==='peace','Se requiere un acuerdo de paz');
  switch(action){
    case 'talk':
      requireRule(other.trust<100,'Relación al máximo');
      move(s,'mission',key,-25);
      trust(10);
      break;
    case 'alliance':
      requireRule(!other.ally&&other.trust>=65&&!other.tribute,'Requiere relación 65 y ausencia de pacto tributario');
      other.ally=true; trust(5); break;
    case 'support':
      requireRule(!s.independent&&key!=='parent'&&other.trust>=65&&!other.backing,'Se necesita un socio exterior con relación 65');
      other.backing=true; break;
    case 'independence':{
      const backing=Object.values(s.foreign).filter(x=>x.backing&&!x.war).length;
      requireRule(!s.independent&&key==='parent'&&other.trust>=60&&backing>=2&&s.support>=50&&!backlogTotal(s),
        'Exige acuerdo con España (60), dos avales, apoyo 50 y pagos al día');
      s.independent=true;
      trust(-10);
      break;
    }
    case 'protect':
    case 'demand':{
      integer(value,50,1);
      requireRule(!other.tribute&&!other.ally&&!(key==='parent'&&!s.independent),'Existe un pacto o vínculo incompatible');
      if(action==='protect'){
        requireRule(other.power>s.power&&other.trust>=20&&value>=10,'El protector debe superar tu fuerza, tener relación 20 y recibir al menos 10');
        other.tribute=-value;
      }else{
        requireRule(s.power>other.power&&!other.guarantor&&value<=s.power-other.power,
          'Potencia insuficiente, cuantía excesiva o apoyo exterior');
        other.tribute=value; trust(-15);
      }
      break;
    }
    case 'cancel':
      requireRule(other.tribute||other.ally||other.backing,'Sin pacto vigente');
      other.tribute=0; other.ally=false; other.backing=false; trust(-15); break;
    case 'war':
      if(s.scenario==='tribes'){
        requireRule(s.month>=other.truceUntil,'Hay una tregua vigente');
        requireRule(other.control<3,'Ya controlas todos los pasos');
      }
      requireRule(!other.ally&&!other.tribute&&!(key==='parent'&&!s.independent),'Primero resuelve el vínculo vigente');
      other.war=true; other.backing=false; other.conflicts++; trust(-45); break;
    case 'peace':
      requireRule(other.war,'Ya existe paz');
      if(s.scenario==='tribes')ceasefire(other,s.month);
      else other.war=false;
      trust(10); break;
    default:throw Error('Propuesta desconocida');
  }
  record(s,action,key,other.tribute||other.trust);
}
function decide(s,c){
  const {type,key,value}=c;
  switch(type){
    case 'market':marketModel.command(s,key,value);break;
    case 'accept':{
      requireRule(!s.accepted?.[key],'Petición ya aprobada este mes');
      const order=proposal(s,key);
      const before=order.type==='buy'?s.assets.trucks:s.budget[order.key];
      requireRule(order.type==='buy'||order.value>before,'Límite alcanzado');
      decide(s,order);
      (s.accepted??={})[key]={...order,before,after:order.type==='buy'?before+1:order.value};
      break;
    }
    case 'appoint':{
      requireRule(s.council&&['society','finance'].includes(key),'Cartera no disponible');
      integer(value,advisers.length-1);
      requireRule(!Object.values(s.council.posts).includes(value),'Ya ocupa una cartera');
      s.council.posts[key]=value;
      break;
    }
    case 'promise':case 'campaign':politicalOrder(s,c);break;
    case 'budget':case 'rates':
      member(s[type],key);
      s[type][key]=integer(value,type==='budget'?500:60);
      break;
    case 'ownership':{
      const sector=member(sectors,key);
      requireRule(integer(value)%25===0,'Utiliza cuartos de capital');
      move(s,'capital',key,(s.ownership[key]-value)*sector.price);
      s.ownership[key]=value;
      break;
    }
    case 'buy':{
      const price=member(equipment,key);
      integer(value,100-s.assets[key],1);
      move(s,'purchase',key,-value*price);
      s.assets[key]+=value; break;
    }
    case 'imports':
      requireRule(s.rules>=3,'Requiere reglas de crisis');
      s.imports=integer(value);
      break;
    case 'stock':
      integer(value,500-s.shares,-s.shares);
      requireRule(value!==0,'Cantidad nula');
      move(s,'portfolio','shares',-value*s.price);
      s.shares+=value; break;
    case 'finance':
      integer(value,3000-s.debt,-s.debt);
      move(s,'financing','debt',value); s.debt+=value; break;
    case 'diplomacy':negotiate(s,c);break;
    case 'week':advance(s);return;
    case 'month':{
      const start=s.month;
      do{advance(s)}while(s.month===start);
      return;
    }
    default:throw Error('Orden desconocida');
  }
}
function cabinetTime(s){
  return civilTime(s.year,s.period,(s.day-1)*24+s.hour);
}
function advance(s,hours=168){
  while(hours){
    const {remaining}=cabinetTime(s);
    const n=Math.min(hours,remaining);
    s.weekHour+=n;
    s.week+=Math.floor(s.weekHour/168);
    s.weekHour%=168;
    hours-=n;
    s.day+=Math.floor((s.hour+n)/24);
    s.hour=(s.hour+n)%24;
    if(n===remaining){
      closeMonth(s);
      s.day=1;
      if(++s.period===13){s.year++;s.period=1}
    }
  }
}

// Points are differences from the initial survey. Cross-group effects always
// read last month's opinion so that iteration order cannot feed back immediately.
function society(s,paid){
  const edges=[];
  const power=s.council?influence(s,'democracy'):null;
  function link(from,to,points,reason){
    if(power&&from!=='state')points*=power[from].power/50;
    edges.push({from,to,points:Math.trunc(points)||0,reason});
  }
  const state=(to,points,reason)=>link('state',to,points,reason);
  for(const name of groups)state(name,(18-s.rates.income)/2+(10-s.rates.consumption)/2,'Presión fiscal');
  state('farm',(paid.borders-15)/5+(s.services-70)/4,'Fronteras y servicios');
  state('industry',(paid.industry-20)/3+(20-s.rates.corporate)/2,'Ayudas e impuesto empresarial');
  state('ports',(s.iron-40)/5,'Tráfico de hierro');
  state('trade',(s.activity-100)/3+paid.sports/5,'Actividad y deporte');
  state('forest',(s.education-65)/3+(s.services-70)/5,'Escuela y asistencia rural');
  if(s.rules>=3){
    state('industry',(600-s.macro.jobless)/80,'Empleo industrial');
    state('trade',(600-s.macro.jobless)/80,'Empleo de los hogares');
    s.macro.realPensions=Math.floor(paid.pensions*10000/s.macro.index);
  }
  if(s.council){
    const c=s.council,amount=s.macro.realPensions,delta=amount-c.pensionNorm;
    state('retired',Math.sign(delta)*18*Math.abs(delta)/(30+Math.abs(delta)),'Mejora de pensiones');
    state('retired',(s.services-70)/3+(Math.min(amount,125)-125)/5,'Pensiones y sanidad');
    c.pensionNorm+=Math.sign(delta)*Math.ceil(Math.abs(delta)/5);
    const aid=paid.firstChild+paid.nextChild;
    const impulse=aid-(c.aidNorm??0);
    state('trade',Math.min(6,aid/12),'Consumo familiar');
    state('staff',12*impulse/(30+Math.abs(impulse)),'Apoyo a hogares con menores');
    c.aidNorm=(c.aidNorm??0)+Math.sign(impulse)*Math.ceil(Math.abs(impulse)/5);
    const quality=(s.services-60)/10;
    state('trade',quality*Math.min(1,c.sales/12),'Calidad de servicios públicos a hogares');
  }else state('retired',((s.macro?.realPensions??paid.pensions)-125)/5+(s.services-70)/3,'Pensiones y sanidad');
  state('staff',(paid.wages-87)/4+(paid.parties-5)/10,'Empleo público y participación');
  state('defense',(paid.defense-63)/4+(paid.borders-20)/4,'Defensa y fronteras');
  link('ports','industry',s.pressure.ports/3,'Pedidos del puerto del mes anterior');
  link('industry','trade',s.pressure.industry/3,'Demanda industrial anterior');
  link('staff','retired',s.pressure.staff/4,'Confianza anterior en la Administración');
  link('trade','farm',s.pressure.trade/4,'Demanda comercial anterior');
  for(const name of groups){
    if(s.care)state(name,(s.care.welfare-75)*exposure[name]/2,'Bienestar de servicios');
    if(s.backlog.length)state(name,-12,'Atrasos');
    const score=sum(edges.filter(e=>e.to===name).map(e=>e.points));
    s.pressure[name]=clamp(score,-30,30);
  }
  s.support=poll(s).support;
  return edges;
}

// Fixed shock windows make comparisons independent of the market RNG.
function economy(s){
  const month=s.month+1;
  const disrupted=['supply','combined'].includes(s.shock)&&month>=4&&month<=9;
  const demandLoss=['demand','combined'].includes(s.shock)&&month>=7&&month<=12?22:0;
  const capacity=Math.min(100,s.assets.trucks*10);
  const offer=s.market?marketModel.ironOffer(s,disrupted):null;
  const regular=Math.min(capacity,offer?.normal??(disrupted?15:100));
  const freeCash=Math.max(0,s.cash-backlogTotal(s));
  const alternative=Math.min(s.imports,offer?.emergency??100,capacity-regular,Math.max(0,40-regular),Math.floor(freeCash/2));
  const gap=Math.max(0,40-regular-alternative);
  const previous=s.macro;
  // Half steps round towards the target so a one-point gap eventually closes.
  const approach=(current,target)=>target+Math.trunc((current-target)/2);
  const jobless=approach(previous.jobless,clamp(600+20*(100-s.activity)+10*gap+20*demandLoss,200,3000));
  const inflation=approach(previous.inflation,10*gap-4*demandLoss);
  const index=Math.round(previous.index*(10000+inflation)/10000);
  return {disrupted,demandLoss,capacity,regular,alternative,gap,jobless,employment:40000-jobless*4,
    inflation,index,priorEmployment:previous.employment};
}

function closeMonth(s){
  const income={},due={},companies={};
  let privateProfit=0;
  const macro=s.rules>=3?economy(s):null;
  const iron=macro?macro.regular+macro.alternative:Math.min(100,s.assets.trucks*10);
  for(const [key,{sales,cost}] of Object.entries(sectors)){
    const volume=key==='transport'?iron:s.activity;
    const gross=pct(sales,volume), share=s.ownership[key];
    income[key]=pct(gross,share);
    due[key+'Cost']=pct(cost,share);
    const profit=Math.max(0,gross-income[key]-(cost-due[key+'Cost']));
    privateProfit+=profit;
    companies[key]={gross,publicSales:income[key],publicCost:due[key+'Cost'],privateProfit:profit};
  }
  const fiscalEffect=s.rules===1?48-total(s.rates):Math.trunc((
    100*(18-s.rates.income)+65*(10-s.rates.consumption)+25*(20-s.rates.corporate)
  )/100);
  // A lowered rate can only stimulate the next period. A hike cannot tax
  // production that no longer takes place under the new rates.
  const taxableActivity=s.rules===1?s.activity:Math.min(s.activity,clamp(s.potential+fiscalEffect,30,160));
  const bases={income:20*taxableActivity,consumption:12*taxableActivity,corporate:3*taxableActivity+privateProfit};
  if(macro)bases.income=Math.floor(bases.income*macro.priorEmployment/37600);
  const market=s.market?marketModel.close(s,macro,bases.income):null;
  if(market){
    const food=market.food;
    bases.consumption=market.otherConsumption+food.publicSales+food.declared;
    bases.corporate+=food.taxableProfit;
    income.foodSales=food.publicSales;
    due.foodCost=food.publicCost;
  }
  const taxes={};
  for(const [key,base] of Object.entries(bases)){
    taxes[key]={base,...tax(base,s.rates[key])};
    income[key]=taxes[key].received;
  }
  income.dividends=Math.floor(s.shares*s.price/200);
  const council=s.council;
  const accrued=s.debt+s.interestCarry;
  const claims={...(macro?{imports:2*macro.alternative}:{}),interest:Math.floor(accrued/100)};
  if(s.rules>=2){
    s.interestCarry=accrued%100;
    claims.fleetCost=(s.assets.trucks-4)*20;
    claims.clinicCost=s.assets.clinics*4;
    claims.equipmentCost=s.assets.defense*2;
  }
  if(council){
    income.familySales=council.sales;
    claims.familyCost=council.cost;
    const cost=s.debt*council.rate+council.carry;
    claims.interest=Math.floor(cost/10000);
    council.carry=cost%10000;
    s.interestCarry=0;
  }
  if(!s.independent)claims.autonomy=40;
  const enemies=[];
  for(const [key,other] of Object.entries(s.foreign)){
    if(other.war)enemies.push(other);
    if(other.tribute>0){
      claims['guard:'+key]=5;
      const amount=Math.min(other.reserve,other.tribute);
      income['tribute:'+key]=amount;
      other.reserve-=amount;
      if(amount<other.tribute){
        other.tribute=0; record(s,'default',key,amount);
      }
    }
    if(other.tribute<0)claims['protection:'+key]=-other.tribute;
  }
  claims.conflict=enemies.length*60+enemies.filter(o=>o.march).length*30;
  const prior=backlogTotal(s);
  const commitments=commitBudget(s.budget,capacity);
  if(council){
    commitments.firstChild=Math.floor(council.first*s.budget.firstChild/100);
    commitments.nextChild=Math.floor(council.next*s.budget.nextChild/100);
  }
  let familyArrears=0;
  const r=settle(s.cash,s.debt,prior,income,{...claims,...due,...commitments},3000);
  let outstanding=r.paidBacklog;
  function transfer(key,amount){
    if(key==='firstChild'||key==='nextChild')familyArrears+=amount;
    if(key==='autonomy')s.foreign.parent.reserve+=amount;
    if(key.startsWith('protection:'))s.foreign[key.split(':')[1]].reserve+=amount;
  }
  for(const bill of s.backlog){
    const paid=Math.min(outstanding,bill.amount);
    transfer(bill.key,paid); bill.amount-=paid; outstanding-=paid;
  }
  s.backlog=s.backlog.filter(b=>b.amount>0);
  for(const [key,cost] of Object.entries(r.due)){
    const amount=r.paid[key];
    if(key!=='firstChild'&&key!=='nextChild')transfer(key,amount);
    if(cost>amount)s.backlog.push({month:s.month+1,key,amount:cost-amount});
  }
  requireRule(backlogTotal(s)===r.pending,'Descuadre de atrasos');
  const changes=s.trades.filter(x=>x.month===s.month);
  const opening=s.reports.at(-1)?.cash??1500;
  const missions=-sum(changes.filter(x=>x.kind==='mission').map(x=>x.value));
  // These missions were already paid from available cash when ordered.
  r.paid.missions=r.due.missions=missions;
  r.executed+=missions;
  r.committed+=missions;
  r.result-=missions;
  r.cashFlow-=missions;
  const capital=sum(changes.filter(x=>x.kind!=='financing'&&x.kind!=='mission').map(x=>x.value));
  const financing=sum(changes.filter(x=>x.kind==='financing').map(x=>x.value))+r.borrowed;
  requireRule(opening+capital+financing+r.cashFlow===r.cash,'Descuadre mensual');
  s.cash=r.cash; s.debt=r.debt;
  const paid=r.paid;
  s.power=clamp(30+Math.floor(paid.defense/3)+Math.floor(paid.borders/3)+s.assets.defense*4,0,500);
  let protection=0;
  for(const [key,other] of Object.entries(s.foreign)){
    if(paid['guard:'+key]!==undefined&&other.tribute>0&&(paid['guard:'+key]<5||s.power<=other.power)){
      other.tribute=0; record(s,'expired',key);
    }
    if(other.tribute<0&&paid['protection:'+key]<-other.tribute){
      other.tribute=0; other.trust=clamp(other.trust-20,-100);record(s,'default',key);
    }
    if(other.ally||other.tribute<0)protection+=Math.floor(other.power/3);
    if(!other.war&&paid.aid>=20)other.trust=clamp(other.trust+1,-100);
  }
  const guarantees=[...new Set(enemies.map(o=>o.guarantor).filter(Boolean))];
  const hostilePower=sum(enemies.map(o=>o.power))+sum(guarantees.map(key=>{
    const power=s.foreign[key];
    return power.war||power.ally||power.tribute<0?0:Math.floor(power.power/3);
  }));
  const damage=Math.max(0,hostilePower-s.power-protection);
  if(s.scenario==='tribes'){
    r.frontierEffect=sum(Object.values(s.foreign).map(o=>(o.control-1)*2));
    r.battles=resolveFronts(s,paid,r.due,protection,iron);
  }
  const load=total(s.ownership);
  const staffing=Math.floor(paid.wages*150/95);
  const shortage=s.rules>=2?Math.max(0,load-staffing):0;
  const administration={load,staffing,servicesLoss:Math.floor(shortage/5),activityLoss:Math.floor(shortage/10)};
  s.services=clamp(25+Math.floor((paid.health+paid.healthCost)/4)+s.assets.clinics*3-administration.servicesLoss);
  s.education=clamp(paid.education);
  if(macro){
    requireRule(paid.imports===claims.imports&&iron<=macro.capacity,'Descuadre de suministro');
    s.macro=macro;
  }
  if(s.care){
    s.care=deliver(s.care,paid,s.services,macro.index);
    s.services=s.care.delivered.health;
    s.education=s.care.delivered.education;
  }
  s.iron=iron;
  if(council){
    r.households=householdClose(s,paid.firstChild+paid.nextChild+familyArrears);
    if(market){
      const {population,births,deaths}=r.households;
      market.demography={population,births,deaths};
      marketModel.finish(s,paid,market);
      r.market=market;
    }
    for(const [role,id] of Object.entries(council.posts))council.training[id][role]+=advisers[id][5];
    council.credit=clamp(council.credit+(r.pending?-8:s.debt?1:0));
    council.rate=100+Math.floor(s.debt/30)+(80-council.credit)*3;
    council.investment=clamp(20-s.rates.corporate+Math.trunc((s.activity-100)/4),-30,20);
    council.firms=clamp(council.firms+council.investment-Math.trunc((council.firms-1000)/24),300,2000);
    for(const other of Object.values(s.foreign)){
      if(!other.war)other.trust=other.anchor+Math.trunc((other.trust-other.anchor)*.95);
    }
  }
  const edges=society(s,paid);
  if(council){
    for(const k of groups)council.confidence[k]=Math.round((5*council.confidence[k]+50+s.pressure[k])/6);
    council.legitimacy=clamp(Math.round((council.legitimacy*5+70-(r.pending?40:0))/6));
  }
  s.potential=100+(r.frontierEffect??0)+(market?.impact??0)+(council?Math.trunc((council.firms-1000)/40):0)+Math.trunc((iron-40)/4)+(s.care?.productivity??Math.trunc((s.education-65)/(s.rules===1?3:6)))
    +Math.trunc((s.services-70)/4)+Math.trunc((paid.industry-20)/5)
    -Math.floor(damage/3)-(r.pending?20:0)-administration.activityLoss-(macro?.demandLoss??0);
  s.activity=clamp(s.potential+fiscalEffect,30,160);
  s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;
  const drift=s.rules===1?Math.trunc((s.activity-100)/15):Math.trunc((s.activity/4-s.price)/6);
  s.price=clamp(s.price+(s.seed%7)-3+drift,2,200);
  delete s.accepted;
  s.month++;
  if(s.politics)evaluatePledge(s,paid);
  if(s.month%24===0){
    const outgoing=s.government;
    const support=s.rules===1?s.support:(sum(s.reports.slice(-23).map(r=>r.support))+s.support)/24;
    if(s.politics){
      s.lastElection=election(s,support);
      s.government=s.lastElection.incoming;
    }else{
      if(support<50)s.government=outgoing==='Unión'?'Pacto':'Unión';
      s.lastElection={month:s.month,outgoing,incoming:s.government,support};
    }
    s.term++;
  }
  s.reports.push({...r,...(s.care?{care:s.care}:{}),...(macro?{macro}:{}),month:s.month,year:s.year,period:s.period,openingBeforeOrders:opening,
    changes,capital,financing,taxes,taxableActivity,administration,fiscalEffect,interestCarry:s.interestCarry,companies,approved:{...s.budget},edges,pressure:{...s.pressure},
    support:s.support,services:s.services,education:s.education,activity:s.activity,protection,damage,
    iron,price:s.price});
}

// Canonical envelopes avoid treating reordered properties as a second purchase.
function canonical(c){
  requireRule(c&&Object.getPrototypeOf(c)===Object.prototype,'Orden inválida');
  requireRule(typeof c.id==='string'&&/^[a-zA-Z0-9_-]{1,60}$/.test(c.id),'ID inválido');
  const keys=['id','type'];
  if(c.type==='diplomacy')keys.push('action','key');
  else if(['budget','rates','ownership','buy','promise','campaign','accept','appoint','market'].includes(c.type))keys.push('key');
  if(!['week','month','diplomacy','campaign','accept'].includes(c.type)||(c.type==='diplomacy'&&['protect','demand'].includes(c.action)))keys.push('value');
  requireRule(Object.keys(c).length===keys.length&&keys.every(k=>Object.hasOwn(c,k)),'Campos inválidos');
  for(const key of keys)requireRule(key==='value'?Number.isSafeInteger(c[key]):typeof c[key]==='string','Tipo inválido');
  return Object.fromEntries(keys.map(k=>[k,c[k]]));
}
function fork(s){
  // Closed ledgers and history entries are append-only and never exposed by reference.
  const {reports,history,trades,...live}=s;
  return {...clone(live),reports:reports.slice(),history:history.slice(),trades:trades.slice()};
}
export function createGame(scenario='republic',seed=42,rules=2,shock='none'){
  requireRule(['none','supply','demand','combined'].includes(shock)&&(rules>=3||shock==='none'),'Crisis incompatible');
  let state=initial(scenario,integer(seed,0xffffffff),integer(rules,7,1),shock);
  if(state.council)for(const other of Object.values(state.foreign))other.anchor=other.trust;
  const log=new Map();
  // Unaddressed clock spans never share IDs with player decisions.
  let span=null;
  function elapse(hours){
    checkHours(hours);
    const extend=Math.min(hours,span?744-span.hours:0);
    requireRule(extend===hours||log.size<10000,'Límite del prototipo');
    const next=fork(state);
    advance(next,hours);
    state=next;
    if(extend)span.hours+=extend;
    if(extend<hours){
      span={hours:hours-extend};
      log.set(Symbol(),span);
    }
  }
  function dispatch(input){
    const c=canonical(input);
    if(log.has(c.id)){
      requireRule(JSON.stringify(log.get(c.id))===JSON.stringify(c),'Conflicto de ID');
      return 'duplicate';
    }
    requireRule(log.size<10000,'Límite del prototipo');
    const next=fork(state);
    decide(next,c);
    state=next;
    span=null;
    log.set(c.id,c);
    return 'accepted';
  }
  function forecast(next){
    decide(next,{type:'month'});
    const report=clone(next.reports.at(-1));
    if(rules>=2)delete report.price;
    return report;
  }
  const preview=()=>forecast(fork(state));
  function project(input){
    const c=canonical({...input,id:'preview'});
    requireRule(!['week','month'].includes(c.type),'Solo decisiones');
    const next=fork(state);
    decide(next,c);
    return forecast(next);
  }
  const save=()=>JSON.stringify({version:rules,scenario,seed,...(rules>=3?{shock}:{}),orders:[...log.values()]});
  return Object.freeze({dispatch,elapse,time:()=>cabinetTime(state),preview,project,save,
    demographics:(filter,months)=>marketModel.demographics(state,filter,months),
    constituencies:(model='democracy')=>{requireRule(state.council,'Requiere gabinete');return constituencies(state,model)},
    proposal:key=>proposal(state,key),influence:(model='democracy')=>influence(state,model),
    outlook:()=>{
      requireRule(state.council,'Requiere gabinete');
      const next=fork(state),{finance,society}=staffReport(state);
      for(let i=0;i<12;i++)decide(next,{type:'month'});
      return {population:band(next.council.population,society.error*6),cash:band(next.cash,finance.error*12),
        growth:band(next.council.population-state.council.population,society.error*6)};
    },
    advice:order=>{const r=preview();return advice(state,r,order?project(order):r)},
    census:(upcoming=false)=>populationView(upcoming?preview():state),report:index=>clone(state.reports[integer(index,state.month-1)]),read:()=>clone(state),
    view:()=>{const {reports,trades,...live}=state;return clone({...live,last:reports.at(-1)??null,
      trend:[{support:54,activity:100},...reports.slice(-12).map(({support,activity})=>({support,activity}))].slice(-Math.min(12,reports.length+1)),termSupport:state.month%24?sum(reports.slice(-(state.month%24)).map(r=>r.support))/(state.month%24):null,
      financialWealth:state.cash-state.debt-backlogTotal(state)+state.shares*state.price+
        sum(Object.entries(state.ownership).map(([key,share])=>share*sectors[key].price)),
      ...(state.politics?{politicalOptions:politicalOptions(state)}:{}),atlas:poll(state),operations:trades.filter(x=>x.month===state.month),pending:backlogTotal(state),orderCount:log.size})}});
}
export function restore(text){
  requireRule(typeof text==='string'&&text.length<=2000000,'Archivo inválido');
  const saved=JSON.parse(text);
  requireRule([1,2,3,4,5,6,7].includes(saved?.version)&&Array.isArray(saved.orders)&&saved.orders.length<=10000,'Versión o registro inválido');
  const game=createGame(saved.scenario,saved.seed,saved.version,saved.shock);
  for(const c of saved.orders){
    if(c&&Object.hasOwn(c,'hours'))game.elapse(c.hours);
    else requireRule(game.dispatch(c)==='accepted','Orden duplicada en guardado');
  }
  requireRule(game.save()===JSON.stringify(saved),'Registro modificado o incompleto');
  return game;
}

// #46. Pure read models, rebuilt from the same survey as the election.
export function countOverlap(people,a,b,both){
  integer(people,1e9);
  integer(a,people);integer(b,people);integer(both,Math.min(a,b));
  const union=a+b-both;
  requireRule(union<=people,'Solape imposible');
  return {onlyA:a-both,onlyB:b-both,both,neither:people-union,union};
}

function distribute(people,weights){
  const denominator=sum(weights);
  const counts=weights.map(w=>Math.floor(people*w/denominator));
  const order=weights.map((w,i)=>({i,rest:people*w%denominator})).sort((a,b)=>b.rest-a.rest);
  const remaining=people-sum(counts);
  for(let i=0;i<remaining;i++)counts[order[i].i]++;
  return counts;
}
export function splitPopulation(people,weights){
  integer(people,1e9);
  requireRule(Array.isArray(weights)&&weights.every(w=>Number.isInteger(w)&&w>=0&&w<=100)&&sum(weights)===100,'Pesos inválidos');
  return distribute(people,weights);
}

function populationView(s){
  const {survey}=poll(s);
  const sector={forest:'forest',farm:'farm',works:'industry',port:'ports',town:'trade'};
  const sizes=regionSizes(s);
  const areas=Object.entries(survey).flatMap(([province,zones])=>{
    const people=splitPopulation(sizes.shift(),zones.map(z=>z[2]));
    return zones.map(([art,zone,,support],i)=>({province,zone,sector:sector[art],support,people:people[i]}));
  });
  const active=s.macro&&distribute(40000,areas.map(z=>z.people));
  const unemployed=s.macro&&distribute(40000-s.macro.employment,areas.map((z,i)=>{
    const exposed=(z.sector==='industry'&&s.macro.gap>0)||(z.sector==='trade'&&s.macro.demandLoss>0);
    return active[i]*(exposed?2:1);
  }));
  const retiredCount=s.council?.retired??s.households?.retired;
  const pensioners=retiredCount===undefined?null:distribute(retiredCount,areas.map((z,i)=>z.people-active[i]));
  const rows=[];
  for(const [i,z] of areas.entries()){
    const add=(role,people)=>rows.push({...z,id:[z.province,z.sector,role].join('/'),role,people,
      groups:[z.sector,...(['retired','staff','defense'].includes(role)?[role]:[])]});
    if(!active){add('resident',z.people);continue}
    const idle=z.people-active[i],working=active[i]-unemployed[i];
    const retired=pensioners?.[i]??pct(idle,40),staff=pct(working,15),defense=pct(working,4);
    add('retired',retired);add('inactive',idle-retired);
    add('unemployed',unemployed[i]);add('staff',staff);add('defense',defense);
    add('local',working-staff-defense);
  }
  function summarize(part){
    const people=sum(part.map(r=>r.people));
    const support=people?Math.round(sum(part.map(r=>r.people*r.support))/people):null;
    const count=roles=>sum(part.filter(r=>roles.includes(r.role)).map(r=>r.people));
    const employed=active?count(['local','staff','defense']):null;
    const unemployed=active?count(['unemployed']):null;
    const workforce=active?employed+unemployed:null;
    return {people,support,employed,unemployed,active:workforce,rate:workforce?Math.round(10000*unemployed/workforce)/100:null};
  }
  const provinces=Object.fromEntries(Object.entries(baseProvinces).map(([id,[name]])=>
    [id,{name,...summarize(rows.filter(r=>r.province===id))}]));
  const memberships=Object.fromEntries(groups.map(id=>[id,summarize(rows.filter(r=>r.groups.includes(id)))]));
  return {...summarize(rows),rows,provinces,memberships};
}

function newPolitics(){
  return {parties:{
    'Unión':{id:'union',candidate:'Iria Sol',program:'Servicios y educación',trust:50},
    'Pacto':{id:'pacto',candidate:'Telmo Mar',program:'Empleo y alivio fiscal',trust:50}
  },pledges:[],elections:[],focus:null};
}
const campaignSectors=['industry','trade','ports','farm','forest'];
function politicalOrder(s,c){
  const p=s.politics;
  requireRule(p,'Requiere reglas de mandatos');
  if(c.type==='campaign'){
    requireRule(s.month%24>=18&&!p.focus,'Campaña cerrada o prioridad ya elegida');
    requireRule(campaignSectors.includes(c.key),'Sector desconocido');
    p.focus=c.key;
    return;
  }
  requireRule(s.month%24<18&&!p.pledges.some(x=>x.term===s.term),'Plazo cerrado o promesa ya registrada');
  requireRule(['education','defense'].includes(c.key),'Partida no admisible');
  const base=s.reports.at(-1)?.paid[c.key]??budgets[c.key];
  const target=integer(c.value,capacity[c.key]);
  requireRule(c.key==='education'?target>base:target<base,'El objetivo debe mejorar la referencia');
  p.pledges.push({id:c.id,author:s.government,term:s.term,key:c.key,target,base,due:s.month+3,status:'pendiente'});
}
export function verdict(p,actual){
  const sign=p.key==='education'?1:-1;
  return (actual-p.target)*sign>=0?'cumplida':(actual-p.base)*sign>0?'parcial':'incumplida';
}
function evaluatePledge(s,paid){
  const p=s.politics.pledges.at(-1);
  if(!p||p.status!=='pendiente'||p.due!==s.month)return;
  p.actual=paid[p.key];
  p.status=verdict(p,p.actual);
  const party=s.politics.parties[p.author];
  const after=clamp(party.trust+({cumplida:6,parcial:-2,incumplida:-8})[p.status]);
  p.change=after-party.trust;
  party.trust=after;
}
export function ballots(eligible,share){
  integer(eligible,1e9);integer(share);
  const turnout=Math.round(eligible*74/100),valid=Math.round(turnout*96/100);
  const incumbent=Math.round(valid*share/100);
  return {eligible,turnout,abstentions:eligible-turnout,invalid:turnout-valid,valid,incumbent,opposition:valid-incumbent};
}
function election(s,support){
  const p=s.politics,outgoing=s.government,challenger=outgoing==='Unión'?'Pacto':'Unión';
  const reputation=(p.parties[outgoing].trust-p.parties[challenger].trust)/4;
  const provinces={},totals=ballots(0,0);
  for(const row of populationView(s).rows){
    if(row.role==='inactive')continue;
    const boost=p.focus?(row.sector===p.focus?3:-1):0;
    const share=clamp(Math.round(.75*support+.25*row.support+reputation+boost));
    const votes=ballots(row.people,share);
    const local=provinces[row.province]??=ballots(0,0);
    for(const k of Object.keys(votes)){
      local[k]+=votes[k];
      totals[k]+=votes[k];
    }
  }
  const incoming=totals.incumbent>=totals.opposition?outgoing:challenger;
  const result={month:s.month,outgoing,challenger,incoming,support,reputation,focus:p.focus,totals,provinces};
  p.elections.push(result);
  p.focus=null;
  return result;
}

function politicalOptions(s){
  const elapsed=s.month%24;
  const open=elapsed>=18,targets=[];
  if(!open&&!s.politics.pledges.some(x=>x.term===s.term)){
    for(const key of ['education','defense']){
      const base=s.reports.at(-1)?.paid[key]??budgets[key];
      const min=key==='education'?base+1:0,max=key==='defense'?base-1:capacity[key];
      if(min<=max)targets.push({key,base,min,max,value:clamp(base+(key==='education'?20:-10),min,max)});
    }
  }
  return {open,targets,untilCampaign:Math.max(0,18-elapsed),remaining:24-elapsed,sectors:campaignSectors};
}

// #48 / #49: each row is a disjoint population, never a sum of memberships.
export function cohortMean(rows,field,group){
  const ids=new Set();
  let n=0,value=0;
  for(const row of rows){
    requireRule(!ids.has(row.id)&&new Set(row.groups).size===row.groups.length,'Cohorte duplicada');
    ids.add(row.id);
    integer(row.people,1e7);integer(row[field]);
    if(group===undefined||row.groups.includes(group)){
      n+=row.people;
      value+=row.people*row[field];
    }
  }
  return n?value/n:null;
}
const petitions={farm:'borders',industry:'industry',trade:'sports',retired:'pensions',staff:'wages',forest:'education',defense:'defense'};
function proposal(s,group){
  requireRule(groups.includes(group),'Grupo desconocido');
  const key=petitions[group];
  return key?{type:'budget',key,value:Math.min(500,s.budget[key]+20)}:{type:'buy',key:'trucks',value:1};
}
const advisers=[
  ['Ane Landa','Agricultora · aprendizaje rápido',8,16,0,3],
  ['Iker Díaz','Economista recién graduado',75,38,0,2],
  ['Mar Vega','Analista social · metódica',36,78,48,1],
  ['Luz Río','Demógrafa · 40 años de experiencia',50,97,480,1],
  ['Omar Vidal','Auditor · aprendizaje lento',94,28,240,0.5]
];
function newCouncil(){
  return {posts:{finance:1,society:2},training:advisers.map(()=>({finance:0,society:0})),
    pensionNorm:110,credit:80,rate:100,carry:0,firms:1000,investment:0,
    confidence:Object.fromEntries(groups.map(k=>[k,50])),legitimacy:60,
    population:78600,retired:15440,first:600,next:400,birthQueue:Array(9).fill(0),
    sales:0,cost:0};
}
function staffReport(s){
  const {posts,training}=s.council;
  const report={};
  for(const key of Object.keys(posts)){
    const index=posts[key];
    const candidates=advisers.map(([name,profile,finance,society,months,speed],id)=>{
      const knowledge=key==='finance'?finance:society;
      const experience=months+training[id][key];
      const skill=Math.round(knowledge*.6+40*experience/(experience+60));
      return {id,name,profile,knowledge,experience,speed,skill,error:Math.max(3,100-skill),assigned:Object.keys(posts).find(k=>posts[k]===id)};
    });
    report[key]={...candidates[index],candidates};
  }
  return report;
}
// Quantise the midpoint too, so averaging both endpoints cannot reveal the exact forecast.
function band(value,error){
  const width=Math.max(1,Math.ceil(error));
  const centre=Math.round(value/width)*width;
  return {low:centre-width,high:centre+width};
}
function advice(s,current,trial){
  requireRule(s.council,'Requiere gabinete');
  const {finance,society}=staffReport(s);
  const population=trial.households.population;
  return {finance,society,population:band(population,society.error*2),
    result:band(trial.result,finance.error),activity:band(trial.activity,finance.error/5),
    support:band(trial.support,society.error/8),
    effect:band(trial.cash-current.cash,finance.error/2),
    groups:Object.fromEntries(groups.map(k=>[k,band(trial.pressure[k]-current.pressure[k],society.error/12)]))};
}
function influence(s,model){
  const privilege=member({democracy:{},military:{defense:55,retired:-18,staff:8},
    oligarchy:{industry:46,trade:34,retired:-12},crown:{farm:30,defense:20,staff:10}},model);
  const members=populationView(s).memberships;
  return Object.fromEntries(groups.map(k=>{
    const people=members[k].people;
    const economy=({industry:21,trade:16,ports:14,farm:9,forest:5,staff:8,retired:3,defense:10})[k];
    const scale=model==='democracy'?46:23;
    const population=Math.round(scale*people/20000);
    const access=privilege[k]??0;
    const power=clamp(12+population+economy+access,5,100);
    return [k,{people,power,population,economy,access,satisfaction:clamp(50+s.pressure[k]),
      confidence:s.council?.confidence[k]??50}];
  }));
}
function householdClose(s,transfer){
  const c=s.council;
  const amounts=distribute(transfer,[45,35,20]);
  // Food is private. Health, energy and transport compete at the current public share.
  const baskets=[[40,20,20,15,5],[30,20,15,15,20],[20,15,10,15,40]];
  const rows=amounts.map((income,i)=>{
    const [food,health,energy,transport,savings]=distribute(income,baskets[i]);
    let publicSales=0;
    for(const [key,demand] of Object.entries({health,energy,transport})){
      const share=s.ownership[key];
      const quality=key==='health'?s.services:key==='transport'?clamp(s.iron*2):clamp(s.activity);
      const competitive=share*(50+quality);
      publicSales+=Math.floor(demand*competitive/(competitive+(100-share)*100));
    }
    return {income,food,health,energy,transport,publicSales,privateSales:income-publicSales-savings,savings};
  });
  const aggregate=k=>sum(rows.map(r=>r[k]));
  c.sales=aggregate('publicSales');
  c.cost=Math.ceil(c.sales*(125-Math.floor(s.services/2))/100);
  const realAid=Math.floor(transfer*10000/s.macro.index);
  const extra=c.birthQueue.shift();
  c.birthQueue.push(Math.floor(22*realAid/(50+realAid)));
  const births=clamp(65+extra+Math.trunc((s.activity-100)/6)-Math.trunc((s.macro.jobless-600)/100),15,110);
  const deaths=Math.min(c.population-50000,52+Math.trunc((70-s.services)/10));
  c.population+=births-deaths;
  c.retired=clamp(c.retired+58-deaths,0,c.population-40000);
  c.first+=Math.round(births*.6)-Math.round(c.first/16);
  c.next+=births-Math.round(births*.6)-Math.round(c.next/16);
  return {rows,transfer,publicSales:c.sales,cost:c.cost,privateSales:aggregate('privateSales'),
    savings:aggregate('savings'),births,deaths,population:c.population,retired:c.retired};
}
function regionSizes(s){
  const people=Object.values(baseProvinces).map(p=>p[1]);
  const population=s.council?.population??s.households?.population;
  return population?distribute(population,people):people;
}

// Secondary affiliations are a decomposition for display and never add voters.
const civicKeys=['workers','owners','pensioners','army','civil','students','green','regional'];
function constituencies(s,model){
  const c=populationView(s),weights=influence(s,model);
  const channel={workers:'industry',owners:'trade',pensioners:'retired',army:'defense',civil:'staff',students:'forest',green:'farm',regional:'ports'};
  const rows=[];
  for(const row of c.rows){
    const roles={unemployed:'workers',retired:'pensioners',defense:'army',staff:'civil',inactive:'students'};
    const owners=row.role==='local'?pct(row.people,12):0;
    for(const [role,n] of [[roles[row.role]??'workers',row.people-owners],['owners',owners]]){
      const size=distribute(n,[70,12,13,5]);
      for(const [i,tags] of [[],['green'],['regional'],['green','regional']].entries()){
        if(!size[i])continue;
        const key=channel[role];
        rows.push({id:row.id+'/'+role+'/'+i,people:size[i],groups:[role,...tags],support:row.support,
          satisfaction:weights[key].satisfaction,confidence:weights[key].confidence});
      }
    }
  }
  const metrics=Object.fromEntries(civicKeys.map(id=>{
    const people=sum(rows.filter(r=>r.groups.includes(id)).map(r=>r.people));
    const wealth=id==='owners'?32:id==='workers'?9:5;
    const bonus=({military:{army:54,civil:14},oligarchy:{owners:58},crown:{army:18,regional:22}})[model]?.[id]??0;
    const size=Math.round((model==='democracy'?58:25)*people/35000);
    return [id,{people,power:clamp(7+size+wealth+bonus),size,wealth,bonus,channel:channel[id],
      ...Object.fromEntries(['support','satisfaction','confidence'].map(k=>[k,Math.round(cohortMean(rows,k,id))]))}];
  }));
  return {people:c.people,groups:metrics,satisfaction:cohortMean(rows,'satisfaction'),confidence:cohortMean(rows,'confidence'),
    support:cohortMean(rows,'support'),legitimacy:s.council.legitimacy};
}
