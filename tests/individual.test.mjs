import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseTicket, visibleQr, mergeTicket, simulated} from '../src/services/individual.ts';
const now=Date.now();
const sample=simulated('local',18000,'Café',now);
test('práctica sin contenido bancario y vencimiento',()=>{
  assert.match(sample.imagen,/SIMULACION/);
  assert.ok(visibleQr(sample,now));
  assert.ok(!visibleQr(sample,now+600000));
});
test('una respuesta anterior no reactiva el QR',()=>{
  const paid=mergeTicket(sample,{...sample,estado:'confirmada'});
  assert.equal(paid.imagen,null);
  assert.equal(mergeTicket(paid,sample).estado,'confirmada');
  assert.equal(mergeTicket(sample,{...sample,id:'otro'}),sample);
  assert.ok(!visibleQr(mergeTicket({...sample,actividad:true},sample),now));
});
test('se usa vigencia del servidor y se rechazan cruces de identidad o entorno',()=>{
  const state={...sample,vence:'2026-12-12T10:05:00Z',ahora:'2026-12-12T10:00:00Z'};
  assert.equal(parseTicket(state,'local',false,now).deadline,now+300000);
  assert.throws(()=>parseTicket(state,'ajeno',false,now));
  assert.throws(()=>parseTicket(state,'local',true,now));
});
