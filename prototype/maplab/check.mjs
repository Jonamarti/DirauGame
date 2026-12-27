import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('./index.html',import.meta.url),'utf8');
const start=html.indexOf('<script>')+'<script>'.length;
const end=html.indexOf('const $=id=>',start);
assert.ok(start>8&&end>start,'missing isolated generator');
const {generate,generateTerrain,generatePhysical,check,checkClimate,climateModel,classifyClimate,digest,crop,channelModel,routeLakes,W,H,N,DRY,BIOMES,CLIMATE_LAYERS}=Function(html.slice(start,end)+'\n;return {generate,generateTerrain,generatePhysical,check,checkClimate,climateModel,classifyClimate,digest,crop,channelModel,routeLakes,W,H,N,DRY,BIOMES,CLIMATE_LAYERS}')();
// Frozen physical fingerprints from main 18ce8647f2ff60ea0512ca75609f3b789724f50a (v0.3.1).
const physicalV031={"continents":["a4fcbf02","4a1f4c7b","4e0cecc6","d8a7699c","c4fe25a9","d3637954","7fc0b798","f68cc8fb","9a22421a","7a66bbde","9cc84b5c","2f037889","69544519","ee446c1a","2b55e8d1","8b2efa54","8a523eea","40e3d91d","3257e345","f218789f","4dd4c750","1928f54e","85861db7","fbadfb00","f99a657f","242ebd4c","1a9818d2","6825ab85","deb6531c","91fa3b82"],"archipelago":["69bc00c6","db95fbcf","f24d7466","6fb014e4","90678786","f5dac353","9fd01c7a","9866e8e3","02a94fa1","aab09133","9b5af73e","a2b198cc","e33c952d","372fa415","d82ace8e","6c3b7837","670af9d8","b1848f6e","c2710c98","f323eed4","34eeadd2","079ff1ec","c9da0863","ef211e76","918ba01d","386ac87b","f5a2cc95","6be64e7d","e33229d4","265aaffb"]};
function physicalDigest(m){let h=2166136261;for(const k of ['z','sea','lake','fill','parent','rank','flow','lakeId','river','surface','bed','majorLake','visible'])for(const v of m[k])h=Math.imul(h^v,16777619);return (h>>>0).toString(16).padStart(8,'0')}
test('30 continental seeds: deterministic geography, separate continents and small islands',()=>{
 const hashes=new Set();
 for(let i=1;i<=30;i++){
  const seed='ria-'+String(i).padStart(2,'0'),a=generate(seed,'continents'),b=generate(seed,'continents'),t=check(a);
  assert.equal(t.errors.length,0,seed+': '+t.errors.join(','));
  assert.equal(t.raise,0,seed+' unresolved inundation');
  assert.equal(physicalDigest(a),physicalV031[a.profile][i-1],seed+' physical regression');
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
  assert.equal(physicalDigest(a),physicalV031[a.profile][i-1],seed+' physical regression');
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
test('four comarca crops exactly reconstruct all twenty canonical layers',()=>{
 const a=generate('ria-02'),full=crop(a,0,0,W,H),w=W/2,h=H/2;
 assert.equal(full.length,20);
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

test('physical layers are unchanged by climate and climate has varied land classes',()=>{
 const a=generate('ria-02'),b=generatePhysical('ria-02');
 for(const k of ['z','sea','lake','fill','parent','rank','flow','lakeId','river','surface','bed','majorLake','visible'])assert.deepEqual(a[k],b[k],k);
 const t=checkClimate(a);assert.deepEqual(t.errors,[]);
 assert.equal(t.seaOut,t.totalRunoff+t.lakeNet);
 assert.ok(t.counts.slice(2).filter(n=>n>0).length>=4);
 assert.ok(a.runoff.some(n=>n===0)&&a.runoff.some(n=>n>0));
 assert.ok(a.lakeBalance.some(n=>n<0)); // ria-02 has deficits; positive balance tested independently below.
});
test('climate classification: hot dry, warm wet, cold and temperate boundaries',()=>{
 assert.equal(classifyClimate(25,100,1500),4);
 assert.equal(classifyClimate(25,1800,1500),10);
 assert.equal(classifyClimate(-5,1200,300),2);
 assert.equal(classifyClimate(0,400,300),3);
 assert.equal(classifyClimate(6,500,500),8);
 assert.equal(classifyClimate(15,1000,900),7);
});
test('synthetic mountain cools by 6.5 C/km and reduces rainfall downwind',()=>{
 const row=40,y=row*W,x=160,i=y+x,j=i+15;
 const flat={seed:'transect',profile:'continents',z:new Int32Array(N).fill(-10),sea:new Uint8Array(N).fill(1),lake:new Uint8Array(N),lakeId:new Int32Array(N).fill(-1),rank:Int32Array.from({length:N},(_,i)=>i),parent:new Int32Array(N).fill(-1)};
 for(let k=30;k<W;k++){const a=y+k;flat.z[a]=100;flat.sea[a]=0;flat.parent[a]=a-1;}
 const high={...flat,z:flat.z.slice()};high.z[i]=1100;
 const f=climateModel(flat),h=climateModel(high);
 assert.equal(f.temperature[i]-h.temperature[i],65);
 assert.ok(h.rain[i]>f.rain[i]);assert.ok(h.rain[j]<f.rain[j]);
});
test('climate validator rejects ocean forest, wrong runoff, lake balance and annual flow',()=>{
 const a=generate('ria-02'),s=a.sea.findIndex(v=>v),l=a.lake.findIndex(v=>v),i=a.sea.findIndex((v,i)=>!v&&!a.lake[i]);
 a.biome[s]=7;assert.ok(checkClimate(a).errors.some(x=>x.startsWith('marine climate ')));a.biome[s]=0;
 a.runoff[i]++;assert.ok(checkClimate(a).errors.some(x=>x.startsWith('land climate ')));a.runoff[i]--;
 a.lakeBalance[l]++;assert.ok(checkClimate(a).errors.some(x=>x.startsWith('lake ')));a.lakeBalance[l]--;
 a.discharge[i]++;assert.ok(checkClimate(a).errors.some(x=>x.startsWith('climate flow ')));a.discharge[i]--;
 assert.deepEqual(checkClimate(a).errors,[]);
});

test('isolated lake in cool wet belt spills; subtropical lake deficit cannot create outflow',()=>{
 function fixture(row){const i=row*W+160,out=i-1,rank=Int32Array.from({length:N},(_,k)=>k);
  const m={seed:'lake-balance',profile:'continents',z:new Int32Array(N).fill(-10),sea:new Uint8Array(N).fill(1),lake:new Uint8Array(N),lakeId:new Int32Array(N).fill(-1),rank,parent:new Int32Array(N).fill(-1)};
  m.sea[i]=0;m.z[i]=100;m.lake[i]=1;m.lakeId[i]=i;m.parent[i]=out;
  return {i,out,m,c:climateModel(m)};
 }
 const wet=fixture(40),dry=fixture(67);
 for(const a of [wet,dry]){const expected=a.c.rain[a.i]-a.c.pet[a.i];assert.equal(a.c.lakeBalance[a.i],expected);assert.equal(a.c.discharge[a.i],Math.max(0,expected));assert.equal(a.c.discharge[a.out],Math.max(0,expected));}
 assert.ok(wet.c.lakeBalance[wet.i]>0);assert.ok(dry.c.lakeBalance[dry.i]<0);
});
