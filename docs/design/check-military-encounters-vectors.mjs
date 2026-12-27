// MIL-06a: static game-state contract oracles, not an encounter engine.
import {readFileSync} from 'node:fs';
const v=JSON.parse(readFileSync(new URL('./military-encounters-vectors.json',import.meta.url),'utf8'));
const clone=x=>JSON.parse(JSON.stringify(x));
function verify(v){
 let count=0;
 const int=x=>Number.isSafeInteger(x)&&x>=0&&!Object.is(x,-0);
 const id=x=>typeof x==='string'&&/^[a-z][a-z0-9-]{0,63}$/.test(x);
 const cmp=(a,b)=>a<b?-1:a>b?1:0;
 const eq=(name,a,b)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error(name+': expected '+JSON.stringify(b)+' observed '+JSON.stringify(a));count++};
 const roster=new Map(v.roster.map(r=>[r.id,r]));
 function contact(c){
  if(c.world!=='world-a'||c.geometry!=='geo-a'||c.evidence!==true||c.eligible!==true||!int(c.from)||!int(c.to)||c.from>=c.to||!Array.isArray(c.exact)||c.exact.length!==2||!c.exact.every(int)||c.exact[1]===0)return null;
  const [p,q]=c.exact.map(BigInt);
  if(p<=BigInt(c.from)*q||p>BigInt(c.to)*q)return null;
  return Number((p+q-1n)/q);
 }
 function membership(certified,extra,claims){
  if(certified!==true)return 'uncertified';
  const all=[...v.roster,...extra],map=new Map(all.map(r=>[r.id,r])),persons=new Set(),used=new Set();
  if(map.size!==all.length)return 'reference';
  for(const r of all){if(!int(r.n)||r.n===0||(r.person!==null&&r.n!==1))return 'quantity';if(r.person!==null){if(persons.has(r.person))return 'profile-overlap';persons.add(r.person)}}
  for(const [e,p,n] of claims){if(!['e-a','e-b'].includes(e)||!map.has(p))return 'reference';if(!int(n)||n===0||n!==map.get(p).n)return 'quantity';if(used.has(p))return 'overlap';used.add(p)}
  return 'valid';
 }
 function outcome(s){
  if(new Set(s.initial).size!==s.initial.length||!s.initial.every(p=>roster.has(p)))return 'reference';
  const totals=new Map(s.initial.map(p=>[p,0]));
  const out={initial:0,deceased:0,survivors:0,wounded:0,uninjured:0,active:0,surrendered:0,held:0,separated:0};
  for(const p of s.initial){out.initial+=roster.get(p).n;if(!int(out.initial))return 'quantity'}
  for(const [p,n,key,person,physical,relation,custody] of s.rows){
   if(!totals.has(p))return 'reference';const source=roster.get(p);
   if(!int(n)||n===0||!int(totals.get(p)+n))return 'quantity';
   if(key!==source.key)return 'joint-key';
   if(person!==source.person||(person!==null&&n!==1))return 'profile';
   if(!['uninjured','recoverable','lasting','deceased'].includes(physical))return 'state';
   if(physical==='deceased'?relation!=='none':!['engaged','separating','separated','surrendered','held'].includes(relation))return 'state';
   if(relation==='held'?!id(custody):custody!==null)return 'custody';
   totals.set(p,totals.get(p)+n);
   if(totals.get(p)>source.n)return 'conservation';
   if(physical==='deceased'){out.deceased+=n;continue}
   out.survivors+=n;
   if(physical==='uninjured')out.uninjured+=n;else out.wounded+=n;
   if(relation==='engaged'||relation==='separating')out.active+=n;else out[relation]+=n;
  }
  if(s.initial.some(p=>totals.get(p)!==roster.get(p).n))return 'conservation';
  return out;
 }
 function lifecycle(c,w,s,cease,reconciled){
  if(!['present','absent','unknown'].includes(c)||![w,s,cease,reconciled].every(x=>typeof x==='boolean')||(s&&c!=='absent')||(reconciled&&!s&&!cease))return 'invalid';
  if(s||cease)return reconciled?'closed':'closing';
  if(w)return 'separating';
  return c==='present'?'active':'await-evidence';
 }
 function signal(m,c){if(!int(m)||m>10000||!int(c)||c>10000)return null;return m<2500?(c<2000?'review-both':'review-morale'):(c<2000?'review-cohesion':'normal')}
 function batch(rows){
  if(new Set(rows.map(r=>r.id)).size!==rows.length||new Set(rows.map(r=>r.partition)).size!==rows.length||rows.some(r=>!id(r.id)||!id(r.payload)||!roster.has(r.partition)||r.at!==60||r.phase!==50||!int(r.sequence)))return null;
  return [...rows].sort((a,b)=>cmp(a.sequence,b.sequence)||cmp(a.id,b.id)).map(r=>r.id);
 }
 const key=r=>[r.id,r.at,r.phase,r.sequence,r.partition,r.payload];
 const receipt=(prev,now)=>!prev||prev.id!==now.id?'new':JSON.stringify(key(prev))===JSON.stringify(key(now))?'replay':'conflict';
 const before=JSON.stringify(v);
 eq('version',v.version,'mil-encounters-v1');
 for(const [name,patch,e] of v.contact)eq('contact/'+name,contact({...v.contactBase,...patch}),e);
 for(const [name,cert,extra,claims,e] of v.membership)eq('membership/'+name,membership(cert,extra,claims),e);
 for(const [name,patch,e] of v.outcome){const s=clone(v.outcomeBase);for(const [path,value] of patch){let a=s;for(const k of path.slice(0,-1))a=a[k];a[path.at(-1)]=clone(value)}const old=JSON.stringify(s);eq('outcome/'+name,outcome(s),e);eq('outcome/'+name+'/unchanged',JSON.stringify(s),old)}
 for(const [name,...args] of v.lifecycle){const e=args.pop();eq('lifecycle/'+name,lifecycle(...args),e)}
 for(const [name,m,c,e] of v.signals)eq('signal/'+name,signal(m,c),e);
 for(const [name,rows,e] of v.batch)eq('batch/'+name,batch(rows),e);
 for(const [name,p,r,e] of v.receipt)eq('receipt/'+name,receipt(p,r),e);
 eq('batch/permutation',batch([...v.batch[0][1]].reverse()),v.batch[0][2]);
 const s=clone(v.outcomeBase);s.rows.reverse();eq('outcome/permutation',outcome(s),v.outcome[0][2]);
 const h=outcome(v.outcomeBase);eq('physical-partition',h.deceased+h.wounded+h.uninjured,h.initial);eq('living-partition',h.active+h.surrendered+h.held+h.separated,h.survivors);
 eq('input-unchanged',JSON.stringify(v),before);
 return count;
}
const n=verify(v);
const mutations=[
 ['early-contact',a=>a.contact[0][2]=59],
 ['duplicate-participant',a=>a.membership.find(x=>x[0]==='same-partition-twice')[4]='valid'],
 ['wounded-counted-dead',a=>a.outcome[0][2].survivors=5],
 ['withdrawal-deletes-life',a=>a.outcome.find(x=>x[0]==='withdrawal-preserves-life')[2].survivors=0],
 ['surrender-is-capture',a=>a.outcome.find(x=>x[0]==='surrender-not-capture')[2].held=4],
 ['lost-profile',a=>a.outcome.find(x=>x[0]==='missing-person')[2]=a.outcome[0][2]],
 ['premature-closure',a=>a.lifecycle.find(x=>x[0]==='withdrawal-not-separation')[6]='closed'],
 ['threshold-off-by-one',a=>a.signals[0][3]='review-morale'],
 ['order-bias',a=>a.batch[0][2].reverse()],
 ['duplicate-effect',a=>a.receipt.find(x=>x[0]==='identical')[3]='new']
];
for(const [name,mutate] of mutations){const a=clone(v);mutate(a);let caught=false;try{verify(a)}catch(e){caught=true;console.log('DETECTED '+name+': '+e.message)}if(!caught)throw Error('negative control escaped: '+name)}
const cases=['contact','membership','outcome','lifecycle','signals','batch','receipt'].reduce((n,k)=>n+v[k].length,0);
console.log('MIL-06a static oracles: '+cases+' vectors; '+n+'/'+n+' assertions; '+mutations.length+'/'+mutations.length+' negative controls detected');
