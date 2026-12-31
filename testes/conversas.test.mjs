// Conversas com escolha: nada de repetir pergunta entre tributos, e partidas diferentes devem mostrar textos diferentes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { estadoDeTeste, parceiro } from '../src/core/estado.js';
import { PERSONALIDADES } from '../src/dados/tributos.js';
import { PERGUNTAS_TRIBUTO, HUMORES, NEUTROS } from '../src/dados/conversas.js';
import { TAREFAS } from '../src/dados/tarefas.js';
import { variar } from '../src/dados/falas.js';
import { sortearPerguntas } from '../src/dados/perguntas.js';
import * as X from '../src/capitulos/exibicao/assuntos.js';
import { AFINIDADE, PARCEIRO, MENTOR, ARQUIVISTA, BENTO, doTrem } from '../src/capitulos/trem/falas.js';
import * as C from '../src/capitulos/capital/textos.js';
import { ENCONTRO, EFEITOS, situacaoDoEncontro } from '../src/dados/falas/encontro.js';
import { FALAS_BENVINDA, BILHETES } from '../src/capitulos/entrevista/apresentadora.js';
import { REPLICAS } from '../src/capitulos/entrevista/replicas.js';
const P = Object.keys(PERGUNTAS_TRIBUTO), SEMENTES = ['p1', 'p2', 'p3', 'p4', 'p5'], unicos = (l) => new Set(l).size, media = (l) => l.reduce((a, b) => a + b, 0) / l.length;
/** Todos os textos soltos de um objeto, sem chaves internas (tom, valor, hab…). */
const textos = (o, l = []) => { if (typeof o === 'string') { if (/[ .!?]/.test(o) && !/^\w+$/.test(o)) l.push(o); } else if (typeof o === 'function') { /* testado à parte */ } else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) if (!['tom', 'valor', 'hab', 'id', 'cara'].includes(k)) textos(v, l); return l; };
const TUDO = { PERGUNTAS_TRIBUTO, HUMORES, NEUTROS, PARCEIRO, MENTOR, ARQUIVISTA, BENTO, C: { ...C }, FALAS_BENVINDA, BILHETES, ENCONTRO, REPLICAS, TAREFAS };

