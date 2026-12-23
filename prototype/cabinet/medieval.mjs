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
  function start(){
    const stock=map(()=>0),foreign=map(()=>0);
    Object.assign(stock,{grain:6000,salt:130,bran:300});
    Object.assign(foreign,{grain:90000,wood:36000});
    return {month:0,stock,foreign,granary:0,sown:1500,cash:{crown:6000,village:45000,yard:3000,outside:600000},
      debt:0,share:0,idle:0,forest:1200000,mine:100000,quarry:180000};
  }
  const defaults={tax:10,release:false,aid:'none',route:true,stop:'',preserve:40};
  function step(input,policy={}){
    const p={...defaults,...policy};
    check(Object.keys(policy).every(k=>Object.hasOwn(defaults,k))&&
      ['none','loan','grant','stake'].includes(p.aid)&&(!p.stop||keys.includes(p.stop))&&
      typeof p.route==='boolean'&&typeof p.release==='boolean'&&
      Number.isInteger(p.tax)&&p.tax>=0&&p.tax<=40&&Number.isInteger(p.preserve)&&p.preserve>=0&&p.preserve<=100,'Política no válida');
    const s=structuredClone(input),month=s.month++%12+1;
    const stock=s.stock,rows=[],payments=[],cash=s.cash;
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
      pay(payer,'outside',n*unit,k==='wood'?'Roble de Sakana':'Trigo de Castilla');
      s.foreign[k]-=n;change(k,'bought',n);
    }
    function work(key,title,sector,area,slots,capacity,plan,inputs={},extra={}){
      const possible=Object.entries(inputs).map(([k,n])=>Math.floor(stock[k]/n));
      const batches=p.stop===key?0:Math.min(capacity,plan,...possible);
      const jobs=Math.ceil(slots*batches/capacity);
      const outputs=typeof extra==='number'?{[key]:extra}:extra;
      let value=0;
      for(const [k,n] of Object.entries(inputs)){
        change(k,'used',n*batches);value-=price[k]*n*batches;
      }
      for(const [k,n] of Object.entries(outputs)){
        change(k,'made',n*batches);value+=price[k]*n*batches;
      }
      const row={key,title,sector,area,jobs,slots,batches,inputs,outputs,value,margin:value-jobs*60,tax:0,exports:0};
      rows.push(row);
      return row;
    }
    const farm='Campo',sea='Costa',craft='Talleres',land='Extracción';
    const summer=month>=6&&month<=9;
    const seed=month===11&&p.stop!=='grain'?Math.min(1500,stock.grain):0;
    const harvest=work('grain','Labradores',farm,'Llanada alavesa',16,9000,month===8?s.sown*6:0,{},1);
    if(month===8)s.sown=0;
    if(month===11){
      s.sown=seed;
      change('grain','used',seed);
      harvest.jobs=Math.ceil(seed/150);
      harvest.value=-seed*price.grain;
      harvest.margin=harvest.value-harvest.jobs*60;
    }
    harvest.tax=Math.floor(harvest.batches*p.tax/100);
    harvest.margin-=harvest.tax*price.grain;
    change('grain','tax',harvest.tax);s.granary+=harvest.tax;
    const release=p.release?Math.min(s.granary,Math.max(0,1000-stock.grain)):0;
    s.granary-=release;change('grain','released',release);
    if(p.route&&stock.grain<1000)buy('grain',Math.min(1000-stock.grain,s.foreign.grain,Math.floor(cash.village/2)),'village',2);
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
    const ore=work('ore','Mineros',land,'Somorrostro',7,120,s.mine,{},1);
    s.mine-=ore.batches;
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
      pay('yard','village',cost-2*shortage,'Hierro, madera y salarios');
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
    const needs={bread:1000,veg:350,fish:300,meat:75,eggs:850};
    for(const [k,n] of Object.entries(needs))change(k,'eaten',Math.min(n,stock[k]));
    change('cured','eaten',Math.min(stock.cured,needs.fish-goods.fish.eaten));
    for(const k of ['bread','veg','fish','meat','eggs','water'])change(k,'waste',stock[k]);
    for(const k of keys)goods[k].end=stock[k];
    const totals=(list,k)=>sum(list.map(r=>r[k]));
    const sectors=[...new Set(rows.map(r=>r.sector))].map(sector=>{
      const list=rows.filter(r=>r.sector===sector);
      return {key:sector,title:sector,...Object.fromEntries(['jobs','slots','value','margin','tax','exports'].map(k=>[k,totals(list,k)]))};
    });
    return {state:s,month,goods,rows,sectors,needs,payments,reason,gap,shortage,aid,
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
  return {start,step,forecast,names,defaults};
})();
