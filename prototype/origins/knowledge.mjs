// Each requirement group is an OR clause. All clauses must be satisfied.
function node(name,field,requires,wood,food,effect){
  return {name,field,requires,wood,food,effect};
}
const catalog=[
  node('Herramientas',0,[],0,0,'Mejor corte de madera y construcción de cabañas.'),
  node('Fuego',0,[],0,0,'Mejora el aprovechamiento de la comida.'),
  node('Conservación',1,[[1]],2,3,'Reduce la merma del 10 % al 2 %.'),
  node('Oficios',0,[[0]],0,0,'Permite ajustar el reparto de trabajo en cada poblado.'),
  node('Ahumado',1,[[1],[0,2]],8,12,'Reduce la merma al 1 %.'),
  node('Trampas',2,[[0]],3,0,'La caza aporta 3 raciones más por poblado.'),
  node('Siembra',1,[[0,3]],1,4,'La cosecha añade 5 raciones en otoño por poblado.'),
  node('Rotación',1,[[6],[3]],2,5,'Las parcelas alternas aportan 3 raciones por estación.'),
  node('Señales',3,[[1]],2,0,'El reconocimiento cuesta 3 raciones en vez de 5.'),
  node('Patrullas',3,[[8],[3,5]],4,2,'Los exploradores reducen el riesgo de perder confianza al observar otras aldeas.')
];
export function validateGraph(nodes){
  const active=new Set(),done=new Set();
  function visit(i){
    if(!Number.isInteger(i)||!nodes[i]||active.has(i))throw Error('Referencia o ciclo inválido');
    if(done.has(i))return;
    active.add(i);
    for(const clause of nodes[i].requires){
      if(!clause.length)throw Error('Alternativa vacía');
      clause.forEach(visit);
    }
    active.delete(i);done.add(i);
  }
  nodes.forEach((_,i)=>visit(i));
}
validateGraph(catalog);
const fields=['Artesanía','Cultivo','Caza','Vigilancia'];
function draw100(seed,clan,season,id){
  let x=seed^Math.imul(clan+1,95233)^Math.imul(season,374761393)^Math.imul(id+1,668265263);
  x=Math.imul(x^(x>>>13),1274126177);
  return ((x^(x>>>16))>>>0)%100;
}
export function knowledge(groups,order,seed){
  const states=groups.map((_,k)=>({
    nodes:catalog.map(()=>({idea:'',since:0,remaining:0,misses:0,done:false})),
    focus:k?order[k]:-1,school:0,teaching:false,xp:[0,0,0,0],bonus:0,history:[],loss:false
  }));
  const home=groups[0],local=states[0];
  const relations={};
  function relation(k){
    return relations[k]??={trust:0,sharing:false,traded:-1,observed:-1};
  }
  function report(k,season,message){
    const history=states[k].history;
    history.unshift({season,message});
    history.length=Math.min(12,history.length);
  }
  function remember(k,id,season,source){
    const n=states[k].nodes[id];
    if(n.idea)return;
    n.idea=source;n.since=season;
    report(k,season,catalog[id].name+' · '+source);
  }
  function workers(k){
    const count=groups[k].towns.reduce((sum,t)=>sum+t.n,0);
    const focus=states[k].focus;
    const sizes=[20,55,15,10].map(percent=>Math.floor(count*percent/100));
    sizes[1]+=count-sizes.reduce((a,b)=>a+b,0);
    if(focus>=0){
      const donor=focus===1?0:1;
      const move=Math.floor(count/10);
      sizes[donor]-=move;sizes[focus]+=move;
    }
    return sizes;
  }
  function profession(k,field){
    const learned=groups[k].learned;
    const roles=[['Talladores','Artesanos'],['Recolectores','Agricultores'],['Rastreadores','Cazadores'],['Vigías','Guerreros']];
    const senior=['Maestros artesanos','Responsables de cultivo','Guías de caza','Jefes de patrulla'];
    const trained=learned.includes([0,6,5,8][field]);
    return trained&&states[k].xp[field]>=12?senior[field]:roles[field][Number(trained)];
  }
  function chance(k,i){
    const s=states[k],g=groups[k],d=catalog[i];
    // Ideas can precede application by one step, never by an entire age.
    if(i===7&&!g.learned.includes(6)||i===9&&!g.learned.includes(8))return 0;
    if((i===2||i===4)&&!s.loss)return 0;
    if(i===0||i===4||s.nodes[i].misses>=8)return 100;
    const practice=Math.min(14,Math.floor(workers(k)[d.field]/2));
    const experience=Math.min(16,s.xp[d.field]);
    const culture=Math.min(10,g.learned.length*2);
    const skill=g.learned.includes([0,6,5,8][d.field])?6:0;
    const base=12+practice+experience+skill+culture+s.school*2+s.bonus+s.nodes[i].misses*6;
    return Math.min(95,i===1?32+Math.floor(base*0.68):base);
  }
  function missing(k,i){
    const d=catalog[i],g=groups[k],t=g.towns[0],out=[];
    for(const clause of d.requires){
      if(!clause.some(j=>g.learned.includes(j)))out.push(clause.map(j=>catalog[j].name).join(' o '));
    }
    if(t.wood<d.wood)out.push(d.wood+' haces');
    if(d.food&&t.food<t.n+d.food)out.push(d.food+' raciones además de la reserva de '+t.n);
    return out;
  }
  function advance(k,season,loss){
    const s=states[k],g=groups[k],t=g.towns[0];
    s.loss||=loss;
    if(s.teaching&&s.school<6&&t.food>=t.n+4){
      t.food-=4;s.school++;
      if(s.school===6)s.teaching=false;
    }
    s.xp=s.xp.map((x,j)=>Math.min(16,x+(j===s.focus?3:1)));
    for(const [i,n] of s.nodes.entries()){
      if(n.idea)continue;
      const p=chance(k,i);
      if(!p)continue;
      const roll=draw100(seed,order[k],season,i);
      const who=profession(k,catalog[i].field);
      let source='';
      if(i===0)source='Practicar la talla';
      else if(i===4&&loss)source='Observar comida perdida';
      else if(i===1&&roll<16)source='Observar un rayo';
      else if(i===1&&roll<32)source='Encontrar un incendio natural';
      else if(roll<p)source=i===1?'Probar la fricción':'Experiencia de campo';
      if(source)remember(k,i,season,who+' · '+source);
      else n.misses++;
    }
    s.bonus=0;
    const busy=s.nodes.findIndex(n=>n.remaining);
    if(busy>=0){
      const n=s.nodes[busy];
      if(--n.remaining===0){
        n.done=true;g.learned.push(busy);
        report(k,season,'Dominio de '+catalog[busy].name+' · '+profession(k,catalog[busy].field));
      }
      return;
    }
    const candidates=s.nodes.map((n,i)=>i).filter(i=>{
      const n=s.nodes[i];
      return n.idea&&!n.done&&!missing(k,i).length;
    });
    candidates.sort((a,b)=>s.nodes[a].since-s.nodes[b].since||a-b);
    if(!candidates.length)return;
    const i=candidates[0],n=s.nodes[i],d=catalog[i];
    t.wood-=d.wood;t.food-=d.food;
    const base=i<2?1:3;
    const mature=season-n.since>=2;
    const mentor=s.school>=4||s.xp[d.field]>=12&&s.focus===d.field;
    n.remaining=Math.max(1,base-Number(mature)-Number(mentor||!!n.taught));
    const cost=[d.wood&&d.wood+' haces',d.food&&d.food+' raciones'].filter(Boolean).join(' y ');
    report(k,season,'Ensayo de '+d.name+(cost?' · '+cost:''));
  }
  function eligible(from,to){
    return groups[from].learned.filter(i=>!states[to].nodes[i].done&&!states[to].nodes[i].remaining&&chance(to,i)>0);
  }
  function explain(from,to,season,reason){
    const options=eligible(from,to);
    const id=options.find(i=>!states[to].nodes[i].idea)??options.find(i=>!states[to].nodes[i].taught);
    if(id===undefined)return false;
    const alreadyKnown=states[to].nodes[id].idea;
    remember(to,id,season,reason);
    states[to].nodes[id].taught=true;
    if(to===0&&alreadyKnown)report(0,season,reason+' · '+catalog[id].name);
    if(to!==0)report(0,season,'Compartimos '+catalog[id].name);
    return true;
  }
  // A covert observation can reveal an unknown idea, not teach a practice.
  function hint(from,to,season){
    const id=eligible(from,to).find(i=>!states[to].nodes[i].idea);
    if(id===undefined)return false;
    remember(to,id,season,'Observación encubierta');
    return true;
  }
  function tick(season,losses,pacts){
    for(const k of pacts){
      const r=relation(k);
      r.trust=Math.min(10,r.trust+1);
      if(r.sharing&&r.trust>=6){
        explain(k,0,season,'Enseñanza amiga');
        explain(0,k,season,'Enseñanza amiga');
      }
    }
    groups.forEach((_,k)=>advance(k,season,losses[k]));
    const recent=local.history.filter(e=>e.season===season);
    return recent.length?recent[0].message+(recent.length>1?' · Consulta la memoria de la tribu.':''):'';
  }
  function choices(season,contacts,pacts){
    const result=local.school<6?['school']:[];
    for(let i=0;i<4;i++)result.push('focus:'+i);
    for(const k of contacts){
      const r=relations[k];
      if(home.towns[0].food>=home.towns[0].n+6&&season-(r?.observed??-4)>=4)result.push('spy:'+k);
      if(!pacts.has(k))continue;
      if(r?.traded!==season&&groups[k].towns[0].wood>0&&home.towns[0].food>=home.towns[0].n+3)result.push('trade:'+k);
      if(r?.trust>=6)result.push('teach:'+k);
    }
    return result;
  }
  function apply(verb,i,season){
    if(verb==='school'){local.teaching=!local.teaching;return local.teaching?'Enseñanza oral activa.':'Enseñanza en pausa.';}
    if(verb==='focus'){local.focus=local.focus===i?-1:i;return local.focus<0?'Práctica equilibrada.':'Más aprendices en '+fields[i]+'.';}
    const r=relation(i),t=home.towns[0],other=groups[i].towns[0];
    if(verb==='trade'){
      t.food-=3;other.food+=3;t.wood++;other.wood--;r.traded=season;
      local.bonus=3;
      return 'Trueque de 3 raciones por 1 haz. Conversaciones · +3 puntos esta estación.';
    }
    if(verb==='teach'){
      r.sharing=!r.sharing;
      return r.sharing?'Enseñanza recíproca autorizada.':'Se suspendió la enseñanza recíproca.';
    }
    t.food-=6;r.observed=season;
    if(draw100(seed,i,season,40)<(home.learned.includes(9)?70:40)){
      return hint(i,0,season)?'Se obtuvo una pista.':'Sin pistas nuevas.';
    }
    r.sharing=false;r.trust=Math.max(0,r.trust-4);
    return 'Descubiertos. Se suspende el intercambio de saberes y disminuye la confianza.';
  }
  function view(){
    return {...local,relations:Object.fromEntries(Object.entries(relations).map(([k,r])=>[k,{...r,trusted:r.trust>=6}])),
      fields:fields.map((name,i)=>({name,people:workers(0)[i],role:profession(0,i)})),
      nodes:local.nodes.map((n,i)=>({...catalog[i],...n,missing:n.done||n.remaining?[]:missing(0,i),chance:chance(0,i)}))};
  }
  return {tick,view,choices,apply};
}
