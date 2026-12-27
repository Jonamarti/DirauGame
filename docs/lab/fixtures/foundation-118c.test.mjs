import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { test } from 'node:test';

// Read-only contractual witnesses; no domain command handlers or scheduler.
const read = file => JSON.parse(readFileSync(new URL(file, import.meta.url), 'utf8'));
const a = read('./foundation-118a.json');
const b = read('./foundation-118b.cases.json');
const f = read('./foundation-118c.cases.json');
const {recipe:r, identity:i, snapshots:S} = f;
const nat = n => Number.isSafeInteger(n) && n >= 0;
const positive = n => nat(n) && n > 0;
const eq = (a,b) => JSON.stringify(a) === JSON.stringify(b);
const sum = xs => xs.reduce((s,n)=>s+n,0);
const validId = x => typeof x === 'string' && x.trim().length > 0;
const vec = x => Array.isArray(x) && x.length===3 && x.every(nat);
const step = (state,verb,missing) => {
  const row = a.transitions.find(([from,action]) => from===state && action===verb);
  return row && row[3].every(g=>!missing.includes(g)) ? row[2] : null;
};
// A receipt is compared to independently supplied owner execution, never to its own ETA.
function receiptOk(x,e,tick) {
  return validId(x.id) && positive(e.duration) && nat(e.depart) && nat(tick) && x.tick===tick &&
    tick===e.depart+e.duration && x.phase===2 && ['shipment','legExecution','profile','destination'].every(k=>validId(x[k])&&validId(e[k])&&x[k]===e[k]) &&
    x.destination===i.location && Array.isArray(x.lines)&&x.lines.length>0&&eq(x.lines,e.lines) &&
    x.lines.every(l=>Array.isArray(l)&&l.length===4&&validId(l[0])&&validId(l[1])&&positive(l[2])&&validId(l[3])) &&
    new Set(x.lines.map(l=>l[3])).size===x.lines.length;
}
function arrivalOk(x,p,tick) {
  return receiptOk(x,f.executions.arrival,tick) && validId(p.id) && p.project===i.project && p.shipment===x.shipment &&
    p.destination===i.location && p.tick===tick && eq(p.cohorts,b.profile.cohorts.slice(0,2).map(c=>[c[0],c[2]]));
}
function permitOk(p,tick) {
  return p.actor===i.actor && p.cell===i.cell && p.purpose==='foundation' && p.result==='allowed' && p.evaluatedAt===tick &&
    nat(tick) && nat(p.from) && (p.until===null || (nat(p.until)&&p.until>p.from&&tick<p.until)) && tick>=p.from;
}
function workFailures(x) {
  const missing=[];
  if (x.authority!==true) missing.push('authority');
  if (x.permission!==true) missing.push('foundation');
  if (x.space!==true) missing.push('space');
  // In this two-step profile, completed work has an actual previous work tick.
  const historyOk=!nat(x.completed)||(x.completed===0?x.previousWorkTick===null:
    nat(x.previousWorkTick)&&x.previousWorkTick>=r.firstWorkTick);
  if (!nat(x.work)||x.work<r.workPerStep||!nat(x.tick)||x.tick<r.firstWorkTick||!historyOk||
      (x.previousWorkTick!==null&&(!nat(x.previousWorkTick)||x.previousWorkTick>=x.tick))) missing.push('work');
  if (![x.stock,x.otherHeld,x.unusable].every(vec)||!x.stock.every((n,j)=>n-x.otherHeld[j]-x.unusable[j]>=r.perStep[j])) missing.push('materials');
  if (!nat(x.completed)||x.completed>=r.steps) missing.push('remainingWork');
  return missing;
}
const registrationOk = x => validId(x.receipt)&&x.project===i.project&&x.actor===i.actor&&x.cell===i.cell&&x.kind===r.kind&&x.id===i.settlement;

test('parent seed, recipe, manifest, arrival and population identity',()=>{
  assert.equal(f.version,1); assert.equal(f.seed,a.seed); assert.equal(f.seed,b.seed);
  assert.equal(a.version,3); assert.equal(b.version,1); assert.equal(r.steps,a.work.steps);
  assert.equal(r.version,1); assert.equal(r.toolMode,'consumable'); assert.deepEqual(r.perStep,[0,30,2]); assert.ok(positive(r.workPerStep));
  assert.deepEqual(r.perStep.map(n=>n*r.steps),[0,a.work.woodKg,a.work.toolsPieces]);
  assert.deepEqual(f.executions.arrival.lines.map(l=>l.slice(0,3)),b.request.lines);
  assert.equal(f.executions.arrival.depart,a.arrival.departTick); assert.equal(f.executions.arrival.depart+f.executions.arrival.duration,a.arrival.arriveTick);
  assert.equal(r.firstWorkTick,a.arrival.arriveTick+1);
  assert.deepEqual(S.arrived[2],b.snapshots.arrived.received);
  assert.deepEqual(b.snapshots.arrived.destination,[40,8]); assert.equal(sum(b.snapshots.arrived.origin),752);
  assert.equal(sum(b.snapshots.arrived.origin)+sum(b.snapshots.arrived.destination),800);
  assert.deepEqual(b.snapshots.arrived.transit,[0,0]); assert.ok(arrivalOk(f.receipts.arrival,f.peopleReceipt,3));
});
for(const [name,x,p,tick,expected] of f.arrivalCases) test('arrival '+name,()=>{
  assert.equal(arrivalOk({...f.receipts.arrival,...x},{...f.peopleReceipt,...p},tick),expected);
});
for(const [name,patch,tick,expected] of f.permitCases) test('permit '+name,()=>{
  assert.equal(permitOk({...f.permission,...patch},tick),expected);
});
for(const [name,patch,expected] of f.workCases) test('work '+name,()=>{
  const input={...structuredClone(f.workInput),...patch}, before=structuredClone(input);
  assert.deepEqual(workFailures(input),expected); assert.deepEqual(input,before);
});
for(const [name,patch,expected] of f.registrationCases) test('registration '+name,()=>{
  assert.equal(registrationOk({...f.registration,...patch}),expected);
});

