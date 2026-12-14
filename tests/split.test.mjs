import { test } from 'node:test';
import assert from 'node:assert/strict';
import { redistribute, basisPoints, defaultPercentages, difference, equalShares, parseShare, percentageShares } from '../src/services/split.ts';

test('Reparte centavos y conserva el total para 2 a 15 personas', () => {
  assert.deepEqual(equalShares(10000, 3), [3334, 3333, 3333]);
  for (let count = 2; count <= 15; count++) {
    for (const total of [count, count + 1, 80000, 99999999999]) {
      const amounts = equalShares(total, count);
      assert.equal(amounts.length, count);
      assert.equal(difference(total, amounts), 0);
      assert.ok(Math.max(...amounts) - Math.min(...amounts) <= 1);
    }
  }
});
test('Rechaza divisiones imposibles y cantidades mal formadas', () => {
  for (const args of [[1, 2], [500, 1], [500, 16], [500, 101], [100, 2.1]]) assert.deepEqual(equalShares(...args), []);
  for (const text of ['', '-1', '1.001', '1000000000', 'abc', '2,2.1']) assert.equal(parseShare(text), 0);
});
test('Detecta faltantes y excesos en reparto personalizado', () => {
  const total = parseShare('800');
  assert.equal(difference(total, ['200', '250,00', '350.00'].map(parseShare)), 0);
  assert.equal(difference(total, [20000, 25000, 34999]), 1);
  assert.equal(difference(total, [20000, 25000, 35001]), -1);
});

test('Porcentajes en centésimas y desempate por posición',()=>{
  assert.deepEqual(percentageShares(2000,[7500,2500]),[1500,500]);
  assert.deepEqual(percentageShares(1001,[5000,5000]),[501,500]);
  assert.deepEqual(percentageShares(1001,[2500,2500,5000]),[250,250,501]);
  assert.deepEqual(percentageShares(10000,[3333,3333,3334]),[3333,3333,3334]);
  assert.equal(basisPoints('33,33'),3333);
  assert.equal(basisPoints('33.33'),3333);
  for(const value of ['','-1','0','25.123','1e1'])assert.equal(basisPoints(value),0);
  for(const pair of [[0,10000],[5000,4999],[5000,5001],[1,9999],[-10,10010],[44.5,9955.5]])
    assert.deepEqual(percentageShares(100,pair),[]);
  assert.deepEqual(percentageShares(10000,Array(16).fill(625)),[]);
  assert.deepEqual(percentageShares(1,[5000,5000]),[]);
});
test('De 2 a 15, los centavos y los puntos base siempre cuadran',()=>{
  for(let n=2;n<=15;n++){
    const points=defaultPercentages(n).map(basisPoints);
    assert.equal(difference(10000,points),0);
    for(const total of [10000,99999999999,10001+n*37]){
      const parts=percentageShares(total,points);
      assert.equal(parts.length,n);
      assert.equal(difference(total,parts),0);
      assert.ok(parts.every(x=>Number.isSafeInteger(x)&&x>0));
    }
  }
});

test('ajuste equitativo al editar una sola persona y conservación de centésimas',()=>{
  assert.deepEqual(redistribute(['50','50'],1,'75'),['25','75']);
  assert.deepEqual(redistribute(['40','30','30'],0,'33,33'),['33,33','33.34','33.33']);
  for(let count=2;count<=15;count++){
    const result=redistribute(defaultPercentages(count),count-1,'51.01').map(basisPoints);
    assert.equal(result.at(-1),5101);
    assert.equal(difference(10000,result),0);
    assert.ok(Math.max(...result.slice(0,-1))-Math.min(...result.slice(0,-1))<=1);
  }
});
