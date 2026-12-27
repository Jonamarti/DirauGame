import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('./index.html',import.meta.url),'utf8');
const start=html.indexOf('<script>')+'<script>'.length;
const end=html.indexOf('const $=id=>',start);
assert.ok(start>8&&end>start,'missing isolated generator');
const {generate,check,digest,crop,W,H}=Function(html.slice(start,end)+'\n;return {generate,check,digest,crop,W,H}')();
test('30 deterministic seeds, distinct fingerprints and water invariants',()=>{
 const hashes=new Set();
 for(let i=1;i<=30;i++){
  const seed='ria-'+String(i).padStart(2,'0'),a=generate(seed),b=generate(seed),t=check(a);
  assert.equal(t.errors.length,0,seed+': '+t.errors.join(','));
  assert.equal(digest(a),digest(b),seed); hashes.add(digest(a));
  assert.ok(t.land>0&&t.land<W*H,seed);
 }
 assert.equal(hashes.size,30);
});
test('validator detects emergent mountain in sea and cyclic drainage',()=>{
 const a=generate('ria-01'),b=generate('ria-01');
 a.z[a.sea.findIndex(v=>v===1)]=100;
 assert.ok(check(a).errors.some(x=>x.startsWith('mar ')));
 const k=b.sea.findIndex(v=>v===0);b.parent[k]=k;
 assert.ok(check(b).errors.some(x=>x.startsWith('drenaje ')));
});
test('four comarca crops exactly reconstruct all seven canonical layers',()=>{
 const a=generate('ria-02'),full=crop(a,0,0,W,H),w=W/2,h=H/2;
 const patches=[crop(a,0,0,w,h),crop(a,w,0,w,h),crop(a,0,h,w,h),crop(a,w,h,w,h)];
 for(let l=0;l<full.length;l++)for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const p=(y>=h?2:0)+(x>=w?1:0);
  assert.equal(full[l][y][x],patches[p][l][y%h][x%w]);
 }
 assert.equal(digest(a),digest(generate('ria-02')));
});
