// P0: independent synthetic oracles and postconditions, not a command engine.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const read = name => readFileSync(new URL(name,import.meta.url));
const parse = name => JSON.parse(read(name));
const gitBlob = data => createHash('sha1').update('blob '+data.length+'\0').update(data).digest('hex');
const f=parse('./agreement-123c.cases.json'), a=parse('./agreement-123a.json'), b=parse('./control-123b.cases.json');
const parties=a.agreement.parties;
const sorted = xs => [...xs].sort();
const unique = xs => xs.length===new Set(xs).size;
const pending = status => ['offered','countered'].includes(status);
const active = (term,date) => term.from<=date && (term.until===null || date<term.until);
const signatureOK = ids => unique(ids) && ids.length===parties.length && ids.every(id=>parties.includes(id));
// Only the two-party offer lifecycle proposed for this bank; no actual commands.
function offerWitness(before,command) {
  const [status,rev,proposer,consents]=before;
  const [action,actor,requested,tick,authority]=command;
  const date=a.dates[tick];
  const denied=[false,before];
  if(!authority || !date) return denied;
  if(action==='propose') return status==='none' && requested===1 && parties.includes(actor) && date<f.offerUntil ? [true,['offered',1,actor,[actor]]] : denied;
  if(!pending(status) || requested!==rev) return denied;
  if(action==='expire') return actor===null && date>=f.offerUntil ? [true,['expired',rev,proposer,consents]] : denied;
  if(date>=f.offerUntil || !parties.includes(actor)) return denied;
  if(action==='revoke') return actor===proposer ? [true,['revoked',rev,proposer,consents]] : denied;
  if(actor===proposer || consents.includes(actor)) return denied;
  if(action==='reject') return [true,['rejected',rev,proposer,consents]];
  if(action==='counter') return [true,['countered',rev+1,actor,[actor]]];
  if(action==='accept') {
    const next=sorted([...consents,actor]);
    return signatureOK(next) ? [true,['accepted',rev,proposer,next]] : denied;
  }
  return denied;
}
// External ready flags are supplied test inputs, not proof of actual authority or payment.
function applicationWitness(s) {
  if(s.receipt==='same') return ['replay',0];
  if(s.receipt==='conflict') return ['conflict',0];
  const ready=s.status==='accepted' && s.revision===a.agreement.revision && s.commandRevision===s.revision && s.appliedRevision===null && signatureOK(s.consents) && ['authority','territory','obligation'].every(k=>s[k]==='ready') && a.dates[s.tick]!==undefined && a.agreement.terms.every(t=>active(t,a.dates[s.tick])) && a.agreement.obligations.every(o=>a.dates[s.tick]<=o.due || s.lateSettlement==='allowed-witness');
  return ready ? ['applied',a.agreement.terms.length+a.agreement.obligations.length] : ['rejected',0];
}
function accessWitness(c) {
  return c.application==='applied' && a.agreement.terms.some(t=>t.effect==='use-right' && t.beneficiaryId===c.actor && t.cellIds.includes(c.cell) && t.purpose===c.purpose && active(t,a.dates[c.tick]));
}
test('parent blobs and fixture identity',()=>{
  assert.equal(f.id,'agreement-123c'); assert.equal(f.version,2); assert.equal(f.seed,123);
  assert.equal(gitBlob(read('./agreement-123a.json')),f.baseFixtureBlob); assert.equal(gitBlob(read('./control-123b.cases.json')),f.controlFixtureBlob);
  assert.deepEqual(parties,['c1','c2']); assert.equal(f.offerUntil,a.dates[2]); assert.equal(b.initialExpected.b.state,'uncontrolled');
});
for(const c of f.negotiation) test('offer: '+c.id,()=>{
  const copy=structuredClone(c.before); assert.deepEqual(offerWitness(c.before,c.command),[c.ok,c.after]); assert.deepEqual(c.before,copy);
});
for(const c of f.applications) test('apply: '+c.id,()=>assert.deepEqual(applicationWitness({...f.applyDefaults,...c.patch}),c.expected));
for(const c of f.access) test('access: '+c.id,()=>assert.equal(accessWitness(c),c.allowed));
test('shared obligation is one effect and acceptance is not settlement',()=>{
  const {agreement,witnesses:w}=a; assert.equal(agreement.terms.length,2); assert.equal(agreement.obligations.length,1);
  assert.ok(agreement.terms.every(t=>t.obligationRefs.length===1 && t.obligationRefs[0]===agreement.obligations[0].id));
  assert.equal(w.accepted.committedTransactions,0); assert.equal(w.accepted.application,'pending');
  assert.equal(w.applied.committedTransactions,1); assert.deepEqual(w.applied.after.paidObligations,['ob1']); assert.deepEqual(w.applied.after.rights,['term1','term2']);
  assert.equal(w.failed.committedTransactions,0); assert.deepEqual(w.failed.after,w.initial);
});
for(const c of f.titleCases) test('title history: t'+c.tick,()=>{
  assert.ok(unique(f.titleHistory.map(t=>t.id)) && f.titleHistory.every(t=>t.cell==='a'));
  assert.deepEqual(f.titleHistory.filter(t=>active(t,a.dates[c.tick])).map(t=>t.holder),[c.holder]);
});
test('cession alone changes only title, 80 local and 100 total',()=>{
  const w=a.witnesses; assert.deepEqual(w.cession.after.sovereignty,{a:'c2'}); assert.deepEqual(w.initial.sovereignty,{a:'c1'});
  for(const k of Object.keys(w.initial).filter(k=>k!=='sovereignty')) assert.deepEqual(w.cession.after[k],w.initial[k],k);
  assert.equal(w.cession.after.residents.filter(r=>r.cellId==='a').reduce((n,r)=>n+r.people,0),80);
  assert.equal(w.cession.after.residents.reduce((n,r)=>n+r.people,0),100);
});
const location = r => Number(Object.hasOwn(r,'cellId'))+Number(Object.hasOwn(r,'transitId'));
const total = rs => rs.reduce((n,r)=>n+r.people,0);
const identity = r => ({communities:r.communities,cultureId:r.cultureId,citizenships:r.citizenships});
test('separate movement conserves residents plus transit',()=>{
  const e=f.evacuation; const before=a.witnesses.cession.after.residents;
  assert.ok(e.commandRef && e.status==='authorized-witness'); assert.notEqual(e.commandRef,a.agreement.id);
  for(const rs of [e.departure,e.arrival]) {assert.ok(unique(rs.map(r=>r.id))); assert.ok(rs.every(r=>location(r)===1 && Number.isSafeInteger(r.people) && r.people>0)); assert.equal(total(rs),total(before));}
  assert.equal(e.departure.filter(r=>r.cellId===e.source).reduce((n,r)=>n+r.people,0),60);
  assert.equal(e.departure.filter(r=>r.transitId===e.transit).reduce((n,r)=>n+r.people,0),e.people);
  assert.equal(e.arrival.filter(r=>r.cellId===e.destination).reduce((n,r)=>n+r.people,0),e.people);
  assert.ok(e.arrival.every(r=>!Object.hasOwn(r,'transitId')));
});
test('movement preserves cohort lineage and cultural and civic identities',()=>{
  const e=f.evacuation, before=a.witnesses.cession.after.residents, source=before.find(r=>r.id===e.sourceCohort);
  for(const rs of [e.departure,e.arrival]) {
    const child=rs.find(r=>r.id===e.childCohort), remain=rs.find(r=>r.id===e.sourceCohort);
    assert.equal(child.parentRef,source.id); assert.notEqual(child.id,source.id);
    assert.equal(child.people,e.people); assert.equal(child.people+remain.people,source.people);
    assert.deepEqual(identity(child),identity(source)); assert.deepEqual(identity(remain),identity(source));
    assert.deepEqual(rs.find(r=>r.id==='h2'),before.find(r=>r.id==='h2'));
  }
  assert.deepEqual(e.sovereigntyBefore,a.witnesses.cession.after.sovereignty); assert.deepEqual(e.sovereigntyAfter,e.sovereigntyBefore);
});
test('breach creates a causal dispute, not annexation, revocation or war',()=>{
  const w=f.breach; assert.equal(w.dispute.causeRef,w.causeRef); assert.equal(w.causeRef,'ob1'); assert.equal(w.dispute.state,'open');
  assert.deepEqual(w.dispute.cellIds,['b']); assert.deepEqual(sorted(w.dispute.parties),sorted(parties)); assert.deepEqual(w.materialAfter,w.materialBefore); assert.equal(w.materialAfter.war,false);
});
test('terminating commerce does not remove territorial rights or past payments',()=>{
  const {before,after}=f.tradeTermination; assert.equal(before.trade,'active'); assert.equal(after.trade,'terminated');
  const {trade:old,...oldMaterial}=before; const {trade:current,...newMaterial}=after; assert.deepEqual(newMaterial,oldMaterial);
});
test('future execution explicitly pending',()=>assert.deepEqual(f.pending,['command-envelope','atomic-commit','registry','foundation','settlement','movement','observations','save-load','replay']));

test('A-03 matching command and state revisions cannot invent terms',()=>{
  for(const revision of [0,2,99])assert.deepEqual(applicationWitness({...f.applyDefaults,revision,commandRevision:revision}),['rejected',0]);
});
test('A-03 late settlement policy is a separate explicit premise',()=>{
  for(const lateSettlement of [undefined,'unresolved','denied-witness'])assert.deepEqual(applicationWitness({...f.applyDefaults,tick:5,lateSettlement}),['rejected',0]);
  assert.deepEqual(applicationWitness({...f.applyDefaults,tick:5,lateSettlement:'allowed-witness'}),['applied',3]);
  assert.deepEqual(applicationWitness({...f.applyDefaults,tick:5,lateSettlement:'allowed-witness',obligation:'denied'}),['rejected',0]);
  assert.deepEqual(applicationWitness({...f.applyDefaults,tick:6,lateSettlement:'allowed-witness'}),['rejected',0]);
});
