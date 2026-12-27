import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { test } from 'node:test';

// Contract witnesses only: inspect supplied owner projections, never execute a domain command.
const read = name => JSON.parse(readFileSync(new URL(name, import.meta.url), 'utf8'));
const a = read('./foundation-118a.json');
const f = read('./foundation-118b.cases.json');
const p = f.profile;
const sum = xs => xs.reduce((s, n) => s + n, 0);
const natural = n => Number.isSafeInteger(n) && n >= 0;
const positive = n => natural(n) && n > 0;
const zero = [0, 0, 0];
const amounts = p.goods.map(g => g[2]);
const roles = p.cohorts.slice(0, 2).map(c => c[2]);
const load = (people, goods) => people.reduce((s, n) => s + BigInt(n), 0n) * BigInt(p.personKgEq) + goods.reduce((s, n, i) => s + BigInt(n) * BigInt(p.goods[i][3]), 0n);
const physical = s => Object.fromEntries(Object.entries(s).filter(([k]) => k !== 'state'));
const transition = (state, action, missing) => {
  const row = a.transitions.find(([from, verb]) => from === state && verb === action);
  return row && row[3].every(g => !missing.includes(g)) ? row[2] : null;
};

// Check the evidence supplied by each owner. No stock allocation, scheduler or RNG.
function guardFailures(r) {
  const failed = [];
  if (r.authority !== true) failed.push('authority');
  if (r.references !== true) failed.push('references');
  const validPeople = r.cohorts.length === 2 && new Set(r.cohorts.map(c => c[0])).size === 2 &&
    r.freePeople.length === 2 && r.freePeople.every(natural) && r.cohorts.every(([id, role, n], i) =>
      id === p.cohorts[i][0] && role === p.cohorts[i][1] && positive(n) && n <= r.freePeople[i]);
  if (!validPeople) failed.push('people');
  const validLines = r.lines.length === 3 && new Set(r.lines.map(g => g[0])).size === 3 &&
    r.freeStock.length === 3 && r.freeStock.every(natural) && r.lines.every(([id, unit, n], i) =>
      id === p.goods[i][0] && unit === p.goods[i][1] && positive(n) && n <= r.freeStock[i]);
  if (!validLines) failed.push('stock');
  // Capacity evidence remains independently testable for a well-formed manifest, even when availability fails.
  const manifestValid = r.cohorts.length === 2 && r.cohorts.every(c => positive(c[2])) &&
    r.lines.length === 3 && r.lines.every(g => positive(g[2]));
  if (!natural(r.freeCapacity) || (manifestValid && load(r.cohorts.map(c => c[2]), r.lines.map(g => g[2])) > BigInt(r.freeCapacity))) failed.push('capacity');
  if (r.passage !== true) failed.push('passage');
  return failed;
}

test('seed, version, units and exact 118a references', () => {
  assert.equal(f.version, 1); assert.equal(f.seed, a.seed); assert.equal(a.version, 3);
  assert.equal(sum(p.cohorts.map(c => c[2])), a.population.originBefore);
  assert.deepEqual(roles, [a.population.civil, a.population.escort]);
  assert.deepEqual(amounts, [100, a.work.woodKg, a.work.toolsPieces]);
  assert.equal(new Set(p.cohorts.map(c => c[0])).size, 3);
  assert.deepEqual(p.goods.map(g => g.slice(0, 2)), [['grain','kg'],['wood','kg'],['tool','piece']]);
  assert.ok(p.goods.every(g => positive(g[2]) && positive(g[3])));
  assert.ok(positive(p.personKgEq)); assert.equal(load(roles, amounts), 3528n);
  assert.equal(p.capacityKgEq, 3528); assert.equal(p.zeroConsumptionAndLoss, true);
  assert.deepEqual(p.outbound, [a.arrival.departTick, a.arrival.arriveTick]);
  assert.equal(p.return[1] - p.return[0], a.arrival.returnDurationTicks);
});
for (const [name, patch, expected] of f.checks) test(`guard ${name}`, () => {
  const r = { ...structuredClone(f.request), ...structuredClone(patch) };
  const before = structuredClone(r);
  assert.deepEqual(guardFailures(r), expected);
  assert.deepEqual(r, before);
});

