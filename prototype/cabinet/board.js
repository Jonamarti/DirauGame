// Browser adapter. Engine and adapter share an inline module in the Pages build.
const el=id=>document.getElementById(id);
const fmt=n=>n.toLocaleString('es-ES');
const sign=n=>(n>0?'+':'')+fmt(n);
const labels={
  foodSales:'Ventas de alimentos',foodCost:'Coste de alimentación',inspection:'Inspección fiscal',
  publicShare:'Cupo público',price:'Precio público',copper:'Cobre',
  firstChild:'Primer hijo',nextChild:'Hijos siguientes',familySales:'Ventas a familias',familyCost:'Coste de ventas familiares',
  imports:'Hierro de emergencia',income:'Renta',consumption:'Consumo',corporate:'Sociedades',health:'Sanidad',energy:'Energía',
  transport:'Transporte',pensions:'Pensiones',wages:'Sueldos públicos',education:'Educación',
  defense:'Defensa',borders:'Fronteras',aid:'Ayuda exterior',industry:'Industria',parties:'Partidos',
  sports:'Deporte',trucks:'Camiones',clinics:'Clínicas',shares:'Acciones',debt:'Deuda',
  fleetCost:'Flota adicional',clinicCost:'Mantenimiento de clínicas',equipmentCost:'Mantenimiento militar',
  missions:'Misiones diplomáticas',interest:'Intereses',autonomy:'Transferencia al Estado',conflict:'Conflictos',
  healthCost:'Operación sanitaria',energyCost:'Operación energética',transportCost:'Operación logística',
  dividends:'Dividendos',talk:'Misión diplomática',alliance:'Alianza',support:'Aval exterior',
  independence:'Independencia',protect:'Pagar por protección',demand:'Ofrecer protección y exigir tributo',
  cancel:'Romper pacto',war:'Declarar guerra',peace:'Acordar paz',default:'Impago',expired:'Fin del pacto',
  farm:'Agricultores',ports:'Puertos',trade:'Comercio',forest:'Forestal',retired:'Jubilados',
  staff:'Funcionarios',state:'Estado',guard:'Defender a',protection:'Protección de',tribute:'Tributo de'
};
const names={...labels,defense:'Militares'};
const reason=(key,s)=>{
  const [kind,partner]=key.split(':');
  return partner?labels[kind]+' '+s.foreign[partner].name:labels[key]||s.foreign[key]?.name||key;
};
const lines=items=>items.map(([name,value,style=''])=>
  '<div class="line"><span>'+name+'</span><strong class="'+style+'">'+value+'</strong></div>').join('');
const tint=n=>n>0?'up':n<0?'down':'';
let game=createGame('republic',42,7,'combined'), focus='retired', nextId=0;
const desks=[...el('cabinet-panel').querySelectorAll('.desk')];
function expandNavigation(expand){
  el('cabinet-panel').classList.toggle('expanded',expand);
  el('expand-nav').setAttribute('aria-expanded',String(expand));
}
el('expand-nav').onclick=()=>expandNavigation(el('expand-nav').getAttribute('aria-expanded')!=='true');
function desk(id){
  expandNavigation(false);
  desks.forEach(d=>d.hidden=d.id!==id);
  for(const btn of el('portfolios').querySelectorAll('button')){
    btn.setAttribute('aria-pressed',String(btn.dataset.desk===id));
    if(btn.dataset.desk===id)el('portfolios').scrollLeft=btn.offsetLeft-el('portfolios').offsetLeft-12;
  }
}
for(const btn of el('cabinet-panel').querySelectorAll('[data-desk]'))btn.onclick=()=>desk(btn.dataset.desk);
function notice(text,error=false){
  el('notice').className=error?'error':'';
  el('notice').textContent=text;
}
let receiptTimer;
function confirmOrder(message,error=false){
  const node=el('receipt');
  node.textContent=(error?'! ':'✓ ')+message;
  node.hidden=false;
  node.className=error?'error':'';
  clearTimeout(receiptTimer);
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
    node.animate([{opacity:0,transform:'translateY(14px)'},{opacity:1,transform:'none'}],{duration:240});
  receiptTimer=setTimeout(()=>node.hidden=true,3700);
}
function send(order){
  try{
    game.dispatch({id:'ui-'+(++nextId),...order});
    render();
    let message;
    if(order.type==='accept'){
      const a=game.view().accepted[order.key];
      message=labels[a.key]+' · '+a.before+' → '+a.after+(a.type==='budget'?' u al mes':' unidades');
    }else if(order.type==='appoint')message='Se incorpora '+game.advice()[order.key].name;
    else if(order.type==='promise')message='Promesa registrada · '+labels[order.key]+' '+order.value+' u';
    else if(order.type==='campaign')message='Prioridad de campaña · '+names[order.key];
    else if(order.type==='finance')message=(order.value<0?'Deuda amortizada':'Deuda emitida')+' · '+Math.abs(order.value)+' u';
    else if(order.type==='stock')message='Cartera · '+sign(order.value)+' títulos';
    else if(order.type==='imports')message='Contrato actualizado · '+order.value+' t/mes';
    else if(order.type==='budget'||order.type==='rates')message=labels[order.key]+' · '+order.value+(order.type==='budget'?' u':' %')+(['firstChild','nextChild'].includes(order.key)?' / 100 menores':'');
    else if(!['week','month'].includes(order.type))message='Decisión registrada · '+(labels[order.action]||labels[order.key]||order.type);
    if(message)confirmOrder(message);else el('receipt').hidden=true;
  }catch(e){notice(e.message,true);confirmOrder(e.message,true)}
}
function numberOrder(parent,title,value,min,max,handler,button='Aplicar'){
  const form=document.createElement('form');
  form.innerHTML='<label><span>'+title+'</span><input type="number" step="1" required min="'+min+'" max="'+max+'" value="'+value+'"></label><button>'+button+'</button>';
  form.onsubmit=e=>{e.preventDefault();handler(form.querySelector('input').valueAsNumber)};
  el(parent).append(form);
}
function choice(parent,text,action){
  const button=document.createElement('button');
  button.textContent=text;button.onclick=action;el(parent).append(button);
}
function drawNetwork(s,r){
  el('lens-row').hidden=!s.council;
  const civic=!!s.council&&el('lens').value==='civic';
  el('network-key').hidden=el('edge-help').hidden=civic;
  if(civic)return drawCivic();
  const power=game.influence(el('institution').value);
  const radius=k=>k==='state'?52:Math.round(30+Math.sqrt(power[k].power)*2.8);
  const coords={state:[270,242],retired:[270,59],staff:[100,111],forest:[63,242],farm:[100,375],
    trade:[270,429],industry:[440,375],ports:[477,242],defense:[440,111]};
  const color=n=>n>0?'#84e2a8':n<0?'#ff8b79':'#879fa1';
  const edges=[];
  for(const e of r.edges){
    const same=edges.find(x=>x.from===e.from&&x.to===e.to);
    if(same)same.points+=e.points;
    else edges.push({...e});
  }
  let svg='<g fill="none" stroke="#799498" opacity=".24"><circle cx="270" cy="242" r="189"/><circle cx="270" cy="242" r="144"/><circle cx="270" cy="242" r="102"/></g>';
  for(const {from,to,points} of edges){
    const [x,y]=coords[from], [a,b]=coords[to];
    const dist=Math.hypot(a-x,b-y),dx=(a-x)/dist,dy=(b-y)/dist;
    const angle=Math.atan2(dy,dx)*180/Math.PI;
    const c=color(points),endX=a-dx*(radius(to)+4),endY=b-dy*(radius(to)+4);
    const path='M'+(x+dx*radius(from))+' '+(y+dy*radius(from))+'L'+endX+' '+endY;
    svg+='<g stroke="'+c+'" opacity="'+(points?1:.45)+'"><path d="'+path+'" stroke-width="1"/>'+
      (points?'<path class="flow" d="'+path+'" stroke-width="'+Math.min(5,2+Math.abs(points)/6)+'"/>':'')+
      '<path transform="translate('+endX+' '+endY+') rotate('+angle+')" d="M0 0 -8 -4 -8 4Z" fill="'+c+'"/></g>';
  }
  for(const [key,[x,y]] of Object.entries(coords)){
    const state=key==='state',score=state?r.support:r.pressure[key];
    const value=state?score+'%':sign(score);
    const c=state?'#efc468':color(score);
    svg+='<g transform="translate('+x+' '+y+')" tabindex="0" role="button" aria-pressed="'+(key===focus)+'" aria-label="'+names[key]+' '+value+'" data-node="'+key+'">'+
      '<circle r="'+radius(key)+'" stroke="'+(key===focus?'#ffde94':c)+'" stroke-width="'+(key===focus?4:1.6)+'" fill="'+(key===focus?'#4b4733':'#152f38')+'"/>'+
      '<text style="font-size:'+Math.min(15,1.8*radius(key)/names[key].length*1.65)+'px" y="-4">'+names[key]+'</text><text class="value" y="23" style="fill:'+c+'">'+value+'</text></g>';
  }
  el('circuit').innerHTML=svg;
  for(const node of el('circuit').querySelectorAll('[data-node]')){
    node.onclick=()=>{focus=node.dataset.node;drawNetwork(s,r);el('circuit').querySelector('[data-node="'+focus+'"]').focus({preventScroll:true})};
    node.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();node.onclick()}};
  }
  el('actor').textContent=names[focus];
  const group=game.census().memberships[focus];
  el('membership').textContent=group?.people?fmt(group.people)+' residentes · '+group.support+' % de apoyo estimado.'+
    (group.rate===null?'':' Paro del grupo · '+fmt(group.rate)+' %.')+' Los colectivos pueden solaparse.':'';
  const weight=power[focus];
  el('power-detail').innerHTML=weight?lines([['Poder institucional',weight.power+' / 100'],['Población · recursos · acceso',weight.population+' · '+weight.economy+' · '+sign(weight.access)],
    ...(s.council?[['Satisfacción',weight.satisfaction+' / 100'],['Confianza',weight.confidence+' / 100']]:[])]):'';
  el('suggestion').replaceChildren();
  el('suggestion').className='';
  if(focus==='state'){
    el('causes').innerHTML=lines([['Apoyo actual',s.support+' %'],['Previsto',r.support+' %'],['Saldo devengado',sign(r.result)+' u']])+
      '<p>Cada zona refleja su actividad y las presiones de jubilados, funcionarios y militares. El apoyo nacional se pondera por población.</p>';
    return;
  }
  const scores=r.edges.filter(e=>e.to===focus);
  const clipped=r.pressure[focus]-sum(scores.map(e=>e.points));
  el('causes').innerHTML=lines([...scores.map(e=>[e.reason,sign(e.points),tint(e.points)]),
    ...(clipped?[['Límite del grupo',sign(clipped)]]:[]),['Actual → previsto',sign(s.pressure[focus])+' → '+sign(r.pressure[focus])]])+
    '<small>Puntos de presión entre −30 y +30. El color representa el efecto sobre el grupo.</small>';
  const accepted=s.accepted?.[focus];
  if(accepted){
    el('suggestion').className='approved';
    el('suggestion').textContent='✓ Aprobada · '+labels[accepted.key]+' '+accepted.before+' → '+accepted.after+
      (accepted.type==='budget'?' u al mes. ':' unidades. ')+'Nueva petición tras el cierre.';
    return;
  }
  const order=game.proposal(focus);
  const key=order.type==='budget'?order.key:null;
  el('suggestion').textContent=key?'Petición · '+labels[key]+' de '+s.budget[key]+' a '+order.value+' u mensuales.':'Petición · Comprar un camión por 40 u.';
  if(key&&order.value===s.budget[key])return;
  try{
    const trial=s.council?null:game.project(order);
    if(s.council){
      const a=game.advice(order);
      el('suggestion').insertAdjacentHTML('beforeend',lines([['Efecto en caja · '+a.finance.name,spanBand(a.effect)+' u'],
        ['Presión · '+a.society.name,spanBand(a.groups[focus])]])+
        '<small>'+Object.entries(a.groups).filter(([,v])=>v.low>0||v.high<0).map(([k,v])=>names[k]+(v.low>0?' ↑':' ↓')).join(' · ')+'</small>');
    }else el('suggestion').insertAdjacentHTML('beforeend',lines([['Cambio en caja al cierre',sign(trial.cash-r.cash)],['Puntos del grupo',sign(trial.pressure[focus]-r.pressure[focus])]]));
    choice('suggestion','Aceptar propuesta',()=>send({type:'accept',key:focus}));
  }catch(e){el('suggestion').append(' '+e.message)}
}

