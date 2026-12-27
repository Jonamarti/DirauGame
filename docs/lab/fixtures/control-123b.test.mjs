// P0: a numerical oracle and witness checks, not a territorial engine.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const f = JSON.parse(readFileSync(new URL('./control-123b.cases.json', import.meta.url), 'utf8'));
const p = f.parameters;
const int = (v, max=Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(v) && !Object.is(v,-0) && v>=0 && v<=max;
const unique = xs => xs.length === new Set(xs).size;
const bp = v => int(v,p.maxBp);
const divide = (a,b,c) => Number(BigInt(a)*BigInt(b)/BigInt(c));
function target({presence,allocated,required,distance}) {
  assert.ok(bp(presence) && int(allocated) && int(required) && required>0 && allocated<=required);
  assert.ok(distance===null || int(distance));
  if(distance===null || distance>=p.rangeM) return 0;
  const coverage=divide(p.maxBp,allocated,required);
  const attenuation=divide(p.maxBp,p.rangeM-distance,p.rangeM);
  return divide(Math.min(presence,coverage),attenuation,p.maxBp);
}
function next(previous,t) {
  assert.ok(bp(previous) && bp(t));
  return previous<t ? Math.min(t,previous+p.gainBp) : Math.max(t,previous-p.lossBp);
}
function classify(scores) {
  assert.ok(unique(scores.map(s=>s.actor)) && scores.every(s=>f.actors.includes(s.actor)&&bp(s.value)));
  const eligible=scores.filter(s=>s.value>=p.controlBp).sort((a,b)=>b.value-a.value || (a.actor<b.actor?-1:a.actor>b.actor?1:0));
  if(!eligible.length) return {state:'uncontrolled',holders:[]};
  const near=eligible.filter(s=>eligible[0].value-s.value<p.marginBp);
  return {state:near.length>1?'disputed':'exclusive',holders:near.map(s=>s.actor).sort()};
}
// Check supplied routes, not pathfinding or authorization of actual movement.
function distance(path) {
  assert.ok(f.cells.includes(path.origin)&&f.cells.includes(path.destination),'unknown endpoint');
  if(path.links===null) return null;
  let at=path.origin, total=0;
  for(const id of path.links) {
    const e=f.links.find(e=>e.id===id);
    if(!e || e.from!==at || !e.open || !e.authorized) return null;
    total+=e.metres; assert.ok(int(total)); at=e.to;
  }
  return at===path.destination?total:null;
}
function budgetValid(rows,limits) {
  return unique(rows.map(x=>x.actor+':'+x.cell)) && rows.every(x=>f.actors.includes(x.actor)&&f.cells.includes(x.cell)&&int(x.units)) && f.actors.every(a=>int(limits[a])&&rows.filter(x=>x.actor===a).reduce((sum,x)=>sum+BigInt(x.units),0n)<=BigInt(limits[a]));
}
test('fixture identity and bounded parameters',()=>{
  assert.equal(f.id,'control-123b'); assert.equal(f.version,1); assert.equal(f.seed,123);
  assert.equal(p.maxBp,10000); assert.ok(int(p.rangeM)&&p.rangeM>0);
  for(const k of ['gainBp','lossBp','controlBp','marginBp']) assert.ok(bp(p[k])&&p[k]>0);
  assert.deepEqual(f.cells,['a','b','c']); assert.deepEqual(f.actors,['a1','a2']);
  assert.ok(unique(f.links.map(e=>e.id))&&f.links.every(e=>f.cells.includes(e.from)&&f.cells.includes(e.to)&&e.from!==e.to&&int(e.metres)&&e.metres>0&&typeof e.open==='boolean'&&typeof e.authorized==='boolean'));
});
for(const c of f.targetCases) test('target: '+c.id,()=>assert.equal(target(c.input),c.expected));
for(const c of f.pathCases) test('route: '+c.id,()=>assert.equal(distance(c),c.expected));
for(const c of f.budgetCases) test('budget: '+c.id,()=>assert.equal(budgetValid(c.rows,c.limits),c.expected));
for(const c of f.classCases) test('classification: '+c.id,()=>{
  assert.deepEqual(classify(c.scores),c.expected); assert.deepEqual(classify([...c.scores].reverse()),c.expected);
});
for(const c of f.stepCases) test('step: '+c.id,()=>assert.equal(next(c.previous,c.target),c.expected));
test('local control: only A of three cells',()=>{
  const result=Object.fromEntries(f.initial.map(c=>[c.cell,classify(c.scores)]));
  assert.deepEqual(result,f.initialExpected);
  assert.deepEqual(f.cells.filter(c=>result[c].state==='exclusive'&&result[c].holders.includes('a1')),['a']);
  assert.equal(f.cells.length,3); assert.ok(f.sharedUse.every(x=>x.cell==='b')); assert.equal(result.b.state,'uncontrolled');
});
test('link and presence raise influence, removal decays to zero',()=>{
  let previous=f.timeline.initial;
  for(const s of f.timeline.steps){
    const d=distance(f.pathCases.find(c=>c.id===s.path));
    const t=target({...s.input,distance:d}); assert.equal(t,s.target,'tick '+s.tick+' target');
    previous=next(previous,t); assert.equal(previous,s.expected,'tick '+s.tick+' influence');
    assert.deepEqual(classify([{actor:'a1',value:previous},{actor:'a2',value:0}]),s.control,'tick '+s.tick+' control');
  }
});
test('fortification and control do not alter legal title, residents or culture',()=>{
  const w=f.legalWitness; assert.notDeepEqual(w.after.control,w.before.control); assert.notDeepEqual(w.after.fortifications,w.before.fortifications);
  for(const k of ['sovereignty','rights','residents','war']) assert.deepEqual(w.after[k],w.before[k],k);
  assert.equal(w.after.control.b,'a1'); assert.equal(w.after.sovereignty.b,'a2');
  assert.equal(w.treaty.commandAuthorized,false); assert.equal(w.treaty.automaticTransfer,false); assert.equal(w.treaty.factualControl,'a1');
});
test('hidden changes do not replace the last report until authorized receipt',()=>{
  const k=f.knowledge; assert.notDeepEqual(k.worlds[0],k.worlds[1]);
  assert.deepEqual(k.before[0],k.before[1]); assert.equal(k.before[0].control,'unknown');
  assert.deepEqual(k.views[0],k.views[1]); assert.equal(k.views[1].control,'a2'); assert.equal(k.views[1].observedTick,0);
  assert.equal(k.views[2].control,'a1'); assert.equal(k.views[2].observedTick,1); assert.equal(k.views[2].receivedTick,2);
  for(const v of [...k.before,...k.views]) assert.ok(Object.keys(v).every(key=>['areaRef','control','observedTick','receivedTick'].includes(key)));
});
test('replay and domain integration remain not exercised',()=>assert.deepEqual(f.pending,['registry','knowledge','scheduler','replay','save-load','product-graph','calibration']));
test('invalid numerical inputs reject instead of clipping silently',()=>{
  const base={presence:10000,allocated:1,required:1,distance:0};
  for(const patch of [{presence:10001},{presence:-1},{allocated:2},{allocated:0.5},{required:0},{distance:-1},{distance:2**53}]) assert.throws(()=>target({...base,...patch}));
  assert.throws(()=>next(10001,0)); assert.throws(()=>classify([{actor:'a1',value:1},{actor:'a1',value:2}]));
});

test('A-02 invalid endpoints reject even for empty or absent paths',()=>{
  for(const path of [{origin:'outside',destination:'outside',links:[]},{origin:'outside',destination:'a',links:null},{origin:'a',destination:'outside',links:[]},{origin:'a',destination:'outside',links:['ab']}])assert.throws(()=>distance(path));
});
test('A-02 distinct known cells with no path are inaccessible, not local',()=>assert.equal(distance({origin:'a',destination:'b',links:[]}),null));
