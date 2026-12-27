// MIL-08a: isolated reconciliation projection of supplied receipts; not a product ledger.
import {readFileSync} from 'node:fs';
const copy=x=>JSON.parse(JSON.stringify(x));
const cmp=(a,b)=>a<b?-1:a>b?1:0;
const canonical=x=>Array.isArray(x)?x.map(canonical):x!==null&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort(cmp).map(k=>[k,canonical(x[k])])):x;
const encode=x=>JSON.stringify(canonical(x));
const uint=x=>Number.isSafeInteger(x)&&x>=0&&!Object.is(x,-0);
const id=x=>typeof x==='string'&&/^[a-z][a-z0-9-]{0,63}$/.test(x);
const unique=a=>new Set(a).size===a.length;
const alive=r=>r.health!=='deceased';
const wounded=r=>r.health==='recoverable'||r.health==='lasting';
const sum=(rows,predicate=()=>true)=>rows.filter(predicate).reduce((n,r)=>n+r.count,0);
const healths=['uninjured','recoverable','lasting','deceased'];
function summary(s){
  const r=s.rows, p=r.find(x=>x.personRef==='person-a');
  const population=s.otherResidents+sum(r,alive), mobilized=sum(r,x=>alive(x)&&x.service==='active');
  return {population,mobilized,notMobilized:population-mobilized,
    uninjured:sum(r,x=>x.health==='uninjured'),recoverable:sum(r,x=>x.health==='recoverable'),lasting:sum(r,x=>x.health==='lasting'),wounded:sum(r,wounded),deceased:sum(r,x=>!alive(x)),held:sum(r,x=>alive(x)&&x.custody==='held'),returnedVeterans:sum(r,x=>alive(x)&&x.veteran),workRestored:sum(r,x=>alive(x)&&x.workRestored),cash:s.cash,stock:s.stock,careProvided:s.careProvided,
    profile:{personRef:p.personRef,occupation:p.occupation,experience:p.experience,health:p.health,service:p.service,care:p.care,veteran:p.veteran,workRestored:p.workRestored}};
}
function joint(rows){
  const m=new Map();
  for(const r of rows){const key=JSON.stringify([r.occupation,r.experience,r.health]);m.set(key,(m.get(key)||0)+r.count)}
  return [...m].map(([k,n])=>[...JSON.parse(k),n]).sort((a,b)=>cmp(a[0],b[0])||cmp(a[1],b[1])||cmp(a[2],b[2]));
}
function apply(s,c){
  const reject=status=>({status,state:s});
  if(!id(c.id)||!id(c.root))return reject('identity');
  const previous=s.receipts.find(r=>r.id===c.id);
  if(previous)return reject(previous.payload===encode(c)?'replay':'id-conflict');
  if(s.receipts.some(r=>r.root===c.root))return reject('root-conflict');
  if(c.version!==s.version)return reject('version');
  if(!uint(c.at)||c.at<=s.now)return reject('time');
  if(c.authorized!==true)return reject('authority');
  const required={outcome:2,care:3,return:3,recovery:1}[c.type];
  if(!required)return reject('type');
  if(!Array.isArray(c.receipts)||c.receipts.length!==required||!c.receipts.every(id)||!unique(c.receipts)||c.receipts.some(x=>s.receipts.some(r=>r.ownerRefs.includes(x))))return reject('receipt');
  let next;
  const map=new Map(s.rows.map(r=>[r.id,r]));
  const targets=()=>Array.isArray(c.targets)&&c.targets.length>0&&unique(c.targets)&&c.targets.every(x=>map.has(x))?c.targets.map(x=>map.get(x)):null;
  if(c.type==='outcome'){
    // One supplied complete initial partition, not a general casualty engine.
    if(c.partitionCertified!==true||s.receipts.some(r=>r.type==='outcome')||!Array.isArray(c.rows)||!c.rows.length)return reject('partition');
    const keys=new Set(), totals=new Map(), rows=[];
    for(const o of c.rows){
      const p=map.get(o.source), k=o.source+'-'+o.health;
      if(!p||!healths.includes(o.health)||!uint(o.count)||o.count===0||keys.has(k))return reject('partition');
      if(o.health==='deceased'?o.custody!=='none':!['free','held'].includes(o.custody))return reject('custody');
      const total=(totals.get(p.id)||0)+o.count;
      if(!uint(total)||total>p.count||(p.personRef!==null&&o.count!==1))return reject('partition');
      totals.set(p.id,total);keys.add(k);
      rows.push({...p,id:k,count:o.count,health:o.health,custody:o.custody,service:o.health==='deceased'?'closed':'active'});
    }
    if(s.rows.some(r=>totals.get(r.id)!==r.count))return reject('partition');
    next={...copy(s),rows:rows.sort((a,b)=>cmp(a.id,b.id))};
  }else if(c.type==='care'){
    if(c.confirmed!==true)return reject('care-confirmation');
    const t=targets();
    if(!t||t.some(r=>!wounded(r)||r.care)||!uint(c.count)||!c.count||sum(t)!==c.count)return reject('care-target');
    if(c.count>s.careCapacity)return reject('capacity');
    if(!uint(c.cashDebit)||c.cashDebit>s.careBudget||c.cashDebit>s.cash)return reject('budget');
    if(!uint(c.stockDebit)||c.stockDebit>s.stock)return reject('stock');
    next=copy(s);next.cash-=c.cashDebit;next.stock-=c.stockDebit;next.careCapacity-=c.count;next.careBudget-=c.cashDebit;next.careProvided+=c.count;
    next.rows=next.rows.map(r=>c.targets.includes(r.id)?{...r,care:true}:r);
  }else if(c.type==='return'){
    if(c.arrived!==true||c.released!==true||c.equipmentSettled!==true)return reject('return-confirmation');
    const t=targets();
    if(!t||t.some(r=>!alive(r)||r.service!=='active'||r.custody!=='free'))return reject('return-target');
    next=copy(s);next.rows=next.rows.map(r=>c.targets.includes(r.id)?{...r,location:'home',service:'released',veteran:true}:r);
  }else{
    if(c.assessed!==true)return reject('assessment');
    const r=map.get(c.target);
    if(!r||r.health!=='recoverable'||!r.care||c.health!=='uninjured')return reject('recovery-target');
    next=copy(s);next.rows=next.rows.map(x=>x.id===c.target?{...x,health:c.health}:x);
  }
  next.now=c.at;
  next.receipts.push({id:c.id,root:c.root,type:c.type,ownerRefs:[...c.receipts],payload:encode(c)});
  return {status:'accepted',state:next};
}
function verify(v){
  let n=0;
  const same=(name,actual,expected)=>{if(encode(actual)!==encode(expected))throw Error(name+': expected '+encode(expected)+' observed '+encode(actual));n++};
  const before=encode(v);
  same('version',v.version,'mil-aftermath-vectors-v1');
  const stages={base:copy(v.base)};
  same('base',summary(stages.base),v.summaries.base);
  let prior='base';
  for(const step of ['outcome','care','return','recovery']){
    const out=apply(stages[prior],v.commands[step]);
    same('chain/'+step,out.status,'accepted');
    same('chain-summary/'+step,summary(out.state),v.summaries[step]);
    stages[step]=out.state;prior=step;
  }
  for(const c of v.cases){
    const s=copy(stages[c.stage]),original=encode(s),command={...copy(v.commands[c.command]),...copy(c.patch)};
    const out=apply(s,command);
    same(c.id+'/status',out.status,c.expected);
    same(c.id+'/summary',summary(out.state),v.summaries[c.expectedSummary]);
    same(c.id+'/input-unchanged',encode(s),original);
    if(c.expected==='accepted')same(c.id+'/receipt-count',out.state.receipts.length,s.receipts.length+1);
    else same(c.id+'/state-unchanged',encode(out.state),original);
  }
  same('joint-provenance',joint(stages.outcome.rows),v.expectedJoint);
  same('care-not-cure',joint(stages.care.rows),v.expectedJoint);
  same('return-not-cure',joint(stages.return.rows),v.expectedJoint);
  same('deaths-preserved',stages.recovery.rows.filter(r=>!alive(r)),stages.outcome.rows.filter(r=>!alive(r)));
  same('unique-person',stages.recovery.rows.filter(r=>r.personRef==='person-a').length,1);
  same('cash-debit-once',stages.recovery.cash,900);
  same('stock-debit-once',stages.recovery.stock,20);
  same('owner-receipts-unique',unique(stages.recovery.receipts.flatMap(r=>r.ownerRefs)),true);
  const reversed=apply(copy(v.base),{...copy(v.commands.outcome),rows:[...v.commands.outcome.rows].reverse()});
  same('row-order-invariant',reversed.state.rows,stages.outcome.rows);
  same('input-unchanged',encode(v),before);
  return n;
}
const vectors=JSON.parse(readFileSync(new URL('./military-aftermath-vectors.json',import.meta.url),'utf8'));
const n=verify(vectors);
const mutations=[
  ['loss-double-count',v=>v.summaries.outcome.population=786],
  ['wounded-are-dead',v=>v.summaries.outcome.population=773],
  ['idempotence',v=>v.cases.find(c=>c.id==='replay-care').expected='accepted'],
  ['inconsistent-total',v=>v.cases.find(c=>c.id==='over-count').expected='accepted'],
  ['funding-is-care',v=>v.cases.find(c=>c.id==='care-not-confirmed').expected='accepted'],
  ['return-teleport',v=>v.cases.find(c=>c.id==='return-no-arrival').expected='accepted'],
  ['auto-work',v=>v.summaries.return.workRestored=20],
  ['lost-correlation',v=>v.expectedJoint[0][3]+=1],
  ['instant-recovery',v=>v.summaries.care.wounded=10],
  ['held-return',v=>v.cases.find(c=>c.id==='return-held').expected='accepted']
];
for(const [id,mutate] of mutations){const v=copy(vectors);mutate(v);let caught=false;try{verify(v)}catch(e){caught=true;console.log('DETECTED '+id+': '+e.message)}if(!caught)throw Error('negative control escaped '+id)}
console.log('MIL-08a isolated reconciliation: '+vectors.cases.length+' cases; '+n+'/'+n+' assertions; '+mutations.length+'/'+mutations.length+' negative controls detected');
