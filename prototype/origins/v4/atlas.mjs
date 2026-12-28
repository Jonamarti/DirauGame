// Display coordinates only. The travel module owns journey times.
const points=[[178,302],[494,193],[620,397],[685,96]];
export const names=['Alba','Pinar','Vega','Nevero'];
const river='M340 -20 Q280 70 380 123 T369 236 Q265 300 396 360 T409 550';
const road='M178 302 Q232 200 335 210 T494 193 Q537 308 620 397';

function scenery(){
  const marks=[];
  const place=(id,x,y,s=1)=>marks.push('<use href="#'+id+'" transform="translate('+x+' '+y+') scale('+s+')"/>');
  for(const [x,y,z] of [[15,170,1.4],[106,136,1.25],[212,100,.8],[262,135,.95],
    [151,167,1.5],[425,91,.83],[517,99,1.1],[603,85,.72],[766,174,1.5],[702,192,.92],
    [15,484,1.44],[84,538,1.25],[779,506,1.25]])place('peak',x,y,z);
  for(const [x,y,count] of [[50,205,20],[249,157,12],[464,136,18],[595,192,42],
    [741,269,29],[90,374,19],[297,420,22],[495,495,18],[758,405,12]]){
    const clump=[];
    for(let i=0;i<count;i++){
      const r=Math.sqrt(i)*12;
      clump.push([x+r*Math.cos(i*2.4),y+r*.78*Math.sin(i*2.4),.65+(i%5)*.11]);
    }
    for(const [a,b,size] of clump.sort((a,b)=>a[1]-b[1]))place('pine',a,b,size);
  }
  for(const [x,y] of [[125,330],[176,363],[265,291],[534,368],[670,440],[575,465]]){
    place('field',x,y);
  }
  return `<defs>
    <linearGradient id="earth" x2=".28" y2="1"><stop stop-color="#98b097"/><stop offset=".56" stop-color="#c5cf91"/><stop offset="1" stop-color="#d5cd8a"/></linearGradient>
    <pattern id="grass" width="93" height="69" patternUnits="userSpaceOnUse"><path d="m13 14 4 5 1-7m43 31 4 5 3-8m-31 7 3 2" fill="none" stroke="#718953" stroke-width="2" opacity=".39"/><circle cx="87" cy="21" r="2" fill="#faf2b1"/></pattern>
    <g id="peak"><path d="M-89 4-25-63-14-61 5-99 67-8 87 5 32 0 7 10Z" fill="#87977c"/>
      <path d="M5-99-9-33-29-8-16-37-48-17-25-63-14-61Z" fill="#c6c7a9"/>
      <path d="M5-99 20-38 49-9 24-19 7-5 2-36-14-29Z" fill="#596f65"/>
      <path d="M-24-49-14-61 5-99 35-54 15-65 9-52 3-67-11-46-13-55Z" fill="#f3f1dc"/></g>
    <g id="pine"><ellipse rx="15" ry="5" cx="4" fill="#536e46" opacity=".45"/><path d="M0 1V-12" stroke="#705a3e" stroke-width="5"/>
      <path d="M0-43-10-24H-6L-14-11H-9L-16-5Q0 0 16-5L8-12H13L6-24H10Z" fill="#265648"/>
      <path d="M0-43-10-24H-6L-14-11H-9L-16-5L0-10Z" fill="#4a8061"/></g>
    <g id="field" transform="rotate(-17)"><rect x="-24" y="-13" width="48" height="26" rx="4" fill="#cfaa5e"/><path d="M-21-9H21M-21-3H21M-21 3H21M-21 9H21" stroke="#f1d88a" stroke-width="3"/></g>
    <g id="hut"><path d="M-19 1V-17L-8-27 18-15V1Z" fill="#fff1bc" stroke="#674b35" stroke-width="2"/><path d="M-24-15-9-32H11L24-15H2L-9-26-18-15Z" fill="#a85432" stroke="#753f2c" stroke-width="2"/><path d="M-12 0V-12H-5V0M3-10H11V-4H3" fill="#4c4031"/></g>
  </defs>
  <rect width="800" height="520" fill="url(#earth)"/>
  <path d="M-10 280Q154 163 222 201T453 115Q565 84 805 167V-10H-10Z" fill="#a5b88a"/>
  <path d="M-20 439Q127 317 302 405T606 327Q710 276 810 360V530H-20Z" fill="#adbf77"/>
  <path d="M412 159Q527 37 700 162T810 323Q715 272 632 282T412 159" fill="#87ab7b"/>
  <rect width="800" height="520" fill="url(#grass)"/>
  <g fill="none"><path d="${river}" stroke="#ede2b0" stroke-width="36"/><path d="${river}" stroke="#579b9b" stroke-width="27"/><path d="${river}" stroke="#8ac4bc" stroke-width="18"/><path d="${river}" stroke="#cff0d9" stroke-width="2" stroke-dasharray="27 13 4 8"/>
  <path d="${road}" stroke="#f1dfab" stroke-width="11"/><path d="${road}" stroke="#886444" stroke-width="3" stroke-dasharray="7 7"/></g>
  <g transform="translate(397 207) rotate(-17)"><rect x="-26" y="-10" width="52" height="20" fill="#946744" stroke="#694630" stroke-width="3"/><path d="M-20-10V10M-10-10V10M0-10V10M10-10V10M20-10V10" stroke="#d8a963" stroke-width="5"/></g>
  ${marks.join('')}
  <g transform="translate(60 62)" fill="#223f35"><circle r="26" stroke="#385d49" fill="#f6edce" opacity=".84"/><path d="M0-24 9 14 0 6-9 14Z"/><text y="-30" font-size="20" font-weight="bold" text-anchor="middle">N</text></g>
  <g id="routes"></g><g id="places"></g>`;
}