for (const [name, s] of Object.entries(f.snapshots)) test(`snapshot ${name}: conservation and ownership`, () => {
  for (const [key, width] of Object.entries({origin:3,reserved:2,transit:2,destination:2,stock:3,held:3,cargo:3,received:3,booking:4,work:2,needs:3})) {
    assert.equal(s[key].length, width, key); assert.ok(s[key].every(natural), key);
  }
  assert.ok(s.state === null || a.states.includes(s.state));
  assert.equal(s.origin[2], 752);
  for (let i=0;i<2;i++) {
    assert.equal(s.origin[i]+s.transit[i]+s.destination[i], roles[i], `role ${i}`);
    assert.ok(s.reserved[i] <= s.origin[i]);
    assert.equal(s.work[i], s.origin[i], `work role ${i}`);
  }
  assert.equal(sum(s.origin)+sum(s.transit)+sum(s.destination), 800);
  assert.deepEqual(s.needs, [sum(s.origin.slice(0,2)),sum(s.transit),sum(s.destination)]);
  for (let i=0;i<3;i++) {
    assert.equal(s.stock[i]+s.cargo[i]+s.received[i], amounts[i], `good ${i}`);
    assert.ok(s.held[i] <= s.stock[i]);
  }
  assert.ok(sum(s.booking) <= p.capacityKgEq);
  assert.equal(s.booking[0], Number(load(s.reserved, s.held)));
  assert.equal(s.booking[1]+s.booking[3], Number(load(s.transit,s.cargo)));
  assert.equal(s.booking[2], 0); // Return preparation/commit are one witness; no dangling reservation.
  assert.equal(s.rng, f.seed); // Sentinel; no RNG implementation or draws in this profile.
});

const S = f.snapshots;
test('planning records intent only; no material effect', () => {
  assert.deepEqual(physical(S.unplanned), physical(S.planned));
});
test('another project cannot promise already reserved people, goods or cupo', () => {
  const s = S.reserved;
  const second = { ...structuredClone(f.request),
    freePeople:s.origin.slice(0,2).map((n,i)=>n-s.reserved[i]),
    freeStock:s.stock.map((n,i)=>n-s.held[i]), freeCapacity:p.capacityKgEq-sum(s.booking) };
  const before = structuredClone(s);
  assert.deepEqual(guardFailures(second), ['people','stock','capacity']);
  assert.deepEqual(s,before);
  const released = S.cancelled;
  assert.deepEqual(guardFailures({...second,freePeople:released.origin.slice(0,2),freeStock:released.stock,freeCapacity:p.capacityKgEq-sum(released.booking)}), []);
});
test('capacity arithmetic uses exact intermediate integers beyond safe Number range', () => {
  assert.equal(load([Number.MAX_SAFE_INTEGER,1],zero),9007199254740992n*70n);
  assert.deepEqual(guardFailures({...f.request,freePeople:[Number.MAX_SAFE_INTEGER,8],cohorts:[['C-civil','civil',Number.MAX_SAFE_INTEGER],['C-escort','escort',8]],freeCapacity:Number.MAX_SAFE_INTEGER}), ['capacity']);
});
test('reserve is a promise, not a population or stock debit', () => {
  assert.equal(sum(S.reserved.origin), 800);
  assert.equal(sum(S.reserved.reserved), 48);
  assert.equal(sum(S.reserved.origin)-sum(S.reserved.reserved), 752);
  assert.deepEqual(S.reserved.reserved, roles);
  assert.deepEqual(S.reserved.stock, amounts);
  assert.deepEqual(S.reserved.held, amounts);
  for (const k of ['origin','transit','destination','stock','cargo','received','work','needs','rng']) assert.deepEqual(S.reserved[k], S.planned[k], k);
});
test('depart once: both roles and all goods move, no destination debit/credit yet', () => {
  assert.equal(sum(S.departed.origin), 752); assert.deepEqual(S.departed.transit, roles);
  assert.deepEqual(S.departed.cargo, amounts); assert.deepEqual(S.departed.stock, zero);
  assert.deepEqual(S.departed.held, zero); assert.deepEqual(S.departed.reserved, [0,0]);
  assert.deepEqual(S.departed.received, zero); assert.deepEqual(S.departed.destination, [0,0]);
  assert.deepEqual(S.departed.work, [0,0]); assert.deepEqual(S.departed.needs,[0,48,0]);
  assert.deepEqual(S.departed.booking,[0,3528,0,0]);
});
test('independent one-step food-demand witness includes the escort (not applied to travel)', () => {
  const w=f.consumptionWitness;
  assert.deepEqual(w.byRoleKg, S.departed.transit.map((n,i)=>n*w.kgPerPerson[i]));
  assert.equal(sum(w.byRoleKg),48); assert.equal(w.totalKg,sum(w.byRoleKg));
  assert.equal(w.remainingKg,amounts[0]-w.totalKg);
  assert.equal(S.departed.cargo[0],100); assert.equal(S.arrived.received[0],100);
});
test('t3 physical arrival: exact net manifest and both roles, no work or settlement creation', () => {
  assert.deepEqual(S.arrived.destination, roles); assert.deepEqual(S.arrived.received, amounts);
  assert.deepEqual(S.arrived.transit,[0,0]); assert.deepEqual(S.arrived.cargo,zero);
  assert.deepEqual(S.arrived.booking,[0,0,0,0]); assert.equal(sum(S.arrived.origin),752);
  assert.equal(S.arrived.state,'at-destination');
});
test('cancel before departure releases all reservations without any physical transfer', () => {
  assert.deepEqual(physical(S.cancelled), physical(S.planned));
});
test('return start keeps custody and both roles in transit until physical return', () => {
  for (const k of ['origin','reserved','transit','destination','stock','held','cargo','received','work','needs','rng']) assert.deepEqual(S.returning[k], S.departed[k], k);
  assert.deepEqual(S.returning.booking,[0,0,0,3528]);
  assert.deepEqual(physical(S.returned), physical(S.planned));
});

