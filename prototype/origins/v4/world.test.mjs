import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from './game.mjs';
import {regions,sites,duration,route} from './world.mjs';
import valley from '../fixtures/v4-valley.json' with {type:'json'};

const send=(g,type,data={})=>g.run(g.view().seq,{type,...data});
const pass=(g,hours)=>send(g,'advance',{hours});
function expedition(g,to,load={}){
  send(g,'plan',{from:0,to,people:4,food:16,wood:16,...load});
  const id=g.view().trips.at(-1).id;
  send(g,'reserve',{id});
  send(g,'depart',{id});
}
test('25 regiones conectadas, cuatro lugares por región y distancias simétricas',()=>{
  assert.equal(regions.length,25);
  assert.equal(new Set(sites.map(s=>s.name)).size,100);
  assert.equal(duration(0,1),12);
  assert.equal(duration(1,2),6);
  assert.equal(duration(2,3),6);
  for(const a of regions){
    assert.equal(sites.filter(s=>s.region===a.id).length,4);
    for(const b of regions){
      if(a===b)continue;
      const path=route(a.id,b.id);
      assert.equal(path[0],a.id);
      assert.equal(path.at(-1),b.id);
      const h=duration(a.id*4,b.id*4);
      assert.ok(Number.isSafeInteger(h)&&h>0);
      assert.equal(h,duration(b.id*4,a.id*4));
    }
  }
});
test('todas las comunidades producen sin abrir su mapa, sin regalar información',()=>{
  const g=game(),before=JSON.parse(g.save()).state.locals;
  assert.equal(before.length,24);
  assert.equal(g.view().locals,undefined);
  assert.equal(g.view().reports.length,0);
  pass(g,24*7);
  const after=JSON.parse(g.save()).state.locals;
  after.forEach((t,i)=>{
    assert.ok(t.people>before[i].people);
    assert.ok(t.food>before[i].food);
    assert.equal(t.wood,before[i].wood+7*Math.floor(before[i].people/8));
  });
  assert.equal(g.view().balance.people,51);
  assert.equal(g.view().reports.length,0);
});
test('fundación y suministro entre regiones con entrega y regreso reales',()=>{
  let g=game();
  const to=96,h=duration(0,to);
  expedition(g,to);
  pass(g,h-1);
  assert.equal(g.view().towns.length,1);
  assert.equal(g.view().reports.length,0);
  g=game(g.save());
  pass(g,1);
  assert.equal(g.view().towns[1].id,to);
  assert.equal(g.view().reports[0].region,24);
  assert.equal(g.view().reports[0].food,undefined);
  pass(g,24*6);
  assert.ok(g.view().towns[1].operational);
  expedition(g,to,{food:24,wood:0,backWood:3});
  pass(g,h-1);
  assert.equal(g.view().trips[1].runs,0);
  pass(g,1);
  assert.equal(g.view().trips[1].runs,1);
  assert.equal(g.view().trips[1].phase,'returning');
  pass(g,h);
  assert.equal(g.view().trips[1].phase,'completed');
  assert.deepEqual(game(g.save()).view(),g.view());
});
test('rechazo atómico de lugares inexistentes u ocupados y expansión voluntaria del valle',()=>{
  const g=game(JSON.stringify(valley));
  assert.deepEqual(JSON.parse(g.save()),valley);
  assert.throws(()=>expedition(g,4));
  send(g,'expand');
  const current=g.save();
  for(const id of [7,99,100,-1,4.2])assert.throws(()=>expedition(g,id));
  assert.throws(()=>send(g,'expand'));
  assert.equal(g.save(),current);
  pass(g,3);
  assert.equal(g.view().towns[1].id,1);
  assert.deepEqual(game(g.save()).view(),g.view());
});
test('el mundo completo y su cosecha coinciden por lotes y pasos',()=>{
  const a=game(),b=game();
  for(const g of [a,b])expedition(g,42);
  pass(a,720);
  for(let i=0;i<720;i++)pass(b,1);
  assert.deepEqual(JSON.parse(a.save()).state,JSON.parse(b.save()).state);
});

test('25 regiones ocupadas a la vez, 24 fundaciones sin duplicar poblaciones',()=>{
  const g=game();
  pass(g,12*24);
  const initial=g.view().balance;
  for(let i=1;i<regions.length;i++)expedition(g,i*4,{people:1,wood:4,food:4});
  const outbound=g.view();
  assert.equal(outbound.trips.length,24);
  assert.equal(outbound.towns[0].people,initial.people-24);
  assert.equal(outbound.towns[0].wood,initial.wood-96);
  assert.deepEqual(outbound.balance,initial);
  const copy=game(g.save());
  pass(g,30*24);
  for(let i=0;i<30;i++)pass(copy,24);
  const v=g.view();
  assert.equal(v.towns.length,25);
  assert.ok(v.towns.every(t=>t.operational));
  assert.equal(v.reports.length,24);
  assert.equal(v.balance.people,v.towns.reduce((n,t)=>n+t.people,0));
  assert.deepEqual(JSON.parse(copy.save()).state,JSON.parse(g.save()).state);
});
