import test from 'node:test';
import assert from 'node:assert/strict';
import { ITENS } from '../src/dados/itens.js';
import { organizar, trocarLugar, trocarComBau, bauNoAtalho, proximo, usavel, juntar } from '../src/arena/vida/bolsa.js';
const soma = (...ls) => { const s = {}; for (const e of ls.flat()) if (e) s[e.id] = (s[e.id] || 0) + e.n; return Object.fromEntries(Object.entries(s).sort()); };
const bolsa = (l, n = 12) => [...l, ...Array(n - l.length).fill(null)], ids = (l) => l.map((e) => (e ? `${e.id}${e.n}` : '-')).join(' ');
const certo = (l) => l.every((e) => !e || (e.n > 0 && e.n <= ITENS[e.id].pilha));
const N = Object.keys(ITENS).filter((x) => !['punhos', 'mochila'].includes(x));
let sem = 7; const r = () => (sem = (sem * 16807) % 2147483647) / 2147483647, um = () => { const id = N[Math.floor(r() * N.length)]; return { id, n: 1 + Math.floor(r() * ITENS[id].pilha) }; };

test('organizar junta pilhas, ordena por tipo e deixa os atalhos no lugar', () => {
  const faca = { id: 'faca', n: 1, dur: 9 }, l = bolsa([{ id: 'madeira', n: 5 }, faca, null, { id: 'atadura', n: 2 }, { id: 'madeira', n: 4 }, null, { id: 'atadura', n: 3 }, { id: 'fruta', n: 2 }, { id: 'flecha', n: 8 }]);
  assert.equal(organizar(l), true); assert.equal(l[1], faca); assert.equal(ids(l), 'fruta2 faca1 - atadura5 - - flecha8 madeira9 - - - -'); assert.equal(organizar(l), false);
});
test('organizar com a bolsa cheia: nada some, nada estoura e repetir não muda', () => {
  for (let v = 0; v < 3000; v++) {
    const l = Array.from({ length: v % 2 ? 12 : 20 }, () => (r() < .85 ? um() : null)), antes = soma(l), pres = l.slice(0, 6), unicos = l.filter((e) => e && ITENS[e.id].pilha === 1), t = l.length;
    organizar(l); assert.deepEqual(soma(l), antes); assert.ok(certo(l) && l.length === t);
    pres.forEach((e, i) => { if (e?.n && usavel(e.id)) assert.equal(l[i], e); });
    for (const e of unicos) assert.ok(l.includes(e), 'a peça na mão continua sendo o mesmo objeto');
    const c = ids(l); assert.equal(organizar(l), false); assert.equal(ids(l), c);
  }
});
test('definir atalho troca os dois de lugar ou junta', () => {
  const l = bolsa([{ id: 'faca', n: 1 }, { id: 'fruta', n: 9 }, null, { id: 'fruta', n: 4 }]);
  trocarLugar(l, 3, 0); assert.equal(ids(l.slice(0, 4)), 'fruta4 fruta9 - faca1'); trocarLugar(l, 0, 1); assert.equal(ids(l.slice(0, 4)), 'fruta3 fruta10 - faca1');
  assert.equal(trocarLugar(l, 2, 0), false); assert.equal(trocarLugar(l, 0, 99), false); assert.equal(trocarLugar(l, 1, 1), false);
});
test('trocar com o baú é um por um, e pilha maior que o espaço deixa a sobra', () => {
  const l = [{ id: 'faca', n: 1 }], b = [{ id: 'fruta', n: 14 }, { id: 'corda', n: 1 }], a = soma(l, b);
  assert.equal(trocarComBau(l, b, b[0], 0).n, 10); assert.equal(ids(l), 'fruta10'); assert.equal(ids(b), 'fruta4 faca1 corda1'); assert.equal(trocarComBau(l, b, b[0], 0), null); assert.deepEqual(soma(l, b), a);
  assert.equal(trocarComBau(l, [{ id: 'mochila', n: 1 }], { id: 'mochila', n: 1 }, 0), null);
});
test('trocas ao acaso entre bolsa cheia e baú nunca mudam a soma', () => {
  for (let v = 0; v < 2000; v++) {
    const l = Array.from({ length: 12 }, () => (r() < .9 ? um() : null)), b = Array.from({ length: 5 }, um), a = soma(l, b);
    for (let k = 0; k < 12 && b.length; k++) { const x = b[Math.floor(r() * b.length)], i = Math.floor(r() * 12); if (k % 3 === 0) bauNoAtalho(l, b, x, i % 6); else if (k % 3 === 1) trocarComBau(l, b, x, i); else trocarLugar(l, i, Math.floor(r() * 12)); assert.deepEqual(soma(l, b), a); assert.ok(certo(l) && l.length === 12 && b.every((e) => e.n > 0)); }
  }
});
test('do baú ao atalho: quem estava lá só vai para o baú se não houver espaço', () => {
  const l = [{ id: 'faca', n: 1 }, null], b = [{ id: 'espada', n: 1 }]; bauNoAtalho(l, b, b[0], 0); assert.equal(ids(l), 'espada1 faca1'); assert.equal(b.length, 0);
  b.push({ id: 'arco', n: 1 }); bauNoAtalho(l, b, b[0], 0); assert.equal(ids(l), 'arco1 faca1'); assert.equal(ids(b), 'espada1');
});
test('foco vai ao item seguinte e a qualidade vira média', () => {
  const l = bolsa([{ id: 'faca', n: 1 }, null, { id: 'corda', n: 1 }]); assert.equal(proximo(l, 1), 2); assert.equal(proximo(l, 5), 2); assert.equal(proximo(bolsa([]), 4), 4);
  const p = { id: 'atadura', n: 1, q: 1 }; juntar({ id: 'atadura', n: 3, q: .2 }, p); assert.ok(Math.abs(p.q - .4) < 1e-9 && p.n === 4);
});
