const el=id=>document.getElementById(id);
const clans=['Dirau','Ardan','Lume','Nara'],colors=['#438457','#b66935','#80649a','#b28c33'];
const sites='Abedules Peña Hoces Nevero Cumbre Alto Pinar Fuente Prado Paso Manantial Encinas Bruma Lago Ocaso Brezal Sauce Alba Vado Loma Aurora Junco Robles Huerta Vega Cerro Miel Zarzas Jara Linde Colina Soto Fresno Cauce Estero'.split(' ');
const descriptions=['Permite construir cabañas y cortar más madera.','Mejora el aprovechamiento de la comida.','Reduce las pérdidas de alimentos del 10 % al 2 %.','Permite priorizar bayas o madera en cada aldea.'];
const label=i=>String.fromCharCode(65+i%7)+(1+Math.floor(i/7));
const order=(id,title)=>'<button data-order="'+id+'">'+title+'</button>';
const pick=(i,title)=>'<button class="soft" data-pick="'+i+'">'+title+'</button>';
let names=clans,game=origins(),selected=17,revision=0;
function point(x,y){
  return [x*100+(x===0||x===7?0:Math.round(20*Math.sin(x*11+y*7))),y*96+(y===0||y===5?0:Math.round(18*Math.cos(y*13+x*8)))];
}
function outline(i){
  const x=i%7,y=Math.floor(i/7);
  const corners=[point(x,y),point(x+1,y),point(x+1,y+1),point(x,y+1)];
  const line=[];
  corners.forEach(([a,b],k)=>{
    const [c,d]=corners[(k+1)%4];
    line.push([a,b]);
    for(let n=1;n<10;n++){
      const u=Math.round((a*(10-n)+c*n)/10),v=Math.round((b*(10-n)+d*n)/10);
      line.push([u+(k%2?Math.round(5*Math.sin(v*.2+u)):0),v+(k%2?0:Math.round(5*Math.sin(u*.32+v)))]);
    }
  });
  return 'M'+line.join(' L')+'Z';
}
const paths=Array.from({length:35},(_,i)=>outline(i));
function draw(s){
  const defs='<defs><filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".48" numOctaves="3" stitchTiles="stitch"/></filter>'+
    '<g id="fir"><path d="M0 4V-6" stroke="#433e26" stroke-width="3"/><path d="M-9 0L-4 -9H-7L0 -23L7 -9H4L9 0Z" fill="#375548"/><path d="M0 -23L7 -9H4L9 0H0Z" fill="#233e35"/></g>'+
    '<g id="rock"><path d="M-23 4L0 -28L24 4Z" fill="#82735b"/><path d="M0 -28L24 4L4 0Z" fill="#504f43"/><path d="M-11 -12L0 -28L10 -15L3 -17L0 -12L-5 -16Z" fill="#f3ead0"/></g>'+
    '<g id="hut" stroke="#3b3726" stroke-width="1.5"><path d="M-12 -9H12V6H-12Z" fill="#f6d595"/><path d="M-17 -8L0 -24L17 -8Z" fill="#a45431"/><path d="M-3 -5H3V6H-3Z" fill="#4a3721"/></g></defs>';
  let ground='',marks='';
  for(const [i,k] of s.cells.entries()){
    const x=i%7*100+50,y=Math.floor(i/7)*96+48;
    const fill=k===null?'#394947':k===-1?'#b9b9a8':colors[k];
    const title=k===null?'Sin explorar':sites[i]+' · '+(k<0?(s.incoming.includes(i)||s.trip?.id===i?'En ruta':'Libre'):names[k]);
    ground+='<path d="'+paths[i]+'" fill="'+fill+'" stroke="#253a34" stroke-opacity=".48" stroke-width="1.5" role="button" tabindex="0" aria-label="'+label(i)+' '+title+'" data-pick="'+i+'"/>';
    const icon=(what,a,b)=>'<use href="#'+what+'" x="'+(x+a)+'" y="'+(y+b)+'"/>';
    if(k===null){
      if(s.choices.includes('explore:'+i))marks+='<text x="'+x+'" y="'+(y+6)+'" fill="#c6d3bf" font-size="26" text-anchor="middle">?</text>';
    }else if(k>=0){
      const city=s.towns.find(t=>t.id===i)?.city;
      marks+=icon('hut',-11,-2)+icon('hut',11,4)+(city?icon('hut',4,-19):'')+'<text class="marker" x="'+x+'" y="'+(y+28)+'">'+names[k]+'</text>';
    }else{
      const type=terrain(i);
      if(type==='Bosque')marks+=icon('fir',-16,3)+icon('fir',1,-7)+icon('fir',16,5);
      if(type==='Sierra')marks+=icon('rock',-9,-3)+icon('rock',9,1);
      if(type==='Pradera')marks+='<path d="M-20 1l-6 -10m6 10l5 -15M4 1l-4 -11m4 11l8 -16" transform="translate('+x+' '+y+')" stroke="#696b47" stroke-width="3"/>';
      marks+='<text x="'+x+'" y="'+(y+25)+'" text-anchor="middle" fill="#213b34" font-size="17" font-weight="650">'+(s.trip?.id===i?'En viaje':s.incoming.includes(i)?'En ruta':sites[i])+'</text>';
    }
  }
  const river='M270 -10Q290 39 252 92T269 189Q294 225 343 249T390 334Q386 365 453 394T492 500';
  el('origin-map').innerHTML='<svg viewBox="0 0 700 480" aria-label="Territorios del valle">'+defs+ground+'<g pointer-events="none"><path d="'+river+'" stroke="#233d3d" stroke-width="10" fill="none"/><path d="'+river+'" stroke="#86bcbc" stroke-width="6" fill="none"/><rect width="700" height="480" filter="url(#grain)" opacity=".24"/>'+marks+'<path d="'+paths[selected]+'" stroke="#ffd079" fill="none" stroke-width="4"/></g></svg>';
  const swatch=(color,title)=>'<span><i style="background:'+color+'"></i>'+title+'</span>';
  el('key').innerHTML=swatch(colors[0],names[0])+swatch('#b9b9a8','Libre')+swatch('#394947','Sin explorar')+s.contacts.map(k=>swatch(colors[k],names[k])).join('');
}
function network(s){
  const graph='<svg viewBox="0 0 310 158" role="img" aria-label="Herramientas permite división del trabajo. Fuego permite conservación. Ahumado requiere fuego y además herramientas o conservación.">'+
    '<path d="M75 26V79M235 26V79M75 26L155 135L235 26M235 79L155 135" fill="none" stroke="#718a76" stroke-width="2"/>'+
    ['Herramientas','Fuego','Conservación','Oficios','Ahumado'].map((name,i)=>{
      const [x,y]=[[75,26],[235,26],[235,79],[75,79],[155,135]][i];
      const done=i===4?s.smoke.done:s.learned.includes(i);
      const idea=i===4?s.smoke.idea:s.study===i;
      return '<g transform="translate('+x+' '+y+')"><rect x="-61" y="-16" width="122" height="32" rx="8" fill="'+(done?'#235443':idea?'#f4c778':'#d0d7ca')+'"/><text text-anchor="middle" y="5" font-size="14" fill="'+(done?'white':'#1c362b')+'">'+name+'</text></g>';
    }).join('')+'</svg>';
  const h=s.smoke;
  const status=h.done?'Aprendido · merma del 1 %':h.remaining?'Prueba en curso · faltan '+h.remaining+' estaciones':!h.idea?'Aún sin idea':'Idea tras perder comida';
  return graph+'<small>Verde · aprendido. Oro · idea o estudio en curso.</small><div class="ledger"><strong>Ahumado · '+status+'</strong>'+
    (h.done||h.remaining?'':'<p>Fuego y una de dos vías, herramientas o conservación. La prueba consume 8 haces y 12 raciones en '+sites[s.towns[0].id]+' durante dos estaciones.</p>'+
    (h.missing.length?'<small>Falta '+h.missing.join(', ')+'.</small>':order('smoke','Probar el ahumado')))+'</div>';
}
let selectedNode=1,scienceScreen=false;
const positions=[[50,12],[17,12],[17,37],[50,37],[17,62],[83,12],[83,37],[83,62],[50,62],[50,87]];
function inspectScience(s){
  const q=s.science;
  if(!q)scienceScreen=false;
  el('origin-nav').hidden=!q;
  el('science-panel').hidden=!scienceScreen;
  el('valley-panel').hidden=scienceScreen;
  for(const btn of el('origin-nav').children){
    const active=(btn.dataset.screen==='science')===scienceScreen;
    btn.className=active?'':'soft';btn.setAttribute('aria-pressed',String(active));
  }
  if(!q)return;
  const nodes=q.nodes,selectedTech=nodes[selectedNode];
  const phase=n=>n.done?'Dominio':n.remaining?'Ensayo':n.idea?'Idea':'Sin idea';
  const link=j=>'<button class="soft" data-node="'+j+'">'+nodes[j].name+(nodes[j].done?' ✓':'')+'</button>';
  const outgoing=[];
  let paths='',buttons='';
  nodes.forEach((n,j)=>{
    const [x,y]=positions[j];
    for(const options of n.requires)for(const predecessor of options){
      const [u,v]=positions[predecessor];
      if(predecessor===selectedNode)outgoing.push(link(j));
      const lit=j===selectedNode||predecessor===selectedNode;
      const via=({'1-4':'L1 22V54','1-8':'L33 23V51','0-6':'L67 14V27','3-9':'L66 48V77','5-9':'L99 24V76','0-4':'L33 30V50'})[predecessor+'-'+j]||'';
      paths+='<path d="M'+u+' '+v+via+'L'+x+' '+y+'" fill="none" stroke="'+(lit?'#ffcd79':'#9dbeb4')+'" stroke-width="'+(lit?3:1.5)+'" vector-effect="non-scaling-stroke" '+(options.length>1?'stroke-dasharray="5 4"':'')+'/>';
    }
    const cls=n.done?'made':n.remaining?'practice':n.idea?'idea':'';
    buttons+='<button class="'+cls+'" data-node="'+j+'" style="left:'+x+'%;top:'+y+'%" aria-pressed="'+(j===selectedNode)+'">'+n.name+'<span>'+phase(n)+'</span></button>';
  });
  el('science-map').innerHTML='<div class="stamp">Red de saberes · '+s.learned.length+' / '+nodes.length+'</div><div class="web"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">'+paths+'</svg>'+buttons+'</div><p>Selecciona una práctica para ver sus requisitos. Las líneas discontinuas indican alternativas.</p>';
  const n=selectedTech,f=q.fields[n.field];
  const needs=n.requires.map(or=>or.length===1?link(or[0]):'('+or.map(link).join(' o ')+')').join(' y ');
  const opportunity=['Practicar la talla','Ver un rayo, un incendio o experimentar con la fricción','Observar pérdidas de comida','Organizar el trabajo','Observar pérdidas de comida','Seguir rastros','Recoger semillas','Dominar la siembra','Vigilar el entorno','Dominar las señales'];
  const status=n.done?'Práctica incorporada a la comunidad.':n.remaining?'En ensayo · '+n.remaining+(n.remaining===1?' estación pendiente.':' estaciones pendientes.'):!n.idea?'Observación necesaria · '+opportunity[selectedNode]+'.':n.missing.length?'Falta · '+n.missing.join(' · '):'Idea lista. El grupo ensayará primero las ideas viables más antiguas.';
  el('science-detail').innerHTML='<div class="stamp">'+phase(n)+' · '+f.name+'</div><h2>'+n.name+'</h2><p>'+n.effect+'</p><p class="news">'+status+'</p>'+
    (n.idea?'<p>'+n.idea+' · estación '+n.since+'</p>':'<p>'+f.role+' · '+(n.chance? n.chance+' % de probabilidad por estación':'aún sin ocasión')+'</p>')+
    (n.taught?'<p>La explicación puede acortar el ensayo.</p>':'')+
    '<small>'+(n.wood||n.food?'Ensayo · '+n.wood+' haces y '+n.food+' raciones en '+sites[s.towns[0].id]+'. Se respeta la reserva de comida.':'Se utilizan materiales comunes del entorno.')+'</small>'+
    (needs?'<div class="ledger">Requiere '+needs+'</div>':'')+(outgoing.length?'<div class="ledger">Contribuye a '+outgoing.join('')+'</div>':'');
  el('science-people').innerHTML='<div class="stamp">Práctica y experiencia</div><h2>Quién aprende</h2><p>Dedica más aprendices a un oficio. Vuelve a pulsar para repartirlos.</p><div class="group-list">'+q.fields.map((field,k)=>
    '<button data-order="focus:'+k+'" aria-pressed="'+(q.focus===k)+'" class="'+(q.focus===k?'':'soft')+'">'+field.role+'<span>'+field.people+' personas · '+q.xp[k]+'/16 de experiencia</span></button>').join('')+'</div>'+
    '<div class="ledger"><strong>Enseñanza oral · '+q.school+'/6</strong><p>Invertir 4 raciones por estación mejora la transmisión de conocimientos. Con 4 niveles acorta los ensayos. Se pausa si falta comida.</p>'+
    (q.school===6?'Formación completa.':order('school',q.teaching?'Pausar enseñanza':'Financiar enseñanza'))+'</div>'+
    '<small>Ideas · +'+(q.school*2)+' puntos por enseñanza, +'+Math.min(10,s.learned.length*2)+' por saber acumulado y +'+q.bonus+' por comercio. La tribu puede progresar sin intercambios.</small>';
  el('science-log').innerHTML='<h2>Memoria de la tribu</h2>'+(q.history.length?'<ul class="know-log">'+q.history.map(e=>'<li>'+e.season+' · '+e.message+'</li>').join('')+'</ul>':'Las primeras observaciones llegarán al pasar de estación.');
}
function exchange(s,k){
  if(!s.science)return '';
  const r=s.science.relations[k],can=verb=>s.choices.includes(verb+':'+k);
  return '<small>Confianza '+(r?.trust??0)+'/10 · con paso acordado aumenta cada estación. Desde 6 podéis enseñaros técnicas si autorizas el intercambio.</small>'+
    (can('trade')?order('trade:'+k,'Trueque · 3 raciones por 1 haz'):'')+
    (can('teach')?order('teach:'+k,r.sharing?'Dejar de compartir':'Compartir saberes mutuamente'):'')+
    (can('spy')?'<details><summary>Observación encubierta</summary><p>Cuesta 6 raciones. Si se descubre, perdéis hasta 4 de confianza y se suspende la enseñanza. Solo se puede obtener una pista.</p>'+order('spy:'+k,'Enviar observadores')+'</details>':'');
}

