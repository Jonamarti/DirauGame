import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,restore} from './engine.mjs';
function game(){return createGame('republic',42,6)}
function tick(g,n=1){while(n--)g.dispatch({type:'month',id:'m'+g.view().month})}
test('accept once, including fresh id after reload, without locking manual budget edits',()=>{
  for(const rules of [3,6]){
    const g=createGame('republic',42,rules);
    const order={id:'p',type:'accept',key:'retired'};
    g.dispatch(order);
    assert.equal(g.dispatch(order),'duplicate');
    const copy=restore(g.save());
    assert.throws(()=>copy.dispatch({...order,id:'second'}));
    assert.equal(copy.save(),g.save());
    assert.equal(g.view().budget.pensions,130);
    tick(copy);
    copy.dispatch({...order,id:'second'});
    assert.equal(copy.view().budget.pensions,150);
  }
});
test('expertise narrows forecasts without changing real outcomes, experience persists',()=>{
  const a=game(),b=game();
  a.dispatch({type:'appoint',key:'society',value:0,id:'a'});
  b.dispatch({type:'appoint',key:'society',value:3,id:'b'});
  const info=g=>g.advice().society;
  assert.ok(info(a).error>info(b).error);
  assert.throws(()=>a.dispatch({type:'appoint',key:'finance',value:0,id:'collision'}));
  const before=info(a).experience;
  tick(a,12);tick(b,12);
  assert.ok(info(a).experience>before);
  assert.equal(a.view().cash,b.view().cash);
  assert.equal(a.view().support,b.view().support);
  assert.deepEqual(restore(a.save()).advice(),a.advice());
});
test('cash paid to households, delayed births, credit and sales settle once',()=>{
  const a=game(),b=game();
  b.dispatch({type:'budget',key:'firstChild',value:4,id:'family'});
  b.dispatch({type:'budget',key:'nextChild',value:6,id:'more'});
  for(let m=1;m<=12;m++){
    const prev=b.view().last?.households;
    tick(a);tick(b);
    const r=b.view().last,h=r.households;
    assert.equal(h.transfer,r.paid.firstChild+r.paid.nextChild);
    assert.equal(h.transfer,h.privateSales+h.publicSales+h.savings);
    assert.equal(r.income.familySales,prev?.publicSales??0);
    assert.equal(r.openingBeforeOrders+r.capital+r.financing+r.cashFlow,r.cash);
    assert.equal(b.census().people,h.population);
    if(m<=9)assert.equal(h.births,a.view().last.households.births);
    if(m===10)assert.ok(h.births>a.view().last.households.births);
  }
  assert.ok(b.view().cash<a.view().cash);
  assert.deepEqual(restore(b.save()).read(),b.read());
});
test('political power varies by institution, repeated pension increases saturate and fade',()=>{
  const g=game();
  assert.ok(g.influence('democracy').retired.power>g.influence('military').retired.power);
  assert.ok(g.influence('military').defense.power>g.influence('democracy').defense.power);
  const effect=value=>g.project({type:'budget',key:'pensions',value}).edges.find(e=>e.reason==='Mejora de pensiones').points;
  assert.ok(effect(150)-effect(130)>effect(230)-effect(210));
  g.dispatch({type:'budget',key:'pensions',value:150,id:'boost'});
  const initial=effect(150);
  tick(g,12);
  assert.ok(effect(150)<initial);
});
test('overlapping civic groups preserve the census and institutional privilege changes power',()=>{
  const g=game();
  for(let i=0;i<24;i++){
    const c=g.constituencies(),v=g.view();
    assert.equal(Math.round(c.support),v.support);
    assert.ok(Object.values(c.groups).reduce((n,r)=>n+r.people,0)>c.people);
    assert.ok(g.constituencies('oligarchy').groups.owners.power>c.groups.owners.power);
    tick(g);
  }
});
test('annual bands cover the unchanged policy without advancing the clock',()=>{
  const g=game(),before=g.save();
  const forecast=g.outlook();
  assert.equal(g.save(),before);
  tick(g,12);
  for(const [k,v] of [['population',g.census().people],['cash',g.view().cash]])
    assert.ok(forecast[k].low<=v&&forecast[k].high>=v);
});
test('credit and diplomatic memory respond to missed payments and time',()=>{
  const g=game();
  g.dispatch({type:'diplomacy',key:'west',id:'mission',action:'talk'});
  const boosted=g.view().foreign.west.trust;
  g.dispatch({type:'budget',key:'firstChild',value:500,id:'overspend'});
  tick(g,4);
  assert.ok(g.view().foreign.west.trust<boosted);
  assert.ok(g.view().council.rate>100);
  assert.ok(g.view().pending>0);
  assert.equal(g.view().history[0].action,'talk');
});
test('privatisation redirects household demand, firm growth reacts to tax',()=>{
  const a=game(),b=game();
  for(const g of [a,b])g.dispatch({type:'budget',key:'nextChild',value:25,id:'money'});
  for(const key of ['health','energy','transport'])a.dispatch({type:'ownership',value:0,id:key,key});
  a.dispatch({type:'rates',key:'corporate',value:5,id:'low'});
  b.dispatch({type:'rates',key:'corporate',value:50,id:'high'});
  tick(a,6);tick(b,6);
  assert.equal(a.view().last.households.publicSales,0);
  assert.ok(b.view().last.households.publicSales>0);
  assert.ok(a.view().council.firms>b.view().council.firms);
});
