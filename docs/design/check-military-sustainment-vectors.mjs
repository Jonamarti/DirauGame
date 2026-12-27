// MIL-04a arithmetic oracles only: supplied quantities, no movement, ledger or physiology engine.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const vectors=JSON.parse(readFileSync(new URL('./military-sustainment-vectors.json',import.meta.url),'utf8'));
const max=BigInt(Number.MAX_SAFE_INTEGER);
const int=x=>Number.isSafeInteger(x)&&!Object.is(x,-0);
const nonneg=x=>int(x)&&x>=0;
const pos=x=>int(x)&&x>0;
const bp=x=>nonneg(x)&&x<=10000;
const pair=x=>Array.isArray(x)&&x.length===2&&nonneg(x[0])&&pos(x[1]);
const B=BigInt;
function accrual(c){
 if(!pos(c.denominator)||!nonneg(c.carry)||c.carry>=c.denominator||!Array.isArray(c.blocks))return null;
 const d=B(c.denominator);let total=B(c.carry);
 for(const [dt,rows] of c.blocks){
  if(!nonneg(dt)||!rows.every(r=>r.length===2&&pos(r[0])&&nonneg(r[1])))return null;
  total+=B(dt)*rows.reduce((s,[n,p])=>s+B(n)*B(p),0n);
 }
 const due=total/d;return due>max?null:[Number(due),Number(total%d)];
}
function settlement(c){
 if(![c.due,c.usable,c.confirmed].every(nonneg)||c.confirmed>c.usable||c.confirmed>c.due)return null;
 return [c.usable-c.confirmed,c.due-c.confirmed];
}
function coverage(c){
 if(!nonneg(c.required))return null;if(c.actual===null)return 'unknown';if(!nonneg(c.actual))return null;
 const n=Math.min(c.required,c.actual);return [c.required?Number(B(n)*10000n/B(c.required)):null,c.required-n];
}
function fatigue(c){
 if(!bp(c.initial)||!c.deltas.every(int))return null;let x=B(c.initial);
 for(const delta of c.deltas){x+=B(delta);x=x<0n?0n:x>10000n?10000n:x}return Number(x);
}
function forecast(c){
 if(!nonneg(c.planned))return null;
 if(c.stock!==null&&!nonneg(c.stock)||c.rate!==null&&!pair(c.rate))return null;
 if(c.stock===null||c.rate===null)return ['unknown',null];
 const [p,q]=c.rate;if(!p)return ['not-applicable',null];
 const t=B(c.stock)*B(q)/B(p);return t>max?null:['finite',Number(t)];
}
function capacity(c){
 const allowed=['massG','loadG','volumeMl','slots','steps'];const seen=new Set();let exceeded=false,unknown=false;
 for(const [k,used,cap] of c.dimensions){
  if(!allowed.includes(k)||seen.has(k)||!nonneg(used)||(cap!==null&&!nonneg(cap)))return null;seen.add(k);
  if(cap===null)unknown=true;else if(used>cap)exceeded=true;
 }
 return !seen.size?null:exceeded?'exceeded':unknown?'unresolved':'eligible';
}
function travel(c){
 if(!pos(c.lengthMm)||!pair(c.speed)||!nonneg(c.restSeconds))return null;
 const [p,q]=c.speed;if(!p)return 'stopped';
 const t=(B(c.lengthMm)*B(q)+B(p)-1n)/B(p)+B(c.restSeconds);return t>max?null:Number(t);
}
function verify(v){
 assert.equal(v.version,'mil-sustainment-vectors-v1');let count=1;
 for(const [name,fn] of Object.entries({accrual,settlement,coverage,fatigue,forecast,capacity,travel})){
  for(const c of v[name]){
   const before=JSON.stringify(c);assert.deepEqual(fn(c),c.expected,name+'/'+c.id);count++;
   assert.equal(JSON.stringify(c),before,name+'/'+c.id+'/unchanged');count++;
  }
 }
 const one=v.accrual.find(c=>c.id==='one-cohort'),three=v.accrual.find(c=>c.id==='three-persons');
 assert.deepEqual(accrual(one),accrual(three),'homogeneous cohort equals three individuals in same settlement scope');count++;
 assert.deepEqual(accrual(v.accrual.find(c=>c.id==='whole-interval')),accrual(v.accrual.find(c=>c.id==='partitioned-interval')),'interval partition');count++;
 const p=v.forecast.find(c=>c.id==='constant');assert.deepEqual(forecast(p),forecast({...p,planned:0}),'planned receipts do not raise present autonomy');count++;
 return count;
}
const count=verify(vectors);
const mutations=[
 ['per-person-rounding',v=>v.accrual.find(c=>c.id==='three-persons').expected=[0,0]],
 ['discard-residue',v=>v.accrual.find(c=>c.id==='partial').expected=[0,0]],
 ['unconfirmed-stock',v=>v.settlement.find(c=>c.id==='no-authorization').expected=[0,0]],
 ['coverage-round-up',v=>v.coverage.find(c=>c.id==='fraction').expected=[6667,1]],
 ['net-fatigue',v=>v.fatigue.find(c=>c.id==='upper-saturation').expected=10000],
 ['count-future-delivery',v=>v.forecast.find(c=>c.id==='constant').expected=['finite',3]],
 ['merge-capacity-dimensions',v=>v.capacity.find(c=>c.id==='load-differs-from-mass').expected='eligible'],
 ['free-rest-time',v=>v.travel.find(c=>c.id==='with-rest').expected=600]
];
for(const [id,mutate] of mutations){
 const copy=JSON.parse(JSON.stringify(vectors));mutate(copy);
 let detected=false;try{verify(copy)}catch(e){if(!(e instanceof assert.AssertionError))throw e;detected=true;console.log('DETECTED '+id+': '+e.message.split('\n')[0]);}
 assert.ok(detected,'negative control escaped: '+id);
}
console.log('MIL-04a static oracles: '+count+'/'+count+' assertions; '+mutations.length+'/'+mutations.length+' negative controls detected');
