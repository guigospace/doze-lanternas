import test from 'node:test';
import assert from 'node:assert/strict';
import { estadoDeTeste } from '../src/core/estado.js';
import { PERSONALIDADES } from '../src/dados/tributos.js';
import * as A from '../src/dados/aliancas.js';
import { JEITOS, ASSUNTOS, RESERVA, prepararConversa } from '../src/capitulos/exibicao/assuntos.js';
const novo = (s = 'a', d = 6) => { const e = estadoDeTeste(d, s); return { e, rivais: e.elenco.filter((t) => !t.ehJogador) }; }, asp = (e, dominante) => { e.entrevista = { dominante }; return e; };

test('propensão é fixa e cabe em 1 a 3 lanternas', () => {
  const { rivais } = novo(); for (const t of rivais) { const p = A.propensao(t); assert.ok(p >= .05 && p <= .95); assert.equal(A.propensao(t), p); assert.ok([1, 2, 3].includes(A.lanternasPropensao(t))); }
});
test('carisma ajuda mais que astúcia, e intimidação atrapalha', () => {
  const { e, rivais } = novo(); const m = (d) => { asp(e, d); return rivais.reduce((s, t) => s + A.chanceDeAlianca(e, t), 0) / rivais.length; }, c = m('carisma'), a = m('astucia'), i = m('intimidacao');
  assert.ok(c > a + .1 && a > i + .1, [c, a, i].join()); for (const d of ['carisma', 'astucia', 'intimidacao']) { asp(e, d); assert.equal(A.aspectoDominante(e), d); assert.ok(A.EFEITO_ASPECTO[d]); }
});
test('conversa boa aumenta a chance, conversa ruim diminui', () => {
  const { e, rivais } = novo(); asp(e, 'astucia'); for (const t of rivais) { assert.ok(A.chanceDeAlianca(e, t, .3) > A.chanceDeAlianca(e, t, 0) || A.chanceDeAlianca(e, t, 0) >= .97); assert.ok(A.chanceDeAlianca(e, t, -.3) <= A.chanceDeAlianca(e, t, 0)); }
});
test('no máximo três aliados, sem repetir', () => {
  const { e, rivais } = novo(); assert.ok(A.aliarAoJogador(e, rivais[0].id, 60)); assert.ok(!A.aliarAoJogador(e, rivais[0].id)); A.aliarAoJogador(e, rivais[1].id); A.aliarAoJogador(e, rivais[2].id); assert.ok(!A.aliarAoJogador(e, rivais[3].id)); assert.equal(e.aliancas.jogador.membros.length, A.MAX_ALIADOS);
});
test('quem recusou fica anotado uma vez, mesmo em salvo sem a lista', () => {
  const { e, rivais } = novo(); e.aliancas = A.aliancasNovas(); delete e.aliancas.recusas; assert.ok(!A.recusou(e, rivais[0].id)); A.anotarRecusa(e, rivais[0].id); A.anotarRecusa(e, rivais[0].id); assert.deepEqual(e.aliancas.recusas, [rivais[0].id]);
});
test('a força do laço muda e respeita 0 a 100', () => {
  const { e, rivais } = novo(), id = rivais[0].id; assert.equal(A.mudarForca(e, id, 5), 0); A.aliarAoJogador(e, id, 95); assert.equal(A.mudarForca(e, id, 20), 100); assert.equal(A.mudarForca(e, id, -300), 0);
});
test('grupos de rivais não incluem aliados nem o jogador e ninguém está em dois', () => {
  for (const s of ['a', 'b', 'c', 'd']) { const { e, rivais } = novo(s); A.aliarAoJogador(e, rivais[3].id); A.formarGrupos(e); const m = e.aliancas.grupos.flatMap((g) => g.membros); assert.ok(e.aliancas.grupos.length >= 3); assert.equal(new Set(m).size, m.length); assert.ok(!m.includes(rivais[3].id) && !m.includes(e.elenco.find((t) => t.ehJogador)?.id)); }
});
test('a nota vai de 1 a 12 e cresce com a demonstração e com o nível', () => {
  assert.equal(A.notaDosArquitetos(0, 1), 1); assert.equal(A.notaDosArquitetos(1, 10), 12); assert.ok(A.notaDosArquitetos(.9, 6) > A.notaDosArquitetos(.4, 6)); assert.ok(A.notaDosArquitetos(.6, 9) > A.notaDosArquitetos(.6, 1));
});
test('toda personalidade tem jeito, falas de reserva e uma conversa com resposta certa', () => {
  for (const id of Object.keys(PERSONALIDADES)) { const j = JEITOS[id]; assert.ok(j, id); assert.ok(ASSUNTOS[j.gosta] && ASSUNTOS[j.odeia] && A.ACORDOS[j.opina]); for (const k of ['saudacao', 'aceita', 'recusa']) assert.ok(RESERVA[k][id]); }
  const { rivais } = novo(); for (const t of rivais) { const c = prepararConversa('a', t); assert.equal(c.falas.length, 3); assert.equal(c.falas.filter((f) => f.v === 1).length, 1); assert.equal(c.gestos.filter((f) => f.v === 1).length, 1); assert.equal(prepararConversa('a', t, true).falas.length, 2); }
});

test('relações secretas: fixas, em pares, nunca do mesmo distrito, e o conterrâneo tem um desafeto', () => {
  for (const s of ['a', 'b', 'c', 'd', 'e', 'f']) { const { e, rivais } = novo(s), R = A.relacoes(e), casa = rivais.find((t) => t.distrito === 6), d = (id) => rivais.find((t) => t.id === id).distrito; assert.equal(R.casa, casa.id); assert.deepEqual(A.relacoes(novo(s).e), R); assert.equal(Object.keys(R.rival).length, 23); for (const [a, b] of Object.entries(R.rival)) { assert.notEqual(d(a), d(b)); assert.notEqual(R.amigo[a], b); if (a !== casa.id) assert.equal(R.rival[b], a); } }
});
test('cada aliança faz alguém recusar para sempre, menos o conterrâneo', () => {
  const { e, rivais } = novo(); asp(e, 'carisma'); const casa = A.relacoes(e).casa; for (const t of rivais) { e.aliancas = null; assert.ok(A.aliarAoJogador(e, t.id)); const l = A.contrariados(e, t.id); if (A.relacoes(e).rival[t.id] !== casa) assert.ok(l.length >= 1 && l.length <= 2); for (const id of l) { assert.equal(A.chanceDeAlianca(e, rivais.find((x) => x.id === id), .3), 0); assert.ok(!A.aliarAoJogador(e, id)); } assert.equal(A.barradoPor(e, casa), null); }
});
test('com o conterrâneo é muito mais fácil, até para quem intimida e conversa mal', () => {
  for (const s of ['a', 'b', 'c', 'd']) for (const d of ['carisma', 'astucia', 'intimidacao']) { const { e, rivais } = novo(s); asp(e, d); const casa = rivais.find((t) => t.distrito === 6), outros = rivais.filter((t) => t !== casa), m = outros.reduce((x, t) => x + A.chanceDeAlianca(e, t), 0) / outros.length; assert.ok(A.chanceDeAlianca(e, casa, -.3) >= .65); assert.ok(A.chanceDeAlianca(e, casa) > m + .2, `${A.chanceDeAlianca(e, casa)} ${m}`); }
});
test('grupos de rivais não juntam quem se detesta', () => {
  for (const s of 'abcdefgh') { const { e } = novo(s); A.formarGrupos(e); for (const g of e.aliancas.grupos) for (const a of g.membros) for (const b of g.membros) assert.ok(a === b || !A.seDetestam(e, a, b)); }
});
