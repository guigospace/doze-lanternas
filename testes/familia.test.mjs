import test from 'node:test';
import assert from 'node:assert/strict';
import { estadoDeTeste, destinoDoParceiro } from '../src/core/estado.js';
import { distrito } from '../src/dados/distritos.js';
import { parentes } from '../src/capitulos/epilogo/lar.js';
const ctx = (d, s, tipo) => { const e = estadoDeTeste(d, s), dest = destinoDoParceiro(e); if (tipo) dest.tipo = tipo; return { e, t: e.tributo, d: distrito(d), P: dest.parceiro, dest }; };
test('a família é sempre a mesma para a mesma semente e ninguém repete nome', () => {
  const velhos = new Set(); for (let d = 1; d <= 12; d++) for (const s of ['a', 'b', 'c']) {
    const c = ctx(d, s), F = parentes(c), n = [F.conj.nome, F.velho.nome, F.novo.nome, c.t.nome]; assert.deepEqual(F, parentes(ctx(d, s))); assert.equal(new Set(n).size, 4); assert.ok(!c.e.elenco.some((x) => n.slice(0, 3).includes(x.nome)));
    assert.equal(F.velho.cfg.skin, c.t.config.skin); assert.equal(F.velho.cfg.hairColor, c.t.config.hairColor); velhos.add(F.velho.nome);
  } assert.ok(velhos.size >= 8, [...velhos].join());
});
test('se a aliança durou, o filho mais velho leva o nome do parceiro', () => { const c = ctx(8, 'a', 'aliado'), F = parentes(c); assert.equal(F.velho.nome, c.P.nome); assert.notEqual(F.novo.nome, c.P.nome); assert.notEqual(F.conj.nome, c.P.nome); });
