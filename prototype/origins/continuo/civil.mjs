// Proleptic Gregorian dates in UTC, independent of host time and time zone.
const epoch = Date.parse('0001-01-01T00:00:00Z');
export function civil(hour) {
  if (!Number.isSafeInteger(hour) || hour < 0 || hour > 24_000_000) throw Error('Fecha inválida.');
  const d = new Date(epoch + hour * 3600000);
  return {year:d.getUTCFullYear(),month:d.getUTCMonth()+1,day:d.getUTCDate(),hour:d.getUTCHours()};
}
const two = n => String(n).padStart(2,'0');
export function dateLabel(hour) {
  const d = civil(hour);
  return two(d.hour)+':00 · '+two(d.day)+'/'+two(d.month)+'/'+d.year;
}
