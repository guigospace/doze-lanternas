// Geração da arena (sem parte visual): determinismo, pedestais, água, alcance e recursos, nos seis biomas.
import test from 'node:test';
import assert from 'node:assert/strict';
import { gerarArena, celula, N, PASSO, NIVEL_AGUA, ANDA, RAIO } from '../src/arena/mundo/gerar.js';
import { IDS_BIOMAS, RECURSOS, PLANTAS } from '../src/arena/mundo/biomas.js';
const SEMENTES = ['teste', 7, 41, 123456];
const resumo = (d) => JSON.stringify([Array.from(d.alt), Array.from(d.mato), d.recursos, d.plantas, d.marcos, d.caixas, d.pedestais]);
test('mesma semente, mesmo mapa; semente diferente, mapa diferente', () => {
  assert.equal(resumo(gerarArena({ semente: 'a1' })), resumo(gerarArena({ semente: 'a1' })));
  assert.notEqual(resumo(gerarArena({ semente: 'a1', bioma: 'gelo' })), resumo(gerarArena({ semente: 'a2', bioma: 'gelo' })));
  assert.ok(new Set(Array.from({ length: 40 }, (_, k) => gerarArenaId(k))).size >= 5);
});
const gerarArenaId = (k) => gerarArena({ semente: `s${k}` }).id;
for (const bioma of IDS_BIOMAS) for (const semente of SEMENTES) test(`${bioma} / ${semente}`, () => {
  const t0 = performance.now(), d = gerarArena({ semente, bioma }), ms = performance.now() - t0, h = (x, z) => d.alt[celula(x, z)], seco = (x, z) => h(x, z) * PASSO >= NIVEL_AGUA;
  assert.ok(ms < 4000, `geração em ${ms} ms`); assert.equal(d.id, bioma); assert.ok(d.subs.length >= 2 && d.subs.length <= 3);
  assert.equal(d.pedestais.length, 24);
  for (const p of d.pedestais) for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { assert.equal(h(p.x + a, p.z + b), h(0, 0)); assert.ok(seco(p.x, p.z)); }
  // de cada dez passos entre vizinhos, ao menos nove são andáveis; e onde há patamar, há penhasco de verdade
  let passos = 0, bons = 0, altos = 0; for (let k = N; k < N * N - N; k++) { if (Math.hypot(k % N - N / 2, Math.floor(k / N) - N / 2) > RAIO) continue; for (const v of [k + 1, k + N]) { const q = Math.abs(d.alt[v] - d.alt[k]); passos++; if (q <= ANDA) bons++; if (q >= 9) altos++; } }
  assert.ok(bons / passos > .9, `passos andáveis ${bons / passos}`); if (d.subs.some((s) => s.mesa)) assert.ok(altos > 40, `penhascos ${altos}`);
  let agua = 0, area = 0, ok = 0; for (let k = 0; k < N * N; k++) { const r = Math.hypot(k % N + .5 - N / 2, Math.floor(k / N) + .5 - N / 2); if (r > RAIO) continue; area++; if (d.alcance[k]) { ok++; if (d.alt[k] * PASSO < NIVEL_AGUA) agua++; } }
  assert.ok(agua > 60, `água alcançável: ${agua}`); assert.ok(ok / area > .85, `alcançável: ${(ok / area).toFixed(2)}`);
  assert.ok(d.marcos.length >= 5 && new Set(d.marcos.map((m) => m.tipo)).size === d.marcos.length); assert.ok(d.margens.length > 40);
  for (const m of d.marcos) assert.ok(Math.hypot(m.x, m.z) + 4 < RAIO);
  const solidas = d.plantas.filter((p) => p.r > 0);
  for (const e of d.recursos) { const k = celula(e.x, e.z); assert.ok(d.alcance[k], `${e.id} inalcançável`); if (e.planta === undefined) { assert.ok(seco(e.x, e.z), `${e.id} na água`); if (e.tipo !== 'resina') for (const p of solidas) assert.ok(Math.hypot(p.x - e.x, p.z - e.z) > Math.min(p.r, PLANTAS[p.modelo].e / 2) - .01, `${e.id} dentro de ${p.modelo}`); } }
  for (const c of d.caixas) assert.ok(seco(c.x, c.z) || d.marcos.some((m) => m.tipo === 'ponte' && Math.hypot(m.x - c.x, m.z - c.z) < 12), 'caixa na água');
  const n = {}; for (const e of d.recursos) n[e.tipo] = (n[e.tipo] || 0) + 1; for (const t of Object.keys(RECURSOS)) assert.ok(n[t] >= 10, `${t}: ${n[t]}`);
  if (semente === 'teste') console.log(bioma, Math.round(ms) + ' ms penhascos ' + altos, d.subs.map((s) => s.id).join('+'), 'água', agua, 'alcance', (ok / area).toFixed(2), 'plantas', d.plantas.length, 'enfeites', d.enfeites.length, 'mato', d.mato.reduce((a, b) => a + b), 'esc', d.esconderijos.length, JSON.stringify(n), 'max', Math.max(...d.alt) * PASSO);
});