test('banco: 8+ perguntas por personalidade, cada uma com três respostas próprias', () => {
  assert.deepEqual([...P].sort(), Object.keys(PERSONALIDADES).filter((p) => p !== 'jogador').sort());
  for (const p of P) { assert.ok(PERGUNTAS_TRIBUTO[p].length >= 8, p); assert.ok(PERGUNTAS_TRIBUTO[p].filter(([q]) => q.includes('?')).length >= 6, p); for (const q of PERGUNTAS_TRIBUTO[p]) { assert.equal(q.length, 4); for (const r of q.slice(1)) assert.ok(r.length <= 75, `${r.length}: ${r}`); } }
  const l = Object.values(PERGUNTAS_TRIBUTO).flat(2); assert.equal(unicos(l), l.length, 'texto repetido: ' + l.filter((t, i) => l.indexOf(t) !== i)); for (const [k, a] of Object.entries(X.ASSUNTOS)) assert.ok(a.length >= 10, k);
  assert.ok(HUMORES.length >= 12); assert.equal(unicos(HUMORES.flatMap((h) => [h.certo, h.pista, h.valeu])), HUMORES.length * 3);
});
test('23 conversas em 5 partidas quase não se repetem', () => {
  const partidas = SEMENTES.map((s, i) => { const e = estadoDeTeste(i * 2 + 1, s), l = e.elenco.filter((t) => !t.ehJogador).map((t) => ({ t, c: X.prepararConversa(s, t, false, e.elenco) })); assert.equal(l.length, 23); return l; });
  for (const l of partidas) {
    assert.equal(unicos(l.map(({ c }) => c.pista)), 23); assert.equal(unicos(l.flatMap(({ c }) => c.falas.map((f) => f.texto))), 69);
    const h = {}; for (const { c } of l) h[c.humor.id] = (h[c.humor.id] ?? 0) + 1; assert.ok(Object.keys(h).length >= 12 && Math.max(...Object.values(h)) <= 2);
    for (const { t, c } of l) { assert.deepEqual(c.falas.map((f) => f.v).sort(), [-1, 0, 1]); assert.equal(unicos(c.gestos.map((g) => g.texto)), 3); assert.ok(c.corpo.startsWith(t.nome)); }
  }
  // a mesma vaga do elenco, de uma partida para outra
  const iguais = partidas.flatMap((a, i) => partidas.slice(i + 1).map((b) => a.filter((x, k) => x.c.pista === b[k].c.pista).length / 23)); assert.ok(media(iguais) < .1, String(media(iguais)));
  const vistas = partidas.flatMap((l) => l.map(({ c }) => c.pista)); assert.ok(unicos(vistas) >= 60, String(unicos(vistas)));
});
test('mesma partida, mesma conversa; sem elenco continua funcionando', () => {
  const e = estadoDeTeste(6, 'a'); for (const t of e.elenco.filter((x) => !x.ehJogador)) { assert.deepEqual(X.prepararConversa('a', t, false, e.elenco), X.prepararConversa('a', t, false, e.elenco)); assert.equal(X.prepararConversa('a', t).falas.length, 3); assert.equal(X.prepararConversa('a', t, true, e.elenco).falas.length, 2); const j = X.jeito(t); assert.equal(typeof j.porque, 'string'); assert.equal(j.porque, X.jeito(t).porque); }
});
test('reações não se repetem até acabar e nunca deixam chave aberta', () => {
  const jogo = { estado: { falas: {} } }; for (const v of [1, 0, -1]) { assert.equal(unicos(Array.from({ length: 8 }, () => X.reacaoFala(jogo, v))), 8); assert.equal(unicos(Array.from({ length: 6 }, () => X.reacaoGesto(jogo, v, 'Ana'))), 6); assert.ok(X.reacaoGesto(jogo, v, 'Ana').startsWith('Ana ')); }
  assert.ok(X.semResposta(jogo) && X.obrigado({}, jogo)); assert.ok(X.REACAO.fala.every((l) => l.length >= 6)); for (const p of P) assert.ok(X.porque(jogo, { personalidade: p }));
});
test('trem: banco grande, sempre há resposta que agrada e cada partida é diferente', () => {
  assert.ok(PARCEIRO.temas.length >= 12 && MENTOR.perguntas.length >= 6 && ARQUIVISTA.abre.length >= 3 && BENTO.abre.length >= 3);
  for (const t of PARCEIRO.temas) { assert.equal(t.op.length, 3); assert.equal(unicos(t.op.map((o) => o.tom)), 3); for (const [p, a] of Object.entries(AFINIDADE)) assert.ok(t.op.some((o) => a[o.tom] === 1), `${p}: ${t.fala}`); }
  for (const q of MENTOR.perguntas) assert.deepEqual(q.op.map((o) => o.valor).sort(), ['erro', 'nada', 'verdade']);
  const m = { nome: 'Ana' }, d = { nome: 'Brumal' }; assert.equal(unicos([0, 1, 2, 3].map((i) => MENTOR.abre(m, d, i).join())), 4); assert.equal(unicos([0, 1, 2].flatMap((i) => [1, 2].map((n) => MENTOR.convite(n, i)))), 6);
  const F = Array.from({ length: 40 }, (_, i) => doTrem('s' + i, 'leal')); assert.deepEqual(doTrem('s1', 'leal'), F[1]); assert.equal(unicos(F.flatMap((f) => f.parceiro.temas.map((t) => t.fala))), PARCEIRO.temas.length); assert.equal(unicos(F.map((f) => f.mentor.pergunta.fala)), MENTOR.perguntas.length);
  const cinco = SEMENTES.map((s) => doTrem(s, 'leal').parceiro.temas.map((t) => t.fala).sort().join()); assert.equal(unicos(cinco), 5); for (const f of F) { assert.equal(unicos(f.parceiro.temas), 3); assert.equal(f.mentor.assuntos.length, 5); assert.equal(f.arquivista.op.at(-1).valor, 'ver'); }
});
test('capital: notas das respostas e versões', () => {
  for (const q of C.PATROCINADORA.primeira) { assert.deepEqual(q.op.map((o) => o[1]).sort(), [0, 1, 2]); assert.ok(q.op.every((o) => o[2])); } for (const q of C.PATROCINADORA.segunda) assert.deepEqual(q.op.map((o) => o[1]).sort(), [0, 1, 2]);
  assert.ok(C.REPORTER.perguntas.length >= 8 && C.REPORTER.perguntas.every(([, op]) => op.length === 3)); assert.ok(Object.values(C.APRENDIZ.bioma).every((l) => l.length >= 3)); assert.ok(C.REPORTER.perfeito.every((t) => t.includes('{m}')) && C.RIVAL.fama.every((t) => t.includes('{n}') && t.includes('{f}')));
});
test('cada tarefa do distrito tem 3 jeitos de pedir, e a partida escolhe um', () => {
  for (const [d, l] of Object.entries(TAREFAS)) for (const [hab, t] of Object.entries(l)) if (hab !== 'abertura') { assert.ok(t.pedidos.length >= 3, `${d} ${hab}`); assert.equal(t.pedido, t.pedidos[0]); assert.equal(unicos(t.pedidos), t.pedidos.length); assert.equal(unicos(Array.from({ length: 40 }, (_, i) => variar({ estado: { semente: 's' + i } }, `pedido-${hab}`, t.pedidos))), t.pedidos.length); }
});
test('entrevista: cinco partidas, quase nenhuma pergunta repetida', () => {
  const l = SEMENTES.flatMap((s) => { const e = estadoDeTeste(6, s); assert.ok(parceiro(e)); return sortearPerguntas(s, e, 3).map((q) => q.id); }); assert.ok(unicos(l) >= 12, String(unicos(l))); for (const [k, v] of Object.entries(FALAS_BENVINDA)) assert.ok(v.length >= 2, k);
});
test('escrita: tamanho, sem travessão, sem gênero marcado para quem fala ou ouve', () => {
  const l = textos(TUDO); assert.ok(l.length > 1200, String(l.length));
  for (const t of l) { assert.ok(t.length <= 240, `${t.length}: ${t}`); assert.doesNotMatch(t, /—|–| {2}|^\s|\s$/, t); }
  const semGenero = textos({ PERGUNTAS_TRIBUTO, HUMORES, NEUTROS, P: { ...PARCEIRO }, D: BILHETES, E: ENCONTRO, Co: C.CONTERRANEO, R: C.RIVAL }); for (const t of semGenero) assert.doesNotMatch(t, /\b(obrigad[oa]|sozinh[oa]|cansad[oa]|escondid[oa]|preparad[oa]|assustad[oa]|tranquil[oa]|nervos[oa]|sentad[oa])\b/i, t);
});
test('encontro no elevador: cada situação tem fala, três respostas e efeito', () => {
  const casos = [[{ aliado: true, forca: 60 }, 'firme'], [{ aliado: true, forca: 20 }, 'fragil'], [{ aliado: false, recusou: true, laco: .9 }, 'recusou'], [{ aliado: false, laco: .6 }, 'perto'], [{ aliado: false, laco: .1 }, 'longe']];
  for (const [x, k] of casos) { assert.equal(situacaoDoEncontro(x), k); const q = ENCONTRO[k]; assert.ok(q.abre.length >= 2); assert.equal(q.escolhas.length, 3); for (const c of q.escolhas) { assert.ok(EFEITOS[c.tom], c.tom); assert.ok(c.resposta.length >= 2); assert.equal(!!EFEITOS[c.tom].forca, x.aliado); } }
});
