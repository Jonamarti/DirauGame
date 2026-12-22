// Integration checks for compatible fixture interfaces, not the product motor.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { apply } from '../g0-headless/kernel.js';
import { initialClock, advanceWeeks } from '../g1-clock/clock.js';
import { createLabSession, runLab } from '../g1-lab/lab.js';
import { decodeSave, encodeSave, resume } from '../g1-save/save.js';
import { capture, exportDiagnostic, verifyExport } from '../g1-trace/trace.js';
const text = readFileSync(new URL('../g1-lab/example.json',import.meta.url),'utf8');
const fixture = () => JSON.parse(text);
function frames(input) {
  const session = createLabSession(input), all = [session.snapshot()];
  while (!all.at(-1).result) all.push(session.step());
  return all;
}
function checkpoint(frame, f) {
  // This bench serializes only remaining accepted-action candidates. A future
  // rejected command cannot be represented, and must fail rather than be lost.
  const pending = f.actions.filter(a=>a.tick > frame.scheduleTick).map((a,i)=>({id:a.id,units:a.units,sequence:frame.state.tick+i+1}));
  return decodeSave(JSON.stringify({version:1,rules:'g0-fixture-v1',seed:f.seed,state:frame.state,pending}));
}
function validFixture() {
  const f=fixture();
  f.actions=f.actions.filter(a=>a.id!=='bad');
  f.assertions=f.assertions.filter(a=>a.id!=='rejected');
  return f;
}
test('manual inspector, headless run and diagnostic share every published state',()=>{
  const all=frames(text), trace=capture(text);
  assert.equal(trace.status,'captured');
  assert.deepEqual(all.at(-1).result,runLab(text));
  assert.deepEqual(trace.result,all.at(-1).result);
  for(const [i,f] of all.entries()) {
    const t=trace.frames[i];
    assert.equal(t.tick,f.scheduleTick); assert.equal(t.after,f.state.score);
    assert.equal(t.rng,f.state.rng); assert.equal(t.acceptedCount,f.state.tick);
    assert.deepEqual(t.commands.map(c=>[c.id,c.status]),f.receipts.filter(r=>r.scheduleTick===i).map(r=>[r.id,r.status]));
  }
  assert.ok(verifyExport(exportDiagnostic(text)));
});
test('checkpoint every tick with valid future commands preserves material outcome and causal suffix',()=>{
  const f=validFixture(), input=JSON.stringify(f), all=frames(input), end=all.at(-1);
  assert.equal(end.result.status,'passed');
  for(const frame of all) {
    const restored=decodeSave(encodeSave(checkpoint(frame,f)));
    const result=resume(restored);
    assert.deepEqual(result.save.state,end.state);
    assert.deepEqual(result.events,end.events.slice(frame.events.length));
  }
});
test('a rejected action does not contaminate the accepted checkpoint after its execution',()=>{
  const all=frames(text), first=all[1], end=all.at(-1), f=fixture();
  assert.equal(first.receipts[1].status,'rejected');
  assert.equal(first.state.applied.length,1);
  const restored=decodeSave(encodeSave(checkpoint(first,f)));
  assert.equal(apply(restored.state,{id:'one',units:2}).kind,'duplicate');
  assert.deepEqual(resume(restored).save.state,end.state);
  assert.deepEqual(resume(restored).events,end.events.slice(1));
});
test('future rejected action is explicitly unsupported by the current save fixture',()=>{
  const initial=frames(text)[0];
  assert.throws(()=>checkpoint(initial,fixture()),/Invalid save: pending/);
  assert.equal(initial.state.tick,0);
});
test('civil calendar follows LAB ticks including a month closure during an empty tick',()=>{
  let clock=initialClock('2026-01-24'); const closed=[], dates=[clock.date];
  const all=frames(text);
  for(const frame of all.slice(1)) {
    const next=advanceWeeks(clock,1); clock=next.clock; closed.push(...next.closed); dates.push(clock.date);
    assert.equal(clock.tick,frame.scheduleTick);
  }
  assert.deepEqual(dates,['2026-01-24','2026-01-31','2026-02-07','2026-02-14']);
  assert.deepEqual(closed,[{period:'2026-01',tick:2}]);
  assert.equal(all[2].state.tick,1); assert.equal(all[2].state,all[1].state);
});
test('a terminal failed assertion exports only the observed prefix and remains reproducible',()=>{
  const f=fixture(); f.assertions[1].expected=6;
  const input=JSON.stringify(f), session=createLabSession(input), last=session.step(), trace=capture(input);
  assert.equal(last.result.status,'assertion_failed'); assert.equal(session.step(),last);
  assert.equal(trace.frames.length,2); assert.equal(trace.frames.at(-1).after,last.state.score);
  assert.deepEqual(trace.result,last.result); assert.ok(verifyExport(exportDiagnostic(input)));
});
