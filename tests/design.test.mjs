import test from 'node:test';
import assert from 'node:assert/strict';
import {darkColors,colors, layout} from '../src/theme/colors.ts';
import {displayAmount, enterKey, toCents} from '../src/services/amount.ts';

function luminance(color) {
  const components = color.slice(1).match(/../g).map(hex => parseInt(hex,16) / 255)
    .map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return components[0]*0.2126 + components[1]*0.7152 + components[2]*0.0722;
}

test('texto, estados y acciones tienen contraste sobre el fondo claro', () => {
  for (const name of ['primary','secondary','text','confirmed','pending','error']) {
    assert.ok((luminance(colors.background)+0.05)/(luminance(colors[name])+0.05) >= 4.5, name);
  }
  assert.ok(layout.target >= 48 && layout.action >= 52);
});

test('importe inicial, pesos enteros y separador durante la edición', () => {
  const label = input => displayAmount(input, !input.includes('.'));
  assert.equal(label(''), '$0.00');
  let amount = [...'180'].reduce(enterKey, '');
  assert.equal(label(amount), '$180.00');
  amount = enterKey(amount, '.');
  assert.equal(label(amount),'$180.');
  amount = [...'567'].reduce(enterKey,amount);
  assert.equal(toCents(amount),18056);
  assert.equal(label(enterKey(amount, 'Borrar')), '$180.5');
});

test('contraste de texto en modo oscuro',()=>{
  for(const key of ['text','secondary','primary','confirmed','pending','error']){
    for(const base of ['background','surface']){
      assert.ok((luminance(darkColors[key])+0.05)/(luminance(darkColors[base])+0.05)>=4.5,key);
    }
  }
});
