import { taskFactor } from './careers.mjs';
import { adultPopulation } from './demography.mjs';

const regionsWithNeighbors = new Set([1, 2, 4, 5, 8, 14, 16, 19, 24]);
const statusNames = { neutral: 'Neutral', allied: 'Aliada', war: 'En guerra', truce: 'Tregua' };
const stockNames = { food: 'alimento', wood: 'madera', copper: 'cobre' };
const atlasCache = new WeakMap();

function atlas(world) {
  if (!atlasCache.has(world)) {
    const communities = [];
    for (const region of world.regions ?? []) {
      if (!regionsWithNeighbors.has(region.id)) continue;
      let site;
      let best = -Infinity;
      for (const cell of world.cells) {
        if (cell.region !== region.id || cell.river) continue;
        const distance = Math.hypot(cell.x - region.x, cell.y - region.y);
        if (distance < 3 || distance > 12) continue;
        const appeal = cell.score - Math.abs(distance - 8) * 2;
        if (appeal > best) {
          site = cell;
          best = appeal;
        }
      }
      if (!site) continue;
      const { id, food, wood, copper, elevation } = site;
      const exports = copper >= 55 ? 'copper' : wood >= food ? 'wood' : 'food';
      communities.push({
        id, name: `Comunidad de ${region.name}`, exports,
        output: { food: 2 + Math.floor(food / 20) * 2, wood: 1 + Math.floor(wood / 20), copper: Math.floor(copper / 24) },
        guard: Math.min(12, 8 + Math.floor(elevation / 15)),
      });
    }
    atlasCache.set(world, communities);
  }
  return atlasCache.get(world);
}

export function isNeighborCell(world, id) {
  return atlas(world).some(entry => entry.id === id);
}

function initialRelation(community) {
  return {
    stance: 'neutral', trust: 0, guard: community.guard, defenses: 0, strain: 0,
    acted: 0, target: null, warStart: 0, truceUntil: 0,
    stock: { food: 14, wood: 12, copper: community.output.copper * 3 },
  };
}

function campPower(game, camp) {
  const preparation = Number(game.tech?.includes('tools') ?? false)
    + 2 * Number(game.tech?.includes('copperwork') ?? false);
  return Math.floor(adultPopulation(camp) / 3) + Math.min(3, camp.stock.copper)
    + preparation - Math.min(4, camp.shortage ?? 0);
}

export const raidPeople = 4;
const raidSupplies = { food: 2, wood: 2 };
export const raidRounds = 3;
export const raidRoundHours = 6;

// Terrain points are an abstract scenario input computed from the actual approach.
export function raidTerrain(world, to, approach) {
  const cell = world.cells[to];
  const entry = world.cells[approach];
  const cover = Number(cell.biome === 'Bosque' || cell.biome === 'Montaña');
  const ascent = Number(cell.elevation - entry.elevation >= 12);
  return cover + ascent + Number(entry.river);
}

export const raidKits = {
  copperwork:{name:'Cobre',cost:1,pressure:1},
  bronze:{name:'Bronce',cost:1,pressure:2},
  iron:{name:'Hierro',cost:2,pressure:3},
  steel:{name:'Acero',cost:3,pressure:4},
};
export const bestKit = tech => Object.keys(raidKits).reverse().find(key=>tech.includes(key));

export function initialBattle(guard, terrain, preparation, spears=false, archery=false, fortification=0) {
  return {
    round: 0, chargeRound: null, morale: 80, enemyMorale: archery ? 57 : 65, terrain, preparation,
    spears, archery, protected:false, fortification,
    initialGuard: guard, enemyGuard: guard, fallen: 0, wounded: 0,
    enemyFallen: 0, enemyWounded: 0, margin: null, outcome: null,
  };
}

