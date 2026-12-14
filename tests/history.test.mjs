import test from 'node:test';
import assert from 'node:assert/strict';
import {moveDay, shortDate, pesos, reportText, receiptText} from '../src/services/history.ts';

test('El calendario cruza meses, años y 29 de febrero sin desplazamientos',()=>{
  assert.equal(moveDay('2026-01-01',-1),'2025-12-31');
  assert.equal(moveDay('2024-02-28',1),'2024-02-29');
  assert.equal(moveDay('2024-02-29',1),'2024-03-01');
  assert.equal(shortDate('2026-12-12'),'12/12/2026');
});

test('Conserva los centavos en el resumen',()=>{
  assert.equal(pesos(1),'$0.01');
  assert.equal(pesos(123456789),'$1,234,567.89');
  assert.equal(pesos(0),'$0.00');
});

const report={fecha:'2026-01-01',hoy:'2026-01-01',efectivo:20000,codi:35001,pagos:2,liquidadas:1,
  por_cobrar:24999,cuentas:[{concepto:'Cliente privado',referencia:'tx-privada'}]};

test('El texto compartido incluye solo el resumen de lo recibido',()=>{
  const text=reportText('Negocio',report);
  assert.ok(text.includes('$550.01 MXN'));
  assert.ok(text.includes('Jornada en curso'));
  assert.doesNotMatch(text,/Cliente privado|tx-privada|249.99/);
});
test('La demo se identifica y las fechas anteriores no se declaran en curso',()=>{
  const text=reportText('Prueba',{...report,fecha:'2025-12-31',demo:true});
  assert.match(text,/DEMOSTRACIÓN/);
  assert.doesNotMatch(text,/Jornada en curso/);
});

test('El comprobante solo incluye el pago verificado de la cuenta indicada',()=>{
  const payment={id:'p',metodo:'codi',valido:true,referencia:'tx',solicitud:'q',importe:1500,fecha:'Hoy'};
  const bill={id:'cuenta',pagos:[payment]};
  assert.ok(receiptText('Prueba',bill,payment).includes('Recibido $15.00 MXN'));
  assert.equal(receiptText('Prueba',{id:'otra',pagos:[]},payment),null);
  payment.valido=false;
  assert.equal(receiptText('Prueba',bill,payment),null);
});
