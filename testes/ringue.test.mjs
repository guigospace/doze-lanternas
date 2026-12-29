import test from 'node:test';
import assert from 'node:assert/strict';
import { ARMAS, DIFICULDADES, ESTILOS, IDS_ESTILOS, ITENS, armaDoEstilo, fichaDoHolograma, levaEscudo, sortearEstilos } from '../src/ringue/opcoes.js';
import { IDS_HABILIDADES } from '../src/dados/habilidades.js';
test('ringue: toda arma oferecida existe e o escudo só vai com arma de uma mão', () => { for (const a of ARMAS) assert.ok(a === 'punhos' || ITENS[a]?.tipo === 'arma', a); assert.ok(levaEscudo('espada') && !levaEscudo('arco') && !levaEscudo('espadao')); });
test('ringue: cada personalidade tem arma e ficha completas em toda dificuldade', () => {
  for (const e of IDS_ESTILOS) { assert.ok(ARMAS.includes(armaDoEstilo(e)), e); for (const d of Object.keys(DIFICULDADES)) { const f = fichaDoHolograma(e, d, 'x'); assert.equal(f.estilo, e); assert.equal(f.id, undefined); for (const h of IDS_HABILIDADES) assert.ok(f.habilidades[h] >= 1 && f.habilidades[h] <= 10); for (const h of ESTILOS[e].habs) assert.equal(f.habilidades[h], DIFICULDADES[d].forte); } }
});
test('ringue: variado não repete personalidade; escolhida vale para todos', () => { assert.equal(new Set(sortearEstilos('variado', 4)).size, 4); assert.deepEqual(sortearEstilos('camper', 3), ['camper', 'camper', 'camper']); });