const effects = {
  plan:['118:plan'], reserve:['46:hold','119:hold','120:book','118:reserve'],
  depart:['46:move-out','119:withdraw','120:take-custody','118:depart'],
  arrive:['46:move-in','120:release-custody','119:receive','118:arrive'],
  cancel:['46:release','119:release','120:release-booking','118:cancel'],
  return:['120:replace-booking','118:return'],
  'return-arrive':['46:move-back','120:release-custody','119:receive','118:return-arrive']
};
const phases = {plan:1,reserve:4,depart:5,arrive:2,cancel:4,return:5,'return-arrive':2};
// Symbolic signatures stand for these immutable envelopes (execution tick is separate).
const envelope = (id, signature) => ({id,actor:'community-A',project:'project-A',
  action:signature==='depart-changed'?'depart':signature, manifestRef:signature==='depart-changed'?'other-manifest':'manifest-A'});
const linkedChecks = {'plan-bad-ref':'invalid-reference','reserve-no-people':'civil-short',
  'reserve-last-line-fails':'last-line-short','reserve-last-owner-fails':'capacity-one-short'};

for (const [trace, rows] of Object.entries(f.traces)) test(`trace ${trace}: causal receipts and atomic effects`, () => {
  const seen = new Map(), receipts = new Set(), applied = [];
  let previous = 'unplanned', order = -1;
  for (const [name,tick,phase,before,after,id,signature,receipt,outcome,missing,effect] of rows) {
    const at = `${name} t${tick}/p${phase}`;
    assert.ok(natural(tick) && positive(phase) && phase<=8, at);
    assert.ok(tick*10+phase >= order, at); order=tick*10+phase;
    assert.equal(before, previous, at); previous=after;
    const b=S[before], c=S[after]; assert.ok(b && c, at);
    assert.ok(missing.every(g=>a.guards.includes(g)), at);
    if (linkedChecks[name]) {
      const [,patch] = f.checks.find(c=>c[0]===linkedChecks[name]);
      assert.deepEqual(guardFailures({...f.request,...patch}),missing,at);
    }
    const fingerprint = JSON.stringify(envelope(id,signature));
    const prior = seen.get(id);
    if (prior) {
      if (prior.fingerprint === fingerprint) {
        assert.equal(outcome, `repeat-${prior.outcome}`, at); assert.equal(receipt, prior.receipt, at);
        assert.deepEqual(missing, prior.missing, at);
      } else {
        assert.equal(outcome,'conflict',at); assert.ok(!receipts.has(receipt),at);
      }
    } else {
      assert.ok(!receipts.has(receipt), at); receipts.add(receipt);
      const target = signature==='plan' ? (b.state===null && missing.length===0 ? 'planned' : null) : transition(b.state,signature,missing);
      assert.equal(outcome, target===null ? 'rejected' : 'accepted', at);
      if (target!==null) assert.equal(c.state,target,at);
      seen.set(id,{fingerprint,receipt,outcome,missing:structuredClone(missing)});
    }
    if (outcome!=='accepted') {
      assert.deepEqual(c,b,at); assert.equal(effect,null,at);
    } else {
      assert.equal(effect,signature,at); assert.deepEqual(f.effects[effect],effects[signature],at);
      assert.equal(phase,phases[signature],at); applied.push(effect);
      if (signature==='depart') assert.equal(tick,p.outbound[0],at);
      if (signature==='arrive') assert.equal(tick,p.outbound[1],at);
      if (signature==='return') assert.equal(tick,p.return[0],at);
      if (signature==='return-arrive') assert.equal(tick,p.return[1],at);
      assert.equal(c.rng,b.rng,at);
    }
  }
  const expected = {arrival:['plan','reserve','depart','arrive'],'cancel-before':['plan','reserve','cancel'],'return-after':['plan','reserve','depart','return','return-arrive'],'atomic-rejection':['plan','reserve','depart']};
  assert.deepEqual(applied,expected[trace]);
});

// Only the baseline exact-all input is tied to this manifest; spare/overflow cases are independent.
test('audit: exact boundary is the actual baseline request', () => {
  assert.deepEqual(f.request.cohorts,p.cohorts.slice(0,2));
  assert.deepEqual(f.request.lines,p.goods.map(g=>g.slice(0,3)));
  assert.deepEqual(f.request.freePeople,roles);
  assert.deepEqual(f.request.freeStock,amounts);
  assert.equal(f.request.freeCapacity,p.capacityKgEq);
  assert.deepEqual(f.checks.find(c=>c[0]==='exact-all'),['exact-all',{},[]]);
});
