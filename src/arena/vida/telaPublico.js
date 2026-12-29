// telaPublico.js — a folha "O que o público gosta": opinião de agora, regras dos presentes, últimas ações e a lista inteira. Lê estado.publico.
import { ACOES, NIVEIS, ESQUECE, nivelDaOpiniao, comSinal } from '../../dados/patrocinadores.js';
const linha = (q, texto, fim = '') => `<li class="${q > 0 ? 'bom' : 'ruim'}"><b>${comSinal(q)}</b><span>${texto}</span>${fim}</li>`;
export function htmlPublico(jogo) {
  const p = jogo.estado.publico || { pop: 0, historico: [] }, n = nivelDaOpiniao(p.pop), l = Object.values(ACOES).sort((a, b) => Math.abs(b.q) - Math.abs(a.q)), pres = (k) => (k ? `até ${k} ${k > 1 ? 'presentes' : 'presente'} por dia` : 'nenhum presente');
  return `<div class="pub"><section><h3>Opinião: ${n.nome} <small>${Math.round(p.pop)} de 100</small></h3><div class="barra"><i style="width:${Math.round(p.pop)}%"></i>${NIVEIS.slice(1).map((x) => `<u style="left:${x.de}%"></u>`).join('')}</div>
    <ul class="niv">${NIVEIS.map((x) => `<li class="${x === n ? 'on' : ''}"><b>${x.nome}</b><small>${x.de ? `a partir de ${x.de}` : `menos de ${NIVEIS[1].de}`}: ${pres(x.presentes)}</small></li>`).join('')}</ul>
    <p>Os presentes só chegam quando você precisa de algo. Quem é adorado recebe os melhores. Com o tempo o público esquece: a opinião cai ${ESQUECE} pontos por dia.</p>
    <h3>Últimas reações</h3><ul>${p.historico.slice(0, 5).map((x) => linha(x.q, ACOES[x.acao].texto, `<small>dia ${x.dia}, ${x.hora}h</small>`)).join('') || '<li class="nada">O público ainda não reagiu a nada.</li>'}</ul></section>
    <section><h3>O público gosta</h3><ul>${l.filter((a) => a.q > 0).map((a) => linha(a.q, a.texto)).join('')}</ul><h3>O público detesta</h3><ul>${l.filter((a) => a.q < 0).map((a) => linha(a.q, a.texto)).join('')}</ul></section></div>`;
}
