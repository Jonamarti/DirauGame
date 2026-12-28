import assert from 'node:assert/strict';
import {test} from 'node:test';
import {advance,clock} from './clock.mjs';
import {free,give,hold,town} from './stock.mjs';
import {build,cancel,depart,plan,reserve,travelEvent} from './travel.mjs';

const copy=s=>JSON.parse(JSON.stringify(s));
function fixture(){
  const s={clock:clock(),towns:[town(0,'Alba','meadow','home',800,800,400,300),
    town(3,'Nara','forest','nara',50,50,100,100)],trips:[],nextTrip:1,log:[]};
  give(s.towns[0],{tools:6});
  return s;
}
const trip=(s,id)=>s.trips.find(t=>t.id===id);
const place=(s,id)=>s.towns.find(t=>t.id===id);
const go=(s,hours)=>advance(s.clock,hours,event=>travelEvent(s,event));
const total=(s,key)=>s.towns.reduce((sum,t)=>sum+t[key],0)+
  s.trips.reduce((sum,t)=>sum+(t.cargo?.[key]??0),0);
function order(s,options){
  const id=plan(s,options);
  reserve(s,id);
  depart(s,id);
  return id;
}
function supplySite(s,wood=0){
  s.towns.push(town(1,'Pinar','forest','home',10,10,0,wood));
}
function preserved(s,command){
  const before=copy(s);
  assert.throws(command);
  assert.deepEqual(s,before);
}

test('la fundación reserva y traslada las existencias una vez a su ETA',()=>{
  let s=fixture();
  const options={from:0,to:1,people:48,food:100,wood:60,tools:4};
  const id=plan(s,options);
  assert.equal(trip(s,id).phase,'planned');
  s=copy(s);
  const beginning=['people','food','wood','tools'].map(key=>total(s,key));
  reserve(s,id);
  assert.equal(place(s,0).people,800);
  assert.equal(free(place(s,0),'people'),752);
  assert.equal(free(place(s,0),'wood'),240);
  s=copy(s);
  depart(s,id);
  assert.equal(place(s,0).people,752);
  assert.equal(place(s,0).wood,240);
  assert.deepEqual(trip(s,id).cargo,{people:48,food:100,wood:60,tools:4});
  preserved(s,()=>depart(s,id));
  const arrival=copy(s.clock.queue[0]);
  travelEvent(s,arrival);
  go(s,11);
  assert.equal(place(s,1),undefined);
  s=copy(s);
  go(s,1);
  assert.equal(place(s,1).people,48);
  assert.equal(place(s,1).housing,0);
  assert.equal(place(s,1).operational,false);
  assert.equal(trip(s,id).phase,'arrived');
  const landed=copy(s);
  travelEvent(s,arrival);
  assert.deepEqual(s,landed);
  assert.deepEqual(['people','food','wood','tools'].map(key=>total(s,key)),beginning);
  s=copy(s);
  go(s,4);
  assert.equal(trip(s,id).phase,'recognition');
  s=copy(s);
  go(s,6);
  assert.equal(trip(s,id).phase,'camp');
});

test('la reserva serializa sitio, portadores y carga sin cambiar el stock físico',()=>{
  const s=fixture();
  const origin=place(s,0);
  preserved(s,()=>plan(s,{from:0,to:1,people:1,food:8,tools:1}));
  preserved(s,()=>plan(s,{from:0,to:3,people:1}));
  preserved(s,()=>plan(s,{from:3,to:0,people:1}));
  preserved(s,()=>plan(s,{from:0,to:1,people:1,repeat:true}));
  supplySite(s);
  const a=plan(s,{from:0,to:1,people:799,food:200});
  const b=plan(s,{from:0,to:1,people:2,food:16});
  reserve(s,a);
  preserved(s,()=>reserve(s,b));
  cancel(s,a);
  assert.equal(origin.people,800);
  assert.equal(origin.food,400);
  reserve(s,b);
  cancel(s,b);
  assert.deepEqual(origin.held,{people:0,food:0,wood:0,tools:0});
  const noTools=plan(s,{from:0,to:1,people:1,food:1,tools:7});
  preserved(s,()=>reserve(s,noTools));
  s.towns=s.towns.filter(t=>t.id!==1);
  const first=plan(s,{from:0,to:1,people:1});
  const second=plan(s,{from:0,to:1,people:1});
  reserve(s,first);
  preserved(s,()=>reserve(s,second));
  cancel(s,first);
  reserve(s,second);
});

