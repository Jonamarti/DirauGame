// Independent static personnel snapshot checker; not a mobilisation or population engine.
import {readFileSync} from 'node:fs';
function verify(v){
 let count=0;
 const int=x=>Number.isSafeInteger(x)&&!Object.is(x,-0);
 const id=x=>typeof x==="string"&&/^[a-z][a-z0-9-]{0,63}$/.test(x);
 const bp=x=>int(x)&&x>=0&&x<=10000;
 const nonneg=x=>int(x)&&x>=0;
 const uniq=a=>Array.isArray(a)&&new Set(a).size===a.length;
 const asc=(a,b)=>a<b?-1:a>b?1:0;
 const fail=reason=>{throw new Error(reason)};
 function inspect(s){
  if(s.version!=="mil-personnel-candidate-v1")fail("version");
  if(!nonneg(s.now))fail("timestamp");
  for(const name of ["cohorts","forces","groups","people","goods","material","combatants","archives"]){
   if(!s[name].every(x=>id(x.id))||!uniq(s[name].map(x=>x.id)))fail("duplicate-id");
  }
  const map=name=>new Map(s[name].map(x=>[x.id,x]));
  const cohorts=map("cohorts"),forces=map("forces"),groups=map("groups"),people=map("people"),combatants=map("combatants"),goods=map("goods"),material=map("material");
  let population=0,mobilized=0;
  for(const c of s.cohorts){
   if(!nonneg(c.people)||!nonneg(c.mobilized)||c.mobilized>c.people||!nonneg(population+c.people)||!nonneg(mobilized+c.mobilized))fail("population-range");
   if(!uniq(c.communityIds)||!c.communityIds.length||!c.communityIds.every(x=>s.communities.includes(x)))fail("community-reference");
   population+=c.people;mobilized+=c.mobilized;
  }
  for(const f of s.forces)if(!s.communities.includes(f.operatorId)||!id(f.authorityRef))fail("service-authority");
  for(const g of s.groups)if(!forces.has(g.forceId))fail("group-reference");
  if(!s.people.every(p=>id(p.personRef))||!uniq(s.people.map(p=>p.personRef)))fail("duplicate-person");
  for(const p of s.people){
   if(!cohorts.has(p.cohortId))fail("cohort-reference");
   if(!p.alive||p.alive!==true)fail("life-status");
   if(p.civilWorkActive!==false)fail("civil-work-overlap");
   if(p.priorEmploymentRef!==null&&!s.employmentRefs.includes(p.priorEmploymentRef))fail("employment-reference");
   if(!forces.has(p.authorizedForceId)||!id(p.authorityRef))fail("service-authority");
   if(!s.locations.includes(p.locationRef))fail("location-reference");
  }
  const assignments=new Set(),usedEquipment=new Set();
  for(const c of s.combatants){
   const p=people.get(c.allocationRef);
   if(!p)fail("person-reference");
   if(assignments.has(p.id))fail("double-assignment");
   assignments.add(p.id);
   if(p.authorizedForceId!==c.forceId||!forces.has(c.forceId))fail("service-authority");
   if(c.groupId!==null&&groups.get(c.groupId)?.forceId!==c.forceId)fail("group-reference");
   if(c.locationRef!==p.locationRef)fail("location-reference");
   for(const k of ["healthBp","fatigueBp","hungerBp","thirstBp","moraleBp"])if(!bp(c[k]))fail("metric-range");
   if(!nonneg(c.asOf)||c.asOf!==s.now)fail("timestamp");
   if(!["idle","marching","resting","training","engaged","recovering","held"].includes(c.activity))fail("activity");
   if(!["none","recoverable","lasting"].includes(c.injuryState))fail("injury-state");
   if(!["ready","limited","unavailable"].includes(c.availability)||(c.activity==="held"&&c.availability!=="unavailable"))fail("availability");
   if(!uniq(c.skills.map(x=>x.capabilityId))||!c.skills.every(x=>s.capabilities.includes(x.capabilityId)))fail("skill-reference");
   if(!c.skills.every(x=>bp(x.skillBp)&&nonneg(x.experience)))fail("skill-range");
   if(!uniq(c.equipmentRefs))fail("equipment-duplicate");
   for(const ref of c.equipmentRefs){
    const e=material.get(ref);
    if(!e)fail("equipment-reference");
    if(e.holderId!==c.id)fail("equipment-holder");
    if(usedEquipment.has(ref))fail("equipment-duplicate");
    usedEquipment.add(ref);
    if(e.state!=="committed"||!id(e.lotRef))fail("equipment-state");
    const g=goods.get(e.goodId);
    if(!g||g.unit!==e.unit||g.catalogVersion!==e.catalogVersion)fail("equipment-good");
    if(!int(e.quantity)||e.quantity<=0)fail("equipment-quantity");
   }
  }
  for(const f of s.forces)if(f.commanderId!==null&&combatants.get(f.commanderId)?.forceId!==f.id)fail("command-reference");
  for(const g of s.groups)if(g.commanderId!==null&&combatants.get(g.commanderId)?.groupId!==g.id)fail("command-reference");
  if(assignments.size!==s.people.length||s.cohorts.some(c=>s.people.filter(p=>p.cohortId===c.id).length!==c.mobilized))fail("population-reconcile");
  if(s.material.some(e=>!usedEquipment.has(e.id)))fail("equipment-orphan");
  const totals=new Map();
  for(const e of s.material){
   const prev=totals.get(e.goodId)?.quantity??0;
   if(!nonneg(prev+e.quantity))fail("equipment-quantity");
   totals.set(e.goodId,{goodId:e.goodId,unit:e.unit,quantity:prev+e.quantity});
  }
  return {population,mobilized,notMobilized:population-mobilized,forces:s.forces.map(f=>({id:f.id,count:s.combatants.filter(c=>c.forceId===f.id).length})).sort((a,b)=>asc(a.id,b.id)),groups:s.groups.map(g=>({id:g.id,count:s.combatants.filter(c=>c.groupId===g.id).length})).sort((a,b)=>asc(a.id,b.id)),unattached:s.combatants.filter(c=>c.groupId===null).length,wounded:s.combatants.filter(c=>c.injuryState!=="none").length,equipment:[...totals.values()].sort((a,b)=>asc(a.goodId,b.goodId))};
 }
 const same=(caseId,a,b)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error(caseId+": expected "+JSON.stringify(b)+" observed "+JSON.stringify(a));count++};
 for(const c of v.cases){
  const s=JSON.parse(JSON.stringify(v.base));
  for(const {path,value} of c.changes){let obj=s;for(const k of path.slice(0,-1))obj=obj[k];obj[path[path.length-1]]=value}
  const before=JSON.stringify(s);
  let result;try{result=inspect(s)}catch(e){result=e.message}
  same(c.id,result,c.expected);
  same(c.id+"-unchanged",JSON.stringify(s),before);
 }
 const reordered=JSON.parse(JSON.stringify(v.base));
 for(const k of ["cohorts","forces","groups","people","goods","material","combatants","archives"])reordered[k].reverse();
 same("canonical-read-summary",inspect(reordered),v.cases[0].expected);
 return count;
}
const vectors=JSON.parse(readFileSync(new URL('./military-personnel-vectors.json',import.meta.url),'utf8'));
const n=verify(vectors);
const mutations=[["population",a=>a.cases[0].expected.population=16],
["duplicate-person",a=>a.cases.find(x=>x.id==="duplicate-person").expected=a.cases[0].expected],
["work",a=>a.cases.find(x=>x.id==="civil-work-active").expected=a.cases[0].expected],
["reservation",a=>a.cases.find(x=>x.id==="reservation-not-issued").expected=a.cases[0].expected],
["group",a=>a.cases.find(x=>x.id==="cross-force-group").expected=a.cases[0].expected],
["metric",a=>a.cases.find(x=>x.id==="hunger-over").expected=a.cases[0].expected]];
for(const [id,mutate] of mutations){const copy=JSON.parse(JSON.stringify(vectors));mutate(copy);let caught=false;try{verify(copy)}catch(e){caught=true;console.log('DETECTED '+id+': '+e.message)}if(!caught)throw Error('negative control escaped: '+id)}
console.log('MIL-03a static vectors: '+n+'/'+n+' assertions; '+mutations.length+'/'+mutations.length+' negative controls detected');
