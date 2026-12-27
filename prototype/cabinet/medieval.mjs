import {civilTime,checkHours} from './clock.mjs';
// Independent laboratory. The browser and headless tests use the same transitions.
export const ports=(()=>{
  const names={
    grain:'Trigo',flour:'Harina',bran:'Salvado',water:'Agua',bread:'Pan',veg:'Hortalizas',
    fish:'Pescado',brine:'Salmuera',salt:'Sal',cured:'Salazón',eggs:'Huevos',meat:'Carne',
    wood:'Madera',coal:'Carbón vegetal',ore:'Mineral',iron:'Hierro',stone:'Piedra',
    walls:'Obra de fábrica',boat:'Barcas'
  };
  const price={grain:2,flour:4,bran:1,water:0,bread:5,veg:2,fish:3,brine:0,salt:2,cured:6,
    eggs:1,meat:7,wood:1,coal:7,ore:2,iron:54,stone:1,walls:3,boat:3600};
  const sum=xs=>xs.reduce((a,b)=>a+b,0);
  const keys=Object.keys(names);
  const map=fn=>Object.fromEntries(keys.map(k=>[k,fn(k)]));
  const check=(ok,message)=>{if(!ok)throw Error(message)};
  const groups={
    inland:{title:'Interior · jornaleros',units:12,rate:130,own:['veg','eggs']},
    coast:{title:'Costa · familias pesqueras',units:8,rate:150,own:['fish']},
    city:{title:'Villas · artesanos y extracción',units:26,rate:110,own:[]}
  };
  const totalUnits=sum(Object.values(groups).map(g=>g.units));
  const needs={bread:1000,veg:350,fish:300,meat:75,eggs:850};
  // kcal and grams of protein per kg (per piece for eggs).
  const nutrients={bread:[2500,80],veg:[300,15],fish:[1000,180],cured:[1500,250],meat:[2000,180],eggs:[70,6]};
  function feed(households,stock,days,cash,change,pay){
    // Cumulative rounding assigns every indivisible unit exactly once.
    const available={...stock};
    let offset=0;
    for(const [id,h] of Object.entries(households)){
      const {units,own}=groups[id];
      const share=n=>Math.floor(n*(offset+units)/totalUnits)-Math.floor(n*offset/totalUnits);
      const target={kcal:units*days*2100,protein:units*days*50};
      const eaten={},home={},bought={},actual={kcal:0,protein:0},free={...actual};
      let spent=0;
      for(const k of ['bread','fish','cured','eggs','veg','meat']){
        const quota=k==='cured'?share(needs.fish)-Math.min(share(available.fish),share(needs.fish)):share(needs[k]);
        const offer=Math.min(quota,share(available[k]));
        home[k]=own.includes(k)?offer:0;
        bought[k]=Math.min(offer-home[k],Math.floor((cash[id]-spent)/price[k]));
        spent+=bought[k]*price[k];
        eaten[k]=home[k]+bought[k];
        change(k,'eaten',eaten[k]);
        const [energy,protein]=nutrients[k];
        actual.kcal+=energy*eaten[k];actual.protein+=protein*eaten[k];
        free.kcal+=energy*offer;free.protein+=protein*offer;
      }
      pay(id,'village',spent,'Cesta familiar');
      const supply={},income={};
      for(const k of Object.keys(target)){
        supply[k]=Math.max(0,target[k]-free[k]);
        income[k]=Math.max(0,target[k]-actual[k])-supply[k];
      }
      Object.assign(h,{target,actual,supply,income,eaten,home,bought,spent});
      offset+=units;
    }
  }
  function start(){
    const stock=map(()=>0),foreign=map(()=>0);
    Object.assign(stock,{grain:6000,salt:130,bran:300});
    Object.assign(foreign,{grain:90000,wood:36000,ore:3600});
    return {orePlan:60,month:0,offset:0,stock,foreign,granary:0,sown:1500,cash:{crown:6000,village:40500,inland:200,coast:1300,city:3000,yard:3000,outside:600000},
      debt:0,share:0,idle:0,forest:1200000,mine:100000,quarry:180000};
  }
  const defaults={mixed:false,land:true,sea:true,imports:true,badHarvest:false,relief:false,tax:10,release:false,aid:'none',route:true,stop:'',preserve:40};
  function validate(policy){
    const p={...defaults,...policy};
    check(Object.keys(policy).every(k=>Object.hasOwn(defaults,k))&&
      ['none','loan','grant','stake'].includes(p.aid)&&(p.stop===''||keys.includes(p.stop))&&
      [p.mixed,p.land,p.sea,p.imports,p.badHarvest,p.relief].every(x=>typeof x==='boolean')&&typeof p.route==='boolean'&&typeof p.release==='boolean'&&
      Number.isInteger(p.tax)&&p.tax>=0&&p.tax<=40&&Number.isInteger(p.preserve)&&p.preserve>=0&&p.preserve<=100,'Política no válida');
    return p;
  }
  function time(s){
    return civilTime(1450+Math.floor(s.month/12),s.month%12+1,s.offset);
  }
  function elapse(input,hours,policy={}){
    checkHours(hours);
    validate(policy);
    let state=structuredClone(input);
    const reports=[];
    while(hours>=time(state).remaining){
      hours-=time(state).remaining;
      const report=step(state,policy);
      reports.push(report);
      state=structuredClone(report.state);
    }
    state.offset+=hours;
    return {state,reports};
  }
  function step(input,policy={}){
    const p=validate(policy);
    const s=structuredClone(input),month=s.month++%12+1;
    s.offset=0;
    const stock=s.stock,rows=[],payments=[],cash=s.cash;
    const households=Object.fromEntries(Object.entries(groups).map(([id,g])=>
      [id,{title:g.title,units:g.units,open:cash[id],wage:0,jobs:0,relief:0}]));
    const goods=map(k=>({open:stock[k],made:0,bought:0,released:0,used:0,eaten:0,waste:0,tax:0,sold:0}));
    function change(k,field,n){
      goods[k][field]+=n;
      stock[k]+=n*(['made','bought','released'].includes(field)?1:-1);
      check(Number.isSafeInteger(stock[k])&&stock[k]>=0,'Inventario inválido '+k);
    }
    function pay(from,to,n,label){
      if(!n)return;
      check(Number.isSafeInteger(n)&&n>0&&n<=cash[from],'Caja insuficiente');
      cash[from]-=n;cash[to]+=n;
      payments.push({from,to,n,label});
    }
    function buy(k,n,payer,unit){
      check(p.route&&s.foreign[k]>=n,'Proveedor sin existencias');
      pay(payer,'outside',n*unit,k==='ore'?'Mineral de hierro':k==='wood'?'Roble de Sakana':'Trigo de Castilla');
      s.foreign[k]-=n;change(k,'bought',n);
    }
    function work(key,title,sector,area,slots,capacity,plan,inputs={},extra={}){
      const group=sector===farm?'inland':sector===sea?'coast':'city';
      const payer=key==='boat'?'yard':'village';
      const rate=key==='boat'?60:groups[group].rate;
      const funded=slots?Math.floor(Math.floor(cash[payer]/rate)*capacity/slots):capacity;
      const possible=Object.entries(inputs).map(([k,n])=>Math.floor(stock[k]/n));
      const batches=p.stop===key?0:Math.min(capacity,funded,plan,...possible);
      const jobs=Math.ceil(slots*batches/capacity);
      const wage=jobs*rate;
      pay(payer,group,wage,'Salarios · '+title);
      households[group].jobs+=jobs;
      households[group].wage+=wage;
      const outputs=typeof extra==='number'?{[key]:extra}:extra;
      let value=0;
      for(const [k,n] of Object.entries(inputs)){
        change(k,'used',n*batches);value-=price[k]*n*batches;
      }
      for(const [k,n] of Object.entries(outputs)){
        change(k,'made',n*batches);value+=price[k]*n*batches;
      }
      const row={key,title,sector,area,jobs,slots,batches,inputs,outputs,value,group,wage,margin:value-wage,tax:0,exports:0};
      rows.push(row);
      return row;
    }
    const farm='Campo',sea='Costa',craft='Talleres',land='Extracción';
    const summer=month>=6&&month<=9;
    const sow=month===11;
    if(sow&&p.stop!=='grain'&&p.imports&&p.route&&stock.grain<1500)
      buy('grain',Math.min(1500-stock.grain,s.foreign.grain,Math.floor(cash.village/2)),'village',2);
    const seed=sow?Math.min(1500,stock.grain):0;
    const harvest=work('grain','Labradores',farm,'Llanada alavesa',16,sow?2400:9000,
      sow?seed:month===8?s.sown*(p.badHarvest?2:6):0,sow?{grain:1}:{},sow?{}:1);
    if(month===8)s.sown=0;
    if(sow)s.sown=harvest.batches;
    harvest.tax=Math.floor(goods.grain.made*p.tax/100);
    harvest.margin-=harvest.tax*price.grain;
    change('grain','tax',harvest.tax);s.granary+=harvest.tax;
    const release=p.release?Math.min(s.granary,Math.max(0,1000-stock.grain)):0;
    s.granary-=release;change('grain','released',release);
    if(p.imports&&p.route&&stock.grain<1000)buy('grain',Math.min(1000-stock.grain,s.foreign.grain,Math.floor(cash.village/2)),'village',2);
    work('flour','Molineros',craft,'Llanada alavesa',3,250,250,{grain:4},{flour:3,bran:1});
    work('water','Aguadores',craft,'Bilbao',1,500,500,{},1);
    work('veg','Hortelanos',farm,'Durangaldea',5,550,summer?550:month<4||month===12?130:330,{},1);
    work('fish','Pescadores',sea,'Bermeo',7,600,summer?600:month<3?140:360,{},1);
    work('brine','Manantiales',land,'Añana',0,10,summer?10:0,{},100);
    work('salt','Salineros',land,'Añana',4,10,10,{brine:100},21);
    work('cured','Salazoneros',sea,'Bermeo',4,80,Math.floor(stock.fish*p.preserve/500),{fish:5,salt:1},4);
    work('eggs','Avicultores',farm,'Durangaldea',3,100,100,{bran:1},10);
    work('meat','Ganaderos',farm,'Durangaldea',5,30,month===11?30:12,{bran:5},5);
    const timber=work('wood','Leñadores',land,'Encartaciones',9,3000,Math.min(s.forest,month<=3?1800:3000),{},1);
    s.forest-=timber.batches;
    work('bread','Panaderos',craft,'Bilbao',5,250,250,{flour:3,water:2,wood:1},4);
    work('coal','Carboneros',craft,'Encartaciones',5,240,240,{wood:5},1);
    const demand=Math.max(0,120-stock.ore);
    const target=p.mixed?Math.min(s.orePlan,demand):120;
    const ore=work('ore','Mineros',land,'Somorrostro',7,120,Math.min(s.mine,target),{},1);
    s.mine-=ore.batches;
    const cargo={land:0,sea:0};
    if(p.mixed){
      const available=Math.min(s.foreign.ore,Math.floor(cash.village/price.ore),
        p.route?40*(Number(p.land)+Number(p.sea)):0);
      const order=Math.min(available,demand-ore.batches);
      cargo.land=p.land?Math.min(40,order):0;
      cargo.sea=order-cargo.land;
      if(order)buy('ore',order,'village',price.ore);
      // Adjust next month's shifts, never create ore or exceed installed capacity.
      if(stock.ore<120)s.orePlan=Math.min(120,s.orePlan+15);
      else if(s.orePlan-15+available>=120)s.orePlan=Math.max(60,s.orePlan-15);
    }else s.orePlan=60;
    work('iron','Ferrones',craft,'Encartaciones',6,40,40,{ore:3,coal:6},1);
    const stone=work('stone','Canteros',land,'Durangaldea',4,400,s.quarry,{},1);
    s.quarry-=stone.batches;
    work('walls','Albañiles',craft,'Bilbao',5,40,40,{stone:10,wood:5},15);
    // The yard has an export order. Imported oak costs twice the local price.
    const shortage=Math.max(0,1000-stock.wood);
    const cost=1000+shortage+30*price.iron+6*60;
    const gap=Math.max(0,cost-cash.yard);
    const blocked=shortage>0&&(!p.route||s.foreign.wood<shortage);
    const ready=s.idle<3&&stock.iron>=30&&!blocked&&cash.outside>=price.boat&&p.stop!=='boat';
    let aid=0;
    if(ready&&gap>0&&p.aid!=='none'&&gap<=cash.crown&&
       !(p.aid==='stake'&&s.share>=100)&&!(p.aid==='loan'&&s.debt+gap>3000)){
      aid=gap;
      pay('crown','yard',aid,{grant:'Subvención',loan:'Préstamo',stake:'Ampliación de capital'}[p.aid]);
      if(p.aid==='loan')s.debt+=aid;
      if(p.aid==='stake')s.share=Math.min(100,s.share+Math.ceil(aid/50));
    }
    const build=ready&&cash.yard>=cost;
    if(build){
      if(shortage)buy('wood',shortage,'yard',2);
      pay('yard','village',cost-2*shortage-6*60,'Hierro y madera');
    }
    const yard=work('boat','Carpinteros de ribera','Naval','Bilbao',6,1,build?1:0,{wood:1000,iron:30},1);
    if(build){
      yard.value-=shortage;yard.margin-=shortage;
      change('boat','sold',1);s.foreign.boat++;
      yard.exports=price.boat;
      pay('outside','yard',yard.exports,'Venta de barca');
      const repay=Math.min(s.debt,Math.max(0,Math.floor(yard.margin/2)));
      s.debt-=repay;pay('yard','crown',repay,'Devolución del préstamo');
      pay('yard','crown',Math.floor(Math.max(0,yard.margin-repay)*s.share/100),'Dividendos');
      s.idle=0;
    }else s.idle=Math.min(3,s.idle+1);
    const reason=s.idle===3?'Cerrado':build?'Barca exportada':blocked?'Falta roble exterior':
      stock.iron<30?'Falta hierro':p.stop==='boat'?'Paro':cash.outside<price.boat?'Comprador sin fondos':'Falta financiación';
    if(p.relief){
      households.inland.relief=Math.min(500,cash.crown);
      pay('crown','inland',households.inland.relief,'Socorro');
    }
    const {days}=time(input);
    feed(households,stock,days,cash,change,pay);
    // Small export order after naval demand. No advance against future sales.
    const iron=rows.find(r=>r.key==='iron');
    const shipment=p.route?Math.min(stock.iron,20,Math.floor(cash.outside/price.iron)):0;
    iron.exports=shipment*price.iron;
    change('iron','sold',shipment);s.foreign.iron+=shipment;
    pay('outside','village',iron.exports,'Venta de hierro');
    // Repairs are discretionary. Preserve a small buffer after food purchases.
    for(const [id,h] of Object.entries(households)){
      const surplus=Math.max(0,cash[id]-h.units*100);
      h.repairs=Math.min(stock.walls,h.units*13,Math.floor(surplus/price.walls));
      h.repairCost=h.repairs*price.walls;
      change('walls','used',h.repairs);
      pay(id,'village',h.repairCost,'Reparaciones');
      h.end=cash[id];h.saving=h.end-h.open;
    }
    for(const k of ['bread','veg','fish','meat','eggs','water'])change(k,'waste',stock[k]);
    const ledger={...input.cash};
    for(const {from,to,n} of payments){ledger[from]-=n;ledger[to]+=n}
    for(const [id,n] of Object.entries(cash))
      check(Number.isSafeInteger(n)&&n>=0&&ledger[id]===n,'Descuadre de caja '+id);
    for(const k of keys){
      const g=goods[k];
      g.end=stock[k];
      check(g.open+g.made+g.bought+g.released===g.end+g.used+g.eaten+g.waste+g.sold+g.tax&&
        input.foreign[k]+g.sold-g.bought===s.foreign[k],'Descuadre de '+k);
    }
    check(input.granary+goods.grain.tax-goods.grain.released===s.granary,'Descuadre de granero');
    const totals=(list,k)=>sum(list.map(r=>r[k]));
    const sectors=[...new Set(rows.map(r=>r.sector))].map(sector=>{
      const list=rows.filter(r=>r.sector===sector);
      return {key:sector,title:sector,...Object.fromEntries(['jobs','slots','value','margin','tax','exports'].map(k=>[k,totals(list,k)]))};
    });
    return {cargo,state:s,month,goods,rows,sectors,days,households,needs:{...needs},payments,reason,gap,shortage,aid,
      jobs:totals(rows,'jobs'),capacity:totals(rows,'slots'),value:totals(rows,'value')};
  }
  function forecast(report,policy,skill){
    check(Number.isInteger(skill)&&skill>=0&&skill<=100,'Habilidad no válida');
    const next=step(report.state,policy);
    return Object.fromEntries([...next.rows,...next.sectors].map(r=>{
      const w=Math.ceil(r.slots*(100-skill)/200);
      const mid=w?Math.round(r.jobs/w)*w:r.jobs;
      return [r.key,{low:Math.max(0,mid-w),high:Math.min(r.slots,mid+w)}];
    }));
  }
  function compare(months=24,route=true){
    check(Number.isInteger(months)&&months>=24&&months<=1200&&typeof route==='boolean','Campaña no válida');
    return ['control','crisis','release','imports','relief'].map(mode=>{
      let state=start();
      const series=[];
      for(let i=1;i<=months;i++){
        const r=step(state,{badHarvest:mode!=='control'&&i===8,route:i<8||route,
          imports:i<8||mode==='imports',release:i>=8&&mode==='release',relief:i>=8&&mode==='relief'});
        state=r.state;
        const families=Object.values(r.households);
        series.push({month:i,jobs:r.jobs,grain:r.goods.grain.made,imports:r.goods.grain.bought,
          bread:r.goods.bread.eaten,produced:r.goods.bread.made,aid:r.households.inland.relief,
          supply:sum(families.map(h=>h.supply.kcal)),income:sum(families.map(h=>h.income.kcal))});
      }
      const totals=Object.fromEntries(['jobs','imports','bread','aid','supply','income'].map(k=>[k,sum(series.map(r=>r[k]))]));
      return {mode,series,totals,state};
    });
  }
  return {start,step,time,elapse,forecast,compare,names:{...names},defaults:{...defaults}};
})();
