import test from 'node:test';
import assert from 'node:assert/strict';
import {town,free,hold,release,take,give} from './stock.mjs';

test('reservas incluidas en saldo, exclusivas y atómicas',()=>{
  const t=town(0,'Alba','meadow','home',10,10,20,0);
  hold(t,{people:5,food:12});
  assert.equal(t.people,10);
  assert.equal(free(t,'food'),8);
  const before=structuredClone(t);
  for(const f of [()=>hold(t,{people:1,food:9}),()=>release(t,{food:13}),
    ()=>take(t,{food:9}),()=>give(t,{food:-1}),()=>take(t,{people:.5}),
    ()=>give(t,{food:Number.MAX_SAFE_INTEGER}),()=>take(t,{gold:0})]){
    assert.throws(f);
    assert.deepEqual(t,before);
  }
  release(t,{people:5,food:12});
  take(t,{people:5,food:12});
  assert.equal(t.food,8);
  assert.equal(t.people,5);
});
