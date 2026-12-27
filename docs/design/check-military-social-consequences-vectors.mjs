// MIL-08c: isolated social consequence, accounting and observation oracles; no policy optimizer or simulator.
import {readFileSync} from 'node:fs';
function verify(v){
 let count=0;
 const canonical=x=>Array.isArray(x)?x.map(canonical):x!==null&&typeof x==="object"?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])])):x;
 const eq=(a,b)=>JSON.stringify(canonical(a))===JSON.stringify(canonical(b));
 const same=(name,a,b)=>{if(!eq(a,b))throw Error(name+": expected "+JSON.stringify(b)+" observed "+JSON.stringify(a));count++};
 const int=x=>Number.isSafeInteger(x)&&x>=0&&!Object.is(x,-0);
 const bp=x=>int(x)&&x<=10000;
 const id=x=>typeof x==="string"&&/^[a-z][a-z0-9-]{0,63}$/.test(x);
 const dims=["legitimacy","trust","loyalty","fear","opposition","organization","support","wellbeing","satisfaction"];
 function snapshot(s){
  if(!id(s.scope)||!id(s.subject))return "reference";
  if(!int(s.at))return "time";
  if(!s.metrics||!eq(Object.keys(s.metrics).sort(),[...dims].sort()))return "axes";
  return Object.values(s.metrics).every(bp)?"valid":"range";
 }
 function aggregate(rows){
  if(new Set(rows.map(r=>r.id)).size!==rows.length)return null;
  let n=0n,weighted=0n,unknown=false;
  for(const r of rows){
   if(!id(r.id)||!int(r.n)||r.n===0||!(r.trust===null||bp(r.trust)))return null;
   n+=BigInt(r.n);if(n>BigInt(Number.MAX_SAFE_INTEGER))return null;
   if(r.trust===null)unknown=true;else weighted+=BigInt(r.n)*BigInt(r.trust);
  }
  return {n:Number(n),trust:n===0n||unknown?null:Number(weighted/n)};
 }
 function view(q,reports){
  const valid=r=>r.authorized===true&&id(r.id)&&r.observer===q.observer&&r.scope===q.scope&&r.subject===q.subject&&r.metric===q.metric&&r.from===q.from&&r.until===q.until&&[r.from,r.until,r.observed,r.received,q.now].every(int)&&r.from<r.until&&r.until<=r.observed&&r.observed<=r.received&&r.received<=q.now&&int(r.lo)&&int(r.hi)&&r.lo<=r.hi&&(r.metric==="public-events"?r.unit==="events":dims.includes(r.metric)&&r.unit==="bp"&&bp(r.hi))&&(r.coverage===null||bp(r.coverage));
  const rows=reports.filter(valid),byId=new Map();
  for(const r of rows){if(byId.has(r.id)&&!eq(byId.get(r.id),r))return {status:"conflict",reports:[]};byId.set(r.id,r)}
  const out=[...byId.values()].map(({lo,hi,unit,from,until,observed,received,coverage})=>({lo,hi,unit,from,until,observed,received,coverage})).sort((a,b)=>a.observed-b.observed||a.received-b.received||a.lo-b.lo||a.hi-b.hi||(a.coverage??-1)-(b.coverage??-1));
  if(!out.length)return {status:"unknown",reports:[]};
  const conflict=Math.max(...out.map(x=>x.lo))>Math.min(...out.map(x=>x.hi));
  return {status:conflict?"conflict":"reported",reports:out};
 }
 function effect(e){
  if(![e.id,e.root,e.scope,e.subject,e.context,e.contextRef,e.policyRef].every(id)||!int(e.revision)||e.revision===0)return "reference";
  if(!["reconstruction","aid","autonomy","concession"].includes(e.family))return "family";
  if(e.context!==e.contextRef)return "context";
  if(e.authority!==true)return "authority";
  if(!int(e.at)||!int(e.preAt)||e.preAt>e.at)return "time";
  if(["proposed","authorized"].includes(e.status))return [e.ownerReceipt,e.effectiveAt,e.recordRef,e.postAt].every(x=>x===null)?"pending":"premature";
  if(e.status!=="documented")return "status";
  if(!id(e.ownerReceipt)||!id(e.recordRef))return "receipt";
  if(!int(e.effectiveAt)||!int(e.postAt)||e.effectiveAt<=e.preAt||e.effectiveAt>e.postAt||e.postAt>e.at)return "time";
  return "documented";
 }
 function harm(h){
  if(![h.id,h.root,h.scope,h.archiveRef].every(id)||!int(h.at))return "reference";
  if(!["reported","confirmed"].includes(h.status))return "status";
  if(h.status==="confirmed"&&!id(h.humanRef))return "human-reference";
  for(const k of ["political","legal","diplomatic"]){
   if(!["pending","recorded","not-modeled"].includes(h[k+"Review"]))return "review-reference";
   if(h[k+"Review"]==="recorded"&&!id(h[k+"Ref"]))return "review-reference";
  }
  return h.status==="confirmed"?"recorded-confirmed":"recorded-allegation";
 }
 function receipt(p,e){
  if(!p)return "new";if(p.id===e.id)return eq(p,e)?"replay":"conflict";
  if(p.root===e.root)return "duplicate-root";if(p.ownerReceipt!==null&&p.ownerReceipt===e.ownerReceipt)return "duplicate-receipt";return "new";
 }
 const before=JSON.stringify(v);
 same("version",v.version,"mil-social-vectors-v1");same("axes",v.dims,dims);
 for(const [n,s,e] of v.snapshots)same("snapshot/"+n,snapshot(s),e);
 for(const [n,r,e] of v.aggregates)same("aggregate/"+n,aggregate(r),e);
 for(const [n,q,r,secret,e] of v.observation)same("view/"+n,view(q,r),e);
 for(const [n,x,e] of v.effects)same("effect/"+n,effect(x),e);
 for(const [n,x,e] of v.harms)same("harm/"+n,harm(x),e);
 for(const [n,p,x,e] of v.receipts)same("receipt/"+n,receipt(p,x),e);
 const c=v.contrast;
 same("contrast/before-valid",snapshot(c.before),"valid");same("contrast/after-valid",snapshot(c.after),"valid");
 const q=r=>({observer:r.observer,scope:r.scope,subject:r.subject,metric:r.metric,now:r.received,from:r.from,until:r.until});
 const old=view(q(c.oldReport),[c.oldReport]),latest=view(q(c.newReport),[c.newReport]);
 same("contrast/observed", [old.status,latest.status],["reported","reported"]);
 same("contrast/scope-window", [c.oldReport.scope,c.oldReport.subject,c.oldReport.until,c.newReport.scope,c.newReport.subject,c.newReport.until,c.oldReport.until,c.newReport.from,c.oldReport.until-c.oldReport.from,c.newReport.until-c.newReport.from],[c.before.scope,c.before.subject,c.before.at,c.after.scope,c.after.subject,c.after.at,c.before.at,c.before.at,10,10]);
 same("contrast/independent",{publicEvents:[old.reports[0].lo,latest.reports[0].lo],loyalty:[c.before.metrics.loyalty,c.after.metrics.loyalty],trust:[c.before.metrics.trust,c.after.metrics.trust]},c.expected);
 const {a,b,expected}=v.contextual;
 for(const [n,x] of [["a",a],["b",b]]){
  same("context/"+n+"/effect",effect(x.effect),"documented");
  same("context/"+n+"/before",snapshot(x.before),"valid");
  same("context/"+n+"/after",snapshot(x.after),"valid");
  same("context/"+n+"/scope-time", [x.before.scope,x.before.subject,x.before.at,x.after.scope,x.after.subject,x.after.at],[x.effect.scope,x.effect.subject,x.effect.preAt,x.effect.scope,x.effect.subject,x.effect.postAt]);
 }
 same("context/supplied-contrast",{sameFamily:a.effect.family===b.effect.family,sameRevision:a.effect.revision===b.effect.revision,samePolicy:a.effect.policyRef===b.effect.policyRef,distinctContext:a.effect.context!==b.effect.context,trustChanges:[a.after.metrics.trust-a.before.metrics.trust,b.after.metrics.trust-b.before.metrics.trust]},expected);
 const f=v.observation[0],g=v.observation[1];same("view/hidden-non-dependency",view(f[1],f[2]),view(g[1],g[2]));
 const multi=v.observation.find(x=>x[0]==="conflicting-sources");same("view/permutation",view(multi[1],[...multi[2]].reverse()),multi[4]);
 same("input-unchanged",JSON.stringify(v),before);
 return count;
}
const vectors=JSON.parse(readFileSync(new URL('./military-social-consequences-vectors.json',import.meta.url),'utf8'));
const n=verify(vectors);
const mutations=[["axes-collapse",v=>v.snapshots.find(r=>r[0]==="missing-axis")[2]="valid"],
["affiliation-double-count",v=>v.aggregates[0][2].n=160],
["unknown-is-zero",v=>v.observation[0][4]={status:"reported",reports:[{lo:0,hi:0}]}],
["loyalty-from-observation",v=>v.observation.find(r=>r[0]==="no-loyalty-inference")[4]=v.observation[2][4]],
["premature-disclosure",v=>v.observation.find(r=>r[0]==="before-receipt")[4]=v.observation[2][4]],
["conflict-concealed",v=>v.observation.find(r=>r[0]==="conflicting-sources")[4]=v.observation[2][4]],
["accepted-is-applied",v=>v.effects.find(r=>r[0]==="accepted-not-applied")[2]="documented"],
["omit-human-harm",v=>v.harms.find(r=>r[0]==="confirmed-no-human-ref")[2]="recorded-confirmed"],
["repeat-receipt",v=>v.receipts.find(r=>r[0]==="receipt-reuse")[3]="new"],
["quiet-means-loyal",v=>v.contrast.expected.loyalty[1]=5000],
["automatic-policy-success",v=>v.contextual.expected.trustChanges[1]=300],
["different-policy-as-same",v=>v.contextual.b.effect.policyRef="policy-other"]];
for(const [id,mutate] of mutations){const a=JSON.parse(JSON.stringify(vectors));mutate(a);let caught=false;try{verify(a)}catch(e){caught=true;console.log('DETECTED '+id+': '+e.message)}if(!caught)throw Error('negative escaped '+id)}
console.log('MIL-08c static oracles: '+n+'/'+n+' assertions; '+mutations.length+'/'+mutations.length+' negative controls detected');
