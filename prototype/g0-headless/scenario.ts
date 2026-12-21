import { apply, newState, query } from './kernel.js';

export function runFixture(seed = 42) {
  let state = newState(seed);
  const events = [];
  const statuses = [];
  for (const command of [
    { id: 'one', units: 2 },
    { id: 'bad', units: 0 },
    { id: 'one', units: 2 },
    { id: 'two', units: 4 },
  ]) {
    const out = apply(state, command);
    state = out.state;
    statuses.push(out.kind);
    if (out.kind === 'accepted') events.push(out.event);
  }
  return { view: query(state), statuses, events };
}