test('replacement receipt comes from another physical execution, not from ETA or original arrival',()=>{
  const x=f.receipts.replacement,e=f.executions.replacement;
  assert.ok(receiptOk(x,e,6)); assert.ok(!receiptOk(x,e,5));
  assert.notEqual(x.id,f.receipts.arrival.id); assert.notEqual(e.shipment,f.executions.arrival.shipment);
  assert.deepEqual(x.lines.map(l=>l.slice(0,3)),[['tool','piece',2]]);
  for(const patch of [{legExecution:'other'},{tick:5},{destination:'other'},{lines:[['tool','piece',2,'lot-t']]}]) assert.ok(!receiptOk({...x,...patch},e,6));
});

for(const [name,s] of Object.entries(S)) test('snapshot '+name,()=>{
  const [state,completed,stock,used,other,extra,registry,last]=s;
  assert.equal(s.length,8); assert.ok(a.states.includes(state)); assert.ok(nat(completed)&&completed<=r.steps);
  assert.ok(vec(stock)&&vec(used)&&nat(other)&&nat(extra)); assert.deepEqual(used,r.perStep.map(n=>n*completed));
  assert.deepEqual(stock.map((n,j)=>n+used[j]+(j===2?other:0)),S.arrived[2].map((n,j)=>n+(j===2?extra:0)));
  assert.equal(stock[0],100); assert.equal(Math.floor(10000*completed/r.steps),a.work.progressBps[completed]);
  assert.deepEqual(registry,state==='operational'?[i.settlement]:[]);
  if(state==='operational') assert.equal(completed,r.steps);
  assert.ok(completed===0?last===null:nat(last)&&last>=r.firstWorkTick);
});

// Verify authored traces, not execute a reducer. Independent owner projections supply permission and stock facts.
for(const [name,rows] of Object.entries(f.traces)) test('trace '+name,()=>{
  const seen=new Map(), effects=[]; let previous='arrived', order=-1;
  for(const [action,tick,phase,from,to,id,missing,accepted] of rows){
    const at=id+' t'+tick+'/p'+phase;
    assert.ok(nat(tick)&&positive(phase)&&phase<=8&&tick*10+phase>=order,at); order=tick*10+phase;
    assert.equal(from,previous,at); previous=to;
    assert.ok(S[from]&&S[to],at); const x=S[from],y=S[to];
    assert.ok(missing.every(g=>a.guards.includes(g)),at);
    const signature=JSON.stringify([action,tick,phase,missing]);
    if(seen.has(id)){
      assert.equal(seen.get(id),signature,at); assert.equal(accepted,false,at); assert.deepEqual(y,x,at); continue;
    }
    seen.set(id,signature);
    if(action==='other-use'||action==='receive'){
      assert.equal(accepted,true,at); assert.deepEqual(missing,[],at);
      assert.equal(phase,action==='other-use'?3:2,at);
      const expected=structuredClone(x);
      if(action==='other-use'){assert.equal(tick,5,at); assert.ok(x[2][2]>=2,at); expected[2][2]-=2; expected[4]+=2;}
      else{assert.equal(id,f.receipts.replacement.id,at); assert.ok(receiptOk(f.receipts.replacement,f.executions.replacement,tick),at); expected[2][2]+=2; expected[5]+=2;}
      assert.deepEqual(y,expected,at); effects.push(action); continue;
    }
    assert.equal(phase,action==='wait'?2:6,at);
    const grant={...f.permission,evaluatedAt:tick,...(tick>=6?{from:6,until:9}:{}),...f.tracePermitOverrides[id]};
    const permission=permitOk(grant,tick);
    const input={...f.workInput,stock:x[2],completed:x[1],tick,previousWorkTick:x[7],permission};
    if(action==='work'||action==='resume'){
      const derived=workFailures(input).filter(g=>action==='work'||g!=='remainingWork');
      assert.deepEqual(missing,derived,at);
    }else if(action==='begin') assert.deepEqual(missing,permission?[]:['foundation'],at);
    else if(action==='finish'){
      const derived=[]; if(!permission) derived.push('foundation'); if(x[1]!==r.steps) derived.push('complete');
      if(id==='register-fails') derived.push('registration'); assert.deepEqual(missing,derived,at);
    }
    const target=step(x[0],action,missing);
    assert.equal(accepted,target!==null,at);
    if(!accepted){assert.deepEqual(y,x,at); continue;}
    const expected=structuredClone(x); expected[0]=target;
    if(action==='work'){
      expected[1]++; expected[2]=x[2].map((n,j)=>n-r.perStep[j]); expected[3]=x[3].map((n,j)=>n+r.perStep[j]); expected[7]=tick;
    }
    if(action==='finish'){
      assert.ok(registrationOk(f.registration),at); assert.deepEqual(x[6],[],at); expected[6]=[i.settlement];
    }
    assert.deepEqual(y,expected,at); effects.push(action);
  }
  const expected={normal:['begin','work','work','finish'],shortage:['begin','work','other-use','suspend','receive','resume','work','finish'],contact:['wait'],revocationPartial:['begin','work','suspend','resume','work','finish'],revocationComplete:['begin','work','work','suspend','finish']};
  assert.deepEqual(effects,expected[name]);
});

