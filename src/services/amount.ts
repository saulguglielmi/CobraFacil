export const maxCents=9_999_900;
export function enterKey(input: string, key: string): string {
  if (key === 'Borrar') return input.slice(0, -1);
  if (key === '.') return input.includes('.') ? input : (input || '0') + '.';
  if (!/^[0-9]$/.test(key)) return input;
  const [whole, fraction] = input.split('.');
  if (fraction !== undefined ? fraction.length >= 2 : whole.length >= 9) return input;
  const next=input === '0' ? key : input + key;
  return toCents(next)>maxCents?input:next;
}

export function toCents(input: string): number {
  const [whole, fraction = ''] = input.split('.');
  return Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
}

export function displayAmount(input: string, review = false): string {
  const [whole, fraction] = input.split('.');
  const pesos = (whole || '0').replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const decimals = review ? (fraction || '').padEnd(2, '0') : fraction;
  return '$' + pesos + (decimals === undefined ? '' : '.' + decimals);
}

export function addPesos(input: string, pesos: number): string {
  const [whole, fraction] = input.split('.');
  const sum = Number(whole) + pesos;
  if (sum*100+Number((fraction||'').padEnd(2,'0'))>maxCents) return input;
  return fraction === undefined ? String(sum) : sum + '.' + fraction;
}
