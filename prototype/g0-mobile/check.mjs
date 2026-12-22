import test from 'node:test';
import assert from 'node:assert/strict';
import { ASSETS, LIMITS, statistics, assertFrame, measureCore, transferReport, tapSample, evaluate } from './metrics.mjs';
// Synthetic states test the measurement logic, not the actual engine.
function state(tick) {
  const [score, draws, receipts, events, closed] = [[0,0,0,0,0],[4,1,4,1,0],[4,1,4,1,1],[11,2,5,2,1]][tick];
  return { scenario:{seed:1}, world:{clock:{tick,date:['2026-01-24','2026-01-31','2026-02-07','2026-02-14'][tick]},score,rng:{draws},identities:{provinces:Array(5),population:{total:1000}}},pending:Array(5-receipts),receipts:['none','payload','authority','precondition','none'].slice(0,receipts).map(reason=>({reason:reason==='none'?null:reason})),events:Array(events),closed:closed?[{period:'2026-01',tick:2}]:[] };
}
const origin='http://example.test';
const manifest={sha:'a'.repeat(40),encoding:'gzip',gzipBytes:Object.fromEntries(ASSETS.map(p=>[p,100]))};
const timings=()=>ASSETS.map((p,i)=>({name:origin+p,entryType:i===0?'navigation':'resource',type:i===0?'navigate':undefined,transferSize:400,encodedBodySize:100,decodedBodySize:200,workerStart:0}));
test('nearest-rank quantiles keep all samples including zero and outliers',()=>{
  const values=Array.from({length:40},(_,i)=>39-i);const s=statistics(values,40);assert.equal(s.p50,19);assert.equal(s.p95,37);assert.equal(s.max,39);assert.deepEqual(s.samples,values);assert.equal(statistics(Array(30).fill(0),30).p95,0);
});
test('incomplete or invalid timing samples fail closed',()=>{
  for(const s of [[],[1],[0,-1],[0,NaN],[0,Infinity]])assert.throws(()=>statistics(s,2),/samples/);
});
test('fixture oracle detects wrong result even at a valid tick',()=>{
  for(let i=0;i<4;i++)assertFrame(state(i),i);
  const s=state(1);s.world.score=5;assert.throws(()=>assertFrame(s,1),/Unexpected/);
  const r=state(2);r.closed[0].tick=1;assert.throws(()=>assertFrame(r,2),/closure/);
});
test('40 samples per phase after eight warmup runs, timing excludes verification',()=>{
  let calls=0,time=0;const measured=measureCore(state(0),s=>{calls++;time+=s.world.clock.tick+1;return state(s.world.clock.tick+1);},()=>time);
  assert.equal(calls,144);assert.deepEqual(measured.byTick.map(s=>s.count),[40,40,40]);assert.deepEqual(measured.byTick.map(s=>s.p95),[1,2,3]);assert.equal(measured.worstP95,3);
});
test('broken engine and backwards timer cannot report performance',()=>{
  assert.throws(()=>measureCore(state(0),s=>s,()=>0),/Unexpected/);
  let clock=0;assert.throws(()=>measureCore(state(0),s=>state(s.world.clock.tick+1),()=>--clock),/timer/);
});
test('cold gzip transfer sums navigation and all module assets',()=>{
  const r=transferReport(timings(),origin,manifest);assert.equal(r.valid,true);assert.equal(r.transferBytes,3600);assert.equal(r.encodedBytes,900);assert.equal(r.decodedBytes,1800);
});
test('cached, intercepted, missing, duplicate and foreign resources are invalid',()=>{
  for(const change of [e=>e[1].transferSize=0,e=>e[1].workerStart=1,e=>e.pop(),e=>e.push({...e[1]}),e=>e[1].name='https://outside.test/x',e=>e[0].type='reload',e=>e[1].encodedBodySize=99]) {const entries=timings();change(entries);assert.equal(transferReport(entries,origin,manifest).valid,false);}
});
test('touch activation and complete gesture are distinct',()=>{
  assert.deepEqual(tapSample(10,80,105),{activationMs:25,fullGestureMs:95});for(const args of [[5,4,9],[0,10,9],[0,1,NaN],[-1,0,1]])assert.throws(()=>tapSample(...args),/timestamps/);
});
const report=()=>({transfer:{valid:true,transferBytes:LIMITS.transferBytes},core:{worstP95:LIMITS.tickMs},taps:Array(30).fill(tapSample(0,30,130)),granularityMs:.1,interrupted:false,device:{physicalAndroid:true,freshPrivateTab:true,model:'test model',os:'test OS',browser:'test browser'}});
test('budget equality passes, over-budget is reported without automatic gate approval',()=>{
  const input=report(),r=evaluate(input);assert.deepEqual(r.checks,{transfer:true,tick:true,touch:true});assert.equal(r.complete,true);assert.equal(r.gateApproved,false);input.transfer.transferBytes++;input.core.worstP95++;input.taps.fill(tapSample(0,30,131));assert.deepEqual(evaluate(input).checks,{transfer:false,tick:false,touch:false});
});
test('partial, interrupted, coarse-clock, cached or unverified physical runs remain incomplete',()=>{
  for(const modify of [r=>r.taps.pop(),r=>r.interrupted=true,r=>r.granularityMs=2,r=>r.transfer.valid=false,r=>r.device.physicalAndroid=false,r=>r.device.model=' ']){const r=report();modify(r);assert.equal(evaluate(r).complete,false);assert.equal(evaluate(r).gateApproved,false);}
});

