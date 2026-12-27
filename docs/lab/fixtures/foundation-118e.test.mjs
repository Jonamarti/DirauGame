import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { test } from 'node:test';

// Read-only LAB TRIBU contract witnesses; playback copies authored facts, not domain execution.
const read = name => JSON.parse(readFileSync(new URL(name, import.meta.url), 'utf8'));
const a=read('./foundation-118a.json'), b=read('./foundation-118b.cases.json');
const c=read('./foundation-118c.cases.json'), d=read('./foundation-118d.cases.json');
const f=read('./foundation-118e.cases.json');
const nat=n=>Number.isSafeInteger(n)&&n>=0, pos=n=>nat(n)&&n>0;
const sum=x=>x.reduce((s,n)=>s+n,0), copy=structuredClone;
const vec=x=>Array.isArray(x)&&x.length===3&&x.every(nat);
const id=x=>typeof x==='string'&&x.trim().length>0;
const S=name=>Object.fromEntries(f.columns.map((k,i)=>[k,copy(f.snapshots[name][i])]));
const rows=name=>[...f.prefix.slice(0,f.tapes[name].prefix),...f.tapes[name].rows];
const target=(s,verb,missing)=>{const r=a.transitions.find(x=>x[0]===s&&x[1]===verb);return r&&r[3].every(g=>!missing.includes(g))?r[2]:null;};
const sorted=x=>Array.isArray(x)?x.map(sorted):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,sorted(x[k])])):x;
const digest=x=>createHash('sha256').update(JSON.stringify(sorted(x))).digest('hex');
const signature=r=>JSON.stringify([r[3],r[7]??'manifest-A']);
const queue=name=>rows(name).map((r,i)=>({seq:i+1,tick:r[0],phase:r[1],id:r[2],verb:r[3],signature:signature(r)}));
const event=(name,r,i)=>({id:r[2],tick:r[0],phase:r[1],seq:i+1,entity:f.project,verb:r[3],cause:r[2],tape:name});
const receipt=r=>({id:r[2],signature:signature(r),outcome:r[6],receipt:'receipt:'+r[2]});
const phaseFor={plan:1,reserve:4,depart:5,arrive:2,wait:2,begin:6,work:6,suspend:6,finish:6,cancel:4,return:5,'return-arrive':2,fail:7,interrupt:2,reroute:5,loss:2};

test('parent references and LAB metadata',()=>{
  assert.equal(f.version,1); assert.equal(f.lab,'TRIBU'); assert.equal(a.version,3);
  for(const x of [a,b,c,d]) assert.equal(f.seed,x.seed);
  assert.equal(f.project,c.identity.project); assert.equal(f.project,d.plan.project);
  assert.deepEqual(f.columns,['state','people','origin','site','cargo','used','lost','heldPeople','heldGoods','route','steps','registry']);
  const bb=b.snapshots;
  for(const [name,ref] of [['planned','planned'],['reserved','reserved'],['out','departed'],['arrived','arrived'],['cancelled','cancelled']]){
    const x=S(name),y=bb[ref];
    assert.deepEqual(x.people,[sum(y.origin),sum(y.destination),sum(y.transit),0]);
    assert.deepEqual(x.origin,y.stock); assert.deepEqual(x.site,y.received); assert.deepEqual(x.cargo,y.cargo);
    assert.equal(x.heldPeople,sum(y.reserved)); assert.deepEqual(x.heldGoods,y.held);
  }
  for(const name of ['arrived','waiting','building','half','suspended','complete','operational']){
    const cs=c.snapshots[name==='suspended'?'suspendedHalf':name]; const x=S(name);
    assert.equal(x.state,cs[0]); assert.equal(x.steps,cs[1]); assert.deepEqual(x.site,cs[2]); assert.deepEqual(x.used,cs[3]); assert.deepEqual(x.registry,cs[6]);
  }
});
for(const name of Object.keys(f.snapshots)) test('snapshot '+name,()=>{
  const s=S(name); assert.equal(f.snapshots[name].length,f.columns.length); assert.ok(s.state===null||a.states.includes(s.state));
  assert.ok(s.people.length===4&&s.people.every(nat)); assert.equal(sum(s.people),a.population.global);
  assert.ok([s.origin,s.site,s.cargo,s.used,s.lost,s.heldGoods].every(vec));
  assert.ok(nat(s.heldPeople)&&s.heldPeople<=s.people[0]); assert.ok(s.heldGoods.every((v,i)=>v<=s.origin[i]));
  for(let i=0;i<3;i++) assert.equal(s.origin[i]+s.site[i]+s.cargo[i]+s.used[i]+s.lost[i],b.request.lines[i][2]);
  assert.ok(nat(s.steps)&&s.steps<=a.work.steps); assert.deepEqual(s.used,c.recipe.perStep.map(n=>n*s.steps));
  assert.deepEqual(s.registry,s.state==='operational'?[c.identity.settlement]:[]);
  if(s.state==='operational') assert.equal(s.steps,a.work.steps);
  if(s.state==='reserved'){assert.equal(s.heldPeople,48); assert.equal(s.route,'out-hold');}else{assert.equal(s.heldPeople,0); assert.deepEqual(s.heldGoods,[0,0,0]);}
  if(s.people[2]>0){assert.ok(id(s.route)); assert.equal(s.people[1],0); assert.deepEqual(s.site,[0,0,0]);}
  else assert.deepEqual(s.cargo,[0,0,0]);
  if(!['reserved','in-transit','returning'].includes(s.state)) assert.equal(s.route,null);
});