export function raidRound(battle) {
  if (battle.outcome) throw new Error('El encuentro ya terminó.');
  const available = raidPeople - battle.fallen - battle.wounded;
  const charging = battle.chargeRound === battle.round + 1;
  const pressure = (charging ? 2 : 0) + available * 2 + battle.preparation + Math.floor(battle.morale / 20);
  const defense = battle.enemyGuard + battle.fortification + battle.terrain + Math.floor(battle.enemyMorale / 20);
  const margin = pressure - defense;
  // Both sides use their state before the round. Wounds reduce availability,
  // while only fatalities reduce the number of people who can return.
  const fallen = Number(available > 0 && margin <= -6);
  const hit = available > fallen && margin < 1;
  const block = hit && battle.spears && !battle.protected;
  const wounded = Number(hit && !block);
  const enemyFallen = Number(battle.enemyGuard > 0 && margin >= 5);
  const enemyWounded = Math.min(battle.enemyGuard - enemyFallen, margin >= 0 ? 1 : 0);
  const morale = Math.max(0, battle.morale - 9 - (charging ? 18 : 0) - Math.max(0, -margin) * 4);
  const enemyMorale = Math.max(0, battle.enemyMorale - 8 - Math.max(0, margin) * 4);
  const round = battle.round + 1;
  const enemyGuard = battle.enemyGuard - enemyFallen - enemyWounded;
  // If both sides lose the ability to continue, the expedition withdraws.
  const outcome = morale <= 25 || available === fallen + wounded ? 'retreat'
    : enemyMorale <= 20 || enemyGuard === 0 ? 'victory' : round === raidRounds ? 'resisted' : null;
  return { ...battle, round, morale, enemyMorale, enemyGuard, protected:battle.protected || block,
    fallen: battle.fallen + fallen, wounded: battle.wounded + wounded,
    enemyFallen: battle.enemyFallen + enemyFallen, enemyWounded: battle.enemyWounded + enemyWounded, margin, outcome };
}

export function beginRaid(game, world, campId, neighborId, approach, loadout) {
  const camp = game.camps.find(entry => entry.id === campId);
  const community = atlas(world).find(entry => entry.id === neighborId);
  if (!camp || !community || game.camps.some(entry => entry.id === neighborId)) throw new Error('Elige un campamento y una comunidad vecina.');
  const previous = game.politics?.[neighborId];
  const action = dispatches(game, world, camp, community, previous).find(entry => entry.key === 'attack');
  if (action.reason) throw new Error(action.reason);
  const relation = { ...(previous ?? initialRelation(community)), acted: game.turn };
  if (relation.stance !== 'war') {
    Object.assign(relation, { stance: 'war', trust: 0, target: campId, defenses: 0, warStart: game.turn });
    game = { ...game, events: politicalEvent(game, `La incursión de ${camp.name} inició una guerra con ${community.name}.`) };
  }
  const preparation = Number(loadout.tools) + (raidKits[loadout.kit]?.pressure ?? 0);
  return {
    game: { ...game, politics: { ...game.politics, [neighborId]: relation } },
    battle: initialBattle(relation.guard, raidTerrain(world, neighborId, approach), preparation, loadout.spears, loadout.archery, relation.fortification),
  };
}

export function finishRaid(game, world, campId, neighborId, battle) {
  const camp = game.camps.find(entry => entry.id === campId);
  const community = atlas(world).find(entry => entry.id === neighborId);
  const current = game.politics[neighborId];
  const loot = battle.outcome === 'victory' ? Math.min(4, current.stock.food) : 0;
  const relation = {
    ...current, guard: battle.enemyGuard,
    strain: Math.min(6, current.strain + (battle.outcome === 'victory' ? 2 : Number(battle.enemyWounded > 0))),
    stock: { ...current.stock, food: current.stock.food - loot },
  };
  const result = battle.outcome === 'victory'
    ? `obtuvo ${loot} de alimento tras ceder ${battle.enemyGuard === 0 ? 'la guardia' : 'la moral rival'}`
    : battle.outcome === 'withdrawn' ? 'se retiró por orden del campamento'
      : battle.outcome === 'retreat' ? `se retiró por ${battle.morale <= 25 ? 'baja moral' : 'falta de efectivos disponibles'}`
        : 'terminó al agotar las rondas con la defensa vecina todavía activa';
  const event = `La incursión de ${camp.name} contra ${community.name} ${result}. ${battle.fallen} fallecidos y ${battle.wounded} heridos en la expedición.`;
  relation.lastRaid = { turn: game.turn, message: event };
  return {
    game: { ...game, politics: { ...game.politics, [neighborId]: relation }, events: politicalEvent(game, event) },
    loot,
  };
}

function tradeTerms(community, relation) {
  const sold = community.exports === 'food' ? 'wood' : 'food';
  return {
    sold, paid: 4,
    received: (community.exports === 'copper' ? 2 : 5) + Number(relation?.stance === 'allied'),
  };
}

