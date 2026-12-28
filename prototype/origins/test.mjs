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
  const g=legacy();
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
  const g=legacy();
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
  const g=legacy();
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
    const g=legacy();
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

function legacy(){return origins(JSON.stringify({version:2,tribe:0,actions:[]}));}
test('citizens keep ideas, finish experiments and reproduce a closed community',()=>{
  const g=origins();
  for(const order of ['study:1','smoke','trade:3','teach:3','spy:3'])assert.throws(()=>act(g,order));
  act(g,'next');
  const first=g.view().science;
  assert.ok(first.nodes[4].idea);
  assert.ok(first.nodes[4].missing.length);
  assert.ok(first.nodes[0].remaining);
  const r=origins(g.save());
  for(let i=0;i<36;i++){
    for(const f of [g,r])act(f,'next');
    assert.deepEqual(g.view(),r.view());
    assert.ok(g.view().towns.every(t=>t.food>=0&&t.wood>=0));
  }
  assert.equal(g.view().learned.length,10);
  assert.equal(g.view().pacts.length,0);
  assert.equal(g.view().loss,1);
});
test('education and specialized practice influence different fields independently',()=>{
  const a=origins(),b=origins();
  act(a,'focus:2','school','next');
  act(b,'next');
  assert.ok(a.view().science.nodes[5].chance>b.view().science.nodes[5].chance);
  assert.ok(a.view().science.school>b.view().science.school);
  assert.equal(a.view().towns[0].food,b.view().towns[0].food-4);
  assert.equal(a.view().science.nodes[7].chance,0);
  assert.throws(()=>act(a,'focus:8'));
});
test('exchange needs contact, friendship and consent, barter cannot repeat in a season',()=>{
  const g=origins();
  act(g,'explore:3','pact:3');
  assert.throws(()=>act(g,'teach:3'));
  act(g,'next','next');
  const t=g.view().towns[0];
  act(g,'trade:3');
  assert.throws(()=>act(g,'trade:3'));
  assert.equal(g.view().towns[0].food,t.food-3);
  assert.equal(g.view().towns[0].wood,t.wood+1);
  assert.ok(g.view().science.bonus<=3);
  assert.throws(()=>act(g,'teach:3'));
  act(g,'next','next','next','next');
  assert.equal(g.view().science.relations[3].trusted,true);
  assert.equal(g.view().science.relations[3].sharing,false);
  act(g,'teach:3');
  assert.equal(g.view().science.relations[3].sharing,true);
  act(g,'teach:3');
  assert.equal(g.view().science.relations[3].sharing,false);
  assert.deepEqual(origins(g.save()).view(),g.view());
});

import {validateGraph} from './knowledge.mjs';
test('graph rejects unknown prerequisites, empty alternatives and circular references',()=>{
  assert.throws(()=>validateGraph([{requires:[[1]]}]));
  assert.throws(()=>validateGraph([{requires:[[]]}]));
  assert.throws(()=>validateGraph([{requires:[[1]]},{requires:[[0]]}]));
  validateGraph([{requires:[]},{requires:[[0]]},{requires:[[0,1]]}]);
});
test('a different seed changes observations, not the same replay or the technological horizon',()=>{
  const fires=new Set();
  for(let seed=1;seed<=32;seed++){
    const g=origins(undefined,0,seed);
    act(g,'next');
    const s=g.view();
    fires.add(s.science.nodes[1].idea);
    assert.ok(!s.science.nodes[7].idea&&!s.science.nodes[9].idea);
    assert.equal(s.science.fields.reduce((n,f)=>n+f.people,0),s.people);
    assert.deepEqual(origins(g.save()).view(),s);
  }
  assert.ok(fires.size>=3);
  assert.throws(()=>origins('{"version":3,"tribe":0,"actions":[]}'));
});
test('observations cost supplies, respect the cooldown and never grant a completed practice',()=>{
  const g=origins();
  act(g,'explore:3','pact:3','next','next','next','next');
  const before=g.view();
  act(g,'spy:3');
  assert.equal(g.view().towns[0].food,before.towns[0].food-6);
  assert.deepEqual(g.view().learned,before.learned);
  assert.throws(()=>act(g,'spy:3'));
  act(g,'next','next','next');
  assert.throws(()=>act(g,'spy:3'));
  act(g,'next','spy:3');
  assert.deepEqual(origins(g.save()).view(),g.view());
});
test('friendly explanations cannot bypass local trials or prerequisites',()=>{
  let transferred=false;
  for(let seed=0;seed<8;seed++){
    const g=origins(undefined,0,seed);
    act(g,'explore:3','pact:3');
    for(let i=0;i<6;i++)act(g,'next');
    act(g,'teach:3');
    for(let i=0;i<24;i++){
      const before=g.view();
      act(g,'next');
      const s=g.view();
      for(const [id,n] of s.science.nodes.entries()){
        if(n.done&&!before.science.nodes[id].done)assert.equal(before.science.nodes[id].remaining,1);
        if(n.taught)transferred=true;
        if(n.done||n.remaining)for(const clause of n.requires)assert.ok(clause.some(j=>s.learned.includes(j)));
      }
    }
  }
  assert.ok(transferred);
});

import {origins as historicalV1} from './fixtures/core-v1.mjs';
import {origins as historicalV2} from './fixtures/core-v2.mjs';
import {comparison,routes,tribes,seedCount} from './compare.mjs';

