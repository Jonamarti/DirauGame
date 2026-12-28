import {knowledge} from './knowledge.mjs';
export const adjacent=i=>[i-7,i+7,...(i%7?[i-1]:[]),...(i%7<6?[i+1]:[])].filter(x=>x>=0&&x<35);
export const skills=['Herramientas de piedra','Dominio del fuego','Conservación de alimentos','División del trabajo'];
export const terrain=i=>['Bosque','Pradera','Sierra','Ribera'][(i*13+Math.floor(i/7)*2)%4];
export function origins(file,tribe=0,seed=42){
  const log=file===undefined?undefined:JSON.parse(file);
  if(file!==undefined){
    if(![1,2,3].includes(log?.version)||!Array.isArray(log.actions)||log.actions.length>50000)throw Error('Guardado incompatible');
    tribe=log.version===1?0:log.tribe;
  }
  if(![0,1,2,3].includes(tribe))throw Error('Tribu desconocida');
  const version=log?.version??3;
  const manualSmoke=version===2;
  if(version===3){
    if(log)seed=log.seed;
    if(!Number.isSafeInteger(seed)||seed<0||seed>4294967295)throw Error('Semilla inválida');
  }else seed=42;
  const order=[0,1,2,3];
  [order[0],order[tribe]]=[tribe,0];
  const starts=order.map(k=>[17,14,20,3][k]);
  const smoke={idea:false,remaining:0,done:false};
  const actions=[],known=new Set([starts[0],...adjacent(starts[0])]),contacts=new Set(),pacts=new Set();
  const village=(id,n,food)=>({id,n,food,wood:0,space:n+5,job:0});
  const groups=starts.map(id=>({towns:[village(id,50,60)],trip:null,learned:[],study:0,progress:0}));
  const home=groups[0];
  const science=version===3?knowledge(groups,order,seed):null;
  const losses=groups.map(()=>false);
  if(science)for(const g of groups)g.study=null;
  const scoutCost=()=>home.learned.includes(8)?3:5;
  let season=0,news='Explora los alrededores mientras aprendes a tallar piedra.';
  if(science)news='Los habitantes aprenden con la práctica. Pasa una estación para observar sus primeras ideas.';
  const owner=i=>groups.findIndex(g=>g.towns.some(t=>t.id===i));
  const touch=(g,i)=>g.towns.find(t=>adjacent(i).includes(t.id));
  const open=i=>owner(i)<0&&!groups.some(g=>g.trip?.id===i);
  function observe(i){
    known.add(i);
    const k=owner(i);
    if(k>0)contacts.add(k);
  }
  function source(g,i){
    return g.towns.find(t=>adjacent(i).includes(t.id)&&t.n>=60&&t.wood>=10&&t.food>=30);
  }
  function depart(g,i){
    const from=source(g,i);
    from.n-=15;from.food-=30;from.wood-=10;
    g.trip={id:i,from:from.id,n:15,food:30,wood:10};
  }
  function harvest(g,t,at=season){
    const tools=g.learned.includes(0), labor=g.learned.includes(3);
    const workers=Math.floor(t.n*(labor?[20,10,35][t.job]:20)/100);
    return {
      wood:Math.floor(workers*(tools?2:1)/2)+(terrain(t.id)==='Bosque'?2:0),
      food:Math.floor((t.n-workers)*(g.learned.includes(1)?18:15)/10)+(terrain(t.id)==='Pradera'?3:0)
        +(science?((g.learned.includes(5)?3:0)+(g.learned.includes(6)&&at%4===2?5:0)+(g.learned.includes(7)?3:0)):0)
    };
  }
  const lossRate=g=>(manualSmoke&&g===home&&smoke.done)||(science&&g.learned.includes(4))?1:g.learned.includes(2)?2:10;
  function missing(){
    const t=home.towns[0],needs=[];
    if(!smoke.idea)needs.push('observar pérdidas de comida');
    if(!home.learned.includes(1))needs.push('dominar el fuego');
    if(!home.learned.includes(0)&&!home.learned.includes(2))needs.push('herramientas o conservación');
    if(t.food<t.n+12)needs.push('reservar una ración por persona además de las 12 del ensayo');
    if(t.wood<8)needs.push('reunir 8 haces');
    return needs;
  }
  function advance(g,k){
    losses[k]=false;
    if(g.trip){
      const {id,n,food}=g.trip;
      g.towns.push(village(id,n,food-n));
      g.trip=null;
      if(!k)news='Nueva aldea fundada. La expedición ha llegado con 15 raciones.';
    }
    for(const t of g.towns){
      const yieldNow=harvest(g,t);
      t.wood+=yieldNow.wood;
      t.food+=yieldNow.food-t.n;
      const loss=version===1?Math.floor(t.food/(g.learned.includes(2)?50:10)):Math.floor(t.food*lossRate(g)/100);
      t.food-=loss;
      if(loss)losses[k]=true;
      if(manualSmoke&&!k&&loss)smoke.idea=true;
      if(t.food>=t.n/2)t.n=Math.min(t.space,t.n+2);
      if(k&&t.n+2>=t.space&&t.wood>=8&&g.learned.includes(0)){
        t.wood-=8;t.space+=15;
      }
    }
    if(g.study!==null&&++g.progress===2){
      g.learned.push(g.study);
      if(!k)news+=' Descubrimiento · '+skills[g.study]+'.';
      g.study=skills.findIndex((_,j)=>!g.learned.includes(j));
      if(g.study<0)g.study=null;
      g.progress=0;
    }
  }
  // Scripted routes only through neighboring cells, with the same departure costs.
  const routes=[[16,18,24,10],[15,16,23,30],[19,18,25,32],[10,9,8,7]];
  function next(){
    season++;
    news='Las aldeas han recogido bayas y madera.';
    groups.forEach(advance);
    if(science)news+=' '+science.tick(season,losses,pacts);
    if(manualSmoke&&smoke.remaining&&!--smoke.remaining){
      smoke.done=true;
      news+=' Ahumado probado. Desde la próxima estación la merma baja al 1 %.';
    }
    for(const i of known)observe(i);
    for(let k=1;k<4;k++){
      const g=groups[k];
      const id=routes[order[k]].find(i=>open(i)&&source(g,i));
      if(id!==undefined)depart(g,id);
    }
    for(const t of home.towns)for(const i of adjacent(t.id))observe(i);
  }
  function possible(){
    const choices=['next'];
    if(science)choices.push(...science.choices(season,contacts,pacts));
    else if(manualSmoke&&!smoke.done&&!smoke.remaining&&!missing().length)choices.push('smoke');
    for(let i=0;i<35;i++){
      if(!known.has(i)&&adjacent(i).some(n=>known.has(n)&&(owner(n)<=0||pacts.has(owner(n))))&&home.towns[0].food>=scoutCost())choices.push('explore:'+i);
      if(known.has(i)&&open(i)&&!home.trip&&source(home,i))choices.push('settle:'+i);
    }
    for(const t of home.towns){
      if(t.wood>=8&&home.learned.includes(0))choices.push('build:'+t.id);
      if(!t.city&&t.n>=90&&t.wood>=40&&(science?[0,1,2,3].every(id=>home.learned.includes(id)):home.learned.length===4))choices.push('city:'+t.id);
      if(home.learned.includes(3))choices.push('job:'+t.id);
    }
    for(const k of contacts)if(!pacts.has(k))choices.push('pact:'+k);
    if(!science&&home.progress===0)for(let j=0;j<4;j++){
      if(!home.learned.includes(j)&&j!==home.study&&(j<2||home.learned.includes(j===2?1:0)))choices.push('study:'+j);
    }
    return choices;
  }
  function run(turn,action){
    if(turn<actions.length&&actions[turn]===action)return;
    if(turn!==actions.length||!possible().includes(action))throw Error('Orden no disponible');
    const [verb,arg]=action.split(':'),i=Number(arg),t=home.towns.find(x=>x.id===i);
    switch(verb){
      case 'focus':case 'school':case 'trade':case 'teach':case 'spy':
        news=science.apply(verb,i,season);break;
      case 'smoke':
        home.towns[0].food-=12;home.towns[0].wood-=8;
        smoke.remaining=2;news='Ensayo de ahumado iniciado en la aldea de origen.';break;
      case 'next':next();break;
      case 'explore':
        home.towns[0].food-=scoutCost();observe(i);
        news=owner(i)>0?'Contacto con otra comunidad. Ya podéis negociar.':'Terreno reconocido. La exploración no otorga control.';break;
      case 'build':t.wood-=8;t.space+=15;news='Cabañas terminadas. Hay 15 plazas nuevas.';break;
      case 'settle':depart(home,i);news='15 personas en camino. Llegarán la próxima estación.';break;
      case 'city':t.city=true;t.wood-=40;t.space+=40;news='El poblado es ahora una ciudad con 40 plazas nuevas.';break;
      case 'job':t.job=(t.job+1)%3;news='Reparto de trabajo actualizado.';break;
      case 'study':home.study=i;news='Aprendizaje elegido para las próximas dos estaciones.';break;
      case 'pact':pacts.add(i);news='Paso acordado. Podéis explorar desde sus aldeas conocidas.';break;
    }
    actions.push(action);
  }
  log?.actions.forEach((action,i)=>run(i,action));
  return {run,save:()=>JSON.stringify(version===1?{version,actions}:{version,tribe,actions,...(science?{seed}:{})}),view:()=>structuredClone({
    ...home,version,tribe,order,seed,science:science?.view(),scoutCost:scoutCost(),...(version===1?{}:{smoke:{...smoke,missing:missing()}}),loss:lossRate(home),season,news,turn:actions.length,choices:possible(),contacts:[...contacts],pacts:[...pacts],
    incoming:groups.slice(1).flatMap(g=>g.trip&&known.has(g.trip.id)?[g.trip.id]:[]),
    people:home.towns.reduce((a,t)=>a+t.n,home.trip?.n??0),
    towns:home.towns.map(t=>({...t,yield:harvest(home,t,season+1)})),
    cells:Array.from({length:35},(_,i)=>known.has(i)?owner(i):null)
  })};
}