function book(r,s){
  return lines([['Caja inicial',fmt(r.openingBeforeOrders)],['Operaciones de activos',sign(r.capital)],
    ['Ingresos',fmt(r.receipts)],['Compromisos',fmt(r.committed)],['Resultado devengado',sign(r.result),tint(r.result)],
    ['Pagado, incluidos atrasos',fmt(r.executed)],['Flujo corriente',sign(r.cashFlow)],['Financiación neta',sign(r.financing)],
    ['Caja final',fmt(r.cash)],['Deuda',fmt(r.debt)],['Pendiente',fmt(r.pending),r.pending?'down':'']])+
    '<h3>Ingresos cobrados</h3>'+lines(Object.entries(r.income).map(([k,v])=>[reason(k,s),fmt(v)]))+
    '<h3>Gastos</h3><small>Aprobado · Comprometido · Pagado (u)</small>'+
    lines(Object.keys(r.due).map(k=>[reason(k,s),[r.approved[k]??'—',r.due[k],r.paid[k]].join(' · ')]))+
    lines([['Atrasos pagados',r.paidBacklog]]);
}
function treasury(s,r){
  el('tax-form').replaceChildren();el('budget-form').replaceChildren();
  for(const [key,t] of Object.entries(r.taxes)){
    numberOrder('tax-form',labels[key]+' %',s.rates[key],0,60,value=>send({type:'rates',key,value}));
    el('tax-form').insertAdjacentHTML('beforeend','<small>Base '+t.base+' · Cuota '+t.expected+' · Cobro '+t.received+' · Brecha '+t.gap+'</small>');
  }
  for(const [key,n] of Object.entries(s.budget)){
    numberOrder('budget-form',labels[key]+(['firstChild','nextChild'].includes(key)?' · u / 100 menores':''),n,0,500,value=>send({type:'budget',key,value}));
  }
  el('forecast').innerHTML=s.council?
    '<h3>Escenario de ejecución</h3><small>Cálculo contable con las órdenes actuales. No incluye el margen de previsión del gabinete.</small>'+book(r,s):book(r,s);
  const admin=r.administration;
  if(s.rules>=2){
    el('forecast').insertAdjacentHTML('beforeend','<h3>Actividad y recaudación</h3>'+lines([
      ['Actividad de partida',s.activity],['Actividad gravable',r.taxableActivity],
      ['Efecto de los tipos sobre la actividad',sign(r.fiscalEffect)],['Actividad siguiente',s.council?spanBand(game.advice().activity):r.activity]
    ])+'<small>Al subir impuestos la base puede caer de inmediato. La recuperación al bajarlos llega al mes siguiente.</small>');
  }
  el('sectors').replaceChildren();
  for(const [key,share] of Object.entries(s.ownership)){
    const c=r.companies[key];
    const form=document.createElement('form');
    form.innerHTML='<label>'+labels[key]+'<select>'+[0,25,50,75,100].map(v=>'<option value="'+v+'" '+(v===share?'selected':'')+'>'+
      (v===0?'Privada':v===100?'Pública':'Mixta '+v+' %')+' ('+sign((share-v)*sectors[key].price)+' u)</option>').join('')+'</select></label><button>Confirmar</button>';
    form.onsubmit=e=>{e.preventDefault();send({type:'ownership',key,value:Number(form.querySelector('select').value)})};
    el('sectors').append(form);
    el('sectors').insertAdjacentHTML('beforeend','<small>Ventas públicas '+c.publicSales+' · Coste público '+c.publicCost+' · Beneficio privado '+c.privateProfit+'</small>');
  }
  if(s.rules>=2)el('sectors').insertAdjacentHTML('beforeend','<h3>Capacidad administrativa</h3>'+lines([
    ['Carga / capacidad',admin.load+' / '+admin.staffing],['Pérdida de cobertura',admin.servicesLoss+' puntos'],
    ['Pérdida de actividad',admin.activityLoss+' puntos']])+
    '<small>La participación pública requiere personal. Cada 95 u en sueldos pagados cubren 150 puntos de propiedad.</small>');
  el('goods').replaceChildren();
  for(const [key,count] of Object.entries(s.assets)){
    const label=key==='defense'?'Equipos militares':labels[key];
    el('goods').insertAdjacentHTML('beforeend','<h3>'+label+' · '+count+'</h3>');
    if(s.rules>=2)el('goods').insertAdjacentHTML('beforeend','<small>Mantenimiento adicional por unidad y mes · '+({trucks:20,clinics:4,defense:2})[key]+' u</small>');
    if(count<100)numberOrder('goods',equipment[key]+' u/unidad',1,1,100-count,value=>send({type:'buy',key,value}),'Comprar');
  }
  el('goods').insertAdjacentHTML('beforeend','<small>Un camión mueve 10 t (máximo 100 t). Cada equipo suma 4 de fuerza y cada clínica 3 de cobertura al cierre.</small>');
  el('market').innerHTML=lines([['Cotización',s.price+' u'],['Títulos',s.shares],['Valor de cartera',fmt(s.shares*s.price)+' u'],['Dividendos previstos',r.income.dividends+' u']]);
  el('rate-copy').textContent=s.council?'El tipo mensual depende de la deuda y del historial de pagos.':'Interés del 1 % mensual.';
  el('credit').innerHTML=lines([['Principal',s.debt],['Interés al cierre',r.due.interest]]);
  if(s.rules>=2)el('credit').insertAdjacentHTML('beforeend',lines([['Interés fraccionario acumulado',s.council?s.council.carry+' / 10000 u':s.interestCarry+' / 100 u']]));
  for(const [parent,type,action,mult,max] of [['market','stock','Comprar',1,500-s.shares],['market','stock','Vender',-1,s.shares],
    ['credit','finance','Emitir deuda',1,3000-s.debt],['credit','finance','Amortizar',-1,s.debt]]){
    if(max)numberOrder(parent,action,1,1,max,value=>send({type,value:mult*value}));
  }
}
function diplomacy(s,r){
  const partner=el('partner'), previous=partner.value;
  partner.replaceChildren(...Object.entries(s.foreign).map(([id,o])=>new Option(o.name,id)));
  if(Object.hasOwn(s.foreign,previous))partner.value=previous;
  function show(){
    const key=partner.value,o=s.foreign[key];
    el('bilateral').innerHTML=lines([['Estado',o.war?'Guerra':o.ally?'Alianza':o.tribute?'Protección':'Paz'],
      ['Relación',o.trust],['Conflictos históricos',o.conflicts],['Su fuerza / tu fuerza',o.power+' / '+s.power],['Garantía de terceros',o.guarantor?s.foreign[o.guarantor].name:'Ninguna'],
      ['Tributo para tu caja',sign(o.tribute)],['Aval exterior',o.backing?'Sí':'No']]);
    el('proposals').replaceChildren();
    const actions=o.war?['peace']:['talk',...(o.ally||o.tribute?[]:['alliance','protect','demand']),
      ...(!s.independent?(key==='parent'?['independence']:!o.backing?['support']:[]):[]),
      ...(o.ally||o.tribute||o.backing?['cancel']:[]),'war'];
    for(const action of actions)choice('proposals',labels[action]+(action==='talk'?' · 25 u':''),()=>{
      send({type:'diplomacy',key,action,...(['protect','demand'].includes(action)?{value:el('fee').valueAsNumber}:{})});
    });
  }
  partner.onchange=show;show();
  el('objective').textContent=s.independent?'Seguridad exterior':'Negociar la independencia';
  el('requirements').innerHTML=(s.independent?'':'<p>Acuerdo de España (relación 60), dos avales exteriores (65 cada uno), 50 % de apoyo y ninguna factura vencida. La transferencia mensual es de 40 u.</p>')+
    lines([['Protección adicional',r.protection],['Daño de guerra previsto',r.damage],
      ['Avales',Object.values(s.foreign).filter(o=>o.backing).length]])+
    '<p>Cada misión mejora la relación en 10. Una alianza requiere 65. Para exigir tributo debes superar su fuerza por al menos la cuantía exigida. Un pacto o una garantía de terceros pueden impedirlo.</p>'+
    '<p>La guerra cuesta 60 u al mes por frente y reduce la relación en 45. La paz recupera 10. Las alianzas y la protección reducen el daño económico.</p>';
  el('treaties').innerHTML=s.history.slice().reverse().map(h=>'<li>Semana '+h.week+' · '+s.foreign[h.key].name+' · '+labels[h.action]+'</li>').join('')||'<li>Sin acuerdos registrados.</li>';
}
function accounts(s){
  const period=el('period');
  period.replaceChildren(...Array.from({length:s.month},(_,i)=>new Option('Cierre '+(s.month-i),s.month-i-1)));
  function show(){
    const r=period.value===''?null:game.report(Number(period.value));
    el('books').innerHTML=r?'<h3>'+r.period+' / '+r.year+'</h3>'+book(r,s):'Cierra el primer mes para ver los pagos realizados.';
    const changes=r?r.changes:[];
    el('movements').innerHTML=(r?'<h3>Del cierre seleccionado</h3>'+lines(changes.map(x=>[reason(x.key,s),sign(x.value)])):'')+
      '<h3>Mes abierto</h3>'+lines(s.operations.map(x=>[reason(x.key,s),sign(x.value)]));
  }
  period.onchange=show;show();
  el('debts').innerHTML=lines(s.backlog.map(x=>['Mes '+x.month+' · '+reason(x.key,s),x.amount]))||'Al día';
}
function renderEconomy(s,r){
  el('economic-tab').hidden=!r.macro;
  if(!r.macro)return;
  const m=r.macro;
  const names={supply:'Escasez de hierro',demand:'Recesión',combined:'Crisis combinada',none:'Sin crisis'};
  el('shock-title').textContent=names[s.shock]+' · Mes '+r.month;
  el('shock-window').textContent=[
    ['supply','combined'].includes(s.shock)?'Meses 4–9 · La oferta habitual baja a 15 t.':'',
    ['demand','combined'].includes(s.shock)?'Meses 7–12 · La demanda resta 22 puntos de actividad.':''
  ].join(' ');
  el('shipments').innerHTML=lines([
    ['Capacidad de la flota',m.capacity+' t'],['Canal habitual',m.regular+' t'],
    ['Canal alternativo',m.alternative+' t'],['Coste del contrato',r.paid.imports+' u'],
    ['Entrega prevista',r.iron+' t'],['Déficit esencial',m.gap+' t',m.gap?'down':'up']
  ]);
  el('import-order').replaceChildren();
  numberOrder('import-order','Tope mensual (t)',s.imports,0,100,value=>send({type:'imports',value}));
  el('macro-report').innerHTML=lines([
    ['Actividad',s.activity+' → '+(s.council?spanBand(game.advice().activity):r.activity)],['Población activa',fmt(40000)],['Ocupados',fmt(m.employment)],
    ['Paro',fmt(m.jobless/100)+' %'],['Inflación mensual',fmt(m.inflation/100)+' %'],
    ['Índice de precios (base 100)',fmt(m.index/100)],['Pensiones nominales',r.paid.pensions+' u'],
    ['Pensiones a precios iniciales',m.realPensions+' u']
  ]);
}
function renderMandate(s){
  const p=s.politics;
  el('mandate-tab').hidden=!p;
  el('try-politics').hidden=!!p;
  if(!p)return;
  const phase=s.politicalOptions;
  el('parties').innerHTML=Object.entries(p.parties).map(([name,party])=>
    '<h3>'+name+(name===s.government?' · Gobierno':' · Oposición')+'</h3>'+
    lines([['Candidatura',party.candidate],['Programa',party.program],['Credibilidad',party.trust+' / 100']])).join('');
  el('campaign-window').textContent=phase.open?'Campaña abierta · '+phase.remaining+' cierres hasta las urnas':
    'Campaña en '+phase.untilCampaign+' meses · Elecciones en '+phase.remaining;
  const options=el('campaign-orders');
  options.replaceChildren();
  if(p.focus)options.textContent='Prioridad elegida · '+names[p.focus];
  else if(phase.open){
    options.textContent='Priorizar un sector suma tres puntos en sus zonas y resta uno en las demás. ';
    for(const key of phase.sectors)choice(options.id,names[key],()=>send({type:'campaign',key}));
  }else if(phase.targets.length){
    options.textContent='Elige una promesa. Se evaluará el pago efectivo dentro de tres cierres. Anunciarla no cambia el presupuesto.';
    for(const {key,min,max,value,base} of phase.targets)
      numberOrder(options.id,labels[key]+' · base '+base+' u',value,min,max,
        value=>send({type:'promise',key,value}),'Prometer');
  }
  el('pledge-history').innerHTML=p.pledges.slice().reverse().map(x=>
    '<h3>'+x.author+' · '+labels[x.key]+'</h3>'+lines([
      ['Objetivo · cierre '+x.due,(x.key==='defense'?'≤ ':'≥ ')+x.target+' u'],
      ['Estado',x.status],...(x.actual===undefined?[]:[['Pago efectivo',x.actual+' u'],['Credibilidad',sign(x.change)]])
    ])).join('')||'<p>Sin compromisos registrados.</p>';
  const list=el('ballot-history');
  list.replaceChildren();
  if(!p.elections.length)list.textContent='Los resultados aparecerán al cerrar el mes 24.';
  for(const e of p.elections.slice().reverse()){
    const details=document.createElement('details'),t=e.totals;
    details.open=e===p.elections.at(-1);
    details.innerHTML='<summary>Cierre '+e.month+' · '+e.outgoing+' → '+e.incoming+'</summary>'+
      lines([['Censo',fmt(t.eligible)],['Participantes',fmt(t.turnout)],['Abstenciones',fmt(t.abstentions)],
        ['No válidos',fmt(t.invalid)],['Válidos',fmt(t.valid)],[e.outgoing,fmt(t.incumbent)],[e.challenger,fmt(t.opposition)]])+
      '<h3>'+e.outgoing+' / '+e.challenger+'</h3>'+
      lines(Object.entries(e.provinces).map(([id,v])=>[baseProvinces[id][0],fmt(v.incumbent)+' / '+fmt(v.opposition)]));
    list.append(details);
  }
}
el('try-politics').onclick=()=>{
  desk('files');
  el('game-rules').value='5';
  el('game-rules').focus();
};

