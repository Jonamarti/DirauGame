// Independent arithmetic and reference checks for static MIL-02a vectors only.
import {readFileSync} from 'node:fs';
function verify(v){
 let count=0;
 const same=(id,actual,expected)=>{if(JSON.stringify(actual)!==JSON.stringify(expected))throw Error(id+": expected "+JSON.stringify(expected)+" observed "+JSON.stringify(actual));count++};
 const int=n=>Number.isSafeInteger(n)&&!Object.is(n,-0);
 const max=BigInt(Number.MAX_SAFE_INTEGER);
 const g=(a,b)=>{while(b){[a,b]=[b,a%b]}return a};
 const rat=(a,b)=>{const d=g(a,b);return [String(a/d),String(b/d)]};
 const ceil=(a,b)=>(a+b-1n)/b;
 const w=v.world;
 function anchor(c){
  const f=w.frames.find(f=>f.id===c.frame);
  if(!f||!int(c.x)||!int(c.y)||c.x<0||c.y<0||c.x>=f.widthMm||c.y>=f.heightMm)return null;
  const x=f.originXmm+c.x,y=f.originYmm+c.y;
  if(!int(x)||!int(y))return null;
  const cells=w.cells.filter(q=>x>=q.minXmm&&x<q.maxXmm&&y>=q.minYmm&&y<q.maxYmm);
  return cells.length===1?{x,y,cell:cells[0].id}:null;
 }
 function path(c){
  const out=status=>({status});
  if(c.world!==w.id||c.geometry!==w.geometry||!w.nodes.includes(c.start)||!w.nodes.includes(c.end))return out("invalid-reference");
  let cur=c.start,len=0;
  for(const id of c.legs){
   const l=w.legs.find(x=>x.id===id);
   if(!l||!int(l.lengthMm)||l.lengthMm<=0||!int(len+l.lengthMm))return out("invalid-reference");
   if(l.from!==cur)return out("disconnected");
   if(!c.modes.includes(l.mode))return out("mode-denied");
   if(l.physical!=="allowed")return out("physical-denied");
   if(l.access!=="allowed")return out(l.access==="denied"?"access-denied":"access-unresolved");
   cur=l.to;len+=l.lengthMm;
  }
  return cur===c.end?{status:"eligible",lengthMm:len}:out("disconnected");
 }
 function measure(c){
  if(!c.segments.length||!c.segments.every(n=>int(n)&&n>0)||!c.speed.every(n=>int(n)&&n>0)||!int(c.seconds)||c.seconds<0)return null;
  const total=c.segments.reduce((s,n)=>s+BigInt(n),0n);
  const [p,q]=c.speed.map(BigInt);
  const due=ceil(total*q,p);
  if(total>max||due>max)return null;
  const raw=p*BigInt(c.seconds),end=total*q,used=raw>end?end:raw;
  const arrived=used===end;
  let segment=null,local=null;
  if(!arrived){let prior=0n;for(let i=0;i<c.segments.length;i++){const next=prior+BigInt(c.segments[i])*q;if(used<next){segment=i;local=rat(used-prior,q);break}prior=next}}
  return {offset:rat(used,q),due:Number(due),segment,local,arrived};
 }
 function contact(c){if(!c.fraction.every(x=>typeof x==="string"&&/^(0|[1-9][0-9]*)$/.test(x)))return null;const [p,q]=c.fraction.map(BigInt);if(q===0n)return null;const n=ceil(p,q);return n<=max?Number(n):null}
 for(const c of v.anchors)same("anchor-"+c.id,anchor(c),c.expected);
 for(const c of v.paths)same("path-"+c.id,path(c),c.expected);
 for(const c of v.measure)same("measure-"+c.id,measure(c),c.expected);
 for(const c of v.conversions){const n="mm" in c?c.mm:c.seconds,unit="mm" in c?1000:86400;same("convert-"+c.id,int(n)&&n>0&&n%unit===0?n/unit:null,c.expected)}
 for(const c of v.contacts)same("contact-time-"+c.id,contact(c),c.expected);
 return count;
}
const vectors=JSON.parse(readFileSync(new URL('./military-space-vectors.json',import.meta.url),'utf8'));
const n=verify(vectors);
const mutations=[["seam",a=>a.anchors.find(x=>x.id==="at-seam").expected.cell="a"],
["permission",a=>a.paths.find(x=>x.id==="unresolved").expected={status:"eligible",lengthMm:250000}],
["rounded-segments",a=>a.measure.find(x=>x.id==="fractional-internal-segments").expected.due=4],
["premature-arrival",a=>a.measure.find(x=>x.id==="600m-before").expected.arrived=true],
["early-contact",a=>a.contacts.find(x=>x.id==="fraction").expected=59],
["lossy-adapter",a=>a.conversions.find(x=>x.id==="days-fraction").expected=1]];
for(const [id,mutate] of mutations){const copy=JSON.parse(JSON.stringify(vectors));mutate(copy);let caught=false;try{verify(copy)}catch(e){caught=true;console.log('DETECTED '+id+': '+e.message)}if(!caught)throw Error('negative control escaped: '+id)}
console.log('MIL-02a static vectors: '+n+'/'+n+' assertions; '+mutations.length+'/'+mutations.length+' negative controls detected');
