import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { inspect, policy } from './architecture.mjs';
import { options, assess, summarize } from './verify.mjs';
const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const require=createRequire(path.join(root,'g0-headless/toolchain/package.json'));
const ts=require('typescript');
function fixture(edit){
  const base=mkdtempSync(path.join(tmpdir(),'dirau-architecture-'));
  const write=(name,body)=>{const f=path.join(base,name);mkdirSync(path.dirname(f),{recursive:true});writeFileSync(f,body);};
  const names=Object.keys(policy),dom='g1-storage/storage.ts';
  function config(name,include,lib,extra={}){write(name,JSON.stringify({compilerOptions:{strict:true,noUncheckedIndexedAccess:true,noEmitOnError:true,target:'ES2022',module:'ES2022',moduleResolution:'bundler',lib,types:[],...extra},include}));}
  try{
    for(const [name,deps] of Object.entries(policy)){
      const imports=deps.map(to=>{let spec=path.posix.relative(path.posix.dirname(name),to).replace(/\.ts$/,'.js');if(!spec.startsWith('.'))spec='./'+spec;return 'import '+JSON.stringify(spec)+';';});
      write(name,imports.join('\n')+'\nexport const marker = 1;\n');
    }
    config('g1-integration/tsconfig.json',names.filter(n=>n!==dom).map(n=>'../'+n),['ES2022']);
    config('g1-storage/tsconfig.json',['storage.ts'],['ES2022','DOM']);
    edit?.({write,config,base,names});return inspect(ts,base);
  }finally{rmSync(base,{recursive:true,force:true});}
}
const errors=report=>report.errors.join('\n');
const goodFooter=n=>['tests '+n,'pass '+n,'fail 0','cancelled 0','skipped 0','todo 0'].map(x=>'# '+x).join('\n')+'\n';
const child=(stdout,status=0)=>({stdout,status,signal:null});
test('all twelve scoped files, both profiles and the permitted graph',()=>{
  const r=fixture();assert.deepEqual(r.errors,[]);assert.equal(r.sources,12);assert.equal(r.edges.length,9);
});
test('reverse type import and reexport cycle are forbidden even without runtime loading',()=>{
  const r=fixture(({write})=>write('g1-rng/rng.ts',"export type T=typeof import('../g1-contract/contract.js'); export const marker=1;"));
  assert.match(errors(r),/forbidden g1-rng\/rng.ts -> g1-contract\/contract.ts/);assert.match(errors(r),/cycle:/);
});
test('allowed resolved alias and type-only import use the compiler options',()=>{
  const r=fixture(({config,names,write})=>{config('g1-integration/tsconfig.json',names.filter(n=>n!=='g1-storage/storage.ts').map(n=>'../'+n),['ES2022'],{paths:{'@clock':['../g1-clock/clock.ts']}});write('g1-contract/contract.ts',"import type { marker } from '@clock'; export const marker2=1;");});
  assert.deepEqual(r.errors,[]);assert.ok(r.edges.some(e=>e.from==='g1-contract/contract.ts'&&e.to==='g1-clock/clock.ts'&&e.kind==='type'));
});
test('dynamic expression, CommonJS, triple slash and missing dependency are detected',()=>{
  const r=fixture(({write})=>write('g1-clock/clock.ts',"/// <reference path='../g1-rng/rng.ts' />\nconst f=(name:string)=>import(name); require('x'); import './missing.js'; import x = require('x');"));
  for(const re of [/triple-slash/,/unverified dynamic/,/require forbidden/,/unresolved/,/import equals forbidden/])assert.match(errors(r),re);
});
test('core cannot import browser storage, even if a type-only dependency',()=>{
  const r=fixture(({write})=>write('g1-contract/contract.ts',"import type { marker } from '../g1-storage/storage.js';"));assert.match(errors(r),/forbidden g1-contract\/contract.ts -> g1-storage\/storage.ts/);
});
test('extra sources and accidental DOM or ambient types in headless config fail',()=>{
  const r=fixture(({write,config,names})=>{write('g1-clock/extra.ts','export const x=1;');config('g1-integration/tsconfig.json',names.filter(n=>n!=='g1-storage/storage.ts').map(n=>'../'+n),['ES2022','DOM'],{types:['node']});});
  assert.match(errors(r),/unexpected compiler boundary/);assert.match(errors(r),/Unexpected source files/);
});
test('explicit non-gating local modes only; full mode cannot allow unpinned versions',()=>{
  assert.deepEqual(options([]),{headlessOnly:false,allowUnpinned:false});assert.deepEqual(options(['--headless-only','--allow-unpinned']),{headlessOnly:true,allowUnpinned:true});
  for(const a of [['--allow-unpinned'],['--x'],['--headless-only','--headless-only']])assert.throws(()=>options(a),/Usage/);
});
test('TAP zero exit alone is insufficient for missing, skipped, TODO or reduced suites',()=>{
  assert.equal(assess(child(goodFooter(158)),158).ok,true);
  for(const s of ['',goodFooter(157),goodFooter(158).replace('# pass 158','# pass 157').replace('# skipped 0','# skipped 1'),goodFooter(158).replace('# todo 0','# todo 1'),goodFooter(158)+goodFooter(158)])assert.equal(assess(child(s),158).ok,false);
});
test('process failures, signals and timeouts cannot pass, with or without TAP',()=>{
  for(const r of [child(goodFooter(158),1),{...child(goodFooter(158)),signal:'SIGTERM'},{...child(goodFooter(158)),error:Error('timeout')}])assert.equal(assess(r,158).ok,false);
  assert.equal(assess(child('',1)).ok,false);assert.equal(assess(child('')).ok,true);
});
test('summary never approves gates, does not hide a missing browser suite, and marks local runs partial',()=>{
  const names=['gate-self-tests','architecture','headless','lint','format','quality-controls','mobile-metrics','mobile-browser','browser-build','g0-parity','legacy-inspector','contract-inspector','native-storage'];const checks=names.map(name=>({name,ok:true}));
  assert.equal(summarize(checks,options([])).status,'candidate-checks-passed');assert.equal(summarize(checks,options([])).gateApproved,false);
  for(const name of names){
    assert.equal(summarize(checks.filter(c=>c.name!==name),options([])).status,'failed',name);
    assert.equal(summarize(checks.map(c=>c.name===name?{...c,ok:false}:c),options([])).status,'failed',name);
  }
  assert.equal(summarize(checks.slice(0,3),options(['--headless-only'])).status,'partial');
});
test('new G0/G1 directories require a policy entry, excluding dependencies and unrelated labs',()=>{
  const r=fixture(({write})=>{
    write('g0-new/sub/first.mts','export {};');
    write('g1-new/second.ts','export {};');
    write('g1-new/node_modules/example/types.d.ts','export {};');
    write('maplab/other.ts','export {};');
  });
  assert.match(errors(r),/g0-new\/sub\/first\.mts/);
  assert.match(errors(r),/g1-new\/second\.ts/);
  assert.doesNotMatch(errors(r),/node_modules|maplab/);
});
