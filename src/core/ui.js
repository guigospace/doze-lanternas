// ui.js — interface em DOM: diálogos, dicas, avisos, legendas, títulos e painéis.
import './estilo.css';
import { escaparHTML } from './util.js';
export class UI {
  constructor(jogo) {
    this.jogo = jogo; this.pendentes = new Set(); this.raiz = document.getElementById('ui');
    this.cortinaEl = this.el('div', { id: 'cortina' }); this.avisosEl = this.el('div', { id: 'avisos', role: 'status' });
  }
  escapar(t) { return escaparHTML(t); }
  /** Cria um elemento na camada de UI. props: id, class, html, ou atributos. */
  el(tag, { html = '', pai = this.raiz, ...props } = {}) {
    const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) e.setAttribute(k, v);
    e.innerHTML = html; pai?.appendChild(e); return e;
  }
  /** Painel com cursor livre: bloqueia o jogo até fechar(). Devolve { el, fechar }. */
  painel(html, { classe = 'folha', estilo = 'left:50%;top:50%;transform:translate(-50%,-50%);max-height:90vh;overflow:auto;z-index:40', bloqueia = true } = {}) {
    const id = 'painel' + Math.random(), el = this.el('div', { class: classe + ' interativo', style: estilo, html });
    if (bloqueia) this.jogo.entrada.bloquear(id);
    let aberto = true;
    return { el, fechar: () => { if (!aberto) return; aberto = false; el.remove(); if (bloqueia) this.jogo.entrada.liberar(id); } };
  }
  async cortina(fechar, dur = 0.6) { this.cortinaEl.style.transition = `opacity ${dur}s`; this.cortinaEl.style.opacity = fechar ? 1 : 0; await new Promise((r) => setTimeout(r, dur * 1000 + 30)); }
  dica(texto, tecla = 'E', prog = null) {
    if (!texto) { this._dica?.remove(); this._dica = null; this._dk = null; return; }
    if (!this._dica) this._dica = this.el('div', { id: 'dica' });
    const k = tecla + texto + (prog !== null); if (k !== this._dk) { this._dk = k; this._dica.innerHTML = `<span class="tecla">${tecla}</span> ${escaparHTML(texto)}${prog !== null ? '<div class="barra"><i></i></div>' : ''}`; }
    if (prog !== null) this._dica.querySelector('i').style.width = Math.min(1, prog) * 100 + '%';
  }
  objetivo(texto, sub = '') { this._obj?.remove(); this._obj = texto ? this.el('div', { id: 'objetivo', html: `<b>${escaparHTML(texto)}</b>${sub ? `<small>${escaparHTML(sub)}</small>` : ''}` }) : null; }
  /** tipo: '' | 'bom' | 'ruim' */
  aviso(texto, tipo = '', dur = 4) {
    if (this.jogo.entrada.tq && document.body.classList.contains('tq-jogo')) return this.avisoCurto(texto, tipo, dur); const e = this.el('div', { class: tipo, pai: this.avisosEl }); e.textContent = texto; while (this.avisosEl.children.length > 5) this.avisosEl.firstChild.remove(); setTimeout(() => e.remove(), dur * 1000); }
  /** Andando pelo celular cabe um aviso por vez: os outros esperam a vez, repetidos não entram e, com fila, os sem importância caem fora. */
  avisoCurto(texto, tipo, dur) {
    const f = this._fila ||= []; if (this._avisoAtual === texto || f.some((x) => x.texto === texto)) return; f.push({ texto, tipo, dur: Math.min(dur, Math.max(2.4, texto.length * .06)), ate: performance.now() + 7000 });
    while (f.length > 2) { const i = f.findIndex((x) => x.tipo !== 'ruim'); f.splice(i < 0 ? 0 : i, 1); } if (!this._avisoAtual) this.proximoAviso();
  }
  proximoAviso() {
    const f = this._fila; while (f.length && f[0].ate < performance.now()) f.shift(); const x = f.shift(); this._avisoAtual = x?.texto || null; if (!x) return;
    this.avisosEl.replaceChildren(); const e = this.el('div', { class: x.tipo, pai: this.avisosEl }); e.textContent = x.texto; setTimeout(() => { e.remove(); this.proximoAviso(); }, (f.length ? 1.7 : x.dur) * 1000);
  }
  /** Explica um minijogo e espera o jogador apertar Começar. */
  comecar(titulo, texto) { return new Promise((ok) => { const p = this.painel(`<h2>${this.escapar(titulo)}</h2><p style="font-size:20px;line-height:1.45;margin:10px 0 16px;max-width:520px">${this.escapar(texto)}</p><button class="botao brasa">Começar</button>`), b = p.el.querySelector('button'); b.focus({ preventScroll: true }); b.onclick = () => { p.fechar(); ok(); }; }); }
  legenda(texto, dur = 0) { if (dur && document.body.classList.contains('tq-luta')) dur = Math.min(dur, Math.max(2.6, texto?.length * .05)); clearTimeout(this._lt); this._leg?.remove(); this._leg = texto ? this.el('div', { id: 'legenda' }) : null; if (texto) { this._leg.textContent = texto; if (dur) this._lt = setTimeout(() => this.legenda(null), dur * 1000); } }
  faixas(sim) { this.raiz.classList.toggle('faixas', sim); }
  /** Cartão de abertura de capítulo; some sozinho (ou com clique/tecla). */
  async capitulo(numero, titulo, texto = '', dur = 4) {
    const e = this.el('div', { id: 'capitulo', class: 'interativo', html: `<h3>${escaparHTML(numero)}</h3><h1>${escaparHTML(titulo)}</h1><p>${escaparHTML(texto)}</p>` });
    await this.jogo.ui.esperarToque(dur, e); e.style.opacity = 0; setTimeout(() => e.remove(), 800);
  }
  esperarToque(dur, el = document) {
    return new Promise((ok) => {
      const soltar = () => { clearTimeout(t); clearTimeout(t2); removeEventListener('keydown', k); el.removeEventListener('click', f); this.pendentes.delete(soltar); };
      const f = () => { soltar(); ok(); };
      const k = (ev) => { if (['Space', 'Enter', 'KeyE'].includes(ev.code) && !ev.repeat) { this.jogo.entrada.consumir(ev.code); f(); } };
      const t = dur ? setTimeout(f, dur * 1000) : 0; this.pendentes.add(soltar); const t2 = setTimeout(() => { addEventListener('keydown', k); el.addEventListener('click', f); }, 250);
    });
  }
  /**
   * Diálogo com máquina de escrever. falas: string | string[]. escolhas: [{ texto, valor }] na última fala.
   * Devolve o valor da escolha (ou undefined). E/Espaço/clique avançam; 1–9 escolhem. ator: recebe expressão de fala (opcional).
   */
  async dialogo(nome, falas, { escolhas = null, ator = null, expressao = null } = {}) {
    falas = [falas].flat(); const id = 'dialogo' + Math.random(); this.jogo.entrada.bloquear(id); this.dica(null);
    const cx = this.el('div', { id: 'dialogo', class: 'interativo', html: `<h3>${escaparHTML(nome)}</h3><div class="folha"><div class="fala" aria-live="polite"></div><div class="escolhas"></div><div class="segue"></div></div>` });
    const fala = cx.querySelector('.fala'), segue = cx.querySelector('.segue');
    if (expressao) ator?.p?.setExpression?.(expressao);
    let r;
    try {
      for (let i = 0; i < falas.length; i++) {
        const t = falas[i], fim = i === falas.length - 1;
        fala.textContent = ''; segue.innerHTML = '';
        await new Promise((ok) => {
          let n = 0; const passo = () => { n += 2; fala.textContent = t.slice(0, n); if (n % 6 === 0) this.jogo.audio.tocar('voz'); if (n >= t.length) acabar(); };
          const soltar = () => { clearInterval(iv); clearTimeout(t2); removeEventListener('keydown', k); cx.removeEventListener('click', acabar); this.pendentes.delete(soltar); };
          const acabar = () => { soltar(); fala.textContent = t; ok(); };
          const k = (ev) => { if (['Space', 'Enter', 'KeyE'].includes(ev.code) && !ev.repeat) { ev.preventDefault(); acabar(); } };
          const iv = setInterval(passo, 22); this.pendentes.add(soltar); const t2 = setTimeout(() => { addEventListener('keydown', k); cx.addEventListener('click', acabar); }, 60);
        });
        if (fim && escolhas) {
          r = await new Promise((ok) => {
            const cEl = cx.querySelector('.escolhas');
            const soltar = () => { removeEventListener('keydown', k); this.pendentes.delete(soltar); };
            const escolher = (j) => { soltar(); this.jogo.audio.tocar('clique'); ok(escolhas[j].valor ?? j); };
            const k = (ev) => { const j = +ev.key - 1; if (j >= 0 && j < escolhas.length) escolher(j); };
            escolhas.forEach((x, j) => { const b = document.createElement('button'); b.textContent = `${j + 1}. ${x.texto}`; b.onclick = () => escolher(j); cEl.appendChild(b); });
            addEventListener('keydown', k); this.pendentes.add(soltar);
          });
        } else { segue.innerHTML = '<span class="tecla">E</span>'; await this.esperarToque(0, cx); }
      }
    } finally { cx.remove(); this.jogo.entrada.liberar(id); if (expressao) ator?.p?.setExpression?.('neutral'); }
    return r;
  }
  /** Limpa tudo que é de capítulo (chamado na troca de cena). */
  limpar() { for (const f of [...this.pendentes]) f(); clearTimeout(this._lt); for (const e of [...this.raiz.children]) if (e !== this.cortinaEl && e !== this.avisosEl) e.remove(); this._dica = this._obj = this._leg = this._dk = null; this.faixas(false); this.jogo.entrada.bloqueios.clear(); }
}
