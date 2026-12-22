// Isolated LAB runner over the G0 toy kernel. Not the production LAB contract.
import { apply, newState } from '../g0-headless/kernel.js';
type State = ReturnType<typeof newState>;
type Applied = Extract<ReturnType<typeof apply>, { kind: 'accepted' }>;
type Event = Applied['event'];
type Status = ReturnType<typeof apply>['kind'];
type Action = Readonly<{ id: string; tick: number; sequence: number; units: number }>;
type Query = Readonly<{ kind: 'score' | 'accepted-count' | 'rng-word' | 'event-count' }> | Readonly<{ kind: 'event-delta' | 'command-status'; cause: string }>;
type Assertion = Readonly<{ id: string; tick: number; query: Query; expected: number | Status }>;
type Fixture = Readonly<{ version: 1; id: string; rules: string; seed: number; ticks: number; initial: 'empty'; actions: readonly Action[]; assertions: readonly Assertion[] }>;
const RULES = 'g0-fixture-v1';
const MAX_TICKS = 520, MAX_ITEMS = 256, MAX_TEXT = 65536;
function invalid(path: string): never { throw new RangeError(path); }
function object(raw: unknown, keys: string[], path: string): Record<string, unknown> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) invalid(path);
  const o = raw as Record<string, unknown>;
  if (Object.keys(o).length !== keys.length || keys.some(k => !Object.hasOwn(o, k))) invalid(path);
  return o;
}
function identifier(x: unknown, path: string): string {
  if (typeof x !== 'string' || x.length > 32 || !/^[a-z0-9-]+$/.test(x) || /\s/.test(x)) invalid(path);
  return x;
}
function integer(x: unknown, min: number, max: number, path: string): number {
  if (typeof x !== 'number' || !Number.isSafeInteger(x) || Object.is(x, -0) || x < min || x > max) invalid(path);
  return x;
}
function query(raw: unknown, path: string): Query {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) invalid(path);
  const kind = (raw as Record<string, unknown>).kind;
  if (kind === 'score' || kind === 'accepted-count' || kind === 'rng-word' || kind === 'event-count') {
    object(raw, ['kind'], path);
    return { kind };
  }
  if (kind === 'event-delta' || kind === 'command-status') {
    const o = object(raw, ['kind', 'cause'], path);
    return { kind, cause: identifier(o.cause, path + '.cause') };
  }
  return invalid(path + '.kind');
}
function parse(raw: unknown): Fixture {
  const o = object(raw, ['version', 'id', 'rules', 'seed', 'ticks', 'initial', 'actions', 'assertions'], 'fixture');
  if (o.version !== 1) invalid('version');
  const id = identifier(o.id, 'id'), rules = identifier(o.rules, 'rules');
  const seed = integer(o.seed, 0, 0xffffffff, 'seed'), ticks = integer(o.ticks, 0, MAX_TICKS, 'ticks');
  if (o.initial !== 'empty') invalid('initial');
  if (!Array.isArray(o.actions) || o.actions.length > MAX_ITEMS) invalid('actions');
  if (!Array.isArray(o.assertions) || o.assertions.length < 1 || o.assertions.length > MAX_ITEMS) invalid('assertions');
  const actionIds = new Set<string>(), assertionIds = new Set<string>();
  const actions: Action[] = [];
  for (const [i, rawAction] of o.actions.entries()) {
    const p = 'actions[' + i + ']';
    const a = object(rawAction, ['id', 'tick', 'sequence', 'units'], p);
    const action = { id: identifier(a.id, p + '.id'), tick: integer(a.tick, 1, ticks, p + '.tick'), sequence: integer(a.sequence, 0, Number.MAX_SAFE_INTEGER, p + '.sequence'), units: integer(a.units, -Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER, p + '.units') };
    const last = actions.at(-1);
    if (actionIds.has(action.id)) invalid(p + '.id duplicate');
    if (last && (action.tick < last.tick || (action.tick === last.tick && action.sequence <= last.sequence))) invalid(p + '.order');
    actionIds.add(action.id); actions.push(action);
  }
  const assertions: Assertion[] = o.assertions.map((rawAssertion, i) => {
    const p = 'assertions[' + i + ']';
    const a = object(rawAssertion, ['id', 'tick', 'query', 'expected'], p);
    const id = identifier(a.id, p + '.id'), tick = integer(a.tick, 0, ticks, p + '.tick'), q = query(a.query, p + '.query');
    if (assertionIds.has(id)) invalid(p + '.id duplicate');
    assertionIds.add(id);
    const expected = a.expected;
    if (q.kind === 'command-status') {
      if (expected !== 'accepted' && expected !== 'rejected' && expected !== 'duplicate') invalid(p + '.expected');
      return { id, tick, query: q, expected };
    }
    return { id, tick, query: q, expected: integer(expected, 0, Number.MAX_SAFE_INTEGER, p + '.expected') };
  });
  return { version: 1, id, rules, seed, ticks, initial: 'empty', actions, assertions };
}
function observe(q: Query, state: State, events: readonly Event[], statuses: ReadonlyMap<string, Status>): number | Status | undefined {
  switch (q.kind) {
    case 'score': return state.score;
    case 'accepted-count': return state.tick;
    case 'rng-word': return state.rng;
    case 'event-count': return events.length;
    case 'event-delta': return events.find(e => e.cause === q.cause)?.delta;
    case 'command-status': return statuses.get(q.cause);
  }
}
export function runLab(text: string) {
  let fixture: Fixture;
  try {
    if (typeof text !== 'string' || text.length > MAX_TEXT) invalid('text or size');
    fixture = parse(JSON.parse(text));
  } catch (error) {
    return { status: 'invalid_fixture' as const, path: error instanceof RangeError ? error.message : 'json' };
  }
  const info = { id: fixture.id, version: fixture.version, rules: fixture.rules, seed: fixture.seed };
  if (fixture.rules !== RULES) return { status: 'unsupported_rules' as const, ...info, available: RULES };
  let state = newState(fixture.seed), checked = 0, index = 0;
  const statuses = new Map<string, Status>(), events: Event[] = [];
  for (let tick = 0; tick <= fixture.ticks; tick++) {
    // LAB schedule tick is distinct from the toy kernel's accepted-action counter.
    while (fixture.actions[index]?.tick === tick) {
      const a = fixture.actions[index++]!;
      const result = apply(state, { id: a.id, units: a.units });
      state = result.state; statuses.set(a.id, result.kind);
      if (result.kind === 'accepted') events.push(result.event);
    }
    for (const a of fixture.assertions) {
      if (a.tick !== tick) continue;
      const observed = observe(a.query, state, events, statuses);
      const detail = { ...info, tick, assertionId: a.id, query: a.query, expected: a.expected, checked };
      if (observed === undefined) return { status: 'not_exercised' as const, ...detail };
      if (observed !== a.expected) return { status: 'assertion_failed' as const, ...detail, observed };
      checked++;
    }
  }
  return { status: 'passed' as const, ...info, ticks: fixture.ticks, checked, state, events };
}
