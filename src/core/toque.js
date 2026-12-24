// toque.js — comandos na tela para celular e tablet. Terceira fonte de entrada, ao lado do teclado/mouse e do controle de Xbox:
// a alavanca e os botões viram as mesmas teclas, então o resto do jogo não precisa saber de onde veio o comando.
// Quem usa teclas próprias declara o que mostrar com entrada.toque.usar({ botoes: [['KeyA', 'Esquerda']], andar, olhar, tela }).
import './toque.css';
import { TEXTO } from './controle.js';

const NOMES = { KeyE: 'Interagir', Space: 'Pular', Tab: 'Bolsa', Escape: 'Pausa', KeyF: 'Cura', KeyQ: 'Esquivar', KeyC: 'Agachar', KeyR: 'Travar alvo', ShiftLeft: 'Correr', Mouse0: 'Atacar', Mouse2: 'Bloquear', WASD: 'alavanca' };
const PASSO = { KeyA: '◀', KeyD: '▶', KeyW: '▲', KeyS: '▼' };
const MENUS = /^(painel|dialogo|inventario|pausa)/;
const RAIO = 54, MORTA = .14, LADO = .42;
/** Cenas reconhecidas pelo que está na tela (as que não chamam usar()). Função: recebe o elemento, pode devolver null. */
const CENAS = [
  ['.vd-pavio', { olhar: true, botoes: [['Space', 'Largar', 'g']] }],
  ['#c-ar', { tela: 'KeyE', botoes: [['KeyE', 'Respirar', 'g']] }],
  ['#nome23 .barra', { tela: 'KeyE', botoes: [['KeyE', 'Segurar', 'g']] }],
  ['#aceno', { botoes: [['KeyA', '◀ Acenar', 'g e'], ['KeyD', 'Acenar ▶', 'g']] }],
];
export const AJUDA_TOQUE = [['Alavanca', 'andar. Até o fim, corre'], ['Arrastar à direita', 'câmera'], ['Atacar', 'segure para o golpe forte'], ['Arco', 'segure Atacar, arraste e solte'], ['1 a 4', 'usam os itens da bolsa']];

export class Toque {
  constructor(jogo) {
    this.jogo = jogo; this.ativo = false; this.eixo = { x: 0, y: 0, m: 0 }; this.usos = []; this.dedos = new Map(); this.presas = new Map(); this.wasd = new Set(); this.chave = null; this.ctx = null; this.mx = this.my = 0; this.sujo = true;
    const el = this.el = document.createElement('div'); el.id = 'tq'; el.innerHTML = '<div class="tq-zona"></div><div class="tq-alav"><i></i></div><div class="tq-bts"></div><div class="tq-topo"></div><button class="tq-cheia" type="button">Tela cheia</button>';
    document.body.append(el); const gira = this.gira = document.createElement('div'); gira.id = 'tq-gira'; gira.innerHTML = '<div><i></i><h2>Vire o aparelho</h2><p>O jogo é jogado na horizontal. Ele fica pausado até você virar.</p></div>'; document.body.append(gira);
    const q = (s) => el.querySelector(s); this.zona = q('.tq-zona'); this.alav = q('.tq-alav'); this.bts = q('.tq-bts'); this.topo = q('.tq-topo'); this.cheia = q('.tq-cheia'); this.cheia.onclick = () => this.telaCheia();
    // quem está jogando agora: dedo, mouse ou teclado
    const troca = (e) => { if (e.pointerType === 'touch') this.ligar(true); else if (e.pointerType === 'mouse' && e.isTrusted && (e.type === 'pointerdown' || Math.abs(e.movementX) + Math.abs(e.movementY) > 3)) this.ligar(false); };
    addEventListener('pointerdown', troca, true); addEventListener('pointermove', troca, true);
    addEventListener('keydown', (e) => { if (e.isTrusted && !e.target.matches?.('input,textarea') && e.code && e.key !== 'Unidentified') this.ligar(false); }, true);
    // gestos
    addEventListener('pointerdown', (e) => this.desceu(e), true); addEventListener('pointermove', (e) => this.moveu(e), true);
    for (const t of ['pointerup', 'pointercancel']) addEventListener(t, (e) => this.subiu(e.pointerId), true);
    addEventListener('touchstart', (e) => {
      if (!this.ativo) return; if (e.touches.length === 1 && this.dedos.size > 1) this.soltarTudo(e.changedTouches[0]);   // sobrou dedo fantasma
      if (e.cancelable && e.target.closest?.('.tq-zona, .tq-b, [data-toca], .hud-atalhos')) e.preventDefault();             // sem clique repetido depois do toque
    }, { capture: true, passive: false });
    for (const t of ['touchend', 'touchcancel']) addEventListener(t, (e) => { if (!e.touches.length) for (const id of [...this.dedos.keys()]) this.subiu(id); }, true);
    for (const t of ['gesturestart', 'dblclick', 'contextmenu', 'selectstart', 'dragstart']) document.addEventListener(t, (e) => { if (this.ativo && !e.target.matches?.('input,textarea')) e.preventDefault(); }, { passive: false });
    for (const t of ['blur', 'pagehide']) addEventListener(t, () => this.soltarTudo());
    document.addEventListener('visibilitychange', () => { this.soltarTudo(); if (document.hidden && this.ativo) jogo.pausar(true); });
    addEventListener('resize', () => this.deitar()); addEventListener('orientationchange', () => { this.soltarTudo(); this.deitar(); });
    new MutationObserver(() => { this.sujo = true; if (this.ativo) jogo.entrada.controle.traduzir(); }).observe(jogo.ui.raiz, { childList: true, subtree: true });
    if (matchMedia('(pointer: coarse)').matches && navigator.maxTouchPoints > 0) this.ligar(true);
  }
  ligar(sim) {
    if (sim === this.ativo) return; const { entrada: e } = this.jogo; this.ativo = sim; document.body.classList.toggle('tq', sim);
    if (sim) { e.controle?.ligar(false); if (document.pointerLockElement) document.exitPointerLock(); } else { this.soltarTudo(); this.montar(null); }
    e.controle?.traduzir(); this.jogo.redimensionar?.(); this.deitar(); if (!sim && e.querPonteiro && !e.bloqueada) e.travar();
  }
  /** Declara os comandos de um minijogo ou cena. Aceita objeto ou função (reavaliada a cada quadro). Devolve a função que desfaz. */
  usar(d) { if (!d) return () => {}; this.usos.push(d); return () => { this.usos = this.usos.filter((x) => x !== d); }; }

