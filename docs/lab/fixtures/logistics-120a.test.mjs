import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { test } from 'node:test';
const f = JSON.parse(readFileSync(new URL('./logistics-120a.json', import.meta.url)));
const safe = n => Number.isSafeInteger(n) && n >= 0;
const legs = new Map(f.legs.map(l => [l.id, l]));
const goods = new Map(f.goods.map(g => [g.id, g]));
test('metadata and reference integrity', () => {
  assert.equal(f.seed,120); assert.equal(f.version,1);
  assert.equal(legs.size,f.legs.length); assert.equal(goods.size,f.goods.length);
  for(const l of legs.values()) { assert.ok(f.nodes.includes(l.from) && f.nodes.includes(l.to)); assert.notEqual(l.from,l.to); assert.ok(safe(l.durationDays) && l.durationDays > 0); assert.ok(safe(l.costMinor)); }
  assert.equal(legs.get('ab').capacityPoolId,legs.get('ba').capacityPoolId);
});
for(const c of f.capacityCases) test(`capacity ${c.id}`, () => {
  const pools = new Map(); let sum = 0;
  for(const [id,kg] of c.bookings) {
    const l=legs.get(id); assert.ok(l && safe(kg) && kg>0);
    const key=c.direction==='shared'?l.capacityPoolId:id;
    pools.set(key,(pools.get(key)??0)+kg*1000); sum+=kg*1000;
  }
  assert.equal(sum,c.expectedG);
  assert.equal([...pools.values()].every(g=>g<=f.profile.capacityKg*1000),c.fits);
});
for(const c of f.conversionCases) test(`conversion ${c.id}`, () => {
  let total=0n; let valid=true;
  for(const [id,q,u] of c.lines) {
    const g=goods.get(id);
    if(!g || g.unit!==u || !safe(q) || q===0) {valid=false;break;}
    total+=BigInt(q)*BigInt(g.loadG);
    if(total>BigInt(Number.MAX_SAFE_INTEGER)) {valid=false;break;}
  }
  assert.equal(valid,c.valid);
  if(valid) assert.equal(total,BigInt(c.expectedG));
});
for(const c of f.routeCases) test(`route ${c.id}`, () => {
  const path=c.legs.map(id=>legs.get(id));
  const valid=path.length>0 && safe(c.transferDays) && path.every((l,i)=>l && (c.durationOverride??l.durationDays)>0 && (i===0 || path[i-1]?.to===l.from));
  assert.equal(valid,c.valid);
  if(valid) {
    assert.equal(path.reduce((s,l)=>s+(c.durationOverride??l.durationDays),0)+(path.length-1)*c.transferDays,c.expectedDays);
    assert.equal(path.reduce((s,l)=>s+l.costMinor,0),c.expectedCostMinor);
  }
});
for(const c of f.intervalCases) test(`interval ${c.date}`,()=>{
  assert.equal(f.profile.from<=c.date && c.date<f.profile.until,c.active);
});
