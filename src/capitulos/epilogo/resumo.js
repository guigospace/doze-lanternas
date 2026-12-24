// resumo.js — números da partida, quem matou quem e créditos.
import '../final/mortes.css';
import { listaDeMortes } from '../final/mortes.js';
import { estadoNovo } from '../../core/estado.js';
import { FUTUROS } from './futuros.js';
export function resumo(ctx) {
  const { jogo, e, t, disc } = ctx, s = e.estatisticas, dias = e.resultado?.dias || s.dias || 1, pl = (n, a, b) => (n === 1 ? a : b); if (ctx.imagem) ctx.imagem.resumo = true;
  const el = jogo.ui.el('div', { id: 'epilogo', class: 'interativo', html: `<div><h1>Fim</h1><p>${jogo.ui.escapar(t.nome)}: ${(FUTUROS[disc] ?? FUTUROS.agradecer).titulo}.</p><div class="lanternas" role="img" aria-label="Vinte e três lanternas apagadas e uma acesa">${Array.from({ length: 24 }, (_, i) => `<i class="${i === 23 ? (disc === 'desafiar' ? '' : 'on') : disc === 'lembrar' ? 'h' : ''}"></i>`).join('')}</div>
    <dl><dt>${dias}</dt><dd>${pl(dias, 'dia', 'dias')} na arena</dd><dt>${s.eliminacoes}</dt><dd>${pl(s.eliminacoes, 'rival vencido', 'rivais vencidos')} por ${jogo.ui.escapar(t.nome)}</dd><dt>${s.presentes}</dt><dd>${pl(s.presentes, 'presente recebido', 'presentes recebidos')}</dd><dt>${Math.round(s.danoCausado || 0)}</dt><dd>de dano causado</dd></dl>
    ${listaDeMortes(jogo)}
    <h2>Doze Lanternas</h2><p class="creditos">Personagens, mundo, texto e música originais. Feito com guigo-voxel-engine, guigo-voxel-character-creator e guigo-voxel-creature-creator, sobre guigo-voxel-rig e Three.js. Letras: Grenze Gotisch e Alegreya Sans.</p><button class="botao brasa">Voltar ao título</button></div>` });
  const bt = el.querySelector('button'); bt.focus({ preventScroll: true }); bt.onclick = () => { if (jogo.trocando) return; jogo.audio.tocar('sino', { vol: .5 }); jogo.apagarSalvo(); jogo.estado = estadoNovo(); jogo.irPara('titulo'); };
}
