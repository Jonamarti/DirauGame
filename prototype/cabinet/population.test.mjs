import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createGame,restore,countOverlap,splitPopulation} from './engine.mjs';

test('#46a proportional split reconciles the five G1 provinces',()=>{
  const {population}=JSON.parse(readFileSync(new URL('../g1-state/fixture.json',import.meta.url)));
  const counts=population.residents.map(r=>splitPopulation(r.people,[33,67]).reduce((a,b)=>a+b));
  assert.deepEqual(counts,[300,250,200,150,100]);
  assert.equal(counts.reduce((a,b)=>a+b),population.total);
  assert.deepEqual(splitPopulation(1,[50,50]),[1,0]);
});
test('#46b/c LAB-003 overlapping memberships and impossible inputs',()=>{
  const rows=countOverlap(100,60,50,20);
  assert.deepEqual(rows,{onlyA:40,onlyB:30,both:20,neither:10,union:90});
  assert.deepEqual(JSON.parse(JSON.stringify(rows)),rows);
  for(const args of [[100,60,50,9],[100,60,50,51],[100,-1,50,0],[100,60,50,1.2]])
    assert.throws(()=>countOverlap(...args));
  for(const weights of [[-1,101],[40,50],[100.1,-.1],[]])assert.throws(()=>splitPopulation(20,weights));
  assert.throws(()=>splitPopulation(-1,[100]));
});
test('April employment forecast, contract, stable group counts and old saves',()=>{
  const g=createGame('republic',42,3,'supply');
  for(let i=0;i<3;i++)g.dispatch({type:'month',id:'m'+i});
  const baseline=g.save(),now=g.census(),next=g.census(true);
  assert.equal(now.unemployed,2400);
  assert.equal(next.unemployed,2900);
  assert.equal(next.provinces.ria.unemployed,1056);
  assert.equal(now.provinces.ria.unemployed,660);
  assert.ok(next.provinces.ria.rate>next.provinces.valle.rate);
  assert.equal(g.save(),baseline);
  g.dispatch({type:'imports',value:25,id:'import'});
  assert.equal(g.census(true).unemployed,2400);
  g.dispatch({type:'month',id:'april'});
  assert.deepEqual(g.census(),restore(g.save()).census());
  assert.equal(createGame().census().active,null);
});
test('20 years per territory with exact cohort, support and employment reconciliation',()=>{
  for(const scenario of ['autonomy','republic']){
    let g=createGame(scenario,42,3,'combined');
    for(let i=0;i<240;i++){
      if(i===120)g=restore(g.save());
      const predicted=g.census(true);
      g.dispatch({id:'close'+i,type:'month'});
      const c=g.census(),s=g.view();
      assert.deepEqual(c,predicted);
      assert.equal(c.people,78600);
      assert.equal(c.active,40000);
      assert.equal(c.employed,s.macro.employment);
      assert.equal(c.support,s.support);
      assert.equal(new Set(c.rows.map(r=>r.id)).size,c.rows.length);
      for(const [id,p] of Object.entries(c.provinces)){
        const rows=c.rows.filter(r=>r.province===id);
        assert.equal(rows.reduce((n,r)=>n+r.people,0),p.people);
        assert.ok(rows.every(r=>r.people>=0&&Number.isInteger(r.people)));
        assert.equal(p.employed+p.unemployed,p.active);
      }
    }
    assert.equal(g.view().term,11);
  }
});
