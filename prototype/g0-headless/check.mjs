import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { newState, apply, query } from './kernel.js';
import { runFixture } from './scenario.js';

test('same fixture and seed produce exact trace twice',()=>{
 const first=runFixture();
 assert.deepEqual(first,{
  view:{tick:2,score:12},statuses:['accepted','rejected','duplicate','accepted'],
  events:[{tick:1,cause:'one',delta:5},{tick:2,cause:'two',delta:7}],
 });
 assert.deepEqual(runFixture(),first);
 // Distinct seeds can legitimately project to the same score modulo 5.
 const command={id:'a',units:3};
 assert.notEqual(apply(newState(42),command).state.rng,apply(newState(43),command).state.rng);
 assert.equal(JSON.stringify(first),JSON.stringify(runFixture()));
});
test('rejection does not change exact state or RNG; duplicate does not tick',()=>{
 const initial=newState(42), bad=apply(initial,{id:'x',units:0});
 assert.equal(bad.kind,'rejected');assert.equal(bad.state,initial);
 const one=apply(initial,{id:'x',units:4});
 assert.equal(one.kind,'accepted');assert.equal(query(one.state).tick,1);
 assert.notEqual(one.state.rng,initial.rng);
 const again=apply(one.state,{id:'x',units:4});
 assert.equal(again.kind,'duplicate');assert.equal(again.state,one.state);
 const conflict=apply(one.state,{id:'x',units:5});
 assert.equal(conflict.kind,'rejected');assert.equal(conflict.state,one.state);
});
test('query is independent; explicitly invalid seed is rejected',()=>{
 const state=newState(42);
 assert.equal(Object.isFrozen(query(state)),true);
 assert.throws(()=>newState(-1),RangeError);
 assert.throws(()=>newState(2**32),RangeError);
 for(const units of [NaN,Infinity,1.5,11])assert.equal(apply(state,{id:'ok',units}).state,state);
});
test('browser loads same emitted ES modules and displays the Node result',async()=>{
 const { chromium }=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,headless:true,args:['--no-sandbox']});
 try{
  const c=await b.newContext({viewport:{width:320,height:760},isMobile:true,hasTouch:true,deviceScaleFactor:1});
  await c.route('**/*',async r=>{
   const url=new URL(r.request().url()), name=url.pathname.slice(1);
   if(url.origin!=='https://dirau-fixture.test'||!['index.html','kernel.js','scenario.js'].includes(name))return r.abort();
   await r.fulfill({contentType:name.endsWith('html')?'text/html':'text/javascript',body:await readFile(new URL(name,import.meta.url))});
  });
  const p=await c.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(String(e)));
  const response=await p.goto('https://dirau-fixture.test/index.html');
  assert.equal(response.status(),200);
  assert.equal(await p.locator('output').textContent(),JSON.stringify(runFixture()));
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),320);
  assert.deepEqual(errors,[]);
 }finally{await b.close()}
});
