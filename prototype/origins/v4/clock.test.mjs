import test from 'node:test';
import assert from 'node:assert/strict';
import {clock,schedule,advance,next,driver} from './clock.mjs';

test('inclusive deadlines, stable priority and recurring events survive replay',()=>{
  function run(step){
    let c=clock(), trace=[];
    for(const [h,p,k] of [[24,1,'day'],[24,0,'a'],[24,0,'b'],[25,0,'later']]) schedule(c,h,p,k);
    while(c.now<24){
      c=JSON.parse(JSON.stringify(c));
      advance(c,step,e=>{
        trace.push([c.now,e.kind]);
        if(e.kind==='day')schedule(c,24,1,'day');
      });
    }
    assert.deepEqual(trace,[[24,'a'],[24,'b'],[24,'day']]);
    assert.equal(next(c),1);
    return c;
  }
  assert.deepEqual(run(1),run(24));
});
test('invalid times and overflow do not mutate',()=>{
  const c=clock();
  for(const n of [0,-1,0.2,NaN,Infinity,2**53]){
    assert.throws(()=>schedule(c,n,0,'a'));
    assert.throws(()=>advance(c,n,()=>{}));
  }
  assert.deepEqual(c,clock());
  assert.throws(()=>next(c));
});
test('pause and replaced timers cannot advance',()=>{
  let h=0, callbacks=[];
  const speed=driver(()=>h++,(fn,ms)=>callbacks.push({fn,ms}),()=>{});
  speed(1);speed(4);callbacks[0].fn();assert.equal(h,0);
  assert.equal(callbacks[1].ms,250);
  callbacks[1].fn();speed(0);callbacks[2].fn();
  assert.equal(h,1);
  assert.throws(()=>speed(-1));
});
