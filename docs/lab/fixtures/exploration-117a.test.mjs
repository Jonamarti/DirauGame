// 117a preflight: test supplied contract data, not a mission engine or fog projection.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
const f = JSON.parse(readFileSync(new URL('./exploration-117a.json',import.meta.url),'utf8'));
const p = f.publicPlan, m = f.mission, refs = f.externalRefs;
const count = n => Number.isSafeInteger(n) && n >= 0 && !Object.is(n,-0);
const positive = n => count(n) && n > 0;
const earlier = (a,b) => a.tick < b.tick || (a.tick === b.tick && a.phase < b.phase);

test('fixture uses seed, version and common civil dates', () => {
  assert.equal(f.seed,117); assert.equal(f.version,1);
  assert.equal(f.dates[0],f.date);
  for (let i=1;i<f.dates.length;i++) assert.equal(Date.parse(f.dates[i])-Date.parse(f.dates[i-1]),7*86400000);
});

test('plan uses published origin and approximate reference only', () => {
  assert.equal(p.actorId,f.knownBefore.actorId);
  assert.ok(f.knownBefore.knownRegions.includes(p.originRef));
  assert.equal(p.target.kind,'approx-area');
  assert.ok(f.knownBefore.approxAreas.includes(p.target.ref));
  assert.ok(refs.capabilities.includes(p.capabilityRef));
  assert.ok([p.requestedPeople,p.maxTravelM,p.maxTravelTicks].every(positive));
  assert.deepEqual(Object.keys(p.target).sort(),['kind','ref']);
});

test('two supplied public admission oracles agree despite hidden material differences', () => {
  const [a,b]=f.materialAlternatives;
  assert.notEqual(a.hiddenCellId,b.hiddenCellId);
  assert.notEqual(a.hiddenResidents,b.hiddenResidents);
  assert.notEqual(a.hiddenGeometryRef,b.hiddenGeometryRef);
  assert.deepEqual(a.publicAdmission,b.publicAdmission);
  assert.deepEqual(Object.keys(a.publicAdmission).sort(),['missionRef','status']);
  assert.equal(a.publicAdmission.status,'accepted');
});

test('mission references the owners of group, reservations and movement without stock or census copies', () => {
  assert.equal(m.actorId,p.actorId); assert.equal(m.originRef,p.originRef);
  assert.deepEqual(m.target,p.target); assert.equal(m.capabilityRef,p.capabilityRef);
  assert.ok(refs.groups.includes(m.groupRef));
  assert.deepEqual(m.reservationRefs,refs.reservations);
  assert.ok(m.movementRef);
  for (const key of ['people','stock','routeGraph','hiddenGeometry','rng']) assert.equal(Object.hasOwn(m,key),false);
  assert.deepEqual(m.pendingObservationRefs,[f.observation.draftRef]);
});

test('command intentions and movement receipts are distinct and causally ordered', () => {
  assert.equal(new Set(f.commands.map(c=>c.id)).size,f.commands.length);
  assert.deepEqual(f.commands.map(c=>c.intent),['plan','launch','return']);
  assert.ok(f.commands.every(c=>c.actorId===p.actorId));
  const q=f.movement;
  assert.equal(f.commands[1].tick,q.departure.tick);
  assert.ok(earlier(q.departure,q.arrival));
  assert.ok(earlier(q.arrival,q.returnDeparture));
  assert.ok(earlier(q.returnDeparture,q.returnArrival));
  assert.equal(q.arrival.phase,2); assert.equal(q.departure.phase,5);
  assert.equal(m.lastTransitionTick,q.arrival.tick);
  assert.equal(m.departedTick,q.departure.tick);
  assert.equal(q.outboundM+q.returnM,q.expectedTotalM);
  assert.equal(q.returnArrival.tick-q.departure.tick,q.expectedTravelTicks);
  assert.ok(q.expectedTotalM<=p.maxTravelM && q.expectedTravelTicks<=p.maxTravelTicks);
});