function nationalBrief(s,r,c,next){
  const shift=(a,b)=>fmt(a)+' → '+fmt(b);
  el('population-lines').innerHTML=lines([
    ['Habitantes',fmt(c.people)],['Apoyo al gobierno',s.council?fmt(c.support)+' %':shift(c.support,next.support)+' %'],
    ...(c.active===null?[]:[['Población activa',fmt(c.active)],['Con empleo',shift(c.employed,next.employed)],
      ['Sin empleo',shift(c.unemployed,next.unemployed),tint(c.unemployed-next.unemployed)]]),
    ['Caja disponible',s.council?fmt(s.cash)+' u':shift(s.cash,r.cash)+' u'],['Próximas elecciones','En '+(24-s.month%24)+' meses']
  ]);
  const alerts=[];
  if(r.pending)alerts.push('Quedarían '+fmt(r.pending)+' u sin pagar.');
  if(r.macro?.gap)alerts.push('Faltan '+r.macro.gap+' t de hierro. Las zonas industriales concentran más desempleo.');
  if(r.macro?.demandLoss)alerts.push('La caída de la demanda afecta especialmente al comercio.');
  if(r.macro?.alternative)alerts.push('El contrato aporta '+r.macro.alternative+' t por '+r.paid.imports+' u.');
  el('briefing').textContent=alerts.join(' ')||'Sin escasez ni impagos previstos. Consulta las peticiones de los grupos sociales.';
  el('brief-action').textContent=r.pending?'Revisar presupuesto →':alerts.length?'Revisar economía →':'Ver peticiones →';
  el('brief-action').onclick=()=>{desk(r.pending?'money':alerts.length?'economy':'society');el('notice').scrollIntoView({block:'nearest'})};
  const list=el('province-list');
  list.replaceChildren();
  for(const [id,p] of Object.entries(c.provinces)){
    const after=s.council?p:next.provinces[id];
    const button=document.createElement('button');
    button.innerHTML='<strong>'+p.name+'</strong><span>'+fmt(p.people)+' hab.</span><span>Apoyo '+(s.council?p.support:shift(p.support,after.support))+' %</span>'+
      '<i style="width:'+p.support+'%"></i>'+(p.rate===null?'':'<span>Paro '+(s.council?fmt(p.rate):shift(p.rate,after.rate))+' %</span>');
    button.onclick=()=>visit(id);
    list.append(button);
  }
}

