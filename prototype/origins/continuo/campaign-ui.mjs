import { build, campFoodNeed, campProduction, developmentOptions, research } from './game.mjs';

const escape = (value) => String(value).replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);
const remainingTime = (turns) => turns === 1 ? 'Queda 1 turno' : `Quedan ${turns} turnos`;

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
  }]));
  let game, world, lastSelection, campOptions;

  function populate(section) {
    const camp = game.camps.find(({ id }) => id === section.campId);
    section.select.closest('label').hidden = !camp;
    if (camp) section.select.value = camp.id;
    return camp;
  }

  function optionCards(id, camp, options, completedKeys) {
    const { verb } = panels[id];
    return `<ul class="list development-actions">${options.map(({ key, name, description, cost, reason }) => {
      const completed = completedKeys.includes(key);
      const activeConstruction = id === 'construction' && camp.construction?.key === key;
      const inactiveAction = completed || activeConstruction;
      let note = reason;
      if (completed) note = id === 'science' ? 'Conocida' : 'Construido';
      if (activeConstruction) note = 'En obra';
      return `<li class="row-card route-row development-action">
        <div>
          <strong>${escape(name)}</strong>
          <p>${escape(description)}</p>
          ${inactiveAction || !cost ? '' : `<p class="development-cost"><b>Coste</b> · ${escape(cost)}</p>`}
          ${note ? `<p class="development-requirement">${escape(note)}</p>` : ''}
        </div>
        ${inactiveAction ? '' : `<button class="quiet" type="button" data-development-action="${id}"
          data-option="${escape(key)}" aria-label="${verb} ${escape(name)} en ${escape(camp.name)}"${reason ? ' disabled' : ''}>${verb}</button>`}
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
    const elapsed = construction ? construction.total - construction.remaining : 0;
    const inProgress = construction ? `
      <div class="notice development-state" data-construction-progress>
        <strong>En obra · ${escape(construction.name)}</strong>
        <div>${remainingTime(construction.remaining)} · ${elapsed} de ${construction.total} completados</div>
        <progress value="${elapsed}" max="${construction.total}" aria-label="Progreso de obra"></progress>
      </div>` : '';
    section.options = developmentOptions(game, world, camp.id).buildings;
    section.content.innerHTML = `
      <div class="row-card camp-row development-summary">
        <div>
          <strong>Población ${camp.population} de ${camp.capacity}</strong>
          <p><b>Por turno</b> · Produce ${food} alimento, ${wood} madera y ${copper} cobre · Consume ${campFoodNeed(camp)} alimento</p>
          <p><b>Existencias</b> · Alimento ${camp.stock.food} · Madera ${camp.stock.wood} · Cobre ${camp.stock.copper}</p>
        </div>
      </div>
      ${inProgress}
      ${optionCards('construction', camp, section.options, camp.buildings)}`;
  }

  function renderScience() {
    const section = sections.science;
    const camp = populate(section);
    if (!camp) {
      section.content.innerHTML = '<p class="empty">Funda un campamento para estudiar nuevas tecnologías.</p>';
      return;
    }
    const study = game.study;
    const location = study && game.camps.find(({ id }) => id === study.campId);
    const inProgress = study ? `
      <div class="notice development-state">
        <strong>En estudio · ${escape(study.name)}</strong>
        ${remainingTime(study.remaining)}${location ? ` · ${escape(location.name)}` : ''}
      </div>` : '';
    section.options = developmentOptions(game, world, camp.id).technologies;
    section.content.innerHTML = `${inProgress}${optionCards('science', camp, section.options, game.tech)}`;
  }

  const renderPanel = { construction: renderConstruction, science: renderScience };

  root.addEventListener('change', (event) => {
    const id = event.target.dataset.developmentChoice;
    if (!id) return;
    sections[id].campId = Number(event.target.value);
    renderPanel[id]();
  });

  root.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-development-action]');
    if (!button || button.disabled) return;
    const id = button.dataset.developmentAction;
    const { campId, options } = sections[id];
    const option = options.find(({ key }) => key === button.dataset.option);
    if (!option) return;
    const message = id === 'construction' ? `Iniciaste la construcción de ${option.name}.` : `Iniciaste el estudio de ${option.name}.`;
    dispatch(() => panels[id].command(game, world, campId, option.key), message);
  });

  return function render(nextGame, nextWorld, selectedId) {
    const movedSelection = nextWorld !== world || selectedId !== lastSelection;
    game = nextGame;
    world = nextWorld;
    lastSelection = selectedId;
    const selectedCamp = movedSelection && game.camps.find(({ id }) => id === selectedId);
    const optionToken = JSON.stringify(game.camps.map(({ id, name }) => [id, name]));
    for (const [id, section] of Object.entries(sections)) {
      const focusedOption = section.content.contains(document.activeElement) && document.activeElement.dataset.option;
      if (optionToken !== campOptions) {
        section.select.replaceChildren(...game.camps.map((camp) => new Option(camp.name, camp.id)));
      }
      const previous = game.camps.find((camp) => camp.id === section.campId);
      section.campId = (selectedCamp || previous || game.camps[0])?.id;
      renderPanel[id]();
      if (focusedOption && section.campId != null) {
        const nextButton = Array.from(section.content.querySelectorAll('button[data-option]:enabled'))
          .find(({ dataset }) => dataset.option === focusedOption);
        (nextButton ?? section.select).focus({ preventScroll: true });
      }
    }
    campOptions = optionToken;
  };
}