function dispatches(game, world, camp, community, relation) {
  const origin = camp && world.cells[camp.id];
  const destination = world.cells[community.id];
  const distance = origin && Math.hypot(origin.x - destination.x, origin.y - destination.y);
  const access = !origin ? 'Elige un campamento.' : distance > 95 ? 'El campamento queda fuera de alcance (95 celdas).' : '';
  const used = relation?.acted === game.turn ? 'Ya hubo un intercambio o una movilización este día.' : '';
  const battle = game.missions?.some(mission => mission.to === community.id && mission.stage === 'battle')
    ? 'Hay una incursión en curso.' : '';
  const known = relation ? '' : 'Explora primero la comunidad.';
  const peaceful = !relation || relation.stance === 'war' ? 'Hace falta una relación pacífica.' : '';
  const war = relation?.stance === 'war' ? '' : 'Hace falta una guerra activa.';
  const stock = camp?.stock ?? {};
  const enough = (food, wood, copper) =>
    (stock.food ?? 0) >= food && (stock.wood ?? 0) >= wood && (stock.copper ?? 0) >= copper;

  const trade = tradeTerms(community, relation);
  const supplies = {
    explore: {food:1}, pact:{food:3}, leave:{}, trade:{[trade.sold]:trade.paid},
    declare:{food:4,wood:2}, attack:raidSupplies, defend:{wood:3}, peace:{food:3}, longPeace:{food:8},
  };
  const action = (key, name, cost, reason) => ({key, name, cost, supplies:supplies[key], reason:access || battle || reason});
  return [
    action('explore', 'Explorar y establecer contacto', '1 alimento', relation ? 'Ya hay contacto.' : !enough(1, 0, 0) ? 'Falta alimento.' : ''),
    action('pact', 'Acordar una alianza', '3 alimento · requiere dos intercambios', known || peaceful ||
      (relation?.stance !== 'neutral' ? 'Se requiere una relación neutral.' : relation.trust < 2 ? 'La confianza aumenta con el comercio.' : !enough(3, 0, 0) ? 'Falta alimento.' : '')),
    action('leave', 'Retirar la alianza', '1 de confianza', relation?.stance === 'allied' ? '' : 'Hace falta una alianza activa.'),
    action('trade', 'Intercambiar', `${trade.paid} ${stockNames[trade.sold]} por ${trade.received} ${stockNames[community.exports]}`,
      known || peaceful || used || (!enough(trade.sold === 'food' ? trade.paid : 0, trade.sold === 'wood' ? trade.paid : 0, 0)
        ? 'Faltan existencias en el campamento.' : relation.stock[community.exports] < trade.received ? 'La comunidad necesita reponer sus reservas.' : '')),
    action('declare', 'Declarar la guerra', '4 alimento, 2 madera · rompe el comercio', known ||
      (relation?.stance !== 'neutral' ? 'Solo se puede declarar desde una relación neutral.' : !enough(4, 2, 0) ? 'Faltan suministros.' : campPower(game, camp) < 5 ? 'Falta capacidad en el campamento.' : '')),
    {
      ...action('attack', 'Movilizar una incursión', '2 alimento y 2 madera, más raciones de viaje',
        used || (relation?.stance === 'allied' ? 'Retira la alianza antes de enviar una incursión.'
          : relation?.stance === 'truce' ? 'La tregua impide una incursión.' : '')),
      needs: { people: raidPeople, remaining: 4 },
    },
    action('defend', 'Reforzar las defensas', '3 madera · reduce pérdidas en este frente', war || used ||
      (camp?.id !== relation?.target ? 'Refuerza desde el campamento expuesto.' : relation.defenses >= 3 ? 'Las defensas de este frente ya están completas.' : !enough(0, 3, 0) ? 'Falta madera.' : '')),
    action('peace', 'Firmar la paz', '3 alimento · tregua de tres días', war || (!enough(3, 0, 0) ? 'Falta alimento para el acuerdo.' : '')),
    action('longPeace', 'Paz con reparaciones', '8 alimento · tregua de diez días', war || (!enough(8, 0, 0) ? 'Falta alimento para el acuerdo.' : '')),
  ];
}

export function neighbors(game, world, campId) {
  const camp = game.camps.find(entry => entry.id === campId);
  const occupied = new Set(game.camps.map(entry => entry.id));
  return atlas(world).filter(community => !occupied.has(community.id)).map(community => {
    const relation = game.politics?.[community.id];
    let description = 'Una comunidad vecina. Explórala para conocer sus intercambios.';
    if (relation) {
      description = `Ofrece ${stockNames[community.exports]}. Confianza ${relation.trust}/6.`;
      if (relation.stance === 'war') description = `Guardia ${relation.guard}. Defensas del frente ${relation.defenses}/3. La guerra consume reservas de ambas partes.`;
      if (relation.stance === 'truce') description += ` La tregua termina en el día ${relation.truceUntil}.`;
      if (relation.fortification || relation.fortifying) description += ` Protección local +${relation.fortification ?? 0}/4.${relation.fortifying ? ' Refuerzo en construcción.' : ''}`;
      if (relation.strain > 0) description += ` Recuperación pendiente ${relation.strain}/6.`;
    }
    return {
      id: community.id,
      name: community.name,
      status: relation ? statusNames[relation.stance] : 'Sin contacto',
      description,
      actions: dispatches(game, world, camp, community, relation),
    };
  });
}

