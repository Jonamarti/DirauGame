import {setResearchPlan,enableKnowledgeObservations,startIdeaResearch,ideaResearchOptions,localCropConditions} from './game.mjs';
import {localSoilAdoptionBps} from './knowledge-campaign.mjs';
import {ATLAS_PILOT,visibleIdeas} from './knowledge-pilot.mjs';
import {sectorsFor,previewPlan} from './research-plan.mjs';

export function mountResearchPlan(root,apply) {
  root.innerHTML = `<summary id="plan-heading">Investigación automática</summary>
    <div class="plan-controls">
      <label>Localidad<select id="plan-camp"></select></label>
      <label>Prioridad<select id="plan-sector"></select></label>
      <label>Equipo<select id="plan-people"><option value="1">1 adulto</option><option value="2">2 adultos</option></select></label>
      <label>Reserva de alimento<select id="plan-reserve"><option value="2">2 días</option><option value="5">5 días</option><option value="10">10 días</option></select></label>
    </div>
    <p id="plan-preview"></p>
    <button id="plan-save" type="button">Activar plan</button>
    <button id="plan-stop" type="button" class="quiet">Volver a manual</button>
    <p>Se pagan los materiales al iniciar cada estudio. El equipo come con el resto y deja de producir. El plan comprueba la reserva antes de gastar y vuelve a intentarlo cada día. Desactivarlo deja terminar el estudio actual.</p>
    <p>Se priorizan estudios asequibles de la rama y sus requisitos, primero los más breves a igual prioridad. Con un objetivo se comparan las vías por días de estudio y se programan sus requisitos. Con Necesidades actuales se prioriza la agricultura si queda alimento para menos de cinco días. Si hay reservas suficientes, se prioriza la defensa en guerra y la producción en paz.</p>
    <div id="plan-discovery" hidden><h3>Hallazgos espontáneos (piloto)</h3>
    <p>Las jornadas pueden revelar ideas. Ensayarlas ocupa el mismo equipo de investigación y consume medios reales. El saber local todavía no da mejoras automáticas.</p>
    <button id="plan-discovery-enable" type="button">Activar observación</button>
    <p id="plan-discovery-result" role="status"></p>
    <div id="plan-idea-projects" hidden>
      <label>Equipo de ensayo<select id="plan-idea-people"><option value="1">1 adulto</option><option value="2">2 adultos</option></select></label>
      <div id="plan-idea-list"></div>
      <p id="plan-crop-conditions" hidden></p>
      <p id="plan-soil-diffusion" hidden></p>
    </div></div>`;
  const el = key=>root.querySelector('#plan-'+key);
  let sectors;
  let game,world,signature;
  const draft = ()=>({campId:Number(el('camp').value),sector:el('sector').value,
    people:Number(el('people').value),reserve:Number(el('reserve').value)});
  function preview() {
    if (!game.camps.length) return;
    const plan = draft();
    const next = previewPlan(game,plan);
    const camp = game.camps.find(c => c.id === plan.campId);
    const journal = camp?.knowledgeObservation;
    el('discovery').hidden = game.pace !== 2;
    el('discovery-enable').disabled = !camp?.shift || Boolean(journal);
    el('discovery-enable').hidden = Boolean(journal);
    el('discovery-result').textContent = journal
      ? (visibleIdeas(journal.state).map(k=>ATLAS_PILOT[k].name).join(' · ') || 'Aún no hay ideas descubiertas.')
      : camp?.shift ? 'La observación aún no está activada.' : 'Activa primero las jornadas por horas.';
    el('idea-projects').hidden = !journal;
    const conditions=localCropConditions(game,world,plan.campId);
    el('crop-conditions').hidden=!conditions;
    el('crop-conditions').textContent=conditions
      ? 'Observación agrícola local · Suelo '+conditions.foodPotential+'/100 · '+(conditions.cultivable?'apto para cultivar':'insuficiente para parcela')
        +' · '+conditions.current.name+' '+conditions.current.percent+' % · '+conditions.seasons.map(s=>s.name+' '+s.percent+' %').join(' · ')
      : '';
    const adoption=journal?.adoption;
    el('soil-diffusion').hidden=!adoption;
    el('soil-diffusion').textContent=adoption
      ? 'Preparación del terreno · difusión '+(localSoilAdoptionBps(camp)/100).toFixed(1)+' % · '+adoption.progress+'/'+adoption.target+' horas-persona de práctica. Las nuevas obras fijan su mejora al empezar.' : '';
    const people=Number(el('idea-people').value);
    const doc=root.ownerDocument;
    el('idea-list').replaceChildren(...ideaResearchOptions(game,world,plan.campId,people).map(option=>{
      const row=doc.createElement('div'), label=doc.createElement('p'), button=doc.createElement('button');
      const active=game.study?.kind==='idea'&&game.study.key===option.key&&game.study.campId===plan.campId;
      label.textContent=option.name+' · '+option.cost.food+' alimento, '+option.cost.wood+' madera · '+(active?game.study.due-game.hour:option.hours)+' h';
      button.type='button';
      button.textContent=active?'Ensayo en curso':journal.state.known.includes(option.key)?'Conocimiento local adquirido':option.reason||'Investigar idea';
      button.disabled=Boolean(option.reason)||active;
      button.dataset.idea=option.key;
      button.onclick=()=>apply(()=>startIdeaResearch(game,world,plan.campId,option.key,people),'Ensayo iniciado.');
      row.append(label,button);
      return row;
    }));
    const same = game.researchPlan && Object.entries(plan).every(([k,v])=>game.researchPlan[k]===v);
    el('preview').textContent = next.reason || `Siguiente estudio · ${next.name} · ${next.cost} · ${next.days} días`;
    el('save').disabled = Boolean(same);
    el('save').textContent = same ? 'Plan activo' : game.researchPlan ? 'Actualizar plan' : 'Activar plan';
  }
  root.onchange = preview;
  el('save').onclick = ()=>apply(()=>setResearchPlan(game,world,draft()),'Plan de investigación activado.');
  el('discovery-enable').onclick = ()=>apply(()=>enableKnowledgeObservations(game,draft().campId),'Observación de oficios activada.');
  el('stop').onclick = ()=>apply(()=>setResearchPlan(game,world,null),'Investigación manual.');
  return (state,map)=>{
    const available = sectorsFor(state.pace);
    if (available !== sectors) {
      sectors = available;
      el('sector').replaceChildren(...Object.entries(sectors).map(([key, name]) => new Option(name, key)));
    }
    const reset = world !== map || game?.researchPlan !== state.researchPlan;
    game=state;
    world=map;
    root.hidden = !game.camps.length;
    const list = JSON.stringify(game.camps.map(c=>[c.id,c.name]));
    if (signature !== list) {
      const current = el('camp').value;
      el('camp').replaceChildren(...game.camps.map(c=>new Option(c.name,String(c.id))));
      if (game.camps.some(c=>String(c.id)===current)) el('camp').value=current;
      signature=list;
    }
    const plan = game.researchPlan;
    if (reset && plan) {
      el('camp').value=plan.campId;
      for (const key of ['sector','people','reserve']) el(key).value=plan[key];
    }
    el('stop').hidden=!plan;
    el('heading').textContent = plan ? `Investigación · ${sectors[plan.sector]} · ${plan.people === 1 ? '1 adulto' : '2 adultos'} · ${game.study?.name ?? 'En espera'}` : 'Investigación automática · Configurar';
    preview();
  };
}
