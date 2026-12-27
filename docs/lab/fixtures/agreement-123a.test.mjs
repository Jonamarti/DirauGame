// P0: check synthetic inputs and supplied witnesses; never run diplomacy or mutate a world.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const f = JSON.parse(readFileSync(new URL('./agreement-123a.json', import.meta.url), 'utf8'));
const { agreement: a, refs, witnesses: w, observationCases: o } = f;
const terms = [...a.terms, w.cession.term];
const unique = xs => xs.length === new Set(xs).size;
const date = x => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x) && Number.isFinite(Date.parse(x)) && new Date(x).toISOString().slice(0, 10) === x;
const interval = t => date(t.from) && (t.until === null || (date(t.until) && t.from < t.until));
const validTerm = t => !!t.id && a.parties.includes(t.grantorId) && a.parties.includes(t.beneficiaryId) && t.grantorId !== t.beneficiaryId && t.cellIds.length > 0 && unique(t.cellIds) && t.cellIds.every(c => refs.cells.includes(c)) && interval(t) && !!t.authorityRef && unique(t.obligationRefs) && t.obligationRefs.every(id => a.obligations.some(b => b.id === id)) && (t.effect === 'use-right' ? ['use','lease','purchase'].includes(t.kind) && ['extraction','foundation','passage','seasonal-use','commercial','military'].includes(t.purpose) && typeof t.exclusive === 'boolean' : t.effect === 'sovereignty' && ['cession','purchase'].includes(t.kind) && t.purpose === null && t.exclusive === null);
const validGoods = b => b.kind === 'goods' && a.parties.includes(b.payerId) && a.parties.includes(b.payeeId) && b.payerId !== b.payeeId && Object.hasOwn(refs.goods,b.goodId) && typeof b.unit === 'string' && b.unit.trim().length>0 && b.unit === refs.goods[b.goodId] && b.catalogVersion === refs.catalogVersion && Number.isSafeInteger(b.quantity) && b.quantity > 0 && !!b.reservationRef && b.payerOperatorRef === refs.economicActors[b.payerId] && b.payeeOperatorRef === refs.economicActors[b.payeeId] && date(b.due);

