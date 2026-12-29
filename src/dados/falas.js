// falas.js — falas que se alternam: cada categoria só repete depois de esgotar todas. Os textos ficam em dados/falas/*.js.
import arena from './falas/arena.js';
import exibicao from './falas/exibicao.js';
import distrito from './falas/distrito.js';
import viagem from './falas/viagem.js';
import { sorteador } from '../core/util.js';
export const FALAS = { ...arena, ...exibicao, ...distrito, ...viagem };
/** Uma fala da categoria (ou de uma lista de categorias juntas), sem repetir até acabar (lembra em estado.falas).
 *  Troca {chave} por dados[chave]; {jogador} já vem do estado, e a fala que pede um dado que falta é deixada de lado. Sem falas: devolve `reserva`. */
export function falar(jogo, categoria, dados = {}, reserva = '') {
  const e = jogo.estado, ids = [categoria].flat(), D = { jogador: e.tributo?.nome, ...dados }, serve = (t) => [...t.matchAll(/\{(\w+)\}/g)].every((m) => D[m[1]] != null), usadas = (c) => ((e.falas ??= {})[c] ??= []);
  const todas = ids.flatMap((c) => (FALAS[c] ?? []).map((t, i) => ({ c, i, t }))).filter((x) => serve(x.t)); let t = reserva;
  if (todas.length) {
    let livres = todas.filter((x) => !usadas(x.c).includes(x.i));
    if (!livres.length) { const u = e.falas.ultima ?? {}; for (const c of ids) e.falas[c] = []; livres = todas.filter((x) => u[x.c] !== x.t); if (!livres.length) livres = todas; }   // recomeça sem repetir a última
    const x = livres[Math.floor(Math.random() * livres.length)]; usadas(x.c).push(x.i); (e.falas.ultima ??= {})[x.c] = x.t; t = x.t;
  }
  return t.replace(/\{(\w+)\}/g, (m, k) => D[k] ?? m);
}
/** Uma das versões de uma lista, sempre a mesma na mesma partida e diferente de uma partida para outra. chave: o que está sendo escolhido. */
export const variar = (jogo, chave, lista) => sorteador(`${jogo.estado.semente}-${chave}`).de(lista);
