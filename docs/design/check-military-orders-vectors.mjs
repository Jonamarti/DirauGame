// MIL-05a: static contract oracles, not an order or communications engine.
import {readFileSync} from 'node:fs';
function verify(v){
 let count=0;
 const int=x=>Number.isSafeInteger(x)&&x>=0&&!Object.is(x,-0);
 const id=x=>typeof x==="string"&&/^[a-z][a-z0-9-]{0,63}$/.test(x);
 const cmp=(a,b)=>a<b?-1:a>b?1:0;
 const same=(name,a,b)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error(name+": expected "+JSON.stringify(b)+" observed "+JSON.stringify(a));count++};
 const key=o=>[o.id,o.actor,o.grant,o.version,o.target,o.intent,o.destination,o.issued,o.expires,o.sequence];
 function guard(o,a,t){
  if(![o.id,o.actor,o.grant,o.target,o.intent,o.destination].every(id)||![o.version,o.issued,o.expires,o.sequence].every(int)||o.version===0||o.expires<=o.issued)return "invalid-order";
  if(!int(t)||t<o.issued)return "invalid-time";
  if(t>=o.expires)return "expired";
  if(a.id!==o.grant||a.version!==o.version||a.holder!==o.actor||a.active!==true||!int(a.from)||!int(a.until)||a.from>a.until||t<a.from||t>=a.until)return "authority";
  if(!a.targets.includes(o.target)||!a.intents.includes(o.intent))return "scope";
  if(!a.recipientActive)return "recipient";
  if(!a.capability)return "capability";
  if(!a.precondition)return "precondition";
  return "eligible";
 }
 function transit(start,lat,now,expires,intervals,permission){
  if(![start,lat,now,expires].every(int)||lat===0||now<start||expires<=start||typeof permission!=="boolean")return null;
  let prev=start,progress=0;
  for(const [a,b,open] of intervals){
   if(!int(a)||!int(b)||a!==prev||b<=a||b>now||typeof open!=="boolean")return null;
   if(open)progress+=b-a;
   if(progress>lat)return null;
   prev=b;
  }
  if(prev!==now)return null;
  const remaining=lat-progress;
  return {status:now>=expires?"expired":remaining?"pending":permission?"due":"denied",remaining};
 }
 function queue(rows,capacity,limit){
  if(!int(capacity)||!int(limit)||rows.length>limit||new Set(rows.map(r=>r.id)).size!==rows.length||rows.some(r=>!id(r.id)||!int(r.at)||!int(r.priority)))return null;
  const ids=[...rows].sort((a,b)=>cmp(b.priority,a.priority)||cmp(a.at,b.at)||cmp(a.id,b.id)).map(r=>r.id);
  return {ready:ids.slice(0,capacity),pending:ids.slice(capacity)};
 }
 function receipt(previous,o){
  if(!previous||previous.command.id!==o.id)return "new";
  return JSON.stringify(key(previous.command))===JSON.stringify(key(o))?"replay:"+previous.result:"conflict";
 }
 function cancel(effect,revocation,authorized,applied){
  const valid=k=>Array.isArray(k)&&k.length===2&&k.every(int);
  if(!valid(effect)||(revocation!==null&&!valid(revocation)))return "invalid";
  if(applied)return "already-applied";
  if(!authorized)return "unauthorized";
  if(revocation===null)return "not-received";
  const c=cmp(revocation[0],effect[0])||cmp(revocation[1],effect[1]);
  return c<0?"cancelled":c===0?"ambiguous":"not-before";
 }
 function view(now,reports){
  const eligible=reports.filter(r=>r.authorized===true&&int(r.observed)&&int(r.received)&&r.observed<=r.received&&r.received<=now&&["received","applied","failed","cancelled","expired"].includes(r.status)).sort((a,b)=>cmp(b.observed,a.observed)||cmp(b.received,a.received)||cmp(a.id,b.id));
  const r=eligible[0];return r?{status:r.status,observed:r.observed,received:r.received}:{status:"issued",observed:null,received:null};
 }
 function mode(m,o,a){return ["direct","semidelegated","delegated"].includes(m)?guard(o,a,10):"invalid-mode"}
 function fallback(link,actor,last,policy){return !actor?"no-authorized-actor":link?"await-order":last?"last-valid":policy?"bounded-policy":"hold"}
 const before=JSON.stringify(v);
 same("version",v.version,"mil-orders-v1");
 for(const [n,o,a,t,e] of v.guards)same("guard/"+n,guard({...v.order,...o},{...v.auth,...a},t),e);
 for(const [n,...row] of v.transit){const e=row.pop();same("transit/"+n,transit(...row),e)}
 for(const [n,r,c,l,e] of v.queues)same("queue/"+n,queue(r,c,l),e);
 for(const [n,r,o,e] of v.receipts)same("receipt/"+n,receipt(r,{...v.order,...o}),e);
 for(const [n,effect,revocation,authorized,applied,e] of v.cancel)same("cancel/"+n,cancel(effect,revocation,authorized,applied),e);
 for(const [n,t,r,hidden,e] of v.views)same("view/"+n,view(t,r),e);
 for(const [n,m,o,a,e] of v.modes)same("mode/"+n,mode(m,{...v.order,...o},{...v.auth,...a}),e);
 for(const [n,l,a,last,p,e] of v.fallback)same("fallback/"+n,fallback(l,a,last,p),e);
 const q=v.queues[0];same("queue/permutation",queue([...q[1]].reverse(),q[2],q[3]),q[4]);
 same("transit/partition",transit(0,10,10,30,[[0,3,true],[3,10,true]],true),v.transit[1][7]);
 same("mode/equivalent-guard",["direct","semidelegated","delegated"].map(m=>mode(m,v.order,v.auth)),["eligible","eligible","eligible"]);
 same("projection/no-hidden-dependency",view(v.views[0][1],v.views[0][2]),view(v.views[1][1],v.views[1][2]));
 same("input-unchanged",JSON.stringify(v),before);
 return count;
}
const vectors=JSON.parse(readFileSync(new URL('./military-orders-vectors.json',import.meta.url),'utf8'));
const n=verify(vectors);
const mutations=[["early-delivery",a=>a.transit.find(r=>r[0]==="t9")[7]={status:"due",remaining:0}],
["expired-grant",a=>a.guards.find(r=>r[0]==="grant-expiry")[4]="eligible"],
["priority",a=>a.queues[0][4].ready.reverse()],
["duplicate-effect",a=>a.receipts.find(r=>r[0]==="same-accepted")[3]="new"],
["late-cancel",a=>a.cancel.find(r=>r[0]==="same-time-later-sequence")[5]="cancelled"],
["hidden-ack",a=>a.views.find(r=>r[0]==="before-report")[4]={status:"applied",observed:10,received:10}],
["direct-bypass",a=>a.modes.find(r=>r[0]==="direct-no-authority")[4]="eligible"],
["no-authority-fallback",a=>a.fallback.find(r=>r[0]==="incapacitated")[5]="last-valid"]];
for(const [id,mutate] of mutations){const a=JSON.parse(JSON.stringify(vectors));mutate(a);let caught=false;try{verify(a)}catch(e){caught=true;console.log('DETECTED '+id+': '+e.message)}if(!caught)throw Error('negative escaped '+id)}
console.log('MIL-05a static oracles: '+n+'/'+n+' assertions; '+mutations.length+'/'+mutations.length+' negative controls detected');
