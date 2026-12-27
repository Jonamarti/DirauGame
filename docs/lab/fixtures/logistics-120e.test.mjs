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
// Tape reader for supplied deltas and snapshots only. No logistics simulation or SaveEnvelope.
function apply(frame,e){
  const previous=frame.processed.find(x=>x.id===e.id);
  if(previous){assert.deepEqual(previous,e,'conflicting event ID');return frame;}
  assert.ok(!frame.processed.some(x=>x.fact===e.fact),'duplicate physical fact');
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
  return {state:next,processed:[...frame.processed,clone(e)]};
}
const start=()=>({state:clone(f.snapshots.initial),processed:[]});
const run=(frame,ids)=>ids.reduce((x,id)=>apply(x,events.get(id)),frame);
test('parent fixtures and trace identities',()=>{
  for(const p of [a,v2,b,c,d])assert.equal(p.seed,f.seed);
  assert.equal(f.version,1);assert.equal(events.size,f.events.length);assert.equal(new Set(f.events.map(e=>e.fact)).size,f.events.length);
  assert.deepEqual(f.snapshots.departed.slice(0,4),c.snapshots.departed.slice(0,4));
  assert.deepEqual(f.snapshots.delivered.slice(0,4),c.snapshots.delivered.slice(0,4));
  assert.deepEqual(f.snapshots.returned.slice(0,4),c.snapshots.returned.slice(0,4));
  assert.equal(f.snapshots.held[4],b.snapshots.held[1]);assert.equal(f.snapshots.held[5],b.snapshots.held[5]);
});
for(const [id,s] of Object.entries(f.snapshots))test('invariant '+id,()=>invariant(s));
for(const t of f.traces){
  test('continuous tape '+t.id,()=>{
    const es=t.events.map(id=>events.get(id));assert.deepEqual(es,[...es].sort(eventOrder));
    const end=run(start(),t.events);assert.deepEqual(end.state,f.snapshots[t.final]);assert.equal(end.processed.length,t.events.length);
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
  assert.equal(h.sent,h.quantity+h.lost);assert.equal(h.lost,f.snapshots.delivered[3]);
  assert.equal(h.unit,a.goods.find(g=>g.id===h.goodId).unit);assert.equal(h.catalogVersion,c.receiptDefaults.version);
  for(const [k,v] of [['sourceLotId','lot'],['ownerId','owner'],['expires','expires'],['lineRef','line'],['shipmentId','shipment']])assert.equal(h[k],c.receiptDefaults[v]);
  assert.ok(h.originDate<=h.date&&h.date<h.expires);assert.ok(h.receiptId&&h.orderRef);
});
