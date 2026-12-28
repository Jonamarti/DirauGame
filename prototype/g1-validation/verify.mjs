// Reproducible candidate validation. Never approves a product gate by itself.
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
const here=path.dirname(fileURLToPath(import.meta.url)),root=path.dirname(here);
export function options(args){
  const unique=new Set(args);
  if(unique.size!==args.length||args.some(a=>a!=='--headless-only'&&a!=='--allow-unpinned')||(unique.has('--allow-unpinned')&&!unique.has('--headless-only')))throw Error('Usage: node verify.mjs [--headless-only [--allow-unpinned]]');
  return {headlessOnly:unique.has('--headless-only'),allowUnpinned:unique.has('--allow-unpinned')};
}
// Check the TAP footer in addition to the child exit code. Node can exit zero
// when tests are skipped, TODO or an unexpectedly small suite was selected.
export function assess(child,expected){
  const keys=['tests','pass','fail','cancelled','skipped','todo'];
  const counts={};
  if(expected!==undefined)for(const key of keys){
    const matches=[...(child.stdout??'').matchAll(new RegExp('^# '+key+' (\\d+)\\r?$','gm'))];
    if(matches.length!==1)return {ok:false,reason:'missing or ambiguous TAP summary'};
    counts[key]=Number(matches[0][1]);
  }
  const ok=!child.error&&child.status===0&&!child.signal&&(expected===undefined||(counts.tests===expected&&counts.pass===expected&&['fail','cancelled','skipped','todo'].every(k=>counts[k]===0)));
  return {ok,status:child.status??null,signal:child.signal??null,...(expected===undefined?{}:{expected,counts}),...(child.error?{error:String(child.error.message??child.error)}:{})};
}
export function summarize(checks,{headlessOnly,allowUnpinned}){
  const needed=['gate-self-tests','architecture','headless',...(headlessOnly?[]:['lint','format','quality-controls','mobile-metrics','mobile-browser','browser-build','g0-parity','legacy-inspector','contract-inspector','native-storage'])];
  const complete=checks.length===needed.length&&needed.every((n,i)=>checks[i]?.name===n&&checks[i].ok);
  return {status:!complete?'failed':headlessOnly||allowUnpinned?'partial':'candidate-checks-passed',gateApproved:false,checks};
}
export function main(args){
  const opts=options(args),checks=[];
  let out;
  function run(name,argv,expected){
    const child=spawnSync(process.execPath,argv,{encoding:'utf8',maxBuffer:16*1024*1024,timeout:180000,env:{...process.env,NO_COLOR:'1',FORCE_COLOR:'0'}});
    if(child.stdout)process.stdout.write(child.stdout);if(child.stderr)process.stderr.write(child.stderr);
    const result={name,...assess(child,expected)};checks.push(result);return result.ok;
  }
  try{
    const require=createRequire(path.join(root,'g0-headless/toolchain/package.json'));
    const lock=require('./package-lock.json'),actualTS=require('typescript/package.json').version;
    const pinned=process.versions.node===lock.packages[''].engines.node&&actualTS===lock.packages['node_modules/typescript'].version;
    console.log(JSON.stringify({node:process.versions.node,typescript:actualTS,pinned,mode:opts.headlessOnly?'headless-only':'full'}));
    if(!pinned&&!opts.allowUnpinned)throw Error('Toolchain mismatch');
    if(!run('gate-self-tests',['--test','--test-reporter=tap',path.join(here,'check.mjs')],11))return summarize(checks,opts);
    if(!run('architecture',[path.join(here,'architecture.mjs')]))return summarize(checks,opts);
    if(!run('headless',[path.join(root,'g1-integration/verify.mjs'),...(opts.allowUnpinned?['--allow-unpinned']:[])],160))return summarize(checks,opts);
    if(opts.headlessOnly)return summarize(checks,opts);
    // The full candidate includes the independent G0 checks. The mobile
    // build verifies the tracked checkout and never certifies a real device.
    const toolchain=path.join(root,'g0-headless/toolchain');
    for(const mode of ['lint','format']){
      if(!run(mode,[path.join(toolchain,'quality.mjs'),mode]))return summarize(checks,opts);
    }
    for(const [name,file,count] of [
      ['quality-controls','g0-headless/toolchain/quality.test.mjs',1],
      ['mobile-metrics','g0-mobile/check.mjs',13],
      ['mobile-browser','g0-mobile/browser.mjs',1],
    ]){
      if(!run(name,['--test','--test-reporter=tap',path.join(root,file)],count))return summarize(checks,opts);
    }
    // Browser suites run against emitted modules, never the deployed preview.
    out=mkdtempSync(path.join(tmpdir(),'dirau-g1-validation-'));
    const tsc=require.resolve('typescript/bin/tsc');
    const compile=(config)=>spawnSync(process.execPath,[tsc,'-p',path.join(root,config),'--outDir',out],{stdio:'inherit',timeout:120000});
    try{
      for(const config of ['g1-integration/tsconfig.json','g1-storage/tsconfig.json']){
        const result=compile(config);if(result.error||result.status!==0)throw Error('Browser compile failed: '+config);
      }
      const assets={
        'g0-headless':['index.html','check.mjs'],
        'g1-lab':['example.json'],
        'g1-inspector':['index.html','ui.mjs','browser.mjs'],
        'g1-contract-lab':['playback.mjs','index.html','ui.mjs','browser.mjs','example.json'],
        'g1-storage':['browser.mjs'],
      };
      for(const [dir,files] of Object.entries(assets)){
        mkdirSync(path.join(out,dir),{recursive:true});
        for(const file of files)copyFileSync(path.join(root,dir,file),path.join(out,dir,file));
      }
      writeFileSync(path.join(out,'package.json'),'{"type":"module"}\n');
      checks.push({name:'browser-build',ok:true});
    }catch(error){checks.push({name:'browser-build',ok:false,error:String(error.message)});return summarize(checks,opts);}
    for(const [name,file,count] of [
      ['g0-parity','g0-headless/check.mjs',4],
      ['legacy-inspector','g1-inspector/browser.mjs',4],
      ['contract-inspector','g1-contract-lab/browser.mjs',4],
      ['native-storage','g1-storage/browser.mjs',4],
    ])run(name,['--test','--test-reporter=tap',path.join(out,file)],count);
    return summarize(checks,opts);
  }catch(error){return {status:'failed',gateApproved:false,checks,error:String(error.message??error)};}
  finally{if(out)rmSync(out,{recursive:true,force:true});}
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  let report;try{report=main(process.argv.slice(2));}catch(error){report={status:'failed',gateApproved:false,checks:[],error:String(error.message??error)};}
  console.log('DIRAU_VALIDATION '+JSON.stringify(report));
  if(report.status!=='candidate-checks-passed'&&report.status!=='partial')process.exitCode=1;
}