function render(){
  const s=game.view(),r=game.preview();
  showCabinetTime();
  el('term-info').textContent=' · Mandato '+s.term+' · Gobierno '+s.government+' · Reglas '+s.rules;
  el('country').textContent=s.scenario==='republic'?'República de Dirau':s.independent?'Euskadi · Independiente':'Euskadi · Autonomía';
  el('gauges').innerHTML=[['Caja',fmt(s.cash)+' u'],['Deuda',fmt(s.debt)+' u'],['Apoyo',s.support+' %'],
    ['Sanidad',s.services+' %'],['Actividad',s.activity],['Fuerza',s.power],['Hierro',s.iron+' t'],...(s.macro?[[ 'Paro',fmt(s.macro.jobless/100)+' %'],['Inflación',fmt(s.macro.inflation/100)+' %']]:[])]
    .map(([k,v])=>'<div><small>'+k+'</small><strong>'+v+'</strong></div>').join('');
  const gaugeTargets=['money','capital','society','money','economy','capital','economy','economy','economy'];
  el('gauges').querySelectorAll('div').forEach((item,i)=>jump(item,gaugeTargets[i],s));
  const prediction=s.council?game.advice():null;
  const election=s.lastElection?.month===s.month?
    'Elección ('+fmt(s.lastElection.support)+' %) · '+s.lastElection.outgoing+' → '+s.lastElection.incoming+'. ':
    s.rules>=2&&s.termSupport!==null?'Media electoral '+fmt(s.termSupport)+' % · ':'';
  const warning=r.macro?.disrupted?'Oferta de hierro limitada. ':'';
  const recession=r.macro?.demandLoss?'Recesión. ':'';
  if(prediction)notice(warning+recession+election+'Estimación del gabinete · Saldo '+spanBand(prediction.result)+' u · Apoyo '+spanBand(prediction.support)+' %'+(r.pending?' · Riesgo de impagos':''),r.pending>0);
  else notice(warning+recession+election+'Próximo cierre · Resultado '+sign(r.result)+' u · Caja '+fmt(r.cash)+' u · Apoyo '+r.support+' % · Pendiente '+fmt(r.pending)+' u',r.pending>0);
  el('care-forecast').hidden=!r.care;
  if(r.care){
    const titles={education:'Educación',health:'Sanidad',security:'Seguridad',pensions:'Pensiones'};
    el('care-forecast').innerHTML='<h3>Servicios y bienestar</h3><small>Cobertura al cierre → entrega programada para el mes siguiente</small>'+
      lines(Object.entries(titles).map(([k,label])=>[label,r.care.delivered[k]+' → '+r.care.queued[k]+' %']))+
      lines([['Bienestar al cierre',r.care.welfare+' / 100'],['Productividad educativa',sign(r.care.productivity)]])+
      '<p>La educación admite hasta 90 plazas por cada 100. La productividad reacciona un mes después de recibir el servicio.</p>';
  }
  renderEconomy(s,r);
  const c=game.census();
  nationalBrief(s,r,c,game.census(true));
  renderMandate(s);
  el('try-politics').hidden=s.rules===5;
  if(s.council){el('try-politics').textContent='Comparar con campaña clásica →'}else el('try-politics').textContent='Preparar campaña electoral →';
  el('team-tab').hidden=el('family-tab').hidden=!s.council;
  if(s.council)renderCouncil(s,r);
  for(const id of ['domestic-tab','supply-tab','residents-tab'])el(id).hidden=!s.market;
  if(s.market)renderMarket(s,r);
  const jumps=[s.market?'residents':s.council?'families':'atlas','society',...(s.macro?['economy','economy','economy']:[]),'money',s.politics?'mandates':'files'];
  el('population-lines').querySelectorAll('.line').forEach((line,i)=>jump(line,jumps[i],s));
  drawMap(c);
  drawTrend(s);
  updateAtlas({...s.atlas,census:c});
  drawNetwork(s,r);treasury(s,r);diplomacy(s,r);accounts(s);
}
el('province-groups').onclick=e=>{
  if(!e.target.dataset.sector)return;
  el('lens').value='sectors';focus=e.target.dataset.sector;
  desk('society');
  drawNetwork(game.view(),game.preview());
  openView('cabinet',el('circuit').querySelector('[data-node="'+focus+'"]'));
};
el('open-network').onclick=()=>{desk('society');openView('cabinet')};
function clockControls(container,advance,onError){
  let timer;
  const speeds=[0,0.5,1,2,4,10];
  const buttons=speeds.map(speed=>{
    const button=document.createElement('button');
    button.type='button';
    button.textContent=speed?speed+'×':'Pausa';
    button.dataset.speed=speed;
    button.title=speed?speed+' horas de juego por segundo':'Detener el reloj';
    button.onclick=()=>setSpeed(speed);
    container.append(button);
    return button;
  });
  function setSpeed(speed){
    clearInterval(timer);
    buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(speeds[i]===speed)));
    if(speed)timer=setInterval(()=>run(1),1000/speed);
  }
  function run(hours){
    try{advance(hours)}
    catch(error){pause();onError(error.message)}
  }
  const pause=()=>setSpeed(0);
  pause();
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
  window.addEventListener('pagehide',pause);
  new MutationObserver(()=>{
    if(el('cabinet-panel').hidden)pause();
  }).observe(el('cabinet-panel'),{attributes:true,attributeFilter:['hidden']});
  return {pause,jump(hours){pause();run(hours)}};
}
const hourText=t=>String(t.hour).padStart(2,'0')+':00';
function showCabinetTime(){
  const t=game.time();
  el('civil-date').textContent=t.day+'/'+t.period+'/'+t.year+' · '+hourText(t);
}
const cabinetClock=clockControls(el('speed'),hours=>{
  const closing=hours>=game.time().remaining;
  game.elapse(hours);
  if(closing)render();
  else showCabinetTime();
},message=>notice(message,true));
el('month').onclick=()=>cabinetClock.jump(game.time().remaining);
el('week').onclick=()=>cabinetClock.jump(168);
// A pending file read belongs to the most recent selection, never to the next game.
let fileSelection=0;
function replaceGame(candidate){
  cabinetClock.pause();
  game=candidate;el('trade-month').replaceChildren();el('receipt').hidden=true;el('lens').value='sectors';
  el('partner').replaceChildren();
  nextId=JSON.parse(game.save()).orders.reduce((n,c)=>/^ui-\d{1,5}$/.test(c.id)?Math.max(n,Number(c.id.slice(3))):n,0);
  focus='retired';desk('summary');render();
}
el('restart').onclick=()=>{
  try{
    const candidate=createGame(el('setting').value,el('seed').valueAsNumber,Number(el('game-rules').value),el('shock').value);
    if(!game.view().orderCount||confirm('¿Sustituir la partida actual?')){
      ++fileSelection;el('load-game').value='';replaceGame(candidate);
    }
  }catch(e){notice(e.message,true)}
};
el('save-game').onclick=()=>{
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([game.save()],{type:'application/json'}));
  link.download='Dirau-'+game.view().month+'.json';link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),1000);
};
el('load-game').onchange=async e=>{
  const selection=++fileSelection;
  const file=e.target.files[0];if(!file)return;
  try{
    if(file.size>2000000)throw Error('Archivo demasiado grande');
    const text=await file.text();
    if(selection!==fileSelection)return;
    const candidate=restore(text);
    if(!game.view().orderCount||confirm('¿Cargar el archivo y sustituir la partida?'))replaceGame(candidate);
  }catch{
    if(selection===fileSelection)notice('No se pudo validar la partida. Se conserva el estado actual.',true);
  }finally{
    if(selection===fileSelection)e.target.value='';
  }
};
// BOOT