  // ——— aparelho
  /** Em pé: o jogo para e pede para virar. */
  get empe() { return this.ativo && innerHeight > innerWidth && document.activeElement?.tagName !== 'INPUT'; }
  deitar() { const s = this.empe; if (s === !!this.estavaEmpe) return; this.estavaEmpe = s; document.body.classList.toggle('tq-empe', s); if (s) { this.soltarTudo(); this.jogo.pausar(true); } }
  get podeTelaCheia() { const d = document; return !!((d.fullscreenEnabled || d.webkitFullscreenEnabled) && (d.documentElement.requestFullscreen || d.documentElement.webkitRequestFullscreen)); }
  get emTelaCheia() { return !!(document.fullscreenElement || document.webkitFullscreenElement); }
  async telaCheia() {
    const d = document, r = d.documentElement;
    try { if (this.emTelaCheia) await (d.exitFullscreen || d.webkitExitFullscreen).call(d); else { await (r.requestFullscreen || r.webkitRequestFullscreen).call(r, { navigationUI: 'hide' }); await screen.orientation?.lock?.('landscape'); } } catch { /* iPhone não tem; alguns aparelhos não deixam travar a rotação */ }
  }

  // ——— o que vale agora
  contexto() {
    const j = this.jogo, e = j.entrada; if (!this.ativo || j.trocando || j.entre || j.pausado || !j.cap || this.empe) return null;
    for (const b of e.bloqueios) if (MENUS.test(b)) return null;
    const u = this.usos.at(-1), d = typeof u === 'function' ? u() : u; if (d) return d;
    const raiz = j.ui.raiz; for (const [s, c] of CENAS) { const el = raiz.querySelector(s); if (el) return c; }
    if (e.bloqueios.has('sono')) return { botoes: [['Space', 'Levantar']] };
    if (!e.bloqueada && e.querPonteiro) return j.cap.partida ? this.arena(j.cap.partida) : { andar: true, olhar: true, pausa: true, botoes: [['Space', 'Pular']] };
    return e.bloqueada || !e.querPonteiro ? this.derivar() : null;
  }
  arena(p) {
    const j = p.jogador, inv = p.modulos.inventario; if (!j) return null; const luta = p.fase === 'jogo' && j.vivo && !j.nadando && !p.ocupado, longe = j.dadosArma?.distancia, b = [];
    if (luta) b.push(['Mouse0', 'Atacar', 'g'], ['Mouse2', longe ? 'Mirar' : 'Bloquear'], ['KeyQ', 'Esquivar']);
    if (j.vivo && !j.nadando) b.push(['Space', 'Pular'], ['KeyC', j.agachado ? 'Levantar' : 'Agachar', j.agachado ? 'liga' : '']);
    if (luta) { const t = !!p.modulos.combate?.travado; b.push(['KeyR', t ? 'Soltar alvo' : 'Travar alvo', t ? 'liga' : '']); if (inv?.rapido?.()) b.push(['KeyF', 'Cura']); }
    return { andar: true, olhar: true, pausa: true, bolsa: p.fase === 'jogo' && !p.ocupado, luta: true, botoes: b };
  }
  /** Cena que ninguém declarou: os botões saem das dicas de tecla visíveis. */
  derivar() {
    if (!this.sujo) return this.derivado; this.sujo = false; const l = new Map();
    for (const t of this.jogo.ui.raiz.querySelectorAll('.tecla:not(.fixo), kbd')) {
      const c = TEXTO[t._t ?? t.textContent]; if (!c || l.has(c) || t.closest('.interativo, [data-toca]') || !t.getClientRects().length) continue;
      if (c === 'WASD') { l.set(c, null); continue; }
      const depois = t.nextSibling?.nodeType === 3 ? t.nextSibling.textContent.replace(/\u00a0/g, ' ').trim() : '', antes = t.previousSibling?.textContent || '', ouvir = depois.length > 1 && depois.length < 15 && !/[,.]/.test(depois);
      l.set(c, [c, /segure\s*$/i.test(antes) ? 'Segurar' : ouvir ? depois[0].toUpperCase() + depois.slice(1) : PASSO[c] || (c === 'Space' ? 'Agora' : c === 'KeyE' ? 'Agir' : c.replace(/^(Key|Digit)/, '')), c === 'KeyA' ? 'g e' : 'g']);
    }
    return this.derivado = l.size ? { andar: l.has('WASD'), botoes: [...l.values()].filter(Boolean) } : null;
  }
  /** Nome do botão que aciona o código, para as dicas em texto. */
  rotulo(c) { const b = (this.contexto()?.botoes || []).find((x) => x[0] === c); return b ? b[1].replace(/[◀▶]/g, '').trim() || b[1] : NOMES[c] || PASSO[c] || c.replace(/^(Key|Digit)/, ''); }
  /** Troca o nome de uma dica .tecla. */
  nome(el, texto) { if (el.closest('.segue')) return 'Toque'; const p = el.closest('[data-toca]'); if (p) return /segure\s*$/i.test(el.previousSibling?.textContent || '') ? 'aqui' : 'Toque'; const c = TEXTO[texto], r = c ? this.rotulo(c) : texto; return r === 'Segurar' ? 'o botão' : r; }
  /** Dicas de uma tecla só ("segure Espaço para pular") viram o próprio botão. */
  marcarDicas(raiz) {
    for (const e of raiz.querySelectorAll('#c-pular, .trcomeca, .vd-canal, .mj .pronto, .tecla:not(.fixo)')) {
      const dica = e.matches('.tecla') ? e.closest('#ui > *') : e; if (!dica || dica.dataset.toca || dica.matches('.interativo') || (e.matches('.tecla') && !/para pular/i.test(dica.textContent))) continue;
      const ts = e.matches('.tecla') ? [e] : [...e.querySelectorAll('.tecla')], c = ts.length === 1 && TEXTO[ts[0]._t ?? ts[0].textContent]; if (c) { dica.dataset.toca = c; if (/para pular/i.test(dica.textContent)) dica.classList.add('tq-pular'); }
    }
  }

