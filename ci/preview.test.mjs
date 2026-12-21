import test from 'node:test';
import assert from 'node:assert/strict';
import {previewStatus,renderBadge,buildPreview} from './preview.mjs';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const sha='a'.repeat(40);
test('green and failed checks remain previews, never stable',()=>{
 assert.equal(previewStatus('success','success'),'preview-green');
 for(const [u,b] of [['success','failure'],['failure','success'],['failure','failure']]){
  assert.equal(previewStatus(u,b),'preview-red');assert.match(renderBadge(u,b,sha),/PRUEBAS FALLIDAS/);
 }
 assert.match(renderBadge('success','success',sha),/no estable/);
});
test('unfinished and unverified checks do not publish; source identifier is validated',()=>{
 for(const bad of ['cancelled','skipped','',undefined])assert.throws(()=>previewStatus('success',bad),/incomplete/);
 assert.throws(()=>renderBadge('success','failure','not-a-commit'),/invalid commit/);
});
test('static preview packaging after a red outcome preserves the warning and relative link',async()=>{
 const output=await mkdtemp(join(tmpdir(),'dirau-preview-check-'));
 try{
   await buildPreview({output,unit:'failure',browser:'success',sha});
   assert.match(await readFile(join(output,'preview','index.html'),'utf8'),/PRUEBAS FALLIDAS/);
   assert.match(await readFile(join(output,'index.html'),'utf8'),/href=".\/preview\//);
 }finally{await rm(output,{recursive:true,force:true})}
});
