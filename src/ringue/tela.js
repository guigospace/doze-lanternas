// tela.js — o que aparece na tela no ringue: escolha da luta, vidas, contagem, pausa e resumo. Usado pela Sala de Exibição e pela página de teste.
import './ringue.css';
import { ARMAS, DIFICULDADES, ESTILOS, ITENS, levaEscudo } from './opcoes.js';
const ICONE = { punhos: '✊', escudo: '🛡️' };
export const iconeDe = (id) => ITENS[id]?.icone || ICONE[id] || '';
const nomeDaArma = (id) => (id === 'punhos' ? 'Punhos' : ITENS[id].nome);
/** Grupo de botões em que um fica ligado. */
export const grupo = (k, titulo, l, v) => `<div class="rg-linha" role="group" aria-label="${titulo}"><span>${titulo}</span><div>${l.map(([id, nome, ic = '']) => `<button type="button" data-k="${k}" data-v="${id}" class="${String(v) === String(id) ? 'on' : ''}" aria-pressed="${String(v) === String(id)}">${ic ? `<i>${ic}</i>` : ''}${nome}</button>`).join('')}</div></div>`;
export const armas = () => ARMAS.map((a) => [a, nomeDaArma(a), iconeDe(a)]);
export const estilos = () => [['variado', 'Variado', '🎲'], ...Object.entries(ESTILOS).map(([k, e]) => [k, e.nome, e.icone])];
export const dificuldades = () => Object.entries(DIFICULDADES).map(([k, d]) => [k, d.nome]);
export const simNao = (n = 'Não', s = 'Sim') => [['0', n], ['1', s]];
const sobre = (op) => (ESTILOS[op.estilo] ? `${ESTILOS[op.estilo].nome}: ${ESTILOS[op.estilo].frase}.` : 'Variado: cada holograma luta de um jeito.');
/** Painel que o Esc também fecha. pinta(el) refaz o conteúdo; acoes: clique em [data-a]. Devolve a ação escolhida. */
export function painel(jogo, id, html, { esc = null, aoMexer = null, espera = 0, foco = '[data-a].brasa' } = {}) {
  return new Promise((ok) => {
    const p = jogo.ui.painel(html()), t0 = performance.now(); p.el.id = id; const pronto = () => performance.now() - t0 >= espera, focar = () => p.el.isConnected && !p.el.contains(document.activeElement) && p.el.querySelector(foco)?.focus({ preventScroll: true });
    const fim = (v) => { removeEventListener('keydown', tecla, true); jogo.ui.pendentes.delete(largar); clearTimeout(rel); p.fechar(); ok(v); }, largar = () => fim(null), tecla = (e) => { if (e.code !== 'Escape' || e.repeat || jogo.pausado || jogo.atributos.aberto || !esc) return; e.stopImmediatePropagation(); jogo.entrada.consumir('Escape'); if (pronto()) fim(esc); };
    addEventListener('keydown', tecla, true); jogo.ui.pendentes.add(largar); const rel = setTimeout(focar, espera);
    p.el.oninput = (e) => { const { k } = e.target.dataset; if (k) aoMexer(k, e.target.value, p.el); };
    p.el.onclick = (e) => { const b = e.target.closest('button'); if (!b || !pronto()) return; jogo.audio.tocar('clique'); if (b.dataset.a) return fim(b.dataset.a); if (!b.dataset.k) return; aoMexer(b.dataset.k, b.dataset.v); const { k, v } = b.dataset, y = p.el.scrollTop; p.el.innerHTML = html(); p.el.scrollTop = y; p.el.querySelector(`[data-k="${k}"][data-v="${v}"]`)?.focus({ preventScroll: true }); };
  });
}
/** Escolha da luta. Muda op no lugar; devolve true se é para lutar. */
export async function escolherLuta(jogo, op, { voltar = 'Agora não' } = {}) {
  const html = () => `<h2>Treinar combate</h2><p>Lute quantas vezes quiser. O treino não gasta nada, não sobe habilidades e ninguém se machuca.</p>
    ${grupo('arma', 'Sua arma', armas(), op.arma)}${grupo('estilo', 'Holograma', estilos(), op.estilo)}<small class="rg-sobre">${sobre(op)}</small>
    <div class="rg-dupla">${grupo('quantos', 'Quantos', [1, 2, 3].map((n) => [n, n]), op.quantos)}${grupo('dificuldade', 'Dificuldade', dificuldades(), op.dificuldade)}${levaEscudo(op.arma) ? grupo('escudo', 'Escudo', simNao('Sem', 'Com'), +!!op.escudo) : ''}</div>
    <div class="rg-fim"><button class="botao brasa" data-a="lutar">Lutar</button><button class="botao" data-a="sair">${voltar}</button></div>`;
  return await painel(jogo, 'rg-menu', html, { esc: 'sair', aoMexer: (k, v) => { op[k] = k === 'quantos' ? +v : k === 'escudo' ? v === '1' : v; } }) === 'lutar';
}
export const COMANDOS = [['Botão esquerdo', 'atacar; segure para o golpe forte'], ['Botão direito', 'bloquear; no último instante, apara'], ['Q', 'esquivar'], ['R', 'travar o alvo'], ['Shift', 'correr'], ['Espaço', 'pular'], ['C', 'agachar']];
export const ajuda = (jogo) => (jogo.entrada.tq || jogo.entrada.gp ? '' : `<div class="rg-ajuda">${COMANDOS.map(([t, x]) => `<span><b class="tecla fixo">${t}</b> ${x}</span>`).join('')}</div>`);
/** Devolve 'continuar', 'denovo', 'mudar', 'opcoes' ou 'sair'. */
export const pausa = (jogo) => painel(jogo, 'rg-pausa', () => `<h2>Treino parado</h2>${ajuda(jogo)}<div class="rg-pilha"><button class="botao brasa" data-a="continuar">Continuar</button><button class="botao" data-a="denovo">Recomeçar</button><button class="botao" data-a="mudar">Mudar a luta</button><button class="botao" data-a="opcoes">Som e opções</button><button class="botao" data-a="sair">Sair do ringue</button></div>`, { esc: 'continuar' });
const relogio = (s) => (s < 60 ? `${s.toFixed(1).replace('.', ',')} s` : `${Math.floor(s / 60)} min ${Math.floor(s % 60)} s`);
/** Resumo da luta. Devolve 'denovo', 'mudar' ou 'sair'. sair = null: sem esse botão. */
export const resumo = (jogo, f, { mudar = 'Mudar a luta', sair = 'Sair do ringue' } = {}) => painel(jogo, 'rg-resumo', () => `<h2>${f.venceu ? 'Você venceu!' : 'Você caiu'}</h2><p>${f.venceu ? 'Os hologramas se desfizeram.' : 'É só treino: na próxima luta você começa inteiro.'}</p><dl>${[['Tempo', relogio(f.tempo)], ['Golpes acertados', f.acertos], ['Esquivas perfeitas', f.perfeitas], ['Aparos', f.aparos], ['Dano causado', Math.round(f.causado)], ['Dano sofrido', Math.round(f.sofrido)]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl><div class="rg-fim"><button class="botao brasa" data-a="denovo">Lutar de novo</button><button class="botao" data-a="mudar">${mudar}</button>${sair ? `<button class="botao" data-a="sair">${sair}</button>` : ''}</div>`, { esc: sair ? 'sair' : 'mudar', espera: 650 });

