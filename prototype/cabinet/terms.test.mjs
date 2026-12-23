import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,restore,ballots,verdict} from './engine.mjs';
const game=()=>createGame('republic',42,5);
const close=(g,n)=>{while(g.view().month<n)g.dispatch({type:'month',id:'m'+g.view().month})};
test('LAB-004 and LAB-005: exact boundaries, tie, empty electorate and invalid inputs',()=>{
  const p={key:'defense',base:12,target:8};
  assert.deepEqual([8,10,15].map(x=>verdict(p,x)),['cumplida','parcial','incumplida']);
  assert.deepEqual(ballots(100,50),{eligible:100,turnout:74,abstentions:26,invalid:3,valid:71,incumbent:36,opposition:35});
  assert.equal(ballots(0,0).valid,0);
  assert.throws(()=>ballots(-1,40));
  assert.throws(()=>ballots(50,101));
});
test('promises and campaign enforce dates, replay and idempotence',()=>{
  const g=game(),c={type:'campaign',key:'industry',id:'focus'};
  const before=g.save();
  assert.throws(()=>g.dispatch(c));
  assert.equal(g.save(),before);
  g.dispatch({type:'promise',key:'defense',value:45,id:'pledge'});
  assert.throws(()=>g.dispatch({type:'promise',key:'education',value:85,id:'other'}));
  close(g,2);
  assert.equal(g.view().politics.pledges[0].status,'pendiente');
  const copy=restore(g.save());
  close(g,3);close(copy,3);
  assert.equal(g.view().politics.parties['Unión'].trust,42);
  assert.deepEqual(copy.read(),g.read());
  close(g,17);
  assert.throws(()=>g.dispatch(c));
  close(g,18);
  g.dispatch(c);
  assert.equal(g.dispatch(c),'duplicate');
  assert.throws(()=>g.dispatch({...c,id:'again'}));
  close(g,24);
  assert.throws(()=>g.dispatch({...c,id:'late'}));
  assert.deepEqual(restore(g.save()).read(),g.read());
});
test('two full terms, turnover and promises survive reloads and stepping speed',()=>{
  let weekly=game(),monthly=game();
  const issue=(id,type,key,value)=>{
    for(const g of [weekly,monthly])g.dispatch({id,type,key,value});
  };
  issue('education','promise','education',85);
  issue('reform','budget','education',85);
  issue('tax','rates','income',55);
  for(let m=1;m<=48;m++){
    if(m===25){
      issue('tax2','rates','income',18);
      issue('defense','promise','defense',40);
    }
    close(monthly,m);
    while(weekly.view().month<m){
      weekly.dispatch({type:'week',id:'w'+weekly.view().week});
      if([2,3,23,24,26,27,47].includes(weekly.view().month)){
        const snapshot=weekly.read();
        weekly=restore(weekly.save());
        assert.deepEqual(weekly.read(),snapshot);
      }
    }
    assert.deepEqual(weekly.read(),monthly.read());
  }
  const {elections,pledges}=weekly.view().politics;
  assert.equal(elections.length,2);
  assert.notEqual(elections[0].incoming,elections[0].outgoing);
  assert.deepEqual(pledges.map(p=>p.status),['cumplida','incumplida']);
  assert.notEqual(pledges[0].author,pledges[1].author);
  for(const e of elections){
    const t=e.totals;
    assert.equal(t.valid+t.invalid+t.abstentions,t.eligible);
    assert.equal(t.incumbent+t.opposition,t.valid);
    assert.equal(Object.keys(e.provinces).length,5);
  }
});
