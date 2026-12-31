// controle.js — controle de Xbox (mapeamento padrão do navegador). Traduz botões em teclas, para que todo o jogo os entenda,
// e em menus move um foco visível. Trocar de aparelho no meio do jogo troca também as dicas na tela.
import './controle.css';
const BOTOES = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'L3', 'R3', 'Cima', 'Baixo', 'Esq', 'Dir'];
const MAPA = { A: 'Space', B: 'KeyQ', X: 'KeyE', Y: 'KeyF', LB: 'KeyC', RB: 'KeyX', LT: 'Mouse2', RT: 'Mouse0', View: 'Tab', Menu: 'Escape', L3: 'ShiftLeft', R3: 'KeyR', Cima: 'Digit1', Dir: 'Digit2', Baixo: 'Digit3', Esq: 'Digit4' };
const NOMES = { View: '⧉', Menu: '☰', Cima: '✚↑', Baixo: '✚↓', Esq: '✚←', Dir: '✚→' };
export const TEXTO = { E: 'KeyE', F: 'KeyF', C: 'KeyC', X: 'KeyX', Q: 'KeyQ', 'Espaço': 'Space', Enter: 'Space', Tab: 'Tab', Esc: 'Escape', Shift: 'ShiftLeft', W: 'KeyW', A: 'KeyA', S: 'KeyS', D: 'KeyD', P: 'KeyP', WASD: 'WASD', setas: 'WASD', 1: 'Digit1', 2: 'Digit2', 3: 'Digit3' };
const ALAVANCA = { KeyW: 'L ↑', KeyS: 'L ↓', KeyA: 'L ←', KeyD: 'L →', WASD: 'L' };
const TECLADO = Object.fromEntries(Object.entries(TEXTO).filter(([k]) => k !== 'Enter' && k !== 'setas').map(([k, v]) => [v, k]));
const ALVOS = 'button:not([disabled]), input[type=range], input[type=checkbox], .vd-inv [data-i], .vd-inv [data-r], .vd-inv .cel[data-b], .vd-inv [data-s]';
const MODAIS = '.cr-ficha:not(.cr-editor), .cr-sorte';
/** Soma o movimento do mouse em 0,3 s: até um gesto lento conta, e um tremor da mesa não. */
export function somaMouse() { let t = 0, s = 0; return (e) => { if (e.timeStamp - t > 300) s = 0; t = e.timeStamp; return (s += Math.abs(e.movementX) + Math.abs(e.movementY)) > 3; }; }
const MORTA = .22, VIRA = .5;
export const AJUDA_CONTROLE = [['L', 'andar'], ['L3', 'correr'], ['R', 'câmera'], ['R3', 'travar alvo'], ['A', 'pular, confirmar'], ['B', 'esquivar, voltar'], ['X', 'interagir'], ['Y', 'cura rápida'], ['RT', 'atacar (segure: forte)'], ['LT', 'mirar, bloquear'], ['LB', 'agachar; ao escalar, soltar'], ['RB', 'armar armadilha'], ['✚', 'atalhos 1 a 4'], ['⧉', 'bolsa (na arena) ou atributos'], ['☰', 'pausa']];

