import test from 'node:test';
import assert from 'node:assert/strict';
import { PERGUNTAS, IDS_ASPECTOS, sortearPerguntas, preencher } from '../src/dados/perguntas.js';
import { DISTRITOS } from '../src/dados/distritos.js';

const TONS = ['calor', 'firmeza', 'leitura', 'ousadia'], DO_TOM = { calor: 'carisma', firmeza: 'intimidacao', leitura: 'astucia' };
const estado = (d) => ({ tributo: { nome: 'Teste', distrito: d, ehJogador: true }, elenco: DISTRITOS.flatMap((x) => [{ nome: x.nomes[0], distrito: x.id, nota: x.id, ehJogador: x.id === d }, { nome: x.nomes[1], distrito: x.id, nota: 3 }]) });

test('100 perguntas com ids e textos únicos', () => {
  assert.equal(PERGUNTAS.length, 100);
  assert.equal(new Set(PERGUNTAS.map((p) => p.id)).size, 100); assert.equal(new Set(PERGUNTAS.map((p) => p.texto)).size, 100);
  const r = PERGUNTAS.flatMap((p) => p.respostas);
  assert.equal(new Set(r.map((x) => x.texto)).size, 400); assert.equal(new Set(r.map((x) => x.reacao)).size, 400);
});
test('quatro respostas, um tom de cada, efeitos na faixa e todo aspecto alcançável', () => {
  for (const p of PERGUNTAS) {
    assert.equal(p.respostas.length, 4, p.id); assert.deepEqual(p.respostas.map((r) => r.tom).sort(), [...TONS].sort(), p.id);
    for (const r of p.respostas) {
      assert.ok(r.texto && r.reacao, p.id); assert.ok(r.texto.length <= 95, `${p.id}: longa (${r.texto.length}) ${r.texto}`);
      assert.deepEqual(Object.keys(r.efeito), IDS_ASPECTOS);
      for (const v of Object.values(r.efeito)) assert.ok(v >= -.15 && v <= .3, `${p.id} ${v}`);
      const a = DO_TOM[r.tom]; if (a) assert.ok(r.efeito[a] >= .15 && r.efeito[a] === Math.max(...Object.values(r.efeito)), `${p.id} ${r.tom}`);
      else assert.ok(Math.max(...Object.values(r.efeito)) >= .2 && Math.min(...Object.values(r.efeito)) <= -.05, `${p.id} risco`);
    }
  }
});
test('o tom certo não fica sempre na mesma posição', () => {
  for (const t of TONS) for (let i = 0; i < 4; i++) { const n = PERGUNTAS.filter((p) => p.respostas[i].tom === t).length; assert.ok(n > 8 && n < 45, `${t} na posição ${i}: ${n}`); }
});
test('sorteio determinístico, de temas distintos e que respeita o distrito', () => {
  const vistas = new Set();
  for (let s = 0; s < 400; s++) {
    const e = estado(s % 12 + 1), a = sortearPerguntas(s, e, 3); assert.deepEqual(a, sortearPerguntas(s, e, 3));
    assert.equal(a.length, 3); assert.equal(new Set(a.map((p) => p.tema)).size, 3);
    for (const p of a) { vistas.add(p.id); assert.ok(!p.distritos || p.distritos.includes(e.tributo.distrito)); }
  }
  assert.ok(vistas.size > 90, `só ${vistas.size} apareceram`);
});
test('todos os marcadores são preenchidos', () => {
  for (const d of [1, 6, 12]) for (const p of PERGUNTAS) for (const t of [p.texto, ...p.respostas.flatMap((r) => [r.texto, r.reacao])]) assert.doesNotMatch(preencher(t, estado(d)), /[{}]/);
});
