import test from 'node:test';
import assert from 'node:assert/strict';
import { chanceDeAparar, contarVitoria, danoNoAparo, pesoDaArma, seguraOGolpe, trancoDoGolpe, velocidadeDeAtaque } from '../src/arena/luta/ritmo.js';
import { ITENS } from '../src/dados/itens.js';
const p = pesoDaArma;
test('aparo: só o escudo segura tudo', () => { for (const a in ITENS) if (ITENS[a].dano && ITENS[a].tipo === 'arma') { assert.equal(danoNoAparo(p(a), p('faca'), true), 0); assert.ok(danoNoAparo(p(a), p('machado')) > 0); } });
test('aparo: arma mais pesada passa mais dano que a igual, e a igual mais que a mais leve', () => { const d = (a, b) => danoNoAparo(p(a), p(b)); assert.ok(d('machado', 'faca') > d('machado', 'espada')); assert.ok(d('machado', 'espada') > d('espada', 'espada')); assert.ok(d('espada', 'espada') > d('faca', 'espada')); assert.ok(d('machado', 'faca') < 1); });
test('velocidade de ataque: dificuldade, lutador, peso e vitórias contam', () => {
  const v = velocidadeDeAtaque, b = { nota: 6, peso: 2 }; assert.ok(v({ ...b, nota: 11 }) > v(b) && v(b) > v({ ...b, nota: 2 })); assert.ok(v({ ...b, lutador: true }) > v(b)); assert.ok(v({ ...b, peso: 1 }) > v(b) && v(b) > v({ ...b, peso: 3 }));
  assert.ok(v({ ...b, vitorias: 1 }) > v(b)); assert.equal(v({ ...b, vitorias: 5 }), v({ ...b, vitorias: 20 }));
});
test('vitórias contam por arma, e armadilha não conta', () => { const c = { arma: 'espada' }; contarVitoria(c, { tipo: 'golpe' }); contarVitoria(c, { tipo: 'perigo' }); c.arma = 'machado'; contarVitoria(c, { tipo: 'golpe' }); assert.deepEqual(c.vitoriasCom, { espada: 1, machado: 1 }); });
test('aparo por insistência: zero sem golpes, cresce a cada um e nunca é certeza', () => { assert.equal(chanceDeAparar(0), 0); for (let i = 1; i < 6; i++) assert.ok(chanceDeAparar(i) > chanceDeAparar(i - 1)); assert.ok(chanceDeAparar(50) < 1); });
test('tranco diminui a cada golpe seguido, sem sumir', () => { assert.equal(trancoDoGolpe(0), 1); for (let i = 1; i < 5; i++) assert.ok(trancoDoGolpe(i) < trancoDoGolpe(i - 1)); assert.ok(trancoDoGolpe(99) > 0); });
test('arma leve não interrompe golpe de arma mais pesada; o forte vale um peso a mais', () => { assert.ok(seguraOGolpe(p('machado'), p('faca'))); assert.ok(seguraOGolpe(p('espada'), p('faca'))); assert.ok(!seguraOGolpe(p('espada'), p('espada'))); assert.ok(!seguraOGolpe(p('faca'), p('machado'))); assert.ok(!seguraOGolpe(p('machado'), p('espada'), true)); });
