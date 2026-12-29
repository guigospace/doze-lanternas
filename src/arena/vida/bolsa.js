// bolsa.js — as contas da bolsa, sem tela nem som: juntar pilhas, organizar, definir atalho e trocar com o baú. Nada aqui cria nem perde item.
// `espacos` é a lista de espaços (entrada { id, n, q?, dur? } ou null); os seis primeiros são os atalhos. As funções mexem na própria lista e
// mantêm o mesmo objeto de cada entrada, porque é por ele que o jogo sabe o que está na mão.
import { ITENS } from '../../dados/itens.js';
export const ATALHOS = 6;
const VEZ = ['arma', 'cura', 'agua', 'comida', 'armadilha', 'luz', 'ferramenta'], ORDEM = [...VEZ, 'roupa', 'municao', 'material'], CATALOGO = Object.keys(ITENS);
const tipo = (e) => ITENS[e.id].tipo, pilha = (id) => ITENS[id].pilha;
/** Dá para acionar direto da bolsa? Só isso faz sentido num atalho. */
export const usavel = (id) => ['arma', 'roupa', 'comida', 'agua', 'cura', 'luz', 'armadilha'].includes(ITENS[id].tipo) || !!ITENS[id].posiciona || id === 'cantil';
/** Passa de uma pilha para outra igual o que couber; a qualidade vira a média. Devolve quantos passaram. */
export function juntar(de, para) {
  const k = de.id === para.id && pilha(de.id) > 1 ? Math.max(0, Math.min(de.n, pilha(de.id) - para.n)) : 0; if (!k) return 0;
  if (de.q !== undefined || para.q !== undefined) para.q = ((para.q ?? .5) * para.n + (de.q ?? .5) * k) / (para.n + k);
  para.n += k; de.n -= k; return k;
}
/** Põe o item do espaço a no espaço b: junta se for igual, senão os dois trocam de lugar. */
export function trocarLugar(espacos, a, b) {
  const x = espacos[a], y = espacos[b]; if (a === b || !x || b < 0 || b >= espacos.length) return false;
  if (y?.id === x.id && pilha(x.id) > 1) { const k = juntar(x, y); if (!x.n) espacos[a] = null; return k > 0; }
  espacos[a] = y ?? null; espacos[b] = x; return true;
}
/** Junta as pilhas iguais e ordena por tipo. O que dá para usar e já está num atalho não sai do lugar; atalho vazio recebe um item de cada tipo. */
export function organizar(espacos) {
  const fixo = (i) => i < ATALHOS && !!espacos[i] && usavel(espacos[i].id), foto = () => espacos.map((e) => e && `${CATALOGO.indexOf(e.id)}:${e.n}:${e.dur}`).join(), antes = foto();
  const cheios = espacos.map((e, i) => i).filter((i) => espacos[i]), vez = [...cheios.filter(fixo), ...cheios.filter((i) => !fixo(i))];
  vez.forEach((a, k) => { for (const b of vez.slice(k + 1)) if (espacos[a] && espacos[b]) { juntar(espacos[b], espacos[a]); if (!espacos[b].n) espacos[b] = null; } });
  const soltos = []; espacos.forEach((e, i) => { if (e && !fixo(i)) { soltos.push(e); espacos[i] = null; } });
  soltos.sort((a, b) => ORDEM.indexOf(tipo(a)) - ORDEM.indexOf(tipo(b)) || CATALOGO.indexOf(a.id) - CATALOGO.indexOf(b.id) || b.n - a.n || (b.dur ?? 0) - (a.dur ?? 0));
  const poe = (e, de, ate) => { for (let i = de; i < ate; i++) if (!espacos[i]) { espacos[i] = e; soltos.splice(soltos.indexOf(e), 1); return true; } return false; };
  for (const t of VEZ) if (!espacos.slice(0, ATALHOS).some((e) => e && tipo(e) === t)) { const e = soltos.find((x) => tipo(x) === t && usavel(x.id)); if (e) poe(e, 0, ATALHOS); }
  for (const e of [...soltos]) poe(e, ATALHOS, espacos.length) || poe(e, 0, ATALHOS);
  return foto() !== antes;
}
/** Põe o item x do baú no espaço i. O que estava ali vai para o baú, no lugar dele. Devolve { n, saiu } ou null se não dá.
 *  novo(x, n) monta a entrada da bolsa. */
export function trocarComBau(espacos, lista, x, i, novo = (y, n) => ({ ...y, n })) {
  const a = lista.indexOf(x), e = espacos[i] ?? null; if (a < 0 || !(i >= 0 && i < espacos.length) || x.id === 'mochila') return null;
  if (e?.id === x.id && pilha(x.id) > 1) { const n = juntar(x, e); if (!x.n) lista.splice(a, 1); return n ? { n, saiu: null } : null; }
  const n = Math.min(x.n, pilha(x.id)), sobra = x.n - n; espacos[i] = novo(x, n); x.n = sobra;
  lista.splice(sobra ? a + 1 : a, sobra ? 0 : 1, ...(e ? [e] : [])); return { n, saiu: e };
}
/** Leva o item do baú direto para um atalho. Quem estava no atalho muda para um espaço vazio; só vai para o baú se a bolsa estiver cheia. */
export function bauNoAtalho(espacos, lista, x, k, novo) {
  if (!lista.includes(x) || x.id === 'mochila') return null; const e = espacos[k], v = espacos.indexOf(null);
  if (e && v >= 0 && !(e.id === x.id && pilha(x.id) > 1)) { espacos[v] = e; espacos[k] = null; }
  return trocarComBau(espacos, lista, x, k, novo);
}
/** Onde o foco para quando o espaço i esvazia: o próximo item, ou o anterior se não há mais nenhum. */
export function proximo(espacos, i) {
  for (let k = i; k < espacos.length; k++) if (espacos[k]) return k; for (let k = i - 1; k >= 0; k--) if (espacos[k]) return k; return Math.max(0, i);
}
