import test from 'node:test';
import assert from 'node:assert/strict';
import { validateProfile } from '../src/services/profile.ts';

test('Nombre y giro son obligatorios, la CLABE puede quedar pendiente', () => {
  assert.ok(validateProfile('  ', 'Venta', ''));
  assert.ok(validateProfile('Local', ' ', ''));
  assert.equal(validateProfile('Local', 'Venta', ''), '');
});

test('Valida longitud, ceros iniciales y dígito verificador', () => {
  const check = value => validateProfile('Local', 'Venta', value);
  assert.equal(check('032180000118359719'), '');
  for (const value of ['000000000000000000', '1234', '032180000118359710', '03218000011835971x']) {
    assert.ok(check(value));
  }
});
