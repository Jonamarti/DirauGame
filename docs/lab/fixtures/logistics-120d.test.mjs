import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { test } from 'node:test';
const read=name=>JSON.parse(readFileSync(new URL(name,import.meta.url)));
const f=read('./logistics-120d.cases.json');
const a=read('./logistics-120a.json');
const v2=read('./logistics-120a.capacity-v2.json');
const b=read('./logistics-120b.cases.json');
const c=read('./logistics-120c.cases.json');
const civil=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s+'T00:00:00Z'))&&new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s;
const nat=n=>Number.isSafeInteger(n)&&n>=0;
const key=(planId,due)=>planId+'/'+due;
const fish=a.goods.find(g=>g.id==='fish');
// Pure arithmetic and comparisons of supplied schedules/snapshots, not product commands.
test('parent profiles and seed',()=>{
  for(const p of [a,v2,b,c])assert.equal(f.seed,p.seed);
  assert.equal(f.version,1);assert.equal(f.returnProfile.capacityG,a.profile.capacityKg*1000);
  assert.equal(f.returnProfile.payloadG,v2.defaults.payloadKg*1000);
  assert.equal(f.returnProfile.intervalDays,v2.intervalDays);assert.equal(fish.loadG,1000);
  assert.equal(f.returnProfile.wood.unit,'kg');assert.equal(f.returnProfile.wood.loadG,1000);
});
test('explicit civil month ends, unique dates and leap year',()=>{
  const dates=f.calendar.dates;
  assert.ok(dates.every(civil));assert.equal(new Set(dates).size,dates.length);
  assert.deepEqual(dates,[...dates].sort());
  for(const d of dates){const [y,m,day]=d.split('-').map(Number);assert.equal(day,new Date(Date.UTC(y,m,0)).getUTCDate());}
  assert.equal(dates.filter(d=>d.startsWith('2027-02'))[0],'2027-02-28');
  assert.equal(dates.filter(d=>d.startsWith('2028-02'))[0],'2028-02-29');
});
for(const w of f.calendar.windows)test(`window ${w.id}`,()=>{
  const p=f.calendar;assert.ok(civil(w.previous)&&civil(w.current)&&w.previous<=w.current);
  const due=p.dates.filter(d=>p.from<=d&&d<p.until&&w.previous<d&&d<=w.current&&!(w.processed??[]).includes(key(p.planId,d)));
  assert.deepEqual(due,w.expected);
});
test('period identity independent of revision; conflict is not another order',()=>{
  const x=f.identity;const id=p=>key(p.planId,p.due);
  assert.equal(id(x.first),x.expectedKey);assert.deepEqual(x.repeat,x.first);
  assert.equal(id(x.repeat),id(x.first));assert.equal(id(x.changed),id(x.first));
  assert.notDeepEqual(x.changed,x.first);assert.notEqual(id(x.next),id(x.first));
});
for(const p of f.pendingCases)test(`pending ${p.id}`,()=>{
  assert.ok([p.oldTarget,p.oldDispatched,p.newTarget,p.carryCap].every(nat)&&p.oldDispatched<=p.oldTarget);
  const remaining=p.oldTarget-p.oldDispatched;
  const carry=p.policy==='carry'?Math.min(remaining,p.carryCap):0;
  assert.equal(p.newActive,p.newTarget+carry);assert.equal(p.oldArchived,remaining-carry);
  assert.equal(p.newActive+p.oldArchived,p.newTarget+remaining);
});
function exportable(stock,localReserved,otherReserved,need,floor){
  return Math.max(0,stock-localReserved-otherReserved-Math.max(0,need-localReserved)-floor);
}
for(const p of f.protectionCases)test(`protection ${p.id}`,()=>{
  assert.equal(exportable(p.stock,p.localReserved,p.otherReserved,p.need,p.floor),p.expected);
});
for(const [i,p] of f.supplier.rows.entries())test(`finite provider ${p.due}`,()=>{
  const s=f.supplier;assert.ok(f.calendar.dates.includes(p.due));
  const before=(i===0?s.opening:s.rows[i-1].after)+p.production;
  assert.equal(p.before,before);
  const q=Math.min(s.target,exportable(before,0,0,0,s.floor),Math.floor(s.capacityG/fish.loadG));
  assert.equal(p.departed,q);assert.equal(p.after,before-q);assert.equal(p.remaining,s.target-q);
});
test('supplier global balance; recurring order does not replenish stock',()=>{
  const s=f.supplier;const total=s.rows.reduce((n,r)=>n+r.departed,0);const produced=s.rows.reduce((n,r)=>n+r.production,0);
  assert.equal(total,s.totalDispatched);assert.equal(s.rows.at(-1).after,s.closing);assert.equal(s.closing+total,s.opening+produced);
});
for(const x of f.returnCases)test(`return ${x.id}`,()=>{
  const p={...f.returnProfile,...x.input};
  const occupiedG=x.direction==='shared'&&Math.floor(p.departureDay/p.intervalDays)===0?p.fishOut*fish.loadG:0;
  const room=Math.min(p.capacityG-occupiedG,p.payloadG,p.terminalFreeG);
  const q=!x.requestPresent||p.departureDay<p.readyDay||p.vehiclesFree===0||p.passagesFree===0?0:Math.min(p.request,Math.max(0,p.stock-p.floor),Math.floor(room/p.wood.loadG));
  assert.equal(q,x.expected);
});
test('return witnesses agree with shared/separate parent agendas',()=>{
  const x=v2.cases.find(t=>t.id==='shared-30-20');const y=v2.cases.find(t=>t.id==='shared-30-30');
  assert.deepEqual(x.errors,[]);assert.deepEqual(y.errors,['flow']);
  assert.equal(x.trips[0][7],f.returnProfile.fishOut);assert.equal(x.trips[1][7],f.returnCases[0].expected);
});
test('detour is a known slower option, not a material shortcut',()=>{
  const [direct,detour]=f.routes.known;
  assert.ok(detour.days>direct.days);assert.ok(f.routes.known.every(r=>civil(r.observed)));
  assert.equal(direct.status,'reported-closed');assert.equal(detour.status,'reported-open');
});
for(const x of f.routes.cases)test(`route guard ${x.id}`,()=>{
  const known=f.routes.known.find(r=>r.ref===x.ref);
  const ok=Boolean(known)&&known.status==='reported-open'&&x.access==='allowed'&&x.capacity>0;
  assert.equal(ok,x.expected);
});
test('blocked shipment keeps custody and loss; new ETA starts at actual departure',()=>{
  const r=f.resume;
  assert.deepEqual(r.before,c.snapshots.blocked.slice(0,4));assert.deepEqual(r.waiting,r.before);
  assert.ok([r.oldEta,r.reopen,r.depart,r.newEta].every(civil));assert.ok(r.depart>=r.reopen&&r.reopen>r.oldEta);
  assert.equal((Date.parse(r.newEta)-Date.parse(r.depart))/86400000,r.days);
  assert.equal(r.days,f.routes.known.find(x=>x.ref==='detour').days);
});
for(const x of f.resume.checks)test(`resume ${x.date}`,()=>{
  const r=f.resume;assert.ok(civil(x.date));
  const expected=x.date<r.newEta?r.waiting:[r.before[0],0,r.before[1]+r.before[2],r.before[3]];
  assert.deepEqual(x.after,expected);assert.equal(x.after.reduce((n,q)=>n+q,0),100);
});
