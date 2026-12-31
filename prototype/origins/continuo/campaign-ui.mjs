import { expertise, eraName, prerequisites, researchPhase, studyExperience, urbanFootprint } from './development.mjs';
import { build, campFoodNeed, campProduction, developmentOptions, research } from './game.mjs';
import { adultPopulation } from './demography.mjs';

const escape = (value) => String(value).replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);
const duration = (days) => days === 1 ? '1 día' : `${days} días` + (days >= 365 ? ` (≈ ${(days / 365).toLocaleString('es', {maximumFractionDigits: 1})} años)` : '');
const remainingTime = (days) => `${days === 1 ? 'Queda' : 'Quedan'} ${duration(days)}`;
const teamSize = (people) => people === 1 ? '1 persona' : `${people} personas`;
const graphSlots = {
  tools: [0, 1], fire: [0, 4], sowing: [1, 0], rotation: [2, 0], roads: [1, 1], copperwork: [1, 3],
  husbandry: [1, 4], horticulture: [3, 0], carpentry: [2, 1], kilns: [2, 3], spears: [1, 2],
  archery: [3, 1], bronze: [3, 3], iron: [4, 3], steel: [5, 3],
};
// Keep the full original atlas. For the extended timeline show the selected
// node between its immediate prerequisites and the studies that follow it.
function graphLayout(technologies, selected, pace) {
  if (pace !== 2) return { slots: graphSlots, width: 6, height: 5 };
  const columns = [
    prerequisites(selected, pace),
    [selected],
    technologies.filter(({ key }) => prerequisites(key, pace).includes(selected)).map(({ key }) => key),
  ].filter(column => column.length);
  const height = Math.max(...columns.map(column => column.length));
  const slots = {};
  columns.forEach((column, x) => column.forEach((key, y) => {
    slots[key] = [x, y + (height - column.length) / 2];
  }));
  return { slots, width: columns.length, height };
}

const panels = {
  construction: { title: 'Construcción', command: build, verb: 'Construir' },
  science: { title: 'Tecnología', command: research, verb: 'Estudiar' },
};

