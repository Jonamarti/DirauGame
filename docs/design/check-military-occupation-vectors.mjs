// MIL-08b isolated receipt and territorial projection oracle; not a control engine.
import {readFileSync} from 'node:fs';
function verify(v){
 let count=0;
 const copy=x=>JSON.parse(JSON.stringify(x));
 const int=x=>Number.isSafeInteger(x)&&x>=0&&!Object.is(x,-0);
 const id=x=>typeof x==="string"&&/^[a-z][a-z0-9-]{0,63}$/.test(x);
 const unique=a=>new Set(a).size===a.length;
 const canon=x=>Array.isArray(x)?x.map(canon):x!==null&&typeof x==="object"?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canon(x[k])])):x;
 const eq=(a,b)=>JSON.stringify(canon(a))===JSON.stringify(canon(b));
 const same=(name,a,b)=>{if(!eq(a,b))throw Error(name+": expected "+JSON.stringify(b)+" observed "+JSON.stringify(a));count++};
 const fail=reason=>{throw Error(reason)};
 function inspect(s){
  if(s.version!=="mil-occupation-v1")fail("version");
  for(const rows of [s.cells,s.people,s.roles,s.rights])if(!rows.every(x=>id(x.id))||!unique(rows.map(x=>x.id)))fail("duplicate-id");
  const cells=new Set(s.cells.map(c=>c.id)),actors=new Set(s.actors);
  for(const c of s.cells)if(!actors.has(c.title)||!unique(c.control)||!c.control.every(a=>actors.has(a)))fail("territorial-reference");
  let population=0;
  for(const p of s.people){
   if(!cells.has(p.cell)||!actors.has(p.community)||!id(p.culture)||!id(p.citizenship))fail("population-reference");
   if(!int(p.n)||p.n===0||!int(population+p.n))fail("population-quantity");population+=p.n;
  }
  const used=new Set();
  for(const r of s.roles){
   const p=s.people.find(p=>p.id===r.partition);
   if(!p||r.certified!==true||r.n!==p.n||r.actor!==p.community||r.cell!==p.cell||!["presence","administration"].includes(r.kind)||(r.kind==="presence"&&p.service!==true))fail("role-partition");
   if(used.has(r.partition))fail("role-overlap");used.add(r.partition);
  }
  for(const r of s.rights)if(!actors.has(r.holder)||!cells.has(r.cell)||!id(r.purpose)||!int(r.from)||!int(r.until)||r.until<=r.from)fail("right-reference");
  const ep=s.episode;
  if(!id(ep.id)||!actors.has(ep.actor)||!cells.has(ep.cell)||!int(ep.from)||!unique(ep.roles)||!["active","ended"].includes(ep.status))fail("episode-reference");
  if(ep.status==="active"&&(ep.until!==null||ep.roles.length!==s.roles.length||!s.roles.every(r=>ep.roles.includes(r.id)&&r.actor===ep.actor&&r.cell===ep.cell)||!s.roles.some(r=>r.kind==="presence")))fail("episode-reference");
  if(ep.status==="ended"&&(!int(ep.until)||ep.until<=ep.from||ep.until!==s.settledUntil||ep.roles.length||s.roles.length))fail("episode-reference");
  if(![s.stock,s.cash,s.spent,s.consumed,s.shortfall,s.settledUntil,s.at,s.sequence].every(int))fail("account-range");
  if(s.settledUntil>s.at)fail("account-range");
  const sum=f=>s.people.filter(f).reduce((a,p)=>a+p.n,0);
  const control=s.cells.map(c=>c.control.length===0?"none":c.control.length===1?c.control[0]:"disputed:"+[...c.control].sort().join(","));
  return {population,byCell:s.cells.map(c=>sum(p=>p.cell===c.id)),byCulture:["culture-1","culture-2"].map(x=>sum(p=>p.culture===x)),byCitizenship:["citizenship-1","citizenship-2"].map(x=>sum(p=>p.citizenship===x)),mobilized:sum(p=>p.service),staff:s.roles.filter(r=>r.kind==="administration").reduce((n,r)=>n+r.n,0),presence:s.roles.filter(r=>r.kind==="presence").reduce((n,r)=>n+r.n,0),control,title:s.cells.map(c=>c.title),exclusiveC1:control.filter(x=>x==="c1").length,episode:ep.status,stock:s.stock,cash:s.cash,spent:s.spent,consumed:s.consumed,shortfall:s.shortfall};
 }
 function step(s,e){
  const no=status=>({status,state:s});
  if(!id(e.id)||!id(e.root))return no("event-id");
  const prior=s.applied.find(x=>x.id===e.id);
  if(prior)return no(eq(prior,e)?"replay":"conflict");
  if(s.applied.some(x=>x.root===e.root))return no("duplicate-root");
  if(!int(e.at)||!int(e.sequence)||e.at<s.at||(e.at===s.at&&e.sequence<=s.sequence))return no("time");
  if(e.certified!==true)return no("uncertified");
  const n=copy(s),receipts=[];
  if(e.kind==="supply"){
   if(s.episode.status!=="active"||e.episode!==s.episode.id)return no("inactive-episode");
   if(!int(e.from)||!int(e.to)||e.from!==s.settledUntil||e.to<=e.from||e.to!==e.at)return no("interval");
   if(![e.due,e.confirmed,e.paid].every(int)||e.confirmed>e.due||e.confirmed>s.stock||e.paid>s.cash||!int(s.spent+e.paid)||!int(s.consumed+e.confirmed)||!int(s.shortfall+e.due-e.confirmed))return no("supply-range");
   for(const [amount,ref] of [[e.confirmed,e.goodsReceipt],[e.paid,e.cashReceipt]]){if(amount>0){if(!id(ref))return no("receipt");receipts.push(ref)}else if(ref!==null)return no("receipt")}
   n.stock-=e.confirmed;n.cash-=e.paid;n.spent+=e.paid;n.consumed+=e.confirmed;n.shortfall+=e.due-e.confirmed;n.settledUntil=e.to;
  }else if(e.kind==="cease"){
   if(s.episode.status!=="active"||e.episode!==s.episode.id)return no("inactive-episode");
   if(e.settlementThrough!==s.settledUntil||e.settlementThrough!==e.at)return no("unsettled");
   if(!eq([...e.releaseRefs].sort(),[...s.episode.roles].sort())||!id(e.releaseReceipt))return no("release-reference");
   receipts.push(e.releaseReceipt);n.episode.status="ended";n.episode.until=e.at;n.episode.roles=[];n.roles=[];
  }else if(e.kind==="control"){
   const c=n.cells.find(c=>c.id===e.cell);
   if(!c||!unique(e.holders)||!e.holders.every(a=>s.actors.includes(a)))return no("control-reference");
   if(!id(e.ownerReceipt))return no("receipt");
   receipts.push(e.ownerReceipt);c.control=[...e.holders].sort();
  }else if(e.kind==="title"){
   const c=n.cells.find(c=>c.id===e.cell);
   if(!c||c.title!==e.from||!s.actors.includes(e.to)||e.from===e.to||!int(e.revision)||e.revision===0||e.revision!==e.termRevision||e.accepted!==true||e.applied!==true)return no("title-not-applied");
   if(!id(e.ownerReceipt))return no("receipt");
   receipts.push(e.ownerReceipt);c.title=e.to;
  }else return no("unknown-event");
  if(!unique(receipts)||receipts.some(r=>s.receipts.includes(r)))return no("duplicate-receipt");
  n.at=e.at;n.sequence=e.sequence;n.receipts.push(...receipts);n.applied.push(copy(e));inspect(n);return {status:"applied",state:n};
 }
 const original=JSON.stringify(v);
 same("version",v.version,"mil-occupation-vectors-v1");
 for(const c of v.snapshots){const s=copy(v.initial);for(const {path,value} of c.changes){let t=s;for(const k of path.slice(0,-1))t=t[k];t[path.at(-1)]=copy(value)}const before=JSON.stringify(s);let observed;try{observed=inspect(s)}catch(e){observed=e.message}same("snapshot/"+c.id,observed,c.expected);same("snapshot-unchanged/"+c.id,JSON.stringify(s),before)}
 let s=copy(v.initial);
 for(let i=0;i<v.chain.length;i++){const c=v.chain[i],old=JSON.stringify(s),r=step(s,c.event);same("chain/"+i+"/status",r.status,c.status);same("chain/"+i+"/summary",inspect(r.state),c.expected);same("chain/"+i+"/input",JSON.stringify(s),old);if(c.status!=="applied")same("chain/"+i+"/no-effect",JSON.stringify(r.state),old);same("chain/"+i+"/people",r.state.people,v.initial.people);s=r.state}
 for(const c of v.isolated){const start=copy(v.initial),old=JSON.stringify(start),r=step(start,c.event);same("isolated/"+c.id+"/status",r.status,c.status);same("isolated/"+c.id+"/summary",inspect(r.state),c.expected??v.snapshots[0].expected);same("isolated/"+c.id+"/input",JSON.stringify(start),old);if(c.status!=="applied")same("isolated/"+c.id+"/no-effect",JSON.stringify(r.state),old);same("isolated/"+c.id+"/people",r.state.people,v.initial.people)}
 const perm=copy(v.initial);perm.roles.reverse();perm.people.reverse();same("permutation",inspect(perm),v.snapshots[0].expected);
 same("input-unchanged",JSON.stringify(v),original);
 return count;
}
const vectors=JSON.parse(readFileSync(new URL('./military-occupation-vectors.json',import.meta.url),'utf8'));
const n=verify(vectors);
const mutations=[["province-paint",v=>v.snapshots[0].expected.exclusiveC1=3],
["presence-is-title",v=>v.snapshots[0].expected.title[0]="c1"],
["double-person",v=>v.snapshots.find(c=>c.id==="role-double-count").expected=v.snapshots[0].expected],
["double-consume",v=>v.chain[1].expected.stock=8],
["free-consumption",v=>v.chain[0].expected.stock=20],
["premature-cessation",v=>v.chain[5].status="applied"],
["cease-rewrites-title",v=>v.chain[7].expected.title[0]="c1"],
["cease-erases-control",v=>v.chain[7].expected.control[0]="none"],
["acceptance-is-cession",v=>v.chain[12].status="applied"],
["title-rewrites-culture",v=>v.chain[15].expected.byCulture=[80,20]],
["same-key-reuse",v=>v.chain[17].status="applied"]];
for(const [id,mutate] of mutations){const a=JSON.parse(JSON.stringify(vectors));mutate(a);let caught=false;try{verify(a)}catch(e){caught=true;console.log('DETECTED '+id+': '+e.message)}if(!caught)throw Error('negative escaped '+id)}
console.log('MIL-08b static and receipt oracles: '+n+'/'+n+' assertions; '+mutations.length+'/'+mutations.length+' negative controls detected');
