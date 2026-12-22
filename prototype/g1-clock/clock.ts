// Isolated calendar oracle for #34. Not the production clock contract.
export type Clock = Readonly<{ date: string; tick: number }>;
export type ClosedMonth = Readonly<{ period: string; tick: number }>;
export type Advance = Readonly<{ clock: Clock; closed: readonly ClosedMonth[] }>;

// A safety bound for this test bench only; not a gameplay rule.
const MAX_BENCH_WEEKS = 520;

function monthLength(year: number, month: number): number {
  if (month === 2) return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0) ? 29 : 28;
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}

function parseDate(date: string): { year: number; month: number; day: number } {
  if (typeof date !== 'string' || date.length !== 10 || !/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new RangeError('Invalid civil date');
  const year = Number(date.slice(0, 4)), month = Number(date.slice(5, 7)), day = Number(date.slice(8, 10));
  if (year < 1 || month < 1 || month > 12 || day < 1 || day > monthLength(year, month)) throw new RangeError('Invalid civil date');
  return { year, month, day };
}

function periodOf(year: number, month: number): string {
  return String(year).padStart(4, '0') + '-' + String(month).padStart(2, '0');
}

export function initialClock(date: string): Clock {
  parseDate(date);
  return Object.freeze({ date, tick: 0 });
}

// Each week is exactly seven civil days. Closing a month means crossing its
// final day, never "four weeks elapsed". The event belongs to the new tick.
export function advanceWeeks(clock: Clock, weeks: number): Advance {
  let { year, month, day } = parseDate(clock.date);
  if (!Number.isSafeInteger(clock.tick) || clock.tick < 0) throw new RangeError('Invalid tick');
  if (!Number.isSafeInteger(weeks) || weeks < 0 || weeks > MAX_BENCH_WEEKS || !Number.isSafeInteger(clock.tick + weeks)) throw new RangeError('Invalid bench advance');
  const closed: ClosedMonth[] = [];
  for (let offset = 1; offset <= weeks; offset++) {
    day += 7;
    const days = monthLength(year, month);
    if (day > days) {
      closed.push(Object.freeze({ period: periodOf(year, month), tick: clock.tick + offset }));
      day -= days;
      if (++month === 13) { month = 1; year++; }
      if (year > 9999) throw new RangeError('Civil date outside test range');
    }
  }
  return Object.freeze({
    clock: Object.freeze({ date: periodOf(year, month) + '-' + String(day).padStart(2, '0'), tick: clock.tick + weeks }),
    closed: Object.freeze(closed),
  });
}
