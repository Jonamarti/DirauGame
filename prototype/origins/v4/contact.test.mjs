import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from './game.mjs';

const order=(g,type,fields={})=>g.run(g.view().seq,{type,...fields});
const pass=(g,hours)=>order(g,'advance',{hours});
const talk=(g,action)=>order(g,'contact',{action});
function meet(){
  const g=game();
  order(g,'plan',{from:0,to:1,people:4,food:22,wood:10});
  order(g,'reserve',{id:1});
  order(g,'depart',{id:1});
  pass(g,24);
  return g;
}

test('la consulta no revela al vecino ni su inventario, el contacto no concede paso',()=>{
  const g=game();
  assert.equal(g.view().balance.people,50);
  assert.doesNotMatch(JSON.stringify(g.view()),/Nara|Nevero/);
  assert.throws(()=>talk(g,'pact'));
  const h=meet();
  assert.equal(h.view().contact.pass,false);
  assert.equal(h.view().contact.language,0);
  assert.equal(h.view().towns.length,2);
  assert.throws(()=>talk(h,'pact'));
  assert.throws(()=>talk(h,'union'));
});
test('trabajo lingüístico y decisión diferida, sin duplicar la población al integrarse',()=>{
  let g=meet();
  talk(g,'learn');
  pass(g,24);
  assert.equal(g.view().contact.language,8);
  assert.equal(g.view().towns[0].last.food,90);
  g=game(g.save());
  pass(g,48);
  talk(g,'pact');
  pass(g,47);
  assert.equal(g.view().contact.pass,false);
  pass(g,1);
  assert.equal(g.view().contact.pass,true);
  assert.equal(g.view().contact.control,'Nara');
  talk(g,'union');
  pass(g,47);
  const old=JSON.parse(g.save()).state;
  const before=old.towns.find(t=>t.id===3);
  assert.equal(g.view().towns.length,2);
  pass(g,1);
  const v=g.view();
  assert.equal(v.towns.length,3);
  assert.equal(v.contact.control,'Consejo común');
  assert.equal(v.towns.find(t=>t.id===3).identity,'Nara');
  assert.equal(v.balance.people,old.balance.people);
  assert.equal(v.towns.find(t=>t.id===3).people,before.people);
  assert.throws(()=>talk(g,'union'));
  assert.deepEqual(game(g.save()).view(),v);
});
test('disputa interrumpe los derechos y la mediación permite un nuevo acuerdo',()=>{
  const g=meet();
  talk(g,'learn');pass(g,72);
  talk(g,'pact');pass(g,48);
  talk(g,'claim');
  assert.equal(g.view().contact.pass,false);
  assert.throws(()=>talk(g,'union'));
  talk(g,'mediate');pass(g,48);
  assert.equal(g.view().contact.dispute,false);
  assert.equal(g.view().contact.control,'Nara');
});
test('la evacuación corta el contacto y conserva lo aprendido',()=>{
  const g=meet();
  talk(g,'learn');pass(g,24);
  order(g,'cancel',{id:1});pass(g,24);
  assert.equal(g.view().contact.present,false);
  assert.equal(g.view().contact.language,8);
  assert.throws(()=>talk(g,'learn'));
});

import first from '../fixtures/v4-first.json' with {type:'json'};
import {decide} from './contact.mjs';
test('la primera campaña v4 conserva sus propias reglas con el viaje en curso',()=>{
  const g=game(JSON.stringify(first));
  assert.deepEqual(JSON.parse(g.save()),first);
  pass(g,3);
  assert.equal(g.view().towns[1].people,4);
  pass(g,24);
  assert.equal(g.view().contact,undefined);
});

test('la decisión local puede rechazar el acuerdo por falta de alimentos',()=>{
  const g=meet();
  talk(g,'learn');pass(g,72);talk(g,'pact');
  const s=JSON.parse(g.save()).state;
  const event=s.clock.queue.find(e=>e.kind==='decision');
  s.clock.now=event.at;
  s.towns.find(t=>t.id===3).deficit=1;
  decide(s,event);
  assert.equal(s.contact.pass,false);
  assert.equal(s.contact.pending,null);
  assert.equal(s.contact.control,'Nara');
});
