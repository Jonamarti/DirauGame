// Preflight only: compare supplied public outputs and checkpoint metadata, never run a domain.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
const read=name=>readFileSync(new URL(name,import.meta.url));
const load=name=>JSON.parse(read(name));
const d=load('./exploration-117d.cases.json');
const a=load('./exploration-117a.json'),b=load('./exploration-117b.cases.json'),c=load('./exploration-117c.cases.json');
const row=id=>b.trace.find(r=>r.id===id);
const earlier=(x,y)=>x.tick<y.tick||(x.tick===y.tick&&x.phase<y.phase);
const keys=['fragments','contacts','options','reports','geometryRefs','hitboxRefs','routePreview','decision','errors','notifications'].sort();
const knowledge=p=>Object.fromEntries(['fragments','contacts','options','reports'].map(k=>[k,p[k]]));
const profile=id=>d.profiles[id];
const boundary={tick:a.receipt.receivedTick,phase:a.receipt.publicationPhase};
const empty={fragments:[],contacts:[],options:[],reports:[]};

test('pins earlier fixtures and references the owner suites without duplicating them',()=>{
  for(const [name,sha] of Object.entries(d.baseFixtures)){
    const bytes=read(name);
    assert.equal(createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex'),sha);
  }
  assert.equal(d.seed,a.seed); assert.equal(d.seed,b.seed); assert.equal(d.seed,c.seed); assert.equal(d.version,1);
  assert.deepEqual(d.cwDependencies.map(x=>[x.issue,x.seed,x.id]),[[105,101,'CW-LAB-01'],[106,102,'CW-LAB-02'],[107,103,'CW-LAB-03']]);
  assert.ok(d.cwDependencies.every(x=>x.status==='not-exercised'));
});
test('admission witness is equal despite different material occupancy and geometry',()=>{
  const [x,y]=a.materialAlternatives;
  assert.notEqual(x.hiddenResidents,y.hiddenResidents); assert.notEqual(x.hiddenGeometryRef,y.hiddenGeometryRef);
  assert.deepEqual(d.admissions.W1,x.publicAdmission); assert.deepEqual(d.admissions.W2,y.publicAdmission);
  assert.deepEqual(d.admissions.W1,d.admissions.W2);
});
// Compare full sample profiles, not just knowledge deltas, and reject equal leaks as well.
for(const q of d.comparisons)test(`public boundary witness: t${q.tick}/p${q.phase}`,()=>{
  const x=profile(q.W1),y=profile(q.W2),z=profile(q.B),before=earlier(q,boundary);
  const base=c.publicViews.find(v=>v.tick===q.tick&&v.phase===q.phase);
  for(const p of [x,y,z]){
    assert.deepEqual(Object.keys(p).sort(),keys);
    assert.equal(p.routePreview,'uncertain'); assert.deepEqual(p.errors,[]);
    assert.deepEqual(p.geometryRefs,p.fragments); assert.deepEqual(p.hitboxRefs,p.fragments);
    assert.deepEqual(p.notifications,p.reports);
  }
  if(before){assert.deepEqual(x,y);assert.deepEqual(knowledge(x),empty);assert.deepEqual(knowledge(y),empty);assert.equal(x.decision,'wait-for-report');}
  else{assert.equal(x.decision,'review-observation');assert.equal(y.decision,'review-observation');assert.notDeepEqual(x,y);assert.ok(base);}
  if(base){assert.deepEqual(knowledge(x),base.W1);assert.deepEqual(knowledge(y),base.W2);}
  assert.deepEqual(knowledge(z),empty); assert.equal(z.decision,'wait-for-report');
});
test('first declared difference occurs only at receipt publication',()=>{
  for(let i=1;i<d.comparisons.length;i++)assert.ok(earlier(d.comparisons[i-1],d.comparisons[i]));
  const q=d.comparisons.find(v=>JSON.stringify(profile(v.W1))!==JSON.stringify(profile(v.W2)));
  assert.deepEqual({tick:q.tick,phase:q.phase},d.expectedFirstPublicDifference);
  assert.deepEqual(d.expectedFirstPublicDifference,boundary);
});
test('late receipt preserves observed age and the owner-supplied freshness oracle',()=>{
  const q=d.oldReport;
  assert.equal(q.observedTick,a.observation.observedTick); assert.equal(q.receivedTick,b.delayedReport.receivedTick);
  assert.ok(q.queryTick>=q.receivedTick && q.receivedTick>q.observedTick);
  assert.equal(q.queryTick-q.observedTick,q.expectedAge); assert.notEqual(q.queryTick-q.receivedTick,q.expectedAge);
  // Match the explicit H=4, age=4 reference of #107; no freshness formula here.
  assert.deepEqual([q.halfLifeTicks,q.expectedAge,q.expectedFreshnessBp,q.ownerOracle],[4,4,5000,'CW-LAB-03']);
});
test('late political report and economic report do not replace the declared newer political record',()=>{
  const q=d.lateHistory;
  assert.equal(q.newer.topic,q.late.topic); assert.notEqual(q.other.topic,q.newer.topic);
  assert.ok(q.late.observedTick<q.newer.observedTick && q.late.receivedTick>q.newer.receivedTick);
  assert.equal(q.expectedPoliticalRef,q.newer.id); assert.deepEqual(q.expectedHistoryRefs,[q.late.id,q.newer.id]);
  assert.equal(q.expectedPoliticalAge,q.queryTick-q.newer.observedTick);
});
test('failed return witness keeps the group and captured report out of published knowledge',()=>{
  const q=d.failedReturn,r=b.delayedReturn.blocked;
  assert.ok(earlier(r,q)); assert.equal(q.state,r.state);
  for(const k of ['people','grain','tool','report'])assert.deepEqual(q[k],r[k]);
  assert.equal(q.people.reduce((n,x)=>n+x,0),100); assert.deepEqual(q.report,[1,0,0]);
  assert.deepEqual(knowledge(profile(q.A)),empty); assert.deepEqual(knowledge(profile(q.B)),empty);
});
for(const q of d.checkpoints)test(`checkpoint metadata: t${q.tick}`,()=>{
  const r=row(q.traceRef);
  assert.equal(q.tick,r.tick);assert.ok(q.phase>=r.phase);assert.equal(q.phase,8);
  for(const k of ['people','grain','tool','report'])assert.deepEqual(q[k],r[k]);
  assert.deepEqual(q.processedIds,a.commands.filter(x=>x.tick<=q.tick).map(x=>x.id));
  assert.deepEqual(q.pendingIds,a.commands.filter(x=>x.tick>q.tick).map(x=>x.id));
  assert.deepEqual(q.draftRefs,q.report[0]&&!q.report[1]?[a.observation.draftRef]:[]);
  assert.deepEqual(q.receivedRefs,q.report[1]?[a.receipt.reportRef]:[]);
  assert.deepEqual(q.pendingReceiptRefs,q.tick===2?['arrival-1']:q.tick===4?['return-arrival',a.receipt.reportRef]:[]);
  assert.equal(q.expectedFinalRef,'publish');assert.equal(row(q.expectedFinalRef).tick,5);
  // JSON round trip of metadata, not a product save or a resumed execution.
  assert.deepEqual(JSON.parse(JSON.stringify(q)),q);
});
test('repeat and conflicting command witnesses keep the same ID but distinct payload semantics',()=>{
  const q=d.repeat;
  assert.deepEqual(q.original,a.commands.find(x=>x.intent==='launch')); assert.deepEqual(q.same,q.original);
  assert.equal(q.conflict.id,q.original.id);assert.notDeepEqual(q.conflict,q.original);
  assert.equal(q.expectedReceiptRef,'receipt-launch');assert.equal(q.expectedDepartures,1);assert.equal(q.expectedConflict,'no-material-effect');
});
test('optional integrations and runtime explicitly remain unexercised',()=>{
  assert.deepEqual(d.integration.map(x=>x.issue),[108,109,111,112,113]);
  assert.equal(d.pendingExecution.status,'not-exercised');assert.ok(d.pendingExecution.checks.length>0);
});
