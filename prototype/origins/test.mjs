import test from 'node:test';
import assert from 'node:assert/strict';
import {origins} from './core.mjs';
function act(g,...actions){
  for(const a of actions)g.run(g.view().turn,a);
}
test('no inherited provinces, hidden neighbors, no premature diplomacy or duplicate turn',()=>{
  const g=origins(), s=g.view();
  assert.equal(s.people,50);
  assert.deepEqual(s.towns.map(t=>t.id),[17]);
  assert.equal(s.cells[3],null);
  assert.deepEqual(s.contacts,[]);
  for(const bad of ['pact:3','settle:16','explore:0','build:17','study:3']){
    assert.throws(()=>act(g,bad));
    assert.deepEqual(g.view(),s);
  }
  act(g,'next');
  g.run(0,'next');
  assert.equal(g.view().season,1);
});
test('scouting reveals a neighbor without taking land, agreements need contact',()=>{
  const g=origins();
  act(g,'explore:3');
  assert.equal(g.view().cells[3],3);
  assert.deepEqual(g.view().contacts,[3]);
  act(g,'pact:3');
  assert.throws(()=>act(g,'settle:3'));
  assert.deepEqual(g.view().pacts,[3]);
});
test('remove settlers and supplies from origin, replay in transit and build only upon arrival',()=>{
  const g=origins();
  act(g,'next','next','build:17','next','next','next');
  const before=g.view();
  act(g,'settle:24');
  const s=g.view();
  assert.equal(s.people,before.people);
  assert.equal(s.towns[0].n,45);
  assert.equal(s.towns[0].food,before.towns[0].food-30);
  assert.equal(s.towns[0].wood,before.towns[0].wood-10);
  assert.equal(s.cells[24],-1);
  assert.throws(()=>act(g,'settle:24'));
  const r=origins(g.save());
  for(const f of [g,r])act(f,'next');
  assert.deepEqual(g.view(),r.view());
  assert.equal(g.view().cells[24],0);
  assert.equal(g.view().towns.length,2);
  assert.throws(()=>origins('{"version":1,"actions":["settle:3"]}'));
});
test('tech prerequisites, specialization, city and autonomous settlement',()=>{
  const g=origins();
  act(g,'study:1','next','next','study:2','next','next');
  assert.deepEqual(g.view().learned,[1,2]);
  for(let i=0;i<24;i++){
    act(g,'next');
    if(g.view().choices.includes('build:17')&&g.view().towns[0].space<100)act(g,'build:17');
  }
  act(g,'job:17','city:17');
  assert.ok(g.view().towns[0].city);
  assert.throws(()=>act(g,'city:17'));
  assert.ok(g.view().contacts.length);
  assert.equal(g.view().cells[10],3);
});
test('a rival expedition is visible only on explored land and does not confer ownership before arrival',()=>{
  const g=origins();
  for(let i=0;i<6;i++)act(g,'next');
  assert.deepEqual(g.view().incoming,[10]);
  assert.equal(g.view().cells[10],-1);
  assert.deepEqual(g.view().contacts,[]);
  act(g,'next');
  assert.deepEqual(g.view().contacts,[3]);
  assert.equal(g.view().cells[10],3);
});
test('four homelands and a legacy save keep their respective positions after replay',()=>{
  for(const [tribe,id] of [17,14,20,3].entries()){
    const g=origins(undefined,tribe);
    assert.equal(g.view().towns[0].id,id);
    assert.equal(g.view().people,50);
    for(const i of [[3],[16,17],[18,17],[17]][tribe])act(g,"explore:"+i);
    for(let i=0;i<8;i++)act(g,'next');
    assert.ok(g.view().contacts.length);
    assert.deepEqual(origins(g.save()).view(),g.view());
  }
  assert.equal(origins('{"version":1,"actions":["next"]}').view().tribe,0);
  assert.throws(()=>origins(undefined,4));
});
test('spoilage suggests smoking before prerequisites, two routes, costs once, replay',()=>{
  for(const path of [['next','next','next','next'],['study:1','next','next','study:2','next','next']]){
    const g=origins();
    assert.equal(g.view().smoke.idea,false);
    act(g,...path.slice(0,-1));
    assert.ok(g.view().smoke.idea);
    assert.throws(()=>act(g,'smoke'));
    act(g,'next');
    const before=g.view().towns[0];
    act(g,'smoke');
    assert.equal(g.view().towns[0].wood,before.wood-8);
    assert.equal(g.view().towns[0].food,before.food-12);
    assert.throws(()=>act(g,'smoke'));
    act(g,'next');
    assert.equal(g.view().smoke.done,false);
    const r=origins(g.save());
    act(g,'next');act(r,'next');
    assert.equal(g.view().smoke.done,true);
    assert.deepEqual(r.view(),g.view());
  }
});
