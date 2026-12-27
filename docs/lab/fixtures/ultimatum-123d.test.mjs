// P0: hypothetical decisions and static witnesses, not a diplomatic or military engine.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const read = name => readFileSync(new URL(name,import.meta.url));
const parse = name => JSON.parse(read(name));
const gitBlob = data => createHash('sha1').update('blob '+data.length+'\0').update(data).digest('hex');
const f=parse('./ultimatum-123d.cases.json'), a=parse('./agreement-123a.json'), c=parse('./agreement-123c.cases.json');
const u=a.ultimatum, p=f.utilityParameters;
const date = x => typeof x==='string' && /^\d{4}-\d{2}-\d{2}$/.test(x) && Number.isFinite(Date.parse(x)) && new Date(x).toISOString().slice(0,10)===x;
const bounded = (x,max) => Number.isSafeInteger(x) && !Object.is(x,-0) && x>=0 && x<=max;
const unique = xs => xs.length===new Set(xs).size;
const opaque = x => typeof x==='string' && x.trim().length>0;
// Supplied authority, receipt and resolution flags are premises, not actual domain checks.
function transition(before,q) {
  const [state,decision]=before;
  const denied=['rejected',...before];
  if(q.receipt==='same') return ['replay',...before];
  if(q.receipt==='conflict') return ['conflict',...before];
  if(!q.authority || q.revision!==f.demand.revision || !date(q.date)) return denied;
  if(q.action==='issue') return state==='none' && q.actor===u.issuerId && q.date===u.issued && u.issued<u.deadline ? ['changed','issued',null,null] : denied;
  if(q.date<u.issued) return denied;
  if(q.action==='resolve') {
    const allowed={accepted:['fulfilled','breached'],countered:['negotiation-transferred'],rejected:['closed-no-war'],expired:['closed-no-war']};
    const fact=f.resolutionFacts.find(x=>x.ref===q.resolutionRef);
    const correlated=fact && fact.state===state && fact.decision===decision && fact.kind===q.resolutionKind && fact.demandRef===f.demand.reference && fact.termRefs.length===f.demand.termRefs.length && unique(fact.termRefs) && fact.termRefs.every(id=>f.demand.termRefs.includes(id));
    return q.actor===null && opaque(q.resolutionRef) && correlated && allowed[state]?.includes(q.resolutionKind) ? ['changed','resolved',decision,q.resolutionKind] : denied;
  }
  if(state!=='issued') return denied;
  if(q.action==='expire') return q.actor===null && q.date>=u.deadline ? ['changed','expired',null,null] : denied;
  if(q.date>=u.deadline) return denied;
  if(q.action==='withdraw') return q.actor===u.issuerId ? ['changed','resolved',null,'withdrawn'] : denied;
  if(q.actor!==u.recipientId || !date(q.received) || q.received<u.issued || q.received>q.date) return denied;
  const states={accept:'accepted',reject:'rejected',counter:'countered'};
  return Object.hasOwn(states,q.action) ? ['changed',states[q.action],q.action,null] : denied;
}
function batch(w) {
  const seq=w.commands.map(x=>x[0]);
  if(!unique(seq) || !seq.every(x=>bounded(x,Number.MAX_SAFE_INTEGER))) return ['invalid',...f.issued];
  let state=f.issued;
  for(const [,action] of [...w.commands].sort((a,b)=>a[0]-b[0])) {
    const q={...f.commandDefaults,date:w.date,action,actor:action==='expire'?null:u.recipientId};
    state=transition(state,q).slice(1);
  }
  return ['ok',...state];
}
// Check supplied knowledge witnesses. Freshness is an input from #107, not recomputed.
function perceivedCost(report,view) {
  if(!report || !report.authorized || !opaque(report.ref) || !opaque(view.areaRef) || view.subject!==u.issuerId || !Array.isArray(view.forceReportRefs) || !unique(view.forceReportRefs) || !view.forceReportRefs.every(opaque) || !view.forceReportRefs.includes(report.ref) || report.subject!==view.subject || report.areaRef!==view.areaRef || report.topic!=='force-cost' || report.observer!==view.observer || !date(report.observed) || !date(report.received) || report.observed>report.received || report.received>view.asOf || !bounded(report.freshnessBp,p.maxBp) || report.freshnessBp<p.minFreshnessBp || !bounded(report.cost,p.maxCost)) return null;
  return report.cost;
}
const neg = x => x===0?0:-x;
function utility(view) {
  assert.ok(date(view.asOf) && view.observer===u.recipientId);
  for(const k of ['territoryCost','legitimacyCost','resistanceCost','alliedRelief','counterCost']) assert.ok(bounded(view[k],p.maxCost),k);
  assert.ok(view.credibilityBp===null || bounded(view.credibilityBp,p.maxBp));
  const force=perceivedCost(view.forceReport,view);
  const accept=neg(view.territoryCost+view.legitimacyCost), counter=neg(view.counterCost);
  const reject=force===null || view.credibilityBp===null ? null : neg(Math.max(0,view.resistanceCost+Math.floor(force*view.credibilityBp/p.maxBp)-view.alliedRelief));
  const scores={accept,reject,counter};
  // Incomplete knowledge does not imply harmlessness or mandatory war; no choice here.
  const choice=reject===null?null:p.tieOrder.find(k=>scores[k]===Math.max(accept,reject,counter));
  return [accept,reject,counter,choice];
}
function decisionForWitness(world) { return utility(world.view); }
function reputation(r,asOf) {
  if(!r.authorized || !r.verified || !opaque(r.id) || r.observer!==u.recipientId || r.subject!==u.issuerId || !opaque(r.causeRef) || r.causeRef!==f.reputationCause.ref || r.observer!==f.reputationCause.observer || r.subject!==f.reputationCause.subject || f.reputationCause.demandRef!==f.demand.reference || !date(r.observed) || !date(r.received) || r.observed>r.received || r.received>asOf || r.receipt!=='none' || !['fulfilled','breached','withdrawn'].includes(r.outcome)) return null;
  return [r.id,r.subject,r.outcome];
}
function handoff(q) {
  if(!['rejected','expired'].includes(q.state) || !q.authority || !q.newCommand) return 'none';
  return q.conflictReady?'refer-only':'pending-domain';
}
test('parent blobs, identities and immutable demand',()=>{
  assert.equal(f.id,'ultimatum-123d'); assert.equal(f.version,2); assert.equal(f.seed,123);
  for(const [name,sha] of Object.entries(f.parentBlobs)) assert.equal(gitBlob(read('./'+name)),sha);
  assert.equal(u.state,'issued'); assert.equal(u.issuerId,'c1'); assert.equal(u.recipientId,'c2'); assert.notEqual(u.issuerId,u.recipientId);
  assert.ok(date(u.issued)&&date(u.deadline)&&u.issued<u.deadline);
  assert.equal(f.demand.revision,a.agreement.revision); assert.deepEqual(f.demand.termRefs,u.demandTermRefs);
  assert.ok(f.demand.termRefs.every(id=>a.agreement.terms.some(t=>t.id===id))); assert.equal(f.demand.reference,'ag1:r1:term1');
  assert.equal(c.id,'agreement-123c'); assert.equal(u.credibility.value,null); assert.deepEqual(u.materialEffects,[]);
});
for(const w of f.transitions) test('transition: '+w.id,()=>{
  const before=w.before??f.issued, copy=structuredClone(before), q={...f.commandDefaults,...w.patch};
  assert.deepEqual(transition(before,q),w.expected); assert.deepEqual(before,copy);
});
for(const w of f.simultaneous) test('simultaneous: '+w.id,()=>assert.deepEqual(batch(w),w.expected));
for(const w of f.utilityCases) test('utility: '+w.id,()=>{
  const view={...f.viewDefaults,...w.patch}; if(w.reportPatch) view.forceReport={...view.forceReport,...w.reportPatch};
  assert.deepEqual(utility(view),w.expected);
});
test('utility inputs reject invalid ranges instead of silently coercing',()=>{
  const v=f.viewDefaults;
  for(const patch of [{territoryCost:-1},{counterCost:1.5},{alliedRelief:10001},{credibilityBp:10001},{resistanceCost:'20'},{legitimacyCost:-0}]) assert.throws(()=>utility({...v,...patch}));
});
test('equal authorized view yields identical decision despite different hidden force',()=>{
  assert.notDeepEqual(f.hiddenWorlds[0],f.hiddenWorlds[1]);
  const outputs=f.hiddenWorlds.map(hidden=>decisionForWitness({hidden,view:structuredClone(f.viewDefaults)}));
  assert.deepEqual(outputs[0],[-40,-70,-50,'accept']); assert.deepEqual(outputs[0],outputs[1]);
  for(const out of outputs) for(const hidden of f.hiddenWorlds) assert.ok(!JSON.stringify(out).includes(hidden.hiddenAlly));
});
for(const w of f.reputationCases) test('reputation: '+w.id,()=>assert.deepEqual(reputation({...f.reputationDefaults,...w.patch},f.viewDefaults.asOf),w.expected));
test('demands and responses do not themselves grant rights or start war',()=>{
  const initial=a.witnesses.initial;
  for(const key of ['issued','accepted','rejected','countered','expired','withdrawn']) assert.deepEqual(f.materialWitness[key],{war:initial.war,rights:initial.rights,territorialEffects:[],rngDraws:initial.rngDraws});
});
for(const [i,w] of f.handoffCases.entries()) test('conflict handoff: '+i,()=>assert.equal(handoff(w),w.expected));
test('product execution and calibration remain pending',()=>assert.deepEqual(f.pending,['command-envelope','scheduler','authority','observations','reputation-ledger','agreement-application','conflict-domain','save-load','replay','calibration']));

