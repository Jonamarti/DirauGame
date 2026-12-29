// Provisional campaign units: whole goods per adult, hours per leg.
export const PORTER_CAPACITY = 5;
export const travelHours = effort => 6 + Math.ceil(effort / 3);
export const portersNeeded = quantity => Math.ceil(quantity / PORTER_CAPACITY);

export function returnLeg({ from, to, start, due, path, people, good, quantity }) {
  // Keep the original route identity even when several goods travel together.
  return {
    from, to, start: due, due: due + (due - start), path: path.toReversed(),
    people, cargoGood: good, quantity,
  };
}
