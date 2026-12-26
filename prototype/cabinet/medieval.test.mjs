import test from 'node:test';
import assert from 'node:assert/strict';
import {ports} from './medieval.mjs';
const sum=a=>a.reduce((x,y)=>x+y,0);
test('input bottlenecks propagate and policies cannot create cargo',()=>{
  const s=ports.start();
  for(const [stop,product] of [['flour','bread'],['coal','iron'],['salt','cured']]){
    const a=structuredClone(s);
    a.stock[stop]=0;
    const r=ports.step(a,{stop});
    assert.equal(r.goods[product].made,0);
  }
  for(const aid of ['grant','loan','stake']){
    const r=ports.step(s,{stop:'wood',aid,route:false});
    assert.equal(r.goods[aid==='loan'?'wood':'boat'].made,0);
    assert.equal(r.goods.boat.sold,0);
    assert.equal(r.state.cash.crown,s.cash.crown);
  }
  assert.deepEqual(s,ports.start());
});
test('cash, physical flows and labour reconcile across seasonal campaigns',()=>{
  for(const aid of ['none','grant','loan','stake']){
    let s=ports.start();
    for(let i=0;i<240;i++){
      const policy={aid,stop:i%7===0?'wood':'',tax:i%4*10,release:i%5===0};
      const r=ports.step(s,policy);
      for(const [k,g] of Object.entries(r.goods)){
        assert.equal(g.open+g.made+g.bought+g.released,g.used+g.eaten+g.waste+g.tax+g.sold+g.end,k);
        assert.ok(g.end>=0);
        assert.equal(s.foreign[k]+g.sold-g.bought,r.state.foreign[k]);
      }
      assert.equal(sum(Object.values(s.cash)),sum(Object.values(r.state.cash)));
      assert.ok(Object.values(r.state.cash).every(x=>Number.isSafeInteger(x)&&x>=0));
      assert.equal(s.granary+r.goods.grain.tax-r.goods.grain.released,r.state.granary);
      assert.equal(r.jobs,sum(r.rows.map(x=>x.jobs)));
      assert.equal(r.value,sum(r.sectors.map(x=>x.value)));
      assert.ok(r.jobs<=r.capacity);
      s=r.state;
    }
  }
});
test('winter liquidity, outside route, dividends, repayment and closure',()=>{
  let s=ports.start();
  for(let i=0;i<3;i++)s=ports.step(s).state;
  assert.equal(s.idle,3);
  assert.equal(ports.step(s,{aid:'grant'}).goods.boat.made,0);
  for(const aid of ['grant','stake','loan']){
    s=ports.start();
    for(let i=0;i<12;i++){
      const r=ports.step(s,{aid});
      assert.equal(r.goods.boat.sold,1);
      if(!i){assert.equal(r.aid,830);assert.equal(r.goods.wood.bought,850)}
      s=r.state;
    }
    assert.equal(s.debt,0);
    if(aid==='stake')assert.ok(s.share>0&&s.cash.crown>6000-1290);
  }
  assert.equal(ports.step(ports.start(),{aid:'grant',route:false}).aid,0);
});
test('tax only on new grain, summer salt and advice bands',()=>{
  let s=ports.start();
  for(let i=1;i<=12;i++){
    const r=ports.step(s);
    assert.equal(r.goods.grain.tax,i===8?900:0);
    assert.equal(r.goods.salt.made,i>=6&&i<=9?210:0);
    if(i===7){
      const a=ports.forecast(r,{},10),b=ports.forecast(r,{},90);
      assert.ok(a.grain.high-a.grain.low>b.grain.high-b.grain.low);
      assert.ok(b.grain.high>=16&&b.grain.low<=16);
    }
    s=r.state;
  }
  assert.throws(()=>ports.step(s,{tax:99}));
});
test('the harvest requires autumn sowing and avoids taxing residual grain',()=>{
  let a=ports.start(),b=ports.start();
  for(let i=1;i<=20;i++){
    const r=ports.step(a,{stop:i===11?'grain':''}),control=ports.step(b);
    if(i===11){
      assert.equal(control.goods.grain.used,2500);
      assert.equal(r.state.sown,0);
    }
    if(i===20){
      assert.equal(r.goods.grain.made,0);
      assert.equal(control.goods.grain.tax,900);
    }
    a=r.state;b=control.state;
  }
});

