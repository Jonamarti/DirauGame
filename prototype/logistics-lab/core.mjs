// Standalone synthetic experiment. No imports from the game or wall clock.
const copy=x=>structuredClone(x);
const freeze=x=>{for(const v of Object.values(x))if(v&&typeof v==='object')freeze(v);return Object.freeze(x);};
export const scenario=freeze({
  nodes:{coast:{label:'Costa',x:100,y:125},forest:{label:'Bosque',x:465,y:80},quarry:{label:'Cantera',x:385,y:265}},
  goods:['fish','wood','stone'],
  edges:[{id:'land',label:'Tierra',a:'coast',b:'forest',days:2,cap:50,trips:2,payload:50,bp:1000},
    {id:'sea',label:'Mar',a:'coast',b:'quarry',days:3,cap:80,trips:2,payload:50,bp:0},
    {id:'river',label:'Rio',a:'quarry',b:'forest',days:2,cap:60,trips:2,payload:50,bp:0}],
  opening:{coast:{fish:100,wood:0,stone:0},forest:{fish:0,wood:100,stone:0},quarry:{fish:0,wood:0,stone:100}},
  floor:{coast:{fish:30},forest:{wood:10},quarry:{stone:10}},
  production:{coast:{fish:60},forest:{wood:40},quarry:{stone:40}},
  needs:{coast:{wood:15,stone:20},forest:{fish:20},quarry:{fish:15}},
  orders:[['coast','forest','fish',30],['forest','coast','wood',20],['coast','quarry','fish',20],['quarry','coast','stone',30]]
});
const {nodes,goods,edges,opening,floor,production,needs}=scenario;
const nodeIds=Object.keys(nodes);
const edgeBy=id=>edges.find(e=>e.id===id);
const other=(e,n)=>e.a===n?e.b:e.a;
const zeros=()=>Object.fromEntries(goods.map(g=>[g,0]));
const nodeZeros=()=>Object.fromEntries(nodeIds.map(n=>[n,zeros()]));
const cmp=(a,b)=>a<b?-1:a>b?1:0;
const natural=n=>Number.isSafeInteger(n)&&n>=0;
const require=(ok,msg)=>{if(!ok)throw new Error(msg);};
const sum=(xs,f)=>xs.reduce((a,x)=>a+f(x),0);
const active=x=>['moving','blocked','waiting','transfer-held'].includes(x.status);
const held=x=>x.status==='held';
const terminal=x=>['arrived','returned','lost','cancelled'].includes(x.status);
export const date=day=>new Date(Date.UTC(2027,0,1)+day*86400000).toISOString().slice(0,10);
const month=day=>date(day).slice(0,7);
const key=(id,day)=>id+'/'+Math.floor(day/7);
const blank=()=>({held:0,used:0,heldTrips:0,usedTrips:0});
const pool=(s,id,day)=>s.pools[key(id,day)]??=blank();
const log=(s,kind,detail)=>s.events.push({day:s.day,kind,detail});
const findOrder=(s,id)=>s.orders.find(o=>o.id===id);
const findShip=(s,id)=>s.shipments.find(x=>x.id===id);
const committed=(s,id)=>sum(s.shipments.filter(x=>held(x)&&x.order===id),x=>x.qty);
const reserved=(s,n,g)=>sum(s.shipments.filter(x=>held(x)&&x.origin===n&&x.good===g),x=>x.qty);
const usableOrder=(s,o)=>o.period===null||o.period===month(s.day);
export function capacity(s,id,day=s.day){
  const e=edgeBy(id);require(e&&natural(day),'Invalid capacity reference');
  const p=s.pools[key(id,day)]??blank();return {...p,cap:e.cap,trips:e.trips,free:e.cap-p.held-p.used};
}
function addOrder(s,from,to,good,target,period=null){
  const id='O'+(++s.serial);s.orders.push({id,from,to,good,target,period,created:s.day,sent:0,delivered:0,returned:0});
  log(s,'order',id+' '+target+' '+good+' '+from+' > '+to);
}
function monthly(s,initial=false){
  if(!initial){for(const n of nodeIds)for(const g of goods){
    const made=production[n][g]??0;s.stock[n][g]+=made;s.produced[g]+=made;
    const demand=needs[n][g]??0,consumed=Math.min(demand,s.stock[n][g]-reserved(s,n,g));
    s.stock[n][g]-=consumed;s.consumed[g]+=consumed;s.shortage[n][g]+=demand-consumed;
  }log(s,'month','Production and consumption '+month(s.day));}
  for(const args of scenario.orders)addOrder(s,...args,month(s.day));
}
export function create(mode='recurring'){
  require(['recurring','manual'].includes(mode),'Unknown scenario');
  const s={mode,day:0,serial:0,auto:mode==='recurring',stock:copy(opening),produced:zeros(),consumed:zeros(),lost:zeros(),shortage:nodeZeros(),orders:[],shipments:[],pools:{},closed:Object.fromEntries(edges.map(e=>[e.id,false])),fleet:Object.fromEntries(edges.map(e=>[e.id,{[e.a]:2,[e.b]:2}])),cooldown:[],events:[],actions:[]};
  if(mode==='recurring')monthly(s,true);return s;
}
// Simple paths on the three-node public test graph; no hidden world or map coupling.
function path(s,from,to){
  const candidates=[];
  function walk(n,seen,legs,days){if(n===to){candidates.push({legs,days});return;}
    for(const e of edges)if(!s.closed[e.id]&&(e.a===n||e.b===n)&&!seen.includes(other(e,n)))walk(other(e,n),[...seen,other(e,n)],[...legs,e],days+e.days);
  }
  walk(from,[from],[],0);candidates.sort((a,b)=>a.days-b.days||cmp(a.legs.map(e=>e.id).join('/'),b.legs.map(e=>e.id).join('/')));return candidates[0]?.legs??[];
}
function room(s,e,from,day){
  const p=capacity(s,e.id,day);return s.closed[e.id]||s.fleet[e.id][from]===0||p.usedTrips+p.heldTrips>=e.trips?0:Math.min(p.free,e.payload);
}
function booking(s,x,e,transfer){
  const from=x.location,day=s.day+1,p=pool(s,e.id,day);
  require(x.qty>0&&x.qty<=room(s,e,from,day),'No free capacity or vehicle');
  p.held+=x.qty;p.heldTrips++;s.fleet[e.id][from]--;
  x.booking={edge:e.id,from,to:other(e,from),day};x.status=transfer?'transfer-held':'held';log(s,'reserve',x.id+' '+e.id+' '+x.qty);
}
function reserveOrder(s,o){
  if(!usableOrder(s,o))return false;
  const e=path(s,o.from,o.to)[0];if(!e)return false;
  const free=s.stock[o.from][o.good]-reserved(s,o.from,o.good)-(floor[o.from][o.good]??0);
  const qty=Math.min(o.target-o.sent-committed(s,o.id),free,room(s,e,o.from,s.day+1));if(qty<=0)return false;
  const x={id:'S'+(++s.serial),order:o.id,origin:o.from,target:o.to,good:o.good,initialQty:qty,qty,location:o.from,status:'held',returning:false,started:false,booking:null,legs:[]};
  booking(s,x,e,false);s.shipments.push(x);return true;
}
function release(s,x){
  const b=x.booking,p=pool(s,b.edge,b.day);p.held-=x.qty;p.heldTrips--;s.fleet[b.edge][b.from]++;x.booking=null;
  x.status=x.started?'waiting':'cancelled';log(s,'cancel',x.id);
}
function depart(s,x){
  const b=x.booking;if(!b||b.day>s.day)return;
  if(s.closed[b.edge]){release(s,x);return;}
  const e=edgeBy(b.edge),p=pool(s,b.edge,b.day);p.held-=x.qty;p.heldTrips--;p.used+=x.qty;p.usedTrips++;
  if(!x.started){s.stock[x.origin][x.good]-=x.qty;findOrder(s,x.order).sent+=x.qty;x.started=true;}
  x.legs.push({...b,eta:s.day+e.days,loaded:x.qty,arrived:null,loss:0});x.booking=null;x.location=null;x.status='moving';log(s,'depart',x.id+' '+b.edge+' ETA '+date(s.day+e.days));
}
function finish(s,x){
  const o=findOrder(s,x.order);x.completed=s.day;
  if(x.qty===0)x.status='lost';else{
    s.stock[x.location][x.good]+=x.qty;x.status=x.returning?'returned':'arrived';o[x.returning?'returned':'delivered']+=x.qty;
  }log(s,x.status,x.id+' '+x.qty);
}
function arrive(s,x){
  if(!['moving','blocked'].includes(x.status))return;
  const leg=x.legs.at(-1),e=edgeBy(leg.edge);if(leg.eta>s.day)return;
  if(s.closed[e.id]){if(x.status!=='blocked')log(s,'blocked',x.id+' '+e.id);x.status='blocked';return;}
  const loss=Math.floor(x.qty*e.bp/10000);s.lost[x.good]+=loss;x.qty-=loss;leg.loss=loss;leg.arrived=s.day;
  let c=s.cooldown.find(y=>y.edge===e.id&&y.at===leg.to&&y.ready===s.day+1);
  if(c)c.count++;else s.cooldown.push({edge:e.id,at:leg.to,ready:s.day+1,count:1});
  x.location=leg.to;x.status='waiting';log(s,'leg',x.id+' '+e.id+' loss '+loss);
  if(!x.qty||x.location===x.target)finish(s,x);
}
function reserveTransfer(s,x){
  if(x.status!=='waiting')return false;if(x.location===x.target){finish(s,x);return true;}
  const e=path(s,x.location,x.target)[0];if(!e||room(s,e,x.location,s.day+1)<x.qty)return false;
  booking(s,x,e,true);return true;
}
function tick(s){
  const prev=month(s.day);s.day++;
  for(const x of s.shipments)arrive(s,x);
  for(const c of s.cooldown)if(c.ready<=s.day)s.fleet[c.edge][c.at]+=c.count;
  s.cooldown=s.cooldown.filter(c=>c.ready>s.day);
  for(const x of s.shipments)depart(s,x);
  if(s.mode==='recurring'&&prev!==month(s.day))monthly(s);
  if(s.auto){
    for(const x of s.shipments)reserveTransfer(s,x);
    const candidates=s.orders.filter(o=>usableOrder(s,o)).sort((a,b)=>Number(b.good==='fish')-Number(a.good==='fish')||a.created-b.created||cmp(a.id,b.id));
    for(const o of candidates)reserveOrder(s,o);
  }
  verify(s);
}
// Pure command boundary. Rejects leave the caller's prior snapshot unchanged.
export function apply(old,raw){
  require(raw&&typeof raw==='object'&&old.actions.length<4000,'Invalid command or history limit');
  const s=copy(old);let a;switch(raw.type){
    case 'advance':require(natural(raw.days)&&raw.days>0&&raw.days<=731&&s.day+raw.days<=3653,'Advance 1..731 days; maximum 10 years');a={type:raw.type,days:raw.days};for(let i=0;i<a.days;i++)tick(s);break;
    case 'order':{const {from,to,good,quantity}=raw;require(nodeIds.includes(from)&&nodeIds.includes(to)&&from!==to&&goods.includes(good)&&natural(quantity)&&quantity>0&&quantity<=10000,'Invalid order');a={type:raw.type,from,to,good,quantity};addOrder(s,from,to,good,quantity);break;}
    case 'reserve':{const o=findOrder(s,raw.id);require(o&&reserveOrder(s,o),'Order has no available stock, path, quota or demand');a={type:raw.type,id:o.id};break;}
    case 'transfer':{const x=findShip(s,raw.id);require(x&&reserveTransfer(s,x),'Transfer not available');a={type:raw.type,id:x.id};break;}
    case 'cancel':{const x=findShip(s,raw.id);require(x?.booking,'Only an active booking can be cancelled');release(s,x);a={type:raw.type,id:x.id};break;}
    case 'return':{const x=findShip(s,raw.id);require(x&&active(x)&&!x.returning,'Return requires cargo in transit');if(x.booking)release(s,x);x.returning=true;x.target=x.origin;if(x.status==='waiting'&&x.location===x.target)finish(s,x);a={type:raw.type,id:x.id};log(s,'return',x.id);break;}
    case 'route':require(edgeBy(raw.id)&&typeof raw.closed==='boolean','Invalid route command');a={type:raw.type,id:raw.id,closed:raw.closed};s.closed[a.id]=a.closed;log(s,'route',a.id+' '+(a.closed?'closed':'open'));break;
    case 'auto':require(typeof raw.enabled==='boolean','Invalid automation');a={type:raw.type,enabled:raw.enabled};s.auto=a.enabled;break;
    default:throw new Error('Unknown command');
  }
  s.actions.push(a);verify(s);return s;
}
export function ledger(s){return goods.map(g=>{
  const stored=sum(nodeIds,n=>s.stock[n][g]),transit=sum(s.shipments.filter(x=>active(x)&&x.good===g),x=>x.qty),start=sum(nodeIds,n=>opening[n][g]);
  return {good:g,start,produced:s.produced[g],stored,transit,consumed:s.consumed[g],lost:s.lost[g],delta:start+s.produced[g]-stored-transit-s.consumed[g]-s.lost[g]};
});}
export function verify(s){
  require(ledger(s).every(r=>r.delta===0&&[r.stored,r.transit,r.consumed,r.lost,r.produced].every(natural)),'Material conservation');
  for(const n of nodeIds)for(const g of goods)require(natural(s.stock[n][g])&&reserved(s,n,g)<=s.stock[n][g]&&natural(s.shortage[n][g]),'Stock or reservations');
  const expected={};const ep=(id,day)=>expected[key(id,day)]??=blank();
  for(const x of s.shipments){
    require(natural(x.qty)&&x.qty<=x.initialQty&&Boolean(findOrder(s,x.order)),'Cargo identity');
    require(Boolean(x.booking)===['held','transfer-held'].includes(x.status),'Booking state');
    if(x.booking){const b=x.booking,p=ep(b.edge,b.day);p.held+=x.qty;p.heldTrips++;}
    for(const l of x.legs){const e=edgeBy(l.edge),p=ep(l.edge,l.day);p.used+=l.loaded;p.usedTrips++;require(l.eta===l.day+e.days&&(l.arrived===null||l.arrived>=l.eta),'Temporal causality');}
    if(['moving','blocked'].includes(x.status))require(x.location===null&&x.legs.at(-1)?.arrived===null,'Moving position');
    if(terminal(x))require(!x.booking,'Terminal booking');
  }
  for(const [k,p] of Object.entries(s.pools)){const e=edgeBy(k.split('/')[0]),q=expected[k]??blank();require(Object.keys(p).every(f=>natural(p[f])&&p[f]===q[f])&&p.used+p.held<=e.cap&&p.usedTrips+p.heldTrips<=e.trips,'Shared pool conservation');delete expected[k];}
  require(Object.keys(expected).length===0,'Missing pool');
  for(const e of edges){
    const a=s.fleet[e.id];const booked=s.shipments.filter(x=>x.booking?.edge===e.id).length,moving=s.shipments.filter(x=>['moving','blocked'].includes(x.status)&&x.legs.at(-1)?.edge===e.id).length,cooling=sum(s.cooldown.filter(c=>c.edge===e.id),c=>c.count);
    require(natural(a[e.a])&&natural(a[e.b])&&a[e.a]+a[e.b]+booked+moving+cooling===4,'Fleet conservation');
  }
  for(const o of s.orders){const xs=s.shipments.filter(x=>x.order===o.id);require(o.sent+committed(s,o.id)<=o.target&&o.sent===sum(xs.filter(x=>x.started),x=>x.initialQty)&&o.delivered===sum(xs.filter(x=>x.status==='arrived'),x=>x.qty)&&o.returned===sum(xs.filter(x=>x.status==='returned'),x=>x.qty),'Order reconciliation');}
  return true;
}
export const save=s=>JSON.stringify({version:1,mode:s.mode,actions:s.actions});
export function load(text){require(typeof text==='string'&&text.length<=1000000,'Invalid save size');const x=JSON.parse(text);require(x&&x.version===1&&['recurring','manual'].includes(x.mode)&&Array.isArray(x.actions)&&x.actions.length<=4000,'Unsupported save');return x.actions.reduce(apply,create(x.mode));}