// A comparison always starts from two new games, never from the live cabinet.
for(const [id,[name]] of Object.entries(policies)){
  for(const select of ['plan-a','plan-b'])el(select).add(new Option(name,id));
}
el('plan-a').value='flat';
el('plan-b').value='swing';
function resetComparison(){
  el('trial-stress').hidden=Number(el('trial-rules').value)<3;
  for(const id of ['plan-a','plan-b']){
    const select=el(id),option=select.querySelector('[value="school85"]');
    if(el('trial-rules').value==='4'){
      if(!option)select.add(new Option('Educación a 85 u','school85'));
    }else if(option){
      if(select.value==='school85')select.value='base';
      option.remove();
    }
  }
  el('trial-result').hidden=true;
  el('trial-status').textContent='Selecciona las políticas y pulsa Simular ambos gobiernos.';
}
el('policy-lab').addEventListener('input',resetComparison);
resetComparison();

function plotPair(a,b){
  const values=[...a.rows,...b.rows].map(row=>row.wealth);
  const bottom=Math.min(0,...values),top=Math.max(1,...values);
  const y=n=>167-144*(n-bottom)/(top-bottom);
  const x=i=>98+525*i/(a.rows.length-1);
  const chart=el('trial-chart');
  const ticks=bottom<0&&top>1&&Math.min(y(0)-y(top),y(bottom)-y(0))>22?[top,0,bottom]:[top,bottom];
  let svg=ticks.map(n=>'<path d="M98 '+y(n)+'H623" stroke="#90b1b1" opacity=".55"/>'+
    '<text x="89" y="'+(y(n)+6)+'" text-anchor="end">'+fmt(n)+'</text>').join('');
  for(const [i,trial] of [a,b].entries()){
    const points=trial.rows.map((row,m)=>x(m)+','+y(row.wealth)).join(' ');
    svg+='<polyline fill="none" stroke-width="4" '+(i?'stroke="#ffbd56" stroke-dasharray="9 5"':'stroke="#6ae1c2"')+' points="'+points+'"/>';
  }
  chart.innerHTML=svg+'<text x="98" y="195">Mes 1</text><text x="623" y="195" text-anchor="end">Mes '+a.rows.length+'</text>';
}
el('school-trial').onclick=()=>{
  const preset={'trial-rules':'4','trial-country':'republic','trial-length':'12','trial-shock':'none',
    'trial-seed':'42','plan-a':'base','plan-b':'base','extra-a':'0','extra-b':'0'};
  for(const [id,value] of Object.entries(preset))el(id).value=value;
  resetComparison();
  el('plan-b').value='school85';
  comparePolicies();
};
el('simulate-pair').onclick=comparePolicies;
function comparePolicies(){
  const opts={scenario:el('trial-country').value,rules:Number(el('trial-rules').value),
    months:Number(el('trial-length').value),seed:el('trial-seed').valueAsNumber};
  try{
    const [a,b]=['a','b'].map(id=>{
      const plan=el('plan-'+id).value;
      const policy=plan==='school85'?{policy:'base',education:85}:{policy:plan};
      return playPolicy(createGame,{...opts,...policy,
        ...(opts.rules>=3?{shock:el('trial-shock').value,imports:el('extra-'+id).valueAsNumber}:{})});
    });
    el('trial-services').hidden=opts.rules!==4;
    if(opts.rules===4){
      const series=[['paidSchool','Pago escolar (u)'],['school','Cobertura escolar (%)'],['welfare','Bienestar'],['support','Apoyo (%)'],['productivity','Productividad educativa']];
      el('trial-services').innerHTML='<h3>Primeros tres cierres · A / B</h3>'+series.map(([k,label])=>
        '<p><strong>'+label+'</strong><br>'+a.rows.slice(0,3).map((row,i)=>['Ene','Feb','Mar'][i]+' '+row[k]+' / '+b.rows[i][k]).join(' · ')+'</p>').join('');
    }
    const first=a.rows.findIndex((r,i)=>r.wealth!==b.rows[i].wealth);
    const outcome=dominates(a.summary,b.summary)?'A':dominates(b.summary,a.summary)?'B':null;
    el('trial-status').textContent=(first===-1?'Mismo patrimonio mes a mes. ':'Primera diferencia patrimonial en el mes '+(first+1)+'. ')+
      (outcome?outcome+' mejora al menos un indicador sin empeorar los demás en patrimonio, apoyo, actividad, sanidad, fuerza y meses con atrasos.':'Ninguna política domina en todos los indicadores evaluados.');
    el('key-plans').innerHTML=[a,b].map((trial,i)=>'<span>'+(i?'B':'A')+' · '+(trial.summary.education?'Educación '+trial.summary.education+' u':policies[trial.summary.policy][0])+(opts.rules>=3?' · '+trial.summary.imports+' t/mes':'')+'</span>').join('');
    plotPair(a,b);
    const metrics=[['wealth','Patrimonio final'],['cash','Caja final'],['minCash','Caja mínima'],['debt','Deuda'],
      ['pending','Pendiente'],['arrearsMonths','Meses con atrasos'],['support','Apoyo medio (%)'],['activity','Actividad media'],
      ['services','Sanidad media (%)'],['power','Fuerza media'],...(opts.months>=24?[['renewals','Reelecciones de '+Math.floor(opts.months/24)]]:[])];
    if(opts.rules===4)metrics.push(['school','Cobertura escolar media (%)'],['welfare','Bienestar medio']);
    if(opts.rules>=3)metrics.push(['totalGap','Hierro faltante (t)'],['importsPaid','Compra urgente (u)'],
      ['peakJobless','Paro máximo (%)'],['peakInflation','Inflación máxima (%)'],['prices','Índice final']);
    el('trial-values').innerHTML=metrics.map(([key,title])=>'<tr><th scope="row">'+title+'</th>'+
      [a,b].map(t=>'<td>'+fmt(Math.round(t.summary[key]*100)/100)+'</td>').join('')+'</tr>').join('');
    el('trial-result').hidden=false;
  }catch(error){
    el('trial-result').hidden=true;
    el('trial-status').textContent=error.message;
  }
};