test('la obra parcial instala madera, se bloquea y se termina tras un porte',()=>{
  let s=fixture();
  const id=order(s,{from:0,to:2,people:1,wood:1});
  go(s,28);
  assert.equal(trip(s,id).phase,'camp');
  build(s);
  assert.equal(trip(s,id).phase,'building');
  s=copy(s);
  build(s);
  assert.equal(trip(s,id).workDone,6);
  assert.equal(trip(s,id).woodBuilt,1);
  assert.equal(trip(s,id).blocked,'wood');
  assert.equal(place(s,2).housing,0);
  const delivery=order(s,{from:0,to:2,people:1,wood:3});
  go(s,17);
  build(s);
  assert.equal(trip(s,id).workDone,6);
  go(s,1);
  assert.equal(trip(s,delivery).phase,'returning');
  for(let day=0;day<3;day++)build(s);
  assert.equal(trip(s,id).phase,'operational');
  assert.equal(place(s,2).housing,1);
  assert.equal(place(s,2).wood,0);
  assert.equal(total(s,'wood')+trip(s,id).woodBuilt,400);
  assert.deepEqual(copy(s),s);
});

test('Pinar recolecta un haz por jornada de obra y termina tras un aporte',()=>{
  const s=fixture();
  const id=order(s,{from:0,to:1,people:4,food:22,wood:10});
  go(s,24);
  build(s);
  order(s,{from:0,to:1,people:1,wood:2});
  for(let day=2;day<=5;day++){
    go(s,24);
    build(s);
    assert.equal(place(s,1).housing,day===5?4:0);
  }
  assert.equal(trip(s,id).phase,'operational');
  assert.equal(trip(s,id).workDone,96);
  assert.equal(trip(s,id).gathered,4);
  assert.equal(total(s,'wood')+trip(s,id).woodBuilt,400+trip(s,id).gathered);
});

test('un solo colono en Pinar recoge sin paralizar la obra',()=>{
  const s=fixture();
  const id=order(s,{from:0,to:1,people:1});
  go(s,24);
  build(s);
  for(let day=2;day<=7;day++){
    go(s,24);
    build(s);
  }
  assert.equal(trip(s,id).gathered,4);
  assert.equal(trip(s,id).phase,'operational');
  assert.equal(place(s,1).housing,1);
});

test('la cancelación en ruta espera un retorno físico y descarta la vieja llegada',()=>{
  let s=fixture();
  const id=order(s,{from:0,to:1,people:2,food:12,wood:4});
  go(s,4);
  cancel(s,id);
  const returning=copy(s);
  cancel(s,id);
  assert.deepEqual(s,returning);
  assert.equal(trip(s,id).phase,'returning');
  assert.equal(trip(s,id).eta,8);
  assert.equal(place(s,0).people,798);
  assert.equal(place(s,1),undefined);
  s=copy(s);
  go(s,3);
  assert.equal(place(s,0).people,798);
  go(s,1);
  assert.equal(place(s,0).people,800);
  assert.equal(place(s,0).food,400);
  assert.equal(trip(s,id).phase,'cancelled');
  go(s,4);
  assert.equal(place(s,1),undefined);
});

