import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { test } from 'node:test';
const f = JSON.parse(readFileSync(new URL('./logistics-120a.capacity-v2.json', import.meta.url)));
const nat = n => Number.isSafeInteger(n) && n >= 0;
const interval = day => Math.floor(day / f.intervalDays);
const validTrip = ([id,from,to,depart,arrive,ready,count,load]) =>
  typeof id === 'string' && id.length > 0 && ['A','B'].includes(from) && ['A','B'].includes(to) && from !== to &&
  [depart,arrive,ready,count,load].every(nat) && depart < arrive && arrive <= ready && count > 0;
const add = (map,key,n) => map.set(key,(map.get(key) ?? 0)+n);
// Static checks on supplied schedules, not a planner or domain implementation.
function witness(c) {
  const p = {...f.defaults,...c.profile};
  const errors = new Set(), flow = new Map(), passages = new Map(), terminal = new Map();
  const trips = [...c.trips].sort((a,b)=>a[3]-b[3] || (a[0]<b[0]?-1:a[0]>b[0]?1:0));
  assert.equal(new Set(trips.map(t=>t[0])).size,trips.length);
  for (const t of trips) assert.ok(validTrip(t));
  let totalKg=0;
  for (const [i,t] of trips.entries()) {
    const [,from,to,depart,arrive,,count,load]=t;
    totalKg+=load;
    if (load>count*p.payloadKg) errors.add('payload');
    const incoming=trips.slice(0,i).filter(x=>x[2]===from && x[5]<=depart).reduce((s,x)=>s+x[6],0);
    const outgoing=trips.slice(0,i).filter(x=>x[1]===from).reduce((s,x)=>s+x[6],0);
    if (count>p.fleet[from]+incoming-outgoing) errors.add('fleet');
    const pool=p.direction==='shared'?'AB':from+to;
    const key=pool+':'+interval(depart);
    add(flow,key,load);
    add(passages,key,count);
    add(terminal,from+':'+interval(depart),load);
    add(terminal,to+':'+interval(arrive),load);
  }
  if ([...flow.values()].some(n=>n>p.flowKg)) errors.add('flow');
  if ([...passages.values()].some(n=>n>p.passages)) errors.add('passages');
  if ([...terminal].some(([key,n])=>n>p.terminalKg[key.split(':')[0]])) errors.add('terminal');
  return {totalKg,errors:[...errors].sort()};
}
test('capacity v2 metadata and explicit fixture-only time',()=>{
  assert.equal(f.version,2); assert.equal(f.seed,120); assert.equal(f.epoch,'2026-01-08');
  assert.equal(f.intervalDays,7); assert.equal(interval(6),0); assert.equal(interval(7),1);
  assert.equal(new Set(f.cases.map(c=>c.id)).size,f.cases.length);
});
for(const c of f.cases) test(`capacity v2 ${c.id}`,()=>{
  assert.deepEqual(witness(c),{totalKg:c.totalKg,errors:c.errors});
});
for(const trip of f.invalidTrips) test(`invalid trip ${trip[0]}`,()=>assert.equal(validTrip(trip),false));
test('insertion order does not change witness',()=>{
  for(const c of f.cases) assert.deepEqual(witness({...c,trips:[...c.trips].reverse()}),witness(c));
});
