// Preflight only: assertions over independent expected records, not a simulator or projection.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
const read = file => readFileSync(new URL(file,import.meta.url));
const bytes = read('./exploration-117a.json');
const a = JSON.parse(bytes), b = JSON.parse(read('./exploration-117b.cases.json'));
const row = id => b.trace.find(r=>r.id===id);
const earlier = (x,y) => x.tick<y.tick || (x.tick===y.tick && x.phase<y.phase);
const count = n => Number.isSafeInteger(n) && n>=0 && !Object.is(n,-0);
const physical = r => r[0]+r[2]+r[3]+r[4]; // reservation is a subset, never extra goods
const sameMaterial = (x,y) => { for(const k of ['people','grain','tool','report','A','B']) assert.deepEqual(x[k],y[k],k); };
const delta = (x,y,key) => y[key].map((n,i)=>n-x[key][i]);

test('pins the common fixture and calendar',()=>{
  assert.equal(createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex'),b.baseFixture.blobSha);
  assert.equal(b.seed,a.seed); assert.equal(b.version,1);
  assert.equal(b.groupRef,a.mission.groupRef);
  assert.equal(b.missionRef,a.materialAlternatives[0].publicAdmission.missionRef);
  assert.deepEqual(b.dates.slice(0,a.dates.length),a.dates);
  assert.equal(Date.parse(b.dates[6])-Date.parse(b.dates[5]),7*86400000);
  assert.equal(new Set(b.trace.map(r=>r.id)).size,b.trace.length);
  for(let i=1;i<b.trace.length;i++) assert.ok(earlier(b.trace[i-1],b.trace[i]));
});

test('supplied admission remains independent of hidden material alternatives',()=>{
  const [x,y]=a.materialAlternatives;
  assert.notEqual(x.hiddenGeometryRef,y.hiddenGeometryRef);
  assert.notEqual(x.hiddenResidents,y.hiddenResidents);
  assert.deepEqual(x.publicAdmission,y.publicAdmission);
  assert.deepEqual(Object.keys(a.publicPlan.target).sort(),['kind','ref']);
  assert.deepEqual(Object.keys(x.publicAdmission).sort(),['missionRef','status']);
});

for(const r of b.trace) test(`snapshot: ${r.id}`,()=>{
  assert.equal(r.people.length,3); assert.ok(r.people.every(count));
  assert.equal(r.people.reduce((n,x)=>n+x,0),100);
  for(const key of ['grain','tool']) {
    assert.equal(r[key].length,5); assert.ok(r[key].every(count));
    assert.ok(r[key][1]<=r[key][0]);
    assert.equal(physical(r[key]),b.supplyProfile[key].opening,key);
  }
  assert.equal(r.report.length,3); assert.ok(r.report.every(n=>n===0||n===1));
  assert.ok(r.report[2]<=r.report[1] && r.report[1]<=r.report[0]);
  const captured=!earlier(r,{tick:a.observation.observedTick,phase:2});
  const received=!earlier(r,a.movement.returnArrival);
  const published=!earlier(r,{tick:a.receipt.receivedTick,phase:a.receipt.publicationPhase});
  assert.deepEqual(r.report,[Number(captured),Number(received),Number(published)]);
  assert.deepEqual(r.A,published?[a.observation.capturedValue.fragmentRef]:[]);
  assert.deepEqual(r.B,[]);
});

// Expected deltas are independently specified from the recorded snapshots.
const transitions=[
  ['plan','reserve',[0,0,0],[0,12,0,0,0],[0,2,0,0,0]],
  ['reserve','depart',[-8,8,0],[-12,-12,12,0,0],[-2,-2,2,0,0]],
  ['depart','eat-out',[0,0,0],[0,0,-3,0,3],[0,0,0,0,0]],
  ['eat-out','return-intent',[0,0,0],[0,0,0,0,0],[0,0,0,0,0]],
  ['return-intent','arrive-observe',[0,-8,8],[0,0,-9,9,0],[0,0,-2,2,0]],
  ['arrive-observe','return-depart',[0,8,-8],[0,0,9,-9,0],[0,0,2,-2,0]],
  ['return-depart','eat-back',[0,0,0],[0,0,-3,0,3],[0,0,0,0,0]],
  ['eat-back','return-arrive',[8,-8,0],[6,0,-6,0,0],[2,0,-2,0,0]],
  ['return-arrive','before-publish',[0,0,0],[0,0,0,0,0],[0,0,0,0,0]],
  ['before-publish','publish',[0,0,0],[0,0,0,0,0],[0,0,0,0,0]]
];
for(const [x,y,people,grain,tool] of transitions) test(`material delta: ${y}`,()=>{
  for(const [key,expected] of Object.entries({people,grain,tool})) assert.deepEqual(delta(row(x),row(y),key),expected,key);
});

test('movement phase boundaries match 117a, not an optimal route calculation',()=>{
  for(const [id,k] of [['depart','departure'],['arrive-observe','arrival'],['return-depart','returnDeparture'],['return-arrive','returnArrival']]) {
    assert.deepEqual({tick:row(id).tick,phase:row(id).phase},a.movement[k]);
  }
  assert.equal(row('return-intent').phase,1); assert.equal(row('return-intent').state,'outbound');
  assert.equal(row('arrive-observe').state,'on-site'); assert.equal(row('return-depart').state,'returning');
  assert.equal(row('return-arrive').state,'returned');
  assert.equal(a.movement.outboundM+a.movement.returnM,1700);
  assert.equal(row('return-arrive').tick-row('depart').tick,4);
});

test('consumption is backed by distinct supplied receipts, only unspent supplies return',()=>{
  const q=b.consumptionReceipts;
  assert.equal(new Set(q.map(r=>r.id)).size,q.length);
  for(const r of q) {
    assert.equal(r.goodId,'grain'); assert.equal(r.unit,b.supplyProfile.grain.unit);
    assert.equal(r.quantity,b.supplyProfile.grain.consumedPerReceipt);
    const i=b.trace.findIndex(s=>s.id===r.causeRef);
    assert.equal(r.tick,b.trace[i].tick); assert.equal(r.phase,b.trace[i].phase);
    assert.equal(delta(b.trace[i-1],b.trace[i],'grain')[4],r.quantity);
  }
  assert.equal(q.reduce((n,r)=>n+r.quantity,0),row('publish').grain[4]);
  assert.equal(row('publish').grain[0],14); assert.equal(row('publish').tool[0],3);
});

test('cancel before departure releases reservations without any material movement',()=>{
  const q=b.cancelBefore; const before=row(q.before);
  assert.equal(before.state,'awaiting-launch'); assert.equal(q.after.state,'cancelled');
  assert.deepEqual(q.after.people,before.people);
  for(const k of ['grain','tool']) assert.deepEqual(q.after[k],before[k].map((n,i)=>i===1?0:n));
  assert.deepEqual(q.after.report,before.report); assert.deepEqual(q.after.A,before.A); assert.deepEqual(q.after.B,before.B);
});

test('cancel after departure is return intent, not refund or teleport',()=>{
  const q=b.cancelAfter; assert.equal(q.after.returnRequested,true);
  assert.equal(q.after.state,'outbound'); sameMaterial(q.after,row(q.before));
  assert.equal(q.after.grain[4],3); assert.equal(q.after.people[1],8);
});

test('blocked return preserves the on-site group; next slot delays real return',()=>{
  const q=b.delayedReturn; sameMaterial(q.blocked,row('arrive-observe'));
  assert.equal(q.blocked.state,'on-site'); assert.ok(earlier(q.blocked,q.nextDeparture));
  assert.ok(earlier(q.nextDeparture,q.nextArrival));
  assert.equal(q.nextArrival.tick-q.nextDeparture.tick,2);
  assert.equal(q.nextArrival.tick-row('depart').tick,q.elapsedTicks);
  assert.equal(q.elapsedTicks,a.publicPlan.maxTravelTicks);
  assert.ok(q.totalM<=a.publicPlan.maxTravelM);
});

for(const v of b.delayedReport.views) test(`delayed delivery: t${v.tick}/p${v.phase}`,()=>{
  const q=b.delayedReport;
  assert.equal(q.physicalReturnTick,row('return-arrive').tick);
  assert.equal(q.observedTick,a.observation.observedTick); assert.ok(q.receivedTick>q.physicalReturnTick);
  const visible=!earlier(v,{tick:q.receivedTick,phase:a.receipt.publicationPhase});
  assert.deepEqual(v.A,visible?[a.observation.capturedValue.fragmentRef]:[]); assert.deepEqual(v.B,[]);
});

for(const n of b.negative) test(`negative witness: ${n.id}`,()=>{
  switch(n.id){
    case 'authority-revoked': assert.ok(n.planAuthorized&&!n.executionAuthorized); assert.equal(row(n.before).state,'awaiting-launch'); break;
    case 'no-supply': assert.equal(n.unit,b.supplyProfile.grain.unit); assert.ok(n.available<n.required); break;
    case 'foreign-group': assert.notEqual(n.actorId,n.groupOwner); break;
    case 'invalid-receipt-time': assert.ok(n.receivedTick<n.observedTick); break;
    case 'wrong-recipient': assert.notEqual(n.recipient,n.authorizedRecipient); break;
    case 'over-budget-return': assert.ok(n.elapsedTicks>a.publicPlan.maxTravelTicks); assert.equal(n.distanceM,a.publicPlan.maxTravelM); break;
    default: assert.fail('unknown witness');
  }
  assert.equal(n.expectedEffect,n.id==='over-budget-return'?'needs-resolution':'none');
});

test('runtime remains explicitly unexercised',()=>{
  assert.equal(b.pendingExecution.status,'not-exercised'); assert.ok(b.pendingExecution.checks.length>0);
});
