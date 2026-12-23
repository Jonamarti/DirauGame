import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,restore,serviceCoverage} from './engine.mjs';
function trial(amount){
  const g=createGame('republic',42,4);
  g.dispatch({type:'budget',key:'education',value:amount,id:'school'});
  for(let i=0;i<3;i++)g.dispatch({type:'month',id:'close'+i});
  return g;
}
test('LAB-008 same seed: payments, delivery, welfare and productivity on separate dates',()=>{
  const a=trial(65),b=trial(85);
  const x=a.read().reports,y=b.read().reports;
  assert.equal(x[0].cash-y[0].cash,20);
  assert.equal(y[0].paid.education,85);
  assert.equal(y[0].care.queued.education,85);
  assert.equal(y[0].education,65);
  assert.equal(y[0].support,x[0].support);
  assert.equal(y[1].education,85);
  assert.equal(y[1].care.welfare-x[1].care.welfare,5);
  assert.ok(y[1].support>x[1].support);
  assert.equal(y[1].activity,x[1].activity);
  assert.equal(y[2].activity-x[2].activity,3);
  assert.deepEqual(restore(b.save()).read(),b.read());
});
test('service caps, zero demand, invalid supply and delay after reload',()=>{
  assert.equal(serviceCoverage(0,0,90),100);
  assert.equal(serviceCoverage(0,100,90),0);
  assert.equal(serviceCoverage(200,100,90),90);
  assert.throws(()=>serviceCoverage(-1,100,90));
  assert.equal(trial(200).report(1).education,90);
  const g=createGame('republic',42,4);
  for(const key of ['education','health','defense','borders','pensions'])g.dispatch({type:'budget',key,value:0,id:key});
  g.dispatch({type:'month',id:'first'});
  const copy=restore(g.save());
  assert.deepEqual(copy.view().care.delivered,{education:65,health:70,security:75,pensions:88});
  const r=copy.preview();
  assert.equal(r.care.delivered.education,0);
  assert.equal(r.care.delivered.security,0);
  assert.equal(r.care.delivered.pensions,0);
  assert.ok(r.care.delivered.health<70);
  assert.deepEqual(g.preview(),r);
});
test('rules 4: two decades per territory and crisis with replay at month 120',()=>{
  for(const scenario of ['republic','autonomy'])for(const shock of ['none','supply','demand','combined']){
    let g=createGame(scenario,42,4,shock);
    for(let i=0;i<240;i++){
      if(i===120)g=restore(g.save());
      if(i%12===0)g.dispatch({type:'budget',key:'education',value:i%24===0?85:55,id:'ed'+i});
      const next=g.preview();
      g.dispatch({type:'month',id:'m'+i});
      const s=g.view();
      assert.deepEqual(s.care,next.care);
      for(const value of Object.values(s.care.delivered))assert.ok(value>=0&&value<=100);
      assert.equal(s.support,g.census().support);
      assert.ok(s.cash>=0);
    }
    assert.equal(g.view().term,11);
  }
});
