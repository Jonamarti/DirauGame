// Display geometry only. All demographic and military values come from the campaign.
const borderLands={
  west:{label:[-58,49],color:'#cc8d60',sites:[[22,103],[-18,101],[-61,114]],
    coast:'M-140 -45L-82 -30 -90 -21 -65 -13 -61 0 -43 4 -46 15 -13 21 -20 36 -7 46 -20 66 -32 68 -28 86 -42 93 -26 108 -32 122 -50 129 -38 140 -56 147 -61 168 -85 176 -71 188 -86 200 -80 211 -105 221 -104 244 -140 247Z'},
  east:{label:[413,108],color:'#b8a2cd',sites:[[297,115],[338,139],[387,156]],
    coast:'M490 -70L422 -43 420 -16 396 -4 402 7 367 21 381 34 365 48 373 62 351 71 345 94 329 101 334 113 308 132 318 155 307 175 321 187 319 211 341 202 347 219 367 231 374 255 399 276 490 275Z'},
  union:{label:[235,-76],color:'#d9ba75',sites:[[157,29],[145,-10],[118,-53]],
    coast:'M-140 -125H490V-90L445 -72 400 -82 371 -52 354 -60 333 -44 307 -49 298 -24 273 -27 250 -11 226 -16 199 -4 184 -12 168 5 152 -1 139 8 130 -15 110 -16 95 -35 75 -27 71 -37 36 -33 28 -51 11 -49 3 -65 -25 -60 -44 -72 -88 -66 -140 -80Z'}
};
const villages=[
  ['Sierra',79,51],['Pastos',138,80],['Monte',206,71],['Aserraderos',264,64],
  ['Puerto',66,116],['Industria',112,129],['Cultivos',163,139],['Mercado',222,130],
  ['Comercio',120,176],['Astilleros',235,190]
];
const provinceCenters=[[106,66],[231,86],[91,144],[197,115],[173,193]];
const coastPaths=()=>[...document.querySelectorAll('#game-panel [data-province]')];
// Fixed coordinates keep administrative boundaries and old saves stable.
// Value noise adapted from MapLab. This shading never consumes the campaign RNG.
function terrainTexture(){
  const canvas=document.createElement('canvas'),w=700,h=460;
  canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext('2d');
  if(!ctx)return '';
  const image=ctx.createImageData(w,h),pixels=image.data;
  function sample(x,y){
    let a=42^Math.imul(x,374761393)^Math.imul(y,668265263);
    a=Math.imul(a^(a>>>13),1274126177);
    return ((a^(a>>>16))>>>0)/4294967296;
  }
  function noise(x,y){
    const i=Math.floor(x),j=Math.floor(y);
    let u=x-i,v=y-j;
    u=u*u*(3-2*u);v=v*v*(3-2*v);
    return (sample(i,j)*(1-u)+sample(i+1,j)*u)*(1-v)+
      (sample(i,j+1)*(1-u)+sample(i+1,j+1)*u)*v;
  }
  const elevation=new Float32Array(w*h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const belt=Math.exp(-(((y-85-27*Math.sin(x/54))/87)**2));
    let ridge=0;
    for(let scale=80;scale>=2;scale/=2){
      ridge+=scale*(1-Math.abs(2*noise(x/scale,y/scale)-1));
    }
    const i=y*w+x;
    elevation[i]=ridge*(.28+1.15*belt);
    const slope=2*elevation[i]-elevation[i-(x?1:0)]-elevation[i-(y?w:0)];
    const light=16*slope+(sample(x,y)-.5)*18;
    pixels[4*i]=light>0?255:24;
    pixels[4*i+1]=light>0?248:43;
    pixels[4*i+2]=light>0?211:32;
    pixels[4*i+3]=Math.min(115,Math.abs(light));
  }
  ctx.putImageData(image,0,0);
  return canvas.toDataURL();
}
let terrainPattern;
function shadeLand(svg){
  if(terrainPattern===undefined)terrainPattern=terrainTexture();
  if(!terrainPattern)return;
  const ns='http://www.w3.org/2000/svg';
  const id='land-'+svg.parentNode.id;
  const defs=document.createElementNS(ns,'defs');
  const pattern=document.createElementNS(ns,'pattern');
  pattern.id=id;
  pattern.setAttribute('patternUnits','userSpaceOnUse');
  const texture=document.createElementNS(ns,'image');
  texture.setAttribute('href',terrainPattern);
  for(const node of [pattern,texture]){
    node.setAttribute('width','350');node.setAttribute('height','230');
  }
  pattern.append(texture);defs.append(pattern);svg.prepend(defs);
  const relief=document.createElementNS(ns,'path');
  relief.setAttribute('fill','url(#'+id+')');
  relief.setAttribute('pointer-events','none');
  relief.setAttribute('d',[...svg.querySelectorAll('[data-ground]')].map(path=>path.getAttribute('d')).join(' '));
  svg.querySelector('[data-relief]').before(relief);
}

