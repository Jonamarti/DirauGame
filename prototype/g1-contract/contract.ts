// Shared-contract experiment only; no product rules or approved save schema.
import { initialClock, advanceWeeks, type Clock, type ClosedMonth } from '../g1-clock/clock.js';
import { decodeIdentityFixture, type IdentityFixture } from '../g1-state/snapshot.js';
import { createRng, drawBelow, type Rng } from '../g1-rng/rng.js';
const RULES = 'contract-bench-v1' as const;
const MAX_TICKS = 520, MAX_COMMANDS = 256, MAX_TEXT = 1_000_000;
type Envelope = Readonly<{ id: string; actor: string; tick: number; sequence: number; payload: Readonly<{ units: number; expectedScore: number }> }>;
type Scenario = Readonly<{ version: 1; rules: typeof RULES; date: string; seed: number; ticks: number; identities: IdentityFixture; commands: readonly Envelope[] }>;
type World = Readonly<{ identities: IdentityFixture; clock: Clock; rng: Rng; score: number }>;
type Reason = 'authority' | 'payload' | 'precondition';
type Receipt = Readonly<{ id: string; tick: number; sequence: number; status: 'accepted' | 'rejected'; reason: Reason | null }>;
type Event = Readonly<{ cause: string; tick: number; sequence: number; phase: 'commands'; entityId: string; before: number; after: number; units: number; sample: number; drawsBefore: number; drawsAfter: number }>;
export type Session = Readonly<{ scenario: Scenario; world: World; pending: readonly Envelope[]; receipts: readonly Receipt[]; events: readonly Event[]; closed: readonly ClosedMonth[] }>;
function fail(path: string): never { throw new RangeError('Invalid contract bench: ' + path); }
function object(raw: unknown, keys: string[], path: string): Record<string, unknown> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) fail(path);
  const o = raw as Record<string, unknown>;
  if (Object.keys(o).length !== keys.length || keys.some(k => !Object.hasOwn(o, k))) fail(path);
  return o;
}
function integer(x: unknown, lo: number, hi: number, path: string): number {
  if (typeof x !== 'number' || !Number.isSafeInteger(x) || Object.is(x, -0) || x < lo || x > hi) fail(path);
  return x;
}
function id(x: unknown): string {
  if (typeof x !== 'string' || x.length > 64 || !/^[a-z][a-z0-9-]*$/.test(x) || /\s/.test(x)) fail('ID');
  return x;
}
function json(text: string): unknown {
  if (typeof text !== 'string' || text.length > MAX_TEXT) fail('text');
  return JSON.parse(text);
}
function envelope(raw: unknown, ticks: number): Envelope {
  const c = object(raw, ['id','actor','tick','sequence','payload'], 'command');
  const p = object(c.payload, ['units','expectedScore'], 'payload');
  return Object.freeze({ id: id(c.id), actor: id(c.actor), tick: integer(c.tick, 1, ticks, 'tick'), sequence: integer(c.sequence, 0, Number.MAX_SAFE_INTEGER, 'sequence'), payload: Object.freeze({ units: integer(p.units, -Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER, 'units'), expectedScore: integer(p.expectedScore, 0, Number.MAX_SAFE_INTEGER, 'expectedScore') }) });
}
const order = (a: Envelope, b: Envelope) => a.tick - b.tick || a.sequence - b.sequence;
function start(raw: unknown): Session {
  const s = object(raw, ['version','rules','date','seed','ticks','identities','commands'], 'scenario');
  if (s.version !== 1 || s.rules !== RULES || typeof s.date !== 'string') fail('version/date');
  const ticks = integer(s.ticks, 0, MAX_TICKS, 'duration');
  const seed = integer(s.seed, 0, 0xffffffff, 'seed');
  const clock = initialClock(s.date);
  advanceWeeks(clock, ticks); // Validate the full date range before publishing.
  const identities = decodeIdentityFixture(JSON.stringify(s.identities));
  if (!Array.isArray(s.commands) || s.commands.length > MAX_COMMANDS) fail('commands');
  const commands = Object.freeze(s.commands.map(c => envelope(c, ticks)));
  const ids = new Set<string>();
  for (const [i,c] of commands.entries()) {
    if (ids.has(c.id) || (i > 0 && order(commands[i-1]!,c) >= 0)) fail('command ID/order');
    ids.add(c.id);
  }
  const scenario: Scenario = Object.freeze({ version: 1, rules: RULES, date: s.date, seed, ticks, identities, commands });
  return Object.freeze({ scenario, world: Object.freeze({ identities, clock, rng: createRng(seed), score: 0 }), pending: commands, receipts: Object.freeze([]), events: Object.freeze([]), closed: Object.freeze([]) });
}
export function begin(text: string): Session { return start(json(text)); }
// Submission deduplicates all admitted IDs, including those later rejected by rules.
export function submit(session: Session, text: string) {
  let c: Envelope;
  try { c = envelope(json(text), session.scenario.ticks); }
  catch { return { status: 'invalid' as const, session }; }
  const previous = session.scenario.commands.find(a => a.id === c.id);
  if (previous) return { status: JSON.stringify(previous) === JSON.stringify(c) ? 'duplicate' as const : 'conflict' as const, session };
  if (c.tick <= session.world.clock.tick || session.pending.some(a => order(a,c) === 0) || session.scenario.commands.length >= MAX_COMMANDS) return { status: 'invalid' as const, session };
  const commands = Object.freeze([...session.scenario.commands,c].sort(order));
  const pending = Object.freeze([...session.pending,c].sort(order));
  const scenario = Object.freeze({ ...session.scenario, commands });
  return { status: 'queued' as const, session: Object.freeze({ ...session, scenario, pending }) };
}
// One civil week, then commands in sequence, then publication of month closures.
// A rejected command leaves material state and RNG unchanged; a receipt explains it.
export function step(session: Session): Session {
  if (session.world.clock.tick === session.scenario.ticks) return session;
  const time = advanceWeeks(session.world.clock,1), tick = time.clock.tick;
  let { score, rng } = session.world;
  const receipts = [...session.receipts], events = [...session.events];
  for (const c of session.pending) {
    if (c.tick !== tick) break;
    const { units, expectedScore } = c.payload;
    const reason: Reason | null = c.actor !== session.world.identities.state.governmentId ? 'authority' : units < 1 || units > 10 ? 'payload' : expectedScore !== score ? 'precondition' : null;
    if (!reason) {
      const sample = drawBelow(rng,5), after = score + units + sample.value;
      events.push(Object.freeze({ cause: c.id, tick, sequence: c.sequence, phase: 'commands', entityId: session.world.identities.state.id, before: score, after, units, sample: sample.value, drawsBefore: rng.draws, drawsAfter: sample.rng.draws }));
      score = after; rng = sample.rng;
    }
    receipts.push(Object.freeze({ id: c.id, tick, sequence: c.sequence, status: reason ? 'rejected' : 'accepted', reason }));
  }
  const world = Object.freeze({ ...session.world, clock: time.clock, score, rng });
  return Object.freeze({ ...session, world, pending: Object.freeze(session.pending.filter(c => c.tick > tick)), receipts: Object.freeze(receipts), events: Object.freeze(events), closed: Object.freeze([...session.closed,...time.closed]) });
}
export function advanceTo(session: Session, target: number): Session {
  integer(target, session.world.clock.tick, session.scenario.ticks, 'target');
  while (session.world.clock.tick < target) session = step(session);
  return session;
}
function canonical(x: unknown): unknown {
  if (typeof x === 'number' && (!Number.isSafeInteger(x) || Object.is(x,-0))) fail('noncanonical number');
  if (Array.isArray(x)) return x.map(canonical);
  if (x !== null && typeof x === 'object') {
    const o = x as Record<string, unknown>;
    return Object.fromEntries(Object.keys(o).sort().map(k => [k,canonical(o[k])]));
  }
  return x;
}
const stable = (x: unknown) => JSON.stringify(canonical(x));
export function save(session: Session): string { return stable({ version: 1, session }); }
// Rebuild the entire observed prefix and compare queue, world and all evidence.
// Never trust the supplied RNG, score, date or command receipts independently.
export function load(text: string): Session {
  const root = object(json(text), ['version','session'], 'save');
  if (root.version !== 1) fail('save version');
  const s = object(root.session, ['scenario','world','pending','receipts','events','closed'], 'session');
  const world = object(s.world, ['identities','clock','rng','score'], 'world');
  const clock = object(world.clock, ['date','tick'], 'clock');
  const initial = start(s.scenario);
  const restored = advanceTo(initial, integer(clock.tick,0,initial.scenario.ticks,'save tick'));
  if (stable(restored) !== stable(s)) fail('snapshot differs from replay');
  return restored;
}
