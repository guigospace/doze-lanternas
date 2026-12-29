// A chave das animações tem de ser a mesma antes e depois de vestir: se diferir, nenhum rival consegue empunhar arma.
import test from 'node:test'; import assert from 'node:assert/strict'; import { silhueta } from '../src/core/rosto.js';
test('a chave da silhueta não muda quando o motor completa os campos da arma', () => {
  const corpo = { height: 'medium', width: 'wide', top: 'doublet', bottom: 'pants', shoes: 'boots' };
  assert.equal(silhueta({ ...corpo, rightWeapon: 'axe2H', leftWeapon: null }), silhueta({ ...corpo, rightWeapon: 'axe2H', leftWeapon: '', rightArchetype: 'axe2H', leftArchetype: '' }));
  assert.notEqual(silhueta({ ...corpo, rightWeapon: 'axe2H' }), silhueta({ ...corpo, rightWeapon: 'dagger' }));
});
