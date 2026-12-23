// Browser adapter. Engine and adapter share an inline module in the Pages build.
const el=id=>document.getElementById(id);
const fmt=n=>n.toLocaleString('es-ES');
const sign=n=>(n>0?'+':'')+fmt(n);
const labels={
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
let game=createGame('republic',42,3,'combined'), focus='retired', nextId=0;
const desks=[...el('cabinet-panel').querySelectorAll('.desk')];
function desk(id){
  desks.forEach(d=>d.hidden=d.id!==id);
  for(const btn of el('cabinet-panel').querySelectorAll('.desks button'))btn.setAttribute('aria-pressed',String(btn.dataset.desk===id));
}
for(const btn of el('cabinet-panel').querySelectorAll('[data-desk]'))btn.onclick=()=>desk(btn.dataset.desk);
function notice(text,error=false){
  el('notice').className=error?'error':'';
  el('notice').textContent=text;
}
function send(order){
  try{
    game.dispatch({id:'ui-'+(++nextId),...order});
    render();
  }catch(e){notice(e.message,true)}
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
    const c=color(points),endX=a-dx*53,endY=b-dy*53;
    const path='M'+(x+dx*49)+' '+(y+dy*49)+'L'+endX+' '+endY;
    svg+='<g stroke="'+c+'" opacity="'+(points?1:.45)+'"><path d="'+path+'" stroke-width="1"/>'+
      (points?'<path class="flow" d="'+path+'" stroke-width="'+Math.min(5,2+Math.abs(points)/6)+'"/>':'')+
      '<path transform="translate('+endX+' '+endY+') rotate('+angle+')" d="M0 0 -8 -4 -8 4Z" fill="'+c+'"/></g>';
  }
  for(const [key,[x,y]] of Object.entries(coords)){
    const state=key==='state',score=state?r.support:r.pressure[key];
    const value=state?score+'%':sign(score);
    const c=state?'#efc468':color(score);
    svg+='<g transform="translate('+x+' '+y+')" tabindex="0" role="button" aria-pressed="'+(key===focus)+'" aria-label="'+names[key]+' '+value+'" data-node="'+key+'">'+
      '<circle r="48" stroke="'+(key===focus?'#ffde94':c)+'" stroke-width="'+(key===focus?4:1.6)+'" fill="'+(key===focus?'#4b4733':'#152f38')+'"/>'+
      '<text y="-4">'+names[key]+'</text><text class="value" y="23" style="fill:'+c+'">'+value+'</text></g>';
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
  el('suggestion').replaceChildren();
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
  const requests={farm:'borders',industry:'industry',trade:'sports',retired:'pensions',staff:'wages',forest:'education',defense:'defense'};
  const key=requests[focus];
  const order=key?{type:'budget',key,value:Math.min(500,s.budget[key]+20)}:{type:'buy',key:'trucks',value:1};
  el('suggestion').textContent=key?'Petición · '+labels[key]+' de '+s.budget[key]+' a '+order.value+' u mensuales.':'Petición · Comprar un camión por 40 u.';
  if(key&&order.value===s.budget[key])return;
  try{
    const trial=game.project(order);
    el('suggestion').insertAdjacentHTML('beforeend',lines([['Cambio en caja al cierre',sign(trial.cash-r.cash)],['Puntos del grupo',sign(trial.pressure[focus]-r.pressure[focus])]]));
    choice('suggestion','Aceptar propuesta',()=>send(order));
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
    numberOrder('budget-form',labels[key],n,0,500,value=>send({type:'budget',key,value}));
  }
  el('forecast').innerHTML=book(r,s);
  const admin=r.administration;
  if(s.rules>=2){
    el('forecast').insertAdjacentHTML('beforeend','<h3>Actividad y recaudación</h3>'+lines([
      ['Actividad de partida',s.activity],['Actividad gravable',r.taxableActivity],
      ['Efecto de los tipos sobre la actividad',sign(r.fiscalEffect)],['Actividad siguiente',r.activity]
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
  el('credit').innerHTML=lines([['Principal',s.debt],['Interés al cierre',r.due.interest]]);
  if(s.rules>=2)el('credit').insertAdjacentHTML('beforeend',lines([['Interés fraccionario acumulado',s.interestCarry+' / 100 u']]));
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
    ['Actividad',s.activity+' → '+r.activity],['Población activa',fmt(40000)],['Ocupados',fmt(m.employment)],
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
    ['Habitantes',fmt(c.people)],['Apoyo al gobierno',shift(c.support,next.support)+' %'],
    ...(c.active===null?[]:[['Población activa',fmt(c.active)],['Con empleo',shift(c.employed,next.employed)],
      ['Sin empleo',shift(c.unemployed,next.unemployed),tint(c.unemployed-next.unemployed)]]),
    ['Caja disponible',shift(s.cash,r.cash)+' u'],['Próximas elecciones','En '+(24-s.month%24)+' meses']
  ]);
  const alerts=[];
  if(r.pending)alerts.push('Quedarían '+fmt(r.pending)+' u sin pagar.');
  if(r.macro?.gap)alerts.push('Faltan '+r.macro.gap+' t de hierro. Las zonas industriales concentran más desempleo.');
  if(r.macro?.demandLoss)alerts.push('La caída de la demanda afecta especialmente al comercio.');
  if(r.macro?.alternative)alerts.push('El contrato aporta '+r.macro.alternative+' t por '+r.paid.imports+' u.');
  el('briefing').textContent=alerts.join(' ')||'Sin escasez ni impagos previstos. Consulta las peticiones de los grupos sociales.';
  el('brief-action').textContent=r.pending?'Revisar presupuesto →':alerts.length?'Revisar suministro →':'Ver peticiones →';
  el('brief-action').onclick=()=>desk(r.pending?'money':alerts.length?'economy':'society');
  const list=el('province-list');
  list.replaceChildren();
  for(const [id,p] of Object.entries(c.provinces)){
    const after=next.provinces[id];
    const button=document.createElement('button');
    button.innerHTML='<strong>'+p.name+'</strong><span>'+fmt(p.people)+' hab.</span><span>Apoyo '+shift(p.support,after.support)+' %</span>'+
      '<i style="width:'+p.support+'%"></i>'+(p.rate===null?'':'<span>Paro '+shift(p.rate,after.rate)+' %</span>');
    button.onclick=()=>visit(id);
    list.append(button);
  }
}

function render(){
  const s=game.view(),r=game.preview();
  el('term').textContent=s.day+'/'+s.period+'/'+s.year+' · Mandato '+s.term+' · Gobierno '+s.government+' · Reglas '+s.rules;
  el('country').textContent=s.scenario==='republic'?'República de Dirau':s.independent?'Euskadi · Independiente':'Euskadi · Autonomía';
  el('gauges').innerHTML=[['Caja',fmt(s.cash)+' u'],['Deuda',fmt(s.debt)+' u'],['Apoyo',s.support+' %'],
    ['Sanidad',s.services+' %'],['Actividad',s.activity],['Fuerza',s.power],['Hierro',s.iron+' t'],...(s.macro?[[ 'Paro',fmt(s.macro.jobless/100)+' %'],['Inflación',fmt(s.macro.inflation/100)+' %']]:[])]
    .map(([k,v])=>'<div><small>'+k+'</small><strong>'+v+'</strong></div>').join('');
  const election=s.lastElection?.month===s.month?
    'Elección ('+fmt(s.lastElection.support)+' %) · '+s.lastElection.outgoing+' → '+s.lastElection.incoming+'. ':
    s.rules>=2&&s.termSupport!==null?'Media electoral '+fmt(s.termSupport)+' % · ':'';
  const warning=r.macro?.disrupted?'Oferta de hierro limitada. ':'';
  const recession=r.macro?.demandLoss?'Recesión. ':'';
  notice(warning+recession+election+'Próximo cierre · Resultado '+sign(r.result)+' u · Caja '+fmt(r.cash)+' u · Apoyo '+r.support+' % · Pendiente '+fmt(r.pending)+' u',r.pending>0);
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
  updateAtlas({...s.atlas,census:c});
  drawNetwork(s,r);treasury(s,r);diplomacy(s,r);accounts(s);
}
el('province-groups').onclick=e=>{
  if(!e.target.dataset.sector)return;
  focus=e.target.dataset.sector;
  desk('society');
  drawNetwork(game.view(),game.preview());
  openView('cabinet',el('circuit').querySelector('[data-node="'+focus+'"]'));
};
el('open-network').onclick=()=>{desk('society');openView('cabinet')};
el('month').onclick=()=>send({type:'month'});
el('week').onclick=()=>send({type:'week'});
function replaceGame(candidate){
  game=candidate;
  el('partner').replaceChildren();
  nextId=JSON.parse(game.save()).orders.reduce((n,c)=>/^ui-\d{1,5}$/.test(c.id)?Math.max(n,Number(c.id.slice(3))):n,0);
  focus='retired';desk('summary');render();
}
el('restart').onclick=()=>{
  try{
    const candidate=createGame(el('setting').value,el('seed').valueAsNumber,Number(el('game-rules').value),el('shock').value);
    if(!game.view().orderCount||confirm('¿Sustituir la partida actual?'))replaceGame(candidate);
  }catch(e){notice(e.message,true)}
};
el('save-game').onclick=()=>{
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([game.save()],{type:'application/json'}));
  link.download='Dirau-'+game.view().month+'.json';link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),1000);
};
el('load-game').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;
  try{
    if(file.size>2000000)throw Error('Archivo demasiado grande');
    const candidate=restore(await file.text());
    if(!game.view().orderCount||confirm('¿Cargar el archivo y sustituir la partida?'))replaceGame(candidate);
  }catch{notice('No se pudo validar la partida. Se conserva el estado actual.',true)}
  e.target.value='';
};
desk('summary');render();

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
