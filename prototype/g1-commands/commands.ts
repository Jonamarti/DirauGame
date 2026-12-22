// Isolated command/event acceptance bench for #35; not a product contract.
type Payload = Readonly<{ delta: number; expectedScore: number }>;
type Command = Readonly<{ id: string; actor: string; tick: number; sequence: number; payload: Payload }>;
type Event = Readonly<{ cause: string; tick: number; sequence: number; phase: 'commands'; entityId: 'state-a'; before: number; after: number }>;
export type Snapshot = Readonly<{ tick: number; score: number; rngCounter: number; applied: readonly Command[]; events: readonly Event[] }>;
type Reason = 'invalid' | 'conflict' | 'wrong-tick' | 'unauthorized' | 'out-of-order' | 'precondition' | 'limit';
type Outcome = Readonly<{ kind: 'accepted'; state: Snapshot; event: Event } | { kind: 'duplicate'; state: Snapshot } | { kind: 'rejected'; state: Snapshot; reason: Reason }>;

function object(value: unknown, keys: readonly string[]): Record<string, unknown> | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return;
  const record = value as Record<string, unknown>;
  if (Object.keys(record).length !== keys.length || keys.some(k => !Object.hasOwn(record, k))) return;
  return record;
}
function id(value: unknown): value is string {
  return typeof value === 'string' && value.length <= 64 && /^[a-z][a-z0-9-]*$/.test(value) && !/\s/.test(value);
}
function integer(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && !Object.is(value, -0) && value >= min && value <= max;
}
function parse(raw: unknown): Command | undefined {
  const c = object(raw, ['id', 'actor', 'tick', 'sequence', 'payload']);
  if (!c || !id(c.id) || !id(c.actor) || !integer(c.tick, 0, Number.MAX_SAFE_INTEGER) || !integer(c.sequence, 0, Number.MAX_SAFE_INTEGER)) return;
  const p = object(c.payload, ['delta', 'expectedScore']);
  if (!p || !integer(p.delta, -10, 10) || p.delta === 0 || !integer(p.expectedScore, 0, 100)) return;
  return Object.freeze({ id: c.id, actor: c.actor, tick: c.tick, sequence: c.sequence, payload: Object.freeze({ delta: p.delta, expectedScore: p.expectedScore }) });
}
const same = (a: Command, b: Command) => JSON.stringify(a) === JSON.stringify(b);

export function initialSnapshot(): Snapshot {
  return Object.freeze({ tick: 7, score: 50, rngCounter: 0, applied: Object.freeze([]), events: Object.freeze([]) });
}
function rejected(state: Snapshot, reason: Reason): Outcome { return { kind: 'rejected', state, reason }; }

export function dispatch(state: Snapshot, raw: unknown): Outcome {
  const command = parse(raw);
  if (!command) return rejected(state, 'invalid');
  const previous = state.applied.find(c => c.id === command.id);
  if (previous) return same(previous, command) ? { kind: 'duplicate', state } : rejected(state, 'conflict');
  if (command.tick !== state.tick) return rejected(state, 'wrong-tick');
  if (command.actor !== 'government-a') return rejected(state, 'unauthorized');
  const last = state.applied.at(-1);
  if (last && command.sequence <= last.sequence) return rejected(state, 'out-of-order');
  if (command.payload.expectedScore !== state.score) return rejected(state, 'precondition');
  const after = state.score + command.payload.delta;
  if (!integer(after, 0, 100) || !Number.isSafeInteger(state.rngCounter + 1)) return rejected(state, 'limit');
  const event: Event = Object.freeze({ cause: command.id, tick: command.tick, sequence: command.sequence, phase: 'commands', entityId: 'state-a', before: state.score, after });
  const next: Snapshot = Object.freeze({ ...state, score: after, rngCounter: state.rngCounter + 1, applied: Object.freeze([...state.applied, command]), events: Object.freeze([...state.events, event]) });
  return { kind: 'accepted', state: next, event };
}

// One fixed tick only. Preflight rejects malformed or ambiguous batches in full.
// Once ordered, each valid envelope is dispatched independently, not atomically.
export function dispatchBatch(state: Snapshot, inputs: readonly unknown[]) {
  const commands: Command[] = [];
  for (const raw of inputs) {
    const c = parse(raw);
    if (!c || c.tick !== state.tick) return { kind: 'invalid-batch' as const, state };
    commands.push(c);
  }
  commands.sort((a, b) => a.sequence - b.sequence);
  for (let i = 1; i < commands.length; i++) {
    const a = commands[i - 1]!, b = commands[i]!;
    if (a.sequence === b.sequence && !same(a, b)) return { kind: 'invalid-batch' as const, state };
  }
  const outcomes: Outcome[] = [];
  let next = state;
  for (const command of commands) {
    const out = dispatch(next, command);
    outcomes.push(out);
    next = out.state;
  }
  return { kind: 'completed' as const, state: next, outcomes };
}