// Independent, phase-level checks on the supplied tape, including rejected and duplicate rows.
function verifyTape(name){
  let previous=S('initial'), order=-1, lastWork=null; const seen=new Map(), effects=[];
  for(const [i,r] of rows(name).entries()){
    const [tick,phase,key,verb,after,missing,outcome]=r, at=name+' t'+tick+'/p'+phase+' #'+(i+1)+' '+key;
    assert.ok(nat(tick)&&pos(phase)&&phase<=8&&tick*10+phase>=order&&id(key),at);order=tick*10+phase;
    assert.equal(phase,phaseFor[verb],at); assert.ok(missing.every(g=>a.guards.includes(g)),at);
    const next=S(after), prior=seen.get(key);
    if(prior){assert.equal(outcome,prior===signature(r)?'repeat':'conflict',at);assert.deepEqual(next,previous,at);continue;}
    seen.set(key,signature(r));
    const p=f.facts.permits[name];
    if(['begin','work','finish'].includes(verb)&&p){const allowed=p.result==='allowed'&&tick>=p.from&&tick<p.until;assert.equal(missing.includes('foundation'),!allowed,at);}
    if(verb==='arrive'&&previous.state==='in-transit'){
      const eta=name==='interrupted'?f.facts.interrupted.receiptTick:f.facts.normalArrival.receiptTick;
      assert.equal(missing.includes('arrival'),tick!==eta||previous.route==='out-blocked',at);
    }
    if(verb==='return-arrive'&&previous.state==='returning') assert.equal(missing.includes('returnArrival'),tick!==f.facts.return.receiptTick,at);
    const external=['interrupt','reroute','loss'].includes(verb);
    const expect=external?(previous.state==='in-transit'&&missing.length===0?'in-transit':null):verb==='plan'?(previous.state===null&&missing.length===0?'planned':null):target(previous.state,verb,missing);
    assert.equal(outcome,expect===null?'rejected':'accepted',at);
    if(outcome==='rejected'){assert.deepEqual(next,previous,at);continue;}
    assert.equal(next.state,expect,at); effects.push(verb);
    const want=copy(previous);want.state=expect;
    switch(verb){
      case 'reserve': want.heldPeople=48;want.heldGoods=copy(want.origin);want.route='out-hold';break;
      case 'cancel': want.heldPeople=0;want.heldGoods=[0,0,0];want.route=null;break;
      case 'depart': assert.equal(tick,f.facts.normalArrival.depart,at);assert.equal(previous.route,'out-hold',at);want.people=[752,0,48,0];want.cargo=copy(want.origin);want.origin=[0,0,0];want.heldPeople=0;want.heldGoods=[0,0,0];want.route='out-active';break;
      case 'interrupt': assert.equal(tick,f.facts.interrupted.blockedAt,at);want.route='out-blocked';break;
      case 'reroute': assert.equal(previous.route,'out-blocked',at);assert.equal(tick,f.facts.interrupted.replacementDepart,at);want.route='out-replacement';break;
      case 'loss': {const l=f.facts.loss;assert.equal(key,l.id,at);assert.equal(tick,l.tick,at);assert.equal(phase,l.phase,at);assert.equal(l.cohort,'C-civil',at);assert.equal(l.count,1,at);want.people[2]-=l.count;want.people[3]+=l.count;break;}
      case 'arrive': want.people[1]=want.people[2];want.people[2]=0;want.site=copy(want.cargo);want.cargo=[0,0,0];want.route=null;break;
      case 'work': assert.ok(want.steps<a.work.steps,at);assert.ok(tick>=c.recipe.firstWorkTick&&(lastWork===null||tick>lastWork),at);lastWork=tick;want.steps++;want.site=want.site.map((n,j)=>n-c.recipe.perStep[j]);want.used=want.used.map((n,j)=>n+c.recipe.perStep[j]);break;
      case 'finish': assert.equal(want.steps,a.work.steps,at);assert.deepEqual(want.registry,[],at);want.registry=[c.identity.settlement];break;
      case 'return': assert.equal(tick,f.facts.return.depart,at);want.people[2]=want.people[1];want.people[1]=0;want.cargo=copy(want.site);want.site=[0,0,0];want.route='return-active';break;
      case 'return-arrive': want.people[0]+=want.people[2];want.people[2]=0;want.origin=copy(want.cargo);want.cargo=[0,0,0];want.route=null;break;
      case 'fail': assert.equal(f.facts.loss.disposition,c.identity.location,at);break;
    }
    assert.deepEqual(next,want,at); previous=next;
  }
  return effects;
}
const expectedEffects={normal:['plan','reserve','depart','arrive','begin','work','work','finish'],'hidden-revoked-return':['plan','reserve','depart','arrive','wait','begin','work','suspend','return','return-arrive'],cancel:['plan','reserve','cancel'],interrupted:['plan','reserve','depart','interrupt','reroute','arrive'],'one-loss':['plan','reserve','depart','loss','arrive','fail']};
for(const name of Object.keys(f.tapes)) test('phase tape '+name,()=>assert.deepEqual(verifyTape(name),expectedEffects[name]));

