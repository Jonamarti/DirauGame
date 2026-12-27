import {test} from 'node:test';
import assert from 'node:assert/strict';
import {create,apply,save,load,ledger,date,capacity,verify} from './core.mjs';
const cmd=(s,type,p={})=>apply(s,{type,...p});
const step=(s,days=1)=>cmd(s,'advance',{days});
const order=(s,from='coast',to='forest',good='fish',quantity=90)=>cmd(s,'order',{from,to,good,quantity});
const reserve=(s,id=s.orders.at(-1).id)=>cmd(s,'reserve',{id});
const block=(s,id='land',closed=true)=>cmd(s,'route',{id,closed});
const first=()=>reserve(order(create('manual')));
const stock=(s,n,g='fish')=>s.stock[n][g];
const ship=s=>s.shipments[0];
test('reserve without withdrawing stock, then depart and receive net only',()=>{
 let s=first();assert.equal(ship(s).qty,50);assert.equal(stock(s,'coast'),100);assert.equal(stock(s,'forest'),0);assert.equal(capacity(s,'land',1).held,50);
 s=step(s);assert.equal(stock(s,'coast'),50);assert.equal(ship(s).status,'moving');assert.equal(s.orders[0].sent,50);assert.equal(stock(s,'forest'),0);
 s=step(s);assert.equal(stock(s,'forest'),0);s=step(s);assert.equal(stock(s,'forest'),45);assert.equal(s.lost.fish,5);assert.equal(ship(s).status,'arrived');
 s=step(s,4);assert.equal(stock(s,'forest'),45);assert.equal(s.lost.fish,5);verify(s);
});
test('shared flow includes both directions and held bookings',()=>{
 let s=reserve(order(create('manual'),'coast','forest','fish',30));
 s=reserve(order(s,'forest','coast','wood',30));assert.equal(s.shipments[1].qty,20);assert.equal(capacity(s,'land',1).held,50);
 s=step(s);assert.equal(capacity(s,'land',1).used,50);assert.equal(capacity(s,'land',1).held,0);
 assert.equal(stock(s,'forest','wood'),80);verify(s);
});
test('commitment counts against same order even with other route free',()=>{
 let s=reserve(order(create('manual'),'coast','forest','fish',40));
 const before=save(s);assert.throws(()=>reserve(s));assert.equal(save(s),before);
});
test('selective cancel releases only its reservation',()=>{
 let s=reserve(order(create('manual'),'coast','forest','fish',30));s=reserve(order(s,'forest','coast','wood',20));
 s=cmd(s,'cancel',{id:ship(s).id});assert.equal(capacity(s,'land',1).held,20);assert.equal(s.shipments[1].status,'held');assert.equal(stock(s,'coast'),100);verify(s);
});
test('cancel cannot restore a departed shipment or historical flow',()=>{
 const s=step(first());const before=save(s);assert.throws(()=>cmd(s,'cancel',{id:ship(s).id}));assert.equal(save(s),before);assert.equal(capacity(s,'land',1).used,50);
});
test('blocked before departure releases held stock and fleet',()=>{
 let s=block(first());s=step(s);assert.equal(ship(s).status,'cancelled');assert.equal(stock(s,'coast'),100);assert.equal(capacity(s,'land',1).held,0);verify(s);
});
test('blocked in transit waits, then receives at actual reopening day once',()=>{
 let s=block(step(first()));s=step(s,5);assert.equal(ship(s).status,'blocked');assert.equal(ship(s).qty,50);assert.equal(stock(s,'forest'),0);assert.equal(s.lost.fish,0);
 s=step(block(s,'land',false));assert.equal(stock(s,'forest'),45);assert.equal(ship(s).completed,7);assert.equal(s.lost.fish,5);verify(s);
});
test('detour is two real legs, no intermediate inventory credit',()=>{
 let s=reserve(order(block(create('manual')),'coast','forest','fish',30));assert.equal(ship(s).booking.edge,'sea');s=step(s,4);
 assert.equal(ship(s).status,'waiting');assert.equal(ship(s).location,'quarry');assert.equal(stock(s,'quarry'),0);assert.equal(stock(s,'forest'),0);
 s=cmd(s,'auto',{enabled:true});s=step(s);assert.equal(ship(s).booking.edge,'river');s=step(s,3);assert.equal(stock(s,'forest'),30);verify(s);
});
test('return is a new timed leg, net only and no refunded historical cupo',()=>{
 let s=step(first());s=cmd(s,'return',{id:ship(s).id});s=step(s,2);assert.equal(ship(s).location,'forest');assert.equal(ship(s).qty,45);assert.equal(stock(s,'coast'),50);
 s=step(s,3);assert.equal(stock(s,'coast'),50);s=cmd(s,'transfer',{id:ship(s).id});s=step(s,5);assert.equal(ship(s).status,'returned');assert.equal(stock(s,'coast'),91);assert.equal(s.lost.fish,9);assert.equal(capacity(s,'land',1).used,50);verify(s);
});
test('finite stock and protected floor prevent new dispatches',()=>{
 let s=step(first(),6);s=reserve(s,s.orders[0].id);assert.equal(s.shipments[1].qty,20);s=step(s,8);assert.equal(stock(s,'coast'),30);assert.throws(()=>reserve(s,s.orders[0].id));verify(s);
});
test('new interval resets flow only, not fleet',()=>{
 let s=block(step(first()));s=step(s,8);assert.equal(capacity(s,'land',9).used,0);assert.equal(s.fleet.land.coast,1);assert.equal(ship(s).status,'blocked');verify(s);
});
test('civil dates, February and leap day',()=>{
 assert.equal(date(0),'2027-01-01');assert.equal(date(31),'2027-02-01');assert.equal(date(424),'2028-02-29');assert.equal(date(731),'2029-01-01');
});
test('monthly orders generated once, old deficits retained without carry',()=>{
 let s=cmd(create(),'auto',{enabled:false});s=step(s,31);assert.equal(s.orders.filter(o=>o.period==='2027-01').length,4);assert.equal(s.orders.filter(o=>o.period==='2027-02').length,4);assert.equal(s.orders[0].target,s.orders[4].target);assert.throws(()=>reserve(s,s.orders[0].id));
});
test('24 months of finite production, consumption and actual logistics reconcile',()=>{
 const s=step(create(),730);assert.equal(date(s.day),'2028-12-31');assert.equal(s.orders.length,96);assert.equal(s.orders.reduce((n,o)=>n+o.sent,0),2400);assert.equal(s.orders.reduce((n,o)=>n+o.delivered,0),2280);assert.equal(Object.values(s.lost).reduce((a,b)=>a+b,0),120);assert.ok(Object.values(s.shortage).every(g=>Object.values(g).every(q=>q===0)));assert.ok(s.produced.fish>0);assert.ok(s.consumed.fish>0);verify(s);for(const row of ledger(s))assert.equal(row.delta,0);
});
test('control with all links closed receives nothing and has shortage',()=>{
 let s=create();for(const id of ['land','river','sea'])s=block(s,id);s=step(s,730);assert.ok(s.orders.every(o=>o.delivered===0));assert.equal(s.shortage.forest.fish,460);assert.equal(Object.values(s.shortage).flatMap(Object.values).reduce((a,b)=>a+b,0),1610);verify(s);
});
test('save/replay across departure, block and reopening',()=>{
 let s=block(step(first()));s=step(s,4);let restored=load(save(s));assert.deepEqual(restored,s);restored=step(block(restored,'land',false));s=step(block(s,'land',false));assert.deepEqual(restored,s);
});
test('continuous and partitioned advance agree apart from command history',()=>{
 const a=step(create(),90);let b=create();for(let i=0;i<90;i++)b=step(b);const {actions:aa,...x}=a,{actions:bb,...y}=b;assert.deepEqual(x,y);
});
test('invalid input, corrupt save and zero/negative step reject without mutation',()=>{
 const s=create();const before=JSON.stringify(s);for(const p of [{type:'advance',days:0},{type:'advance',days:-1},{type:'order',from:'coast',to:'forest',good:'secret',quantity:1},{type:'route',id:'secret',closed:true},{type:'order',from:'coast',to:'forest',good:'fish',quantity:1.5}])assert.throws(()=>apply(s,p));
 assert.throws(()=>load('{'));assert.throws(()=>load('{"version":99}'));assert.throws(()=>load('{"version":1,"actions":[]}'));assert.equal(JSON.stringify(s),before);
});
test('partial second booking must respect demand already reserved',()=>{
 let s=reserve(order(create('manual'),'coast','quarry','fish',60));assert.equal(ship(s).qty,50);
 s=reserve(s,s.orders[0].id);assert.equal(s.shipments[1].qty,10);assert.equal(capacity(s,'sea',1).held,60);verify(s);
});
test('24 months with closed land link use the sea/river detour',()=>{
 const s=step(block(create()),730);assert.ok(s.shipments.some(x=>x.legs.length>1));assert.ok(s.shipments.every(x=>x.legs.every(l=>l.edge!=='land')));
 assert.equal(s.orders.reduce((n,o)=>n+o.delivered,0),2400);verify(s);
});
