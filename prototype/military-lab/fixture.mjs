// MIL-10a only: invented display coordinates and demo seconds, not domain rules.
export const W=1000,H=600;
const villages=[['A','Costa',180,190,420,24,'#376da5'],['B','Este',810,180,360,18,'#ae6256'],['C','Oeste',180,470,280,20,'#628b55'],['D','Interior',780,470,510,18,'#967caa']];
export function makeFixture(){
 const communities=villages.map(([id,name,x,y,population,count,color])=>({id,name,x,y,population,count,color}));
 const units=communities.flatMap(c=>Array.from({length:c.count},(_,i)=>({id:`${c.id}-${i+1}`,group:c.id,x:c.x+55+(i%6)*12,y:c.y+24+Math.floor(i/6)*12,health:95-i%8,rest:75+i%15,food:80+i%10,morale:65+i%20,target:null})));
 return {version:'MIL-10a-fixture-1',t:0,seq:0,communities,units,orders:[],events:[]};
}
export function select(s,id,group=false){const u=s.units.find(v=>v.id===id);return !u||u.group!=='A'?[]:group?s.units.filter(v=>v.group===u.group).map(v=>v.id):[id]}
export function issueMove(s,ids,x,y){
 if(!Number.isSafeInteger(s.t+5)||!Number.isSafeInteger(s.seq+1))return s;
 if(!Array.isArray(ids)||!ids.length||ids.length>s.units.length)return s;
 const selected=new Set(ids);
 if(selected.size!==ids.length||selected.has(undefined)||!ids.every(id=>s.units.some(u=>u.id===id&&u.group==='A'))||!Number.isInteger(x)||!Number.isInteger(y)||x<0||x>W||y<100||y>H)return s;
 const seq=s.seq+1,orders=s.orders.filter(o=>!ids.includes(o.id)).concat(ids.map(id=>({id,x,y,due:s.t+5,seq})));return {...s,seq,orders,events:[...s.events,{t:s.t,text:`Orden ${seq}: ${ids.length} fichas; entrega en t=${s.t+5}`}].slice(-30)};
}
export function advance(s,n){
 if(!Number.isSafeInteger(n)||n<=0||n>3600||!Number.isSafeInteger(s.t+n))return s;
 for(let k=0;k<n;k++){
  const t=s.t+1,events=[...s.events];
  const units=s.units.map(u=>{const order=s.orders.find(o=>o.id===u.id&&o.due===t);if(order){events.push({t,text:`${u.id}: orden ${order.seq} recibida`});return {...u,target:{x:order.x,y:order.y}}}if(!u.target)return u;const dx=u.target.x-u.x,dy=u.target.y-u.y,d=Math.hypot(dx,dy);if(d<=3){events.push({t,text:`${u.id}: llegada visual`});return {...u,x:u.target.x,y:u.target.y,target:null}}return {...u,x:u.x+3*dx/d,y:u.y+3*dy/d};});
  s={...s,t,units,orders:s.orders.filter(o=>o.due>t),events:events.slice(-30)};
 }return s;
}
export function camera(z,x,y){z=Math.max(1,Math.min(4,z));const w=W/z,h=H/z;return [Math.max(0,Math.min(W-w,x-w/2)),Math.max(0,Math.min(H-h,y-h/2)),w,h]}
