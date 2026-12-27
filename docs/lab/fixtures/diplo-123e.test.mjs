// LAB DIPLO preflight: validate independent scenario witnesses, not a simulator or save format.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
const read=name=>readFileSync(new URL(name,import.meta.url));
const parse=name=>JSON.parse(read(name));
const gitBlob=data=>createHash('sha1').update('blob '+data.length+'\0').update(data).digest('hex');
const f=parse('./diplo-123e.cases.json'), a=parse('./agreement-123a.json'), b=parse('./control-123b.cases.json'), c=parse('./agreement-123c.cases.json'), d=parse('./ultimatum-123d.cases.json');
const unique=xs=>xs.length===new Set(xs).size;
const pick=(xs,id)=>{const x=xs.find(x=>x.id===id); assert.ok(x,id); return x;};
const keys=(obj,expected)=>assert.deepEqual(Object.keys(obj).sort(),[...expected].sort());
// Compare supplied traces, never execute a command. Object key order is immaterial; array order is not.
function diffPath(x,y,path='') {
  if(isDeepStrictEqual(x,y)) return null;
  if(x===null || y===null || typeof x!=='object' || typeof y!=='object' || Array.isArray(x)!==Array.isArray(y)) return path||'$';
  if(Array.isArray(x)) {
    if(x.length!==y.length) return (path||'$')+'.length';
    for(let i=0;i<x.length;i++){const p=diffPath(x[i],y[i],path+'['+i+']');if(p!==null)return p;}
  } else {
    const ks=[...new Set([...Object.keys(x),...Object.keys(y)])].sort();
    for(const k of ks){const p=diffPath(x[k],y[k],path?path+'.'+k:k);if(p!==null)return p;}
  }
  return path||'$';
}
function validateTrace(xs) {
  assert.ok(Array.isArray(xs)&&xs.length>0);
  for(let i=0;i<xs.length;i++) assert.ok(Number.isSafeInteger(xs[i].tick)&&xs[i].tick>=0&&(!i||xs[i].tick===xs[i-1].tick+1),'trace ticks must be consecutive');
}
function firstDifference(xs,ys) {
  validateTrace(xs);validateTrace(ys);
  assert.equal(xs.length,ys.length,'trace lengths');assert.equal(xs[0].tick,ys[0].tick,'trace start');
  for(let i=0;i<xs.length;i++){const path=diffPath(xs[i],ys[i]);if(path!==null)return {tick:xs[i].tick,path};}
  return null;
}
test('manifest pins all eight parent fixture/test blobs',()=>{
  assert.equal(f.id,'LAB-DIPLO');assert.equal(f.version,2);assert.equal(f.seed,123);assert.equal(f.status,'preflight-only');
  assert.equal(Object.keys(f.parents).length,8);
  for(const [name,sha] of Object.entries(f.parents))assert.equal(gitBlob(read('./'+name)),sha,name);
  assert.deepEqual([a.seed,b.seed,c.seed,d.seed],[123,123,123,123]);
});
test('five separate scenarios, not merged actor or world registries',()=>assert.deepEqual(f.scenarios,['seasonal-dispute','consented-enclave','intrusion-contact','ultimatum-three-responses','cession-no-movement']));
for(const w of f.seasonal.cases)test('seasonal boundary: t'+w.tick,()=>{
  const s=f.seasonal;assert.equal(s.residents,0);assert.equal(s.control,null);assert.equal(s.claimant,'c2');assert.deepEqual(s.users,['c1','c2']);
  assert.equal(w.active,w.tick>=s.fromTick&&w.tick<s.untilTick?s.users.length:0);
});
test('seasonal window matches the pinned 116a candidate',()=>{
  assert.deepEqual(f.externalReference,{issue:116,sha:'889427bd71707a30eb98d4393203d7cd91aeed03',blob:'4d8813755558c2d4aea25da8d4295b757f1a1f74',scope:'seasonal-window-only'});
  assert.equal(a.dates[f.seasonal.fromTick],'2026-01-08');assert.equal(a.dates[f.seasonal.untilTick],'2026-01-22');assert.deepEqual(f.seasonal.cases.map(x=>x.active),[0,2,2,0,0]);
});
test('shared use and claim do not confer exclusive control',()=>{
  assert.deepEqual(b.initialExpected.b,{state:'uncontrolled',holders:[]});assert.equal(b.sharedUse.length,2);
  assert.deepEqual(f.seasonal.disputeCases.map(id=>pick(b.classCases,id).expected.state),['disputed','disputed','exclusive']);
  assert.deepEqual(Object.keys(b.initialExpected).filter(k=>b.initialExpected[k].holders.includes('a1')),['a']);
});
test('enclave consent precedes explicit atomic application',()=>{
  const e=f.enclave;assert.equal(e.agreementRef,'ag1:r1');assert.equal(e.cell,'b');assert.equal(e.founder,'c1');assert.equal(e.applicationTick,e.fromTick);
  assert.equal(a.witnesses.accepted.committedTransactions,0);assert.equal(a.witnesses.accepted.application,'pending');
  assert.equal(a.witnesses.applied.committedTransactions,1);assert.deepEqual(e.effects,[...a.witnesses.applied.after.rights,...a.witnesses.applied.after.paidObligations]);
  assert.deepEqual(pick(c.applications,'unpaid').expected,['rejected',0]);assert.deepEqual(pick(c.applications,'new-id-already-applied').expected,['rejected',0]);
  assert.equal(e.sovereigntyChanged,false);assert.deepEqual(a.witnesses.initial.sovereignty,a.witnesses.applied.after.sovereignty);
});
for(const w of f.enclave.foundations)test('enclave foundation witness: t'+w.tick,()=>{
  const e=f.enclave;const term=pick(a.agreement.terms,'term2');assert.equal(term.beneficiaryId,e.founder);assert.ok(term.cellIds.includes(e.cell));assert.equal(term.purpose,'foundation');
  assert.equal(term.from,a.dates[e.fromTick]);assert.equal(term.until,a.dates[e.untilTick]);
  const allowed=w.tick>=e.applicationTick && a.dates[w.tick]>=term.from && a.dates[w.tick]<term.until;
  assert.equal(w.authorized,allowed);assert.equal(w.mayBuild,allowed); // other foundation guards assumed ready
});
test('enclave not a grant for another purpose or acceptance alone',()=>assert.deepEqual(f.enclave.permissionCases.map(id=>pick(c.access,id).allowed),[false,true,false,false]));
test('actual intrusion contact may cause dispute but not a settlement, annexation or war',()=>{
  const q=f.contact;assert.equal(q.internal.access,'denied');assert.equal(q.internal.contact,true);assert.equal(q.internal.disputeCause,q.contactRef);
  assert.notEqual(q.disputeRef,q.contactRef);assert.equal(q.internal.settlementsCreated,0);assert.equal(q.internal.sovereigntyChanged,false);assert.equal(q.internal.war,false);
});
for(const v of f.contact.views)test('contact publication: t'+v.tick,()=>{
  const q=f.contact;keys(v,['tick','observer','areaRef','admission','knowledge','reports']);assert.equal(v.observer,q.actor);assert.equal(v.admission,'queued');
  const visible=v.tick>=q.receivedTick;assert.equal(v.knowledge,visible?'reported':'unknown');assert.equal(v.reports.length,visible?1:0);
  for(const r of v.reports){keys(r,['id','value','observedTick','receivedTick']);assert.equal(r.observedTick,q.observedTick);assert.equal(r.receivedTick,q.receivedTick);assert.ok(r.observedTick<r.receivedTick);assert.equal(r.value,'contact-reported');assert.equal(r.id,'known-contact-1');}
  assert.ok(!JSON.stringify(v).includes(q.contactRef));assert.ok(!JSON.stringify(v).includes(q.disputeRef));
});
test('contact has a distinct observation and delivery boundary',()=>{const q=f.contact;validateTrace(q.views);assert.deepEqual(q.views.map(x=>x.tick),[2,3,4]);assert.equal(q.observedTick,3);assert.equal(q.receivedTick,4);});
test('other observer receives no automatic contact report',()=>{const v=f.contact.otherObserver;assert.notEqual(v.observer,f.contact.actor);assert.equal(v.knowledge,'unknown');assert.deepEqual(v.reports,[]);});
for(const w of f.ultimatum.cases)test('ultimatum parent oracle: '+w.id,()=>assert.deepEqual([...w.utilities,w.choice],pick(d.utilityCases,w.id).expected));
test('issue never starts war or grants territory',()=>{
  assert.deepEqual(f.ultimatum.issuedEffects,d.materialWitness.issued);assert.equal(f.ultimatum.issuedEffects.war,false);assert.deepEqual(f.ultimatum.issuedEffects.territorialEffects,[]);
  for(const key of ['issued','accepted','rejected','countered','expired','withdrawn'])assert.equal(d.materialWitness[key].war,false);
});
test('conflict unavailable: only pending handoff',()=>assert.deepEqual(f.ultimatum.handoff,d.handoffCases[0]));
test('cession preserves all residents, affiliations, culture and citizenship',()=>{
  const w=f.cession,initial=a.witnesses.initial,after=a.witnesses.cession.after;
  assert.equal(w.beforeHolder,initial.sovereignty[w.cell]);assert.equal(w.afterHolder,after.sovereignty[w.cell]);assert.notEqual(w.beforeHolder,w.afterHolder);
  assert.deepEqual(w.residents,initial.residents);assert.deepEqual(w.residents,after.residents);
  assert.equal(w.residents.filter(r=>r.cellId===w.cell).reduce((s,r)=>s+r.people,0),w.residentsA);assert.equal(w.residentsA,80);
  assert.equal(w.residents.reduce((s,r)=>s+r.people,0),w.total);assert.equal(w.total,100);assert.deepEqual(w.movementEvents,[]);assert.equal(w.war,false);
});
test('hidden worlds differ, public trace only diverges on reception',()=>{
  const n=f.nonInterference;assert.notDeepEqual(n.hidden[0],n.hidden[1]);
  assert.deepEqual(firstDifference(...n.traces),n.firstDifference);assert.equal(n.firstDifference.tick,n.receivedTick);
  for(const t of n.traces)for(const v of t){keys(v,['tick','reportRefs','utility','decision','admission','utilityCase']);assert.ok(!JSON.stringify(v).includes(n.hidden[0].holder));assert.ok(!JSON.stringify(v).includes(n.hidden[1].holder));if(v.tick<n.receivedTick){assert.deepEqual(v.reportRefs,['known-prior-force']);assert.deepEqual([...v.utility,v.decision],pick(d.utilityCases,v.utilityCase).expected);}}
  assert.deepEqual(n.traces.map(t=>t.at(-1).reportRefs),[['known-report-a'],['known-report-b']]);
  assert.deepEqual([...n.traces[0].at(-1).utility,n.traces[0].at(-1).decision],pick(d.utilityCases,'baseline-accept').expected);
  assert.deepEqual([...n.traces[1].at(-1).utility,n.traces[1].at(-1).decision],pick(d.utilityCases,'diplo-received-b-t4').expected);
});
test('pending negotiation checkpoint survives a JSON witness roundtrip, not product save/load',()=>{
  const r=f.replay,q=JSON.parse(JSON.stringify(r.checkpoint));assert.deepEqual(q,r.checkpoint);assert.equal(q.negotiation,'offered');assert.equal(q.revision,1);assert.deepEqual(q.queue,['accept-r1','apply-r1']);assert.deepEqual(q.receipts,[]);assert.deepEqual(q.events,[]);assert.deepEqual(q.rights,[]);assert.deepEqual(q.paid,[]);
  assert.equal(r.status,'not-exercised');assert.equal(r.checkpointKind,'qa-witness-not-save-envelope');
});
test('supplied continuous/restored witnesses agree, replay remains unexecuted',()=>{
  const r=f.replay;assert.equal(firstDifference(r.continuous,r.restoredWitness),null);assert.equal(r.continuous[0].tick,r.checkpoint.tick+1);
  const [before,after]=r.continuous;assert.equal(before.negotiation,'accepted');assert.deepEqual(before.rights,[]);assert.deepEqual(before.paid,[]);assert.deepEqual(before.queue,['apply-r1']);
  assert.deepEqual(after.rights,['term1','term2']);assert.deepEqual(after.paid,['ob1']);assert.deepEqual(after.queue,[]);
  assert.deepEqual(after.receipts,['accept-r1:ok','apply-r1:ok']);assert.deepEqual(after.events,['accepted-r1','applied-r1']);assert.ok(r.continuous.every(x=>x.rng===r.checkpoint.rng));
});
for(const [field,value,path] of [['rng','different','rng'],['queue',['phantom'],'queue.length'],['receipts',['wrong','apply-r1:ok'],'receipts[0]'],['events',['applied-r1','accepted-r1'],'events[0]'],['paid',['ob1','ob1'],'paid.length']])test('comparator locates first replay mismatch: '+field,()=>{
  const r=f.replay,alt=structuredClone(r.continuous);alt[1][field]=value;assert.deepEqual(firstDifference(r.continuous,alt),{tick:2,path});
});
test('comparator ignores object key order but preserves event array order',()=>{
  const xs=f.replay.continuous;const reordered=xs.map(x=>Object.fromEntries(Object.entries(x).reverse()));assert.equal(firstDifference(xs,reordered),null);
  reordered[1].events=[...reordered[1].events].reverse();assert.deepEqual(firstDifference(xs,reordered),{tick:2,path:'events[0]'});
});
test('comparator rejects truncated, duplicate or skipped ticks',()=>{
  const xs=f.replay.continuous;assert.throws(()=>firstDifference(xs,xs.slice(0,1)));assert.throws(()=>firstDifference(xs,[xs[0],xs[0]]));assert.throws(()=>firstDifference(xs,[xs[0],{...xs[1],tick:3}]));
});
test('handoff ownership stays unique and real execution is explicitly pending',()=>{
  assert.ok(unique(f.handoffs.map(x=>x.owns)));assert.deepEqual(f.handoffs.map(x=>x.domain),['116','105/108','124/14','118','119/121/41','17/19/25/46','34/35/36/37/38/40']);
  assert.equal(f.futureExecution.length,7);assert.ok(f.futureExecution.every(x=>x.status==='not-exercised'));
  assert.deepEqual(f.replay.checkpoints,['offer-pending','accepted-before-application','report-in-transit','response-before-resolution']);
});

