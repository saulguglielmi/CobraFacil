import test from 'node:test';
import assert from 'node:assert/strict';
import {phrase,freshPayment} from '../src/services/feedbackPolicy.ts';

test('voz distingue práctica, demo, singular y centavos sin leer símbolos',()=>{
  assert.equal(phrase(18000,'practice',true),'Pago simulado de 180 pesos.');
  assert.equal(phrase(101,'real',true),'Pago recibido de un peso con un centavo.');
  assert.equal(phrase(1,'demo',true),'Pago de demostración de un centavo.');
  assert.equal(phrase(125050,'real',true),'Pago recibido de 1250 pesos con 50 centavos.');
  assert.equal(phrase(125050,'real',false),'Pago recibido.');
});
test('no repetir ni sonar por el historial',()=>{
  const now=Date.now(), at=new Date(now).toISOString(),seen=[];
  for(const id of ['a','a','b','c','b'])if(freshPayment(id,at,seen,now))seen.push(id);
  assert.deepEqual(seen,['a','b','c']);
  assert.equal(freshPayment('d',at,seen,now+60000),false);
  assert.equal(freshPayment('e','',seen,now),false);
});