function render(){
  const s=game.view(),can=id=>s.choices.includes(id),i=selected,k=s.cells[i];
  names=s.order.map(k=>clans[k]);
  el('choose-clan').value=String(s.tribe);
  const season=['Primavera','Verano','Otoño','Invierno'][s.season%4];
  el('when').innerHTML='<b>'+season+'</b><br>Año '+(1+Math.floor(s.season/4));
  el('origin-population').innerHTML='<b>'+s.people+'</b><br>Habitantes';
  el('count').innerHTML='<b>'+s.towns.length+'</b><br>Núcleos';
  el('origin-news').textContent=s.news;
  draw(s);inspectScience(s);
  let detail='';
  if(k===null)detail=can('explore:'+i)?order('explore:'+i,'Explorar · '+s.scoutCost+' raciones de '+sites[s.towns[0].id]):'Explora primero un lugar vecino marcado con ? o acuerda el paso con otra tribu.';
  else if(k===0)detail='Tu territorio. Selecciona una tierra gris para fundar otra aldea o un signo de interrogación para explorar.';
  else if(k>0)detail='Territorio de '+names[k]+'. '+(s.pacts.includes(k)?'Paso acordado.':'Puedes negociar el paso en Diplomacia.');
  else if(s.incoming.includes(i))detail='Otra expedición va hacia este lugar. Al llegar se establecerá el contacto.';
  else if(s.trip)detail='Expedición en camino a '+sites[s.trip.id]+'.';
  else detail='<p>Necesitas una aldea contigua con 60 habitantes, 30 raciones y 10 haces. Salen 15 personas y llegan la próxima estación.</p>'+(can('settle:'+i)?order('settle:'+i,'Enviar 15 habitantes'):'Amplía las cabañas y deja crecer la población junto a esta parcela.');
  el('place').innerHTML='<div class="stamp">'+label(i)+' · '+(k===null?'Sin explorar':terrain(i))+'</div><h2>'+(k===null?'Territorio desconocido':sites[i])+'</h2>'+detail;
  el('camp').innerHTML='<div class="stamp">Tu tribu · '+names[0]+'</div>'+s.towns.map(t=>
    '<div class="ledger"><div class="row"><h2>'+sites[t.id]+'</h2>'+pick(t.id,'Ver mapa')+'</div><small>'+(t.city?'Ciudad':t.n>=60?'Pueblo':'Aldea')+' · '+t.n+' de '+t.space+' plazas</small>'+
    '<p class="supply">'+t.food+' raciones · '+t.wood+' haces de madera</p><small>Por estación · +'+t.yield.food+' de comida, −'+t.n+' de consumo y −'+s.loss+' % de merma. +'+t.yield.wood+' de madera.</small>'+
    '<p>'+(can('build:'+t.id)?order('build:'+t.id,'Cabañas +15 · 8 haces'):'Cabañas · necesitas herramientas y 8 haces.')+'</p>'+
    (can('job:'+t.id)?order('job:'+t.id,'Trabajo · '+['Mixto','Bayas','Madera'][t.job]):'')+
    (can('city:'+t.id)?order('city:'+t.id,'Fundar ciudad · 40 haces'):!t.city&&t.n>=60?'<small>Ciudad · 90 personas, 40 haces y los cuatro saberes básicos.</small>':'')+'</div>').join('')+
    (s.trip?'<p>En viaje a '+sites[s.trip.id]+' · 15 personas, 30 raciones y 10 haces.</p>':'');
  el('learning').innerHTML=s.science?'<h2>Tecnología</h2><p>'+s.learned.length+' saberes dominados · '+s.science.nodes.filter(n=>n.idea&&!n.done).length+' ideas pendientes</p><button data-screen="science">Explorar la red</button>':'<h2>Descubrimientos</h2>'+(s.version===2?network(s):'')+skills.map((name,j)=>{
    const learned=s.learned.includes(j),active=s.study===j;
    return '<div class="ledger"><strong>'+(learned?'✓ ':active?'◆ ':'')+name+'</strong><small>'+descriptions[j]+'</small>'+
      (active?'<b>En curso · '+s.progress+'/2 estaciones</b>':can('study:'+j)?order('study:'+j,'Aprender primero'):'')+'</div>';
  }).join('');
  el('talks').hidden=!s.contacts.length;
  el('talks').innerHTML=s.contacts.length?'<h2>Diplomacia</h2>'+s.contacts.map(c=>'<div class="ledger">'+names[c]+' · '+(can('pact:'+c)?order('pact:'+c,'Acordar paso'):'Paso acordado')+exchange(s,c)+'</div>').join(''):'';
}
el('origin').onclick=e=>{
  const control=e.target.closest('[data-node],[data-screen]');
  if(control){
    if(control.dataset.node!==undefined)selectedNode=Number(control.dataset.node);
    else scienceScreen=control.dataset.screen==='science';
    inspectScience(game.view());
    if(control.dataset.node!==undefined){
      el('science-map').querySelector('[aria-pressed=true]').focus({preventScroll:true});
      if(innerWidth<821)el('science-detail').scrollIntoView({block:'nearest'});
    }else el('origin-nav').scrollIntoView({block:'nearest'});
    return;
  }
  const b=e.target.closest('[data-order],[data-pick]');
  if(!b)return;
  if(b.dataset.pick!==undefined){
    selected=Number(b.dataset.pick);render();
    if(b.tagName==='BUTTON')el('origin-map').scrollIntoView({block:'center'});
    else if(innerWidth<821)el('place').scrollIntoView({block:'nearest'});
  }else{
    game.run(game.view().turn,b.dataset.order);revision++;render();
  }
};
el('origin-map').onkeydown=e=>{
  if(['Enter',' '].includes(e.key)&&e.target.hasAttribute('data-pick')){
    e.preventDefault();e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}));
    el('origin-map').querySelector('[data-pick="'+selected+'"]').focus();
  }
};
function tint(){
  colors[0]=['#438457','#256677','#974558'][el('dye').selectedIndex];
  render();
}
el('dye').onchange=tint;
function restart(tribe){
  if(!el('origin-seed').checkValidity()){el('origin-seed').closest('details').open=true;el('origin-seed').reportValidity();render();return;}
  selectedNode=1;game=origins(undefined,tribe,el('origin-seed').valueAsNumber);revision++;selected=game.view().towns[0].id;render();
}
el('choose-clan').onchange=e=>{
  if(!game.view().turn||confirm('¿Iniciar una partida nueva con otra tribu? Se perderán los cambios sin guardar.'))restart(Number(e.target.value));
  else render();
};
el('reset-tribe').onclick=()=>{
  if(confirm('¿Reiniciar Orígenes y perder los cambios sin guardar?')){
    restart(game.view().tribe);
  }
};
el('export-tribe').onclick=()=>{
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([JSON.stringify({...JSON.parse(game.save()),color:el('dye').value})],{type:'application/json'}));
  link.download='Dirau-Origenes.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);
};
el('import-tribe').onclick=()=>el('origin-file').click();
el('origin-file').onchange=async e=>{
  const file=e.target.files[0];e.target.value='';
  if(!file)return;
  const token=++revision;
  try{
    if(file.size>2000000)throw Error();
    const text=await file.text();
    if(token!==revision)return;
    const candidate=origins(text),color=JSON.parse(text).color??'0';
    if(!['0','1','2'].includes(color))throw Error();
    if(game.view().turn&&!confirm('¿Sustituir la partida de Orígenes?'))return;
    game=candidate;el('origin-seed').value=String(game.view().seed);selected=game.view().towns[0].id;el('dye').value=color;tint();
  }catch{if(token===revision)el('origin-news').textContent='Archivo de Orígenes no válido. Se conserva tu partida.';}
};
function lab(active){
  el('origin').hidden=active;
  document.querySelector('main').hidden=!active;
  window.scrollTo(0,0);
}
el('open-old').onclick=()=>lab(true);
el('back-home').onclick=()=>lab(false);
lab(new URLSearchParams(location.search).has('version'));
render();
