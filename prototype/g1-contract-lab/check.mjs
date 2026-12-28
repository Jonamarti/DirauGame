import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { begin, advanceTo, save } from '../g1-contract/contract.js';
import { openLab, capture, exportReport, verifyReport, compare } from './lab.js';
const path=fileURLToPath(new URL('./example.json',import.meta.url));
const text=readFileSync(path,'utf8');
const edit=fn=>{const f=JSON.parse(text);fn(f);return JSON.stringify(f);};
function finish(lab){let frame=lab.snapshot();while(!frame.result)frame=lab.step();return frame;}
const endOnly=f=>{f.assertions=[{id:'end',tick:f.scenario.ticks,query:{kind:'score'},expected:11}];};

test('LAB equals contract execution at every tick and stops at terminal',()=>{
  const lab=openLab(text),initial=begin(JSON.stringify(JSON.parse(text).scenario));
  for(let tick=0;tick<=3;tick++){
    const frame=lab.snapshot();assert.deepEqual(frame.session,advanceTo(initial,tick));
    if(tick<3){assert.equal(frame.result,null);lab.step();}
  }
  const end=lab.snapshot();assert.deepEqual(end.result,{status:'passed',id:'lab-contract-001',tick:3,checked:18});
  assert.equal(lab.step(),end);
});
test('manual reset returns exact initial snapshot and reproduces all results',()=>{
  const lab=openLab(text),zero=lab.snapshot(),one=lab.step(),end=finish(lab);
  assert.equal(lab.reset(),zero);assert.deepEqual(lab.step(),one);assert.deepEqual(finish(lab),end);
});
test('checkpoint and resume at all four ticks, including rejected future commands',()=>{
  const expected=finish(openLab(text));
  for(let tick=0;tick<=3;tick++){
    const lab=openLab(text);for(let n=0;n<tick;n++)lab.step();
    const before=lab.snapshot(),cp=lab.checkpoint(),restored=openLab(text);
    assert.equal(restored.restore(cp),true);assert.deepEqual(restored.snapshot(),before);assert.equal(restored.checkpoint(),cp);
    assert.deepEqual(finish(restored),expected);
  }
  assert.equal(openLab(text).snapshot().session.pending[1].payload.units,0);
});
test('failed checkpoint restores never change active state',()=>{
  const lab=openLab(text);lab.step();const before=lab.snapshot(),cp=lab.checkpoint();
  for(const change of [r=>r.format=2,r=>r.fixture.id='other',r=>r.fixture.assertions[0].expected=1,r=>r.checkpoint.session.world.rng.word++,r=>r.checkpoint.session.pending.pop(),r=>r.checkpoint.session.receipts.reverse()]){
    const r=JSON.parse(cp);change(r);assert.equal(lab.restore(JSON.stringify(r)),false);assert.equal(lab.snapshot(),before);
  }
  assert.equal(lab.restore('{'),false);assert.equal(lab.snapshot(),before);
});
test('a valid core checkpoint beyond a failed LAB assertion is rejected',()=>{
  const red=edit(f=>f.assertions.find(a=>a.id==='first-score').expected=5),lab=openLab(red);
  const before=lab.step();assert.equal(before.result.status,'assertion_failed');
  const r=JSON.parse(lab.checkpoint());r.checkpoint=JSON.parse(save(advanceTo(begin(JSON.stringify(r.fixture.scenario)),3)));
  assert.equal(lab.restore(JSON.stringify(r)),false);assert.equal(lab.snapshot(),before);
  const again=openLab(red);assert.equal(again.restore(lab.checkpoint()),true);assert.deepEqual(again.snapshot(),before);
});
test('first failure is chronological and then in declared assertion order',()=>{
  const red=edit(f=>{f.assertions.find(a=>a.id==='first-score').expected=5;f.assertions.find(a=>a.id==='first-delta').expected=6;f.assertions.find(a=>a.id==='final').expected=99;f.assertions.unshift(f.assertions.pop());});
  const result=finish(openLab(red)).result;assert.equal(result.status,'assertion_failed');assert.equal(result.tick,1);assert.equal(result.assertionId,'first-score');assert.equal(result.observed,4);assert.equal(result.checked,4);
});
test('absent receipt or event or closure is unexercised, not a zero',()=>{
  for(const query of [{kind:'event-delta',key:'bad'},{kind:'receipt-status',key:'absent'},{kind:'month-closed',key:'2026-02'}]){
    const red=edit(f=>f.assertions.push({id:'missing',tick:1,query,expected:query.kind==='receipt-status'?'accepted':0}));
    const result=finish(openLab(red)).result;assert.equal(result.status,'not_exercised');assert.equal(result.tick,1);assert.equal(result.assertionId,'missing');
  }
});
test('invalid metadata, schema, assertions and order fail before publication',()=>{
  for(const fn of [f=>f.version=2,f=>f.id='',f=>f.assertions=[],f=>f.assertions[1].id=f.assertions[0].id,f=>f.assertions[0].tick=4,f=>f.assertions[0].expected='0',f=>f.assertions[0].query.kind='unknown',f=>f.scenario.commands.reverse(),f=>f.scenario.commands[1].id='one',f=>f.scenario.seed=-1]){
    const frame=openLab(edit(fn)).snapshot();assert.equal(frame.result.status,'invalid_fixture');assert.equal(frame.session,null);
  }
  for(const input of ['{','null',' '.repeat(2_000_001),text.replace('"seed":1','"seed":-0')])assert.equal(openLab(input).snapshot().result.status,'invalid_fixture');
});
test('unsupported rules never execute an alternative',()=>{
  const lab=openLab(edit(f=>f.scenario.rules='future'));assert.equal(lab.snapshot().result.status,'unsupported_rules');assert.equal(lab.snapshot().session,null);assert.equal(lab.step(),lab.snapshot());assert.equal(lab.restore('{}'),false);
});
test('trace records rejection reasons, real contributions, dates and empty-week closure',()=>{
  const d=capture(text);assert.equal(d.status,'captured');assert.deepEqual(d.frames.map(f=>[f.tick,f.date,f.after,f.rng.draws]),[[0,'2026-01-24',0,0],[1,'2026-01-31',4,1],[2,'2026-02-07',4,1],[3,'2026-02-14',11,2]]);
  assert.deepEqual(d.frames[1].receipts.map(r=>r.reason),[null,'payload','authority','precondition']);assert.equal(d.frames[1].events.length,1);
  assert.deepEqual(d.frames[2].closed,[{period:'2026-01',tick:2}]);assert.deepEqual(d.frames[2].events,[]);
  for(const f of d.frames)assert.equal(f.before+f.events.reduce((sum,e)=>sum+e.units+e.sample,0),f.after);
});
test('report verification replays full fixture and detects tampering',()=>{
  const exported=exportReport(text);assert.ok(verifyReport(exported));assert.equal(exportReport(text),exported);
  for(const fn of [r=>r.frames[1].events[0].sample++,r=>r.frames[1].receipts.pop(),r=>r.frames[2].closed=[],r=>r.frames[0].rng.word++,r=>r.fixture.scenario.seed=2,r=>r.frames.reverse()]){
    const r=JSON.parse(exported);fn(r);assert.equal(verifyReport(JSON.stringify(r)),false);
  }
  assert.equal(verifyReport('{'),false);
  function reverse(x){if(Array.isArray(x))return x.map(reverse);if(x&&typeof x==='object')return Object.fromEntries(Object.entries(x).reverse().map(([k,v])=>[k,reverse(v)]));return x;}
  assert.equal(verifyReport(JSON.stringify(reverse(JSON.parse(exported)))),true);
});
test('first causal divergence despite identical material scores and RNG',()=>{
  const a=edit(endOnly),b=edit(f=>{endOnly(f);f.scenario.commands[0].id='other';});
  assert.deepEqual(capture(a).frames.map(f=>[f.after,f.rng]),capture(b).frames.map(f=>[f.after,f.rng]));
  const diff=compare(a,b);assert.equal(diff.status,'divergent');assert.equal(diff.tick,1);assert.equal(diff.field,'commands');
  assert.equal(compare(a,a).status,'same_trace');
});
test('comparison sees changed initial identities and dates before execution',()=>{
  const other=edit(f=>f.scenario.identities.state.governmentId='government-b');assert.deepEqual(compare(text,other),{status:'divergent',tick:0,field:'identities'});
  const date=edit(f=>f.scenario.date='2026-01-25');const diff=compare(text,date);assert.equal(diff.tick,0);assert.equal(diff.field,'date');
});
test('red prefixes and duration differences are not reported as full equality',()=>{
  const red=edit(f=>f.assertions.find(a=>a.id==='first-score').expected=5);
  assert.deepEqual(compare(text,red),{status:'incomplete',lastCommonTick:1});assert.equal(capture(red).frames.length,2);assert.ok(verifyReport(exportReport(red)));
  const longer=edit(f=>f.scenario.ticks=4);assert.deepEqual(compare(text,longer),{status:'different_duration',firstUnsharedTick:4});
  assert.equal(compare(text,'{').status,'unavailable');
});
test('zero-tick completion, immutable frames and isolated sessions',()=>{
  const zero=edit(f=>{f.scenario.ticks=0;f.scenario.commands=[];f.assertions=f.assertions.slice(0,1);});
  assert.equal(openLab(zero).snapshot().result.status,'passed');assert.equal(capture(zero).frames.length,1);
  const a=openLab(text),b=openLab(text);const frame=a.step();assert.equal(b.snapshot().session.world.clock.tick,0);
  function frozen(x){if(x&&typeof x==='object'){assert.ok(Object.isFrozen(x));Object.values(x).forEach(frozen);}}
  frozen(frame);frozen(a.fixture);assert.throws(()=>{frame.session.world.score=999;},TypeError);
});
test('CLI exports, verifies, compares and reports failures as nonzero',()=>{
  const cli=fileURLToPath(new URL('./cli.mjs',import.meta.url));
  const run=(...args)=>{const p=spawnSync(process.execPath,[cli,...args],{encoding:'utf8'});return {code:p.status,body:JSON.parse(p.stdout)};};
  const dir=mkdtempSync(join(tmpdir(),'dirau-contract-lab-'));
  try{const report=join(dir,'report.json'),bad=join(dir,'bad.json');writeFileSync(bad,edit(f=>f.assertions[0].expected=1));
    const exported=run('export',path);assert.equal(exported.code,0);writeFileSync(report,JSON.stringify(exported.body));
    assert.deepEqual(run('verify',report),{code:0,body:{verified:true}});assert.equal(run('run',path).body.checked,18);assert.equal(run('run',bad).code,1);assert.equal(run('compare',path,bad).code,1);assert.equal(run('unknown').code,1);
  }finally{rmSync(dir,{recursive:true,force:true});}
});

