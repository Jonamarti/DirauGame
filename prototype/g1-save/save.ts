// Acceptance bench for #37 using the already integrated G0 toy kernel.
// This is not a production save format or a browser storage implementation.
import { apply, newState } from '../g0-headless/kernel.js';
type State = ReturnType<typeof newState>;
type Command = State['applied'][number];
type Pending = Readonly<Command & { sequence: number }>;
export type Save = Readonly<{
  version: 1; rules: 'g0-fixture-v1'; seed: number;
  state: State; pending: readonly Pending[];
}>;
const MAX_COMMANDS = 256;
const MAX_TEXT = 65536;
function fail(path: string): never { throw new RangeError('Invalid save: ' + path); }
function object(raw: unknown, keys: string[], path: string): Record<string, unknown> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) fail(path);
  const o = raw as Record<string, unknown>;
  if (Object.keys(o).length !== keys.length || keys.some(k => !Object.hasOwn(o, k))) fail(path);
  return o;
}
function integer(x: unknown, min: number, max: number): x is number {
  return typeof x === 'number' && Number.isSafeInteger(x) && !Object.is(x, -0) && x >= min && x <= max;
}
function command(o: Record<string, unknown>, path: string): Command {
  if (typeof o.id !== 'string' || o.id.length > 32 || !/^[a-z0-9-]+$/.test(o.id) || /\s/.test(o.id) || !integer(o.units, 1, 10)) fail(path);
  return Object.freeze({ id: o.id, units: o.units });
}
export function decodeSave(text: string): Save {
  if (typeof text !== 'string' || text.length > MAX_TEXT) fail('size or text');
  const root = object(JSON.parse(text), ['version', 'rules', 'seed', 'state', 'pending'], 'envelope');
  if (root.version !== 1 || root.rules !== 'g0-fixture-v1') fail('unsupported version');
  if (!integer(root.seed, 0, 0xffffffff)) fail('seed');
  const s = object(root.state, ['tick', 'score', 'rng', 'applied'], 'state');
  if (!Array.isArray(s.applied) || !Array.isArray(root.pending) || s.applied.length + root.pending.length > MAX_COMMANDS) fail('command count');
  if (!integer(s.tick, 0, MAX_COMMANDS) || !integer(s.score, 0, 14 * MAX_COMMANDS) || !integer(s.rng, 0, 0xffffffff)) fail('state counters');
  let state = newState(root.seed);
  const ids = new Set<string>();
  // Rebuild using the existing kernel rather than trusting supplied counters or RNG.
  for (const raw of s.applied) {
    const c = command(object(raw, ['id', 'units'], 'receipt'), 'receipt');
    if (ids.has(c.id)) fail('duplicate receipt');
    const out = apply(state, c);
    if (out.kind !== 'accepted') fail('receipt rejected by kernel');
    ids.add(c.id);
    state = out.state;
  }
  if (state.tick !== s.tick || state.score !== s.score || state.rng !== s.rng) fail('state does not match replay');
  const pending = root.pending.map((raw, i) => {
    const o = object(raw, ['id', 'units', 'sequence'], 'pending');
    const c = command(o, 'pending');
    if (ids.has(c.id) || o.sequence !== state.tick + i + 1) fail('duplicate or unordered pending command');
    ids.add(c.id);
    return Object.freeze({ ...c, sequence: o.sequence });
  });
  return Object.freeze({ version: 1, rules: 'g0-fixture-v1', seed: root.seed, state, pending: Object.freeze(pending) });
}
export function encodeSave(save: Save): string {
  return JSON.stringify(decodeSave(JSON.stringify(save)));
}
export function resume(save: Save) {
  let state = save.state;
  const events = [];
  for (const { id, units } of save.pending) {
    const out = apply(state, { id, units });
    if (out.kind !== 'accepted') fail('pending rejected by kernel');
    state = out.state;
    events.push(out.event);
  }
  const finished: Save = Object.freeze({ ...save, state, pending: Object.freeze([]) });
  return Object.freeze({ save: finished, events: Object.freeze(events) });
}

// Storage is an external adapter. CAS must compare and commit atomically.
// A false result or thrown error must leave the last committed entry intact.
export type Slot = Readonly<{ compareAndSwap(expectedRevision: number, text: string): boolean }>;
export function replace(slot: Slot, expectedRevision: number, text: string) {
  let encoded: string;
  try { encoded = encodeSave(decodeSave(text)); }
  catch { return 'invalid-save' as const; }
  if (!integer(expectedRevision, 0, Number.MAX_SAFE_INTEGER - 1)) return 'invalid-revision' as const;
  try { return slot.compareAndSwap(expectedRevision, encoded) ? 'committed' as const : 'stale' as const; }
  catch { return 'write-failed' as const; }
}
