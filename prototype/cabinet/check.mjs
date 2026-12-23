import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,restore,tax,settle,commitBudget} from './engine.mjs';

test('LAB-001 and LAB-007: approval is not payment and financing is not income',()=>{
  const jan=cap=>settle(1000,0,0,{tax:200},commitBudget({health:cap},{health:150}),0);
  assert.equal(jan(300).cash,1050);
  assert.equal(jan(350).cash,1050);
  assert.equal(settle(jan(300).cash,0,0,{tax:70},{health:140},0).cash,980);
  for(const cost of [59,60,61,80]){
    const r=settle(20,0,0,{},{health:cost},40);
    assert.equal(r.borrowed,Math.min(cost-20,40));
    assert.equal(r.pending,Math.max(cost-60,0));
    assert.equal(r.result,-cost);
  }
  assert.deepEqual(tax(2000,10,90),{expected:200,received:180,gap:20});
  assert.equal(tax(19,10,90).received,0);
});

function play(scenario){
  const g=createGame(scenario);
  let index=0;
  const order=(type,key,value)=>g.dispatch({type,id:'c'+ ++index,...(key?{key}:{}),...(value!==undefined?{value}:{})});
  const dip=(action,key,value)=>g.dispatch({type:'diplomacy',id:'d'+ ++index,action,key,...(value!==undefined?{value}:{})});
  return {g,order,dip,month:()=>order('month')};
}
test('duplicate, conflicting, malformed and unaffordable purchases leave the state intact',()=>{
  const {g}=play();
  const cmd={id:'a',type:'buy',key:'trucks',value:1};
  g.dispatch(cmd);
  const before=g.save();
  assert.equal(g.dispatch({value:1,key:'trucks',id:'a',type:'buy'}),'duplicate');
  for(const c of [{...cmd,value:2},{...cmd,id:'b',value:100},{...cmd,id:'c',key:'__proto__'},
      {...cmd,id:'d',value:1.2},{...cmd,id:'e',price:0},{...cmd,id:'f',value:-1},
      {id:'x',type:'rates',key:'income',value:61},{id:'x',type:'ownership',key:'health',value:13}]){
    assert.throws(()=>g.dispatch(c));
  }
  assert.equal(g.save(),before);
  assert.equal(g.view().cash,1460);
  assert.equal(g.view().assets.trucks,5);
  assert.equal(restore(before).dispatch(cmd),'duplicate');
});
test('civil weeks cross leap February once, projection is pure, save/replay spans a term',()=>{
  const {g,order,month}=play();
  for(let i=0;i<4;i++)order('week');
  assert.equal(g.view().month,0);
  const first=g.preview();
  assert.deepEqual(g.preview(),first);
  order('week');
  assert.deepEqual(g.view().last,{...first,price:g.view().price});
  for(let i=0;i<3;i++)order('week');
  assert.equal(g.view().day,26);
  order('week');
  assert.equal(g.view().day,4);
  assert.equal(g.view().period,3);
  order('rates','income',55);
  for(let i=2;i<24;i++)month();
  assert.equal(g.view().government,'Pacto');
  assert.equal(g.view().month,24);
  assert.deepEqual(restore(g.save()).read(),g.read());
  for(const text of ['{}',g.save().slice(0,-2),g.save().replace('"version":2','"version":3')])assert.throws(()=>restore(text));
  assert.equal(g.view().month,24);
});
test('state enterprises, private profits and service capacity affect different ledgers',()=>{
  const {g,order}=play();
  const initial=g.preview();
  order('ownership','energy',0);
  const privateCase=g.preview();
  assert.equal(privateCase.income.energy,0);
  assert.equal(privateCase.due.energyCost,0);
  assert.ok(privateCase.taxes.corporate.base>initial.taxes.corporate.base);
  order('ownership','energy',100);
  assert.equal(g.preview().income.energy,240);
  order('ownership','health',0);
  assert.ok(g.preview().services<initial.services);
  order('budget','health',500);
  assert.equal(g.preview().approved.health,500);
  assert.equal(g.preview().due.health,220);
  assert.equal(g.preview().capital,0);
});
test('debt, investments, purchases and selling at current price reconcile independently',()=>{
  const {g,order,month}=play();
  order('finance',null,100); order('finance',null,-40);
  assert.equal(g.view().cash,1560);
  order('buy','defense',2);order('stock',null,10);
  assert.equal(g.view().cash,1160);
  assert.equal(g.preview().capital,-400);
  assert.equal(g.preview().financing,60);
  month();
  const {price,cash,power}=g.view();
  assert.ok(power>55);
  order('stock',null,-10);
  assert.equal(g.view().cash,cash+10*price);
  assert.throws(()=>order('stock',null,-1));
  assert.equal(g.preview().income.dividends,0);
});
test('exhausted credit creates arrears, which take priority after recovery',()=>{
  const {g,order,month}=play();
  for(const key of Object.keys(g.view().budget))order('budget',key,500);
  for(let i=0;i<5;i++)month();
  const crisis=g.view();
  assert.equal(crisis.debt,3000);
  assert.equal(crisis.cash,0);
  assert.equal(crisis.last.due.interest,Math.floor((g.read().reports.at(-2).debt+g.read().reports.at(-2).interestCarry)/100));
  assert.equal(g.preview().due.interest,30);
  assert.ok(crisis.pending>0);
  assert.equal(crisis.last.paid.sports,0);
  for(const key of Object.keys(crisis.budget))order('budget',key,0);
  month();
  const r=g.view().last;
  assert.equal(r.paidBacklog,Math.min(crisis.pending,r.receipts));
});
test('transport propagates to industry with a lag and taxation responds next month',()=>{
  const {g,order,month}=play();
  const before=g.preview();
  order('buy','trucks',6);month();
  const first=g.view().last;
  assert.equal(first.iron,100);
  assert.equal(first.taxes.income.base,before.taxes.income.base);
  assert.ok(first.pressure.ports>0);
  assert.equal(first.pressure.industry,0);
  assert.ok(g.preview().pressure.industry>0);
  assert.ok(g.preview().taxes.income.base>first.taxes.income.base);
});
test('foreign guarantees are reciprocal obligations and alliances change war losses',()=>{
  const {g,dip,month}=play();
  assert.throws(()=>dip('demand','union',10));
  assert.throws(()=>dip('demand','west',10));
  dip('demand','east',15);
  dip('protect','west',12);
  month();
  assert.equal(g.view().last.income['tribute:east'],15);
  assert.equal(g.view().foreign.east.reserve,1985);
  assert.equal(g.view().foreign.west.reserve,2012);
  assert.equal(g.view().last.due['guard:east'],5);
  assert.throws(()=>dip('war','west'));
  dip('cancel','west');dip('cancel','union');
  dip('war','west');
  const loss=g.preview().damage;
  assert.ok(loss>0);
  for(let i=0;i<4;i++)dip('talk','union');
  dip('alliance','union');
  assert.ok(g.preview().damage<loss);
  dip('peace','west');
  assert.equal(g.view().foreign.west.conflicts,1);
  assert.ok(g.view().foreign.west.trust<55);
  assert.deepEqual(restore(g.save()).read(),g.read());
});
test('autonomy requires domestic and external agreements and stops future transfers only',()=>{
  const {g,dip,month}=play('autonomy');
  assert.throws(()=>dip('independence','parent'));
  month();
  assert.equal(g.view().last.paid.autonomy,40);
  for(const key of ['west','union']){dip('talk',key);dip('support',key)}
  assert.throws(()=>dip('independence','parent'));
  dip('talk','parent');dip('talk','parent');dip('independence','parent');
  assert.ok(g.view().independent);
  assert.equal(g.preview().due.autonomy,undefined);
  assert.equal(g.view().foreign.parent.reserve,2040);
});
test('20 multi-term fiscal paths reconcile cash, obligations and debt every month',()=>{
  for(let index=0;index<20;index++){
    const {g,order,month}=play(index%2?'autonomy':'republic');
    let cash=1500,principal=0,arrears=0;
    for(let i=0;i<60;i++){
      order('rates','income',(index*7+i)%61);
      order('budget',Object.keys(g.view().budget)[i%10],(index*37+i*13)%501);
      month();
      const r=g.view().last;
      assert.equal(cash+r.receipts-r.executed+r.financing+r.capital,r.cash);
      assert.equal(principal+r.financing,r.debt);
      assert.equal(arrears+r.committed-r.executed,r.pending);
      assert.ok(r.cash>=0&&r.debt<=3000&&r.support>=0&&r.support<=100);
      cash=r.cash;principal=r.debt;arrears=r.pending;
    }
  }
});
test('a proposal is reversible, local survey changes and cabinet support reconciles',()=>{
  const {g,order,month}=play();
  const before=g.view();
  const projection=g.project({type:'budget',key:'industry',value:60});
  assert.deepEqual(g.view(),before);
  order('budget','industry',60);
  month();
  assert.deepEqual(g.report(0),{...projection,price:g.view().price});
  const {survey}=g.view().atlas;
  const control=play();
  control.month();
  const baseline=control.g.view().atlas.survey;
  assert.equal(survey.ria[1][3]-baseline.ria[1][3],7);
  assert.deepEqual(survey.valle,baseline.valle);
  const populations={alto:12400,bosque:8500,ria:21600,valle:16900,costa:19200};
  let yes=0;
  for(const [key,areas] of Object.entries(survey))for(const [,,weight,gov,reb] of areas){
    assert.ok(gov+reb<=100);
    yes+=populations[key]*weight*gov;
  }
  assert.equal(Math.round(yes/7860000),g.view().support);
});
test('a protected state cannot be charged even by a much stronger power',()=>{
  const {g,dip,month,order}=play();
  order('buy','defense',16);month();
  assert.ok(g.view().power>g.view().foreign.west.power+10);
  assert.throws(()=>dip('demand','west',10),/apoyo exterior/);
  assert.equal(g.view().foreign.west.tribute,0);
});
test('a year of failed diplomacy leaves a worse standing than neutrality',()=>{
  const {g,dip,month}=play();
  const reference=play();
  for(let i=0;i<12;i++){
    if(i===0||i===6)dip('war','east');
    if(i===4||i===10)dip('peace','east');
    month();reference.month();
  }
  assert.equal(g.view().foreign.east.conflicts,2);
  assert.ok(g.view().foreign.east.trust<reference.g.view().foreign.east.trust);
  assert.ok(g.view().cash<reference.g.view().cash);
});
test('a mission is a current expense, not capital, and is paid exactly once',()=>{
  const {g,dip,month}=play();
  const control=g.preview();
  dip('talk','west');
  assert.equal(g.view().cash,1475);
  month();
  const r=g.view().last;
  assert.equal(r.cash,control.cash-25);
  assert.equal(r.capital,0);
  assert.equal(r.result,control.result-25);
  assert.equal(r.paid.missions,25);
  assert.equal(g.preview().paid.missions,0);
});
test('125 combinations of private, hybrid and public ownership reconcile operating and capital flows',()=>{
  const parts=[0,25,50,75,100];
  for(const health of parts)for(const energy of parts)for(const transport of parts){
    const {g,order,month}=play();
    for(const [key,value] of Object.entries({health,energy,transport}))order('ownership',key,value);
    const cash=g.view().cash;
    assert.equal(cash,1500+(75-health)*8+(50-energy)*12+(25-transport)*6);
    month();
    const r=g.report(0);
    for(const [key,firm] of Object.entries(r.companies)){
      const share=g.view().ownership[key];
      assert.equal(r.income[key],Math.floor(firm.gross*share/100));
      assert.equal(r.due[key+'Cost'],Math.floor(({health:130,energy:130,transport:70})[key]*share/100));
    }
    assert.equal(r.cash,cash+r.receipts-r.executed);
    assert.equal(r.result,r.receipts-r.committed);
  }
});
test('a decade of mixed operations, identical replay and bounded market risk',()=>{
  const {g,order,month}=play();
  order('buy','trucks',5);
  order('stock',null,4);
  const prices=[];
  for(let i=0;i<120;i++){
    order('rates','corporate',i%2===0?45:24);
    if(i===60)order('stock',null,-2);
    month();
    const r=g.view().last;
    assert.equal(r.cash,r.openingBeforeOrders+r.capital+r.financing+r.cashFlow);
    assert.ok(r.price>=2&&r.price<=200);
    prices.push(r.price);
  }
  assert.ok(prices.some((p,i)=>i>0&&p<prices[i-1]));
  assert.ok(prices.some((p,i)=>i>0&&p>prices[i-1]));
  assert.equal(g.view().year,2038);
  assert.equal(g.view().term,6);
  assert.deepEqual(restore(g.save()).read(),g.read());
});

