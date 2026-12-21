// Validation fixture only: these are not DIRAU domain or save contracts.
type Command = Readonly<{ id: string; units: number }>;
type State = Readonly<{ tick: number; score: number; rng: number; applied: readonly Command[] }>;
type Event = Readonly<{ tick: number; cause: string; delta: number }>;
type Outcome = Readonly<
  { kind: 'accepted'; state: State; event: Event } |
  { kind: 'duplicate' | 'rejected'; state: State }
>;

export function newState(seed: number): State {
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffff_ffff) {
    throw new RangeError('Bad fixture seed');
  }
  return Object.freeze({ tick: 0, score: 0, rng: seed, applied: Object.freeze([]) });
}

export function query(state: State) {
  return Object.freeze({ tick: state.tick, score: state.score });
}

export function apply(state: State, command: Command): Outcome {
  const { id, units } = command;
  if (!/^[a-z0-9-]{1,32}$/.test(id) || !Number.isInteger(units) || units < 1 || units > 10) {
    return { kind: 'rejected', state };
  }
  const done = state.applied.find(previous => previous.id === id);
  if (done) return { kind: done.units === units ? 'duplicate' : 'rejected', state };
  const rng = (Math.imul(state.rng, 1664525) + 1013904223) >>> 0;
  const delta = units + rng % 5;
  const tick = state.tick + 1;
  const next = Object.freeze({
    tick, score: state.score + delta, rng,
    applied: Object.freeze([...state.applied, Object.freeze({ id, units })]),
  });
  return { kind: 'accepted', state: next, event: Object.freeze({ tick, cause: id, delta }) };
}