test('contact is not authority: same known admission; no report before receipt',()=>{
  const [w1,w2]=f.contactWorlds;
  assert.deepEqual(w1.publicPlan,w2.publicPlan); assert.deepEqual(w1.publicPlan,{targetRef:'known-B',admission:'accepted'});
  assert.deepEqual(w1.publicT3,[]); assert.deepEqual(w2.publicT3,w1.publicT3);
  assert.deepEqual(w1.publicT5,[]); assert.deepEqual(w2.publicT5,['contact-report']);
  assert.equal(w1.localResidents,0); assert.equal(w2.localResidents,80); assert.equal(w1.encounter,null);
  assert.deepEqual(w2.encounter,{id:'encounter-B',tick:3,phase:2,received:5});
  assert.equal(w1.permission,'allowed'); assert.equal(w2.permission,'needs-resolution');
  assert.equal(step(S[w2.stateT3][0],'begin',['foundation']),null);
  for(const world of f.contactWorlds){assert.deepEqual(S[world.stateT3][6],[]); assert.deepEqual(S[world.stateT3][2],S.arrived[2]); assert.equal(S[world.stateT3][1],0);}
  assert.equal(800+w2.localResidents,880); // separate local population, not new expedition members
});
test('no local food production is not a guard; capital is a distinct alternative',()=>{
  assert.equal(a.population.localFoodProduction,0); assert.equal(step('at-destination','begin',[]),'building');
  assert.ok(a.transitions.filter(row=>['begin','work','finish'].includes(row[1])).every(row=>!row[3].includes('localFoodProduction')));
  const c=f.capitalAlternative; assert.equal(c.toolMode,'capital'); assert.equal(c.usedTools,0); assert.equal(c.initialTools,c.installedTools+c.freeTools+c.usedTools); assert.equal(c.installedTools,4); assert.equal(c.woodUsed,60);
  assert.deepEqual(f.kinds.map(k=>k[0]),['temporal','military','civil']); assert.equal(f.kinds[2][1],r.id); assert.equal(new Set(f.kinds.map(k=>k[1])).size,3);
});

// Independent audit cases: matching malformed owner projections are not proof.
for(const [name,patch] of [
  ['empty-leg',{legExecution:''}], ['whitespace-leg',{legExecution:' '}], ['null-profile',{profile:null}],
  ['numeric-shipment',{shipment:123}], ['empty-manifest',{lines:[]}],
  ['non-array-manifest',{lines:null}], ['extra-line-field',{lines:[['tool','piece',2,'lot-r','extra']]}]
]) test('audit receipt '+name,()=>{
  const e={...f.executions.replacement,...patch}, x={...f.receipts.replacement,...patch};
  assert.equal(receiptOk(x,e,6),false);
});
for(const [name,patch,expected] of [
  ['first-step',{completed:0,previousWorkTick:null,tick:4},[]],
  ['next-step',{completed:1,previousWorkTick:4,tick:5},[]],
  ['missing-previous-tick',{completed:1,previousWorkTick:null},['work']],
  ['previous-before-first',{completed:1,previousWorkTick:3},['work']],
  ['history-with-zero-progress',{completed:0,previousWorkTick:4},['work']]
]) test('audit work '+name,()=>{
  assert.deepEqual(workFailures({...f.workInput,...patch}),expected);
});

test('audit: capital profile uses nonnegative exact quantities and the original manifest',()=>{
  const k=f.capitalAlternative;
  assert.ok([k.initialTools,k.usedTools,k.installedTools,k.freeTools,k.woodUsed].every(nat));
  assert.equal(k.initialTools,b.request.lines[2][2]);
  assert.equal(k.woodUsed,a.work.woodKg);
});