test('physical timing, net receipt and explicit one-person loss',()=>{
  const x=f.facts.normalArrival,y=f.facts.interrupted,z=f.facts.return,l=f.facts.loss;
  assert.equal(x.depart+x.duration,x.receiptTick);assert.equal(x.receiptTick,a.arrival.arriveTick);
  assert.deepEqual(x.peopleReceipt,b.snapshots.arrived.destination);assert.deepEqual(x.goods,b.snapshots.arrived.received);
  assert.equal(y.oldArrival,x.receiptTick);assert.equal(y.replacementDepart+y.duration,y.receiptTick);assert.ok(y.receiptTick>y.oldArrival&&y.oldBookingUsed&&id(y.replacementBooking));
  assert.notEqual(y.replacementExecution,x.execution);assert.equal(sum(l.arrivalPeople),47);assert.deepEqual(l.arrivalPeople,[39,8]);
  assert.equal(sum(S('loss').people.slice(0,3)),799);assert.equal(sum(S('failed').people.slice(0,3)),799);assert.equal(S('failed').people[3],1);
  assert.equal(z.depart+z.duration,z.receiptTick);assert.equal(z.duration,a.arrival.returnDurationTicks);
  assert.deepEqual(z.peopleReceipt,x.peopleReceipt);assert.deepEqual(z.goods,c.snapshots.half[2]);assert.equal(z.destination,d.plan.origin);
});

