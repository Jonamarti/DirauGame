import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('./index.html',import.meta.url),'utf8');
const start=html.indexOf('<script>')+'<script>'.length;
const end=html.indexOf('const $=id=>',start);
assert.ok(start>8&&end>start,'missing isolated generator');
const {generate,check,digest,crop,W,H}=Function(html.slice(start,end)+'\n;return {generate,check,digest,crop,W,H}')();
test('30 continental seeds: deterministic geography, separate continents and small islands',()=>{
 const hashes=new Set();
 for(let i=1;i<=30;i++){
  const seed='ria-'+String(i).padStart(2,'0'),a=generate(seed,'continents'),b=generate(seed,'continents'),t=check(a);
  assert.equal(t.errors.length,0,seed+': '+t.errors.join(','));
  assert.equal(digest(a),digest(b),seed); hashes.add(digest(a));
  assert.ok(t.land/(W*H)>.12&&t.land/(W*H)<.65,seed+' land share');
  assert.ok(t.continents>=2,seed+' continents '+t.continents);
  assert.ok(t.islands>=3,seed+' islands '+t.islands);
 }
 assert.equal(hashes.size,30);
});
test('30 archipelago seeds have many distinct islands and no dominant landmass',()=>{
 const hashes=new Set();
 for(let i=1;i<=30;i++){
  const seed='ria-'+String(i).padStart(2,'0'),a=generate(seed,'archipelago'),t=check(a);
  assert.equal(t.errors.length,0,seed+': '+t.errors.join(','));
  assert.ok(t.land/(W*H)>.07&&t.land/(W*H)<.50,seed+' land share');
  assert.ok(t.islands>=8,seed+' islands '+t.islands);
  assert.ok(t.largestShare<.65,seed+' dominant mass '+t.largestShare);
  assert.equal(digest(a),digest(generate(seed,'archipelago')));hashes.add(digest(a));
  assert.notEqual(digest(a),digest(generate(seed,'continents')));
 }
 assert.equal(hashes.size,30);
});
test('validator detects emergent mountain in sea, cyclic drainage and broken flow',()=>{
 const a=generate('ria-01'),b=generate('ria-01'),c=generate('ria-01');
 a.z[a.sea.findIndex(v=>v===1)]=100;
 assert.ok(check(a).errors.some(x=>x.startsWith('mar ')));
 const k=b.sea.findIndex(v=>v===0);b.parent[k]=k;
 assert.ok(check(b).errors.some(x=>x.startsWith('drenaje ')));
 c.flow[c.sea.findIndex(v=>v===1)]++;
 assert.ok(check(c).errors.some(x=>x.startsWith('balance ')));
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
test('reject invalid seed, profile and crop bounds',()=>{
 assert.throws(()=>generate('','continents'),/seed/);
 assert.throws(()=>generate('ria-01','invalid'),/profile/);
 const a=generate('ria-01');
 for(const args of [[-1,0,2,2],[W,0,1,1],[0,0,0,1],[0,0,1,H+1]])assert.throws(()=>crop(a,...args),/crop/);
});
