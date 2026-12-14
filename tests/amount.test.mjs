import assert from 'node:assert/strict';
import test from 'node:test';
import { addPesos, enterKey, toCents, displayAmount } from '../src/services/amount.ts';

const type = keys => [...keys].reduce(enterKey, '');

test('Captura en pesos y centavos', () => {
  assert.equal(toCents(''), 0);
  assert.equal(toCents(type('00012.3')), 1230);
  assert.equal(toCents(type('.01')), 1);
  assert.equal(type('99999.99'),'99999.');
  assert.equal(type('99998.99'),'99998.99');
  assert.equal(type('1..239'), '1.23');
  assert.equal(type('1234567890'), '12345');
});

test('Corrección y formato', () => {
  assert.equal(enterKey('1.2', 'Borrar'), '1.');
  assert.equal(enterKey('', 'Borrar'), '');
  assert.equal(displayAmount('1.'), '$1.');
  assert.equal(displayAmount('1234.5', true), '$1,234.50');
});

test('Los cuatro botones suman pesos y conservan los centavos', () => {
  assert.equal(addPesos('', 20), '20');
  assert.equal([20, 50, 100, 200].reduce(addPesos, '10.05'), '380.05');
  assert.equal(addPesos('999999999.99', 20), '999999999.99');
});
