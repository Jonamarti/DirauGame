import { openLab, exportReport } from './lab.js';
import { playback } from './playback.mjs';
const el=id=>document.getElementById(id);
let lab,input;
const set=(id,value)=>{el(id).textContent=value??'—';};
function list(id,items){const target=el(id);target.replaceChildren();for(const line of items.length?items:['Sin registros.']){const li=document.createElement('li');li.textContent=line;target.append(li);}}
const timer=playback(window,()=>{
  const frame=lab.step();
  render(frame);
  return frame;
});
function render(frame){
  const s=frame.session,w=s?.world,r=frame.result;
  set('tick',w?`${w.clock.tick} / ${s.scenario.ticks}`:null);set('date',w?.clock.date);set('score',w?.score);set('draws',w?.rng.draws);set('government',w?.identities.state.governmentId);set('population',w?.identities.population.total);set('pending',s?.pending.length);set('checked',frame.checked);
  list('receipts',(s?.receipts??[]).map(r=>`Tick ${r.tick} · ${r.id} · ${r.status}${r.reason?' ('+r.reason+')':''}`));
  list('events',(s?.events??[]).map(e=>`Tick ${e.tick} · ${e.cause} · ${e.before} + ${e.units} + ${e.sample} = ${e.after} · RNG ${e.drawsBefore} → ${e.drawsAfter}`));
  list('closed',(s?.closed??[]).map(c=>`${c.period} · tick ${c.tick}`));
  el('result').dataset.status=r?.status??'running';
  if(r||!s)timer.pause();
  el('play').disabled=el('speed').disabled=Boolean(r)||!s;
  set('play',timer.running?'Pausar':'Iniciar');
  if(!r)set('result',timer.running?'En curso · '+el('speed').value+'×.':'En pausa · avance manual.');
  else if(r.status==='passed')set('result',`Aprobado · ${r.checked} aserciones.`);
  else if(r.status==='assertion_failed')set('result',`Fallo en tick ${r.tick} · ${r.assertionId} · esperado ${r.expected}, observado ${r.observed}.`);
  else if(r.status==='not_exercised')set('result',`No ejercitado · tick ${r.tick} · ${r.assertionId}.`);
  else if(r.status==='unsupported_rules')set('result',`Reglas incompatibles: ${r.rules}.`);
  else set('result',`Fixture inválida: ${r.path}.`);
  el('step').disabled=timer.running||Boolean(r)||!s;el('checkpoint').disabled=!s;el('report').disabled=!s||!r;
}
function start(base,variant){
  timer.pause();
  const f=structuredClone(base);
  if(variant==='red')f.assertions.find(a=>a.id==='first-score').expected=5;
  if(variant==='missing')f.assertions.push({id:'missing',tick:1,query:{kind:'event-delta',key:'bad'},expected:0});
  input=JSON.stringify(f);lab=openLab(input);el('exchange').value='';set('feedback','');render(lab.snapshot());
}
try{
  const response=await fetch('./example.json');if(!response.ok)throw Error('fixture');const base=await response.json();
  el('scenario').value='baseline';start(base,'baseline');
  for(const id of ['scenario','reset','restore'])el(id).disabled=false;
  el('scenario').addEventListener('change',()=>start(base,el('scenario').value));
  el('play').addEventListener('click',()=>{
    if(timer.running)timer.pause();
    else timer.play(Number(el('speed').value));
    render(lab.snapshot());
  });
  el('speed').addEventListener('change',()=>{
    if(timer.running)timer.play(Number(el('speed').value));
    render(lab.snapshot());
  });
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){timer.pause();render(lab.snapshot());}
  });
  el('step').addEventListener('click',()=>render(lab.step()));
  el('reset').addEventListener('click',()=>{timer.pause();el('exchange').value='';set('feedback','');render(lab.reset());});
  el('checkpoint').addEventListener('click',()=>{el('exchange').value=lab.checkpoint();set('feedback','Checkpoint generado en el campo.');});
  el('restore').addEventListener('click',()=>{timer.pause();const ok=lab.restore(el('exchange').value);render(lab.snapshot());set('feedback',ok?'Checkpoint restaurado.':'Checkpoint rechazado; estado intacto.');});
  el('report').addEventListener('click',()=>{el('exchange').value=exportReport(input);set('feedback','Diagnóstico generado en el campo.');});
}catch{set('result','No se pudo cargar el laboratorio.');el('result').dataset.status='load-error';}
