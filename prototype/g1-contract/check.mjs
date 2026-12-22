import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { begin, submit, step, advanceTo, save, load } from './contract.js';
const identities = JSON.parse(readFileSync(new URL('../g1-state/fixture.json',import.meta.url),'utf8'));
const command = (id,tick,sequence,units,expectedScore,actor='government-a') => ({id,actor,tick,sequence,payload:{units,expectedScore}});
const fixture = () => ({version:1,rules:'contract-bench-v1',date:'2026-01-24',seed:1,ticks:3,identities,commands:[
  command('one',1,0,2,0),command('bad',1,1,0,4),command('denied',1,2,2,4,'government-b'),command('stale',1,3,2,0),command('two',3,0,4,4)
]});
function initial(edit = () => {}) { const f = fixture(); edit(f); return begin(JSON.stringify(f)); }
const send = (s,c) => submit(s,JSON.stringify(c));
function corrupt(s,edit) { const raw=JSON.parse(save(s)); edit(raw); assert.throws(()=>load(JSON.stringify(raw)),/Invalid contract bench/); }
test('one snapshot owns civil time, identity, RNG and queue',()=>{
  const s=initial(); assert.equal(s.world.identities.population.total,1000); assert.equal(s.world.identities.state.governmentId,'government-a');
  assert.deepEqual(s.world.clock,{date:'2026-01-24',tick:0}); assert.equal(s.world.score,0); assert.equal(s.world.rng.draws,0); assert.equal(s.pending.length,5);
});
test('accepted and rejected commands share one ordered tick and real RNG',()=>{
  const s=step(initial()); assert.equal(s.world.score,4); assert.equal(s.world.rng.draws,1); assert.equal(s.world.clock.tick,1);
  assert.deepEqual(s.receipts.map(r=>[r.id,r.status,r.reason]),[['one','accepted',null],['bad','rejected','payload'],['denied','rejected','authority'],['stale','rejected','precondition']]);
  assert.equal(s.events.length,1); assert.deepEqual(s.events[0],{cause:'one',tick:1,sequence:0,phase:'commands',entityId:'state-a',before:0,after:4,units:2,sample:2,drawsBefore:0,drawsAfter:1});
});
test('an empty week closes a civil month without consuming randomness',()=>{
  const one=step(initial()),two=step(one); assert.deepEqual(two.world.clock,{date:'2026-02-07',tick:2});
  assert.deepEqual(two.closed,[{period:'2026-01',tick:2}]); assert.equal(two.world.rng,one.world.rng); assert.equal(two.world.score,one.world.score); assert.deepEqual(two.events,one.events);
  const end=step(two); assert.equal(end.world.score,11); assert.equal(end.world.rng.draws,2); assert.deepEqual(end.closed,two.closed); assert.equal(step(end),end);
});
test('all rejected commands preserve material state and RNG',()=>{
  const s=initial(f=>{f.commands=[command('no',1,0,1,0,'government-b'),command('zero',1,1,0,0),command('stale',1,2,1,1)];});
  const next=step(s); assert.equal(next.world.score,s.world.score); assert.equal(next.world.rng,s.world.rng); assert.equal(next.world.identities,s.world.identities); assert.deepEqual(next.events,[]); assert.equal(next.receipts.length,3);
});
test('save and resume at every civil tick retains full queue including future rejected orders',()=>{
  const s=initial(),end=advanceTo(s,3);
  for(let tick=0;tick<=3;tick++){
    const checkpoint=advanceTo(s,tick),restored=load(save(checkpoint)); assert.deepEqual(restored,checkpoint); assert.equal(save(restored),save(checkpoint));
    assert.deepEqual(advanceTo(restored,3),end);
  }
  assert.equal(load(save(s)).pending[1].payload.units,0);
});
test('accepted event contributions reconcile and share ordered causal IDs',()=>{
  const end=advanceTo(initial(),3); assert.equal(end.events.reduce((sum,e)=>sum+e.units+e.sample,0),end.world.score);
  assert.deepEqual(end.events.map(e=>[e.cause,e.tick,e.before,e.after]),[['one',1,0,4],['two',3,4,11]]);
  for(const event of end.events) assert.equal(event.before+event.units+event.sample,event.after);
});
test('duplicate and conflicting IDs are rejected or deduplicated even after a domain rejection',()=>{
  const s=initial(),before=send(s,fixture().commands[0]); assert.equal(before.status,'duplicate'); assert.equal(before.session,s);
  const restored=load(save(step(s))),bad=fixture().commands[1];
  for(const c of [fixture().commands[0],bad]) {const out=send(restored,c); assert.equal(out.status,'duplicate'); assert.equal(out.session,restored);}
  const out=send(restored,{...bad,payload:{...bad.payload,units:3}}); assert.equal(out.status,'conflict'); assert.equal(out.session,restored);
});
test('new commands queue in canonical order and survive replay after submission',()=>{
  const s=step(initial()),a=command('later',3,1,1,11),b=command('earlier',2,0,0,4);
  const first=send(s,a); assert.equal(first.status,'queued'); assert.equal(first.session.world,s.world);
  const left=send(first.session,b).session,right=send(send(s,b).session,a).session;
  assert.equal(save(left),save(right)); assert.deepEqual(left.pending.map(c=>c.id),['earlier','two','later']);
  assert.deepEqual(advanceTo(load(save(left)),3),advanceTo(left,3));
});
test('malformed, past or ambiguous submissions do not mutate a session',()=>{
  const s=step(initial());
  for(const c of [command('past',1,8,2,4),command('collision',3,0,2,4),command('outside',4,0,2,4),command('fraction',2,0,1.5,4)]) {const out=send(s,c);assert.equal(out.status,'invalid');assert.equal(out.session,s);}
  assert.equal(submit(s,'{').session,s); assert.throws(()=>advanceTo(s,0),/target/); assert.throws(()=>advanceTo(s,4),/target/);
});
test('corrupt saved world, future queue, receipts and events cannot replace a valid session',()=>{
  const s=step(initial()),before=save(s);
  for(const edit of [r=>r.version=2,r=>r.session.world.clock.date='2026-02-01',r=>r.session.world.rng.word++,r=>r.session.world.score++,r=>r.session.pending.pop(),r=>r.session.receipts.pop(),r=>r.session.events[0].sample++,r=>r.session.world.identities.population.total++,r=>r.session.scenario.seed=42]) corrupt(s,edit);
  assert.throws(()=>load('{'),SyntaxError); assert.equal(save(s),before); assert.deepEqual(load(before),s);
});
test('corrupted closed month history and command order cannot be normalized away',()=>{
  const s=advanceTo(initial(),2);
  corrupt(s,r=>r.session.closed[0].period='2026-02'); corrupt(s,r=>r.session.scenario.commands.reverse()); corrupt(s,r=>r.session.receipts.reverse());
});
test('scenario validates identity, version, time and command order before publication',()=>{
  for(const edit of [f=>f.version=2,f=>f.rules='future',f=>f.date='2023-02-29',f=>f.ticks=521,f=>f.seed=-1,f=>f.commands.reverse(),f=>f.commands[1].id=f.commands[0].id,f=>f.commands[1].sequence=0]) assert.throws(()=>initial(edit),RangeError);
  assert.throws(()=>initial(f=>{f.identities=structuredClone(f.identities);f.identities.population.total=999;}),/inconsistent population/);
});
test('zero and max duration, immutable publication and no global random or wall-clock',()=>{
  const zero=initial(f=>{f.ticks=0;f.commands=[];}); assert.equal(step(zero),zero); assert.deepEqual(load(save(zero)),zero);
  const long=initial(f=>{f.ticks=520;f.commands=[];});const end=advanceTo(long,520);assert.equal(end.world.clock.tick,520);assert.equal(end.world.rng.draws,0); assert.equal(new Set(end.closed.map(c=>c.period)).size,end.closed.length);
  function frozen(x){if(x&&typeof x==='object'){assert.ok(Object.isFrozen(x));Object.values(x).forEach(frozen);}}
  const expected=advanceTo(initial(),3),random=Math.random,now=Date.now;
  try {Math.random=Date.now=()=>{throw Error('global source');};const actual=advanceTo(initial(),3);assert.deepEqual(actual,expected);frozen(actual);}finally{Math.random=random;Date.now=now;}
});
test('authority follows the active government identity, not a hardcoded actor',()=>{
  const s=initial(f=>{f.identities=structuredClone(f.identities);f.identities.state.governmentId='government-b';f.commands=[command('old',1,0,2,0),command('new',1,1,2,0,'government-b')];});
  const next=step(s);assert.deepEqual(next.receipts.map(r=>r.reason),['authority',null]);assert.equal(next.world.score,4);assert.equal(next.world.rng.draws,1);assert.equal(next.world.identities,s.world.identities);
});
test('save comparison ignores object key order but not noncanonical numeric values',()=>{
  const s=step(initial()),encoded=save(s);
  function reverse(x){if(Array.isArray(x))return x.map(reverse);if(x&&typeof x==='object')return Object.fromEntries(Object.entries(x).reverse().map(([k,v])=>[k,reverse(v)]));return x;}
  assert.deepEqual(load(JSON.stringify(reverse(JSON.parse(encoded)))),s);
  assert.throws(()=>load(encoded.replace('"reason":null','"reason":1e309')),/noncanonical number/);
  assert.throws(()=>load(encoded.replace('"sequence":0','"sequence":-0')),/Invalid contract bench/);
});
