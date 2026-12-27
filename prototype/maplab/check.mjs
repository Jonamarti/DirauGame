import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('./index.html',import.meta.url),'utf8');
const start=html.indexOf('<script>')+'<script>'.length;
const end=html.indexOf('const $=id=>',start);
assert.ok(start>8&&end>start,'missing isolated generator');
const {generate,generateTerrain,generatePhysical,check,checkClimate,climateModel,classifyClimate,digest,crop,channelModel,routeLakes,W,H,N,DRY,BIOMES,CLIMATE_LAYERS,seasonalModel,checkSeasonal,seasonalDigest,cropSeason,snowCycle,seasonInputs,splitAnnual,generateAnnual,lakeLevel,reservoirStep,storageModel,checkStorage,storageDigest,cropStorage}=Function(html.slice(start,end)+'\n;return {generate,generateTerrain,generatePhysical,check,checkClimate,climateModel,classifyClimate,digest,crop,channelModel,routeLakes,W,H,N,DRY,BIOMES,CLIMATE_LAYERS,seasonalModel,checkSeasonal,seasonalDigest,cropSeason,snowCycle,seasonInputs,splitAnnual,generateAnnual,lakeLevel,reservoirStep,storageModel,checkStorage,storageDigest,cropStorage}')();
// Frozen physical fingerprints from main 18ce8647f2ff60ea0512ca75609f3b789724f50a (v0.3.1).
const physicalV031={"continents":["a4fcbf02","4a1f4c7b","4e0cecc6","d8a7699c","c4fe25a9","d3637954","7fc0b798","f68cc8fb","9a22421a","7a66bbde","9cc84b5c","2f037889","69544519","ee446c1a","2b55e8d1","8b2efa54","8a523eea","40e3d91d","3257e345","f218789f","4dd4c750","1928f54e","85861db7","fbadfb00","f99a657f","242ebd4c","1a9818d2","6825ab85","deb6531c","91fa3b82"],"archipelago":["69bc00c6","db95fbcf","f24d7466","6fb014e4","90678786","f5dac353","9fd01c7a","9866e8e3","02a94fa1","aab09133","9b5af73e","a2b198cc","e33c952d","372fa415","d82ace8e","6c3b7837","670af9d8","b1848f6e","c2710c98","f323eed4","34eeadd2","079ff1ec","c9da0863","ef211e76","918ba01d","386ac87b","f5a2cc95","6be64e7d","e33229d4","265aaffb"]};
const annualV04={"continents":["e098cce4","66a8ceb5","078f2064","574c559f","0e504f24","df17b7e3","6015686d","8a823dc4","e5681d01","842c05cb","546241cd","52f27b7c","73f393c5","3ee172d6","82575553","396b45a9","8ec528ba","91364c57","d547e352","d34f1d68","35bef089","a5744840","3e9cab08","dd3befc7","bc72c059","3a03df03","13bddd52","2f0d7d47","906d43f2","f9bf209e"],"archipelago":["5cfe3f4f","60dc27b5","f5075122","1aca8630","3c5b9795","40f68a19","b37cf140","033319a4","a87ca64c","1fb16a16","c38adcbb","9032d919","fa513446","1b7fe66e","9ef5e255","936877ec","83f328e0","b358cf2f","3627a4a8","cfd8efcc","d55dac9e","af6976d0","e2b8d30d","57e71f78","f2ab9076","3ef55d3b","2acf1ad3","dbd001e7","157eae90","2d37ebdb"]};
function physicalDigest(m){let h=2166136261;for(const k of ['z','sea','lake','fill','parent','rank','flow','lakeId','river','surface','bed','majorLake','visible'])for(const v of m[k])h=Math.imul(h^v,16777619);return (h>>>0).toString(16).padStart(8,'0')}
test('30 continental seeds: deterministic geography, separate continents and small islands',()=>{
 const hashes=new Set();
 for(let i=1;i<=30;i++){
  const seed='ria-'+String(i).padStart(2,'0'),a=generate(seed,'continents'),b=generate(seed,'continents'),t=check(a);
  assert.equal(t.errors.length,0,seed+': '+t.errors.join(','));
  assert.equal(t.raise,0,seed+' unresolved inundation');
  assert.equal(physicalDigest(a),physicalV031[a.profile][i-1],seed+' physical regression');
  assert.equal(digest(a),annualV04[a.profile][i-1],seed+' annual regression');
  assert.equal(t.seasonal.errors.length,0);
  assert.equal(t.storage.errors.length,0);
  assert.equal(digest(a),digest(b),seed);assert.equal(seasonalDigest(a),seasonalDigest(b),seed); assert.equal(storageDigest(a),storageDigest(b));hashes.add(seasonalDigest(a));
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
  assert.equal(digest(a),annualV04[a.profile][i-1],seed+' annual regression');
  assert.equal(t.seasonal.errors.length,0);
  assert.equal(t.storage.errors.length,0);
  assert.ok(t.land/(W*H)>.07&&t.land/(W*H)<.50,seed+' land share');
  assert.ok(t.islands>=8,seed+' islands '+t.islands);
  assert.ok(t.largestShare<.65,seed+' dominant mass '+t.largestShare);
  const b=generate(seed,'archipelago');assert.equal(digest(a),digest(b));assert.equal(seasonalDigest(a),seasonalDigest(b));assert.equal(storageDigest(a),storageDigest(b));hashes.add(seasonalDigest(a));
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

test('seasonal snow cycle preserves water, supports carry-in and positive accumulation',()=>{
 const cold=snowCycle([-100,-50,-20,-100],[100,100,100,100]);assert.equal(cold.initial,0);assert.deepEqual(cold.snowpack,[100,200,300,400]);assert.deepEqual(cold.melt,[0,0,0,0]);
 const north=snowCycle([-50,50,150,50],[100,100,100,100]);assert.deepEqual(north.snowpack,[100,0,0,0]);assert.deepEqual(north.melt,[0,100,0,0]);
 const south=snowCycle([150,50,-50,-30],[100,100,100,100]);assert.equal(south.initial,200);assert.equal(south.snowpack[3],200);assert.equal(south.melt[0],200);
 assert.deepEqual(splitAnnual(7,[1,1,1,1]),[2,2,2,1]);assert.deepEqual(splitAnnual(0,[1,1,1,1]),[0,0,0,0]);
});
test('hemispheres reverse temperature extrema; annual input sums remain exact',()=>{
 const m={temperature:new Int16Array(N).fill(100),rain:new Uint16Array(N).fill(1001),pet:new Uint16Array(N).fill(701),sea:new Uint8Array(N),z:new Int32Array(N)};
 const a=seasonInputs(m,20*W+100),b=seasonInputs(m,(H-1-20)*W+100);
 assert.equal(a.temps[0],b.temps[2]);assert.equal(a.temps[2],b.temps[0]);assert.ok(a.temps[2]>a.temps[0]);assert.ok(b.temps[2]<b.temps[0]);
 for(const q of [a,b]){assert.equal(q.temps.reduce((x,y)=>x+y),400);assert.equal(q.rain.reduce((x,y)=>x+y),1001);assert.equal(q.pet.reduce((x,y)=>x+y),701);}
});
test('all four seasons conserve precipitation, melt carryover and coastal discharge',()=>{
 const m=generate('ria-02'),v=checkSeasonal(m);assert.deepEqual(v.errors,[]);
 let annualRain=0,annualLoss=0;for(const q of v.summary){assert.equal(q.totalRain,q.totalET+q.lakeET+q.seaOut+q.snowChange);annualRain+=q.totalRain;annualLoss+=q.totalET+q.lakeET+q.seaOut+q.snowChange;}
 assert.equal(annualRain,annualLoss);assert.ok(v.summary.some(q=>q.snowCells>0));assert.ok(v.summary.some(q=>q.meltTotal>0));assert.ok(new Set(v.summary.map(q=>q.seaOut)).size>1);
});
test('seasonal negative controls reject wrong rain, snow, lake and flow',()=>{
 const m=generate('ria-02'),q=m.seasons[0],i=m.sea.findIndex(v=>!v),l=m.lake.findIndex(v=>v);
 q.rain[i]++;assert.ok(checkSeasonal(m).errors.some(x=>x.startsWith('season annual inputs ')));q.rain[i]--;
 q.snowpack[i]++;assert.ok(checkSeasonal(m).errors.some(x=>x.startsWith('season snow ')));q.snowpack[i]--;
 q.discharge[i]++;assert.ok(checkSeasonal(m).errors.some(x=>x.startsWith('season flow ')));q.discharge[i]--;
 q.lakeBalance[l]++;assert.ok(checkSeasonal(m).errors.some(x=>x.startsWith('season lake ')));q.lakeBalance[l]--;
 assert.deepEqual(checkSeasonal(m).errors,[]);
});
test('seasonal crop continuity for 4 quarters and all eleven layers',()=>{
 const m=generate('ria-02'),w=W/2,h=H/2,hash=seasonalDigest(m);
 for(let k=0;k<4;k++){
  const full=cropSeason(m,k,0,0,W,H);assert.equal(full.length,11);
  const patches=[cropSeason(m,k,0,0,w,h),cropSeason(m,k,w,0,w,h),cropSeason(m,k,0,h,w,h),cropSeason(m,k,w,h,w,h)];
  for(let l=0;l<full.length;l++)for(let y=0;y<H;y++)for(let x=0;x<W;x++){let p=(y>=h?2:0)+(x>=w?1:0);assert.equal(full[l][y][x],patches[p][l][y%h][x%w]);}
 }
 assert.equal(seasonalDigest(m),hash);assert.throws(()=>cropSeason(m,4,0,0,1,1),/season crop/);
});

test('lake geometry: volume sets common surface, partial wet area and capacity',()=>{
 const g={floors:[0,1000,3000],cells:[0,1,2],spill:4000,capacity:8000};
 assert.equal(lakeLevel(g,0),0);assert.equal(lakeLevel(g,500),500);assert.equal(lakeLevel(g,2000),1500);assert.equal(lakeLevel(g,8000),4000);
 const a=reservoirStep(g,0,500,[100,100,100]);assert.equal(a.after,400);assert.equal(a.evaporation,100);assert.equal(a.overflow,0);
 const b=reservoirStep(g,400,0,[1000,1000,1000]);assert.equal(b.after,0);assert.equal(b.evaporation,400);
 const c=reservoirStep(g,7500,2000,[100,100,100]);assert.equal(c.after,8000);assert.equal(c.overflow,1200);assert.equal(c.evaporation,300);
 assert.throws(()=>reservoirStep(g,8001,0,[0,0,0]),/reservoir input/);
 assert.throws(()=>reservoirStep(g,0,-1,[0,0,0]),/reservoir input/);
 assert.throws(()=>reservoirStep(g,0,1,[0,-1,0]),/reservoir input/);
});
test('stored lake water is carried between seasons, and only overflow reaches the sea',()=>{
 const i=W+10,o=i-1,up=i+1,N0=N;
 const m={z:new Int32Array(N0),fill:new Int32Array(N0),sea:new Uint8Array(N0).fill(1),lake:new Uint8Array(N0),lakeId:new Int32Array(N0).fill(-1),parent:new Int32Array(N0).fill(-1),rank:new Int32Array(N0),seasons:[]};
 m.sea[i]=m.sea[up]=0;m.lake[i]=1;m.lakeId[i]=0;m.fill[i]=1;m.parent[i]=o;m.parent[up]=i;
 const order=Array.from({length:N0},(_,k)=>k).filter(k=>k!==i&&k!==up).concat([i,up]);order.forEach((v,k)=>m.rank[v]=k);
 for(let k=0;k<4;k++){const q={rain:new Uint16Array(N0),snowfall:new Uint16Array(N0),melt:new Uint32Array(N0),pet:new Uint16Array(N0),runoff:new Uint32Array(N0),actualET:new Uint32Array(N0)};q.rain[up]=q.runoff[up]=[600,700,0,0][k];q.pet[i]=[0,0,400,1200][k];m.seasons.push(q);}
 Object.assign(m,storageModel(m));assert.deepEqual(m.storage.map(q=>q.records[0].after),[600,1000,600,0]);assert.deepEqual(m.storage.map(q=>q.flow[o]),[0,300,0,0]);assert.equal(m.hydroperiod[i],3);
 assert.deepEqual(checkStorage(m).errors,[]);
});
test('storage model preserves v0.5 forcing and conserves water for every season',()=>{
 const m=generate('ria-02'),v=checkStorage(m);assert.deepEqual(v.errors,[]);
 assert.ok(v.summary.some(q=>q.stored>0));assert.ok(v.summary.some(q=>q.wetCells>0));
 assert.ok(v.summary.some(q=>q.wetCells< m.lake.reduce((a,b)=>a+b,0)));
 for(const q of v.summary)assert.equal(q.rain+q.initial,q.landET+q.lakeET+q.seaOut+q.snowChange+q.stored);
 const old=generateAnnual('ria-02');Object.assign(old,seasonalModel(old));assert.equal(digest(m),digest(old));assert.equal(seasonalDigest(m),seasonalDigest(old));
 assert.equal(storageDigest(m),storageDigest(generate('ria-02')));
});
test('storage negative controls and crop continuity',()=>{
 const m=generate('ria-01'),q=m.storage[0],r=q.records.find(x=>x.after>0);assert.ok(r);
 r.after++;assert.ok(checkStorage(m).errors.some(x=>x.startsWith('storage balance ')));r.after--;
 const i=q.depth.findIndex(x=>x>0);q.depth[i]+=1;assert.ok(checkStorage(m).errors.some(x=>x.startsWith('storage depth ')));q.depth[i]-=1;
 q.flow[r.root]++;assert.ok(checkStorage(m).errors.some(x=>x.startsWith('storage flow ')));q.flow[r.root]--;
 m.hydroperiod[i]++;assert.ok(checkStorage(m).errors.some(x=>x.startsWith('storage hydroperiod ')));m.hydroperiod[i]--;
 assert.deepEqual(checkStorage(m).errors,[]);
 const w=W/2,h=H/2;for(let k=0;k<4;k++){const full=cropStorage(m,k,0,0,W,H),parts=[cropStorage(m,k,0,0,w,h),cropStorage(m,k,w,0,w,h),cropStorage(m,k,0,h,w,h),cropStorage(m,k,w,h,w,h)];assert.equal(full.length,3);for(let l=0;l<3;l++)for(let y=0;y<H;y++)for(let x=0;x<W;x++)assert.equal(full[l][y][x],parts[(y>=h?2:0)+(x>=w?1:0)][l][y%h][x%w]);}
 assert.throws(()=>cropStorage(m,4,0,0,1,1),/storage crop/);
});