test('paused scheduler rejects invalid controls and ignores stale callbacks',async()=>{
  const { playback }=await import('./playback.mjs');
  const lab=openLab(text),initial=lab.snapshot(),calls=[];
  const clock={setTimeout(fn,ms){calls.push({fn,ms});return calls.length;},clearTimeout(){}};
  const timer=playback(clock,()=>lab.step());
  for(const speed of [0,-1,2,NaN,'1',null])assert.throws(()=>timer.play(speed),RangeError);
  assert.equal(calls.length,0);
  timer.play(1);
  assert.equal(calls[0].ms,1000);
  timer.pause();
  calls[0].fn();
  assert.equal(lab.snapshot(),initial);
  timer.play(1);
  timer.play(4);
  calls[1].fn();
  assert.equal(lab.snapshot(),initial);
  assert.equal(calls[2].ms,250);
  calls[2].fn();
  assert.equal(lab.snapshot().session.world.clock.tick,1);
  timer.pause();
  calls[3].fn();
  assert.equal(lab.snapshot().session.world.clock.tick,1);
});
test('both speeds equal manual steps and batch replay including the January closure',async()=>{
  const { playback }=await import('./playback.mjs');
  const scenario=begin(JSON.stringify(JSON.parse(text).scenario));
  for(const speed of [1,4]){
    const lab=openLab(text),manual=openLab(text);
    let next;
    const clock={setTimeout(fn){next=fn;return 0;},clearTimeout(){next=null;}};
    const timer=playback(clock,()=>lab.step());
    timer.play(speed);
    for(let tick=1;tick<=3;tick++){
      const fire=next;next=null;fire();
      assert.deepEqual(lab.snapshot(),manual.step());
      assert.equal(save(lab.snapshot().session),save(advanceTo(scenario,tick)));
    }
    assert.deepEqual(lab.snapshot().session.closed,[{period:'2026-01',tick:2}]);
    assert.equal(next,null);
    assert.equal(timer.running,false);
  }
});
