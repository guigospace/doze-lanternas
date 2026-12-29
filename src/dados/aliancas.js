// aliancas.js — regras de aliança usadas pela Sala de Exibição e pela arena. Tudo mora em estado.aliancas (salvo).
import { PERSONALIDADES } from './tributos.js';
import { estiloDe, indole } from './estilos.js';
import { ESTUDO_ALIANCA } from './estudo.js';
import { sorteador, limitar } from '../core/util.js';
export const MAX_ALIADOS = 3, FORCA_INICIAL = 50;   // força do laço: 0..100
export const ACORDOS = { batalha: { nome: 'Lutar ali mesmo', texto: 'Quando só sobrar a aliança, a luta começa na hora.' }, cacada: { nome: 'Fugir e caçar', texto: 'Quando só sobrar a aliança, cada um foge para um canto e depois todos se caçam.' } };
/** jogador: { membros: [ids], forca: { id: 0..100 }, acordo }, grupos: [{ id, membros: [ids], forca }] só de rivais. */
export const aliancasNovas = () => ({ jogador: { membros: [], forca: {}, acordo: null }, grupos: [], recusas: [] });
export const aliancasDe = (e) => (e.aliancas ??= aliancasNovas());
/** O quanto este tributo gosta de se aliar, 0..1. Fixo por tributo. */
export function propensao(t) { if (t.propensao == null) { const p = indole(t, PERSONALIDADES[t.personalidade]); t.propensao = Math.round(limitar(.2 + ({ carismatico: .15, sobrevivente: -.12, cacador: -.12, camper: -.12, furtivo: -.2, traidor: .25, protetor: .05, ladrao: -.05, vingativo: 0, incendiario: -.08 }[estiloDe(t)] || 0) + p.lealdade * .55 + p.cautela * .15 - p.agressividade * .2 + sorteador(t.id + t.nome + 'alianca').entre(-.12, .12), .05, .95) * 100) / 100; } return t.propensao; }
export const nomePropensao = (t) => { const p = propensao(t); return p > .6 ? 'Gosta de se aliar' : p > .35 ? 'Pode se aliar' : 'Prefere ficar só'; };
/** Aspecto que mais aparece no jogador: 'carisma' | 'astucia' | 'intimidacao'. */
export function aspectoDominante(e) { const v = e.entrevista || {}; return v.dominante || ['carisma', 'astucia', 'intimidacao'].reduce((a, b) => ((v[b] || 0) > (v[a] || 0) ? b : a)); }
const BONUS = { carisma: .28, astucia: .08, intimidacao: -.15 };
// ---- relações secretas: nunca aparecem na tela; o jogador só descobre pelas reações
const guardadas = new WeakMap();
/** { rival: { id: id }, amigo: { id: id } } entre os tributos, sempre iguais na mesma partida. Rivais e amigos vêm em pares, nunca do mesmo distrito. */
export function relacoes(e) {
  let x = guardadas.get(e.elenco); if (x?.semente === e.semente) return x; const r = sorteador(e.semente + 'relacoes'), casa = e.elenco.find((t) => t.distrito === e.tributo.distrito && !t.ehJogador), todos = e.elenco.filter((t) => !t.ehJogador && t !== casa);
  const pares = (evita) => { for (let v = 0; v < 300; v++) { const l = r.embaralhar(todos.slice()), m = {}; let ok = true; for (let i = 0; i + 1 < l.length; i += 2) { if (l[i].distrito === l[i + 1].distrito || evita?.[l[i].id] === l[i + 1].id) { ok = false; break; } m[l[i].id] = l[i + 1].id; m[l[i + 1].id] = l[i].id; } if (ok) return m; } return {}; };
  const rival = pares(), amigo = pares(rival); if (casa) { rival[casa.id] = r.de(todos).id; amigo[casa.id] = r.de(todos.filter((t) => t.id !== rival[casa.id])).id; }
  x = { semente: e.semente, casa: casa?.id, rival, amigo }; guardadas.set(e.elenco, x); return x;
}
export const seDetestam = (e, a, b) => { const { rival } = relacoes(e); return rival[a] === b || rival[b] === a; };
/** Aliado do jogador que este tributo não suporta: por causa dele, recusa sempre. O conterrâneo do jogador é a exceção: nunca recusa por isso. */
export function barradoPor(e, id) { return id === relacoes(e).casa ? null : aliancasDe(e).jogador.membros.find((m) => seDetestam(e, m, id)) ?? null; }
/** Quem deixa de querer aliança se o jogador se aliar com `id`. */
export const contrariados = (e, id) => e.elenco.filter((t) => !t.ehJogador && t.id !== id && t.id !== relacoes(e).casa && seDetestam(e, id, t.id)).map((t) => t.id);
/** Chance 0..1 de aceitar a aliança. `extra` vem da conversa (−.3 a +.3). Com o conterrâneo é muito mais fácil: nunca menos de 65%. */
export function chanceDeAlianca(e, t, extra = 0) {
  if (barradoPor(e, t.id)) return 0; const b = BONUS[aspectoDominante(e)]; if (t.distrito === e.tributo.distrito) return limitar(propensao(t) + Math.max(0, b) + .4 + (e.lacos?.parceiro || 0) * .25 + extra, .65, .98);
  const amigos = aliancasDe(e).jogador.membros.some((m) => relacoes(e).amigo[m] === t.id) ? .15 : 0; return limitar(propensao(t) + b + amigos + (t.estudado ? ESTUDO_ALIANCA : 0) + extra, .03, .97);
}
export const ehAliado = (e, id) => aliancasDe(e).jogador.membros.includes(id);
export function aliarAoJogador(e, id, forca = FORCA_INICIAL) { const j = aliancasDe(e).jogador; if (j.membros.includes(id) || j.membros.length >= MAX_ALIADOS || barradoPor(e, id)) return false; for (const g of e.aliancas.grupos) g.membros = g.membros.filter((m) => m !== id); e.aliancas.grupos = e.aliancas.grupos.filter((g) => g.membros.length > 1); j.membros.push(id); j.forca[id] = limitar(forca, 0, 100); if (e.aposta?.id === id) e.aposta = null; return true; }
export function desfazerComJogador(e, id) { const j = aliancasDe(e).jogador; j.membros = j.membros.filter((m) => m !== id); delete j.forca[id]; }
/** Soma ao laço; devolve a força nova. */
export function mudarForca(e, id, q) { const j = aliancasDe(e).jogador; if (!j.membros.includes(id)) return 0; return (j.forca[id] = limitar((j.forca[id] ?? FORCA_INICIAL) + q, 0, 100)); }
export const nomeForca = (f) => (f >= 75 ? 'Forte' : f >= 45 ? 'Firme' : f >= 20 ? 'Frágil' : 'Por um fio');
/** Alianças entre rivais (2 ou 3 membros), sem quem já está com o jogador. Chamada ao sair da Sala de Exibição, ou pela arena se ainda não houver. */
export function formarGrupos(e) { const a = aliancasDe(e), r = sorteador(e.semente + 'grupos'), livres = r.embaralhar(e.elenco.filter((t) => !t.ehJogador && !a.jogador.membros.includes(t.id)).slice()).sort((x, y) => propensao(y) - propensao(x)), n = r.int(4, 5); a.grupos = []; for (let i = 0; i < n && livres.length > 2; i++) { const g = [livres.shift()], q = r.chance(.4) ? 2 : 1; for (let k = 0; k < q; k++) { const c = livres.findIndex((t) => t.distrito === g[0].distrito); const o = livres.map((t, y) => y).filter((y) => !g.some((m) => seDetestam(e, m.id, livres[y].id))).slice(0, 5); if (c >= 0 && k === 0) g.push(livres.splice(c, 1)[0]); else if (o.length) g.push(livres.splice(r.de(o), 1)[0]); } if (g.length < 2) continue; a.grupos.push({ id: 'g' + i, membros: g.map((t) => t.id), forca: r.int(35, 75) }); } return a.grupos; }
/** Para mostrar na tela: propensão em 1 a 3 lanternas e chance em palavras. */
export const lanternasPropensao = (t) => { const p = propensao(t); return p > .6 ? 3 : p > .35 ? 2 : 1; };
export const nomeChance = (p) => (p <= 0 ? 'Nenhuma' : p >= .75 ? 'Muito boas' : p >= .5 ? 'Boas' : p >= .28 ? 'Poucas' : 'Quase nenhuma');
/** O que o aspecto do jogador faz com as conversas. */
export const EFEITO_ASPECTO = { carisma: 'Seu carisma facilita as alianças.', astucia: 'Sua astúcia ajuda um pouco nas alianças.', intimidacao: 'Seu jeito intimidador dificulta as alianças.' };
export function recusou(e, id) { const a = aliancasDe(e); return (a.recusas ??= []).includes(id); }
export function anotarRecusa(e, id) { if (!recusou(e, id)) e.aliancas.recusas.push(id); }
/** Nota 1 a 12 dos Arquitetos: a demonstração pesa mais, e o nível da habilidade completa. */
export const notaDosArquitetos = (demo, nivel) => Math.round(limitar(1 + 7.4 * limitar(demo, 0, 1) + 3.6 * limitar((nivel - 1) / 9, 0, 1), 1, 12));
