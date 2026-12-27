import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { test } from 'node:test';
const read = name => JSON.parse(readFileSync(new URL(name, import.meta.url)));
const f = read('./logistics-120b.cases.json');
const a = read('./logistics-120a.json');
const v2 = read('./logistics-120a.capacity-v2.json');
const goods = new Map(a.goods.map(g => [g.id,g]));
const nat = n => Number.isSafeInteger(n) && n >= 0;
// Arithmetic witness for a supplied single-good candidate, not product dispatch.
function quantity(x) {
  assert.ok(Object.values(x).every(nat));
  assert.ok(x.localReserved<=x.stock && x.otherReserved<=x.stock-x.localReserved && x.occupiedG<=x.flowG);
  assert.ok(x.payloadG>0 && x.fleetG%x.payloadG===0);
  assert.ok(x.orderCommitted<=x.pending && x.orderCommitted<=x.otherReserved);
  const free=x.stock-x.localReserved-x.otherReserved;
  const exportable=Math.max(0,Math.max(0,free-Math.max(0,x.localNeed-x.localReserved))-x.floor);
  // Homogeneous fleet, one passage per vehicle; fleetG is aggregate free payload.
  const passageLimitedG=Math.min(x.fleetG/x.payloadG,x.freePassages)*x.payloadG;
  const room=Math.min(x.flowG-x.occupiedG,passageLimitedG,x.loadTerminalG,x.unloadTerminalG);
  return Math.min(x.pending-x.orderCommitted,exportable,Math.floor(room/goods.get('fish').loadG));
}
test('parent profiles and seed',()=>{
  assert.equal(f.seed,a.seed); assert.equal(f.seed,v2.seed); assert.equal(f.version,2);
  assert.equal(f.parent.profile,a.profile.id); assert.equal(f.parent.capacityVersion,v2.version);
  assert.equal(f.defaults.flowG,a.profile.capacityKg*1000); assert.equal(f.defaults.fleetG,v2.defaults.payloadKg*1000); assert.equal(f.defaults.payloadG,v2.defaults.payloadKg*1000);
  assert.equal(f.date,a.profile.from); assert.equal(f.date,v2.epoch);
});
for(const c of f.quantityCases) test(`quantity ${c.id}`,()=>assert.equal(quantity({...f.defaults,...c.input}),c.expected));
function allocation(orders) {
  const rank={vital:0,strategic:1,ordinary:2};
  const cmp=(a,b)=>a<b?-1:a>b?1:0;
  let room=quantity(f.defaults);
  return [...orders].sort((a,b)=>rank[a[1]]-rank[b[1]]||cmp(a[2],b[2])||cmp(a[0],b[0])).map(([id,,,request])=>{
    const q=Math.min(request,room); room-=q; return [id,q];
  });
}
for(const c of f.priorityCases) test(`priority ${c.id}`,()=>{
  assert.deepEqual(allocation(c.orders),c.expected);
  assert.deepEqual(allocation([...c.orders].reverse()),c.expected);
});
const {initial,held,departed,cancelled}=f.snapshots;
test('all snapshots conserve physical stock, not reservations',()=>{
  for(const s of Object.values(f.snapshots)) {
    assert.ok(s.every(nat)); assert.equal(s[0]+s[2]+s[3],100); assert.ok(s[1]<=s[0]);
    assert.equal(s[1]*1000,s[5]); assert.ok(s[5]+s[6]<=f.defaults.flowG);
    assert.ok(s[7]+s[8]<=1); assert.equal(s[9],s[7]+s[8]); assert.equal(s[10],7);
  }
});
test('reserve without withdrawing or satisfying the order',()=>{
  const q=quantity(f.defaults);
  assert.deepEqual(held,[initial[0],q,0,0,initial[4],q*1000,0,1,0,1,initial[10]]);
  assert.equal(held[4]-held[1],40); // pending not yet committed
});
test('depart once; destination does not receive',()=>{
  const q=held[1];
  assert.deepEqual(departed,[held[0]-q,0,q,0,held[4]-q,0,held[5],0,1,held[9],held[10]]);
});
test('cancel before departure releases held capacity and stock reservation',()=>assert.deepEqual(cancelled,initial));
test('same interval departure does not release consumed quota',()=>{
  assert.equal(quantity({...f.defaults,stock:departed[0],pending:departed[4],occupiedG:departed[6]}),0);
});
function checkDepartures(m){
  let stock=m.stock??100,used=0,vehicles=m.vehicles,passages=m.passages;
  for(const [,pending,expected,stockAfter,usedAfter,vehiclesAfter,passagesAfter] of m.rows) {
    const q=quantity({...f.defaults,stock,pending,flowG:m.flowG??f.defaults.flowG,occupiedG:used,fleetG:vehicles*m.payloadG,payloadG:m.payloadG,freePassages:passages});
    assert.equal(q,expected);
    stock-=q; used+=q*1000; if(q>0){const count=Math.ceil(q*goods.get('fish').loadG/m.payloadG);vehicles-=count;passages-=count;}
    assert.deepEqual([stock,used,vehicles,passages],[stockAfter,usedAfter,vehiclesAfter,passagesAfter]);
  }
}
test('multiple departures use distinct vehicles and the remaining shared quota',()=>checkDepartures(f.multiDeparture));
test('a multi-vehicle departure consumes every used passage and vehicle',()=>checkDepartures(f.multiVehicleDeparture));
for(const c of f.guards) test(`guard witness ${c.id}`,()=>{
  const guards=c.phase==='prepare'?['access','lot','capacity','obligation']:['access','lot','capacity','booking'];
  assert.ok(c.fail.every(x=>guards.includes(x)));
  assert.equal(c.fail.length===0,c.expected);
  // Rejection postcondition is a supplied snapshot contract, not an exercised command.
  const before=c.phase==='prepare'?initial:held;
  assert.deepEqual(f.snapshots[c.after],c.expected?held:before);
});
for(const c of f.bundle.cases) test(`exact bundle ${c.id}`,()=>{
  let load=0n; const requested={fish:0,tool:0}; let valid=true; const seen=new Set();
  for(const [id,q,u] of c.lines) {
    const g=goods.get(id);
    if(!g||!(id in requested)||g.unit!==u||!nat(q)||q===0||seen.has(id)||q>f.bundle.stock[id]) {valid=false;break;}
    seen.add(id); requested[id]=q; load+=BigInt(q)*BigInt(g.loadG);
  }
  valid=valid && load<=BigInt(c.capacityG);
  assert.equal(valid,c.valid);
  assert.deepEqual(valid?requested:{fish:0,tool:0},c.reserved);
  if(valid) assert.equal(load,BigInt(c.loadG));
});
test('known view witness is identical although material permission differs',()=>{
  assert.notEqual(f.quoteWitness.worlds[0].material,f.quoteWitness.worlds[1].material);
  assert.deepEqual(f.quoteWitness.known,f.quoteWitness.expected);
  assert.ok(!('material' in f.quoteWitness.expected));
});
test('receipt identity and conflict witness',()=>{
  const x=f.receiptWitness;
  assert.deepEqual(x.repeat,x.payload); assert.notDeepEqual(x.conflict,x.payload);
  assert.deepEqual(f.snapshots[x.afterRepeat],departed); assert.deepEqual(f.snapshots[x.afterConflict],departed);
});