test('households receive effective wages once and relief cannot mill grain',()=>{
  const s=ports.start();
  const idle=ports.step(s),active=ports.step(s,{aid:'loan'});
  assert.equal(active.households.city.wage-idle.households.city.wage,360);
  assert.equal(active.payments.filter(x=>x.from==='yard'&&x.to==='city').length,1);
  const poor=ports.step(s,{stop:'grain',relief:true});
  assert.equal(poor.state.cash.crown,5500);
  assert.ok(poor.households.inland.income.kcal<idle.households.inland.income.kcal);
  assert.equal(ports.step(s,{stop:'flour',relief:true}).goods.bread.eaten,0);
  for(const policy of [{relief:1},{badHarvest:'yes'},{imports:0}])assert.throws(()=>ports.step(s,policy));
  assert.deepEqual(s,ports.start());
});

test('harvest, rationing and counterfactuals over two years and a century',()=>{
  const results=ports.compare();
  assert.deepEqual(results,ports.compare());
  const [base,crisis,reserve,trade,relief]=results;
  assert.equal(base.series.findIndex((r,i)=>r.grain!==crisis.series[i].grain)+1,8);
  assert.equal(base.series.findIndex((r,i)=>r.produced!==crisis.series[i].produced)+1,10);
  assert.ok(base.totals.jobs>crisis.totals.jobs);
  assert.ok(crisis.totals.supply>reserve.totals.supply&&reserve.totals.supply>trade.totals.supply);
  assert.equal(trade.state.foreign.grain+trade.totals.imports,ports.start().foreign.grain);
  assert.ok(relief.totals.income<crisis.totals.income);
  assert.equal(relief.totals.aid,6000-relief.state.cash.crown);
  assert.equal(relief.totals.bread,crisis.totals.bread);
  const blocked=ports.compare(24,false);
  assert.deepEqual(blocked[1].series,blocked[3].series);
  assert.deepEqual(blocked[1].state,blocked[3].state);
  for(const route of [true,false]){
    for(const run of ports.compare(1200,route)){
      assert.equal(sum(Object.values(run.state.cash)),sum(Object.values(ports.start().cash)));
      assert.ok(run.state.foreign.grain>=0);
    }
  }
});

test('each ration, protein gap and household balance reconciles',()=>{
  let s=ports.start(),substitution=false;
  for(let i=0;i<48;i++){
    const r=ports.step(s,{relief:i%2===0,aid:'loan'});
    const families=Object.values(r.households);
    assert.equal(sum(families.map(h=>h.jobs)),r.jobs);
    for(const [id,h] of Object.entries(r.households)){
      assert.equal(h.wage,sum(r.rows.filter(x=>x.group===id).map(x=>x.wage)));
      assert.equal(h.open+h.wage+h.relief-h.spent-h.repairCost,r.state.cash[id]);
      for(const k of ['protein','kcal'])
        assert.equal(h.supply[k]+h.income[k],Math.max(0,h.target[k]-h.actual[k]));
      for(const k of Object.keys(h.eaten))assert.equal(h.home[k]+h.bought[k],h.eaten[k]);
      substitution ||= h.eaten.cured>0;
    }
    for(const k of Object.keys(families[0].eaten))
      assert.equal(sum(families.map(h=>h.eaten[k])),r.goods[k].eaten);
    if(i===25)assert.equal(r.days,29);
    s=r.state;
  }
  assert.ok(substitution);
});