const peaks=[[73,39],[87,34],[100,39],[111,30],[120,41],[136,46],[152,56],[224,44],[254,50],[269,55]];
function relief(regional){
  let result='<g data-relief pointer-events="none">'+el('land-detail').innerHTML;
  const mountains=regional?[...peaks,[-89,75],[-70,81],[-55,70],[351,186],[374,191],[393,198],[409,180],[78,-63],[99,-68],[143,-53],[161,-49],[182,-51]]:peaks;
  for(const [x,y] of mountains){
    result+='<g transform="translate('+x+' '+y+')"><path d="M-11 7L-3 -5 0 -9 11 7 2 5 -4 8Z" fill="#847961" stroke="#514e40" stroke-width=".6"/><path d="M0 -9L-1 0 -6 6 -11 7Z" fill="#cabe99"/><path d="M-5 -2L0 -9 5 -2 1 -4 -1 -2 -2 -4Z" fill="#fff5da"/></g>';
  }
  for(const [x,y] of [[188,61],[256,86],[277,76],[94,87],[126,109],[223,155],[205,182],...(regional?[[383,71],[417,133],[-84,145],[216,-42],[286,-64]]:[])]){
    for(let i=0;i<20;i++){
      const dx=x+(i*17%27)-14,dy=y+Math.floor(i/5)*4-8;
      result+='<path d="M'+dx+' '+dy+'l-3 6h6z" fill="'+(i%2?'#37604d':'#4c7656')+'" stroke="#2b4a3e" stroke-width=".4"/>';
    }
  }
  return result+'</g>';
}
function landBase(regional){
  const paths=coastPaths().map(shape=>shape.getAttribute('d'));
  if(regional)paths.push(...Object.values(borderLands).map(l=>l.coast));
  return '<g fill="#e2ce98" stroke-linejoin="round" pointer-events="none">'+
    [16,9,4].map((width,i)=>'<path d="'+paths.join(' ')+'" stroke="'+['#337e8b','#559c9b','#b5d4bd'][i]+'" stroke-width="'+width+'"/>').join('')+
    '<path d="M36 149l-5 7 -8 -2 5 -8zM301 200l8 3 -3 8 -6 -3zM65 193l8 1 -1 4 -7 2z" stroke="#abcfb9"/></g>';
}
function bindChart(svg,selector,action){
  for(const node of svg.querySelectorAll(selector)){
    node.onclick=()=>action(node);
    node.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();node.onclick();}};
  }
}
function drawMap(c){
  const layer=el('mini-layer').value,svg=el('mini-map');
  let land=landBase(false),names='';
  for(const [i,shape] of coastPaths().entries()){
    const id=shape.dataset.province,p=c.provinces[id],[x,y]=provinceCenters[i];
    const value=p[layer]===null?'—':fmt(p[layer])+(layer==='people'?'':'%');
    const fill=layer==='rate'?(p.rate>8?'#d78454':'#dac680'):layer==='people'?'hsl(160 36% '+(89-p.people/600)+'%)':
      p.support>=60?'#72a976':p.support>=50?'#acbf7e':'#d7ad6e';
    land+='<g data-place="'+id+'" role="button" tabindex="0" aria-label="'+p.name+' '+value+'"><path data-ground d="'+shape.getAttribute('d')+'" fill="'+fill+'" stroke="#425043" stroke-width="1"/></g>';
    names+='<g transform="translate('+x+' '+y+')" pointer-events="none"><rect x="-32" y="-8" width="64" height="16" rx="3" fill="#132f35" stroke="#efd89e" stroke-width=".55"/><text text-anchor="middle" y="3" font-size="9" fill="#fff5d5">'+p.name+' · '+value+'</text></g>';
  }
  const zone=el('district');
  function detail(){
    const rows=c.rows.filter(r=>r.zone===zone.value);
    const people=sum(rows.map(r=>r.people));
    el('district-info').textContent=c.provinces[rows[0].province].name+' · '+fmt(people)+' habitantes · '+rows[0].support+' % de apoyo';
    for(const node of svg.querySelectorAll('[data-zone]'))node.setAttribute('aria-pressed',String(node.dataset.zone===zone.value));
  }
  svg.innerHTML=land+relief(false)+names+villages.map(([name,x,y])=>
    '<g data-zone="'+name+'" role="button" tabindex="0" aria-label="'+name+'" transform="translate('+x+' '+y+')"><circle r="9" fill="transparent"/><circle r="3.6" stroke="#183735" stroke-width="1.5" fill="#fff0bd"/><title>'+name+'</title></g>').join('')+
    '<g transform="translate(314 184)" fill="#f3dc98"><path d="M0 -16L5 8 0 4 -5 8Z"/><text y="-19" font-size="9" text-anchor="middle">N</text></g>';
  shadeLand(svg);
  bindChart(svg,'[data-place]',node=>visit(node.dataset.place));
  bindChart(svg,'[data-zone]',node=>{zone.value=node.dataset.zone;detail();});
  zone.onchange=detail;
  detail();
}
function borderStatus(o,month){
  return o.war?'Guerra':o.ally?'Alianza':o.tribute?'Protección':month<o.truceUntil?'Tregua':'Paz';
}
function openTribe(key){
  desk('foreign');
  el('partner').value=key;
  el('partner').onchange();
  openView('cabinet',el('partner'));
}
function regionalChart(s){
  const home=coastPaths().map(p=>'<path data-ground d="'+p.getAttribute('d')+'" fill="#8bb591" stroke="#3b5848"/>').join('');
  let land='',markers='';
  for(const [key,area] of Object.entries(borderLands)){
    const o=s.foreign[key],[x,y]=area.label;
    land+='<path data-ground d="'+area.coast+'" fill="'+area.color+'" stroke="#66573b" stroke-width="2"/>';
    const path=area.sites.map(p=>p.join(',')).join(' ');
    markers+='<g data-tribe="'+key+'" role="button" tabindex="0" aria-label="Negociar con '+o.name+'">'+
      '<polyline points="'+path+'" stroke="'+(o.war?'#ba332a':'#18313b')+'" stroke-width="5" stroke-dasharray="7 3" fill="none"/>'+
      area.sites.map(([sx,sy],i)=>'<g data-post="'+key+'-'+i+'"><title>'+o.sites[i]+' · '+(i<o.control?'Dirau':o.name)+'</title><circle cx="'+sx+'" cy="'+sy+'" r="13" fill="'+(i<o.control?'#105542':area.color)+'" stroke="#162930" stroke-width="2.5"/><text x="'+sx+'" y="'+(sy+5)+'" font-size="15" font-weight="800" fill="'+(i<o.control?'white':'#152b36')+'">'+(i<o.control?'D':o.name[0])+'</text></g>').join('')+
      '<rect x="'+(x-52)+'" y="'+(y-24)+'" width="104" height="48" rx="6" fill="#142d34" stroke="'+(o.war?'#ff8b67':'#e9d8b8')+'" stroke-width="2"/>'+
      '<text x="'+x+'" y="'+(y-3)+'" font-size="20" fill="#fff4cc" font-weight="700">'+o.name+'</text>'+
      '<text x="'+x+'" y="'+(y+15)+'" font-size="15" fill="'+(o.war?'#ff9974':'#c3e1da')+'">'+borderStatus(o,s.month)+'</text></g>';
  }
  return '<svg class="frontier-chart" viewBox="-130 -116 610 374" role="group" aria-label="Fronteras y rutas de las tres tribus" text-anchor="middle">'+landBase(true)+land+home+relief(true)+
    '<text x="169" y="104" fill="#173832" stroke="#f6e8be" stroke-width="4" paint-order="stroke" font-family="Georgia" font-weight="bold" letter-spacing="3" font-size="25">DIRAU</text>'+markers+'</svg>';
}
function showBorders(s){
  const active=s.scenario==='tribes';
  el('reference-world').hidden=active;
  el('campaign-world').hidden=!active;
  el('tribal-banner').hidden=active;
  el('frontier-summary').hidden=!active;
  if(!active)return;
  const chart=regionalChart(s);
  const links=Object.entries(s.foreign).map(([key,o])=>'<button data-envoy="'+key+'">'+o.name+' · '+o.control+'/3</button>').join('');
  for(const panel of [el('campaign-world'),el('frontier-summary')]){
    panel.innerHTML=chart+'<div class="frontier-links">'+links+'</div><p>D = paso bajo tu control. Elige una tribu para negociar o dirigir el frente.</p>';
    shadeLand(panel.querySelector('svg'));
    bindChart(panel,'[data-tribe]',node=>openTribe(node.dataset.tribe));
    for(const button of panel.querySelectorAll('[data-envoy]'))button.onclick=()=>openTribe(button.dataset.envoy);
  }
}
function battleText(o,b){
  const progress=b.after>b.before?'Avance sobre '+o.sites[b.after-1]:
    b.after<b.before?'Pérdida de '+o.sites[b.before-1]:'Frente estable';
  return progress+' · '+b.force+' contra '+b.resistance+(b.supplied?'':' · sin abastecimiento')+(b.ended?' · armisticio':'');
}
function frontPanel(s,r,key){
  const panel=el('front-order'),o=s.foreign[key];
  panel.hidden=s.scenario!=='tribes';
  if(panel.hidden)return;
  const last=s.last?.battles.find(b=>b.key===key),next=r.battles.find(b=>b.key===key);
  panel.innerHTML='<div class="kicker">FRONTERA · '+o.name.toUpperCase()+'</div><div class="positions">'+
    o.sites.map((name,i)=>'<div class="'+(i<o.control?'owned':'')+'">'+name+'<b>'+(i<o.control?'Dirau':o.name)+'</b></div>').join('')+
    '</div>'+(last?'<p>Último cierre · '+battleText(o,last)+'</p>':'')+
    (next?'<p><b>'+(o.march?'Avance ordenado':'Posición defensiva')+'</b> · '+(o.march?90:60)+' u al cierre</p><p>Previsión · '+battleText(o,next)+'</p>':
      o.truceUntil>s.month?'<p>Tregua durante '+(o.truceUntil-s.month)+' cierres más.</p>':
      '<p>'+(key==='west'?'Socio de pesca y cobre.':key==='east'?'Socio de carne y hierro.':'Aliado potencial de las tierras altas.')+' '+(o.ally?'Aporta '+Math.floor(o.power/3)+' de protección.':'La guerra bloquea el intercambio bilateral.')+'</p>');
  if(next){
    choice('front-order','Resolver mes',()=>el('month').click());
  }
}