test('evacuar una obra preserva materiales colocados y respeta porte activo y reservas',()=>{
  const s=fixture();
  const id=order(s,{from:0,to:2,people:1,wood:1});
  go(s,28);
  build(s);
  build(s);
  const hauler=order(s,{from:0,to:2,people:2,food:16,backWood:0});
  preserved(s,()=>cancel(s,id));
  go(s,36);
  assert.equal(trip(s,hauler).phase,'completed');
  hold(place(s,2),{food:1});
  preserved(s,()=>cancel(s,id));
});

test('evacuar devuelve solo la carga que cabe y conserva el resto en el campamento',()=>{
  const s=fixture();
  const id=order(s,{from:0,to:2,people:1,wood:1});
  go(s,28);
  build(s);
  build(s);
  give(place(s,2),{food:10,wood:2,tools:1});
  const beginning=['people','food','wood','tools'].map(key=>total(s,key));
  cancel(s,id);
  assert.deepEqual(trip(s,id).cargo,{people:1,food:7,wood:0,tools:1});
  assert.equal(place(s,2).people,0);
  assert.equal(place(s,2).food,3);
  assert.equal(place(s,2).wood,2);
  assert.equal(place(s,2).abandoned,true);
  go(s,18);
  assert.equal(place(s,0).people,800);
  assert.equal(trip(s,id).woodBuilt,1);
  assert.deepEqual(['people','food','wood','tools'].map(key=>total(s,key)),beginning);
});

test('retorno limitado por madera libre y carga, incluso entre dos portes',()=>{
  const s=fixture();
  supplySite(s,20);
  hold(place(s,1),{wood:10});
  const a=order(s,{from:0,to:1,people:1,food:8,backWood:20});
  const b=order(s,{from:0,to:1,people:1,food:8,backWood:20});
  go(s,12);
  assert.equal(trip(s,a).cargo.wood,8);
  assert.equal(trip(s,b).cargo.wood,2);
  assert.equal(place(s,1).wood,10);
  assert.equal(place(s,0).wood,300);
  assert.equal(total(s,'people'),860);
  assert.equal(total(s,'wood'),420);
  go(s,12);
  assert.equal(place(s,0).wood,310);
  assert.equal(place(s,0).people,800);
});

test('recurrente vuelve, espera el stock real, reanuda y cancela sin otra entrega',()=>{
  let s=fixture();
  supplySite(s,8);
  hold(place(s,0),{food:392});
  const id=order(s,{from:0,to:1,people:1,food:8,backWood:8,repeat:true});
  go(s,12);
  s=copy(s);
  go(s,12);
  assert.equal(trip(s,id).phase,'waiting');
  assert.equal(trip(s,id).runs,1);
  assert.equal(place(s,1).food,8);
  s=copy(s);
  go(s,24);
  assert.equal(trip(s,id).blocked,'stock');
  assert.equal(place(s,0).people,800);
  give(place(s,0),{food:8});
  go(s,24);
  assert.equal(trip(s,id).phase,'outbound');
  go(s,12);
  assert.equal(trip(s,id).cargo.wood,0);
  cancel(s,id);
  go(s,12);
  s=copy(s);
  assert.equal(trip(s,id).phase,'cancelled');
  go(s,72);
  assert.equal(trip(s,id).runs,2);
  assert.equal(place(s,1).food,16);
  assert.equal(place(s,0).wood,308);
  assert.equal(total(s,'people'),860);
});

test('avance continuo y replay horario tras guardado conservan el estado',()=>{
  const s=fixture();
  supplySite(s,30);
  order(s,{from:0,to:1,people:2,food:11,tools:1,backWood:10,repeat:true});
  order(s,{from:0,to:2,people:2,wood:13});
  const continuous=copy(s);
  let replay=copy(s);
  for(let day=1;day<=10;day++){
    go(continuous,24);
    build(continuous);
    for(let hour=0;hour<24;hour++){
      go(replay,1);
      replay=copy(replay);
    }
    build(replay);
    assert.deepEqual(replay,continuous,'jornada '+day);
  }
});