/** Vidas dos dois lados e a contagem. */
export class Hud {
  constructor(jogo, ringue) {
    this.jogo = jogo; this.r = ringue; this.el = jogo.ui.el('div', { id: 'rg-hud', html: '<div class="rg-eles"></div><div class="rg-eu"><b></b><div class="barra vida"><i></i></div><div class="barra fol"><i></i></div></div><div class="rg-conta"></div>' });
    const q = (s) => this.el.querySelector(s); this.eles = q('.rg-eles'); this.nome = q('.rg-eu b'); this.vida = q('.rg-eu .vida i'); this.fol = q('.rg-eu .fol i'); this.conta = q('.rg-conta'); this.chave = ''; this.tLute = 0;
  }
  atualizar(dt) {
    const { r } = this, eu = r.eu, l = r.rivais, h = this.jogo.ui.escapar, k = l.map((c) => c.nome + !!c.aliado).join(); if (k !== this.chave) { this.chave = k; this.eles.innerHTML = l.map((c) => `<div class="${c.aliado ? 'amigo' : ''}"><span>${ESTILOS[c.ficha.estilo].icone} ${h(c.nome)}</span><div class="barra"><i></i></div></div>`).join(''); this.eles.dataset.n = l.length; }
    l.forEach((c, i) => { const e = this.eles.children[i]; e.classList.toggle('fora', !c.vivo); e.querySelector('i').style.width = c.vida / c.vidaMax * 100 + '%'; });
    this.nome.textContent = `Você: ${nomeDaArma(eu.arma)}${eu.escudo ? ' e escudo' : ''}`; this.vida.style.width = eu.vida / eu.vidaMax * 100 + '%'; this.fol.style.width = eu.folego / eu.folegoMax * 100 + '%'; this.fol.parentNode.classList.toggle('pouco', eu.folego < 24);
    const f = r.partida.fase; if (f === 'contagem') { const n = Math.max(1, Math.ceil(r.contagem / .8)); this.tLute = .8; if (this.n !== n) { this.n = n; this.conta.textContent = n; this.jogo.audio.nota(520, .12, { onda: 'triangle', vol: .14 }); } } else if (this.n) { this.n = 0; this.conta.textContent = f === 'jogo' ? 'Lute!' : ''; if (f === 'jogo') this.jogo.audio.nota(880, .3, { onda: 'triangle', vol: .18 }); } else if (this.tLute > 0 && (this.tLute -= dt) <= 0) this.conta.textContent = '';
  }
  mostrar(s) { this.el.style.display = s ? '' : 'none'; }
  dispose() { this.el.remove(); }
}