  // ——— desenho dos comandos
  montar(c) {
    const k = c ? JSON.stringify(c) : ''; if (k === this.chave) return; this.chave = k; const b = document.body.classList;
    b.toggle('tq-jogo', !!(c?.andar && c.pausa)); b.toggle('tq-luta', !!c?.luta); this.zona.style.display = c && (c.andar || c.olhar || c.tela) ? 'block' : 'none'; this.alav.style.display = c?.andar ? '' : 'none';
    const bt = ([cod, nome, cls = '']) => `<div class="tq-b ${cls}" role="button" data-c="${cod}"><span>${nome}</span></div>`, l = c?.botoes || [];
    this.bts.className = 'tq-bts' + (c?.luta ? ' luta' : ''); this.bts.innerHTML = (c?.luta ? l.map(bt).join('') : `<div class="e">${l.filter((x) => /\be\b/.test(x[2])).map(bt).join('')}</div><div class="d">${l.filter((x) => !/\be\b/.test(x[2])).map(bt).join('')}</div>`) + (c?.andar && c.pausa ? '<div class="tq-b tq-acao" role="button" data-c="KeyE" hidden><b></b><span></span><i></i></div>' : '');
    this.topo.innerHTML = (c?.bolsa ? bt(['Tab', 'Bolsa']) : '') + (c?.pausa ? '<div class="tq-b" role="button" aria-label="Pausa" data-c="pausa"><span class="tq-ii"></span></div>' : '') + (c?.sair ? bt(['Escape', 'Desistir']) : '');
    for (const d of this.dedos.values()) if (d.code) this.bts.querySelector(`[data-c="${d.code}"]`)?.classList.add('on'); this.acao = this.bts.querySelector('.tq-acao'); this.kAcao = null; this.jogo.entrada.controle.traduzir();
  }
  /** O botão de interagir mostra o texto da dica do ponto mais próximo. */
  pintarAcao() {
    const a = this.acao, d = this.jogo.ui._dica; if (!a) return; const preso = this.presas.has('KeyE'); a.hidden = !d && !preso; if (!d) return;
    const barra = d.querySelector('.barra i'), k = this.jogo.ui._dk; if (k !== this.kAcao) { this.kAcao = k; a.firstChild.textContent = barra ? 'Segure' : 'Interagir'; a.children[1].textContent = d.querySelector('.tecla')?.nextSibling?.textContent.trim() || ''; }
    a.lastChild.style.width = barra ? barra.style.width : 0;
  }
  /** Uma vez por quadro, depois do controle e antes do capítulo. */
  ler() {
    if (!this.ativo) return; const c = this.ctx = this.contexto(), e = this.jogo.entrada;
    for (const [id, d] of [...this.dedos]) if (!this.vale(d, c)) this.subiu(id); this.montar(c); this.pintarAcao();
    this.cheia.style.display = this.jogo.nomeCap === 'titulo' && !this.jogo.trocando && this.podeTelaCheia && !this.emTelaCheia ? 'block' : 'none';
    const quer = new Set(), { x, y, m } = this.eixo; if (m) { const n = Math.hypot(x, y); if (x / n > .4) quer.add('KeyD'); if (x / n < -.4) quer.add('KeyA'); if (y / n < -.4) quer.add('KeyW'); if (y / n > .4) quer.add('KeyS'); }
    for (const k of [...this.wasd]) if (!quer.has(k)) { this.wasd.delete(k); this.soltar(k); } for (const k of quer) if (!this.wasd.has(k)) { this.wasd.add(k); this.prender(k); }
    const corre = !!c?.pausa && m > (this.corre ? .86 : .97) && !this.jogo.cap?.partida?.jogador?.agachado; if (corre !== !!this.corre) { this.corre = corre; this[corre ? 'prender' : 'soltar']('ShiftLeft'); this.alav.classList.toggle('corre', corre); }
    if (this.mx || this.my) { const k = (c?.sens || 1) * 2300 / Math.max(640, innerWidth); e.gpdx += this.mx * k; e.gpdy += this.my * k; e.dx += this.mx * k; e.dy += this.my * k; this.mx = this.my = 0; }
  }
  vale(d, c) { if (d.solta) return true; if (!c) return false; if (d.tipo === 'andar') return !!c.andar; if (d.tipo === 'olhar') return !!c.olhar; return d.code === 'KeyE' ? !!(c.pausa || c.tela === 'KeyE' || c.botoes?.some((b) => b[0] === 'KeyE')) : d.code === c.tela || !!c.botoes?.some((b) => b[0] === d.code) || !!(c.luta && /^Mouse|^Space/.test(d.code)); }

