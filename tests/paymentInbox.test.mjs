import test from 'node:test';
import assert from 'node:assert/strict';
import {createInbox} from '../src/services/paymentInbox.ts';

const demo = {id: 'pago1', solicitud_id: 'sol1', importe_centavos: 1, registrado_en: '2026-12-12T17:03:33Z'};

test('Al reabrir la app después de pagar, el aviso sigue pendiente hasta cerrarlo', () => {
  const first = createInbox(null);
  assert.equal(first.receive([demo]).receipt, demo);
  const reopened = createInbox(null);
  assert.equal(reopened.receive([demo]).receipt, demo);
  const dismissed = reopened.dismiss(demo.id);
  const next = createInbox(dismissed.stored).receive([demo]);
  assert.equal(next.receipt, undefined);
  assert.ok(next.confirmed.has(demo.solicitud_id));
});

test('Realtime y la recuperación simultánea no duplican avisos ni pierden el siguiente', () => {
  const inbox = createInbox(null);
  const other = {...demo, id: 'pago2', solicitud_id: 'sol2'};
  inbox.receive([demo]);
  assert.equal(inbox.receive([demo, other]).receipt, demo);
  assert.equal(inbox.dismiss(demo.id).receipt, other);
  assert.equal(inbox.dismiss(other.id).receipt, undefined);
  assert.equal(inbox.receive([other, demo]).receipt, undefined);
});
