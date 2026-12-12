export function equalShares(total: number, count: number) {
  if (!Number.isSafeInteger(total) || !Number.isInteger(count) || count < 2 || count > 100 || total < count) {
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
