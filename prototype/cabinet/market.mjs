// Self-contained scenario for the experimental cabinet. No DOM, I/O or wall clock.
export const marketModel=(()=>{
  const bound=(x,min,max)=>Math.min(max,Math.max(min,x));
  const pct=(n,r)=>Math.floor(n*r/100);
  const sum=xs=>xs.reduce((a,b)=>a+b,0);
  const check=(ok,message)=>{if(!ok)throw Error(message)};
  const keys=['iron','aluminium','copper','fish','meat','chips'];
  const empty=()=>Object.fromEntries(keys.map(k=>[k,0]));
  const limits={copper:[0,20],publicShare:[0,100],price:[1,10]};
  // A row carries independent birth, affiliation and legal attributes.
  function census(autonomy){
    const home=autonomy?'España':'Dirau';
    const rows=[
      ['Local','Local','Local','birth',65000],
      ['Local','Plural','Mixta','birth',3400],
      ['Local','Francófona','Romance','foreign',600],
      ['Francia','Francófona','Romance','foreign',1700],
      ['Francia','Local','Local','naturalised',900],
      ['Marruecos','Arabófona','Semítica','foreign',1900],
      ['Marruecos','Amazige','Amazige','naturalised',900],
      ['Marruecos','Plural','Mixta','foreign',600],
      ['Alemania','Germanófona','Germánica','foreign',2400],
      ['Alemania','Local','Local','naturalised',1200]
    ].map(([origin,culture,family,citizenship,people])=>({origin,culture,family,citizenship,people,
      issuer:citizenship==='foreign'?null:home}));
    check(sum(rows.map(x=>x.people))===78600,'Censo inicial inconsistente');
    return rows;
  }
  function initial(autonomy){
    const partner=stock=>({stock:{...empty(),...stock},cash:40000});
    return {copper:8,price:5,publicShare:30,privatePrice:5,corruption:32,stocks:empty(),
      reserves:{alto:22000,bosque:6000,valle:10000},traders:20000,
      partners:{west:partner({copper:1200,fish:4000}),east:partner({meat:5000,iron:3000})},
      census:census(autonomy)};
  }
  function command(s,key,value){
    check(s.market&&Object.hasOwn(limits,key),'Orden de mercado no disponible');
    const [min,max]=limits[key];
    check(Number.isSafeInteger(value)&&value>=min&&value<=max,'Valor de mercado fuera de rango');
    s.market[key]=value;
  }
  function ironOffer(s,disrupted){
    const m=s.market;
    const available=m.stocks.iron+Math.min(m.reserves.alto,42)+Math.min(m.reserves.bosque,10);
    return {normal:Math.min(available,disrupted?15:100),
      emergency:s.foreign.east.war?0:m.partners.east.stock.iron};
  }
  function close(s,macro,wages){
    const m=s.market;
    const goods=Object.fromEntries(keys.map(k=>[k,{open:m.stocks[k],produced:0,imported:0,used:0,exported:0,waste:0,close:m.stocks[k],sources:[]}]));
    const partners=Object.fromEntries(Object.entries(m.partners).map(([id,p])=>[id,{
      name:s.foreign[id].name,open:{...p.stock},openCash:p.cash,blocked:s.foreign[id].war
    }]));
    const trades=[],openingFunds=m.traders;
    let freight=0;
    function produce(key,province,n){
      const row=goods[key];
      row.produced+=n;row.close+=n;row.sources.push({province,n});
    }
    function trade(key,id,inbound,requested,price,treasury=false){
      const p=m.partners[id],row=goods[key],mass=key==='chips'?2:1;
      if(partners[id].blocked)return 0;
      const funds=treasury?requested:Math.floor((inbound?m.traders:p.cash)/price);
      const quantity=Math.min(requested,Math.floor((80-freight)/mass),inbound?p.stock[key]:row.close,funds);
      if(!quantity)return 0;
      const amount=quantity*price,sign=inbound?1:-1;
      row[inbound?'imported':'exported']+=quantity;
      row.close+=quantity*sign;
      p.stock[key]-=quantity*sign;
      p.cash+=amount*sign;
      if(!treasury)m.traders-=amount*sign;
      freight+=quantity*mass;
      trades.push({key,partner:id,inbound,quantity,price,amount,mass:quantity*mass,treasury});
      return quantity;
    }
    // Domestic ore has its own truck constraint. A disrupted mine cannot export around it.
    const extraction=Math.max(0,macro.regular+(macro.disrupted?0:10)-goods.iron.open);
    const alto=Math.min(extraction,42,m.reserves.alto);
    const bosque=Math.min(extraction-alto,10,m.reserves.bosque);
    produce('iron','alto',alto);produce('iron','bosque',bosque);
    m.reserves.alto-=alto;m.reserves.bosque-=bosque;
    check(trade('iron','east',true,macro.alternative,2,true)===macro.alternative,'Pedido de hierro sin proveedor');
    goods.iron.used=macro.regular+macro.alternative;
    goods.iron.close-=goods.iron.used;
    const productivity=bound(Math.trunc((s.activity+s.education+35)/2),40,140);
    const aluminium=Math.min(m.reserves.valle,Math.max(0,20-goods.aluminium.open),pct(14,productivity));
    produce('aluminium','valle',aluminium);
    m.reserves.valle-=aluminium;
    const line=pct(10,productivity);
    trade('copper','west',true,Math.min(m.copper,Math.max(0,line-goods.copper.open),goods.aluminium.close),3);
    const batches=Math.min(line,goods.copper.close,goods.aluminium.close);
    for(const k of ['copper','aluminium']){
      goods[k].used=batches;goods[k].close-=batches;
    }
    produce('chips','ria',batches);
    const otherConsumption=pct(wages,45);
    const budget=pct(wages,15);
    const demand=bound(Math.round(60*s.council.population/78600),1,120);
    const fish=Math.floor(demand/2),meat=demand-fish;
    produce('fish','costa',pct(12,productivity));
    produce('meat','valle',pct(16,productivity));
    trade('fish','west',true,Math.max(0,fish-goods.fish.close),2);
    trade('meat','east',true,Math.max(0,meat-goods.meat.close),2);
    trade('chips','east',false,12,8);
    if(!macro.disrupted)trade('iron','west',false,10,2);
    trade('aluminium','west',false,6,2);
    const supply=goods.fish.close+goods.meat.close;
    const privatePrice=m.privatePrice;
    const publicCapacity=pct(supply,m.publicShare);
    const privateCapacity=supply-publicCapacity;
    // Limited distribution capacity, then consumers substitute when one seller runs out.
    const appeal=m.publicShare*privatePrice;
    const share=appeal/(appeal+(100-m.publicShare)*m.price);
    let publicUnits=Math.min(publicCapacity,Math.round(demand*share),Math.floor(budget*share/m.price));
    let privateUnits=Math.min(privateCapacity,demand-publicUnits,Math.floor((budget-publicUnits*m.price)/privatePrice));
    publicUnits=Math.min(publicCapacity,demand-privateUnits,Math.floor((budget-privateUnits*privatePrice)/m.price));
    const sold=publicUnits+privateUnits;
    goods.fish.used=supply?Math.round(sold*goods.fish.close/supply):0;
    goods.meat.used=sold-goods.fish.used;
    for(const k of ['fish','meat']){
      const row=goods[k];
      row.waste=row.close-row.used;row.close=0;
    }
    const publicSales=publicUnits*m.price,privateSales=privateUnits*privatePrice;
    const gross=publicSales+privateSales;
    const unitCost=bound(Math.ceil(300/productivity),2,8);
    const publicCost=publicCapacity*unitCost;
    const hiddenRate=bound(Math.floor(m.corruption*.6+s.rates.consumption/4),0,90);
    const hidden=pct(privateSales,hiddenRate),declared=privateSales-hidden;
    const profit=Math.max(0,privateSales-privateCapacity*unitCost);
    const taxableProfit=privateSales?Math.floor(profit*declared/privateSales):0;
    const food={budget,demand,supply,sold,unmet:demand-sold,publicUnits,privateUnits,publicSales,
      publicCost,privateSales,hidden,hiddenRate,declared,gross,privatePrice,publicPrice:m.price,
      profit,taxableProfit,corruption:m.corruption,unitCost};
    m.privatePrice=bound(privatePrice+Math.sign(unitCost+2-privatePrice+(supply<demand?2:0)),2,10);
    for(const [key,row] of Object.entries(goods)){
      check(row.close>=0&&row.open+row.produced+row.imported===row.used+row.exported+row.waste+row.close,'Descuadre físico · '+key);
      m.stocks[key]=row.close;
    }
    for(const [id,p] of Object.entries(m.partners)){
      partners[id].stock={...p.stock};partners[id].closeCash=p.cash;
    }
    const impact=Math.trunc((batches-8)/2)-Math.ceil(food.unmet/4);
    return {goods,partners,trades,freight,food,productivity,otherConsumption,openingFunds,
      closingFunds:m.traders,impact,capacity:line};
  }
  function finish(s,paid,m){
    const market=s.market;
    market.corruption=bound(market.corruption+2-Math.floor(paid.inspection/5)+(s.backlog.length?2:0),0,100);
    m.nextCorruption=market.corruption;
    const {births,deaths,population}=m.demography;
    const rows=market.census,total=sum(rows.map(x=>x.people));
    const losses=rows.map((r,i)=>({i,count:Math.floor(deaths*r.people/total),rest:(deaths*r.people)%total}));
    const remainder=deaths-sum(losses.map(x=>x.count));
    losses.sort((a,b)=>b.rest-a.rest).forEach(({i,count},rank)=>rows[i].people-=count+(rank<remainder?1:0));
    const issuer=s.scenario==='republic'?'Dirau':s.independent?'Euskadi':'España';
    let newborn=rows.find(x=>x.origin==='Local'&&x.citizenship==='birth'&&x.issuer===issuer);
    if(!newborn){newborn={...rows[0],issuer,people:0};rows.push(newborn)}
    newborn.people+=births;
    check(sum(rows.map(r=>r.people))===population,'Descuadre demográfico');
    m.census=rows.map(r=>({...r}));
  }
  function demographics(s,filter='origin',months=1){
    check(s.market&&['origin','culture','family','citizenship'].includes(filter),'Filtro no disponible');
    check(Number.isInteger(months)&&months>0&&months<=10000,'Periodo no válido');
    const issuer=s.scenario==='republic'?'Dirau':s.independent?'Euskadi':'España';
    const before=s.reports[s.month-months-1]?.market.census??census(s.scenario==='autonomy');
    const aggregate=rows=>{
      const result=new Map();
      for(const row of rows){
        const key=filter==='citizenship'&&row.issuer!==issuer?'foreign':row[filter];
        result.set(key,(result.get(key)??0)+row.people);
      }
      return result;
    };
    const now=aggregate(s.market.census),past=aggregate(before);
    const rows=[...new Set([...now.keys(),...past.keys()])].map(key=>{
      const people=now.get(key)??0;
      return {key,people,delta:people-(past.get(key)??0)};
    });
    return {issuer,rows,months:Math.min(months,s.month),people:sum([...now.values()]),previous:sum([...past.values()])};
  }
  return {initial,command,ironOffer,close,finish,demographics};
})();
