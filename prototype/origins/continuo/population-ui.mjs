import { foodSchedule } from './game.mjs';
import {
  adultPopulation, carryingCapacity, campFoodNeed, demographicOutlook, familyPolicyDelay, isFertileAge, populationOutlook,
  reservedPlaces, setFamilyModeration, workOccupants,
} from './demography.mjs';

const days = value => value === 1 ? '1 día' : `${value} días`;
const signed = value => value > 0 ? `+${value}` : value;

export function rateLabel(camp, rate) {
  return camp.families
    ? `${rate} nacimientos al año por cada mil mujeres con capacidad de tener más hijos`
    : `${rate} por mil al año`;
}

function familySummary(families) {
  if (!families) return '';
  const groups = new Map();
  let total = 0;
  let eligible = 0;
  for (const group of families) {
    if (!isFertileAge(group)) continue;
    const {limit, born, count} = group;
    total += count;
    if (born < limit) eligible += count;
    groups.set(born, (groups.get(born) ?? 0) + count);
  }
  const distribution = [...groups].sort(([a],[b]) => a-b).map(([born, count]) =>
    `${count} ${count === 1 ? 'mujer' : 'mujeres'} ${born ? 'con ' + born + (born === 1 ? ' hijo' : ' hijos') : 'sin hijos'}`
  ).join(' · ');
  return `<div data-family-summary>
    <p><strong>Cohortes en edad fértil (18–42 años)</strong> · ${eligible} de ${total} mujeres pueden tener más hijos.</p>
    ${distribution ? `<p>${distribution}.</p>` : ''}
    <p>El recuento incluye solo estas cohortes dentro de la población local.</p>
  </div>`;
}

export function mountPopulation(root, apply) {
  let game;
  root.addEventListener('change', event => {
    const box = event.target.closest('[data-moderation]');
    if (!box || !game) return;
    const { moderation } = box.dataset;
    const enabled = box.checked;
    if (!apply(() => setFamilyModeration(game, Number(moderation), enabled))) box.checked = !enabled;
    root.querySelector(`[data-moderation="${moderation}"]`)?.focus({ preventScroll: true });
  });

  return (state, world, camp) => {
    game = state;
    const reserved = reservedPlaces(state, camp);
    const outlook = demographicOutlook(camp, reserved);
    const schedule = foodSchedule(state, world, camp, 30);
    const dailyFood = schedule[0];
    const need = campFoodNeed(camp);
    const closedDays = Math.floor((state.hour ?? 0) / 24);
    const deliveries = (state.shipments ?? []).filter(load => load.to === camp.id && load.good === 'food')
      .map(load => ({ day: Math.ceil(load.due / 24) - closedDays, quantity: load.quantity, afterRations: load.due % 24 === 0 }));
    const forecast = populationOutlook(camp, { reserved, dailyFood, deliveries, schedule });
    const capacity = carryingCapacity(camp, schedule, reserved);
    const children = camp.children?.length ?? 0;
    const adults = adultPopulation(camp);
    const assigned = workOccupants(state, camp);
    const nextAdult = children ? ` · Próxima incorporación laboral en ${days(Math.min(...camp.children))}` : '';
    const policyNotice = outlook.nextPolicyChange
      ? `Tasa prevista de ${rateLabel(camp, outlook.nextPolicyChange.rate)} en ${days(outlook.nextPolicyChange.days)}.` : '';
    const risk = forecast.reserveRisk ? `La reserva bajaría del mínimo en ${days(forecast.reserveRisk)}.`
      : `Reserva mínima cubierta durante ${days(forecast.horizon)}.`;
    const deficit = forecast.deficit ? ` Primer déficit previsto en ${days(forecast.deficit.day)} (${forecast.deficit.amount} de alimento).` : '';
    return `<div class="births">
      <p><strong>Población y sostenimiento</strong> · ${outlook.freeHousing} de ${camp.capacity} plazas libres${reserved ? ` · ${reserved} reservadas para regresos` : ''}</p>
      <p>${adults - assigned} adultos disponibles · ${assigned} en obras, investigación, guardia, taller o portes · ${children} menores${nextAdult}</p>
      ${familySummary(camp.families)}
      <p>${dailyFood} producidos y ${need} consumidos al próximo cierre · saldo local ${signed(forecast.localBalance)} de alimento.</p>
      <p>Capacidad por producción media a 30 días · ${capacity.food} personas. Vivienda · ${capacity.housing}. Margen con retornos · ${signed(capacity.margin)}. Limita la ${capacity.limit === "alimento" ? "alimentación" : capacity.limit}. Sin reservas ni entregas.</p>
      <p>Existencias ${camp.stock.food} de alimento · reserva mínima ${outlook.reserve} (dos días de raciones).</p>
      <p${forecast.deficit ? ' class="shortage"' : ''}>${risk}${deficit} Existencias previstas a ${days(forecast.horizon)} · ${forecast.foodAtHorizon} de alimento.</p>
      <p>Cálculo con el reparto actual y ${forecast.arriving} de alimento confirmado en tránsito. Nuevos envíos y cambios de producción pueden variar el resultado.</p>
      <label><input type="checkbox" data-moderation="${camp.id}" ${camp.familyModeration ? 'checked' : ''}> Moderación voluntaria de la natalidad</label>
      <p>Releva la ayuda a la natalidad. Cada día de moderación reduce un 25 % la tasa base ${days(familyPolicyDelay)} después. ${policyNotice}</p>
    </div>`;
  };
}
