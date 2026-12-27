import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isDeepStrictEqual } from 'node:util';
const read=name=>JSON.parse(readFileSync(new URL(name,import.meta.url)));
const f=read('./logistics-120e.cases.json');
const a=read('./logistics-120a.json'),v2=read('./logistics-120a.capacity-v2.json');
const b=read('./logistics-120b.cases.json'),c=read('./logistics-120c.cases.json'),d=read('./logistics-120d.cases.json');
const cap=a.profile.capacityKg*1000;
const nat=n=>Number.isSafeInteger(n)&&n>=0;
const cmp=(a,b)=>a<b?-1:a>b?1:0;
const clone=x=>JSON.parse(JSON.stringify(x));
const events=new Map(f.events.map(e=>[e.id,e]));
const eventOrder=(x,y)=>cmp(x.date,y.date)||x.phase-y.phase||cmp(x.id,y.id);
function invariant(s){
  assert.equal(s.length,f.fields.length);assert.ok(s.every(nat));
  assert.equal(s[0]+s[1]+s[2]+s[3],100);assert.ok(s[4]<=s[0]);
  assert.equal(s[4]*1000,s[5]);assert.ok(s[5]+s[6]<=cap&&s[7]+s[8]<=cap);
  assert.ok(s[9]<=1&&s[10]<=1);assert.equal(s[11],7);
}
const civil=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s+'T00:00:00Z'))&&new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s;
const phaseFor={book:4,depart:5,loss:2,receive:2,wait:2,'return-book':4,'return-depart':5,'return-receive':2,cancel:4};
const profile=f.executionProfile;
const context=(status,kind,ref,activeBookings=[])=>({status,position:{kind,ref},activeBookings,profileVersion:profile.id});
function validateEvent(frame,e){
  assert.ok(civil(e.date),'civil event date');assert.equal(e.phase,phaseFor[e.kind],'event phase');
  assert.equal(e.shipmentId,profile.shipmentId,'shipment identity');assert.equal(e.lineRef,profile.lineRef,'line reference');
  assert.equal(e.profileVersion,profile.id,'profile version');
  const leg=profile.legs.find(x=>x.legRef===e.legRef);assert.ok(leg,'unknown leg');
  assert.equal(e.legExecutionId,leg.executionId,'leg execution');assert.equal(e.bookingRef,leg.bookingRef,'booking reference');assert.equal(e.destination,leg.to,'destination');
  const returning=e.kind.startsWith('return-');assert.equal(leg.legRef,returning?'ba':'ab','direction of event');
  const departKind=returning?'return-depart':'depart',bookKind=returning?'return-book':'book';
  const earlier=kind=>frame.processed.find(x=>x.kind===kind&&x.legExecutionId===e.legExecutionId);
  if([bookKind,departKind,'cancel'].includes(e.kind))assert.ok(e.date>=leg.windowFrom&&e.date<leg.windowUntil,'booking interval');
  if(e.kind===departKind||e.kind==='cancel'){
    const booked=earlier(bookKind);assert.ok(booked&&eventOrder(booked,e)<0,'causal booking');
  }
  if(e.kind===departKind){
    assert.ok(civil(e.eta)&&leg.durationDays>0&&(Date.parse(e.eta)-Date.parse(e.date))/86400000===leg.durationDays,'ETA from actual departure');
  }
  if(['loss','receive','return-receive','wait'].includes(e.kind)){
    const departed=earlier(departKind);assert.ok(departed&&eventOrder(departed,e)<0&&e.date>=departed.eta,'arrival before ETA');
  }
  if(e.kind==='receive'||e.kind==='return-receive'){
    assert.equal(e.fact,[e.shipmentId,e.legExecutionId,e.lineRef,'receipt'].join('/'),'receipt fact');assert.ok(e.receiptId,'receipt identity');
  }
  const atOrigin=(status,bookings=[])=>context(status,'node',leg.from,bookings);
  const atDest=status=>context(status,'node',leg.to);
  const travelling=status=>context(status,'leg-execution',leg.executionId);
  const transitions={
    book:[atOrigin('queued'),atOrigin('reserved',[leg.bookingRef])],
    depart:[atOrigin('reserved',[leg.bookingRef]),travelling('in_transit')],
    loss:[travelling('in_transit'),atDest('arrival_pending')],
    receive:[atDest('arrival_pending'),atDest('partially_delivered')],
    wait:[atDest('arrival_pending'),atDest('blocked')],
    'return-book':[atOrigin('blocked'),atOrigin('return_reserved',[leg.bookingRef])],
    'return-depart':[atOrigin('return_reserved',[leg.bookingRef]),travelling('returning')],
    'return-receive':[travelling('returning'),atDest('returned')],
    cancel:[atOrigin('reserved',[leg.bookingRef]),atOrigin('cancelled')]
  };
  const [before,after]=transitions[e.kind];
  assert.deepEqual(frame.context,before,'checkpoint context');assert.deepEqual(before,f.contexts[e.contextFrom],'context before witness');assert.deepEqual(after,f.contexts[e.contextTo],'context after witness');
  return after;
}
// Tape reader for supplied deltas and snapshots only. No logistics simulation or SaveEnvelope.
function apply(frame,e){
  const previous=frame.processed.find(x=>x.id===e.id);
  if(previous){assert.deepEqual(previous,e,'conflicting event ID');return frame;}
  assert.ok(!frame.processed.some(x=>x.fact===e.fact),'duplicate physical fact');
  const nextContext=validateEvent(frame,e);
  assert.deepEqual(frame.state,f.snapshots[e.from],e.id+' before');
  const next=frame.state.map((v,i)=>v+e.delta[i]);
  invariant(next);assert.deepEqual(next,f.snapshots[e.to],e.id+' after');
  const [o,t,z,l,r,h,u,hb,ub,le,re,rng]=e.delta;
  if(e.kind==='depart'){
    assert.ok(o<0&&t===-o&&z===0&&l===0&&r===o&&h===o*1000&&u===-h);
    assert.equal(e.phase,5);
  }else if(e.kind==='loss'){
    assert.ok(t<0&&l===-t&&o===0&&z===0&&le===1&&re===0);assert.equal(e.phase,2);
    assert.equal(l,Math.floor(frame.state[1]*1000/10000));
  }else if(e.kind==='receive'){
    assert.ok(t<0&&z===-t&&o===0&&l===0&&re===1);assert.equal(e.phase,2);
    assert.ok(e.date>='2026-01-15');
  }else if(e.kind==='return-receive'){
    assert.ok(t<0&&o===-t&&z===0&&l===0&&re===1);assert.equal(e.phase,2);
    assert.ok(e.date>='2026-01-25');
  }else if(e.kind==='cancel'){
    assert.ok(r===-frame.state[4]&&h===-frame.state[5]);
    assert.deepEqual(next,f.snapshots.initial);
  }else if(e.kind==='wait'){
    assert.deepEqual(next,frame.state);
  }else if(e.kind==='book'){
    assert.ok(r>0&&h===r*1000&&o===0&&t===0&&z===0&&l===0);assert.equal(e.phase,4);
  }else if(e.kind==='return-book'){
    assert.equal(hb,frame.state[1]*1000);assert.equal(ub,0);assert.deepEqual(next.slice(0,4),frame.state.slice(0,4));
  }else if(e.kind==='return-depart'){
    assert.equal(hb,-frame.state[7]);assert.equal(ub,-hb);assert.deepEqual(next.slice(0,4),frame.state.slice(0,4));
  }else assert.fail('unknown tape event kind');
  assert.equal(rng,0);
  if(e.kind!=='depart')assert.equal(u,0,'historical outbound quota');
  if(e.kind!=='return-depart')assert.equal(ub,0,'historical return quota');
  return {state:next,context:nextContext,processed:[...frame.processed,clone(e)]};
}
const start=()=>({state:clone(f.snapshots.initial),context:clone(f.contexts.initial),processed:[]});
const run=(frame,ids)=>ids.reduce((x,id)=>apply(x,events.get(id)),frame);
test('parent fixtures and trace identities',()=>{
  for(const p of [a,v2,b,c,d])assert.equal(p.seed,f.seed);
  assert.equal(f.version,2);assert.equal(events.size,f.events.length);assert.equal(new Set(f.events.map(e=>e.fact)).size,f.events.length);
  assert.equal(b.version,2);assert.equal(c.version,2);assert.equal(profile.id,a.profile.id);
  for(const leg of profile.legs){const original=a.legs.find(x=>x.id===leg.legRef);assert.ok(original);for(const k of ['from','to','durationDays'])assert.equal(leg[k],original[k]);assert.ok(civil(leg.windowFrom)&&civil(leg.windowUntil)&&leg.windowFrom<leg.windowUntil);}
  assert.deepEqual(f.snapshots.departed.slice(0,4),c.snapshots.departed.slice(0,4));
  assert.deepEqual(f.snapshots.delivered.slice(0,4),c.snapshots.delivered.slice(0,4));
  assert.deepEqual(f.snapshots.returned.slice(0,4),c.snapshots.returned.slice(0,4));
  assert.equal(f.snapshots.held[4],b.snapshots.held[1]);assert.equal(f.snapshots.held[5],b.snapshots.held[5]);
});
for(const [id,s] of Object.entries(f.snapshots))test('invariant '+id,()=>invariant(s));
for(const t of f.traces){
  test('continuous tape '+t.id,()=>{
    const es=t.events.map(id=>events.get(id));assert.deepEqual(es,[...es].sort(eventOrder));
    const end=run(start(),t.events);assert.deepEqual(end.state,f.snapshots[t.final]);assert.deepEqual(end.context,f.contexts[t.final]);assert.equal(end.processed.length,t.events.length);
  });
  for(const cut of t.cuts)test('checkpoint '+t.id+' '+cut,()=>{
    const full=run(start(),t.events);
    const envelope=clone({version:f.version,seed:f.seed,frame:run(start(),t.events.slice(0,cut)),pending:t.events.slice(cut)});
    assert.equal(envelope.version,f.version);assert.equal(envelope.seed,f.seed);invariant(envelope.frame.state);
    assert.deepEqual(run(envelope.frame,envelope.pending),full);
    assert.deepEqual(run(apply(envelope.frame,events.get(t.events[cut-1])),envelope.pending),full);
  });
}
test('conflicting event and aliased exposure are rejected by tape reader',()=>{
  const frame=run(start(),['01-book','02-depart','03-loss']);const original=clone(frame);
  assert.throws(()=>apply(frame,{...events.get('03-loss'),date:'2026-01-16'}),/conflicting event ID/);
  assert.throws(()=>apply(frame,{...events.get('03-loss'),id:'03-other'}),/duplicate physical fact/);
  assert.deepEqual(frame,original);
});
test('first divergent recorded event even when final state matches',()=>{
  const ids=f.traces[0].events;const reference=ids.map(id=>clone(events.get(id)));const changed=clone(reference);
  changed[2].fact='different-cause';
  const first=reference.findIndex((e,i)=>!isDeepStrictEqual(e,changed[i]));
  const reordered=Object.fromEntries(Object.entries(reference[0]).reverse());assert.ok(isDeepStrictEqual(reference[0],reordered));
  assert.equal(first,2);assert.equal(reference[first].id,'03-loss');assert.equal(reference[first].date,'2026-01-15');assert.equal(reference[first].phase,2);
  assert.deepEqual(reference.at(-1),changed.at(-1));
});
for(const p of f.poolCases)test('pool '+p.id,()=>{
  const pools=new Map();const perGood=new Map();
  for(const [id,unit,q,leg,interval] of p.lines){
    const g=id==='wood'?d.returnProfile.wood:a.goods.find(x=>x.id===id);
    assert.equal(unit,g.unit);assert.ok(nat(q));const k=(p.direction==='shared'?'lane':leg)+'/'+interval;
    pools.set(k,(pools.get(k)??0)+q*g.loadG);perGood.set(id,(perGood.get(id)??0)+q);
  }
  assert.equal([...pools.values()].every(n=>n<=p.capacityG),p.fits);
  assert.equal(perGood.get('fish'),30);assert.ok(perGood.get('wood')>0);
});
// Synthetic projection of authorized observations, not the product read model.
function quote(world,actor,ref,at){
  const k=f.knowledge;
  const report=[k.common,world.report].filter(r=>r.actor===actor&&r.ref===ref&&r.received<=at).sort((a,b)=>cmp(b.received,a.received))[0];
  if(!report)return {status:'unknown'};
  return {routeRef:report.ref,status:report.status,observedAt:report.observed,receivedAt:report.received,etaDays:report.etaDays,uncertain:(Date.parse(at)-Date.parse(report.observed))/86400000>k.staleAfterDays};
}
const validateKnown=(view,mandate)=>mandate&&view.status==='reported-open';
test('two worlds: equal quote and admission before received report',()=>{
  const k=f.knowledge;assert.notDeepEqual(k.worlds[0].hidden,k.worlds[1].hidden);
  for(const w of k.worlds){const q=quote(w,k.actor,k.ref,k.before);assert.deepEqual(q,k.expectedBefore);assert.equal(validateKnown(q,true),true);assert.equal(validateKnown(q,false),false);}
});
test('after authorized report only the informed actor sees a difference',()=>{
  const k=f.knowledge;const qs=k.worlds.map(w=>quote(w,k.actor,k.ref,k.after));
  assert.equal(qs[0].status,'reported-open');assert.equal(qs[1].status,'reported-closed');assert.equal(qs[1].etaDays,null);
  assert.ok(qs.every(q=>q.uncertain===false));assert.deepEqual(qs.map(q=>validateKnown(q,true)),[true,false]);
  for(const q of qs)assert.deepEqual(Object.keys(q).sort(),Object.keys(k.expectedBefore).sort());
  for(const w of k.worlds)assert.deepEqual(quote(w,k.other,k.ref,k.after),k.expectedUnknown);
});
test('unknown references and unauthorized actor do not reveal internal IDs or stock',()=>{
  const k=f.knowledge;
  for(const w of k.worlds){assert.deepEqual(quote(w,k.actor,w.hidden.internalRouteId,k.before),k.expectedUnknown);assert.deepEqual(quote(w,k.other,k.ref,k.before),k.expectedUnknown);assert.equal(validateKnown(k.expectedUnknown,true),false);}
});
test('handoff receipt reconciles net delivery with provenance and unique fact',()=>{
  const h=f.handoff,e=events.get('04-deliver');
  assert.equal(h.physicalFact,e.fact);assert.equal(h.date,e.date);assert.equal(h.quantity,e.delta[2]);
  for(const k of ['shipmentId','lineRef','legRef','legExecutionId','bookingRef','profileVersion','destination','receiptId'])assert.equal(h[k],e[k],'receipt '+k);
  assert.equal(h.legRef,c.receiptDefaults.leg);assert.equal(h.legExecutionId,c.receiptDefaults.legExecutionId);assert.equal(h.destination,c.receiptDefaults.destination);assert.equal(h.destination,a.legs.find(l=>l.id===h.legRef).to);assert.equal(h.physicalFact,c.repeatWitness.physicalFact);
  assert.equal(h.sent,h.quantity+h.lost);assert.equal(h.lost,f.snapshots.delivered[3]);
  assert.equal(h.unit,a.goods.find(g=>g.id===h.goodId).unit);assert.equal(h.catalogVersion,c.receiptDefaults.version);
  for(const [k,v] of [['sourceLotId','lot'],['ownerId','owner'],['expires','expires'],['lineRef','line'],['shipmentId','shipment']])assert.equal(h[k],c.receiptDefaults[v]);
  assert.ok(h.originDate<=h.date&&h.date<h.expires);assert.ok(h.receiptId&&h.orderRef);
});

for(const x of f.auditRejects)test('audit rejection '+x.id,()=>{
  const frame=run(start(),x.prefix),original=clone(frame);
  assert.throws(()=>apply(frame,{...events.get(x.event),...x.patch}),new RegExp(x.message));
  assert.deepEqual(frame,original);
});
test('corrupt checkpoint position and active commitments are rejected by the tape reader',()=>{
  const frame=run(start(),['01-book']);const badPosition=clone(frame),badBooking=clone(frame);
  badPosition.context.position.ref='B';badBooking.context.activeBookings=[];
  for(const bad of [badPosition,badBooking])assert.throws(()=>apply(bad,events.get('02-depart')),/checkpoint context/);
  assert.deepEqual(frame.context,f.contexts.held);
});