test('A-04 force report must be identified, permitted and scoped',()=>{
  const base={...f.viewDefaults,subject:'c1',forceReportRefs:['known-r1'],forceReport:{...f.viewDefaults.forceReport,ref:'known-r1',subject:'c1',areaRef:'known-b',topic:'force-cost'}};
  assert.deepEqual(utility(base),[-40,-70,-50,'accept']);
  for(const patch of [{ref:''},{ref:undefined},{ref:'unlisted'},{subject:'other'},{areaRef:'other'},{topic:'unrelated'}])assert.deepEqual(utility({...base,forceReport:{...base.forceReport,...patch}}),[-40,null,-50,null]);
  for(const patch of [{forceReportRefs:[]},{forceReportRefs:['known-r1','known-r1']},{areaRef:'other'},{subject:'other'}])assert.deepEqual(utility({...base,...patch}),[-40,null,-50,null]);
});
test('A-05 evidence must have nonempty ID and matching causal reference',()=>{
  for(const patch of [{id:''},{id:'  '},{id:undefined},{causeRef:'unrelated-ultimatum'}])assert.equal(reputation({...f.reputationDefaults,...patch},f.viewDefaults.asOf),null);
});
test('A-05 resolution must match supplied causal fact and outcome',()=>{
  const q={...f.commandDefaults,action:'resolve',actor:null,resolutionKind:'fulfilled'};
  for(const resolutionRef of ['unrelated-receipt','d-breach','closure-1'])assert.deepEqual(transition(['accepted','accept',null],{...q,resolutionRef}),['rejected','accepted','accept',null]);
  assert.deepEqual(transition(['accepted','accept',null],{...q,resolutionRef:'applied-ag1-r1'}),['changed','resolved','accept','fulfilled']);
});