test('trade finances seed and discretionary repairs draw on real stocks',()=>{
  let s=ports.start();
  for(let i=1;i<=240;i++){
    const r=ports.step(s,{badHarvest:i===8});
    assert.ok(r.jobs>0);
    if(i===11){
      assert.equal(r.goods.grain.bought,2500);
      assert.equal(r.state.sown,1500);
      const blocked=ports.step(s,{route:false});
      assert.equal(blocked.state.sown,0);
      assert.equal(blocked.goods.iron.sold,0);
    }
    assert.equal(r.goods.walls.used,sum(Object.values(r.households).map(h=>h.repairs)));
    assert.equal(r.goods.iron.sold*54,sum(r.payments.filter(x=>x.from==='outside'&&x.to==='village').map(x=>x.n)));
    s=r.state;
  }
  const poor=ports.start();
  poor.cash.village=0;
  const r=ports.step(poor);
  assert.equal(r.jobs,0);
  assert.equal(r.goods.bread.made,0);
});

test('hourly medieval calendar closes only at midnight and retains the weekly remainder',()=>{
  let s=ports.start();
  for(let i=0;i<4;i++)s=ports.elapse(s,168).state;
  const before=ports.elapse(s,71);
  assert.equal(before.reports.length,0);
  assert.equal(ports.time(before.state).hour,23);
  const after=ports.elapse(before.state,168,{aid:'loan'});
  assert.deepEqual(after.reports,[ports.step(ports.start(),{aid:'loan'})]);
  assert.equal(ports.time(after.state).day,7);
  assert.equal(ports.time(after.state).hour,23);
  assert.equal(ports.elapse(before.state,744).reports.length,2);
  assert.throws(()=>ports.elapse(s,0));
  assert.throws(()=>ports.elapse(s,1,{tax:-1}));
  assert.equal(s.month,0);
});
test('selective ore blockade, rerouting and local recovery',()=>{
  const s=ports.start(), mixed={mixed:true,aid:'grant'};
  const open=ports.step(s,mixed);
  assert.deepEqual(open.cargo,{land:40,sea:20});
  const partial=ports.step(s,{...mixed,land:false});
  assert.deepEqual(partial.cargo,{land:0,sea:40});
  assert.equal(partial.goods.iron.made,33);
  assert.equal(partial.state.stock.ore,1);
  const closed={...mixed,land:false,sea:false};
  let state=s;
  for(const n of [20,25,30,35,40]){
    const r=ports.step(state,closed);
    assert.equal(r.goods.ore.bought,0);
    assert.equal(r.goods.iron.made,n);
    assert.equal(r.goods.boat.made,Number(n>=30));
    state=r.state;
  }
  assert.equal(ports.step(ports.step(s,closed).state,mixed).goods.iron.made,40);
  assert.deepEqual(s,ports.start());
  assert.throws(()=>ports.step(s,{land:1}));
});
test('ore reserves, exhausted mine, finite supplier and total closure',()=>{
  const s=ports.start(), mixed={mixed:true,aid:'grant'};
  s.mine=0;
  s.stock.ore=120;
  s.foreign.ore=17;
  const first=ports.step(s,{...mixed,route:false});
  assert.equal(first.goods.iron.made,40);
  assert.equal(first.goods.ore.bought,0);
  const closed=ports.step(first.state,{...mixed,land:false,sea:false});
  assert.equal(closed.goods.iron.made,0);
  assert.equal(closed.goods.wood.bought,700); // Remaining iron still permits a boat.
  const limited=ports.step(first.state,{...mixed,sea:false});
  assert.equal(limited.cargo.land,17);
  assert.equal(limited.state.foreign.ore,0);
  assert.equal(limited.goods.iron.made,5);
  assert.equal(limited.state.stock.ore,2);
  assert.equal(ports.step(first.state,{...mixed,route:false}).goods.ore.bought,0);
  assert.equal(ports.step(s,{...mixed,land:false,sea:false}).goods.wood.bought,850);
});
