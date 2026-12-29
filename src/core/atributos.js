// atributos.js — a ficha do tributo: habilidades, jeito, nota e aliados. Abre em qualquer capítulo e congela o jogo enquanto está na tela.
import './atributos.css';
import { createCharacter, portrait, disposePortraits } from 'guigo-voxel-character-creator';
import { HABILIDADES, IDS_HABILIDADES, NIVEL_MAX, habilidadesDoDistrito } from '../dados/habilidades.js';
import { distrito } from '../dados/distritos.js';
import { nomeForca } from '../dados/aliancas.js';
import { genero } from './estado.js';
import { limitar } from './util.js';
const SEM_FICHA = ['titulo', 'prologo', 'criador'], BLOQUEIO = 'painelAtributos';
const JEITO = { carisma: 'Carisma', astucia: 'Astúcia', intimidacao: 'Intimidação' };
const num = (x) => (Math.round(x * 10) / 10).toLocaleString('pt-BR');
let foto = { chave: '', url: '' };
function retrato(t) {
  const chave = JSON.stringify(t.config); if (foto.chave === chave) return foto.url; let url = '';
  try { const p = createCharacter({ ...t.config, rightWeapon: null, leftWeapon: null }, { cache: true }); try { url = portrait(p, { size: 256, framing: 'bust', background: '#' + distrito(t.distrito).cores[1] }).toDataURL(); } finally { p.dispose(); disposePortraits(); } } catch (e) { console.warn('retrato', e); }
  foto = { chave, url }; return url;
}
export class Atributos {
  constructor(jogo) {
    this.jogo = jogo; this.el = null; this.t = 0;
    // na captura: com a ficha aberta, nenhuma tecla chega à conversa ou ao minijogo que ficou embaixo
    addEventListener('keydown', (e) => {
      if (!this.aberto) { if (e.code === 'KeyP' && !e.repeat && !e.ctrlKey && !e.altKey && !e.metaKey && this.pode && !e.target.matches?.('input:not([type=range], [type=checkbox]), textarea, select')) { e.stopImmediatePropagation(); this.abrir(); } return; }
      e.stopImmediatePropagation(); if (e.repeat) return; if (['KeyP', 'Escape'].includes(e.code)) { e.preventDefault(); this.fechar(); }
      else if (e.code === 'Tab' || /^Arrow/.test(e.code)) { e.preventDefault(); this.andar(e.code === 'Tab' ? (e.shiftKey ? -1 : 1) : { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 2, ArrowUp: -2 }[e.code]); }
    }, true);
  }
  get aberto() { return !!this.el; }
  get pode() { const j = this.jogo; return !!(j.estado.tributo && j.cap && !j.trocando && !j.entre && !SEM_FICHA.includes(j.nomeCap) && !document.querySelector('.tq-ed')); }
  andar(q) { const l = [...this.el.querySelectorAll('button')].filter((b) => b.getClientRects().length), i = l.indexOf(document.activeElement); l[(i + q + l.length) % l.length]?.focus(); }
  abrir() {
    if (this.aberto || !this.pode) return; const j = this.jogo, t = j.estado.tributo; this.antes = document.activeElement; this.esquecerDica(); j.estado.viuAtributos = true;
    j.entrada.soltarTudo(); j.entrada.bloquear(BLOQUEIO); j.audio.tocar('passo');
    const el = this.el = j.ui.el('div', { id: 'atributos', class: 'interativo', role: 'dialog', 'aria-label': 'Seus atributos', html: this.html(t) });
    el.addEventListener('click', (e) => { e.stopPropagation(); const b = e.target.closest('button'); if (e.target === el || b?.dataset.a === 'fechar') return this.fechar(); if (b?.dataset.h) this.explicar(b.dataset.h); });
    for (const n of ['focusin', 'pointerover']) el.addEventListener(n, (e) => { const h = e.target.closest?.('[data-h]'); if (h) this.explicar(h.dataset.h); });
    this.explicar(distrito(t.distrito).primaria); el.querySelector('[data-a=fechar]').focus({ preventScroll: true });
    requestAnimationFrame(() => setTimeout(() => { const i = this.el === el && el.querySelector('.at-foto'), u = i && retrato(t); if (u) i.innerHTML = `<img alt="" src="${u}">`; }));
    j.ponteiro();
  }
  fechar() {
    if (!this.el) return; this.el.remove(); this.el = null; const e = this.jogo.entrada; e.novas.clear(); e.liberar(BLOQUEIO); if (this.antes?.isConnected && this.antes !== document.body) this.antes.focus({ preventScroll: true }); this.antes = null; this.jogo.ponteiro();
  }
  explicar(id) { const p = this.el.querySelector('.at-efeito'), h = HABILIDADES[id]; p.innerHTML = `<b>${h.nome}.</b> ${h.efeito}`; for (const b of this.el.querySelectorAll('[data-h]')) b.classList.toggle('sel', b.dataset.h === id); }
  html(t) {
    const j = this.jogo, e = j.estado, d = distrito(t.distrito), esc = (x) => j.ui.escapar(x), base = habilidadesDoDistrito(d), casa = [d.primaria, ...d.secundarias], v = e.entrevista || {};
    const cartao = (id) => {
      const h = HABILIDADES[id], n = t.habilidades[id] ?? 1, b = Math.min(n, base[id]), mais = Math.round((n - b) * 10) / 10, meu = casa.includes(id);
      return `<button type="button" class="at-h${meu ? ' casa' : ''}" data-h="${id}"><span class="ic" aria-hidden="true">${h.icone}</span><span class="no">${h.nome}${meu ? '<em>do distrito</em>' : ''}</span><span class="ni"><b>${num(n)}</b>${mais > 0 ? `<i>+${num(mais)}</i>` : ''}</span><span class="luz" role="img" aria-label="nível ${num(n)} de ${NIVEL_MAX}"><i class="g" style="width:calc(${n / NIVEL_MAX * 100}% - 2px)"></i><i style="width:calc(${b / NIVEL_MAX * 100}% - 2px)"></i></span><small>${h.efeito}</small></button>`;
    };
    const temJeito = Object.keys(JEITO).some((k) => v[k] > 0), jeito = temJeito ? `<section><h3>Seu jeito</h3>${Object.entries(JEITO).map(([k, n]) => `<div class="at-l"><span>${n}</span><span class="fio"><i style="width:${limitar(v[k] || 0, 0, 1) * 100}%"></i></span></div>`).join('')}</section>` : '';
    const nota = t.nota > 0 ? `<p class="at-nota"><b>${num(t.nota)}</b> de 12 na Sala de Exibição</p>` : '';
    const laco = e.aliancas?.jogador, amigos = (laco?.membros || []).map((id) => e.elenco.find((x) => x.id === id)).filter(Boolean);
    const aliados = laco ? `<section><h3>Aliados</h3>${amigos.map((x) => { const f = laco.forca?.[x.id] ?? 50; return `<div class="at-l"><span>${esc(x.nome)}<small>Distrito ${x.distrito}</small></span>${x.vivo === false ? `<span>${genero(x, 'Morto', 'Morta')}</span>` : `<span class="fio" title="${nomeForca(f)}"><i style="width:${f}%"></i><small>${nomeForca(f)}</small></span>`}</div>`; }).join('') || '<p>Você não tem aliados.</p>'}</section>` : '';
    return `<div class="folha at"><div class="at-eu"><div class="at-foto"></div><div class="at-nome"><h2>${esc(t.nome)}</h2><p>Distrito ${d.id}: ${esc(d.nome)}</p>${nota}</div>${jeito}${aliados}</div>
<div class="at-hab"><header><h3>Habilidades</h3><span class="leg"><i></i> no começo <i class="g"></i> o que você já cresceu</span><button type="button" class="botao brasa" data-a="fechar">Fechar</button></header><div class="at-grade">${IDS_HABILIDADES.slice().sort((a, b) => (casa.indexOf(a) + 1 || 9) - (casa.indexOf(b) + 1 || 9)).map(cartao).join('')}</div><p class="at-efeito"></p></div></div>`;
  }
  // ——— lembrete da tecla, só na primeira vez que o jogador anda
  esquecerDica() { this.dica?.remove(); this.dica = null; }
  lembrar(dt) {
    const j = this.jogo, e = j.entrada; if (this.dica) { this.dica.hidden = !e.emJogo; if (!this.dica.isConnected || e.tq || (this.t -= dt) <= 0) this.esquecerDica(); return; }
    if (j.estado.viuAtributos || !e.emJogo || !this.pode || (j.cap.partida && j.cap.partida.fase !== 'jogo')) return; if ((this.t += dt) < 5) return; j.estado.viuAtributos = true; this.t = 12;
    if (e.tq) return j.ui.aviso('Para ver seus atributos, toque no botão do canto e abra a aba Atributos.', '', 6); if (e.gp && !e.rotulo('KeyP')) return j.ui.aviso('Para ver seus atributos, abra a pausa.', '', 6);
    this.dica = j.ui.el('div', { id: 'at-dica', html: '<span class="tecla">P</span> Ver seus atributos' }); if (e.gp) e.controle.traduzir();
  }
}
