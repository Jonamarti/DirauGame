// Proleptic Gregorian calendar. No timezone or host clock in the simulation.
export function civilTime(year,period,offset){
  const leap=year%4===0&&(year%100!==0||year%400===0);
  const days=[31,leap?29:28,31,30,31,30,31,31,30,31,30,31][period-1];
  if(!days||!Number.isInteger(offset)||offset<0||offset>=days*24)throw Error('Fecha inválida');
  return {year,period,days,day:1+Math.floor(offset/24),hour:offset%24,remaining:days*24-offset};
}

export function checkHours(n){
  if(!Number.isInteger(n)||n<1||n>744)throw Error('Avance fuera de rango (1–744 horas)');
}
