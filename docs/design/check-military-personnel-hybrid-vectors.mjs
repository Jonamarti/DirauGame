// MIL-03a v2: static candidate snapshots, not a population or transition engine.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const int = n => Number.isSafeInteger(n) && !Object.is(n,-0);
const nn = n => int(n) && n >= 0;
const pos = n => int(n) && n > 0;
const bp = n => nn(n) && n <= 10000;
const id = s => typeof s === 'string' && /^[a-z][a-z0-9-]{0,63}$/.test(s);
const fail = reason => { throw Error(reason); };
const clone = x => JSON.parse(JSON.stringify(x));
const sorted = m => Object.fromEntries([...m.entries()].sort(([a],[b]) => a < b ? -1 : a > b ? 1 : 0));
const add = (m,k,n) => { const total = (m.get(k) ?? 0) + n; if (!nn(total)) fail('overflow'); m.set(k,total); };
const mapIds = (rows,key=x=>x.id) => {
  const m = new Map();
  for (const row of rows) { const k=key(row); if (!id(k)||m.has(k)) fail('duplicate-id'); m.set(k,row); }
  return m;
};
// All values in this homogeneous-row key are exact synthetic attributes, not averaged bins.
const jointKey = r => JSON.stringify([r.cohort,r.force,r.group,r.loc,r.job,r.workSuspended,r.band,r.xp,r.skillBp,r.injury,r.activity,r.healthBp,r.fatigueBp,r.hungerBp,r.thirstBp,r.moraleBp,r.kit]);
function inspect(s) {
  if (!nn(s.now)) fail('time-range');
  const cohorts=mapIds(s.cohorts,c=>c[0]), rows=mapIds(s.rows), profiles=mapIds(s.profiles), eq=mapIds(s.equipment);
  const assigned=new Map(), joint=new Map(), occupations=new Map(), gear=new Map(), units=new Map(), dormant=new Map();
  let population=0,mobilized=0,individuals=0,dormantProfiles=0,equipment=0;
  for(const [cid,n,a,job] of cohorts.values()) {
    if(!nn(n)||!nn(a)||a>n||!nn(population+n)||!nn(mobilized+a)||!id(job)) fail('population-range');
    population+=n; mobilized+=a;
  }
  for(const r of rows.values()) {
    if(!pos(r.n)) fail('row-count');
    const c=cohorts.get(r.cohort);
    if(!c||c[3]!==r.job) fail('cohort-reference');
    if(r.kind==='individual') {
      if(r.n!==1||!id(r.person)) fail('representation');
      const p=profiles.get(r.person);
      if(!p||p.allocation!==r.id||p.cohort!==r.cohort) fail('profile-reference');
      individuals++;
    } else if(r.kind!=='cohort'||r.person!==null) fail('representation');
    if(!s.forces.includes(r.force)||(r.group!==null&&!s.groups.some(g=>g[0]===r.group&&g[1]===r.force))) fail('group-reference');
    if(!s.locations.includes(r.loc)) fail('location-reference');
    if(r.workSuspended!==true) fail('civil-work-overlap');
    if(!nn(r.xp)||!['skillBp','healthBp','fatigueBp','hungerBp','thirstBp','moraleBp'].every(k=>bp(r[k]))) fail('metric-range');
    if(!['novice','experienced','veteran'].includes(r.band)||!['none','recoverable','lasting'].includes(r.injury)||!['idle','marching','resting','training','engaged','recovering','held'].includes(r.activity)) fail('state-range');
    if(!Object.hasOwn(s.kits,r.kit)) fail('equipment-kit');
    add(assigned,r.cohort,r.n); add(joint,jointKey(r),r.n); add(occupations,r.job,r.n);
  }
  for(const p of profiles.values()) {
    if(!cohorts.has(p.cohort)||!id(p.history)||!nn(p.knownSince)||p.knownSince>s.now) fail('profile-reference');
    if(p.allocation===null) { add(dormant,p.cohort,1); dormantProfiles++; }
    else { const r=rows.get(p.allocation); if(!r||r.kind!=='individual'||r.person!==p.id||r.cohort!==p.cohort) fail('profile-reference'); }
  }
  for(const [cid,n,a] of cohorts.values()) if((assigned.get(cid)??0)!==a||(dormant.get(cid)??0)>n-a) fail('population-reconcile');
  for(const e of eq.values()) {
    const r=rows.get(e.allocation); if(!r) fail('equipment-reference');
    if(e.state!=='committed'||!id(e.lot)||!id(e.owner)) fail('equipment-state');
    const g=Object.hasOwn(s.goods,e.good)?s.goods[e.good]:null;
    if(!g||g[0]!==e.unit||g[1]!==e.catalog) fail('equipment-catalog');
    if(!pos(e.n)||!nn(equipment+e.n)) fail('equipment-range');
    equipment+=e.n;
    add(units,JSON.stringify([r.id,e.good]),e.n);
    add(gear,JSON.stringify([jointKey(r),e.good,e.unit,e.catalog,e.lot,e.owner]),e.n);
  }
  const expectedUnits=new Map();
  for(const r of rows.values()) for(const [good,qty] of Object.entries(s.kits[r.kit])) {
    if(!pos(qty)||!pos(qty*r.n)) fail('equipment-kit');
    add(expectedUnits,JSON.stringify([r.id,good]),qty*r.n);
  }
  if(JSON.stringify(sorted(units))!==JSON.stringify(sorted(expectedUnits))) fail('equipment-kit');
  return {summary:{population,mobilized,notMobilized:population-mobilized,anonymous:mobilized-individuals,individuals,dormantProfiles,rows:rows.size,jointRows:joint.size,equipment,occupations:sorted(occupations)},joint:sorted(joint),gear:sorted(gear),profiles,rows};
}
function change(s,path,value){ let o=s; for(const k of path.slice(0,-1)) o=o[k]; o[path.at(-1)]=clone(value); }
function variant(v,name){
  const s=clone(v.base); if(name==='base') return s;
  const patch=v.variants[name]; if(!patch) fail('unknown-variant');
  for(const [key,i,extra] of patch.copy??[]) s[key].push({...clone(v.base[key][i]),...clone(extra)});
  for(const [path,value] of patch.set??[]) change(s,path,value);
  for(const [key,value] of patch.append??[]) s[key].push(clone(value));
  for(const [key,i] of patch.remove??[]) s[key].splice(i,1);
  return s;
}
// Check supplied before/after snapshots; do not generate or perform a material transition.
function compare(a,b,newProfiles){
  const x=inspect(a),y=inspect(b);
  if(a.now!==b.now||JSON.stringify(a.cohorts)!==JSON.stringify(b.cohorts)) fail('population-conservation');
  if(JSON.stringify(x.joint)!==JSON.stringify(y.joint)) fail('joint-conservation');
  if(JSON.stringify(x.gear)!==JSON.stringify(y.gear)) fail('equipment-conservation');
  for(const [k,p] of x.profiles){
    const q=y.profiles.get(k);
    if(!q||p.cohort!==q.cohort||p.history!==q.history||p.knownSince!==q.knownSince||(p.allocation===null)!==(q.allocation===null)) fail('profile-conservation');
    if(p.allocation!==null&&jointKey(x.rows.get(p.allocation))!==jointKey(y.rows.get(q.allocation))) fail('profile-conservation');
  }
  const actual=[...y.profiles.keys()].filter(k=>!x.profiles.has(k)).sort();
  if(JSON.stringify(actual)!==JSON.stringify([...newProfiles].sort())) fail('profile-conservation');
  for(const k of actual){const p=y.profiles.get(k); if(p.knownSince!==b.now||p.allocation===null) fail('profile-conservation');}
  return 'ok';
}
const result = fn => {try{return fn();}catch(e){return e.message;}};
function verify(v){
  assert.equal(v.version,'mil-personnel-hybrid-v2');
  let n=1;
  const same=(name,actual,expected)=>{assert.deepEqual(actual,expected,name);n++;};
  for(const c of v.snapshotCases){
    const s=variant(v,c.variant??'base');if(c.patch)change(s,...c.patch);
    const before=JSON.stringify(s);
    same(c.id,result(()=>inspect(s).summary),c.expected==='base'?v.expectedBase:c.expected);
    same(c.id+' read-only',JSON.stringify(s),before);
  }
  for(const c of v.transitionCases){
    const a=variant(v,c.from),b=variant(v,c.to),before=JSON.stringify([a,b]);
    same(c.id,result(()=>compare(a,b,c.newProfiles)),c.expected);
    same(c.id+' read-only',JSON.stringify([a,b]),before);
  }
  // Count equal marginal experience distributions despite changed joint distribution.
  const marginal=s=>{const m=new Map();for(const r of s.rows)add(m,r.band,r.n);return sorted(m);};
  same('same experience marginals',marginal(v.base),marginal(variant(v,'correlationLost')));
  same('same occupation marginals',inspect(v.base).summary.occupations,inspect(variant(v,'correlationLost')).summary.occupations);
  const reorder=clone(v.base);for(const k of ['cohorts','rows','profiles','equipment'])reorder[k].reverse();
  same('canonical summary',inspect(reorder).summary,v.expectedBase);
  same('canonical joint',inspect(reorder).joint,inspect(v.base).joint);
  const s=clone(v.base);s.rows[0].n=-0;same('negative zero',result(()=>inspect(s)),'row-count');
  s.rows[0].n=NaN;same('NaN',result(()=>inspect(s)),'row-count');
  // The scale case constructs only its 12 anonymous rows, never one record per person.
  const large={now:60,cohorts:[],forces:['force-a'],groups:[],locations:['loc-a'],kits:{none:{}},goods:{},rows:[],profiles:[],equipment:[]};
  const byBand=[0,0,0],byOccupation=[];
  for(const [job,...counts] of v.scale.occupations){
    const total=counts.reduce((a,b)=>a+b,0);byOccupation.push(total);large.cohorts.push([job,total,total,job]);
    counts.forEach((count,i)=>{byBand[i]+=count;large.rows.push({...v.base.rows[2],id:job+'-'+i,cohort:job,job,n:count,group:null,band:v.scale.bands[i],xp:i,skillBp:i*1000});});
  }
  const big=inspect(large).summary;
  same('million represented',{people:big.population,rows:big.rows,profiles:large.profiles.length,byBand,byOccupation},v.scale.expected);
  same('million all mobilized',big.mobilized,1000000);
  same('million no individual record',big.individuals,0);
  return n;
}
const v=JSON.parse(readFileSync(new URL('./military-personnel-hybrid-vectors.json',import.meta.url),'utf8'));
const n=verify(v);
const mutations=[
  ['double-count',x=>{x.expectedBase.population=860;}],
  ['marginal-only',x=>{x.transitionCases.find(c=>c.id==='joint-not-marginal').expected='ok';}],
  ['erase-profile',x=>{x.transitionCases.find(c=>c.id==='do-not-erase-person').expected='ok';}],
  ['erase-dormant',x=>{x.transitionCases.find(c=>c.id==='do-not-erase-dormant').expected='ok';}],
  ['lot-loss',x=>{x.transitionCases.find(c=>c.id==='preserve-lot-provenance').expected='ok';}],
  ['reserved-equipped',x=>{x.snapshotCases.find(c=>c.id==='reservation-not-equipment').expected='base';}],
  ['million-rows',x=>{x.scale.expected.rows=1000000;}]
];
for(const [name,mutate] of mutations){const copy=clone(v);mutate(copy);assert.throws(()=>verify(copy),undefined,name);console.log('DETECTED '+name);}
console.log('MIL-03a hybrid v2: '+n+'/'+n+' assertions; '+mutations.length+'/'+mutations.length+' negative controls detected');
