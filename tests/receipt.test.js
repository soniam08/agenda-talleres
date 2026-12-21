import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatReceipt } from '../dist/receipt.js';

test('el comprobante descargable identifica la sesión y da el código de cancelación', () => {
  const receipt = formatReceipt({name:'Luna', session:'Cerámica a mano', date:'Miércoles 7 de abril', time:'10:00', location:'La Laguna', code:'CODIGO-DE-PRUEBA'});
  for (const fragment of ['Cerámica a mano', 'Miércoles 7 de abril de 2027', '10:00', 'Luna', 'CODIGO-DE-PRUEBA', 'No es una entrada válida']) {
    assert.ok(receipt.includes(fragment), fragment);
  }
});
