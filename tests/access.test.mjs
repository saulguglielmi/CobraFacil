import test from 'node:test';
import assert from 'node:assert/strict';
import { createClient } from '@supabase/supabase-js';
import { accessMode, publicEndpoint, shopScreen, accessFetch } from '../src/services/access.ts';

const url = 'https://example.supabase.co';
const key = 'sb_publishable_test';

test('distingue práctica, configuración incompleta y proyecto remoto', () => {
  assert.equal(accessMode('', ''), 'local');
  assert.equal(accessMode(url, key), 'connected');
  for (const value of ['', 'http://localhost:8081', 'https://192.168.0.2', 'https://127.0.0.1', url + '/rest']) {
    assert.equal(accessMode(value, key), 'invalid');
  }
  assert.equal(accessMode(url, ''), 'invalid');
  assert.equal(accessMode(url, 'sb_secret_example'), 'invalid');
  assert.equal(publicEndpoint('https://example.org/confirmado'), true);
  assert.equal(publicEndpoint('https://user:password@example.org'), false);
});

test('primer negocio, selección explícita de demo y cambio entre negocios', () => {
  const real = {es_demo: false}, demo = {es_demo: true};
  assert.equal(shopScreen([]), 'edit');
  assert.equal(shopScreen([real]), 'charge');
  assert.equal(shopScreen([demo]), 'choose');
  assert.equal(shopScreen([real, demo]), 'choose');
});

test('una consulta de acceso cancelada no se reenvía', async t => {
  const spy = t.mock.method(globalThis, 'fetch', async (_, init) => {
    assert.equal(init.signal.aborted, true);
    throw new Error('abortada');
  });
  await assert.rejects(accessFetch(url + '/rest/v1/comercios?select=id',
    {signal: AbortSignal.abort()}), /abortada/);
  assert.equal(spy.mock.callCount(), 1);
});

test('Supabase con transporte simulado conserva sesión, renueva y cierra antes de cambiar de usuario', async () => {
  const storage = new Map();
  const adapter = {
    getItem: k => storage.get(k) ?? null,
    setItem: (k, v) => { storage.set(k, v); },
    removeItem: k => { storage.delete(k); },
  };
  let refreshes = 0;
  const mock = async (address, init) => {
    const endpoint = new URL(address);
    const body = JSON.parse(init.body || '{}');
    const id = body.email || body.refresh_token;
    if (endpoint.pathname.endsWith('/signup')) return Response.json({id});
    if (endpoint.pathname.endsWith('/logout')) return new Response(null, {status: 204});
    if (!endpoint.pathname.endsWith('/token')) throw Error('Ruta inesperada');
    if (endpoint.searchParams.get('grant_type') === 'refresh_token') refreshes++;
    return Response.json({access_token: 'test-token', refresh_token: id,
      token_type: 'bearer', expires_in: 3600, user: {id}});
  };
  const open = () => createClient(url, key, {
    auth: {storage: adapter, persistSession: true, autoRefreshToken: false, detectSessionInUrl: false},
    global: {fetch: mock},
  }).auth;
  for (const email of ['a@example.org', 'b@example.org']) {
    const auth = open();
    assert.equal((await auth.getSession()).data.session, null);
    const credentials = {email, password: 'fixture-only'};
    const registration = await auth.signUp(credentials);
    assert.equal(registration.error, null);
    assert.equal(registration.data.session, null);
    const login = await auth.signInWithPassword(credentials);
    assert.equal(login.error, null);
    assert.equal(login.data.session.user.id, email);
    assert.equal((await open().getSession()).data.session.user.id, email);
    const entry = [...storage.entries()].find(([k]) => k.endsWith('-auth-token'));
    storage.set(entry[0], JSON.stringify({...JSON.parse(entry[1]), expires_at: 1}));
    const restarted = open();
    assert.equal((await restarted.getSession()).data.session.user.id, email);
    assert.equal((await restarted.signOut({scope: 'local'})).error, null);
    assert.equal((await open().getSession()).data.session, null);
  }
  assert.equal(refreshes, 2);
});