function politicalEvent(game, message) {
  return [message, ...game.events].slice(0, 24);
}

export function interact(game, world, campId, neighborId, key) {
  const camp = game.camps.find(entry => entry.id === campId);
  const community = atlas(world).find(entry => entry.id === neighborId);
  if (!camp || !community || game.camps.some(entry => entry.id === neighborId)) throw new Error('Elige un campamento y una comunidad vecina.');
  const current = game.politics?.[neighborId];
  const action = dispatches(game, world, camp, community, current).find(entry => entry.key === key);
  if (!action) throw new Error('Acción política desconocida.');
  if (action.reason) throw new Error(action.reason);
  if (key === 'attack') throw new Error('Las incursiones requieren una expedición en el mapa.');

  const relation = current ? { ...current, stock: { ...current.stock } } : initialRelation(community);
  const stock = { ...camp.stock };
  let event;
  switch (key) {
    case 'explore':
      stock.food--;
      event = `${camp.name} estableció contacto con ${community.name}.`;
      break;
    case 'pact':
      stock.food -= 3;
      relation.stock.food += 3;
      relation.stance = 'allied';
      event = `${camp.name} acordó una alianza con ${community.name}. Mejora la oferta de comercio.`;
      break;
    case 'leave':
      relation.stance = 'neutral';
      relation.trust = Math.max(0, relation.trust - 1);
      event = `${camp.name} retiró su alianza con ${community.name}.`;
      break;
    case 'trade': {
      const trade = tradeTerms(community, relation);
      stock[trade.sold] -= trade.paid;
      stock[community.exports] += trade.received;
      relation.stock[trade.sold] += trade.paid;
      relation.stock[community.exports] -= trade.received;
      relation.trust = Math.min(6, relation.trust + 1);
      relation.acted = game.turn;
      event = `${camp.name} entregó ${trade.paid} de ${stockNames[trade.sold]} y recibió ${trade.received} de ${stockNames[community.exports]} de ${community.name}.`;
      break;
    }
    case 'declare':
      stock.food -= 4;
      stock.wood -= 2;
      Object.assign(relation, { stance: 'war', trust: 0, target: campId, defenses: 0, warStart: game.turn });
      event = `${camp.name} declaró la guerra a ${community.name}. Se suspendieron los intercambios.`;
      break;
    case 'defend':
      stock.wood -= 3;
      relation.defenses++;
      relation.acted = game.turn;
      event = `${camp.name} reforzó sus defensas frente a ${community.name}.`;
      break;
    case 'peace':
    case 'longPeace': {
      const days = key === 'longPeace' ? 10 : 3;
      const payment = action.supplies.food;
      stock.food -= payment;
      relation.stock.food += payment;
      Object.assign(relation, { stance: 'truce', target: null, truceUntil: game.turn + days, warStart: 0 });
      event = `${camp.name} firmó la paz con ${community.name}. Entregó ${payment} de alimento por ${days} días de tregua.`;
      break;
    }
  }
  return {
    ...game,
    camps: game.camps.map(entry => entry.id === camp.id ? { ...entry, stock } : entry),
    politics: { ...game.politics, [neighborId]: relation },
    events: politicalEvent(game, event),
  };
}

