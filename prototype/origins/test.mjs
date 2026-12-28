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
