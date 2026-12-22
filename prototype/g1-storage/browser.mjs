import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
const { chromium }=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=new URL('../',import.meta.url);
const allowed=new Set(['g1-storage/storage.js','g1-contract/contract.js','g1-clock/clock.js','g1-rng/rng.js','g1-state/snapshot.js','g1-contract-lab/example.json']);
async function browserRun(fn){
  const server=createServer(async(req,res)=>{
    const path=new URL(req.url,'http://127.0.0.1').pathname;
    if(path==='/'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end('<!doctype html><meta charset="utf-8"><title>DIRAU storage bench</title>');return;}
    const name=path.slice(1);if(!allowed.has(name)){res.writeHead(404);res.end();return;}
    try{const data=await readFile(new URL(name,root));res.writeHead(200,{'Content-Type':name.endsWith('.json')?'application/json':'text/javascript; charset=utf-8'});res.end(data);}catch{res.writeHead(404);res.end();}
  });
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
  const origin='http://127.0.0.1:'+server.address().port;
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,headless:true,args:['--no-sandbox']});
    const context=await browser.newContext();await context.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
    const page=await context.newPage();await page.goto(origin+'/',{timeout:10000});await fn(page);
  }finally{try{await browser?.close();}finally{await new Promise(resolve=>server.close(resolve));}}
}
async function prepare(page){
  await page.evaluate(async()=>{
    const core=await import('/g1-contract/contract.js'),storage=await import('/g1-storage/storage.js');
    const fixture=await (await fetch('/g1-contract-lab/example.json')).json();
    const initial=core.begin(JSON.stringify(fixture.scenario)),end=core.advanceTo(initial,3);
    window.bench={core,storage,initial,end,text:core.save(initial),next:core.save(end),slot:await storage.openCheckpointStore(indexedDB)};
  });
}
test('native IndexedDB survives reload and resumes exactly',()=>browserRun(async p=>{
  await prepare(p);
  const write=await p.evaluate(async()=>{const b=window.bench;const out=await b.slot.commit(0,b.text);b.slot.close();return out;});assert.deepEqual(write,{status:'committed',revision:1});
  await p.reload();await prepare(p);
  const actual=await p.evaluate(async()=>{const b=window.bench,r=await b.slot.read();b.slot.close();return {status:r.status,revision:r.revision,pending:r.session?.pending.length,final:r.session?b.core.save(b.core.advanceTo(r.session,3)):null,expected:b.next};});
  assert.equal(actual.status,'loaded');assert.equal(actual.revision,1);assert.equal(actual.pending,5);assert.equal(actual.final,actual.expected);
}));
test('native transactions serialize competing connections and reject late write',()=>browserRun(async p=>{
  await prepare(p);
  const actual=await p.evaluate(async()=>{const b=window.bench,other=await b.storage.openCheckpointStore(indexedDB);
    try{const results=await Promise.all([b.slot.commit(0,b.text),other.commit(0,b.next)]),loaded=await b.slot.read(),late=await other.commit(0,b.text);return {results,late,revision:loaded.revision,score:loaded.session?.world.score};}finally{other.close();b.slot.close();}});
  assert.deepEqual(actual.results.map(r=>r.status).sort(),['committed','stale']);assert.equal(actual.revision,1);assert.deepEqual(actual.late,{status:'stale',revision:1});assert.equal(actual.score,actual.results[0].status==='committed'?0:11);
}));
test('native transaction abort after successful put rolls back the prior entry',()=>browserRun(async p=>{
  await prepare(p);
  const actual=await p.evaluate(async()=>{const b=window.bench;await b.slot.commit(0,b.text);const original=IDBObjectStore.prototype.put;
    let aborted=false;IDBObjectStore.prototype.put=function(...args){const request=original.apply(this,args);request.addEventListener('success',()=>{aborted=true;this.transaction.abort();},{once:true});return request;};
    let result;try{result=await b.slot.commit(1,b.next);}finally{IDBObjectStore.prototype.put=original;}
    const after=await b.slot.read();b.slot.close();return {aborted,result,revision:after.revision,score:after.session?.world.score};});
  assert.deepEqual(actual,{aborted:true,result:{status:'write-failed'},revision:1,score:0});
}));
test('invalid import and corrupt existing native record are preserved without replacement',()=>browserRun(async p=>{
  await prepare(p);
  const actual=await p.evaluate(async()=>{const b=window.bench;await b.slot.commit(0,b.text);const bad=await b.slot.commit(1,'{'),healthy=await b.slot.read();b.slot.close();
    const db=await new Promise((resolve,reject)=>{const r=indexedDB.open(b.storage.BENCH_DATABASE,1);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
    const corrupt={format:1,revision:1,text:'{'};await new Promise((resolve,reject)=>{const tx=db.transaction('checkpoints','readwrite');tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error);tx.objectStore('checkpoints').put(corrupt,'active');});db.close();
    const slot=await b.storage.openCheckpointStore(indexedDB),read=await slot.read(),write=await slot.commit(1,b.next);slot.close();return {bad,healthy:healthy.status,read,write};});
  assert.deepEqual(actual,{bad:{status:'invalid-save'},healthy:'loaded',read:{status:'corrupt'},write:{status:'corrupt'}});
}));
