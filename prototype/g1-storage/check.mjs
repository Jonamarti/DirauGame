import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { begin, advanceTo, save } from '../g1-contract/contract.js';
import { openCheckpointStore, BENCH_DATABASE } from './storage.js';
const fixture=JSON.parse(readFileSync(new URL('../g1-contract-lab/example.json',import.meta.url),'utf8'));
const initial=begin(JSON.stringify(fixture.scenario)), later=advanceTo(initial,3);
const text=save(initial), next=save(later);
const entry=(revision=1,value=text)=>({format:1,revision,text:value});
// Scripted event double: exercises adapter callbacks, NOT browser scheduling or durability.
function harness({exists=true}={}) {
  const requests=[], transactions=[]; let value, closeCount=0, created=0;
  const db={objectStoreNames:{contains:n=>exists&&n==='checkpoints'},close(){closeCount++;},createObjectStore(name){assert.equal(name,'checkpoints');created++;exists=true;},transaction(name,mode){
    assert.equal(name,'checkpoints');const get={},put={};let candidate;
    const tx={mode,get,put,writes:0,objectStore(n){assert.equal(n,'checkpoints');return {openCursor(key){assert.equal(key,'active');return get;},put(record,key){assert.equal(mode,'readwrite');assert.equal(key,'active');candidate=structuredClone(record);tx.writes++;return put;}};},
      cursor(){get.result=value===undefined?null:{value:structuredClone(value)};get.onsuccess();},
      putSuccess(){put.onsuccess();},complete(){if(candidate!==undefined)value=candidate;tx.oncomplete();},abort(){candidate=undefined;tx.onabort();}};
    transactions.push(tx);return tx;
  }};
  const factory={open(name,version){assert.equal(version,1);const request={result:db};requests.push({name,request});return request;}};
  return {factory,db,requests,transactions,seed:v=>{value=v;},value:()=>value,closed:()=>closeCount,created:()=>created};
}
async function connect(h){const p=openCheckpointStore(h.factory);const r=h.requests.at(-1);assert.equal(r.name,BENCH_DATABASE);r.request.onsuccess();return p;}
async function read(h,slot){const p=slot.read(),tx=h.transactions.at(-1);assert.equal(tx.mode,'readonly');tx.cursor();tx.complete();return p;}
async function write(h,slot,expected,body){const p=slot.commit(expected,body),tx=h.transactions.at(-1);assert.equal(tx.mode,'readwrite');tx.cursor();if(tx.writes)tx.putSuccess();tx.complete();return p;}
test('new database creates exactly one store and empty read is explicit',async()=>{
  const h=harness({exists:false}),p=openCheckpointStore(h.factory),r=h.requests[0].request;r.onupgradeneeded({oldVersion:0});r.onsuccess();const slot=await p;
  assert.equal(h.created(),1);assert.deepEqual(await read(h,slot),{status:'empty',revision:0});slot.close();slot.close();assert.equal(h.closed(),1);
});
test('candidate validation and revision errors never begin a transaction',async()=>{
  const h=harness(),slot=await connect(h);for(const n of [-1,-0,1.5,NaN,Number.MAX_SAFE_INTEGER,'0'])assert.deepEqual(await slot.commit(n,text),{status:'invalid-revision'});
  for(const s of ['{',JSON.stringify({...JSON.parse(text),version:2}),text.replace('"score":0','"score":1')])assert.deepEqual(await slot.commit(0,s),{status:'invalid-save'});
  assert.equal(h.transactions.length,0);
});
test('commit acknowledges only transaction completion, not request success',async()=>{
  const h=harness(),slot=await connect(h);let settled=false;const p=slot.commit(0,text).then(r=>{settled=true;return r;}),tx=h.transactions[0];tx.cursor();assert.equal(tx.writes,1);tx.putSuccess();await Promise.resolve();assert.equal(settled,false);assert.equal(h.value(),undefined);tx.complete();assert.deepEqual(await p,{status:'committed',revision:1});
  const loaded=await read(h,slot);assert.equal(loaded.status,'loaded');assert.deepEqual(loaded.session,initial);assert.equal(loaded.session.pending[1].payload.units,0);assert.deepEqual(advanceTo(loaded.session,3),later);
});
test('abort after successful put preserves previous entry and is never success',async()=>{
  const h=harness();h.seed(entry());const slot=await connect(h),p=slot.commit(1,next),tx=h.transactions[0];tx.cursor();tx.putSuccess();tx.abort();assert.deepEqual(await p,{status:'write-failed'});assert.deepEqual(h.value(),entry());assert.deepEqual(await write(h,slot,1,next),{status:'committed',revision:2});assert.deepEqual((await read(h,slot)).session,later);
});
test('stale revision never puts and winner remains unchanged',async()=>{
  const h=harness(),slot=await connect(h);assert.deepEqual(await write(h,slot,0,next),{status:'committed',revision:1});assert.deepEqual(await write(h,slot,0,text),{status:'stale',revision:1});assert.equal(h.transactions.at(-1).writes,0);assert.deepEqual(h.value(),entry(1,next));
});
test('corrupt existing entry is neither loaded nor overwritten',async()=>{
  const h=harness(),slot=await connect(h);
  for(const bad of [{...entry(),format:2},{...entry(),revision:0},entry(1,'{'),entry(1,text.replace('"score":0','"score":1')),null]){h.seed(bad);assert.deepEqual(await read(h,slot),{status:'corrupt'});assert.deepEqual(await write(h,slot,1,next),{status:'corrupt'});assert.equal(h.transactions.at(-1).writes,0);assert.deepEqual(h.value(),bad);}
});
test('read abort after successful cursor does not publish an uncommitted result',async()=>{
  const h=harness();h.seed(entry());const slot=await connect(h),p=slot.read(),tx=h.transactions[0];tx.cursor();tx.abort();assert.deepEqual(await p,{status:'read-failed'});
});
test('closed and version-changed connections fail without transactions',async()=>{
  const h=harness(),slot=await connect(h);h.db.onversionchange();assert.equal(h.closed(),1);assert.deepEqual(await slot.read(),{status:'read-failed'});assert.deepEqual(await slot.commit(0,text),{status:'write-failed'});assert.equal(h.transactions.length,0);
});
test('blocked open rejects and late successful connection is closed',async()=>{
  const h=harness(),p=openCheckpointStore(h.factory),req=h.requests[0].request;req.onblocked();await assert.rejects(p,/blocked/);req.onsuccess();assert.equal(h.closed(),1);
});
test('open failure and missing store do not create or delete data',async()=>{
  const h=harness({exists:false}),p=openCheckpointStore(h.factory);h.requests[0].request.onsuccess();await assert.rejects(p,/Missing/);assert.equal(h.closed(),1);assert.equal(h.created(),0);await assert.rejects(openCheckpointStore({open(){throw Error('disabled');}}),/disabled/);
});