const spanBand=b=>fmt(b.low)+' a '+fmt(b.high);
let seat='society';
function jump(item,id,s){
  const button=document.createElement('button');
  button.className=item.className;
  button.innerHTML=item.innerHTML;
  if(id==='economy'&&!s.macro)id='money';
  button.onclick=()=>{
    if(id==='atlas')return openView('overview');
    desk(id);
    const target=el('cabinet-panel').querySelector('.desks [data-desk="'+id+'"]');
    target.focus({preventScroll:true});
    target.scrollIntoView({block:'nearest'});
  };
  item.replaceWith(button);
}
function renderCouncil(s,r){
  const a=game.advice(),minister=a[seat],c=s.council;
  for(const key of ['finance','society']){
    const b=el(key+'-seat');
    b.setAttribute('aria-pressed',String(seat===key));
    b.onclick=()=>{seat=key;renderCouncil(s,r)};
  }
  el('minister').innerHTML='<h2>'+minister.name+'</h2>'+minister.profile+
    lines([['Conocimiento',minister.knowledge+' / 100'],['Práctica',fmt(minister.experience)+' meses equivalentes'],
      ['Aprendizaje',minister.speed+'×'],['Competencia',minister.skill+' / 100']]);
  const year=game.outlook();
  el('predictions').innerHTML='<h3>Próximo cierre</h3>'+lines(seat==='society'?
    [['Población',spanBand(a.population)],['Apoyo',spanBand(a.support)+' %']]:
    [['Resultado',spanBand(a.result)+' u'],['Actividad',spanBand(a.activity)]])+
    '<h3>En doce meses · sin nuevas medidas</h3>'+lines(seat==='society'?
    [['Población',spanBand(year.population)],['Cambio',spanBand(year.growth)]]:[['Caja',spanBand(year.cash)+' u']]);
  const list=el('candidates');
  list.replaceChildren();
  for(const person of minister.candidates){
    const row=document.createElement('div');
    row.className='candidate';
    row.innerHTML='<b class="seal">'+person.name.split(' ').map(n=>n[0]).join('')+'</b><div><strong>'+person.name+
      '</strong><br><small>'+person.profile+' · '+fmt(person.experience)+' meses</small><meter min="0" max="100" value="'+person.skill+'"></meter> '+person.skill+'</div>';
    const appoint=document.createElement('button');
    appoint.textContent=person.assigned?(person.assigned===seat?'En el cargo':'Otra cartera'):'Nombrar';
    appoint.disabled=!!person.assigned;
    appoint.onclick=()=>send({type:'appoint',key:seat,value:person.id});
    row.append(appoint);list.append(row);
  }
  const last=s.last?.households,h=r.households;
  el('family-advice').innerHTML='<h3>Horizonte de doce meses</h3>'+lines([
    ['Cambio de población',spanBand(year.growth)],['Caja estimada',spanBand(year.cash)+' u']])+
    (year.cash.low<=0?'<p class="down">Riesgo de agotar la caja con las medidas actuales.</p>':'');
  el('children').innerHTML=lines([['Habitantes',fmt(c.population)],['Primeros hijos / siguientes',fmt(c.first)+' / '+fmt(c.next)],['Pensionistas',fmt(c.retired)],
    ['Último mes · nacimientos / muertes',last?last.births+' / '+last.deaths:'—'],
    ['Previsión · '+a.society.name,spanBand(a.population)],['Coste previsto',h.transfer+' u']]);
  el('family-orders').replaceChildren();
  for(const key of ['firstChild','nextChild'])numberOrder('family-orders',labels[key],s.budget[key],0,500,value=>send({type:'budget',key,value}));
  el('baskets').innerHTML='<small>Previsión del próximo cierre · u</small>'+lines([['Empresas privadas',h.privateSales],
    ['Ventas públicas',h.publicSales],['Coste público diferido',h.cost],['Ahorro',h.savings],['Saldo público de ventas',sign(h.publicSales-h.cost)+' u']])+
    h.rows.map((row,i)=>'<h3>Renta '+['baja','media','alta'][i]+' · '+row.income+' u</h3>'+
      '<div class="basket">'+['food','health','energy','transport','savings'].map(k=>'<i style="flex:'+row[k]+'"></i>').join('')+'</div>'+
      '<small>Alimentos '+row.food+' · Sanidad '+row.health+' · Energía '+row.energy+' · Transporte '+row.transport+' · Ahorro '+row.savings+'</small>').join('');
  el('credit').insertAdjacentHTML('beforeend',lines([['Historial crediticio',c.credit+' / 100'],['Tipo mensual',fmt(c.rate/100)+' %'],
    ['Empresas activas',fmt(c.firms)],['Flujo de inversión',sign(c.investment)]]));
}
function drawMap(c){
  const layer=el('mini-layer').value;
  const points=[[109,65],[234,77],[91,126],[203,134],[166,184]];
  const shapes=[...document.querySelectorAll('#game-panel [data-province]')];
  let svg='<defs><pattern id="waves6" width="13" height="9" patternUnits="userSpaceOnUse"><path d="M1 4q3 2 7 0" stroke="#80c9cb" opacity=".23" fill="none" stroke-width=".6"/></pattern>'+
    '<pattern id="land6" width="8" height="7" patternUnits="userSpaceOnUse"><path d="M1 5l2 -1" stroke="#162b26" opacity=".16" stroke-width=".8"/></pattern></defs>'+
    '<rect width="350" height="230" fill="url(#waves6)"/>';
  const labels=[];
  for(const [i,shape] of shapes.entries()){
    const id=shape.dataset.province,p=c.provinces[id],[x,y]=points[i],d=shape.getAttribute('d');
    const value=p[layer]===null?'—':fmt(p[layer])+(layer==='people'?'':'%');
    const fill=layer==='rate'?(p.rate>8?'#d78454':'#dac680'):layer==='people'?'hsl(160 36% '+(89-p.people/600)+'%)':
      p.support>=60?'#72a976':p.support>=50?'#acbf7e':'#d7ad6e';
    svg+='<path d="'+d+'" stroke="#8ad2cf" stroke-width="5" opacity=".5"/>';
    labels.push('<g data-place="'+id+'" role="button" tabindex="0" aria-label="'+p.name+' '+value+'">'+
      '<path d="'+d+'" fill="'+fill+'" stroke="#213e39" stroke-width="1.2"/><path d="'+d+'" fill="url(#land6)"/>'+
      '<g transform="translate('+x+' '+y+')"><rect x="-32" y="-10" width="64" height="20" rx="3" fill="#132f35" stroke="#efd89e" stroke-width=".65"/>'+
      '<text text-anchor="middle" y="3" font-size="9" fill="#fff5d5">'+p.name+' · '+value+'</text></g></g>');
  }
  svg+=labels.join('')+'<g pointer-events="none">';
  for(const [id,x,y,scale] of [['forest',206,57,.29],['forest',274,84,.27],['farm',213,161,.28],['farm',172,118,.2],['works',72,108,.3],['port',106,153,.22],['town',222,199,.36],['port',119,193,.27],['town',115,88,.25]])
    svg+='<use href="#'+id+'" transform="translate('+x+' '+y+') scale('+scale+')"/>';
  for(const x of [88,103,120,139])svg+='<path d="M'+(x-12)+' 51l12 -17 13 17Z" fill="#69775d"/><path d="M'+(x-6)+' 43l6 -9 7 9 -7 -3Z" fill="#f7edce"/>';
  svg+='<g transform="translate(309 173)"><circle r="13" fill="none" stroke="#d4cb97"/><path d="M0 -20L5 0 0 20 -5 0Z" fill="#ebcf83"/><path d="M0 -20L5 0H0Z" fill="#f9f2d4"/><text y="-23" text-anchor="middle" font-size="8" fill="#fdf2d4">N</text></g></g>';
  el('mini-map').innerHTML=svg;
  for(const name of el('mini-map').querySelectorAll('[data-place] g')){
    name.style.pointerEvents='none';
    el('mini-map').append(name);
  }
  for(const region of el('mini-map').querySelectorAll('[data-place]')){
    region.onclick=()=>visit(region.dataset.place);
    region.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();region.onclick()}};
  }
}
function drawTrend(s){
  const data=s.trend;
  el('trajectory').dataset.desk=s.macro?'economy':'money';
  el('trajectory').onclick=()=>desk(s.macro?'economy':'money');
  if(data.length===1){
    el('trajectory').innerHTML='<div class="dials">'+[['Apoyo',s.support,100],['Sanidad',s.services,100],['Actividad',s.activity,160]].map(([label,v,max])=>
      '<span><i style="--level:'+v*100/max+'%">'+v+'</i>'+label+'</span>').join('')+'</div>';
    return;
  }
  const line=(key,color,ceiling)=>{
    const points=data.map((r,i)=>[8+304*i/Math.max(1,data.length-1),85-72*r[key]/ceiling]);
    return '<polyline fill="none" stroke="'+color+'" stroke-width="2.5" points="'+points.map(p=>p.join(',')).join(' ')+'"/>'+
      '<circle cx="'+points.at(-1)[0]+'" cy="'+points.at(-1)[1]+'" r="3" fill="'+color+'"/>';
  };
  el('trajectory').innerHTML='<svg viewBox="0 0 320 96" aria-hidden="true"><path d="M8 13H312M8 49H312M8 85H312" stroke="#456168"/>'+
    line('support','#f3c45f',100)+line('activity','#66d7be',160)+'</svg><span>Apoyo · '+s.support+' %</span>　<b>Actividad · '+s.activity+'</b><br><small>Últimos '+data.length+' registros · 0–100 % / 0–160</small>';
}
el('mini-layer').onchange=()=>drawMap(game.census());
el('institution').onchange=()=>drawNetwork(game.view(),game.preview());
let collective='workers';
const collectiveNames={workers:'Trabajadores',owners:'Empresarios',pensioners:'Pensionistas',
  army:'Militares',civil:'Funcionarios',students:'Estudiantes',green:'Ecologistas',regional:'Nacionalistas'};
