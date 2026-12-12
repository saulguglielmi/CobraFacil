import test from 'node:test';
import assert from 'node:assert/strict';
import {balance, partBalance, canCollect} from '../src/services/balance.ts';

const part = {id:'a', importe_centavos:80000};
const cash = {id:'1', importe_centavos:20000, metodo:'efectivo', parte_efectivo_id:'a', incidencia:null};
const qr = {id:'qr', parte_id:'a', estado:'pendiente', importe_centavos:25000};
const digital = {id:'2', importe_centavos:25000, metodo:'codi', solicitud_id:'qr', incidencia:null};

test('Un QR pendiente reserva únicamente su importe',()=>{
  const row = partBalance(part,[cash],[qr]);
  assert.equal(row.remaining,60000);
  assert.equal(row.available,35000);
  assert.equal(row.digital,0);
  assert.equal(canCollect(35000,row.available),true);
  for(const n of [-1,0,0.1,35001,NaN]) assert.equal(canCollect(n,row.available),false);
});

test('Solo suma los abonos de la persona correspondiente',()=>{
  const row = partBalance(part,[cash,digital,{...cash,parte_efectivo_id:'b'},{...cash,incidencia:'Revisar'}],
    [{...qr,estado:'confirmada'}]);
  assert.equal(row.pending,undefined);
  assert.equal(row.cash,20000);
  assert.equal(row.digital,25000);
  assert.equal(row.available,35000);
});

test('Los pagos mixtos saldan la cuenta sin redondeo',()=>{
  assert.deepEqual(balance(80000,[cash,digital,{...cash,id:'3',importe_centavos:35000}]),
    {cash:55000,digital:25000,collected:80000,remaining:0});
});

test('La cancelación libera la reserva sin crear un pago',()=>{
  const row=partBalance(part,[],[{...qr,estado:'cancelada'}]);
  assert.equal(row.available,80000);
  assert.equal(row.collected,0);
});