test('hidden occupancy does not alter public admission or expose report before receipt',()=>{
  assert.equal(f.publicWorlds.length,2);
  for(const [i,w] of f.publicWorlds.entries()){const p=c.contactWorlds[i];assert.deepEqual(w.plan,p.publicPlan);assert.deepEqual(w.t3,p.publicT3);assert.deepEqual(w.t5,p.publicT5);assert.equal(w.local,p.localResidents);assert.equal(w.material,p.permission);}
  const [x,y]=f.publicWorlds;assert.deepEqual(x.plan,y.plan);assert.deepEqual(x.t3,y.t3);assert.deepEqual(y.t5,['contact-report']);
  assert.equal(target('awaiting-authorization','begin',['foundation']),null);assert.deepEqual(S('waiting').registry,[]);
});

// Checkpoint witness. The queue is a tape cursor, NOT the engine's command scheduler.
const blank=name=>({version:1,fixture:f.lab,tape:name,cursor:0,seed:f.seed,refs:{project:f.project,profile:f.profile,recipe:c.recipe.id,recipeVersion:c.recipe.version,location:c.identity.location},rng:{state:f.seed,draws:0},snapshot:S('initial'),queue:queue(name),processed:[],events:[]});
function playOne(frame){
  const x=copy(frame), name=x.tape, i=x.cursor, r=rows(name)[i];
  assert.ok(r);assert.deepEqual(x.queue.shift(),queue(name)[i]);
  const old=x.processed.find(p=>p.id===r[2]);
  if(old){assert.equal(r[6],old.signature===signature(r)?'repeat':'conflict');assert.deepEqual(x.snapshot,S(r[4]));}
  else{assert.ok(['accepted','rejected'].includes(r[6]));x.processed.push(receipt(r));if(r[6]==='accepted')x.events.push(event(name,r,i));}
  x.snapshot=S(r[4]);x.cursor++;return x;
}
function play(frame){const result=[copy(frame)];while(result.at(-1).queue.length)result.push(playOne(result.at(-1)));return result;}
function independent(name,i){
  const prefix=rows(name).slice(0,i), seen=new Map(), events=[];
  prefix.forEach((r,j)=>{if(!seen.has(r[2]))seen.set(r[2],receipt(r));if(r[6]==='accepted')events.push(event(name,r,j));});
  return {...blank(name),cursor:i,snapshot:i?S(prefix.at(-1)[4]):S('initial'),queue:queue(name).slice(i),processed:[...seen.values()],events};
}
function restore(serial,name,i){const x=JSON.parse(serial);assert.deepEqual(x,independent(name,i),'invalid checkpoint witness');return x;}
const firstDivergence=(name,a,b)=>{for(let i=0;i<Math.max(a.length,b.length);i++){if(i>=a.length||i>=b.length||digest(a[i])!==digest(b[i])){const index=(a[0]?.cursor??b[0]?.cursor??0)+i,r=rows(name)[index-1];return {index,tick:r?.[0]??0,phase:r?.[1]??0,id:r?.[2]??'initial'};}}return null;};
for(const name of Object.keys(f.tapes)) test('checkpoint and suffix '+name,()=>{
  const continuous=play(blank(name));assert.equal(continuous.length,rows(name).length+1);
  for(const [i,x] of continuous.entries()){
    assert.deepEqual(x,independent(name,i));const saved=JSON.stringify(x),restored=restore(saved,name,i);
    assert.equal(digest(restored),digest(x));assert.equal(firstDivergence(name,continuous.slice(i),play(restored)),null);
    assert.equal(digest(restored),digest(x)); // playback must not mutate saved input
  }
});