function drawCivic(){
  const stats=game.constituencies(el('institution').value);
  const keys=Object.keys(stats.groups);
  const positions=keys.map((k,i)=>[270+194*Math.sin(i*Math.PI/4),242-178*Math.cos(i*Math.PI/4)]);
  const links=positions.map(([x,y],i)=>'<path d="M270 242L'+x+' '+y+'" stroke="#9fc6b7" opacity=".58" stroke-width="'+(1+stats.groups[keys[i]].power/22)+'"/>');
  el('circuit').innerHTML=links.join('')+'<circle cx="270" cy="242" r="52" stroke="#efbc5e" fill="#213738"/>'+
    '<text x="270" y="238">Legitimidad</text><text x="270" y="263" class="value">'+stats.legitimacy+'</text>'+
    keys.map((k,i)=>{
      const [x,y]=positions[i],g=stats.groups[k],radius=33+g.power*.32;
      const color=g.satisfaction>=50?'#8ce8af':'#ffaea1';
      return '<g data-collective="'+k+'" transform="translate('+x+' '+y+')" role="button" aria-label="'+collectiveNames[k]+', poder '+g.power+'" tabindex="0" aria-pressed="'+(collective===k)+'">'+
        '<circle r="'+radius+'" stroke="'+(k===collective?'#ffd27d':color)+'" stroke-width="'+(k===collective?4:1.6)+'" fill="'+(k===collective?'#4b4733':'#152f38')+'"/>'+
        '<text y="-4" style="font-size:'+Math.min(15,2.9*radius/collectiveNames[k].length)+'px">'+collectiveNames[k]+'</text>'+
        '<text y="20" class="value" style="fill:'+color+'">'+g.power+'</text></g>';
    }).join('');
  for(const node of el('circuit').querySelectorAll('[data-collective]')){
    node.onclick=()=>{collective=node.dataset.collective;drawCivic();el('circuit').querySelector('[aria-pressed=true]').focus({preventScroll:true})};
    node.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();node.onclick()}};
  }
  const g=stats.groups[collective];
  el('actor').textContent=collectiveNames[collective];
  el('membership').textContent=fmt(g.people)+' de '+fmt(stats.people)+' habitantes · Las afiliaciones pueden solaparse.';
  el('causes').innerHTML=lines([['Poder institucional',g.power],['Peso demográfico',g.size],['Recursos',g.wealth],
    ['Acceso institucional',sign(g.bonus)],['Base común',7],['Satisfacción',g.satisfaction],['Confianza',g.confidence],['Apoyo territorial',g.support+' %']]);
  el('suggestion').className='';
  el('suggestion').replaceChildren();
  choice('suggestion','Ver canal · '+names[g.channel],()=>{focus=g.channel;el('lens').value='sectors';drawNetwork(game.view(),game.preview())});
  el('power-detail').textContent='El número central mide legitimidad. En cada círculo figura el poder del colectivo y el color indica satisfacción. Los canales son aproximaciones experimentales.';
}
el('lens').onchange=()=>drawNetwork(game.view(),game.preview());
const commodityNames={iron:'Hierro',aluminium:'Aluminio',copper:'Cobre',fish:'Pescado',meat:'Carne',chips:'Chips'};
const wheelColors=['#edbc63','#62cfc1','#ee8a70','#92a9ed','#c1dc81','#d89cca','#9ad5ec'];
let selectedGood='copper';
function ribbon(parts){
  return '<div class="ribbon" aria-hidden="true">'+parts.map(([n,color])=>'<i style="flex:'+n+';background:'+color+'"></i>').join('')+'</div>';
}
function renderPopulation(){
  const filter=el('population-filter'),d=game.demographics(filter.value,Number(el('population-window').value));
  const names={birth:'Ciudadanía de nacimiento',naturalised:'Por naturalización',foreign:'Sin ciudadanía del emisor',Local:filter.value==='origin'?'Nacidos aquí':'Local'};
  let angle=0;
  const arcs=d.rows.map(({people},i)=>{
    const from=angle;
    angle+=people*360/d.people;
    return wheelColors[i]+' '+from+'deg '+angle+'deg';
  });
  el('population-wheel').innerHTML='<div class="donut" style="background:conic-gradient('+arcs.join(',')+')"><div><strong>'+fmt(d.people)+'</strong><span>residentes</span><b>'+sign(d.people-d.previous)+'</b></div></div>';
  el('resident-title').textContent=filter.selectedOptions[0].text;
  el('resident-legend').innerHTML=d.rows.map((row,i)=>{
    const percent=Math.round(row.people*10000/d.people)/100;
    return '<div class="cohort"><div><i style="background:'+wheelColors[i]+'"></i>'+ (names[row.key]||row.key)+'</div><strong>'+fmt(row.people)+'</strong><small>'+fmt(percent)+' %</small><b class="'+tint(row.delta)+'">'+(row.delta===0?'= 0':sign(row.delta))+'</b></div>';
  }).join('');
  el('resident-trend').innerHTML=lines([['Hace '+d.months+' meses',fmt(d.previous)],['Cambio neto',sign(d.people-d.previous)]]);
  el('citizen-note').textContent='Autoridad de ciudadanía · '+d.issuer+'. El origen de nacimiento se conserva al adquirir ciudadanía.';
}
function renderMarket(s,r){
  const m=r.market,f=m.food;
  el('food-chart').innerHTML='<div class="big-volume">'+f.sold+' <small>/ '+f.demand+' t</small></div>'+
    ribbon([[f.publicUnits,'#65d6b3'],[f.privateUnits,'#e5bf72'],[f.unmet,'#eb8675']])+
    lines([['Red pública',f.publicUnits+' t · '+f.publicPrice+' u/t'],['Red privada',f.privateUnits+' t · '+f.privatePrice+' u/t'],
      ['Demanda sin atender',f.unmet+' t'],['Presupuesto de los hogares',f.budget+' u'],['Consumo efectivo',f.gross+' u']]);
  el('fiscal-flow').innerHTML='<h3>Destino del gasto alimentario</h3>'+
    ribbon([[f.publicSales,'#65d6b3'],[f.declared,'#e5bf72'],[f.hidden,'#eb8675']])+
    lines([['Ventas públicas',f.publicSales+' u'],['Privadas declaradas',f.declared+' u'],['Privadas ocultas',f.hidden+' u'],
      ['Impuesto al consumo · toda la economía',r.taxes.consumption.received+' u']]);
  el('food-orders').replaceChildren();
  for(const [key,title,min,max] of [['publicShare','Cupo público (%)',0,100],['price','Precio público (u/t)',1,10]])
    numberOrder('food-orders',title,s.market[key],min,max,value=>send({type:'market',key,value}));
  el('food-result').innerHTML=lines([['Coste por tonelada',f.unitCost+' u'],['Coste de la red pública',f.publicCost+' u'],
    ['Resultado público',sign(f.publicSales-f.publicCost)+' u',tint(f.publicSales-f.publicCost)],['Beneficio privado',f.profit+' u']]);
  el('audit-orders').replaceChildren();
  numberOrder('audit-orders','Inspección (u/mes)',s.budget.inspection,0,100,value=>send({type:'budget',key:'inspection',value}));
  el('audit-result').innerHTML=lines([['Corrupción · hoy → cierre',f.corruption+' → '+m.nextCorruption+' / 100'],
    ['Ocultación privada',f.hiddenRate+' %'],['Beneficio gravable de alimentación',f.taxableProfit+' u']]);
  const period=el('trade-month'),previous=period.value;
  period.replaceChildren(new Option('Próximo cierre',''),...Array.from({length:s.month},(_,i)=>new Option('Cierre '+(s.month-i),s.month-i-1)));
  period.value=previous;
  function show(){
    const report=period.value===''?m:game.report(Number(period.value)).market;
    const k=selectedGood,row=report.goods[k],unit=k==='chips'?' lotes':' t';
    const picker=el('goods-picker');
    picker.replaceChildren();
    for(const [id,title] of Object.entries(commodityNames)){
      const btn=document.createElement('button');
      btn.textContent=title;
      btn.setAttribute('aria-pressed',String(id===k));
      btn.onclick=()=>{selectedGood=id;show();picker.querySelector('[aria-pressed=true]').focus({preventScroll:true})};
      picker.append(btn);
    }
    const route=el('resource-route');
    route.innerHTML='<h3>'+commodityNames[k]+' · balance</h3>'+lines([
      ['Existencia inicial',row.open+unit],...row.sources.map(x=>['Producción · '+baseProvinces[x.province][0],x.n+unit]),
      ['Importación',row.imported+unit],['Uso interno',row.used+unit],['Exportación',row.exported+unit],
      ['Merma',row.waste+unit],['Existencia final',row.close+unit]]);
    const home=s.scenario==='autonomy'?'Euskadi':'Dirau';
    const moves=report.trades.filter(x=>x.key===k);
    el('shipment-log').innerHTML='<h3>Contrapartes</h3>'+(moves.map(t=>{
      const partner=report.partners[t.partner];
      return '<div class="cargo"><strong>'+(t.inbound?partner.name+' → '+home:home+' → '+partner.name)+'</strong>'+
        '<span>'+t.quantity+unit+' · '+t.amount+' u</span></div>'+lines([['Almacén de '+partner.name,partner.open[k]+' → '+partner.stock[k]+unit]]);
    }).join('')||'<p>Sin envíos exteriores de este recurso.</p>');
    el('line-flow').innerHTML='<div class="assembly"><span>Cobre<b>'+report.goods.copper.used+' t</b></span> + <span>Aluminio<b>'+report.goods.aluminium.used+' t</b></span> → <span>Chips<b>'+report.goods.chips.produced+' lotes</b></span></div>'+
      lines([['Productividad',report.productivity+' / 100'],['Capacidad',report.capacity+' lotes'],['Efecto sobre actividad',sign(report.impact)]]);
    el('copper-order').hidden=period.value!=='';
    el('port-status').innerHTML='<h3>Terminal · todos los recursos</h3>'+ribbon([[report.freight,'#247668'],[80-report.freight,'#d7cdb5']])+
      lines([['Carga',report.freight+' / 80 t'],['Fondos comerciales',fmt(report.closingFunds)+' u']])+
      report.trades.map(t=>'<div class="line"><span>'+commodityNames[t.key]+' · '+report.partners[t.partner].name+'</span><strong>'+(t.inbound?'Entrada ':'Salida ')+t.mass+' t</strong></div>').join('');
  }
  period.onchange=show;
  el('copper-order').replaceChildren();
  numberOrder('copper-order','Pedido de cobre (t/mes)',s.market.copper,0,20,value=>send({type:'market',key:'copper',value}));
  show();
  renderPopulation();
}
el('population-filter').onchange=el('population-window').onchange=renderPopulation;
desk('summary');render();

