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
function render(){
  const s=game.view(),can=id=>s.choices.includes(id),i=selected,k=s.cells[i];
  names=s.order.map(k=>clans[k]);
  el('choose-clan').value=String(s.tribe);
  const season=['Primavera','Verano','Otoño','Invierno'][s.season%4];
  el('when').innerHTML='<b>'+season+'</b><br>Año '+(1+Math.floor(s.season/4));
  el('origin-population').innerHTML='<b>'+s.people+'</b><br>Habitantes';
  el('count').innerHTML='<b>'+s.towns.length+'</b><br>Núcleos';
  el('origin-news').textContent=s.news;
  draw(s);
  let detail='';
  if(k===null)detail=can('explore:'+i)?order('explore:'+i,'Explorar · 5 raciones de '+sites[s.towns[0].id]):'Explora primero un lugar vecino marcado con ? o acuerda el paso con otra tribu.';
  else if(k===0)detail='Tu territorio. Selecciona una tierra gris para fundar otra aldea o un signo de interrogación para explorar.';
  else if(k>0)detail='Territorio de '+names[k]+'. '+(s.pacts.includes(k)?'Paso acordado.':'Puedes negociar el paso en Diplomacia.');
  else if(s.incoming.includes(i))detail='Otra expedición va hacia este lugar. Al llegar se establecerá el contacto.';
  else if(s.trip)detail='Expedición en camino a '+sites[s.trip.id]+'.';
  else detail='<p>Necesitas una aldea contigua con 60 habitantes, 30 raciones y 10 haces. Salen 15 personas y llegan la próxima estación.</p>'+(can('settle:'+i)?order('settle:'+i,'Enviar 15 habitantes'):'Amplía las cabañas y deja crecer la población junto a esta parcela.');
  el('place').innerHTML='<div class="stamp">'+label(i)+' · '+(k===null?'Sin explorar':terrain(i))+'</div><h2>'+(k===null?'Territorio desconocido':sites[i])+'</h2>'+detail;
  el('camp').innerHTML='<div class="stamp">Tu tribu · '+names[0]+'</div>'+s.towns.map(t=>
    '<div class="ledger"><div class="row"><h2>'+sites[t.id]+'</h2>'+pick(t.id,'Ver mapa')+'</div><small>'+(t.city?'Ciudad':t.n>=60?'Pueblo':'Aldea')+' · '+t.n+' de '+t.space+' plazas</small>'+
    '<p class="supply">'+t.food+' raciones · '+t.wood+' haces de madera</p><small>Por estación · +'+t.yield.food+' de bayas, −'+t.n+' de consumo y −'+s.loss+' % de merma. +'+t.yield.wood+' de madera.</small>'+
    '<p>'+(can('build:'+t.id)?order('build:'+t.id,'Cabañas +15 · 8 haces'):'Cabañas · necesitas herramientas y 8 haces.')+'</p>'+
    (can('job:'+t.id)?order('job:'+t.id,'Trabajo · '+['Mixto','Bayas','Madera'][t.job]):'')+
    (can('city:'+t.id)?order('city:'+t.id,'Fundar ciudad · 40 haces'):!t.city&&t.n>=60?'<small>Ciudad · 90 personas, 40 haces y los cuatro saberes.</small>':'')+'</div>').join('')+
    (s.trip?'<p>En viaje a '+sites[s.trip.id]+' · 15 personas, 30 raciones y 10 haces.</p>':'');
  el('learning').innerHTML='<h2>Descubrimientos</h2>'+network(s)+skills.map((name,j)=>{
    const learned=s.learned.includes(j),active=s.study===j;
    return '<div class="ledger"><strong>'+(learned?'✓ ':active?'◆ ':'')+name+'</strong><small>'+descriptions[j]+'</small>'+
      (active?'<b>En curso · '+s.progress+'/2 estaciones</b>':can('study:'+j)?order('study:'+j,'Aprender primero'):'')+'</div>';
  }).join('');
  el('talks').hidden=!s.contacts.length;
  el('talks').innerHTML=s.contacts.length?'<h2>Diplomacia</h2>'+s.contacts.map(c=>'<div class="ledger">'+names[c]+' · '+(can('pact:'+c)?order('pact:'+c,'Acordar paso'):'Paso acordado')+'</div>').join(''):'';
}
el('origin').onclick=e=>{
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
  game=origins(undefined,tribe);revision++;selected=game.view().towns[0].id;render();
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
    game=candidate;selected=game.view().towns[0].id;el('dye').value=color;tint();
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