test('supplied cohort snapshots conserve 100 people, not a second population in mission', () => {
  for (const row of f.groupSnapshots) {
    assert.ok([row.origin,row.transit,row.destination].every(count));
    assert.equal(row.origin+row.transit+row.destination,100);
  }
  assert.equal(f.groupSnapshots[1].transit,p.requestedPeople);
  assert.equal(f.groupSnapshots[2].destination,p.requestedPeople);
  assert.equal(f.groupSnapshots[3].transit,p.requestedPeople);
  assert.equal(f.groupSnapshots.at(-1).origin,100);
});

test('observation capture and authorized receipt have separate ticks and provenance', () => {
  const o=f.observation,r=f.receipt;
  assert.equal(o.missionId,m.id); assert.equal(o.draftRef,r.draftRef);
  assert.equal(o.custodianId,r.custodianId); assert.ok(refs.custodians.includes(r.custodianId));
  assert.equal(o.observedTick,f.movement.arrival.tick);
  assert.equal(o.observedTick,r.observedTick); assert.equal(r.receivedTick,f.movement.returnArrival.tick);
  assert.ok(r.receivedTick>o.observedTick); assert.equal(r.publicationPhase,8);
  assert.ok(o.sourceRef && o.rulesVersion===1);
  assert.equal(o.capturedValue.fragmentRef,'observed-F1');
});

// Check the explicitly supplied visibility oracles, not a projection of the real world.
for (const q of f.visibilityOracles) test(`publication witness: t${q.tick}/p${q.phase}`, () => {
  const r=f.receipt;
  const before=earlier(q,{tick:r.receivedTick,phase:r.publicationPhase});
  assert.deepEqual(q.A,before?[]:[f.observation.capturedValue.fragmentRef]);
  assert.deepEqual(q.B,[]);
  assert.ok(!q.A.includes('observed-F2'));
});

test('encounter is internal, not authorization or automatic settlement', () => {
  const e=f.encounter;
  assert.equal(e.missionId,m.id); assert.equal(e.tick,f.movement.arrival.tick);
  assert.equal(e.phase,f.movement.arrival.phase);
  assert.ok(e.causeRef && e.internalEventId && e.materialCommunityRef);
  assert.equal(e.disposition,'await-authority');
  assert.equal(e.foundationCreated,false); assert.equal(e.publicBeforeReport,null);
});

for (const c of f.cancelOracles) test(`cancel/return witness: ${c.id}`, () => {
  assert.equal(c.instantReturn,false);
  if (c.id==='before-launch') { assert.equal(c.from,'planned'); assert.equal(c.expected,'cancelled-after-release'); assert.equal(c.expectedTransit,0); }
  if (c.id==='after-launch') { assert.equal(c.groupInTransit,true); assert.equal(c.expected,'return-requested'); assert.equal(c.expectedTransit,p.requestedPeople); }
  if (c.id==='return-unavailable') { assert.equal(c.from,'on-site'); assert.equal(c.expected,'await-return-movement'); }
});

for (const c of f.bounds) test(`budget witness: ${c.id}`, () => {
  const within=count(c.distanceM)&&count(c.ticks)&&c.distanceM<=p.maxTravelM&&c.ticks<=p.maxTravelTicks;
  assert.equal(within,c.expected);
});

for (const c of f.invalidPlans) test(`invalid input witness: ${c.id}`, () => {
  const q={...structuredClone(p),...structuredClone(c.patch)};
  switch(c.witness) {
    case 'unknown-origin': assert.ok(!refs.origins.includes(q.originRef)); break;
    case 'unknown-area': assert.ok(!refs.approxAreas.includes(q.target.ref)); break;
    case 'wrong-actor': assert.notEqual(q.actorId,f.knownBefore.actorId); break;
    case 'unknown-capability': assert.ok(!refs.capabilities.includes(q.capabilityRef)); break;
    case 'invalid-people': assert.equal(positive(q.requestedPeople),false); break;
    case 'invalid-budget': assert.equal(positive(q.maxTravelTicks),false); break;
    default: assert.fail('unknown witness');
  }
});

test('future runtime and replay remain explicitly unexercised', () => {
  assert.equal(f.pendingExecution.status,'not-exercised');
  assert.ok(f.pendingExecution.checks.length>0);
});
