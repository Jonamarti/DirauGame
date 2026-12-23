import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,restore} from './engine.mjs';
const game=(scenario='republic',shock='none')=>createGame(scenario,42,7,shock);
const order=(g,key,value)=>g.dispatch({type:'market',key,value,id:key+g.view().month});
function tick(g){
  g.dispatch({type:'month',id:'m'+g.view().month});
  return g.view().last;
}
test('every shipment reconciles by commodity, foreign stock, cash, capacity and tax base',()=>{
  for(const scenario of ['republic','autonomy']){
    let g=game(scenario,'combined');
    g.dispatch({type:'imports',value:25,id:'backup'});
    for(let i=0;i<60;i++){
      if(i===12)g=restore(g.save());
      const predicted=g.preview().market;
      const r=tick(g),m=r.market;
      assert.deepEqual(m,predicted);
      assert.equal(r.cash,r.openingBeforeOrders+r.capital+r.financing+r.cashFlow);
      assert.equal(m.freight,m.trades.reduce((a,t)=>a+t.mass,0));
      assert.ok(m.freight<=80);
      const balance=Object.values(m.partners).reduce((a,p)=>a+p.closeCash-p.openCash,0);
      assert.equal(balance+m.closingFunds-m.openingFunds,r.paid.imports);
      for(const [key,row] of Object.entries(m.goods)){
        const flows=m.trades.filter(x=>x.key===key);
        for(const [field,inbound] of [['imported',true],['exported',false]])
          assert.equal(row[field],flows.filter(x=>x.inbound===inbound).reduce((a,t)=>a+t.quantity,0));
        assert.equal(row.open+row.produced+row.imported,row.used+row.exported+row.waste+row.close);
        assert.ok(row.close>=0);
      }
      for(const [id,p] of Object.entries(m.partners)){
        const flows=m.trades.filter(x=>x.partner===id);
        assert.equal(p.closeCash,p.openCash+flows.reduce((a,t)=>a+t.amount*(t.inbound?1:-1),0));
        for(const [key,n] of Object.entries(p.stock))
          assert.equal(n,p.open[key]+flows.filter(t=>t.key===key).reduce((a,t)=>a+t.quantity*(t.inbound?-1:1),0));
      }
      const {goods,food}=m;
      assert.equal(goods.chips.produced,goods.copper.used);
      assert.equal(goods.chips.produced,goods.aluminium.used);
      assert.equal(goods.iron.used,r.iron);
      assert.equal(goods.fish.used+goods.meat.used,food.sold);
      assert.equal(food.gross,food.publicSales+food.declared+food.hidden);
      assert.equal(r.taxes.consumption.base,m.otherConsumption+food.gross-food.hidden);
      assert.equal(r.income.foodSales,food.publicSales);
      assert.equal(r.due.foodCost,food.publicCost);
      assert.equal(g.demographics('origin').people,g.census().people);
    }
  }
});
test('no copper supplier, no chips. Reopening respects stocks and orders',()=>{
  const g=game();
  order(g,'copper',0);
  assert.equal(tick(g).market.goods.chips.produced,0);
  order(g,'copper',4);
  const r=tick(g);
  assert.equal(r.market.goods.chips.produced,4);
  assert.equal(r.market.goods.copper.imported,4);
  assert.deepEqual(restore(g.save()).read(),g.read());
});
test('inspection uses paid funds with a delay and pricing can produce a public loss',()=>{
  const a=game(),b=game();
  b.dispatch({type:'budget',key:'inspection',id:'audit',value:30});
  assert.equal(tick(a).market.food.hidden,tick(b).market.food.hidden);
  for(let i=0;i<5;i++){tick(a);tick(b)}
  assert.ok(b.view().last.market.food.hidden<a.view().last.market.food.hidden);
  order(a,'publicShare',100);order(a,'price',1);
  const f=tick(a).market.food;
  assert.equal(f.hidden,0);
  assert.ok(f.publicCost>f.publicSales);
  order(a,'publicShare',0);
  assert.equal(tick(a).market.food.publicSales,0);
});
test('population filters reconcile without silently granting citizenship',()=>{
  const g=game('autonomy');
  for(let i=0;i<14;i++)tick(g);
  for(const filter of ['origin','culture','family','citizenship']){
    const d=g.demographics(filter,12);
    assert.equal(d.rows.reduce((a,r)=>a+r.people,0),d.people);
    assert.equal(d.rows.reduce((a,r)=>a+r.delta,0),d.people-d.previous);
    assert.equal(d.issuer,'España');
  }
  assert.throws(()=>g.demographics('invalid'));
  assert.ok(g.demographics('citizenship').rows.some(r=>r.key==='naturalised'&&r.people>0));
});
test('invalid inputs do not mutate a campaign or enable the rule in older saves',()=>{
  for(const v of [6,7]){
    const g=createGame('republic',42,v),before=g.save();
    for(const [key,value] of [['copper',-1],['price',0],['publicShare',101],['x',10]])assert.throws(()=>order(g,key,value));
    if(v===6)assert.throws(()=>order(g,'price',5));
    assert.equal(g.save(),before);
  }
});
test('a blockade interrupts supply and a finite exporter cannot replenish itself',()=>{
  const g=game();
  g.dispatch({type:'diplomacy',key:'west',action:'war',id:'w'});
  const blocked=tick(g).market;
  assert.ok(!blocked.trades.some(x=>x.partner==='west'));
  assert.equal(blocked.goods.chips.produced,0);
  g.dispatch({type:'diplomacy',key:'west',action:'peace',id:'p'});
  assert.equal(tick(g).market.goods.chips.produced,8);
  for(let i=0;i<160;i++)g.dispatch({type:'month',id:'after'+i});
  const m=g.preview().market;
  assert.equal(m.partners.west.stock.copper,0);
  assert.equal(m.goods.chips.produced,0);
});