export class Controle {
  constructor(jogo) {
    this.jogo = jogo; this.ativo = false; this.antes = {}; this.presos = new Map(); this.extras = []; this.eixo = { x: 0, y: 0, m: 0 }; this.olhar = { x: 0, y: 0 };
    this.wasd = new Set(); this.foco = null; this.menu = null; this.espera = 0; this.rep = 0; this.cur = null;
    const andou = somaMouse(), humano = (e) => { if (this.ativo && e.isTrusted && (e.type !== 'mousemove' || andou(e))) this.ligar(false); };
    for (const t of ['keydown', 'mousedown', 'mousemove']) addEventListener(t, humano, true);
    addEventListener('gamepadconnected', () => jogo.ui.aviso('Controle conectado', 'bom', 3));
    addEventListener('gamepaddisconnected', () => { if (!this.ativo) return; this.ligar(false); jogo.ui.aviso('Controle desconectado', 'ruim', 5); jogo.pausar(true); });
    new MutationObserver(() => { if (this.ativo) this.traduzir(); }).observe(jogo.ui.raiz, { childList: true, subtree: true });
  }
  /** Troca temporária de botões, ex.: { LB: 'KeyA' }. Devolve a função que desfaz. */
  mapear(m) { if (!m) return () => {}; this.extras.push(m); this.traduzir(); return () => { this.extras = this.extras.filter((x) => x !== m); this.traduzir(); }; }
  codigo(b) { if (b === 'View' && !this.jogo.cap?.partida && !this.extras.some((x) => x[b])) return 'KeyP';   /* sem bolsa fora da arena: o botão abre os atributos */
    for (let i = this.extras.length - 1; i >= 0; i--) if (this.extras[i][b]) return this.extras[i][b]; return MAPA[b]; }
  /** Nome do botão (ou da tecla, no teclado) que aciona o código. */
  rotulo(c) {
    if (this.jogo.entrada.tq) return this.jogo.entrada.toque.rotulo(c);
    if (!this.ativo) return TECLADO[c] || c.replace(/^(Key|Digit)/, '');
    const b = BOTOES.find((x) => this.extras.some((m) => m[x] === c)) || BOTOES.find((x) => this.codigo(x) === c); return b ? NOMES[b] || b : ALAVANCA[c] || '';
  }
  ligar(sim) {
    if (sim === this.ativo) return; if (sim) this.jogo.entrada.toque?.ligar(false); this.ativo = sim; document.body.classList.toggle('gp', sim);
    this.repouso = this.pad ? [...this.pad.axes] : null; this.jogo.ponteiro?.();   // alavanca gasta que não volta ao meio não pode religar o controle e sumir com o ponteiro
    if (!sim) { this.soltarTudo(); this.focar(null); this.cur?.remove(); this.cur = null; } this.traduzir();
  }
  /** Dicas: .tecla e kbd trocam de nome; [data-gp] (controle) e [data-tq] (toque) trocam o texto inteiro. O original fica guardado para voltar. */
  traduzir() {
    const raiz = this.jogo.ui.raiz, tq = this.jogo.entrada.toque, naTela = !!tq?.ativo, modo = this.ativo ? 'gp' : naTela ? 'tq' : '';
    if (naTela) tq.marcarDicas(raiz);
    for (const e of raiz.querySelectorAll('[data-gp], [data-tq]')) {
      const quer = modo && e.dataset[modo] !== undefined ? modo : ''; if ((e._modo || '') === quer) continue;
      if (!e._modo) e._gp = e.innerHTML; e._modo = quer; e.innerHTML = quer ? e.dataset[quer] : e._gp;
    }
    for (const e of raiz.querySelectorAll('.tecla:not(.fixo), kbd')) {
      e._t ??= e.textContent; const c = TEXTO[e._t], t = (naTela ? tq.nome(e, e._t) : this.ativo && c && this.rotulo(c)) || e._t;
      if (e.textContent !== t) e.textContent = t; const b = this.ativo && /^[ABXY]$/.test(t) ? t : ''; if ((e.dataset.b || '') !== b) { if (b) e.dataset.b = b; else delete e.dataset.b; }
    }
  }
  vibrar(f = .3, ms = 140) { if (this.jogo.entrada.tq && this.jogo.opcoes.vibracao !== 0 && f > .1) try { navigator.vibrate?.(Math.min(60, ms * f)); } catch { /* sem vibração */ }
    if (!this.ativo || this.jogo.opcoes.vibracao === 0) return; this.pad?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: Math.min(1, f * 1.6), weakMagnitude: Math.min(1, f) })?.catch?.(() => {}); }

  // ——— emissão de teclas
  evento(tipo, code, alvo = document.body) { const ev = new KeyboardEvent(tipo, { code, key: code.replace(/^(Key|Digit)/, ''), bubbles: true, cancelable: true }); alvo.dispatchEvent(ev); return ev; }
  descer(code) { const e = this.jogo.entrada; if (code.startsWith('Mouse')) { e.baixas.add(code); e.novas.add(code); } else this.evento('keydown', code); }
  subir(code) { const e = this.jogo.entrada; if (code.startsWith('Mouse')) { if (e.baixas.delete(code)) e.soltas.add(code); } else this.evento('keyup', code); }
  soltarTudo() { for (const f of this.presos.values()) f(); this.presos.clear(); for (const c of this.wasd) this.subir(c); this.wasd.clear(); this.eixo = { x: 0, y: 0, m: 0 }; this.olhar = { x: 0, y: 0 }; this.correr(false); }
  /** Toque único num menu: desce e sobe na hora, para a tecla nunca ficar presa e o personagem não sair andando. */
  toque(code) { this.descer(code); this.subir(code); }
  correr(sim) { if (!!this.corre === sim) return; this.corre = sim; if (sim) this.descer('ShiftLeft'); else this.subir('ShiftLeft'); }

  // ——— leitura, uma vez por quadro, antes de tudo
  ler(dt) {
    const e = this.jogo.entrada; e.gpdx = e.gpdy = 0;
    const pad = this.pad = document.hasFocus() ? [...(navigator.getGamepads?.() || [])].find((p) => p?.connected && (p.mapping === 'standard' || p.buttons.length >= 16)) : null;
    if (!pad) { if (this.ativo) this.soltarTudo(); this.antes = {}; return; }
    const ago = {}; BOTOES.forEach((b, i) => { const x = pad.buttons[i]; ago[b] = !!x && (i === 6 || i === 7 ? x.value > .35 || (x.pressed && x.value === 0) : x.pressed); });
    const alav = (i) => { const x = pad.axes[i] || 0, y = pad.axes[i + 1] || 0, m = Math.min(1, Math.hypot(x, y)); if (m < MORTA) return { x: 0, y: 0, m: 0 }; const k = (m - MORTA) / (1 - MORTA) / m; return { x: x * k, y: y * k, m: (m - MORTA) / (1 - MORTA) }; };
    const L = alav(0), R = alav(2);
    if (!this.ativo) { const q = this.repouso; if (q && !L.m) q[0] = q[1] = 0; if (q && !R.m) q[2] = q[3] = 0; const mexeu = (i, a) => a.m > 0 && (!q || Math.hypot((pad.axes[i] || 0) - (q[i] || 0), (pad.axes[i + 1] || 0) - (q[i + 1] || 0)) > .25); if (!mexeu(0, L) && !mexeu(2, R) && !BOTOES.some((b) => ago[b] && !this.antes[b])) { this.antes = ago; return; } this.ligar(true); }
    this.eixo = L; this.olhar = R; this.espera -= dt;
    const menu = this.acharMenu(); if (menu !== this.menu) { this.menu = menu; this.espera = menu?.matches('.vd-inv') ? .12 : .3; this.rep = 0; this.rPronto = false; this.navegando = L.m > 0; if (!menu) this.focar(null); }
    if (menu) { for (const c of this.wasd) this.subir(c); this.wasd.clear(); this.correr(false); this.noMenu(dt, menu, ago, L, R); } else this.noJogo(dt, L, R);
    for (const b of BOTOES) {
      if (ago[b] && !this.antes[b]) { this.jogo.audio.c?.resume?.(); const f = menu ? this.apertarMenu(b, menu) : this.apertarJogo(b); if (f) this.presos.set(b, f); }
      if (!ago[b] && this.presos.has(b)) { const f = this.presos.get(b); this.presos.delete(b); f(); }
    }
    this.antes = ago;
  }
  noJogo(dt, L, R) {
    const e = this.jogo.entrada, quer = new Set(); if (L.x > VIRA * .8) quer.add('KeyD'); if (L.x < -VIRA * .8) quer.add('KeyA'); if (L.y < -VIRA * .8) quer.add('KeyW'); if (L.y > VIRA * .8) quer.add('KeyS');
    for (const c of [...this.wasd]) if (!quer.has(c)) { this.wasd.delete(c); this.subir(c); }
    for (const c of quer) if (!this.wasd.has(c)) { this.wasd.add(c); this.descer(c); }
    if (this.corre && !L.m) this.correr(false);
    const k = Math.pow(R.m, .7);   // curva: fino no meio, rápido na borda
    e.gpdx = R.x * k * 1250 * dt; e.gpdy = R.y * k * 850 * dt; e.dx += e.gpdx; e.dy += e.gpdy;
  }
  apertarJogo(b) { if (b === 'R3' && this.olhar.m > .35) return null;   /* clique sem querer ao girar a câmera não trava alvo */
    const c = this.codigo(b); if (c === 'ShiftLeft' && b === 'L3') { this.correr(!this.corre); return null; } this.descer(c); return () => this.subir(c); }

  // ——— menus
  visivel(el) { return el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden'; }
  acharMenu() {
    const j = this.jogo, e = j.entrada; if (j.atributos?.aberto) return j.atributos.el; if (j.trocando || (!e.bloqueada && e.querPonteiro)) return null; const raiz = j.ui.raiz;
    if (j.pausado && j._pp?.isConnected) return j._pp;
    const c = raiz.querySelector('[data-cursor]'); if (c) return c;
    for (let i = raiz.children.length - 1; i >= 0; i--) { const f = raiz.children[i], m = [...f.querySelectorAll(MODAIS)].find((x) => this.visivel(x) && x.querySelector(ALVOS)); if (m) return m; for (const x of f.querySelectorAll(ALVOS)) if (this.visivel(x)) return f; }
    return null;
  }
  rolavel(el) { for (let p = el.parentElement; p && p !== this.jogo.ui.raiz; p = p.parentElement) if (p.scrollHeight > p.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(p).overflowY)) return p; return null; }
  alvos(menu) {
    return [...menu.querySelectorAll(ALVOS)].filter((el) => {
      if (!this.visivel(el)) return false; const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, p = this.rolavel(el);
      if (p) { const q = p.getBoundingClientRect(); if (y < q.top || y > q.bottom) return true; }      // fora da vista por rolagem: vale, o foco rola até lá
      const t = document.elementFromPoint(x, y); return !t || el === t || el.contains(t) || t.contains(el) || !!t.closest('label')?.contains(el);
    });
  }
  chave(el) { return el.tagName + JSON.stringify(el.dataset); }
  focar(el) {
    if (this.foco && this.foco !== el) this.foco.classList.remove('gp-foco'); this.foco = el; if (!el) return;
    const novo = !el.classList.contains('gp-foco'); el.classList.add('gp-foco'); this.kFoco = this.chave(el); const r = el.getBoundingClientRect(); this.pFoco = [r.left + r.width / 2, r.top + r.height / 2];
    if (this.rolavel(el)) el.scrollIntoView({ block: 'nearest' }); if (el.matches('button') && document.activeElement !== el) el.focus({ preventScroll: true });
    if (novo) el.dispatchEvent(new CustomEvent('gp-foco', { bubbles: true }));   // a bolsa mostra os detalhes do item em foco
  }
  /** O foco sobrevive a menus que se redesenham: mesma identidade, senão o alvo mais próximo. */
  garantir(menu) {
    if (this.foco?.isConnected && menu.contains(this.foco) && !this.foco.disabled && this.visivel(this.foco)) { this.menuFoco = menu; if (!this.foco.classList.contains('gp-foco')) this.foco.classList.add('gp-foco'); return; }
    const l = this.alvos(menu); if (!l.length) return this.focar(null); const era = this.foco && this.menuFoco === menu; this.menuFoco = menu;
    let m = era && l.find((x) => this.chave(x) === this.kFoco);
    if (!m && era) { const [x, y] = this.pFoco; let md = 1e9; for (const el of l) { const r = el.getBoundingClientRect(), d = Math.hypot(r.left + r.width / 2 - x, r.top + r.height / 2 - y); if (d < md) { md = d; m = el; } } }
    this.focar(m || (l.includes(document.activeElement) ? document.activeElement : l.find((x) => x.matches('.brasa:not(.cr-acender), [data-aba][aria-selected=true]')) || l[0]));
  }
  mover(menu, dx, dy) {
    const f = this.foco; if (!f) return;
    if (dx && f.matches('input[type=range]')) { f.value = +f.value + dx * +f.step * 2; f.dispatchEvent(new Event('input', { bubbles: true })); return; }
    const a = f.getBoundingClientRect(), lado = dy && f.closest('.vd-inv .esq, .vd-inv .dir'); let m = null, mv = 1e9;   // na bolsa, subir e descer não muda de lado
    for (const el of this.alvos(menu)) {
      if (el === f || (lado && !lado.contains(el))) continue; const b = el.getBoundingClientRect(), cx = (b.left + b.right - a.left - a.right) / 2, cy = (b.top + b.bottom - a.top - a.bottom) / 2, frente = cx * dx + cy * dy; if (frente < 4) continue;
      const vao = dx ? Math.max(0, b.top - a.bottom, a.top - b.bottom) : Math.max(0, b.left - a.right, a.left - b.right);   // desalinho entre as faixas
      const v = frente + vao * 3 + Math.abs(dx ? cy : cx) * .35; if (v < mv) { mv = v; m = el; }
    }
    if (m) { this.focar(m); this.jogo.audio.tocar('tique', { vol: .8 }); }
  }
  /** Avisa o menu do botão apertado sobre o foco. Devolve true se ele tratou. */
  avisar(b, menu) { const ev = new CustomEvent('gp', { detail: b, bubbles: true, cancelable: true }); (this.foco?.isConnected ? this.foco : menu).dispatchEvent(ev); return ev.defaultPrevented; }
  noMenu(dt, menu, ago, L, R) {
    if (menu.matches('[data-cursor]')) return this.cursor(dt, menu, ago, L); this.cur?.remove(); this.cur = null;
    this.garantir(menu); const bolsa = menu.matches('.vd-inv');   // na bolsa o foco corre mais
    let dx = (ago.Dir ? 1 : 0) - (ago.Esq ? 1 : 0), dy = (ago.Baixo ? 1 : 0) - (ago.Cima ? 1 : 0); if (!dx && !dy && L.m > .4) { if (Math.abs(L.x) > Math.abs(L.y)) dx = Math.sign(L.x); else dy = Math.sign(L.y); } if (dx) dy = 0;
    if (!dx && !dy) { this.rep = 0; this.navegando = false; } else if (!this.navegando) { this.navegando = true; this.rep = bolsa ? .24 : .36; this.mover(menu, dx, dy); } else if ((this.rep -= dt) <= 0) { this.rep = bolsa ? .07 : .12; this.mover(menu, dx, dy); }
    if (bolsa) { if (R.m < .4) this.rPronto = true; else if (this.rPronto && R.m > .7) { this.rPronto = false; this.avisar(Math.abs(R.x) > Math.abs(R.y) ? (R.x > 0 ? 'R→' : 'R←') : R.y > 0 ? 'R↓' : 'R↑', menu); } }   // um peteleco na alavanca direita, que volta ao meio antes do próximo
    if (Math.abs(R.y) > .1 && !(bolsa && this.foco?.matches('[data-i], [data-s]'))) { const p = this.foco && this.rolavel(this.foco); if (p) p.scrollTop += R.y * 900 * dt; }
    if (Math.abs(R.x) > .3 && menu.querySelector('.cr-acender')) { if ((this.gira = (this.gira || 0) - dt) <= 0) { this.gira = .14; this.toque(R.x > 0 ? 'ArrowRight' : 'ArrowLeft'); } }   // gira o boneco no criador
  }
  apertarMenu(b, menu) {
    if (menu.matches('[data-cursor]')) { if (b === 'A') { const [x, y] = this.pc || [0, 0]; menu.dispatchEvent(new PointerEvent('pointerdown', { clientX: x, clientY: y, bubbles: true })); return null; } return ['X', 'B', 'View', 'Menu'].includes(b) ? this.apertarJogo(b === 'B' ? 'Menu' : b) : null; }
    const f = this.foco;
    if (b === 'A') {
      if (!f || this.espera > 0) return null;
      if (menu.matches('.vd-inv') && this.avisar('A', menu)) return null;
      if (!f.matches('button')) { f.click(); return null; }
      if (!this.evento('keydown', 'Space', f).defaultPrevented && f.isConnected) f.click(); return () => this.evento('keyup', 'Space');
    }
    if (b === 'LB' || b === 'RB') {
      if (menu.matches('.vd-inv') && this.avisar(b, menu)) return null;
      const s = b === 'RB' ? 1 : -1, abas = [...menu.querySelectorAll('[data-aba]')];
      if (abas.length) { const i = Math.max(0, abas.findIndex((x) => x.matches('.on, .sel, [aria-selected=true], [aria-pressed=true]'))), n = abas[(i + s + abas.length) % abas.length]; n.click(); return null; }
      this.toque(s > 0 ? 'ArrowRight' : 'ArrowLeft'); return null;
    }
    if (['X', 'Y', 'RT', 'LT'].includes(b)) { if (this.avisar(b, menu) || b !== 'X') return null; this.descer('KeyE'); return () => this.subir('KeyE'); }
    const c = { B: 'Escape', Menu: 'Escape', View: this.jogo.cap?.partida ? 'Tab' : 'KeyP' }[b]; if (!c) return null; this.descer(c); return () => this.subir(c);
  }
  /** Mira solta sobre um desenho ([data-cursor]), para escolher com a alavanca. */
  cursor(dt, el, ago, L) {
    const r = el.getBoundingClientRect(); if (!this.cur?.isConnected) { this.cur = this.jogo.ui.el('div', { id: 'gp-cursor' }); this.pc = [r.left + r.width / 2, r.top + r.height / 2]; }
    const dx = L.x + (ago.Dir ? .7 : 0) - (ago.Esq ? .7 : 0), dy = L.y + (ago.Baixo ? .7 : 0) - (ago.Cima ? .7 : 0), v = r.width * .95 * dt;
    this.pc = [Math.min(r.right, Math.max(r.left, this.pc[0] + dx * v)), Math.min(r.bottom, Math.max(r.top, this.pc[1] + dy * v))]; this.cur.style.transform = `translate(${this.pc[0]}px,${this.pc[1]}px)`;
  }
}
