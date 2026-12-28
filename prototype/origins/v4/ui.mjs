import {capacityFor} from './travel.mjs';
import {game} from './game.mjs';
import {driver} from './clock.mjs';
const $=id=>document.getElementById(id);
const names=['Alba','Pinar','Vega','Nevero'];
const labels={planned:'Planificación',reserved:'Reserva',outbound:'En camino',arrived:'Llegada',
  recognition:'Reconocimiento',camp:'Campamento provisional',building:'Construcción',operational:'Operativo',
  returning:'Regreso',waiting:'Espera',completed:'Completado',cancelled:'Cancelado'};
const key='dirau.origins.v4';
let campaign=game(),state;
const speed=driver(()=>order({type:'advance',hours:1}),setTimeout,clearTimeout);
function pause(){
  $('speed').value='0';
  speed(0);
}
function report(text){$('notice').textContent=text}
function order(command){
  try{
    campaign.run(state.seq,command);
    report('');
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
  const job=t.job;
  const status=t.abandoned?'Abandonado':t.operational?'Operativo':'En fundación';
  return '<article id="town-'+t.id+'"><div class="line"><h3>'+t.name+'</h3>'+status+'</div>'+
    '<b>'+t.people+' habitantes · '+t.housing+' plazas</b><p>'+t.food+' raciones · '+t.wood+' haces · '+t.tools+' herramientas</p>'+
    '<small>Reservas · '+t.held.people+' personas, '+t.held.food+' raciones, '+t.held.wood+' haces, '+t.held.tools+' herramientas</small>'+
    '<p>Autonomía sin producción · '+(t.outlook.days??'—')+' días<br>Déficit diario · '+t.deficit+' raciones</p>'+
    (t.last?'<small>Última jornada · +'+t.last.food+' raciones, −'+t.last.consumed+' consumidas, +'+t.last.wood+' haces · Crecimiento '+t.outlook.prosperity+'/7 días</small>':'')+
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
  choices('node',t.lessons);
  const l=t.lessons[Number($('node').value)];
  $('lesson').innerHTML='<b>'+l.stage+' · '+l.progress+' %</b><progress value="'+l.progress+'" max="100"></progress>'+
    '<small>'+l.assigned+' personas · XP '+l.xp+' · '+(l.eta===null?'Sin estimación':l.eta+' días restantes')+'</small>'+
    '<p>'+(l.block||(l.available?'Disponible':'En curso'))+'</p>';
}
function capacity(){
  $('capacity').textContent='A pie · '+['food','wood','tools'].reduce((n,k)=>n+Number($(k).value),0)+' / '+capacityFor(Number($('people').value))+' unidades';
}
function relations(c){
  const panel=$('relations');
  panel.hidden=!c;
  if(!c){panel.replaceChildren();return}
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
  relations(state.contact);
  const h=state.clock.now;
  $('date').textContent='Estación '+(1+Math.floor(h/720))+' · Día '+(1+Math.floor(h%720/24))+' · '+String(h%24).padStart(2,'0')+':00';
  $('total').textContent=state.balance.people+' personas en total';
  $('towns').innerHTML=state.towns.map(village).join('');
  $('trips').innerHTML=state.trips.slice().reverse().map(trip).join('')||'Aún no hay expediciones.';
  const active=state.towns.filter(t=>t.operational);
  choices('from',active);
  choices('where',active);
  choices('to',names.map((name,id)=>({name,id})).filter(t=>t.id!==Number($('from').value)&&(t.id!==3||active.some(a=>a.id===3))));
  school();
  capacity();
}
$('route').oninput=capacity;
$('from').onchange=render;
$('where').onchange=$('node').onchange=school;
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
  order({type:'assign',id:Number($('where').value),node:Number($('node').value),people});
}
$('school').onsubmit=e=>{e.preventDefault();assign(Number($('scholars').value))};
$('stop').onclick=()=>assign(0);
$('speed').onchange=e=>speed(Number(e.target.value));
document.onvisibilitychange=()=>{if(document.hidden)pause()};
document.addEventListener('click',e=>{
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
  try{campaign=game(localStorage.getItem(key));render();report('Partida recuperada.')}
  catch{report('No hay una partida v4 válida. Conservas la actual.')}
};
$('reset').onclick=()=>{
  pause();
  if(confirm('¿Empezar de nuevo? Se conserva el último guardado.')){campaign=game();render();report('')}
};
render();
