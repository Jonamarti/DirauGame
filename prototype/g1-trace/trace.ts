// Diagnostic adapter for the existing toy LAB session, not a product trace schema.
import { createLabSession } from '../g1-lab/lab.js';
import type { LabResult } from '../g1-lab/lab.js';

type Action = Readonly<{ id: string; tick: number; sequence: number; units: number }>;
type Fixture = Readonly<{ version: number; id: string; rules: string; seed: number; ticks: number; initial: 'empty'; actions: readonly Action[]; assertions: readonly unknown[] }>;
type Command = Readonly<{ id: string; sequence: number; units: number; status: string }>;
type Contribution = Readonly<{ cause: string; acceptedIndex: number; delta: number }>;
type Tick = Readonly<{
  tick: number; phase: 'toy-command'; commands: readonly Command[];
  contributions: readonly Contribution[]; before: number; after: number;
  delta: number; rng: number; acceptedCount: number;
}>;
type Captured = Readonly<{ format: 1; status: 'captured'; fixture: Fixture; frames: readonly Tick[]; result: LabResult }>;
type Unavailable = Readonly<{ format: 1; status: 'unavailable'; result: LabResult }>;
type Diagnostic = Captured | Unavailable;

// The session has already validated the fixture. The adapter only observes it.
// A trace mismatch is a diagnostic failure, not a passing LAB result.
function requireTrace(condition: unknown, detail: string): asserts condition {
  if (!condition) throw new Error('Trace invariant: ' + detail);
}
export function capture(text: string): Diagnostic {
  const session = createLabSession(text);
  let frame = session.snapshot();
  if (!frame.state) {
    requireTrace(frame.result, 'missing terminal result');
    return { format: 1, status: 'unavailable', result: frame.result };
  }
  const fixture = JSON.parse(text) as Fixture;
  const actionById = new Map(fixture.actions.map(a => [a.id, a]));
  const frames: Tick[] = [];
  let previousScore = 0, previousRng = fixture.seed, receiptCount = 0, eventCount = 0;
  for (;;) {
    const state = frame.state, tick = frame.scheduleTick;
    requireTrace(state && tick === frames.length, 'publication order');
    const commands: Command[] = [], contributions: Contribution[] = [];
    requireTrace(frame.receipts.length >= receiptCount && frame.events.length >= eventCount, 'history shrank');
    const expected = fixture.actions.filter(a => a.tick === tick);
    const receipts = frame.receipts.slice(receiptCount);
    requireTrace(receipts.length === expected.length, 'missing or extra receipts');
    for (const [i, receipt] of receipts.entries()) {
      const action = actionById.get(receipt.id);
      requireTrace(action && action.id === expected[i]?.id && action.tick === tick && receipt.scheduleTick === tick && action.sequence === receipt.sequence, 'receipt origin or order');
      commands.push({ id: action.id, sequence: action.sequence, units: action.units, status: receipt.status });
      if (receipt.status === 'accepted') {
        const event = frame.events[eventCount];
        requireTrace(event && event.cause === receipt.id && event.tick === eventCount + 1, 'event origin or order');
        const applied = state.applied[eventCount];
        requireTrace(applied && applied.id === action.id && applied.units === action.units, 'accepted receipt mismatch');
        requireTrace(Number.isSafeInteger(event.delta), 'invalid delta');
        contributions.push({ cause: event.cause, acceptedIndex: event.tick, delta: event.delta });
        eventCount++;
      }
    }
    receiptCount = frame.receipts.length;
    requireTrace(eventCount === frame.events.length && eventCount === state.tick && eventCount === state.applied.length, 'unmatched events');
    requireTrace(contributions.length > 0 || state.rng === previousRng, 'RNG changed without acceptance');
    const delta = contributions.reduce((sum, c) => sum + c.delta, 0);
    requireTrace(Number.isSafeInteger(delta) && Number.isSafeInteger(state.score) && previousScore + delta === state.score, 'score does not reconcile');
    frames.push({ tick, phase: 'toy-command', commands, contributions, before: previousScore, after: state.score, delta, rng: state.rng, acceptedCount: state.tick });
    previousScore = state.score; previousRng = state.rng;
    if (frame.result) return { format: 1, status: 'captured', fixture, frames, result: frame.result };
    frame = session.step();
  }
}

// Canonical JSON: object insertion order does not matter; array order does.
function canonical(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonical);
  if (value !== null && typeof value === 'object') {
    const obj = value as Record<string, unknown>;
    return Object.fromEntries(Object.keys(obj).sort().map(key => [key, canonical(obj[key])]));
  }
  return value;
}
const stable = (value: unknown) => JSON.stringify(canonical(value));
export function exportDiagnostic(text: string): string { return stable(capture(text)); }

// Never trust the supplied trace: regenerate it from its embedded fixture.
export function verifyExport(text: string): boolean {
  try {
    if (typeof text !== 'string' || text.length > 2_000_000) return false;
    const report = JSON.parse(text);
    if (report?.format !== 1 || report.status !== 'captured') return false;
    const regenerated = capture(JSON.stringify(report.fixture));
    return regenerated.status === 'captured' && stable(regenerated) === stable(report);
  } catch { return false; }
}

// First differing publication, then field order. Return the actual field values.
// An assertion may stop a run early; no claim about its unobserved suffix.
const fields = ['commands', 'contributions', 'before', 'after', 'delta', 'rng', 'acceptedCount'] as const;
export function compareFixtures(leftText: string, rightText: string) {
  const left = capture(leftText), right = capture(rightText);
  const outcomes = { left: left.result.status, right: right.result.status };
  if (left.status !== 'captured' || right.status !== 'captured') return { status: 'unavailable' as const, outcomes };
  const shared = Math.min(left.frames.length, right.frames.length);
  for (let i = 0; i < shared; i++) {
    const a = left.frames[i]!, b = right.frames[i]!;
    for (const field of fields) if (stable(a[field]) !== stable(b[field])) {
      return { status: 'divergent' as const, tick: a.tick, phase: a.phase, field, left: a[field], right: b[field], outcomes };
    }
  }
  if (left.result.status !== 'passed' || right.result.status !== 'passed') {
    return { status: 'incomplete' as const, lastCommonTick: shared - 1, outcomes };
  }
  if (left.frames.length !== right.frames.length) {
    return { status: 'different_duration' as const, firstUnsharedTick: shared, outcomes };
  }
  return { status: 'same_trace' as const, ticksCompared: shared, outcomes };
}
