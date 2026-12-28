import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from './game.mjs';
const send=(g,type,data={})=>g.run(g.view().seq,{type,...data});
const pass=(g,hours)=>send(g,'advance',{hours});
function expedition(g,goods){
  send(g,'plan',{from:0,to:1,...goods});
  const id=g.view().trips.at(-1).id;
  send(g,'reserve',{id});
  send(g,'depart',{id});
}
const settlers={people:4,food:22,wood:10};
test('obra, segunda entrega, ampliación y crecimiento con servicio recurrente',()=>{
  let g=game();
  expedition(g,settlers);
  pass(g,11);
  assert.equal(g.view().towns.length,1);
  send(g,'next');
  assert.equal(g.view().towns[1].housing,0);
  expedition(g,{people:2,food:12,wood:4});
  g=game(g.save());
  pass(g,12);
  assert.equal(g.view().towns[1].food,30);
  pass(g,48);
  assert.ok(g.view().trips[0].workDone>0);
  assert.equal(g.view().towns[1].housing,0);
  pass(g,48);
  assert.equal(g.view().towns[1].housing,4);
  expedition(g,{people:2,food:14,repeat:true,backWood:1});
  send(g,'craft',{id:1,item:'house'});
  pass(g,12*24);
  assert.equal(g.view().towns[1].housing,8);
  assert.ok(g.view().towns[1].people>4);
  assert.ok(g.view().trips[2].runs>1);
  assert.deepEqual(game(g.save()).view(),g.view());
});
test('lotes, cola, cosecha y pasos coinciden incluso durante viajes',()=>{
  const a=game(),b=game();
  for(const g of [a,b])expedition(g,settlers);
  pass(a,720);
  for(let i=0;i<720;i++)pass(b,1);
  const {seq,...state}=a.view();
  assert.deepEqual({...b.view(),seq}, {seq,...state});
  assert.ok(state.towns[1].deficit>0);
});
test('una orden rechazada, duplicada o archivo dañado no altera la partida',()=>{
  const g=game(),order={type:'advance',hours:1};
  g.run(0,order);
  const file=g.save();
  g.run(0,order);
  assert.throws(()=>g.run(0,{type:'next'}));
  assert.throws(()=>pass(g,-1));
  assert.throws(()=>send(g,'craft',{id:0,item:'tool'}));
  const bad=JSON.parse(file);
  bad.state.clock.queue=[];
  assert.throws(()=>game(JSON.stringify(bad)));
  assert.equal(file,g.save());
});
test('la difusión habilita fabricación con coste material y de trabajo',()=>{
  const g=game();
  send(g,'assign',{id:0,node:0,people:3});
  pass(g,48);
  assert.equal(g.view().towns[0].tools,0);
  send(g,'craft',{id:0,item:'tool'});
  pass(g,24);
  assert.equal(g.view().towns[0].tools,1);
});
