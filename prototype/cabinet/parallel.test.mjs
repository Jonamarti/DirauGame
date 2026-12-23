import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,restore,cohortMean} from './engine.mjs';

test('#48b #49b: same exposure and independent support, no membership denominator',()=>{
  const rows=[[40,75,80,20,['A']],[30,10,70,30,['B']],[20,50,90,10,['A','B']],[10,0,60,50,[]]]
    .map(([people,exposure,satisfaction,support,groups],id)=>({id,people,exposure,satisfaction,support,groups}));
  assert.equal(cohortMean(rows,'exposure')*10,430);
  assert.equal(Math.round(cohortMean(rows,'exposure','A')*1000),66667);
  assert.equal(cohortMean(rows,'exposure','B')*10,260);
  assert.equal(cohortMean(rows,'satisfaction'),77);
  assert.equal(cohortMean(rows,'support'),24);
  assert.equal(cohortMean(rows,'support','missing'),null);
  assert.throws(()=>cohortMean([...rows,rows[0]],'support'));
  assert.throws(()=>cohortMean([{...rows[0],groups:['A','A']}],'support'));
  assert.throws(()=>cohortMean([{...rows[0],exposure:101}],'exposure'));
});
test('#60b debt survives turnover and #61b compensated differences remain observable',()=>{
  let g=createGame('republic',42,5);
  const act=(type,key,value)=>g.dispatch({type,key,value,id:type+key+g.view().month});
  act('promise','education',85);act('budget','education',85);act('rates','income',55);
  let debt=0;const weeks=[];
  for(let m=1;m<=48;m++){
    if(m===24||m===26)g.dispatch({type:'finance',id:'loan'+m,value:m===24?300:-180});
    if(m===25){act('rates','income',18);act('promise','defense',40)}
    g.dispatch({type:'month',id:'m'+m});
    const r=g.report(m-1);weeks.push(g.view().week);
    assert.equal(r.cash,r.openingBeforeOrders+r.capital+r.financing+r.cashFlow);
    debt+=r.financing;
    assert.equal(r.debt,debt);
    if([23,24,25,26,47,48].includes(m)){
      const copy=restore(g.save());
      assert.deepEqual(copy.read(),g.read());
      g=copy;
    }
  }
  assert.deepEqual([23,24,26,48].map(m=>g.report(m-1).cash),[5429,5893,5472,6076]);
  const original=g.read().reports,changed=structuredClone(original);
  const farm=changed[11].edges.filter(e=>e.to==='farm');
  assert.deepEqual(farm.slice(0,2).map(e=>e.points),[-18,1]);
  farm[0].points++;farm[1].points--;
  const first=original.findIndex((r,i)=>JSON.stringify(r.edges)!==JSON.stringify(changed[i].edges));
  assert.equal(first,11);
  assert.equal(original[first].support,changed[first].support);
  assert.equal(weeks[first],53);
});
