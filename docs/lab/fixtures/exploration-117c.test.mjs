// Preflight only: compare supplied observations and postconditions, not a domain implementation.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
const read = file=>readFileSync(new URL(file,import.meta.url));
const c=JSON.parse(read('./exploration-117c.cases.json'));
const a=JSON.parse(read('./exploration-117a.json'));
const b=JSON.parse(read('./exploration-117b.cases.json'));
const [w1,w2]=c.worlds;
const earlier=(x,y)=>x.tick<y.tick||(x.tick===y.tick&&x.phase<y.phase);
const grantMatches=(g,date)=>g.cellRef===w2.cellRef&&g.holderId==='A'&&g.purpose==='foundation'&&g.from<=date&&(g.until===null||date<g.until);
const emptyView={fragments:[],contacts:[],options:[],reports:[]};

test('pins the two previous fixtures and departure',()=>{
  for(const [name,sha] of Object.entries(c.baseFixtures)){
    const bytes=read(name);
    assert.equal(createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex'),sha);
  }
  assert.equal(c.seed,a.seed); assert.equal(c.seed,b.seed); assert.equal(c.version,1);
  assert.deepEqual({tick:c.departure.tick,phase:c.departure.phase},a.movement.departure);
  assert.equal(c.departure.commandId,a.commands.find(x=>x.intent==='launch').id);
  assert.equal(c.departure.actorId,a.publicPlan.actorId);
  assert.equal(c.departure.missionRef,b.missionRef);
});
test('two worlds have different material state and identical declared public admission',()=>{
  assert.equal(w1.residents,0); assert.equal(w1.activeUse,null);
  assert.equal(w2.residents,80); assert.notEqual(w1.cellRef,w2.cellRef);
  assert.equal(w2.activeUse.holderRef,w2.encounter.participantRef);
  const date=a.dates[a.movement.arrival.tick];
  assert.ok(w2.activeUse.from<=date&&date<w2.activeUse.until);
  for(const w of c.worlds){const m=a.materialAlternatives.find(x=>x.id===w.id);assert.equal(w.cellRef,m.hiddenCellId);assert.equal(w.residents,m.hiddenResidents);}
  assert.deepEqual(a.materialAlternatives[0].publicAdmission,a.materialAlternatives[1].publicAdmission);
});
test('encounter is an internal causal record at arrival, not a territorial grant',()=>{
  assert.equal(w1.encounter,null); assert.equal(w1.arrivalDisposition,'evaluate-access');
  const e=w2.encounter;
  assert.equal(e.id,a.encounter.internalEventId); assert.equal(e.causeRef,a.encounter.causeRef);
  assert.equal(e.missionId,a.mission.id); assert.deepEqual({tick:e.tick,phase:e.phase},a.movement.arrival);
  assert.equal(e.disposition,'await-authority'); assert.equal(w2.arrivalDisposition,e.disposition);
});
for(const w of c.worlds)test(`arrival preservation: ${w.id}`,()=>{
  const r=c.unchangedAtArrival[w.id],s=b.trace.find(x=>x.id==='arrive-observe');
  assert.equal(r.localResidents,w.residents); assert.equal(r.origin,s.people[0]); assert.equal(r.visitors,s.people[2]);
  assert.equal(r.origin+r.visitors,100); assert.equal(r.origin+r.visitors+r.localResidents,100+w.residents);
  for(const k of ['settlements','titles','controls','constructionSteps'])assert.equal(r[k],0,k);
});
for(const w of c.worlds)test(`report provenance and scope: ${w.id}`,()=>{
  const o=w.observation,r=w.publicReport;
  for(const k of ['kind','scope','observedTick'])assert.equal(o[k],r[k]);
  assert.equal(r.observedTick,a.observation.observedTick); assert.equal(r.receivedTick,a.receipt.receivedTick);
  assert.ok(r.receivedTick>r.observedTick); assert.equal(r.scope,'surveyed-F1');
  if(w.id==='W1'){assert.equal(r.kind,'observed-absence');assert.equal(r.value,'no-person-seen');assert.equal(o.value,r.value);}
  else{assert.equal(r.kind,'contact');assert.equal(r.contactRef,o.contactRef);assert.equal(r.contactRef,'contact-A-1');}
  const allowed=['reportRef','kind','scope','observedTick','receivedTick',w.id==='W1'?'value':'contactRef'];
  assert.deepEqual(Object.keys(r).sort(),allowed.sort());
});
for(const v of c.publicViews)test(`visibility witness: t${v.tick}/p${v.phase}`,()=>{
  const before=earlier(v,{tick:a.receipt.receivedTick,phase:a.receipt.publicationPhase});
  if(before){assert.deepEqual(v.W1,emptyView);assert.deepEqual(v.W2,emptyView);assert.deepEqual(v.W1,v.W2);}
  else{
    assert.deepEqual(v.W1,{fragments:['observed-F1'],contacts:[],options:[],reports:[w1.publicReport.reportRef]});
    assert.deepEqual(v.W2,{fragments:['observed-F1'],contacts:[w2.publicReport.contactRef],options:['request-contact'],reports:[w2.publicReport.reportRef]});
  }
  assert.deepEqual(c.otherCustodian,{actorId:'B',...emptyView});
});
for(const q of c.authorizationCases)test(`authorization witness: ${q.id}`,()=>{
  // The result is supplied by the future authority owner. Matching grants is only a witness of this fixture's explicit premise.
  if(Object.hasOwn(q,'grantPatch')){
    const g={...c.grant,...q.grantPatch};
    assert.equal(grantMatches(g,q.date),q.authorityResult==='allowed');
    assert.equal(g.authorityRef,'fixture-all-authorities-consented');
  }else if(q.id==='empty-without-policy')assert.equal(q.authorityResult,'needs-resolution');
  else if(q.id==='empty-explicit-open-policy'){assert.ok(q.premise);assert.equal(q.authorityResult,'allowed');}
  else if(q.id==='accepted-not-applied'){assert.equal(q.agreementAccepted,true);assert.equal(q.materialGrantApplied,false);assert.equal(q.authorityResult,'denied');}
  else{assert.equal(q.id,'contact-only');assert.equal(q.authorityResult,'denied');}
  assert.equal(q.mayRequestConstruction,q.authorityResult==='allowed'&&q.otherGuards);
});
test('authorization must be revalidated at execution, not reused from plan',()=>{
  const q=c.revalidation;
  assert.equal(grantMatches(c.grant,q.plannedDate),true);assert.equal(q.plannedResult,'allowed');
  assert.equal(grantMatches(c.grant,q.executionDate),false);assert.equal(q.executionResult,'denied');
});
test('independent authorized enclave does not transfer title, control or inhabitants',()=>{
  const {before,after,premise}=c.enclave; assert.ok(premise);
  assert.deepEqual(after.settlementRefs,['fixture-authorized-enclave']);assert.deepEqual(before.settlementRefs,[]);
  for(const key of Object.keys(before).filter(k=>k!=='settlementRefs'))assert.deepEqual(after[key],before[key],key);
  assert.equal(after.localResidents,w2.residents);
});
test('pending runtime remains explicitly unexercised',()=>{
  assert.equal(c.pendingExecution.status,'not-exercised');assert.ok(c.pendingExecution.checks.length>0);
});
