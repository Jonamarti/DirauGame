import {capacityFor} from './travel.mjs';
import {game} from './game.mjs';
import {driver} from './clock.mjs';
import {names,paintMap,paintTree} from './atlas.mjs';
const $=id=>document.getElementById(id);
const labels={planned:'Planificación',reserved:'Reserva',outbound:'En camino',arrived:'Llegada',
  recognition:'Reconocimiento',camp:'Campamento provisional',building:'Construcción',operational:'Operativo',
  returning:'Regreso',waiting:'Espera',completed:'Completado',cancelled:'Cancelado'};
const key='dirau.origins.v4';
let campaign=game(),state,tab='region',place=0,node=0,planning=true;
const tabs=[...document.querySelectorAll('[data-tab]')];
const speed=driver(()=>order({type:'advance',hours:1}),setTimeout,clearTimeout);
function rate(value){
  speed(value);
  document.querySelectorAll('[data-rate]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.rate===value));
  $('speed').value=[0,1].includes(value)?'':String(value);
  $('speed').classList.toggle('active',!!$('speed').value);
}
const pause=()=>rate(0);
function report(text){$('notice').textContent=text}
function order(command){
  try{
    campaign.run(state.seq,command);
    if(command.type==='plan'){planning=false;place=command.to}
    if(command.type!=='advance')report('');
    render();
  }catch(e){pause();report(e.message)}
}
function choices(id,items){
  const el=$(id),before=el.value;
  const html=items.map(t=>'<option value="'+t.id+'">'+t.name+'</option>').join('');
  if(el.innerHTML!==html){
    el.innerHTML=html;
    if(items.some(t=>String(t.id)===before))el.value=before;
  }
}
function button(label,type,id,item=''){
  return '<button data-type="'+type+'" data-id="'+id+'" data-item="'+item+'">'+label+'</button>';
}
function village(t){
  const pending=state.trips.find(p=>p.to===place&&['planned','reserved','outbound'].includes(p.phase));
  if(!t&&pending)return trip(pending);
  if(!t)return '<article><div class="kicker">'+(place===1?'Bosque':'Pradera')+'</div><h2>'+names[place]+'</h2>'+
    '<p>'+(place===1?'Abundan los haces de madera. Necesitarás suministros de comida.':'Tierra de cultivo. Lleva madera para construir el refugio.')+'</p>'+
    '<button data-send="'+place+'">Fundar en '+names[place]+'</button></article>';
  const job=t.job;
  const status=t.abandoned?'Abandonado':t.operational?'Operativo':'En fundación';
  return '<article id="town-'+t.id+'"><div class="line"><h3>'+t.name+'</h3>'+status+'</div>'+
    '<b>'+t.people+' habitantes · '+t.housing+' plazas</b><div class="stats">'+
    [[t.food,'Raciones'],[t.wood,'Haces'],[t.tools,'Herramientas']].map(([n,k])=>'<div><b>'+n+'</b>'+k+'</div>').join('')+'</div>'+
    (Object.values(t.held).some(Boolean)?'<small>Reservas · '+t.held.people+' personas, '+t.held.food+' raciones, '+t.held.wood+' haces, '+t.held.tools+' herramientas</small>':'')+
    '<p>Autonomía sin producción · '+(t.outlook.days??'—')+' días<br>Déficit diario · '+t.deficit+' raciones</p>'+
    (t.last?'<small>Última jornada · +'+t.last.food+' raciones, −'+t.last.consumed+' consumidas, +'+t.last.wood+' haces · Crecimiento '+t.outlook.prosperity+'/7 días</small>':'')+
    (t.abandoned?'':t.id===0?'<button data-send="0">Nueva expedición</button>':'<button data-send="'+t.id+'">Preparar suministros</button>')+
    (!t.operational?'':job?'<p>'+(job.item==='house'?'Vivienda':'Herramienta')+' · '+job.work+'/'+job.required+' jornadas'+
      (!job.work&&t.wood-t.held.wood<(job.item==='house'?8:2)?' · Falta madera':'')+'</p>':
      '<p class="row">'+button('Ampliar '+t.name,'craft',t.id,'house')+button('Fabricar herramienta','craft',t.id,'tool')+'</p>'+
      '<small>4 plazas por 8 haces y 4 jornadas. Una herramienta por 2 haces y 1 jornada tras difundir el saber.</small>')+'</article>';
}
function trip(p){
  const supply=p.kind==='supply';
  const actions={planned:['Reservar','reserve'],reserved:['Salir','depart']}[p.phase];
  return '<article><h3>'+names[p.from]+' → '+names[p.to]+'</h3><b>'+labels[p.phase]+
    (p.eta?' · en '+(p.eta-state.clock.now)+' h':'')+'</b><p>'+p.people+' personas · '+p.food+' raciones · '+p.wood+' haces · '+p.tools+' herramientas</p>'+
    (supply?'<small>Entregas · '+p.runs+' · Vuelta '+p.deliveredWood+' haces'+(p.repeat?' · Recurrente':'')+'</small>':
      '<progress value="'+p.workDone+'" max="'+p.workRequired+'"></progress><small>'+p.workDone+'/'+p.workRequired+' h · '+p.woodBuilt+'/'+p.woodRequired+' haces instalados</small>')+
    (p.blocked?'<p>'+({stock:'Faltan recursos o personas',wood:'Falta madera',site:'Sitio ocupado'})[p.blocked]+'</p>':'')+
    '<div class="row">'+(actions?button(...actions,p.id):'')+
    (p.cancelled||['completed','operational'].includes(p.phase)?'':button('Cancelar','cancel',p.id))+'</div></article>';
}
function school(){
  const t=state.towns.find(t=>t.id===Number($('where').value));
  const l=t.lessons[node];
  paintTree($('tree'),t.lessons,node);
  const needs=l.requires.map(group=>{
    const names=group.map(i=>t.lessons[i].name).join(' o ');
    return group.length>1&&l.requires.length>1?'('+names+')':names;
  });
  $('lesson').innerHTML='<div class="kicker">'+t.name+' · '+l.stage+'</div><h2>'+l.name+'</h2>'+
    (needs.length?'<div>Requiere '+needs.map(s=>'<b>'+s+'</b>').join(' y ')+'</div>':'')+
    (l.wood||l.food?'<small>Ensayo · '+l.wood+' haces y '+l.food+' raciones</small>':'')+
    '<div><b>'+l.progress+' %</b> · '+l.assigned+' personas · XP '+l.xp+'<progress value="'+l.progress+'" max="100"></progress></div>'+
    '<p>'+(l.block||(l.available?'Disponible':'En curso'))+'</p>'+
    (l.eta?'<small>Tiempo estimado · '+l.eta+' días</small>':'');
  $('assignment').hidden=l.done;
  $('stop').hidden=!l.assigned;
}
function capacity(){
  $('capacity').textContent='A pie · '+['food','wood','tools'].reduce((n,k)=>n+Number($(k).value),0)+' / '+capacityFor(Number($('people').value))+' unidades';
}
function relations(c){
  const panel=$('relations');
  if(!c){panel.innerHTML='<h2>Contacto</h2><p>Aún no hay noticias. Mantén presencia en Pinar hasta el cierre del día.</p>';return}
  const action=(id,label)=>'<button data-contact="'+id+'">'+label+'</button>';
  const buttons=c.language<24?(c.learning?'Aprendizaje en curso':action('learn','Aprender · 1 persona de Alba')):
    c.dispute?action('mediate','Pedir mediación'):
      (c.pass?action('union','Proponer unión voluntaria'):action('pact','Negociar el paso'))+
      action('claim','Reclamar uso exclusivo');
  panel.innerHTML='<h2>La ribera de Nevero</h2><small>Informe de la hora '+c.seen+' · '+(c.present?'Contacto local':'Contacto interrumpido')+'</small>'+
    '<p>'+c.message+'</p><p>Lengua · '+c.language+'/24 h · Confianza '+c.trust+'/2</p>'+
    '<p>Control · '+c.control+'<br>Soberanía · '+c.sovereignty+'<br>Paso · '+(c.pass?'compartido':'sin acuerdo')+'</p>'+
    (c.pending?'<p>Respuesta en '+(c.pending.at-state.clock.now)+' h</p>':
      c.present&&c.sovereignty==='Nara'?'<div class="row">'+buttons+'</div>':'');
}
function render(){
  state=campaign.view();
  const h=state.clock.now;
  $('day').textContent='E'+(1+Math.floor(h/720))+' · D'+(1+Math.floor(h%720/24));
  $('hour').textContent=String(h%24).padStart(2,'0')+':00';
  $('total').textContent=state.balance.people+' personas';
  $('workspace').dataset.view=tab;
  for(const b of tabs){
    const active=b.dataset.tab===tab;
    b.setAttribute('aria-selected',active);
    b.tabIndex=active?0:-1;
    if(active)$('workspace').setAttribute('aria-label',b.textContent);
  }
  $('region').hidden=tab==='tech';
  $('tree-panel').hidden=tab!=='tech';
  $('towns').hidden=tab!=='region';
  $('travel').hidden=tab!=='travel';
  $('technology').hidden=tab!=='tech';
  $('relations').hidden=tab!=='contact';
  const towns=state.towns.filter(t=>t.operational);
  choices('from',towns);
  choices('where',towns);
  choices('to',names.map((name,id)=>({name,id})).filter(t=>t.id!==Number($('from').value)&&(t.id!==3||towns.some(a=>a.id===3))));
  if(tab==='tech'){school();return}
  paintMap($('map'),state,place);
  if(tab==='region'){
    const t=state.towns.find(t=>t.id===place);
    const html=village(t);
    if($('towns').innerHTML!==html)$('towns').innerHTML=html;
  }else if(tab==='contact')relations(state.contact);
  else{
    $('travel-mode').textContent=planning?'Ver viajes':'Nuevo viaje';
    $('route').hidden=!planning;
    $('trips').hidden=planning;
    const all=state.trips.slice().reverse();
    const ended=p=>['completed','operational','cancelled'].includes(p.phase);
    const html=[...all.filter(p=>!ended(p)),...all.filter(ended)].map(trip).join('')||'<p>Aún no hay expediciones.</p>';
    if($('trips').innerHTML!==html)$('trips').innerHTML=html;
    capacity();
  }
}
function selectTab(name){
  tab=name;
  if(tab==='travel')planning=!state.trips.length;
  if(tab==='tech'&&state.towns.some(t=>t.id===place&&t.operational))$('where').value=place;
  report('');
  render();
}
function pickPlace(id){
  place=id;
  selectTab(id===3&&!state.towns.some(t=>t.id===id)?'contact':'region');
}
function prepare(id){
  tab='travel';planning=true;
  $('from').value=0;
  render();
  if(id)$('to').value=id;
  else $('to').selectedIndex=0;
  const supply=state.towns.some(t=>t.id===Number($('to').value));
  const goods=supply?{people:2,food:12,wood:4}:{people:4,food:22,wood:10};
  for(const [k,v] of Object.entries({...goods,tools:0,backWood:0}))$(k).value=v;
  $('repeat').checked=false;
  capacity();
}
$('travel-mode').onclick=()=>{planning=!planning;render()};
$('route').oninput=capacity;
$('from').onchange=render;
$('where').onchange=school;
$('preset').onclick=()=>{
  Object.entries({people:2,food:12,wood:4,tools:0,backWood:0}).forEach(([k,v])=>$(k).value=v);
  capacity();
};
$('route').onsubmit=e=>{
  e.preventDefault();
  const a={type:'plan',repeat:$('repeat').checked};
  for(const k of ['from','to','food','wood','people','tools','backWood'])a[k]=Number($(k).value);
  order(a);
};
function assign(people){
  order({type:'assign',id:Number($('where').value),node,people});
}
$('school').onsubmit=e=>{e.preventDefault();assign(Number($('scholars').value))};
$('stop').onclick=()=>assign(0);
$('speed').onchange=e=>rate(Number(e.target.value));
document.onvisibilitychange=()=>{if(document.hidden)pause()};
document.addEventListener('keydown',e=>{
  if(e.key==='Escape')$('file').open=false;
  if(e.target.matches('[data-place]')&&['Enter',' '].includes(e.key)){
    e.preventDefault();pickPlace(+e.target.dataset.place);
  }
  if(e.target.matches('[data-tab]')&&['ArrowLeft','ArrowRight'].includes(e.key)){
    e.preventDefault();
    const b=tabs[(tabs.indexOf(e.target)+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length];
    b.click();b.focus();
  }
});
document.addEventListener('click',e=>{
  if(!e.target.closest('#file')||e.target.matches('#file button'))$('file').open=false;
  const d=e.target.dataset;
  if(d.tab&&d.tab!==tab)selectTab(d.tab);
  if(d.rate!==undefined)rate(+d.rate);
  if(d.node!==undefined){node=+d.node;school()}
  if(d.send!==undefined)prepare(+d.send);
  const site=e.target.closest('[data-place]');
  if(site)pickPlace(+site.dataset.place);
  const {step,type,id,item}=e.target.dataset;
  if(e.target.dataset.contact)order({type:'contact',action:e.target.dataset.contact});
  if(step!==undefined)order(+step?{type:'advance',hours:+step}:{type:'next'});
  if(type)order({type,id:Number(id),item});
});
$('save').onclick=()=>{
  try{localStorage.setItem(key,campaign.save());report('Partida guardada en este navegador.')}
  catch{report('No se pudo guardar en este navegador.')}
};
$('load').onclick=()=>{
  pause();
  try{campaign=game(localStorage.getItem(key));place=campaign.view().trips.at(-1)?.to??0;selectTab('region');report('Partida recuperada.')}
  catch{report('No hay una partida v4 válida. Conservas la actual.')}
};
$('reset').onclick=()=>{
  pause();
  if(confirm('¿Empezar de nuevo? Se conserva el último guardado.')){campaign=game();place=0;node=0;selectTab('region')}
};
pause();
render();