// A modal keeps the time controls of the modern campaign out of this experiment.
{
  const ui=k=>el('port-'+k);
  const tabs=[...el('port-nav').querySelectorAll('button')];
  let state=ports.start(),last=null,history=[],tab='yard';
  const months='Enero Febrero Marzo Abril Mayo Junio Julio Agosto Septiembre Octubre Noviembre Diciembre'.split(' ');
  const date=n=>months[n%12]+' de '+(1450+Math.floor(n/12));
  for(const [k,name] of Object.entries(ports.names))ui('product').add(new Option(name,k));
  ui('product').value='bread';
  for(const r of ports.step(state).rows)ui('stop').add(new Option(r.title,r.key));
  const options=()=>({tax:+ui('tax').value,preserve:+ui('preserve').value,aid:ui('aid').value,
    imports:ui('imports').value==='yes',relief:ui('relief').value==='yes',badHarvest:ui('harvest').value==='bad',
    mixed:ui('source').value==='mixed',land:!['land','both'].includes(ui('ban').value),
    sea:!['sea','both'].includes(ui('ban').value),
    release:ui('release').value==='yes',route:ui('route').value==='yes',stop:ui('stop').value});
  function paint(){
    const policy=options(),plan=ports.step(state,policy);
    const r=last||plan,s=r.state;
    showPortTime();
    for(const btn of tabs){
      const active=btn.dataset.port===tab;
      btn.setAttribute('aria-pressed',String(active));ui(btn.dataset.port).hidden=!active;
    }
    ui('embargo').hidden=!policy.mixed;
    ui('supply').innerHTML=lines([
      ['Mineral en reserva',plan.goods.ore.open+' kg'],
      ['Extracción prevista',plan.goods.ore.made+' kg'],
      ['Entrada por tierra / mar',plan.cargo.land+' / '+plan.cargo.sea+' kg'],
      ['Hierro previsto',plan.goods.iron.made+' / 40 kg'],
      ['Puestos en la ferrería',plan.rows.find(row=>row.key==='iron').jobs+' / 6'],
      ['Objetivo local del mes siguiente',plan.state.orePlan+' kg']]);
    ui('risk').textContent='Plan de '+date(state.month)+' · '+plan.reason;
    ui('plan').innerHTML=lines([['Caja inicial del astillero',fmt(state.cash.yard)+' u'],
      ['Roble necesario de Sakana',plan.shortage+' kg'],['Financiación que falta',plan.gap+' u'],
      ['Desembolso autorizado',plan.aid+' u'],['Inactividad al cierre',plan.state.idle+' / 3 meses']]);
    ui('mode').textContent=(last?'Cierre · ':'Simulación · ')+date(s.month-1);
    ui('book').innerHTML=lines([['Empleo',r.jobs+' / '+r.capacity],['Valor añadido',fmt(r.value)+' u'],
      ['Tesoro',fmt(s.cash.crown)+' u'],['Productores',fmt(s.cash.village)+' u'],['Granero público',fmt(s.granary)+' kg'],
      ['Caja del astillero',fmt(s.cash.yard)+' u'],['Crédito pendiente',s.debt+' u'],['Capital público',s.share+' %'],
      ['Situación naval',r.reason]]);
    ui('observed').innerHTML=last?'<h3>Cierre de '+date(state.month-1)+'</h3>'+
      Object.values(last.households).map(h=>{
        const gap=x=>fmt(x.kcal)+' kcal · '+fmt(x.protein)+' g proteína';
        return '<article class="guild"><b>'+h.title+'</b> · '+h.jobs+' puestos'+
          lines([['Salarios',fmt(h.wage)+' u'],['Socorro',fmt(h.relief)+' u'],['Comida',fmt(h.spent)+' u'],['Reparaciones',fmt(h.repairCost)+' u'],
            ['Ahorro del mes',sign(h.saving)+' u'],['Saldo',fmt(h.end)+' u'],
            ['Energía',fmt(h.actual.kcal)+' / '+fmt(h.target.kcal)+' kcal'],
            ['Proteína',fmt(h.actual.protein)+' / '+fmt(h.target.protein)+' g'],
            ['Falta por oferta',gap(h.supply)],['Falta por renta',gap(h.income)]])+
          '<small>'+Object.entries(h.eaten).map(([k,n])=>ports.names[k]+' '+n+(k==='eggs'?' ud':' kg')+
            (h.home[k]?' (propio)':'')).join(' · ')+'</small></article>';
      }).join(''):'<p>Cierra el primer mes para ver los consumos observados.</p>';
    ui('history').innerHTML=history.map(({month,households})=>'<details><summary>'+date(month-1)+'</summary>'+
      lines(Object.values(households).map(h=>[h.title,fmt(h.end)+' u · déficit '+fmt(h.supply.kcal+h.income.kcal)+' kcal']))+'</details>').join('');
    const who={inland:'Interior',city:'Villas',coast:'Costa',crown:'Tesoro',yard:'Astillero',village:'Productores',outside:'Exterior'};
    ui('pay').innerHTML=lines(r.payments.map(x=>[x.label+' · '+who[x.from]+' → '+who[x.to],fmt(x.n)+' u']))||'Sin pagos';
    ui('meals').innerHTML='<h3>Abastos previstos · '+date(state.month)+'</h3>'+
      Object.entries(plan.needs).map(([k,n])=>{
        const used=plan.goods[k].eaten+(k==='fish'?plan.goods.cured.eaten:0);
        return (k==='fish'?'Pescado y salazón':ports.names[k])+' · '+used+' / '+n+(k==='eggs'?' ud':' kg')+
          '<progress aria-label="'+ports.names[k]+'" max="'+n+'" value="'+used+'"></progress>';
      }).join('');
    const key=ui('product').value,g=plan.goods[key];
    const unit=k=>['eggs','boat'].includes(k)?' ud':['water','brine'].includes(k)?' l':' kg';
    const rows=plan.rows.filter(x=>x.outputs[key]||x.inputs[key]);
    ui('flow').innerHTML=(key==='grain'?'<p>Sembrado en noviembre · '+fmt(plan.state.sown)+' kg en el campo. La cosecha llega en agosto.</p>':'')+rows.map(x=>'<div class="guild"><b>'+x.title+' · '+x.area+'</b><small>'+
      [x.inputs,x.outputs].map(io=>Object.entries(io).map(([k,n])=>n*x.batches+unit(k)+' '+ports.names[k]).join(' + ')||'Extracción o cosecha').join(' → ')+'</small></div>').join('')+
      lines(['Apertura','Producción','Importación','Del granero','Transformación y uso','Consumo familiar','Merma','Tributo','Exportación','Cierre']
        .map((label,i)=>[label,fmt(g[['open','made','bought','released','used','eaten','waste','tax','sold','end'][i]])+unit(key)]));
    const adviser=game.view().council?game.advice().finance:{skill:30,name:'Escribano'};
    const bands=ports.forecast(r,policy,adviser.skill);
    const field=ui('sort').value;
    ui('skill').textContent=(last?'Cierre':'Ensayo')+' de '+date(s.month-1)+'. '+adviser.name+' · habilidad '+adviser.skill+'/100. Intervalos de empleo para '+date(s.month)+'. Margen estimado a precios de referencia.';
    const rank=x=>field==='trend'?(bands[x.key].low+bands[x.key].high)/2-x.jobs:x[field];
    ui('list').innerHTML=[...r[ui('group').value]].sort((a,b)=>field==='area'?(a.area||a.title).localeCompare(b.area||b.title,'es'):rank(b)-rank(a)).map(x=>{
      const b=bands[x.key];
      return '<div class="guild"><b>'+x.title+'</b> · '+x.jobs+' puestos'+
        '<small>'+(x.area?x.area+' · '+x.sector+' · ':'')+'Previsión '+b.low+'–'+b.high+(b.low>x.jobs?' ↑':b.high<x.jobs?' ↓':'')+'</small>'+
        '<progress aria-label="'+x.title+'" max="'+(x.slots||1)+'" value="'+x.jobs+'"></progress>'+
        '<small>Valor añadido '+fmt(x.value)+' u · '+(r.value?(100*x.value/r.value).toFixed(1):'—')+' % del total · Margen '+sign(x.margin)+' u'+
        (x.exports?' · Exportación '+x.exports+' u':'')+(x.tax?' · Tributo '+x.tax+' kg':'')+'</small></div>';
    }).join('');
  }
  ui('open').onclick=()=>{cabinetClock.pause();paint();el('ports').showModal()};
  ui('exit').onclick=()=>el('ports').close();
  for(const btn of tabs)btn.onclick=()=>{tab=btn.dataset.port;paint()};
  for(const select of el('ports').querySelectorAll('select'))select.onchange=paint;
  function showPortTime(){
    const t=ports.time(state);
    ui('date').textContent=t.day+' de '+date(state.month)+' · '+hourText(t);
  }
  const portClock=clockControls(ui('speed'),hours=>{
    const result=ports.elapse(state,hours,options());
    state=result.state;
    if(!result.reports.length){showPortTime();return}
    for(const report of result.reports){
      last=report;
      history=[{month:last.state.month,households:last.households},...history.slice(0,11)];
    }
    ui('message').textContent='✓ '+date(state.month-1)+' · '+last.reason+' · '+last.jobs+' puestos';
    paint();
  },message=>ui('message').textContent=message);
  el('ports').addEventListener('close',portClock.pause);
  ui('week').onclick=()=>portClock.jump(168);
  ui('next').onclick=()=>portClock.jump(ports.time(state).remaining);
  ui('reset').onclick=()=>{
    portClock.pause();
    state=ports.start();last=null;
    for(const k of ['tax','preserve','stop','aid'])ui(k).value=ports.defaults[k];
    ui('source').value='local';ui('ban').value='none';
    ui('route').value='yes';ui('release').value='no';
    history=[];ui('harvest').value='normal';ui('imports').value='yes';ui('relief').value='no';
    ui('message').textContent='Ensayo reiniciado';paint();
  };
}
