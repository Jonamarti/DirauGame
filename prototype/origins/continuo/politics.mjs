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
        guard: 6 + Math.floor(elevation / 15),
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
  return Math.floor((camp.population ?? 24) / 3) + Math.min(3, camp.stock.copper)
    + preparation - Math.min(4, camp.shortage ?? 0);
}

export const raidPeople = 4;
const raidSupplies = { food: 2, wood: 2 };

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
  const known = relation ? '' : 'Explora primero la comunidad.';
  const peaceful = !relation || relation.stance === 'war' ? 'Hace falta una relación pacífica.' : '';
  const war = relation?.stance === 'war' ? '' : 'Hace falta una guerra activa.';
  const stock = camp?.stock ?? {};
  const enough = (food, wood, copper) =>
    (stock.food ?? 0) >= food && (stock.wood ?? 0) >= wood && (stock.copper ?? 0) >= copper;

  const trade = tradeTerms(community, relation);
  const supplies = {
    explore: {food:1}, pact:{food:3}, leave:{}, trade:{[trade.sold]:trade.paid},
    declare:{food:4,wood:2}, attack:raidSupplies, defend:{wood:3}, peace:{food:3},
  };
  const action = (key, name, cost, reason) => ({key, name, cost, supplies:supplies[key], reason:access || reason});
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

export function interact(game, world, campId, neighborId, key, expeditionPeople) {
  const camp = game.camps.find(entry => entry.id === campId);
  const community = atlas(world).find(entry => entry.id === neighborId);
  if (!camp || !community || game.camps.some(entry => entry.id === neighborId)) throw new Error('Elige un campamento y una comunidad vecina.');
  const current = game.politics?.[neighborId];
  const action = dispatches(game, world, camp, community, current).find(entry => entry.key === key);
  if (!action) throw new Error('Acción política desconocida.');
  if (action.reason) throw new Error(action.reason);
  if (key === 'attack') {
    if (expeditionPeople === undefined && (camp.population ?? 24) < action.needs.people + action.needs.remaining) {
      throw new Error('Faltan residentes disponibles para una incursión.');
    }
    if (camp.stock.food < raidSupplies.food || camp.stock.wood < raidSupplies.wood) {
      throw new Error('Faltan los suministros operativos de la incursión.');
    }
  }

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
    case 'attack': {
      stock.food -= raidSupplies.food;
      stock.wood -= raidSupplies.wood;
      const newWar = relation.stance !== 'war';
      if (newWar) Object.assign(relation, { stance: 'war', trust: 0, target: campId, defenses: 0, warStart: game.turn });
      const power = expeditionPeople === undefined ? campPower(game, camp)
        : 1 + expeditionPeople * 2 + Number(game.tech?.includes('tools') ?? false) + 2 * Number(game.tech?.includes('copperwork') ?? false);
      relation.acted = game.turn;
      if (power >= relation.guard + 3) {
        const seized = Math.min(4, relation.stock.food);
        relation.stock.food -= seized;
        stock.food += seized;
        relation.guard = Math.max(0, relation.guard - 2);
        relation.strain = Math.min(6, relation.strain + 2);
        event = `${camp.name} venció en la incursión contra ${community.name}. Capturó ${seized} de alimento.`;
      } else {
        relation.guard = Math.max(0, relation.guard - 1);
        event = `${community.name} resistió la incursión de ${camp.name}. Se agotaron los suministros operativos.`;
      }
      if (newWar) event = `La incursión de ${camp.name} inició una guerra. ${event}`;
      relation.lastRaid = { turn:game.turn, message:event };
      break;
    }
    case 'defend':
      stock.wood -= 3;
      relation.defenses++;
      relation.acted = game.turn;
      event = `${camp.name} reforzó sus defensas frente a ${community.name}.`;
      break;
    case 'peace':
      stock.food -= 3;
      relation.stock.food += 3;
      Object.assign(relation, { stance: 'truce', target: null, truceUntil: game.turn + 3, warStart: 0 });
      event = `${camp.name} firmó la paz con ${community.name}. La tregua permite recuperar reservas.`;
      break;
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
  for (const community of atlas(world)) {
    const previous = politics[community.id];
    if (!previous) continue;
    const relation = { ...previous, stock: { ...previous.stock } };
    const peaceful = relation.stance !== 'war';
    const recovery = peaceful ? 2 : 1;
    relation.strain = Math.max(0, relation.strain - recovery);
    if (peaceful || game.turn % 3 === 0) relation.guard = Math.min(community.guard, relation.guard + 1);
    for (const [good, output] of Object.entries(community.output)) {
      const produced = Math.max(0, output - Math.ceil(relation.strain / 2));
      relation.stock[good] += Math.min(produced, Math.max(0, 40 - relation.stock[good]));
    }
    if (relation.stance === 'truce' && game.turn >= relation.truceUntil) {
      Object.assign(relation, { stance: 'neutral', truceUntil: 0, defenses: 0 });
      events.push(`Concluyó la tregua con ${community.name}.`);
    }
    if (relation.stance === 'war' && (game.turn - relation.warStart) % 2 === 0) {
      const camp = camps.get(relation.target);
      const expense = Math.min(2, relation.stock.food);
      relation.stock.food -= expense;
      if (camp && expense === 2) {
        const pressure = Math.max(0, 2 + Math.floor(relation.guard / 3) - relation.defenses * 2);
        const food = Math.min(pressure, camp.stock.food);
        const wood = Math.min(Math.floor(pressure / 2), camp.stock.wood);
        camps.set(camp.id, { ...camp, stock: { ...camp.stock, food: camp.stock.food - food, wood: camp.stock.wood - wood } });
        events.push(`${community.name} hostigó a ${camp.name}. Pérdidas: ${food} alimento y ${wood} madera.`);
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
      || !within(relation.trust, 6) || !within(relation.guard, community.guard)
      || !within(relation.defenses, 3) || !within(relation.strain, 6) || !within(relation.acted, latestTurn)
      || !within(relation.warStart, latestTurn) || !within(relation.truceUntil, latestTurn + 3)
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
