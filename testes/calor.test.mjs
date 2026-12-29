import test from 'node:test';
import assert from 'node:assert/strict';
import { lareira, sensacaoCom, ritmoDoCalor } from '../src/arena/vida/calor.js';
const fogo = (calor = 20) => ({ pos: 0, raio: 6, calor }), a = (d) => () => d;
test('fogueira acesa esquenta em qualquer frio, mais de perto que de longe', () => {
  for (const s of [-60, -20, 0, 12, 20]) { const perto = ritmoDoCalor(s, lareira([fogo()], a(1.5))), longe = ritmoDoCalor(s, lareira([fogo()], a(5.5))); assert.ok(longe > 1 && perto > longe, `${s}: ${longe} ${perto}`); }
  assert.ok(sensacaoCom(-30, lareira([fogo()], a(5.9))) > 13);
});
test('fogueira apagada ou fora do alcance não ajuda', () => {
  assert.equal(lareira([fogo(0)], a(1)), 0); assert.equal(lareira([fogo()], a(6.5)), 0);
  assert.ok(ritmoDoCalor(-20, 0) < 0); assert.equal(sensacaoCom(-20, 0), -20);
});
test('têmpera segura o frio e o fogo não esfria quem já está no calor', () => {
  assert.ok(ritmoDoCalor(-20, 0, 1) > ritmoDoCalor(-20, 0, 0)); assert.equal(sensacaoCom(35, 1), 35);
});
