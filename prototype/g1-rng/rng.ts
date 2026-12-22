// Isolated RNG/replay bench for #36; not the production algorithm or contract.
const STEP = 0x6d2b79f5;
const SPACE = 2 ** 32;
const ALGORITHM = 'mulberry32-v1' as const;
export type Rng = Readonly<{ algorithm: typeof ALGORITHM; seed: number; word: number; draws: number }>;

function record(value: unknown, keys: readonly string[]): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new RangeError('Expected object');
  const obj = value as Record<string, unknown>;
  if (Object.keys(obj).length !== keys.length || keys.some(k => !Object.hasOwn(obj, k))) throw new RangeError('Unexpected fields');
  return obj;
}
function integer(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && !Object.is(value, -0) && value >= min && value <= max;
}
function uint32(value: unknown): value is number { return integer(value, 0, SPACE - 1); }

export function restoreRng(raw: unknown): Rng {
  const s = record(raw, ['algorithm', 'seed', 'word', 'draws']);
  if (s.algorithm !== ALGORITHM || !uint32(s.seed) || !uint32(s.word) || !integer(s.draws, 0, Number.MAX_SAFE_INTEGER)) throw new RangeError('Invalid RNG snapshot');
  // Check the state recurrence modulo 2^32, not a checksum or security guarantee.
  if (((s.seed + Math.imul(s.draws >>> 0, STEP)) >>> 0) !== s.word) throw new RangeError('Inconsistent RNG state');
  return Object.freeze({ algorithm: ALGORITHM, seed: s.seed, word: s.word, draws: s.draws });
}
export function createRng(seed: unknown): Rng {
  return restoreRng({ algorithm: ALGORITHM, seed, word: seed, draws: 0 });
}
export function nextUint32(raw: Rng) {
  const state = restoreRng(raw);
  if (state.draws === Number.MAX_SAFE_INTEGER) throw new RangeError('RNG counter exhausted');
  const word = (state.word + STEP) >>> 0;
  let t = Math.imul(word ^ (word >>> 15), word | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  const value = (t ^ (t >>> 14)) >>> 0;
  return Object.freeze({ value, rng: Object.freeze({ ...state, word, draws: state.draws + 1 }) });
}

// Rejection sampling avoids the additional modulo bias of direct word % bound.
// This does not certify the statistical quality of the candidate generator.
export function drawBelow(raw: Rng, bound: number) {
  if (!integer(bound, 1, SPACE)) throw new RangeError('Invalid exclusive bound');
  const limit = Math.floor(SPACE / bound) * bound;
  let rng = raw;
  for (;;) {
    const next = nextUint32(rng);
    rng = next.rng;
    if (next.value < limit) return Object.freeze({ value: next.value % bound, rng });
  }
}

type Action = Readonly<{ id: string; tick: number; sequence: number; bound: number }>;
type Sample = Readonly<{ cause: string; tick: number; sequence: number; value: number; draws: number }>;

// Input is an already accepted, canonically ordered log, not raw player commands.
// Caps are specific to this bench. Empty ticks consume no random values here.
export function replay(raw: unknown) {
  const input = record(raw, ['version', 'seed', 'ticks', 'actions']);
  if (input.version !== 1 || !uint32(input.seed) || !integer(input.ticks, 0, 520) || !Array.isArray(input.actions) || input.actions.length > 1024) throw new RangeError('Invalid replay envelope');
  const actions: Action[] = [];
  const ids = new Set<string>();
  for (const rawAction of input.actions) {
    const a = record(rawAction, ['id', 'tick', 'sequence', 'bound']);
    if (typeof a.id !== 'string' || a.id.length > 64 || !/^[a-z][a-z0-9-]*$/.test(a.id) || /\s/.test(a.id) || !integer(a.tick, 1, input.ticks) || !integer(a.sequence, 0, Number.MAX_SAFE_INTEGER) || !integer(a.bound, 1, SPACE)) throw new RangeError('Invalid replay action');
    const last = actions.at(-1);
    if (ids.has(a.id) || (last && (a.tick < last.tick || (a.tick === last.tick && a.sequence <= last.sequence)))) throw new RangeError('Duplicate or unordered replay action');
    ids.add(a.id);
    actions.push({ id: a.id, tick: a.tick, sequence: a.sequence, bound: a.bound });
  }
  let rng = createRng(input.seed);
  const trace: Sample[] = [];
  for (const action of actions) {
    const result = drawBelow(rng, action.bound);
    rng = result.rng;
    trace.push(Object.freeze({ cause: action.id, tick: action.tick, sequence: action.sequence, value: result.value, draws: rng.draws }));
  }
  return Object.freeze({ version: 1 as const, tick: input.ticks, rng, trace: Object.freeze(trace) });
}
