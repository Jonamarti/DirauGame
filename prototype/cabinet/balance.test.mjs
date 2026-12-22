import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,restore} from './engine.mjs';

function run(rules,play,months=120,scenario='republic',seed=42){
  const game=createGame(scenario,seed,rules);
  let id=0;
  const order=(type,key,value)=>game.dispatch({id:'s'+(++id),type,...(key?{key}:{}),...(value!==undefined?{value}:{})});
  for(let m=0;m<months;m++){
    play(order,m,game);
    order('month');
  }
  return game;
}
const taxes=(order,n)=>['income','consumption','corporate'].forEach(k=>order('rates',k,n));
const net=s=>s.cash-s.debt-s.pending;
test('legacy tax swing and first-month windfall are reproducible only in the legacy economy',()=>{
  const old=run(1,(o,i)=>taxes(o,i%2?60:0));
  assert.equal(old.view().cash,114846);
  for(const phase of [0,1]){
    const swing=run(2,(o,i)=>taxes(o,(i+phase)%2?60:0));
    const constant=run(2,o=>taxes(o,30));
    assert.ok(net(swing.view())<net(constant.view()));
    assert.equal(swing.report(1-phase).taxes.income.base,600);
  }
  assert.deepEqual(restore(old.save()).read(),old.read());
});
test('no advance quote through either preview method',()=>{
  const g=createGame();
  for(const report of [g.preview(),g.project({type:'stock',value:1})])assert.ok(!('price' in report));
});
test('sub-unit interest accumulates across repayments, forecasts and reload',()=>{
  const g=run(2,(o,i)=>{
    if(i>0)o('finance',null,-99);
    o('finance',null,99);
  },100);
  assert.equal(g.read().reports.reduce((a,r)=>a+r.due.interest,0),99);
  assert.deepEqual(restore(g.save()).read(),g.read());
});

import {batch} from './benchmark.mjs';
import {policies,dominates,playPolicy} from './balance.mjs';

test('administrative overload and additional running costs are explicit commitments',()=>{
  const game=createGame();
  game.dispatch({id:'national',type:'ownership',key:'energy',value:100});
  assert.deepEqual(game.preview().administration,{load:200,staffing:150,servicesLoss:10,activityLoss:5});
  game.dispatch({id:'personnel',type:'budget',key:'wages',value:127});
  assert.equal(game.preview().administration.servicesLoss,0);
  assert.equal(game.preview().administration.activityLoss,0);
  game.dispatch({id:'fleet',type:'buy',key:'trucks',value:6});
  const full=game.preview();
  game.dispatch({id:'one-more',type:'buy',key:'trucks',value:1});
  assert.equal(game.preview().iron,full.iron);
  assert.equal(game.preview().due.fleetCost,full.due.fleetCost+20);
  assert.equal(game.preview().result,full.result-20);
});
test('smaller symmetric tax cycles cannot manufacture a surplus over the same mean rate',()=>{
  for(const n of [1,5,10,15,20,25,30]){
    const steady=run(2,o=>taxes(o,30),24);
    for(const phase of [-1,1]){
      const swing=run(2,(o,m)=>taxes(o,30+phase*n*(m%2?1:-1)),24);
      assert.ok(net(swing.view())<=net(steady.view()),'amplitude '+n+' phase '+phase);
    }
  }
});
test('matched campaigns reconcile and preserve trade-offs across all seeds',()=>{
  const rows=batch();
  assert.equal(rows.length,2*2*8*Object.keys(policies).length);
  for(const base of rows.filter(r=>r.policy==='base')){
    const paired=rows.filter(r=>r.seed===base.seed&&r.scenario===base.scenario&&r.rules===base.rules);
    assert.equal(paired.length,Object.keys(policies).length);
    const get=key=>paired.find(r=>r.policy===key);
    assert.ok(paired.every(row=>!dominates(row,row)));
    assert.ok(paired.every(row=>paired.some(other=>other!==row&&!dominates(row,other))));
    if(base.rules===1){
      assert.ok(get('quote').wealth>base.wealth);
      assert.ok(get('swing').wealth>get('flat').wealth);
    }else{
      assert.equal(get('quote').wealth,base.wealth);
      assert.ok(get('swing').wealth<get('flat').wealth);
      assert.ok(get('zero').wealth<base.wealth);
      if(base.scenario==='republic'){
        assert.ok(get('zero').support>base.support);
      }else{
        // Without corporation tax, the transfer eventually exhausts the credit line.
        assert.ok(get('zero').support<base.support&&get('zero').arrearsMonths>0);
      }
      assert.ok(get('energy').services<base.services);
      assert.equal(get('staffed').services,base.services);
      // A low starting balance need not be the minimum for a deficit economy.
      assert.equal(get('staffed').minCash,900);
      assert.ok(get('shares').minCash<base.minCash);
      assert.ok(get('trucks').activity>base.activity&&get('trucks').wealth<base.wealth);
    }
  }
  console.log('DIRAU_BALANCE',JSON.stringify({campaigns:rows.length,months:rows.length*120}));
});
test('benchmark rejects invalid scenarios, horizons and policies',()=>{
  for(const input of [{policy:'constructor'},{scenario:'abc'},{rules:0},{months:0},{months:121}]){
    assert.throws(()=>playPolicy(createGame,input));
  }
});
test('a short-term popularity gain reverses after autonomous treasury exhaustion',()=>{
  const opts={scenario:'autonomy',months:120};
  const trial=playPolicy(createGame,{...opts,policy:'zero'}).rows;
  const control=playPolicy(createGame,opts).rows;
  assert.ok(trial[23].support>control[23].support);
  const first=trial.findIndex(row=>row.pending>0);
  assert.equal(first+1,90);
  assert.equal(trial[first].debt,3000);
  assert.ok(trial[first].support<control[first].support);
  assert.ok(trial.at(-1).services<control.at(-1).services);
});
test('a one-month tax holiday cannot overturn the whole mandate in a new game',()=>{
  const legacy=playPolicy(createGame,{rules:1,policy:'election'});
  const current=playPolicy(createGame,{rules:2,policy:'election'});
  assert.equal(legacy.summary.renewals,5);
  assert.equal(current.summary.renewals,0);
  assert.ok(current.summary.support<40);
  assert.ok(current.rows.filter((_,i)=>i%24===23).every(r=>r.support>50));
  const game=run(2,(o,m)=>taxes(o,m===23?0:30),24);
  assert.equal(game.view().lastElection.support,current.rows.slice(0,24).reduce((n,r)=>n+r.support,0)/24);
  assert.equal(game.view().termSupport,null);
  game.dispatch({id:'next',type:'month'});
  assert.equal(game.view().termSupport,game.view().support);
});
