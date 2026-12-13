export function publicEndpoint(value: string, originOnly = false) {
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    return url.protocol === 'https:' && !url.username && !url.password &&
      !url.hash && !url.search && (!originOnly || url.pathname === '/') &&
      host.includes('.') && !host.endsWith('.local') &&
      !/^(127|10|0|192\.168|169\.254|172\.(1[6-9]|2\d|3[01]))\./.test(host);
  } catch {
    return false;
  }
}

export function accessMode(url: string, key: string) {
  if (!url && !key) return 'local';
  if (!publicEndpoint(url, true) || !key.startsWith('sb_publishable_')) return 'invalid';
  return 'connected';
}

export function shopScreen(shops: {es_demo: boolean}[]) {
  if (!shops.length) return 'edit';
  return shops.length === 1 && !shops[0].es_demo ? 'charge' : 'choose';
}

// Limit access requests only. Never automatically retry a write or a payment.
export async function accessFetch(input: Parameters<typeof fetch>[0], init?: RequestInit) {
  const url = typeof input === 'string' ? input : 'url' in input ? input.url : input.href;
  if (!/\/(auth\/v1\/|rest\/v1\/comercios(?:\?|$))/.test(url)) return fetch(input, init);
  const controller = new AbortController();
  const cancel = () => controller.abort();
  const signal = init?.signal;
  if (signal?.aborted) cancel();
  signal?.addEventListener('abort', cancel);
  const timer = setTimeout(cancel, 15000);
  try {
    return await fetch(input, {...init, signal: controller.signal});
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', cancel);
  }
}
