import test from 'node:test';
import assert from 'node:assert/strict';
import { ACOES, NIVEIS, ESQUECE, Opiniao, nivelDaOpiniao, opiniaoInicial, comSinal } from '../src/dados/patrocinadores.js';
import { htmlPublico } from '../src/arena/vida/telaPublico.js';

test('lista fechada: ids fixos, textos únicos e pontos inteiros', () => {
  const l = Object.values(ACOES); assert.ok(l.length >= 7 && l.length <= 10, String(l.length)); assert.equal(new Set(l.map((a) => a.texto)).size, l.length);
  for (const id of ['venceuRival', 'salvouAliado', 'ajudouAliado', 'poupou', 'sobreviveuNoite', 'abandonouAliado', 'traiuAliado']) assert.ok(ACOES[id], id);
  for (const a of l) { assert.ok(Number.isInteger(a.q) && a.q && Math.abs(a.q) <= 25, a.texto); assert.ok(a.texto.length <= 45, a.texto); assert.ok(a.espera >= 0); }
  assert.ok(l.filter((a) => a.q < 0).length >= 4);
});
test('a opinião muda exatamente o que a lista diz, respeita a espera e os limites', () => {
  const o = new Opiniao(50); assert.equal(o.somar('ajudouAliado', 0).q, 3); assert.equal(o.pop, 53); assert.equal(o.somar('ajudouAliado', 5), null); assert.equal(o.pop, 53); assert.ok(o.somar('ajudouAliado', 300)); assert.equal(o.pop, 56);
  assert.equal(o.somar('inventada', 0), null); assert.equal(o.somar('toString', 0), null); assert.equal(o.pop, 56);
  for (let i = 0; i < 9; i++) o.somar('venceuRival', 20); assert.equal(o.pop, 100); for (let i = 0; i < 9; i++) o.somar('traiuAliado', 20); assert.equal(o.pop, 0); assert.equal(o.d.historico.length, 8); assert.equal(o.d.historico[0].acao, 'traiuAliado');
  const e = new Opiniao(50); e.esquecer(1); assert.equal(e.pop, 50 - ESQUECE);
});
test('níveis: sem presente abaixo de 50, um por dia em Gosta, dois em Adora', () => {
  assert.deepEqual([0, 19, 20, 49.9, 50, 79, 80, 100].map((p) => nivelDaOpiniao(p).presentes), [0, 0, 0, 0, 1, 1, 2, 2]);
  assert.deepEqual(NIVEIS.map((n) => n.nome), ['Detesta', 'Indiferente', 'Gosta', 'Adora']); assert.equal(opiniaoInicial(0), 20); assert.equal(opiniaoInicial(1), 45); assert.equal(comSinal(-12), '−12');
});
test('a folha mostra a lista inteira e as últimas reações', () => {
  const vazio = htmlPublico({ estado: {} }); for (const a of Object.values(ACOES)) assert.ok(vazio.includes(a.texto) && vazio.includes(`<b>${comSinal(a.q)}</b>`), a.texto); assert.ok(vazio.includes('ainda não reagiu'));
  const o = new Opiniao(60); o.somar('venceuRival', 0, { dia: 2, hora: 14 }); const h = htmlPublico({ estado: { publico: o.d } }); assert.ok(h.includes('dia 2, 14h') && h.includes('Gosta') && h.includes('69 de 100'));
});
