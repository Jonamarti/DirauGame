import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('./index.html',import.meta.url),'utf8');
const start=html.indexOf('<script>')+'<script>'.length;
const end=html.indexOf('const $=id=>',start);
assert.ok(start>8&&end>start,'missing isolated generator');
const {generate,generateTerrain,check,digest,crop,channelModel,routeLakes,W,H,N,DRY}=Function(html.slice(start,end)+'\n;return {generate,generateTerrain,check,digest,crop,channelModel,routeLakes,W,H,N,DRY}')();
test('30 continental seeds: deterministic geography, separate continents and small islands',()=>{
 const hashes=new Set();
 for(let i=1;i<=30;i++){
  const seed='ria-'+String(i).padStart(2,'0'),a=generate(seed,'continents'),b=generate(seed,'continents'),t=check(a);
  assert.equal(t.errors.length,0,seed+': '+t.errors.join(','));
  assert.equal(t.raise,0,seed+' unresolved inundation');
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
  assert.equal(t.raise,0,seed+' unresolved inundation');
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
test('four comarca crops exactly reconstruct all thirteen canonical layers',()=>{
 const a=generate('ria-02'),full=crop(a,0,0,W,H),w=W/2,h=H/2;
 assert.equal(full.length,13);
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

test('raw DEM preserved; lakes have level surfaces and unique exits; visible channels connect to sea',()=>{
 const raw=generateTerrain('ria-02'),a=generate('ria-02'),t=check(a);
 assert.deepEqual(a.z,raw.z);assert.deepEqual(a.sea,raw.sea);assert.deepEqual(a.majorLake,raw.lake);
 assert.ok(t.lakeCount>0&&t.mouths>0&&t.cut>=0);
 const exits=new Map();let uphill=0;
 for(let i=0;i<N;i++){const j=a.parent[i];if(a.lake[i]&&a.lakeId[j]!==a.lakeId[i])exits.set(a.lakeId[i],(exits.get(a.lakeId[i])??0)+1);
  if(a.river[i]||a.lake[i]){assert.notEqual(a.surface[j],DRY);if(a.surface[i]<a.surface[j])uphill++;}
 }
 assert.equal(uphill,0);assert.equal(exits.size,t.lakeCount+t.pondCount);assert.ok([...exits.values()].every(n=>n===1));
});
test('synthetic two tributaries: 100 and 80 m meet at raw 120 m, cut to water level 80; sea is zero',()=>{
 const sea=new Uint8Array(N).fill(1),lake=new Uint8Array(N),fill=new Int32Array(N),z=new Int32Array(N).fill(-10),parent=new Int32Array(N).fill(-1),flow=new Int32Array(N),out=1000,j=out+W,a=j+W-1,b=j+W+1;
 for(const [i,h,p,f] of [[j,120,out,601],[a,100,j,300],[b,80,j,300]]){sea[i]=0;z[i]=h;parent[i]=p;flow[i]=f;}
 const t=channelModel({sea,lake,fill,z,parent,flow},[out,j,a,b]);
 assert.equal(t.surface[j],80);assert.equal(t.bed[j],79);assert.equal(t.surface[a],100);assert.equal(t.surface[b],80);assert.equal(t.surface[out],0);assert.equal(z[j],120);
});
test('synthetic lake spill under downstream river floor: report inundation rather than change the raw DEM',()=>{
 const sea=new Uint8Array(N).fill(1),lake=new Uint8Array(N),fill=new Int32Array(N),z=new Int32Array(N).fill(-10),parent=new Int32Array(N).fill(-1),flow=new Int32Array(N),out=2000,l=out+W,a=l+W;
 for(const [i,h,p,f] of [[l,30,out,300],[a,20,l,260]]){sea[i]=0;z[i]=h;parent[i]=p;flow[i]=f;}
 lake[l]=1;fill[l]=50;const t=channelModel({sea,lake,fill,z,parent,flow},[out,l,a]);
 assert.equal(t.surface[l],50);assert.equal(t.surface[a],50);assert.equal(t.bed[a],20);assert.equal(z[a],20);
});
test('negative controls: uphill water, invalid bed, missing channel, altered local flow, invalid lake level',()=>{
 const a=generate('ria-02'),i=a.river.findIndex((v,i)=>v&&a.river[a.parent[i]]),j=a.parent[i],old=a.surface[j];
 assert.ok(i>=0);a.surface[j]=a.surface[i]+1;assert.ok(check(a).errors.some(x=>x.startsWith('water grade ')));a.surface[j]=old;
 const oldBed=a.bed[i];a.bed[i]=a.surface[i];assert.ok(check(a).errors.some(x=>x.startsWith('channel bed ')));a.bed[i]=oldBed;
 a.river[j]=0;assert.ok(check(a).errors.some(x=>x.startsWith('dry water ')||x.startsWith('missing channel ')));a.river[j]=1;
 a.flow[i]++;assert.ok(check(a).errors.some(x=>x.startsWith('local balance ')));a.flow[i]--;
 const l=a.lake.findIndex(v=>v);a.surface[l]++;assert.ok(check(a).errors.some(x=>x.startsWith('lake water ')));a.surface[l]--;
 assert.equal(check(a).errors.length,0);
});