for(const c of f.invalidQuantity) test('invalid quantity '+c.id,()=>assert.throws(()=>quantity({...f.defaults,...c.input})));
function cancelHeld(rows,id){return rows.filter(r=>r.id!==id||r.state!=='held');}
function cancellationSummary(rows,w){
  const held=rows.filter(r=>r.state==='held'),used=rows.filter(r=>r.state==='departed');
  const sum=(rs,k)=>rs.reduce((n,r)=>n+r[k],0);
  const reserved=sum(held,'quantity'),heldG=reserved*goods.get('fish').loadG,usedG=sum(used,'quantity')*goods.get('fish').loadG;
  assert.equal(sum(used,'quantity'),w.transit);assert.equal(w.stock+w.transit,100);
  assert.ok(reserved<=w.stock&&heldG+usedG<=w.capacityG);
  return {active:held.map(r=>r.id),reserved,usedG,heldG,heldVehicles:sum(held,'vehicles'),committedVehicles:sum(used,'vehicles'),uncommitted:w.pending-sum(held.filter(r=>r.order==='order-a'),'quantity')};
}
for(const c of f.selectiveCancellation.cases)test('selective cancellation '+c.id,()=>{
  const w=f.selectiveCancellation,original=JSON.stringify(w.bookings);
  const after=cancelHeld(w.bookings,c.cancel);
  const {id,cancel,...expected}=c;
  assert.deepEqual(cancellationSummary(after,w),expected);
  assert.deepEqual(cancelHeld(after,c.cancel),after);assert.equal(JSON.stringify(w.bookings),original);
});