import { gunzipSync } from 'node:zlib';
import { pack, assetResponse, serve } from './serve.mjs';
const plain = () => new Map(ASSETS.filter(p => !p.endsWith('/manifest.json')).map(p => [p, Buffer.from('asset ' + p)]));
test('gzip pack includes exact compressed sizes and provenance', () => {
  const input = plain(), files = pack(input, { sha: manifest.sha, node: '24.24.0', typescript: '5.9.3' });
  const meta = JSON.parse(gunzipSync(files.get('/g0-mobile/manifest.json')));
  assert.equal(meta.sha, manifest.sha); assert.equal(meta.encoding, 'gzip'); assert.equal(files.size, ASSETS.length);
  for (const [p, value] of input) { assert.deepEqual(gunzipSync(files.get(p)), value); assert.equal(meta.gzipBytes[p], files.get(p).length); }
  input.delete(ASSETS[0]); assert.throws(() => pack(input, {}), /Missing asset/);
});
test('only allowlisted GET requests with gzip receive a no-store response', () => {
  const files = pack(plain(), {});
  for (const [method, url] of [['POST', ASSETS[0]], ['GET', '/.git/config'], ['GET', ASSETS[0] + '?x'], ['GET', '/g0-mobile/../secret']]) assert.equal(assetResponse(files, method, url, 'gzip').code, 404);
  for (const encoding of [undefined, 'br', 'gzip;q=0', 'gzip;q=0.0']) assert.equal(assetResponse(files, 'GET', ASSETS[0], encoding).code, 406);
  const r = assetResponse(files, 'GET', ASSETS[0], 'gzip, deflate, br');
  assert.equal(r.code, 200); assert.equal(r.headers['Content-Encoding'], 'gzip'); assert.equal(r.headers['Cache-Control'], 'no-store'); assert.equal(r.headers['Content-Length'], r.body.length);
  assert.equal(assetResponse(files, 'GET', ASSETS[0], 'gzip;q=0.5').code, 200);
});
test('HTTP server sends the same gzip payload and rejects requests outside the pack', async () => {
  const files = pack(plain(), {}), server = serve(files);
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
  try {
    const origin = 'http://127.0.0.1:' + server.address().port;
    const r = await fetch(origin + ASSETS[0], { headers: { 'Accept-Encoding': 'gzip' } });
    assert.equal(r.status, 200); assert.equal(r.headers.get('content-encoding'), 'gzip');
    assert.equal(r.headers.get('cache-control'), 'no-store'); assert.equal(await r.text(), plain().get(ASSETS[0]).toString());
    assert.equal((await fetch(origin + '/README.md')).status, 404);
  } finally { await new Promise(resolve => server.close(resolve)); }
});