test('checkpoints cover every parent state; events and receipts remain unique',()=>{
  const all=Object.keys(f.tapes).flatMap(name=>play(blank(name)));
  assert.deepEqual([...new Set(all.map(x=>x.snapshot.state).filter(Boolean))].sort(),[...a.states].sort());
  for(const x of all){assert.equal(new Set(x.processed.map(p=>p.id)).size,x.processed.length);assert.equal(new Set(x.events.map(e=>e.id)).size,x.events.length);assert.deepEqual(x.rng,{state:f.seed,draws:0});}
});
const checkpoint=()=>play(blank('normal'))[3];
for(const [name,mutate] of [
  ['version',x=>{x.version=2;}],['reference',x=>{x.refs.recipeVersion=2;}],['rng',x=>{x.rng.state++;}],['draws',x=>{x.rng.draws++;}],['queue',x=>{x.queue.reverse();}],['receipt',x=>{x.processed.pop();}],['event',x=>{x.events[0].cause='wrong';}],['cursor',x=>{x.cursor++;}],['world',x=>{x.snapshot.people[0]++;}],['tape',x=>{x.tape='cancel';}],['unknown-field',x=>{x.extra=true;}]
]) test('checkpoint rejects '+name,()=>{const good=checkpoint(),before=digest(good),bad=copy(good);mutate(bad);assert.throws(()=>restore(JSON.stringify(bad),'normal',3));assert.equal(digest(good),before);});
test('invalid JSON rejects without replacing the good checkpoint witness',()=>{const good=checkpoint(),before=digest(good);assert.throws(()=>restore('{','normal',3),SyntaxError);assert.equal(digest(good),before);});
test('first divergence is reported even when the final state matches',()=>{const x=play(blank('normal')),y=copy(x);y[3].snapshot.people[0]++;assert.deepEqual(firstDivergence('normal',x,y),{index:3,tick:1,phase:5,id:'d'});assert.equal(digest(x.at(-1)),digest(y.at(-1)));assert.deepEqual(firstDivergence('normal',x.slice(2),y.slice(2)),{index:3,tick:1,phase:5,id:'d'});});
test('receipt history retains original rejection and conflict does not replace accepted receipt',()=>{const x=play(blank('normal')).at(-1);assert.deepEqual(x.processed.find(p=>p.id==='d'),{id:'d',signature:signature(f.prefix[2]),outcome:'accepted',receipt:'receipt:d'});assert.equal(x.processed.find(p=>p.id==='a0').outcome,'rejected');assert.equal(x.events.filter(e=>['d','a','f'].includes(e.id)).length,3);assert.ok(!x.events.some(e=>e.id==='a0'));});
test('canonical diagnostic ignores only object key order, not queue order',()=>{const x=checkpoint(),y=Object.fromEntries(Object.entries(x).reverse());assert.equal(digest(x),digest(y));assert.deepEqual(restore(JSON.stringify(y),'normal',3),x);const z=copy(x);z.queue.reverse();assert.notEqual(digest(x),digest(z));});
test('handoff separates needs, observed facts, and planning intents',()=>{
  const h=f.handoff['122'],k=f.handoff['124'],r=d.series.find(x=>x.id==='blocked').rows[2];
  assert.equal(h.projectRef,f.project);assert.equal(h.settlementRef,c.identity.settlement);assert.equal(h.needRef,d.profile.good);assert.equal(h.unit,d.profile.unit);
  assert.deepEqual([h.period,h.received,h.consumed,h.deficit],[r[0],r[2],r[3],r[4]]);assert.equal(h.supplyRef,d.plan.recurringRef);
  assert.deepEqual(k,{projectRef:f.project,targetRef:f.publicWorlds[1].plan.targetRef,status:'awaiting-authorization',progressBps:0,knownReports:f.publicWorlds[1].t5,asOf:5,supplyRef:d.plan.recurringRef,actions:['wait','negotiate','request-return']});
});

test('audit: physical witness refers to the same parent execution, not just a matching ETA',()=>{
  const x=f.facts.normalArrival, y=f.facts.interrupted, parent=c.executions.arrival, receipt=c.receipts.arrival;
  assert.ok([x.shipment,x.execution,y.replacementExecution,y.replacementBooking].every(id));
  assert.deepEqual([x.shipment,x.execution,x.depart,x.duration,x.receiptTick],
    [parent.shipment,parent.legExecution,parent.depart,parent.duration,receipt.tick]);
  assert.equal(x.depart,a.arrival.departTick);
  assert.notEqual(y.replacementExecution,x.execution);
  assert.ok(pos(y.duration)&&nat(y.replacementDepart)&&nat(y.blockedAt));
});