export function paintMap(map,state,selected){
  if(!map.childElementCount)map.innerHTML=scenery();
  const routes=state.trips.filter(p=>p.cargo).map(p=>{
    const [x,y]=points[p.from],[a,b]=points[p.to];
    return '<path d="M'+x+' '+y+' L'+a+' '+b+'" stroke="#b65c2a" stroke-width="6" stroke-dasharray="11 7"/>';
  }).join('');
  const layer=map.querySelector('#routes');
  if(layer.innerHTML!==routes)layer.innerHTML=routes;
  const places=map.querySelector('#places');
  const key=[selected,!!state.contact,...state.towns.map(t=>[t.id,t.operational,t.abandoned])].join(':');
  if(places.dataset.key===key)return;
  places.dataset.key=key;
  const html=points.map(([x,y],id)=>{
    if(id===3&&!state.contact)return '';
    const t=state.towns.find(t=>t.id===id);
    const chosen=selected===id;
    const label=names[id];
    const icon=t?.operational?'<use href="#hut" x="-14"/><use href="#hut" x="16" y="6"/>':
      t&&!t.abandoned?'<path d="M-24 0 0-35 24 0Z" fill="#efb55e" stroke="#754425" stroke-width="3"/>':
        '<circle r="12" fill="#fff8d8" stroke="#264836" stroke-width="5"/>';
    return `<g transform="translate(${x} ${y})" data-place="${id}" tabindex="0" role="button" aria-label="${label}" aria-pressed="${chosen}">
      <rect x="-65" y="-51" width="130" height="112" fill="transparent" stroke="none" style="stroke:none"/>
      ${icon}<rect x="-62" y="11" width="124" height="46" rx="15" fill="${chosen?'#f6ce7b':'#183e34'}" stroke="#f8efcd" stroke-width="2"/>
      <text y="44" text-anchor="middle" fill="${chosen?'#163c31':'#fff9e9'}" font-size="30" font-weight="650">${label}</text></g>`;
  }).join('');
  places.innerHTML=html;
}

// The fixed layout follows the ten historical node IDs. Edges come from the catalog.
const nodes=[[13,28],[13,76],[44,88],[38,12],[87,88],[38,39],[62,21],[87,12],[44,64],[87,51]];
export function paintTree(el,lessons,pick){
  const paths=[];
  for(const l of lessons){
    const [x,y]=nodes[l.id];
    for(const parent of l.requires.flat()){
      const [a,b]=nodes[parent];
      const mid=(a+x)/2;
      // Route long links through the gaps between levels, clear of intermediate nodes.
      const bypass={
        '0-6':'M13 28 C25 25 25 25 62 21',
        '0-4':'M13 28 C16 52 73 43 87 88',
        '1-4':'M13 76 Q40 73 65 76 T87 88',
        '3-7':'M38 12 Q61 -4 87 12',
        '3-9':'M38 12 Q55 50 87 51'
      };
      const d=bypass[parent+'-'+l.id]||`M${a} ${b} C${mid} ${b} ${mid} ${y} ${x} ${y}`;
      paths.push(`<path class="${l.id===pick||parent===pick?'link':''}" d="${d}"/>`);
    }
  }
  const svg='<svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">'+paths.join('')+'</svg>';
  if(!el.childElementCount)el.innerHTML=svg+lessons.map(l=>'<button data-node="'+l.id+'"></button>').join('');
  else if(el.dataset.pick!==String(pick))el.querySelector('svg').outerHTML=svg;
  el.dataset.pick=pick;
  lessons.forEach(l=>{
    const [x,y]=nodes[l.id],target=el.querySelector('[data-node="'+l.id+'"]');
    target.style.left=x+'%';target.style.top=y+'%';
    target.className=l.done?'known':l.progress?'working':l.unlocked?'idea':'unknown';
    const dark=target.className==='unknown';
    const label=dark?'?':l.name.replace('Herramientas','Herra\u00admientas').replace('Conservación','Conser\u00advación');
    if(target.textContent!==label)target.textContent=label;
    target.setAttribute('aria-label',dark?'Saber desconocido '+(l.id+1):l.name);
    target.setAttribute('aria-pressed',pick===l.id);
  });
}
