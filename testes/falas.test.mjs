import test from 'node:test';
import assert from 'node:assert/strict';
import { FALAS, falar } from '../src/dados/falas.js';
import { PERSONALIDADES } from '../src/dados/tributos.js';
const P = ['cacador', 'sobrevivente', 'oportunista', 'leal', 'impulsivo', 'estrategista'], todas = Object.entries(FALAS).flatMap(([c, l]) => l.map((t) => [c, t]));
const MINIMO = {
  'arena.rival.ataca': 32, 'arena.aliado.casual': 36, ...Object.fromEntries(['rival.foge', 'rival.desconfia', 'rival.poupa', 'rival.grato', 'rival.suplica', 'aliado.encontro', 'aliado.oi', 'aliado.perigo', 'aliado.salvo', 'aliado.abandonado', 'aliado.presente', 'aliado.luto', 'aliado.trai', 'aliado.final'].map((k) => ['arena.' + k, 16])),
  'arena.aliado.sozinho': 14, ...Object.fromEntries(['vai.sede', 'vai.fome', 'vai.bau', 'vai.frio', 'vai.cura', 'voltou'].map((k) => ['arena.aliado.' + k, 8])),
  ...Object.fromEntries(['saudacao', 'aceita', 'recusa', 'porque'].flatMap((k) => P.map((p) => [`exibicao.${k}.${p}`, 4]))), 'exibicao.aliado': 8, 'exibicao.organizador.bom': 8, 'exibicao.organizador.medio': 8, 'exibicao.organizador.ruim': 8,
  ...Object.fromEntries(['reacao.boa', 'reacao.morna', 'reacao.ruim', 'gesto.boa', 'gesto.morna', 'gesto.ruim', 'calado', 'valeu'].map((k) => ['exibicao.' + k, 6])),
  'mentor.presente': 8, 'distrito.morador': 18, 'distrito.jafeita': 8, 'distrito.fechada': 8, 'distrito.tarefa.bom': 8, 'distrito.tarefa.ruim': 8, ...Object.fromEntries(Array.from({ length: 12 }, (_, i) => [`distrito.morador.${i + 1}`, 4])), 'trem.parceiro': 16, 'trem.parceiro.convite': 8, 'trem.mentor': 12, 'capital.publico': 20, 'capital.patrocinadora': 8, 'capital.reporter': 8, 'capital.aprendiz': 8, 'capital.conterraneo': 8, 'capital.rival': 8, 'epilogo.morador': 15,
};
const jogo = () => ({ estado: { tributo: { nome: 'Lia' }, falas: {} } });

test('pelo menos 900 falas e todas as categorias combinadas', () => {
  assert.ok(todas.length >= 900, String(todas.length)); assert.deepEqual(P.slice().sort(), Object.keys(PERSONALIDADES).filter((p) => p !== 'jogador').sort());
  for (const [c, n] of Object.entries(MINIMO)) assert.ok(FALAS[c]?.length >= n, `${c}: ${FALAS[c]?.length ?? 0} de ${n}`);
  assert.ok(Object.keys(FALAS).filter((c) => c.startsWith('distrito.morador')).reduce((s, c) => s + FALAS[c].length, 0) >= 40);
});
test('nenhuma repetida nem quase igual', () => {
  const pal = todas.map(([c, t]) => [c, t, new Set(t.toLowerCase().normalize('NFD').replace(/[^a-z{} ]/g, '').split(/\s+/).filter(Boolean))]);
  assert.equal(new Set(todas.map(([, t]) => t.toLowerCase())).size, todas.length);
  for (let i = 0; i < pal.length; i++) for (let j = i + 1; j < pal.length; j++) { const [ca, a, A] = pal[i], [cb, b, B] = pal[j], n = [...A].filter((x) => B.has(x)).length, u = A.size + B.size - n; if (Math.min(A.size, B.size) >= 4) assert.ok(n / u < .6, `${ca}: ${a}\n${cb}: ${b}`); }
});
test('tamanho, pontuação e chaves', () => {
  const pode = (c) => (c === 'trem.gravacao' ? ['nome', 'frase'] : c === 'exibicao.barrado' ? ['outro'] : c.startsWith('exibicao.gesto.') ? ['nome'] : c.startsWith('epilogo.') ? ['parceiro', 'jogador', 'distrito'] : c.startsWith('distrito.') ? ['jogador', 'distrito'] : ['jogador']);
  for (const [c, t] of todas) {
    assert.ok(t.length >= 6 && t.length <= (c.startsWith('arena.') ? 60 : 140), `${c} (${t.length}): ${t}`); assert.match(t, /[.!?]$/, `${c}: ${t}`); assert.doesNotMatch(t, /—|–| {2}|^\s|\s$/, `${c}: ${t}`);
    for (const [, k] of t.matchAll(/\{([^}]*)\}/g)) assert.ok(pode(c).includes(k), `${c} usa {${k}}: ${t}`);
    if (c.startsWith('distrito.')) assert.doesNotMatch(t, /trein/i, `${c}: ${t}`);
  }
});
test('falar só repete depois de esgotar e nunca duas vezes seguidas', () => {
  for (const c of Object.keys(FALAS)) {
    const j = jogo(), d = { nome: 'Ana', frase: 'cumpre a palavra', parceiro: 'Rui', outro: 'Eva', distrito: 'Brumal' }, l = Array.from({ length: FALAS[c].length }, () => falar(j, c, d)); assert.equal(new Set(l).size, l.length, c); assert.ok(!l.some((t) => /[{}]/.test(t)), c);
    if (l.length > 1) for (let i = 0, a = l.at(-1); i < 40; i++) { const b = falar(j, c, d); assert.notEqual(b, a, c); a = b; }
  }
});
test('falar com várias categorias, dado que falta e reserva', () => {
  const j = jogo(), ids = ['distrito.morador', 'distrito.morador.6'], n = ids.reduce((s, c) => s + FALAS[c].length, 0); assert.equal(new Set(Array.from({ length: n }, () => falar(j, ids))).size, n);
  assert.equal(falar(j, 'nao.existe', { nome: 'Ana' }, 'Oi, {nome}.'), 'Oi, Ana.'); assert.equal(falar(j, 'epilogo.morador.luto', {}, 'Oi.').includes('{'), false);
  assert.doesNotThrow(() => JSON.stringify(j.estado)); const k = { estado: { tributo: null } }; for (let i = 0; i < 30; i++) assert.ok(!falar(k, 'arena.aliado.oi').includes('{'));   // estado antigo, sem falas
});
