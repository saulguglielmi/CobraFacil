import { test } from 'node:test';
import assert from 'node:assert/strict';
import { difference, equalShares, parseShare } from '../src/services/split.ts';

test('Reparte centavos y conserva el total para 2 a 100 personas', () => {
  assert.deepEqual(equalShares(10000, 3), [3334, 3333, 3333]);
  for (let count = 2; count <= 100; count++) {
    for (const total of [count, count + 1, 80000, 99999999999]) {
      const amounts = equalShares(total, count);
      assert.equal(amounts.length, count);
      assert.equal(difference(total, amounts), 0);
      assert.ok(Math.max(...amounts) - Math.min(...amounts) <= 1);
    }
  }
});
test('Rechaza divisiones imposibles y cantidades mal formadas', () => {
  for (const args of [[1, 2], [500, 1], [500, 101], [100, 2.1]]) assert.deepEqual(equalShares(...args), []);
  for (const text of ['', '-1', '1.001', '1000000000', 'abc', '2,2.1']) assert.equal(parseShare(text), 0);
});
test('Detecta faltantes y excesos en reparto personalizado', () => {
  const total = parseShare('800');
  assert.equal(difference(total, ['200', '250,00', '350.00'].map(parseShare)), 0);
  assert.equal(difference(total, [20000, 25000, 34999]), 1);
  assert.equal(difference(total, [20000, 25000, 35001]), -1);
});
