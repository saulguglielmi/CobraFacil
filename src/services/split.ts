export const maxPeople = 15;

export function equalShares(total: number, count: number) {
  if (!Number.isSafeInteger(total) || !Number.isInteger(count) || count < 2 || count > maxPeople || total < count) {
    return [];
  }
  const base = Math.floor(total / count);
  return Array.from({ length: count }, (_, i) => base + (i < total % count ? 1 : 0));
}

export function parseShare(value: string) {
  if (!/^\d{1,9}([.,]\d{0,2})?$/.test(value)) return 0;
  const [whole, fraction = ''] = value.split(/[.,]/);
  return Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
}

export function difference(total: number, shares: number[]) {
  return total - shares.reduce((sum, part) => sum + part, 0);
}

export function basisPoints(value: string) {
  if (!/^\d{1,3}([.,]\d{1,2})?$/.test(value)) return 0;
  return parseShare(value);
}

export function percent(points: number) {
  return String(Math.floor(points / 100)) +
    (points % 100 ? '.' + String(points % 100).padStart(2, '0').replace(/0$/, '') : '');
}

export function defaultPercentages(count: number) {
  return equalShares(10000, count).map(percent);
}

export function percentageShares(total: number, points: number[]) {
  if (!Number.isSafeInteger(total) || total < 1 || total > 99999999999 ||
      points.length < 2 || points.length > maxPeople ||
      points.some(n => !Number.isInteger(n) || n <= 0 || n > 10000) ||
      difference(10000, points) !== 0) return [];
  // Maximum product is below 10^15, within JS safe integers.
  const products = points.map(p => total * p);
  const shares = products.map(n => Math.floor(n / 10000));
  const order = products.map((_, i) => i)
    .sort((a, b) => products[b] % 10000 - products[a] % 10000 || a - b);
  const extra = difference(total, shares);
  for (let i = 0; i < extra; i++) shares[order[i]]++;
  return shares.includes(0) ? [] : shares;
}

export function redistribute(values:string[],index:number,value:string) {
  const points=basisPoints(value);
  const others=values.length-1;
  const rest=10000-points;
  if(!points||rest<others)return values.map((old,i)=>i===index?value:old);
  let remainder=rest%others;
  return values.map((_,i)=>i===index?value:percent(Math.floor(rest/others)+(remainder-- > 0?1:0)));
}