test('fixture version, seed and civil dates', () => {
  assert.equal(f.id, 'agreement-123a'); assert.equal(f.version, 1); assert.equal(f.seed, 123);
  assert.equal(f.rules, 'agreement-authority-proposal-v1'); assert.equal(f.dates.length, 7);
  for (let i=0; i<f.dates.length; i++) { assert.ok(date(f.dates[i])); if(i) assert.equal(Date.parse(f.dates[i])-Date.parse(f.dates[i-1]), 604800000); }
});
test('parties and revision are explicit', () => {
  assert.ok(unique(a.parties)); assert.equal(a.parties.length, 2); assert.ok(a.parties.every(p => refs.communities.includes(p)));
  assert.ok(a.parties.includes(a.proposerId)); assert.equal(a.revision, 1); assert.ok(unique(terms.map(t => t.id)));
  assert.ok(unique(a.obligations.map(b => b.id)));
});
for (const t of terms) test('term shape: '+t.id, () => assert.ok(validTerm(t)));
for (const [id, patch] of [
  ['unknown grantor',{grantorId:'missing'}], ['unknown cell',{cellIds:['outside']}],
  ['duplicate cell',{cellIds:['b','b']}], ['empty interval',{until:'2026-01-15'}],
  ['invalid civil day',{from:'2026-02-30'}], ['missing authority',{authorityRef:''}],
  ['implicit sovereignty',{effect:'sovereignty'}], ['broken obligation',{obligationRefs:['missing']}]
]) test('negative term: '+id, () => assert.equal(validTerm({...a.terms[0], ...patch}), false));
test('goods obligation: exact quantity and separate operator mandate', () => {
  const b=a.obligations[0]; assert.ok(validGoods(b)); assert.equal(b.quantity,2); assert.equal(b.purposeRef,'ag1:r1:ob1');
  assert.notEqual(b.reservationRef,'hold-a'); assert.notEqual(b.payerId,b.payerOperatorRef);
  for (const patch of [{quantity:0},{quantity:-1},{quantity:1.5},{quantity:2**53},{unit:'l'},{catalogVersion:0},{payerOperatorRef:'owner-b'}]) assert.equal(validGoods({...b,...patch}),false);
});
// Only the explicit, conflict-free grant in this fixture: not territorialAccess or a general policy.
for (const c of f.accessCases) test('access witness: '+c.id, () => {
  const t=terms.find(t=>t.id===c.termId); assert.ok(t); assert.ok(date(c.date));
  const allowed=c.application==='applied' && t.effect==='use-right' && c.purpose===t.purpose && t.from<=c.date && (t.until===null || c.date<t.until);
  assert.equal(allowed?'allowed':'denied',c.expected);
});
for (const c of f.applicationCases) test('atomicity witness: '+c.id, () => {
  const ready=[c.authority,c.territory,c.obligation].every(s=>s==='ready');
  assert.equal(c.expected,ready?'applied':'not-applied'); assert.equal(c.effects,ready?a.terms.length+a.obligations.length:0);
});
test('acceptance does not apply or pay', () => {
  assert.deepEqual(w.accepted,{status:'accepted',application:'pending',committedTransactions:0,materialRef:'initial'});
  assert.deepEqual(w.initial.rights,[]); assert.deepEqual(w.initial.paidObligations,[]);
});
test('application is explicit, both terms and one shared obligation', () => {
  assert.equal(w.applied.status,'accepted'); assert.equal(w.applied.application,'applied'); assert.equal(w.applied.committedTransactions,1);
  assert.deepEqual(w.applied.after.rights,a.terms.map(t=>t.id)); assert.deepEqual(w.applied.newRights,w.applied.after.rights);
  assert.deepEqual(w.applied.after.paidObligations,a.obligations.map(b=>b.id)); assert.deepEqual(w.applied.paidObligations,w.applied.after.paidObligations);
  for (const k of ['sovereignty','control','occupation','residents','war','rngDraws']) assert.deepEqual(w.applied.after[k],w.initial[k],k);
});
test('failed application leaves all material fields and RNG intact', () => {
  assert.equal(w.failed.application,'not-applied'); assert.equal(w.failed.committedTransactions,0); assert.deepEqual(w.failed.after,w.initial);
});
test('cession changes title of A only, not control or identity', () => {
  assert.deepEqual(w.cession.after.sovereignty,{a:'c2'}); assert.equal(w.initial.sovereignty.a,'c1');
  for(const k of ['control','occupation','residents','rights','paidObligations','war','rngDraws']) assert.deepEqual(w.cession.after[k],w.initial[k],k);
});
test('cession preserves 80 local and 100 total residents', () => {
  const rs=w.cession.after.residents; assert.ok(unique(rs.map(r=>r.id))); assert.ok(rs.every(r=>Number.isSafeInteger(r.people)&&r.people>=0));
  assert.equal(rs.filter(r=>r.cellId==='a').reduce((n,r)=>n+r.people,0),80); assert.equal(w.cession.residentsA,80);
  assert.equal(rs.reduce((n,r)=>n+r.people,0),100); assert.equal(w.cession.residentsTotal,100);
});
test('dispute is a diplomatic record, not a transfer', () => {
  assert.ok(f.dispute.cellIds.every(c=>refs.cells.includes(c))); assert.ok(f.dispute.parties.every(p=>refs.communities.includes(p)));
  assert.equal(f.dispute.state,'open'); assert.ok(f.dispute.causeRef); assert.deepEqual(f.dispute.materialEffects,[]);
});
test('ultimatum is a demand, not war or a material grant', () => {
  const u=f.ultimatum; assert.notEqual(u.issuerId,u.recipientId); assert.ok([u.issuerId,u.recipientId].every(p=>refs.communities.includes(p)));
  assert.ok(u.authorityRef); assert.ok(u.demandTermRefs.every(id=>terms.some(t=>t.id===id))); assert.ok(date(u.issued)&&date(u.deadline)&&u.issued<u.deadline);
  assert.equal(u.state,'issued'); assert.equal(u.decision,null); assert.deepEqual(u.materialEffects,[]); assert.equal(w.initial.war,false);
});
test('unknown perceived credibility is not zero or hidden force', () => {
  assert.equal(f.ultimatum.credibility.observerId,f.ultimatum.recipientId); assert.equal(f.ultimatum.credibility.value,null); assert.deepEqual(f.ultimatum.credibility.reportRefs,[]);
});
test('equal knowledge: indistinguishable public witnesses before report', () => {
  assert.notDeepEqual(o.worlds[0],o.worlds[1]); assert.notEqual(o.worlds[0].internalResult,o.worlds[1].internalResult);
  assert.deepEqual(o.before[0],o.before[1]); assert.equal(o.before[0].knowledge,'unknown'); assert.deepEqual(o.before[0].reports,[]);
});
test('public witnesses expose only authorized fields and no hidden values', () => {
  for (const v of [...o.before,...o.after]) {
    assert.deepEqual(Object.keys(v).sort(),['admission','areaRef','knowledge','observerId','reports']);
    const s=JSON.stringify(v); for(const x of o.worlds) { assert.ok(!s.includes(x.hiddenHolder)); assert.ok(!s.includes(x.internalCause)); assert.ok(!s.includes(x.internalResult)); }
    for (const r of v.reports) assert.deepEqual(Object.keys(r).sort(),['areaRef','id','observed','received','value']);
  }
});
test('only authorized recipient gets dated observation', () => {
  assert.equal(o.after[0].observerId,'c1'); assert.equal(o.after[0].knowledge,'reported'); assert.equal(o.after[0].reports.length,1);
  const r=o.after[0].reports[0]; assert.equal(r.observed,f.dates[2]); assert.equal(r.received,f.dates[3]); assert.equal(r.value,'contact-reported');
  assert.equal(o.after[1].observerId,'c2'); assert.equal(o.after[1].knowledge,'unknown'); assert.deepEqual(o.after[1].reports,[]);
});
test('replay expectations explicitly not executed', () => {
  const r=f.replayOracle; assert.equal(r.status,'not-exercised'); assert.equal(r.revision,a.revision); assert.equal(r.firstEffects,3);
  assert.equal(r.identicalResendEffects,0); assert.equal(r.conflictingResendEffects,0); assert.equal(r.rejectRngDelta,0); assert.equal(r.checkpoint,'accepted-before-application');
});

test('A-01 unknown goods with missing unit never match',()=>assert.equal(validGoods({...a.obligations[0],goodId:'unlisted',unit:undefined}),false));
test('A-01 missing unit and inherited catalogue keys reject',()=>{
  assert.equal(validGoods({...a.obligations[0],unit:undefined}),false);
  assert.equal(validGoods({...a.obligations[0],goodId:'constructor',unit:refs.goods.constructor}),false);
});
