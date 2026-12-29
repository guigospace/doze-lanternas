// preparar.js — monta o estado do jogo para começar em qualquer capítulo (modo debug).
import { estadoNovo, definirTributo, parceiro } from '../core/estado.js';
import { IDS_HABILIDADES } from '../dados/habilidades.js';
import { aliarAoJogador, aliancasDe } from '../dados/aliancas.js';
import { sorteador } from '../core/util.js';
import { fraquezaDe } from '../capitulos/trem/dossie.js';
/** Lista do painel: [id, nome, capítulo, parâmetros]. */
export const CAPITULOS = [
  ['prologo', 'Prólogo', 'prologo'], ['criador', 'Criação do tributo', 'criador'], ['distrito', '1. Distrito', 'distrito'], ['cerimonia', '1. Cerimônia', 'distrito', { cerimonia: 1 }], ['trem', '2. Trem', 'trem'], ['capital', '3. Capital', 'capital'], ['entrevista', '3. Entrevista', 'entrevista'], ['exibicao', '4. Sala de Exibição', 'exibicao'],
  ['arena', '5. Arena, com abertura', 'arena'], ['arenaJa', '5. Arena, direto na luta', 'arena', { livre: 1 }], ['final', '6. Vitória', 'final'], ['derrota', 'Derrota', 'derrota'], ['epilogo', 'Epílogo', 'epilogo'],
];
export const ATOS = { volta: 'Volta para casa', casa: 'Casa da família do parceiro', depois: 'Um ano depois', familia: 'Final da família: o dia', sorteio: 'Final da família: a cerimônia', futuro: 'Imagem final', resumo: 'Resumo' };
export const NIVEIS = { normal: 'Do distrito', medio: 'Todos em 5', max: 'Todos em 10' };
export const OPCOES = { nome: 'Teste', distrito: 4, corpo: 'f', semente: '', niveis: 'normal', aliados: 0, relacao: 'neutro', bioma: '', discurso: 'agradecer', ato: 'volta', manter: false };
export function nivelar(h, qual) { if (qual !== 'normal') for (const i of IDS_HABILIDADES) h[i] = qual === 'max' ? 10 : 5; }
/** As mortes da arena, para as telas do fim: todos menos `sobram`. */
function mortes(e, sobram, relacao, jogadorMorre) {
  const r = sorteador(e.semente + 'debug'), p = parceiro(e), outros = r.embaralhar(e.elenco.filter((t) => !t.ehJogador)), ficam = new Set((relacao === 'matou' ? outros.filter((t) => t !== p) : outros).slice(0, sobram)), quem = (t) => ({ nome: t.nomeCompleto || t.nome, distrito: t.distrito, ehJogador: !!t.ehJogador, ehCriatura: false });
  const morrem = outros.filter((t) => !ficam.has(t)); let meus = 0; e.mortes = morrem.map((t, i) => {
    t.vivo = false; const eu = t === p ? relacao === 'matou' : i % 6 === 2, por = eu ? e.tributo : r.chance(.7) ? r.de(outros.filter((x) => x !== t)) : null; if (eu) meus++;
    return { id: t.id, nome: t.nomeCompleto || t.nome, distrito: t.distrito, ehJogador: false, dia: 1 + Math.floor(i / 6), por: por && quem(por), causa: por ? 'golpe' : 'perigo criado pelos Arquitetos' };
  });
  if (jogadorMorre) { e.tributo.vivo = false; const por = r.de([...ficam]); e.mortes.push({ id: 'jogador', nome: e.tributo.nomeCompleto, distrito: e.tributo.distrito, ehJogador: true, dia: 3, por: quem(por), causa: 'golpe' }); e._algoz = por; }
  e.estatisticas = { eliminacoes: meus, dias: jogadorMorre ? 3 : 4, danoCausado: 320, presentes: 2 };
}
/** Devolve { estado, cap, par } prontos para jogo.irPara. `atual` é o estado em uso, aproveitado se o.manter. */
export function preparar(id, o, atual) {
  const [, , cap, fixos = {}] = CAPITULOS.find((c) => c[0] === id), par = { ...fixos }, manter = o.manter && !!atual?.tributo, semente = o.semente.trim() || Math.floor(Math.random() * 1e9);
  if (['prologo', 'criador'].includes(cap)) return { estado: { ...estadoNovo(), semente }, cap, par };
  let e = atual;
  if (!manter) {
    e = definirTributo({ ...estadoNovo(), semente }, { nome: o.nome.trim() || 'Teste', distritoId: +o.distrito, config: { hair: o.corpo === 'f' ? 'long' : 'short', hairColor: '2B1E1A', skin: 'C98E6B', breasts: o.corpo === 'f' } });
    e.entrevista = { carisma: .4, intimidacao: .4, astucia: .4, respostas: [] }; e.lacos = { parceiro: .5, mentor: .5 }; nivelar(e.tributo.habilidades, o.niveis);
    const p = parceiro(e), fila = [...e.elenco].filter((t) => !t.ehJogador).sort((a, b) => (b === p) - (a === p)); for (const t of fila) if (aliancasDe(e).jogador.membros.length < +o.aliados) aliarAoJogador(e, t.id);
    /* depois do trem, já com cinco estudados (aliados primeiro) e um alvo, para dar para testar */ if (!['distrito', 'trem'].includes(cap)) { const al = aliancasDe(e).jogador.membros, l = fila.filter((t) => al.includes(t.id)).concat(fila.filter((t) => !al.includes(t.id) && t !== p)).slice(0, 5); for (const t of l) { t.estudado = true; t.fraqueza = fraquezaDe(t); } const x = l.find((t) => !al.includes(t.id)); if (x && cap === 'arena') e.aposta = { id: x.id }; }
  }
  if (cap === 'arena' && o.bioma) par.bioma = o.bioma;
  if (['final', 'epilogo'].includes(cap)) {
    if (!(manter && e.resultado?.venceu)) { for (const t of e.elenco) t.vivo = true; mortes(e, 0, o.relacao, false); e.aliancaParceiro = o.relacao === 'aliado'; e.resultado = { venceu: true, dias: 4, posicao: 1, causa: '' }; }
    if (cap === 'epilogo') { par.ato = o.ato; e.discurso = ['familia', 'sorteio'].includes(o.ato) ? 'voltar' : o.discurso; }
  } else if (cap === 'derrota') {
    if (!(manter && e.resultado && !e.resultado.venceu)) { for (const t of e.elenco) t.vivo = true; mortes(e, 7, o.relacao, true); e.resultado = { venceu: false, dias: 3, posicao: 8, causa: `lutando contra ${e._algoz.nome}, do distrito ${e._algoz.distrito}` }; delete e._algoz; }
  } else { for (const t of e.elenco) t.vivo = true; e.tributo.vivo = true; e.resultado = null; e.mortes = []; e.estatisticas = { eliminacoes: 0, dias: 0, danoCausado: 0, presentes: 0 }; }
  return { estado: e, cap, par };
}
