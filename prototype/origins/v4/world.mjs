import {town} from './stock.mjs';
import {day,harvest} from './economy.mjs';

// Append-only IDs. The first four sites belong to the historical valley.
const catalog=[
  ['Valle',394,256,'Ribera','Alba Pinar Vega Nevero'],
  ['Bruma',203,81,'Sierra','Brezal Tilo Llano Olmo'],
  ['Eira',332,62,'Sierra','Cima Roble Vado Foz'],
  ['Senda',468,83,'Bosque','Otero Musgo Junco Risco'],
  ['Albor',601,75,'Sierra','Nieve Tejo Prado Peña'],
  ['Calma',112,159,'Ribera','Duna Sauce Poza Faro'],
  ['Tara',257,166,'Bosque','Tierra Aliso Noria Linde'],
  ['Nival',382,153,'Sierra','Hielo Pinos Canal Nido'],
  ['Liria',525,174,'Ribera','Lago Haya Cala Raíz'],
  ['Cobre',668,170,'Estepa','Cerro Cedro Rojo Mina'],
  ['Marea',78,255,'Ribera','Sal Mangle Coral Vela'],
  ['Fresno',193,267,'Bosque','Fuente Enebro Loma Roca'],
  ['Arce',301,246,'Bosque','Ámbar Abeto Pera Nuez'],
  ['Lúa',515,269,'Ribera','Luna Oliva Ibón Sol'],
  ['Dorna',628,252,'Estepa','Yeso Encina Cuña Coto'],
  ['Orla',726,264,'Ribera','Balsa Mirto Costa Perla'],
  ['Ocaso',124,361,'Ribera','Playa Palmar Soto Braña'],
  ['Zarza',238,356,'Bosque','Lino Laurel Zarzal Espino'],
  ['Savia',353,349,'Ribera','Grano Ciprés Trigo Molino'],
  ['Runa',460,366,'Sierra','Canto Alerce Avena Paso'],
  ['Ámbar',581,343,'Estepa','Greda Palma Ocre Horno'],
  ['Viento',690,365,'Estepa','Aire Madera Brezo Caña'],
  ['Jara',263,444,'Estepa','Arena Acacia Pozo Torre'],
  ['Rosa',399,451,'Bosque','Flor Mora Miel Rosa'],
  ['Sur',549,444,'Ribera','Delta Sabina Isla Puerto']
];
export const regions=Object.freeze(catalog.map(([name,x,y,biome],id)=>
  Object.freeze({id,name,x,y,biome})));
export const sites=Object.freeze(catalog.flatMap((row,region)=>row[4].split(' ').map((name,i)=>
  Object.freeze({id:region*4+i,region,name,terrain:i===1||i===0&&row[3]==='Bosque'?'forest':'meadow',
    local:[0,12,18,24][i],independent:i===3&&region!==0}))));

// Shortest walking times between regional hubs. Compute once, independent of the SVG.
const times=regions.map(a=>regions.map(b=>{
  const d=Math.hypot(a.x-b.x,a.y-b.y);
  return d<=155?Math.ceil(d/8):Infinity;
}));
const via=times.map(row=>row.map((_,i)=>i));
for(const {id:k} of regions)for(const {id:i} of regions)for(const {id:j} of regions){
  const h=times[i][k]+times[k][j];
  if(h<times[i][j]){
    times[i][j]=h;
    via[i][j]=via[i][k];
  }
}
export function route(a,b){
  if(!Number.isFinite(times[a]?.[b]))throw Error('Regiones sin conexión');
  const path=[a];
  while(a!==b){a=via[a][b];path.push(a)}
  return path;
}
export function duration(from,to){
  const a=sites[from],b=sites[to];
  if(!a||!b)throw Error('Lugar desconocido');
  return a.region===b.region?Math.abs(a.local-b.local):a.local+times[a.region][b.region]+b.local;
}

export function expand(s){
  if(s.locals)throw Error('El mundo ya está activo');
  s.locals=sites.filter(p=>p.independent).map(p=>{
    const people=8+(p.region*7)%23;
    return town(p.id,p.name,p.terrain,'local',people,people+2+p.region%9,people*2,4+p.region);
  });
}
export function simulateLocals(s,season){
  for(const t of s.locals??[]){
    const {food,wood,people}=t;
    const r=season?harvest(t):day(t,t.people);
    if(t.food!==food+r.food-(r.consumed??0)||t.wood!==wood+(r.wood??0)||t.people!==people+(r.births??0))
      throw Error('Descuadre regional en '+t.name);
  }
}
export function reports(s){
  const presence=new Set(s.towns.filter(t=>t.owner==='home'&&t.people).map(t=>sites[t.id].region));
  return s.locals.filter(t=>presence.has(sites[t.id].region)).map(t=>({
    region:sites[t.id].region,id:t.id,people:t.people,at:s.clock.now
  }));
}