export function advancePolitics(game, world) {
  const politics = { ...game.politics };
  const camps = new Map(game.camps.map(camp => [camp.id, camp]));
  const events = [];
  const defended = new Set();
  for (const community of atlas(world)) {
    const previous = politics[community.id];
    if (!previous) continue;
    const relation = { ...previous, stock: { ...previous.stock } };
    const peaceful = relation.stance !== 'war';
    const recovery = peaceful ? 2 : 1;
    relation.strain = Math.max(0, relation.strain - recovery);
    const engaged = game.missions?.some(mission => mission.to === community.id && mission.stage === 'battle');
    if (!engaged && (peaceful || game.turn % 3 === 0)) relation.guard = Math.min(community.guard, relation.guard + 1);
    for (const [good, output] of Object.entries(community.output)) {
      const produced = Math.max(0, output - Math.ceil(relation.strain / 2));
      relation.stock[good] += Math.min(produced, Math.max(0, 40 - relation.stock[good]));
    }
    // A watch defending its village cannot build or harass another camp simultaneously.
    const building = !engaged && (relation.fortifying ||
      (!peaceful && relation.lastRaid && relation.reinforcedAfter !== relation.lastRaid.turn && (relation.fortification ?? 0) < 4 && relation.stock.wood >= 4));
    if (building) {
      if (relation.fortifying) {
        relation.fortification = (relation.fortification ?? 0) + 1;
        relation.fortifying = false;
      } else {
        relation.reinforcedAfter = relation.lastRaid.turn;
        relation.stock.wood -= 4;
        relation.fortifying = true;
      }
    }
    if (relation.stance === 'truce' && game.turn >= relation.truceUntil) {
      Object.assign(relation, { stance: 'neutral', truceUntil: 0, defenses: 0 });
      events.push(`Concluyó la tregua con ${community.name}.`);
    }
    if (!building && !engaged && relation.stance === 'war' && (game.turn - relation.warStart) % 2 === 0) {
      const camp = camps.get(relation.target);
      const expense = Math.min(2, relation.stock.food);
      relation.stock.food -= expense;
      if (camp && expense === 2) {
        const trained = camp.watch && taskFactor(camp, game.tech, 'militia', camp.watch) >= 1.05;
        const cover = defended.has(camp.id) || camp.shortage ? 0 : (camp.watch ?? 0) / 2 + Number(Boolean(trained));
        const threat = Math.max(0, 2 + Math.floor(relation.guard / 3) - relation.defenses * 2);
        if (cover && threat) defended.add(camp.id);
        const pressure = Math.max(0, threat - cover);
        const food = Math.min(pressure, camp.stock.food);
        const wood = Math.min(Math.floor(pressure / 2), camp.stock.wood);
        camps.set(camp.id, { ...camp, stock: { ...camp.stock, food: camp.stock.food - food, wood: camp.stock.wood - wood } });
        events.push(`${community.name} hostigó a ${camp.name}. Guardia local −${Math.min(cover,threat)} de presión. Pérdidas: ${food} alimento y ${wood} madera.`);
      }
    }
    politics[community.id] = relation;
  }
  return { ...game, politics, camps: [...camps.values()], events: [...events, ...game.events].slice(0, 24) };
}

export function restorePolitics(raw, world, camps, turn) {
  if (raw === undefined) return {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('Las relaciones guardadas no son válidas.');
  const catalog = new Map(atlas(world).map(community => [String(community.id), community]));
  const campIds = camps && new Set(camps.map(camp => camp.id));
  const latestTurn = turn ?? 1_000_000;
  const within = (value, max) => Number.isSafeInteger(value) && value >= 0 && value <= max;
  for (const [id, relation] of Object.entries(raw)) {
    const community = catalog.get(id);
    if (!community || !relation || !Object.hasOwn(statusNames, relation.stance)
      || (relation.reinforcedAfter !== undefined && (!relation.lastRaid || !within(relation.reinforcedAfter,relation.lastRaid.turn)))
      || !within(relation.fortification ?? 0, 4)
      || (relation.fortifying !== undefined && typeof relation.fortifying !== 'boolean')
      || (relation.fortifying && relation.fortification === 4)
      || !within(relation.trust, 6) || !within(relation.guard, community.guard)
      || !within(relation.defenses, 3) || !within(relation.strain, 6) || !within(relation.acted, latestTurn)
      || !within(relation.warStart, latestTurn) || !within(relation.truceUntil, latestTurn + 10)
      || !Object.keys(stockNames).every(good => within(relation.stock?.[good], 8_000_100))
      || (relation.lastRaid !== undefined && (!within(relation.lastRaid?.turn, latestTurn)
        || typeof relation.lastRaid.message !== 'string' || relation.lastRaid.message.length > 300))
      || campIds?.has(community.id)
      || (relation.stance === 'war' ? !within(relation.target, world.cells.length - 1) || (campIds && !campIds.has(relation.target))
        || relation.warStart === 0 : relation.target !== null || relation.warStart !== 0)
      || (relation.stance === 'truce' ? relation.truceUntil <= (turn ?? 0) : relation.truceUntil !== 0)) {
      throw new Error('Las relaciones guardadas no son válidas.');
    }
  }
  return raw;
}