test('A-06 public admission must be permitted even when both traces agree',()=>{
  for(const trace of f.nonInterference.traces)for(const v of trace)assert.equal(v.admission,'queued');
});
test('A-07 prior and received evidence identify the exact utility vectors',()=>{
  const n=f.nonInterference;assert.equal(n.scenarioRef,'diplo-utility-evidence');assert.equal(n.kind,'utility-only');assert.equal(n.admissionKind,'contact-intent-witness');
  assert.deepEqual(n.demandWindow,{fromTick:2,untilTick:5});assert.notEqual(n.scenarioRef,a.ultimatum.id);
  const views=n.traces.map(trace=>trace.map(v=>{
    assert.ok(v.tick>=n.demandWindow.fromTick&&v.tick<n.demandWindow.untilTick);
    const vector=pick(d.utilityCases,v.utilityCase);const view={...d.viewDefaults,...vector.patch,forceReport:{...d.viewDefaults.forceReport,...vector.reportPatch}};
    assert.equal(view.asOf,a.dates[v.tick]);assert.deepEqual(v.reportRefs,view.forceReportRefs);assert.deepEqual(v.reportRefs,[view.forceReport.ref]);
    assert.equal(view.forceReport.subject,view.subject);assert.equal(view.forceReport.areaRef,view.areaRef);assert.equal(view.forceReport.topic,'force-cost');
    assert.equal(view.forceReport.authorized,true);assert.ok(view.forceReport.observed<=view.forceReport.received&&view.forceReport.received<=view.asOf);
    assert.deepEqual([...v.utility,v.decision],vector.expected);
    return view;
  }));
  for(let i=0;i<2;i++){assert.deepEqual(views[0][i],views[1][i]);assert.equal(views[0][i].forceReport.ref,'known-prior-force');assert.equal(views[0][i].forceReport.received,a.dates[2]);}
  for(let i=0;i<2;i++){
    const prior=views[i][1],after=views[i][2];const report=after.forceReport;
    assert.equal(report.observed,a.dates[3]);assert.equal(report.received,a.dates[4]);assert.notEqual(report.ref,prior.forceReport.ref);assert.equal(report.cost,n.hidden[i].force);
    for(const k of ['observer','subject','areaRef','territoryCost','legitimacyCost','resistanceCost','alliedRelief','counterCost','credibilityBp'])assert.equal(after[k],prior[k],k);
  }
  assert.deepEqual(views.map(t=>t[2].forceReport.cost),[50,0]);
});
