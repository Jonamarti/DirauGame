// The same policies run against the public command API in Node and in the atlas.
const allRates=value=>['income','consumption','corporate'].map(key=>({type:'rates',key,value}));
const once=(type,key,value)=>month=>month===0?[{type,key,value}]:[];
export const policies={
  base:['Continuidad',()=>[]],
  flat:['Tres impuestos al 30 %',month=>month===0?allRates(30):[]],
  swing:['Alternar 0 % y 60 %',month=>allRates(month%2?60:0)],
  reverse:['Alternar 60 % y 0 %',month=>allRates(month%2?0:60)],
  election:['30 % y 0 % el mes electoral',month=>allRates(month%24===23?0:30)],
  zero:['Sociedades al 0 %',once('rates','corporate',0)],
  energy:['Energía 100 % pública',once('ownership','energy',100)],
  staffed:['Energía pública y plantilla',month=>month?[]:[
    {type:'ownership',key:'energy',value:100},{type:'budget',key:'wages',value:127}
  ]],
  private:['Sanidad privada',once('ownership','health',0)],
  trucks:['Seis camiones más',once('buy','trucks',6)],
  clinics:['Diez clínicas más',once('buy','clinics',10)],
  school:['Educación a 100 u',once('budget','education',100)],
  debt:['Préstamo de 99 u',month=>month?[]:[{type:'finance',value:99}]],
  shares:['Mantener 40 acciones',month=>month?[]:[{type:'stock',value:40}]],
  quote:['Operar con la previsión',(_,game)=>{
    const {price,cash,shares}=game.view();
    const next=game.preview().price;
    if(next===undefined)return [];
    const value=next>price?Math.min(500-shares,Math.floor(cash/price)):-shares;
    return value?[{type:'stock',value}]:[];
  }]
};

export function playPolicy(createGame,{scenario='republic',rules=2,seed=42,months=120,policy='base',shock='none',imports=0,education}={}){
  if(!Object.hasOwn(policies,policy)||!Number.isInteger(months)||months<1||months>120)throw Error('Ensayo inválido');
  const game=createGame(scenario,seed,rules,shock);
  const rows=[];
  let id=0, renewals=0, minCash=game.view().cash;
  const dispatch=order=>game.dispatch({...order,id:'trial-'+ ++id});
  if(education!==undefined){
    if(rules!==4||policy!=='base')throw Error('La comparación educativa requiere continuidad con reglas 4');
    dispatch({type:'budget',key:'education',value:education});
  }
  if(imports!==0)dispatch({type:'imports',value:imports});
  for(let m=0;m<months;m++){
    for(const order of policies[policy][1](m,game)){
      dispatch(order);
      minCash=Math.min(minCash,game.view().cash);
    }
    dispatch({type:'month'});
    const {last:r,lastElection,cash,debt,pending,financialWealth:wealth,support,activity,services,power}=game.view();
    if(r.openingBeforeOrders+r.capital+r.financing+r.cashFlow!==cash ||
       (rows.at(-1)?.debt??0)+r.financing!==debt ||
       (rows.at(-1)?.pending??0)+r.committed-r.executed!==pending)throw Error('Descuadre '+policy+' mes '+(m+1));
    if(lastElection?.month===m+1&&lastElection.outgoing===lastElection.incoming)renewals++;
    minCash=Math.min(minCash,cash);
    const stress=r.macro?{gap:r.macro.gap,jobless:r.macro.jobless/100,prices:r.macro.index/100,
      importsPaid:r.paid.imports,inflation:r.macro.inflation/100}:{};
    rows.push({cash,debt,pending,wealth,support,activity,services,power,...(r.care?{school:r.education,welfare:r.care.welfare,productivity:r.care.productivity,paidSchool:r.paid.education}:{}),...stress});
  }
  const {cash,debt,pending,wealth}=rows.at(-1);
  const mean=key=>rows.reduce((n,r)=>n+r[key],0)/months;
  const summary={scenario,rules,seed,months,policy,cash,minCash,debt,pending,wealth,renewals,
    support:mean('support'),activity:mean('activity'),services:mean('services'),power:mean('power'),
    arrearsMonths:rows.filter(r=>r.pending>0).length};
  if(rules>=3)Object.assign(summary,{shock,imports,prices:rows.at(-1).prices,
    peakJobless:Math.max(...rows.map(r=>r.jobless)),peakInflation:Math.max(...rows.map(r=>r.inflation)),
    totalGap:rows.reduce((n,r)=>n+r.gap,0),importsPaid:rows.reduce((n,r)=>n+r.importsPaid,0)});
  if(rules===4)Object.assign(summary,{school:mean('school'),welfare:mean('welfare'),education:education??null});
  return {summary,rows};
}

export function dominates(a,b){
  const gains=['wealth','support','activity','services','power'].map(k=>a[k]-b[k]);
  gains.push(b.arrearsMonths-a.arrearsMonths);
  return gains.every(x=>x>=0)&&gains.some(x=>x>0);
}