export function mountDevelopment(root, dispatch) {
  root.classList.add('development-layout');
  root.innerHTML = Object.entries(panels).map(([id, { title }]) => `
    <section class="panel development-panel" id="${id}" aria-labelledby="${id}-title">
      <header class="section-head"><h2 id="${id}-title">${title}</h2></header>
      <div class="panel-content development-content">
        <label class="field development-select">${id === 'science' ? 'Lugar de estudio' : 'Campamento'}
          <select data-development-choice="${id}"></select>
        </label>
        <div data-development-panel="${id}"></div>
      </div>
    </section>
  `).join('');

  const sections = Object.fromEntries(Object.keys(panels).map((id) => [id, {
    select: root.querySelector(`[data-development-choice="${id}"]`),
    content: root.querySelector(`[data-development-panel="${id}"]`),
    campId: null,
    options: [],
    people: 1,
  }]));
  let game, world, lastSelection, campOptions;
  let selectedTech = 'tools';
  const selectedSites = new Map();

  function populate(section) {
    const camp = game.camps.find(({ id }) => id === section.campId);
    section.select.closest('label').hidden = !camp;
    if (camp) section.select.value = camp.id;
    return camp;
  }

  function workers(id, freeWorkers) {
    const section = sections[id];
    if (freeWorkers < 2) section.people = 1;
    return `<label class="field development-team">Personas asignadas
      <select data-development-team="${id}"${freeWorkers < 2 ? ' disabled' : ''}>
        <option value="1">1 persona</option>
        <option value="2"${section.people === 2 ? ' selected' : ''}>2 personas</option>
      </select>
    </label>`;
  }

  function optionCards(id, camp, options, completedKeys) {
    const { verb } = panels[id];
    return `<ul class="list development-actions">${options.map(({ key, name, description, materials, days, fastDays, hours, fastHours, prepared, adoptionBps, reason, used, limitReason, sites }) => {
      const completed = id === 'science' && completedKeys.includes(key);
      const activeConstruction = id === 'construction' && camp.construction?.key === key;
      const inactiveAction = completed || activeConstruction;
      const selectedSite = id === 'construction' ? selectedSites.get(key) : undefined;
      const site = selectedSite === undefined ? sites?.[0] : sites.find(({ id }) => id === selectedSite);
      const unavailableSite = selectedSite !== undefined && !site;
      let note = reason || (unavailableSite ? 'La celda elegida ya no está disponible.' : '');
      if (completed) note = 'Conocida';
      if (activeConstruction) note = 'En obra';
      return `<li class="row-card route-row development-action">
        <div>
          <strong>${escape(name)}</strong>
          <p>${escape(description)}</p>
          ${id === 'construction' ? `<p><b>${escape(name)}</b> · ${used} en todo el asentamiento.</p>
            ${camp.construction || (!sites.length && selectedSite === undefined) ? '' : `<label class="field">Celda de obra
              <select data-development-site="${escape(key)}" aria-label="Celda de obra para ${escape(name)}">
                <option value="">Automática</option>
                ${sites.map(({ id, coordinates, expands }) => `<option value="${id}"${id === selectedSite ? ' selected' : ''}>${expands ? 'Ampliación' : 'Localidad'} ${escape(coordinates)}</option>`).join('')}
                ${unavailableSite ? `<option value="${selectedSite}" selected disabled>Celda elegida no disponible</option>` : ''}
              </select>
            </label>`}
            ${site && !camp.construction ? `<p>${site.expands ? 'Ampliar a' : 'Construir en'} <button type="button" class="parcel-link" data-district="${site.id}">${escape(site.coordinates)}</button> · ${escape(name)} en esa celda · ${site.used} de ${site.limit}.</p>` : ''}
            <p>${escape(limitReason)}</p>` : ''}
          ${inactiveAction || !materials ? '' : `<p class="development-cost"><b>Coste</b> · ${escape(materials)} · ${hours!==undefined?(sections[id].people===2?fastHours:hours)+' h':duration(sections[id].people === 2 ? fastDays : days)}${adoptionBps!==undefined?' · Difusión '+(adoptionBps/100).toFixed(1)+' %':prepared?' · Preparación del terreno aplicada':''}</p>`}
          ${note ? `<p class="development-requirement">${escape(note)}</p>` : ''}
        </div>
        ${inactiveAction ? '' : `<button class="quiet" type="button" data-development-action="${id}"
          data-option="${escape(key)}" aria-label="${verb} ${escape(name)} en ${escape(camp.name)}"${note ? ' disabled' : ''}>${verb}</button>`}
      </li>`;
    }).join('')}</ul>`;
  }

  function renderConstruction() {
    const section = sections.construction;
    const camp = populate(section);
    if (!camp) {
      section.content.innerHTML = '<p class="empty">Funda un campamento para construir.</p>';
      return;
    }
    const { food, wood, copper } = campProduction(game, world, camp);
    const construction = camp.construction;
    if (construction) selectedSites.delete(construction.key);
    const workCell = world.cells[construction?.cellId ?? camp.id];
    const hourly=construction?.kind==='field-hour';
    const totalTime=hourly?construction.due-construction.start:construction?.total;
    const remaining=hourly?construction.due-game.hour:construction?.remaining;
    const elapsed=construction?totalTime-remaining:0;
    const inProgress = construction ? `
      <div class="notice development-state" data-construction-progress>
        <strong>En obra · ${escape(construction.name)} en (${workCell.x + 1}, ${workCell.y + 1})</strong>
        <div>${hourly?remaining+' h restantes':remainingTime(remaining)} · ${elapsed} de ${totalTime} ${hourly?'horas':'días'} completados · ${teamSize(construction.people ?? 1)}</div>
        <progress value="${elapsed}" max="${totalTime}" aria-label="Progreso de obra"></progress>
      </div>` : '';
    const {parcels,total} = urbanFootprint(game,world,camp);
    const plots = parcels.map(({id,used,capacity,reserved}) => {
      const cell = world.cells[id];
      return `<button type="button" data-district="${id}" class="quiet small">${id === camp.id ? 'Centro' : 'Barrio'} (${cell.x+1}, ${cell.y+1}) · ${used}/${capacity}${reserved ? ' + 1 en obra' : ''}</button>`;
    }).join('');
    const { buildings, freeWorkers } = developmentOptions(game, world, camp.id);
    section.options = buildings;
    section.content.innerHTML = `
      <div class="row-card camp-row development-summary">
        <div>
          <strong>Población ${camp.population} de ${camp.capacity}</strong>
          <p>Adulta ${adultPopulation(camp)} · Infantil ${camp.children?.length ?? 0}</p>
          <p><b>Por día</b> · Produce ${food} alimento, ${wood} madera y ${copper} cobre · Consume ${campFoodNeed(camp)} alimento</p>
          <p><b>Suelo compartido</b> · ${camp.buildings.length} obras terminadas · ${total - camp.buildings.length - Number(Boolean(construction))} de ${total} parcelas libres.</p>
          <div class="districts">${plots}</div>
          <p>Todos los edificios comparten el suelo. Cultivos, cobertizos y talleres tienen cupos independientes en cada celda. La selección automática busca sitio dentro del asentamiento y, si hace falta, en su borde bajo control propio.</p>
          <p><b>Existencias</b> · Alimento ${camp.stock.food} · Madera ${camp.stock.wood} · Cobre ${camp.stock.copper}</p>
        </div>
      </div>
      ${inProgress}
      ${!construction && buildings.some(({ reason }) => !reason) ? workers('construction', freeWorkers) : ''}
      ${optionCards('construction', camp, section.options, [])}`;
  }

  function renderScience() {
    const section = sections.science;
    const camp = populate(section);
    const scrollLeft = section.content.querySelector('.tech-scroll')?.scrollLeft ?? 0;
    const study = game.study;
    const location = study && game.camps.find(({ id }) => id === study.campId);
    const inProgress = study ? `
      <div class="notice development-state">
        <strong>En estudio · ${escape(study.name)}</strong>
        ${researchPhase(study)} · ${study.kind==='idea'? (study.due-game.hour)+' h' : remainingTime(study.remaining)} · ${teamSize(study.people ?? 1)}${location ? ` · ${escape(location.name)}` : ''}
      </div>` : '';
    const { technologies, freeWorkers } = developmentOptions(game, world, camp?.id);
    section.options = technologies;
    const options = new Map(technologies.map((option) => [option.key, option]));
    if (!options.has(selectedTech)) selectedTech = 'tools';
    const detail = options.get(selectedTech);
    const skill = expertise(camp,selectedTech);
    const status = (key) => game.tech.includes(key) ? 'Conocida'
      : study?.key === key ? researchPhase(study)
        : options.get(key).locked ? 'Bloqueada' : 'Por estudiar';
    const extended = game.pace === 2;
    const { slots, width, height } = graphLayout(technologies, selectedTech, game.pace);
    const graphPosition = key => {
      const [x, y] = slots[key];
      return [(x + .5) * 100 / width, (y + .5) * 100 / height];
    };
    const visible = technologies.filter(({ key }) => Object.hasOwn(slots, key));
    const connections = visible.flatMap(({ key }) => prerequisites(key, game.pace)
      .filter(dep => Object.hasOwn(slots, dep)).map((dependency) => {
      const [x1, y1] = graphPosition(dependency), [x2, y2] = graphPosition(key);
      const active = selectedTech === key || selectedTech === dependency;
      const open = game.tech.includes(dependency);
      return `<path class="${open ? 'open' : ''}${active ? ' active' : ''}" d="M${x1} ${y1} C${(x1+x2)/2} ${y1} ${(x1+x2)/2} ${y2} ${x2} ${y2}"/>`;
    })).join('');
    const nodes = visible.map(({ key, name }) => {
      const [x,y] = graphPosition(key);
      return `<button type="button" class="tech-node" style="--x:${x}%;--y:${y}%;width:${80 / width}%"
        data-tech-node="${key}" aria-pressed="${key === selectedTech}" data-known="${game.tech.includes(key)}">
        <strong>${escape(name)}</strong><small>${status(key)}</small>
      </button>`;
    }).join('');
    const requirement = detail.paths.length ? `<div class="tech-requirements">
      <strong>${detail.paths.length > 1 ? 'Requisitos · basta una ruta' : 'Requisitos'}</strong>
      <ul>${detail.paths.map((path) => `<li>${path.map((key) =>
        `${escape(options.get(key).name)} (${game.tech.includes(key) ? 'conocida' : 'pendiente'})`).join(' + ')}</li>`).join('')}</ul>
    </div>` : '';
    const experience = extended && camp
      ? studyExperience(game, camp, selectedTech, freeWorkers < 2 ? 1 : section.people) : null;
    const selector = extended ? `<label class="field">Explorar conocimientos
      <select data-study-picker>${technologies.map(({ key, name }) =>
        `<option value="${key}"${key === selectedTech ? ' selected' : ''}>${escape(name)} · ${status(key)}</option>`).join('')}</select>
      </label><p>Elige una técnica para ver sus requisitos a la izquierda y lo que desbloquea a la derecha.</p>` : '';
    section.content.innerHTML = `${inProgress}
      <p class="tech-era"><strong>${escape(eraName(game.tech))}</strong> · ${game.tech.length} de ${technologies.length} conocimientos</p>
      ${game.pace === 2 ? '<p>Dos personas se reparten la experimentación. El último día se dedica a la difusión. El plazo se fija al empezar.</p>' : ''}
      ${selector}
      <div class="tech-scroll" role="region" aria-label="Grafo de tecnologías, desplazamiento horizontal" tabindex="0" data-tech-scroll="true">
        <div class="tech-graph"${extended ? ` style="min-width:${width * 9.5}rem;height:${height * 5}rem"` : ''}>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${connections}</svg>${nodes}
        </div>
      </div>
      <div class="tech-detail">
        ${experience ? `<p><b>${experience.name}</b> · Nivel ${experience.depth + 1} · ${duration(experience.days)} con una persona antes de ajustes.</p>
          <p>Experiencia local · ${experience.local} jornadas de investigación${experience.shared ? ` · ${experience.shared} compartidas` : ''}.
          Ahorro por especialidad ${experience.experience} %, aprendizaje ${experience.training} % y división del trabajo ${experience.teamwork} %.</p>` : ''}
        ${skill.label ? `<p>Práctica local · ${skill.label} días · ${skill.trained ? 'Experiencia aplicada' : 'Cinco días con cultivos, guardia o talleres y cobertizos ahorran un día en su rama. Duración mínima de dos días.'}</p>` : ''}
        ${requirement}
        ${camp && !detail.reason ? workers('science', freeWorkers) : ''}
        ${camp ? optionCards('science', camp, [detail], game.tech)
          : `<div class="row-card"><strong>${escape(detail.name)}</strong><p>${escape(detail.description)}</p><p class="empty">Funda un campamento para investigar.</p></div>`}
      </div>`;
    section.content.querySelector('.tech-scroll').scrollLeft = scrollLeft;
  }

  const renderPanel = { construction: renderConstruction, science: renderScience };

  root.addEventListener('change', (event) => {
    if (event.target.hasAttribute('data-study-picker')) {
      selectedTech = event.target.value;
      renderScience();
      sections.science.content.querySelector('[data-study-picker]').focus({ preventScroll: true });
      return;
    }
    const site = event.target.dataset.developmentSite;
    if (site) {
      if (event.target.value === '') selectedSites.delete(site);
      else selectedSites.set(site, Number(event.target.value));
      renderConstruction();
      sections.construction.content.querySelector(`[data-development-site="${site}"]`)?.focus({ preventScroll: true });
      return;
    }
    const team = event.target.dataset.developmentTeam;
    if (team) {
      sections[team].people = Number(event.target.value);
      renderPanel[team]();
      sections[team].content.querySelector('[data-development-team]')?.focus({ preventScroll: true });
      return;
    }
    const id = event.target.dataset.developmentChoice;
    if (!id) return;
    if (id === 'construction') selectedSites.clear();
    sections[id].campId = Number(event.target.value);
    renderPanel[id]();
  });

  root.addEventListener('click', (event) => {
    const node = event.target.closest('button[data-tech-node]');
    if (node) {
      selectedTech = node.dataset.techNode;
      renderScience();
      sections.science.content.querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true });
      return;
    }
    const button = event.target.closest('button[data-development-action]');
    if (!button || button.disabled) return;
    const id = button.dataset.developmentAction;
    const { campId, options, people } = sections[id];
    const option = options.find(({ key }) => key === button.dataset.option);
    if (!option) return;
    const message = id === 'construction' ? `Iniciaste la construcción de ${option.name}.` : `Iniciaste el estudio de ${option.name}.`;
    const site = id === 'construction' ? selectedSites.get(option.key) : undefined;
    dispatch(() => panels[id].command(game, world, campId, option.key, people, site), message);
  });

  return function render(nextGame, nextWorld, selectedId) {
    const movedSelection = nextWorld !== world || selectedId !== lastSelection;
    if (nextWorld !== world) selectedSites.clear();
    game = nextGame;
    world = nextWorld;
    lastSelection = selectedId;
    const selectedCamp = movedSelection && game.camps.find(({ id }) => id === selectedId);
    const optionToken = JSON.stringify(game.camps.map(({ id, name }) => [id, name]));
    for (const [id, section] of Object.entries(sections)) {
      const focused = section.content.contains(document.activeElement) ? document.activeElement.dataset : {};
      if (optionToken !== campOptions) {
        section.select.replaceChildren(...game.camps.map((camp) => new Option(camp.name, camp.id)));
      }
      const previous = game.camps.find((camp) => camp.id === section.campId);
      const campId = (selectedCamp || previous || game.camps[0])?.id;
      if (id === 'construction' && campId !== section.campId) selectedSites.clear();
      section.campId = campId;
      renderPanel[id]();
      if (focused.studyPicker !== undefined) {
        section.content.querySelector('[data-study-picker]')?.focus({ preventScroll: true });
      } else if (focused.techNode) {
        section.content.querySelector(`[data-tech-node="${focused.techNode}"]`)?.focus({ preventScroll: true });
      } else if (focused.techScroll) {
        section.content.querySelector('.tech-scroll')?.focus({ preventScroll: true });
      } else if (focused.developmentTeam) {
        (section.content.querySelector('[data-development-team]:enabled') ?? section.select).focus({ preventScroll: true });
      } else if (focused.developmentSite) {
        (section.content.querySelector(`[data-development-site="${focused.developmentSite}"]`) ?? section.select).focus({ preventScroll: true });
      } else if (focused.option && section.campId != null) {
        const nextButton = Array.from(section.content.querySelectorAll('button[data-option]:enabled'))
          .find(({ dataset }) => dataset.option === focused.option);
        (nextButton ?? section.select).focus({ preventScroll: true });
      }
    }
    campOptions = optionToken;
  };
}