test('hourly play groups idle hours, preserves decisions and crosses leap day once',()=>{
  const g=createGame(),weekly=createGame();
  for(let i=0;i<168;i++)g.elapse(1);
  weekly.dispatch({type:'week',id:'w'});
  assert.deepEqual(g.read(),weekly.read());
  assert.equal(JSON.parse(g.save()).orders.length,1);
  g.elapse(g.time().remaining-1);
  assert.equal(g.time().hour,23);
  assert.equal(g.view().month,0);
  g.dispatch({type:'budget',id:'jan',key:'health',value:150});
  g.elapse(1);
  assert.equal(g.time().remaining,29*24);
  g.elapse(29*24-1);
  assert.equal(g.time().day,29);
  assert.equal(g.view().month,1);
  const resumed=restore(g.save());
  resumed.elapse(1);g.elapse(1);
  assert.deepEqual(resumed.read(),g.read());
  assert.equal(g.read().reports.length,2);
  const before=g.save();
  for(const n of [0,-1,0.5,NaN,745])assert.throws(()=>g.elapse(n));
  assert.equal(g.save(),before);
});

test('hour batches and exact month jumps agree through New Year and reload',()=>{
  const a=createGame('republic',42,7),b=createGame('republic',42,7);
  for(let i=0;i<24;i++){
    let left=a.time().remaining;
    a.elapse(left);
    while(left>168){b.elapse(168);left-=168}
    b.elapse(left);
    assert.deepEqual(a.time(),b.time());
  }
  assert.equal(a.time().year,2030);
  assert.equal(a.save(),b.save());
  assert.deepEqual(restore(a.save()).read(),b.read());
});