  // ——— teclas, com contagem: dois dedos no mesmo código só soltam quando o último sai
  prender(c) { const n = this.presas.get(c) || 0; this.presas.set(c, n + 1); if (!n) this.jogo.entrada.controle.descer(c); }
  soltar(c) { const n = this.presas.get(c) || 0; if (n > 1) this.presas.set(c, n - 1); else if (n) { this.presas.delete(c); this.jogo.entrada.controle.subir(c); } }
  soltarTudo(menos = null) {
    for (const [id, d] of [...this.dedos]) if (!menos || Math.hypot(d.x - menos.clientX, d.y - menos.clientY) > 1) this.subiu(id);
    if (!this.dedos.size) { for (const c of this.wasd) this.soltar(c); this.wasd.clear(); if (this.corre) { this.corre = false; this.soltar('ShiftLeft'); this.alav.classList.remove('corre'); } for (const c of [...this.presas.keys()]) { this.presas.set(c, 1); this.soltar(c); } }
    this.mx = this.my = 0;
  }

  // ——— dedos
  desceu(e) {
    if (e.pointerType !== 'touch' || !this.ativo) return; const alvo = e.target, j = this.jogo; j.audio.c?.resume?.();
    const atalho = alvo.closest?.('.hud-atalhos > div'), b = alvo.closest?.('.tq-b'), dica = alvo.closest?.('[data-toca]'), novo = (d) => { this.dedos.set(e.pointerId, { x: e.clientX, y: e.clientY, ...d }); if (d.el) { const id = e.pointerId, fim = () => this.subiu(id); for (const t of ['touchend', 'touchcancel']) d.el.addEventListener(t, fim, { once: true }); } };
    if (atalho) { j.entrada.controle.toque('Digit' + ([...atalho.parentNode.children].indexOf(atalho) + 1)); return; }
    if (dica && !dica.closest('button')) { const c = dica.dataset.toca; novo({ tipo: 'tecla', code: c, solta: true, el: dica }); this.prender(c); return; }
    if (b) {
      const c = b.dataset.c; if (c === 'pausa') return void j.pausar(true); if (c === 'Tab' || c === 'Escape') return void j.entrada.controle.toque(c);
      novo({ tipo: 'tecla', code: c, el: b }); b.classList.add('on'); this.prender(c); return;
    }
    if (alvo === this.zona) {
      const c = this.ctx; if (!c) return; const tem = (t) => [...this.dedos.values()].some((d) => d.tipo === t);
      if (c.andar && e.clientX < innerWidth * LADO && !tem('andar')) { const x = Math.max(RAIO + 8, e.clientX), y = Math.min(innerHeight - RAIO - 8, e.clientY); novo({ tipo: 'andar', x0: x, y0: y }); this.alav.style.left = x + 'px'; this.alav.style.top = y + 'px'; this.alav.classList.add('on'); this.inclinar(e.clientX - x, e.clientY - y); }
      else if (c.tela) { novo({ tipo: 'tecla', code: c.tela }); this.prender(c.tela); } else if (c.olhar && !tem('olhar')) novo({ tipo: 'olhar' }); return;
    }
    // conversa aberta: tocar em qualquer lugar vazio avança
    if (alvo === j.entrada.tela && !j.pausado && [...j.entrada.bloqueios].some((x) => x.startsWith('dialogo')) && !j.ui.raiz.querySelector('#dialogo .escolhas button')) j.entrada.controle.toque('KeyE');
  }
  moveu(e) {
    const d = this.dedos.get(e.pointerId); if (!d) return; const dx = e.clientX - d.x, dy = e.clientY - d.y; d.x = e.clientX; d.y = e.clientY;
    if (d.tipo === 'andar') this.inclinar(d.x - d.x0, d.y - d.y0); else if (this.ctx?.olhar) { this.mx += dx; this.my += dy; }   // girar também com o dedo que segura um botão
  }
  inclinar(x, y) { const d = Math.hypot(x, y), m = Math.min(1, d / RAIO), k = d ? m / d : 0; this.eixo = m < MORTA ? { x: 0, y: 0, m: 0 } : { x: x * k, y: y * k, m: (m - MORTA) / (1 - MORTA) }; this.alav.firstChild.style.transform = `translate(${x * k * RAIO}px,${y * k * RAIO}px)`; }
  subiu(id) {
    const d = this.dedos.get(id); if (!d) return; this.dedos.delete(id);
    if (d.tipo === 'andar') { this.eixo = { x: 0, y: 0, m: 0 }; this.alav.classList.remove('on'); this.alav.style.left = this.alav.style.top = ''; this.alav.firstChild.style.transform = ''; }
    if (d.code) { this.soltar(d.code); if (!this.presas.has(d.code)) this.bts.querySelector(`[data-c="${d.code}"]`)?.classList.remove('on'); }
  }
}
