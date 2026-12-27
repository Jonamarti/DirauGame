// Independent arithmetic/order checker for static MIL-01a vectors only; no scheduler.
import {readFileSync} from 'node:fs';
function verify(v){
 let count=0;
 const DAY=86400,MIN=-100000,MAX=9999,LOT=2678400;
 const int=x=>Number.isSafeInteger(x)&&!Object.is(x,-0);
 const leap=y=>y%4===0&&(y%100!==0||y%400===0);
 const ml=(y,m)=>[31,leap(y)?29:28,31,30,31,30,31,31,30,31,30,31][m-1];
 const valid=c=>Array.isArray(c)&&c.length===6&&c.every(int)&&c[0]>=MIN&&c[0]<=MAX&&c[1]>=1&&c[1]<=12&&c[2]>=1&&c[2]<=ml(c[0],c[1])&&c[3]>=0&&c[3]<24&&c[4]>=0&&c[4]<60&&c[5]>=0&&c[5]<60;
 const by=y=>365*y+Math.floor((y+3)/4)-Math.floor((y+99)/100)+Math.floor((y+399)/400);
 const absolute=c=>{if(!valid(c))throw Error("invalid civil");const [y,m,d,h,mi,s]=c;let days=by(y)+d-1;for(let i=1;i<m;i++)days+=ml(y,i);return days*DAY+h*3600+mi*60+s};
 const last=absolute([MAX,12,31,23,59,59]);
 function civil(epoch,t){if(!valid(epoch)||!int(t)||t<0||t>last-absolute(epoch))throw Error("invalid instant");let a=absolute(epoch)+t,day=Math.floor(a/DAY),sec=a-day*DAY,lo=MIN,hi=MAX+1;while(lo+1<hi){const mid=Math.floor((lo+hi)/2);if(by(mid)<=day)lo=mid;else hi=mid}let d=day-by(lo),m=1;while(d>=ml(lo,m)){d-=ml(lo,m);m++}return [lo,m,d+1,Math.floor(sec/3600),Math.floor(sec%3600/60),sec%60]}
 function closes(epoch,from,to){let [y,m]=civil(epoch,from),out=[];civil(epoch,to);if(to<from)throw Error("reverse");while(true){const ny=m===12?y+1:y,nm=m===12?1:m+1;if(ny>MAX)break;const at=absolute([ny,nm,1,0,0,0])-absolute(epoch);if(at>to)break;out.push({at,year:y,month:m});y=ny;m=nm}return out}
 const same=(id,actual,expected)=>{if(JSON.stringify(actual)!==JSON.stringify(expected))throw Error(id+": expected "+JSON.stringify(expected)+" observed "+JSON.stringify(actual));count++};
 const phases=[10,20,30,40,50,60];
 const asc=(a,b)=>a<b?-1:a>b?1:0;
 const validEvent=e=>int(e.at)&&e.at>=0&&phases.includes(e.phase)&&int(e.sequence)&&e.sequence>=0&&typeof e.id==="string"&&/^[a-z][a-z0-9-]{0,63}$/.test(e.id);
 function ordered(events){const ids=new Set(),commands=new Set();for(const e of events){if(!validEvent(e)||ids.has(e.id))return null;ids.add(e.id);const k=e.at+":"+e.sequence;if(e.phase===40){if(commands.has(k))return null;commands.add(k)}}return [...events].sort((a,b)=>asc(a.at,b.at)||asc(a.phase,b.phase)||asc(a.sequence,b.sequence)||asc(a.id,b.id))}
 for(const c of v.calendar){const actual=civil(c.epoch,c.at);same(c.id,actual,c.expected);same(c.id+"-display",actual[0]>0?actual[0]+" d.C.":(1-actual[0])+" a.C.",c.displayYear)}
 for(const c of v.closures)same("close-"+c.id,closes(c.epoch,c.from,c.to),c.expected);
 for(const c of v.legacy){same(c.id,civil(c.epoch,c.stride*c.index),c.expected);same(c.id+"-boundary",closes(c.epoch,0,c.stride*c.index)[0].at,c.boundary);same(c.id+"-bucket",Math.ceil(c.boundary/c.stride),c.bucket)}
 for(const c of v.invalidCivil)same("invalid-civil-"+JSON.stringify(c),valid(c),false);
 for(const c of v.advances){const ok=valid(c.epoch)&&int(c.now)&&c.now>=0&&int(c.delta)&&c.delta>=0&&c.delta<=LOT&&int(c.now+c.delta)&&c.now+c.delta<=last-absolute(c.epoch);same("advance-"+c.id,ok,c.expected)}
 same("negative-zero",int(-0),false);same("nan",int(NaN),false);
 for(const c of v.queue){const q=ordered(c.events);same("queue-"+c.id,q?.map(e=>e.id)??null,c.expected);if(q&&"dueBefore" in c){same("due-59",q.filter(e=>e.at<=59).map(e=>e.id),c.dueBefore);same("due-60",q.filter(e=>e.at<=60).map(e=>e.id),c.dueAt60)}}
 for(const c of v.schedule){same("schedule-"+c.id,c.at>c.now||(c.at===c.now&&c.phase!==null&&c.target>c.phase),c.expected)}
 return count;
}
const vectors=JSON.parse(readFileSync(new URL('./military-clock-vectors.json',import.meta.url),'utf8'));
const n=verify(vectors);
const mutations=[['calendar-expected',a=>a.calendar[0].expected[5]=58],['closure-expected',a=>a.closures[1].expected=[]],['order-expected',a=>a.queue[0].expected.reverse()],['overflow-expected',a=>a.advances.find(x=>x.id==='overflow').expected=true]];
for(const [id,mutate] of mutations){const copy=JSON.parse(JSON.stringify(vectors));mutate(copy);let caught=false;try{verify(copy)}catch(e){caught=true;console.log('DETECTED '+id+': '+e.message)}if(!caught)throw Error('negative control escaped: '+id)}
console.log('MIL-01a static vectors: '+n+'/'+n+' assertions; '+mutations.length+'/'+mutations.length+' negative controls detected');