test('historical v1/v2 engines: every action and state, original save format and replay',()=>{
  const exercised={1:new Set(),2:new Set()};
  for(const version of [1,2])for(const tribe of (version===1?[0]:[0,1,2,3]))for(const directed of [false,true]){
    const empty=JSON.stringify(version===1?{version,actions:[]}:{version,tribe,actions:[]});
    const old=(version===1?historicalV1:historicalV2)(empty), current=origins(empty);
    const project=s=>{
      const {version:format,seed,science,scoutCost,...rest}=s;
      if(version===2)return rest;
      const {tribe,order,loss,...historical}=rest;
      assert.equal(loss,s.learned.includes(2)?2:10);
      return historical;
    };
    function verify(){
      const s=current.view();
      assert.equal(s.version,version);
      assert.deepEqual(project(s),old.view());
      assert.deepEqual(JSON.parse(current.save()),JSON.parse(old.save()));
      assert.deepEqual(origins(current.save()).view(),s);
      for(const bad of ['focus:0','school','trade:1','teach:1','spy:1',...(version===1?['smoke']:[])]){
        assert.throws(()=>act(current,bad));
        assert.throws(()=>act(old,bad));
      }
      assert.deepEqual(current.view(),s);
      assert.ok(s.towns.every(t=>t.food>=0&&t.wood>=0));
    }
    function step(a){
      assert.ok(old.view().choices.includes(a),version+' '+tribe+' '+a);
      act(old,a);act(current,a);exercised[version].add(a.split(':')[0]);verify();
    }
    verify();
    for(const cell of routes[tribe])step('explore:'+cell);
    const partner=old.view().cells[routes[tribe].at(-1)];
    step('pact:'+partner);
    if(directed){
      for(const a of ['study:1','next','next','study:2','next','next'])step(a);
    }else for(let i=0;i<4;i++)step('next');
    if(version===2){
      step('smoke');assert.equal(current.view().smoke.remaining,2);
      step('next');assert.equal(current.view().smoke.remaining,1);
      step('next');assert.equal(current.view().smoke.done,true);
    }
    let sent=false,changedJob=false;
    for(let season=0;season<65;season++){
      const s=old.view(),home=s.towns[0],choices=s.choices;
      if(choices.includes('build:'+home.id)&&home.space<105)step('build:'+home.id);
      if(!sent){
        const settle=old.view().choices.find(a=>a.startsWith('settle:'));
        if(settle){step(settle);sent=true;}
      }
      if(!changedJob&&old.view().choices.includes('job:'+home.id)){
        step('job:'+home.id);changedJob=true;
      }
      if(old.view().choices.includes('city:'+home.id))step('city:'+home.id);
      step('next');
    }
    assert.ok(sent&&changedJob);
  }
  for(const version of [1,2])for(const verb of ['next','explore','pact','study','build','settle','job','city'])assert.ok(exercised[version].has(verb),version+' '+verb);
  assert.ok(exercised[2].has('smoke'));
  assert.throws(()=>origins(JSON.stringify({version:1,actions:['next','next','next','next','smoke']})));
});

test('covert hints are not teaching, failure suspends consent, and saves preserve the seed',()=>{
  let foundHint=false,foundFailure=false;
  for(let seed=1;seed<=64&&!(foundHint&&foundFailure);seed++){
    const g=origins(undefined,0,seed);
    act(g,'explore:3','pact:3');
    for(let i=0;i<6;i++)act(g,'next');
    act(g,'teach:3');
    for(let season=6;season<=26;season++){
      const before=g.view();
      if(before.choices.includes('spy:3')){
        act(g,'spy:3');
        const after=g.view();
        assert.equal(after.towns[0].food,before.towns[0].food-6);
        assert.equal(after.science.relations[3].observed,season);
        assert.deepEqual(after.learned,before.learned);
        assert.throws(()=>act(g,'spy:3'));
        for(const [id,n] of after.science.nodes.entries()){
          const b=before.science.nodes[id];
          assert.equal(n.taught,b.taught);
          assert.equal(n.remaining,b.remaining);
          assert.equal(n.done,b.done);
          if(!b.idea&&n.idea==='Observación encubierta')foundHint=true;
        }
        if(after.news.startsWith('Descubiertos')){
          assert.equal(after.science.relations[3].trust,Math.max(0,before.science.relations[3].trust-4));
          assert.equal(after.science.relations[3].sharing,false);
          if(before.science.relations[3].sharing)foundFailure=true;
        }
        assert.equal(JSON.parse(g.save()).seed,seed);
        assert.deepEqual(origins(g.save()).view(),after);
      }
      act(g,'next');
      const s=g.view();
      for(const [id,n] of s.science.nodes.entries())if(n.done||n.remaining){
        for(const clause of n.requires)assert.ok(clause.some(j=>s.learned.includes(j)));
      }
    }
  }
  assert.ok(foundHint,'at least one observation reveals an idea without teaching');
  assert.ok(foundFailure,'a failed observation cancels active consent');
});

test('all four tribes progress without pacts, same comparison seeds and horizon',()=>{
  const rows=comparison();
  assert.equal(rows.length,tribes.length*5);
  for(const row of rows){
    assert.equal(row.finished+row.unfinished,seedCount);
    if(row.mode==='closed')assert.equal(row.finished,seedCount,row.tribe+' closed');
  }
});
