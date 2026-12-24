// entrada.js — teclado, mouse e trava do ponteiro. Bloqueios por id: enquanto houver um, o jogo não recebe comandos.
export class Entrada {
  constructor(tela) {
    this.tela = tela; this.baixas = new Set(); this.novas = new Set(); this.soltas = new Set();
    this.dx = 0; this.dy = 0; this.roda = 0; this.bloqueios = new Set(); this.querPonteiro = false; this.sensibilidade = 1;
    this.gpdx = 0; this.gpdy = 0; this.controle = null; this.toque = null;   // controle de Xbox (controle.js) e comandos na tela (toque.js)
    this.ultimaTrava = 0; this._inicioTrava = 0;
    addEventListener('keydown', (e) => {
      if (e.target.matches?.('input,textarea,select')) return;
      if (e.code === 'Space' && e.target.matches?.('button')) return;   // Espaço aciona o botão em foco
      if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code) || (e.ctrlKey && e.code !== 'KeyR')) {
        if (!(e.target.closest?.('button') && e.code === 'Tab')) e.preventDefault();
      }
      if (!e.repeat) { this.baixas.add(e.code); this.novas.add(e.code); }
    });
    addEventListener('keyup', (e) => { this.baixas.delete(e.code); this.soltas.add(e.code); });
    addEventListener('blur', () => this.baixas.clear());
    tela.addEventListener('mousedown', (e) => {
      if (this.tq) return;   // clique que o navegador inventa depois de um toque
      if (this.querPonteiro && !this.bloqueada && document.pointerLockElement !== tela) { this.travar(); if (!this.semTrava) return; }
      const c = 'Mouse' + e.button; this.baixas.add(c); this.novas.add(c);
    });
    addEventListener('mouseup', (e) => { const c = 'Mouse' + e.button; if (this.baixas.delete(c)) this.soltas.add(c); });
    tela.addEventListener('contextmenu', (e) => e.preventDefault());
    addEventListener('mousemove', (e) => {
      if (this.tq) return;
      if (document.pointerLockElement === tela || (this.semTrava && this.baixas.size && e.buttons)) { this.dx += e.movementX; this.dy += e.movementY; }
    });
    tela.addEventListener('wheel', (e) => { this.roda += Math.sign(e.deltaY); }, { passive: true });
    document.addEventListener('pointerlockerror', () => { this.semTrava = true; });   // sem trava: arrastar gira a câmera
    document.addEventListener('pointerlockchange', () => {
      if (document.pointerLockElement) this.semTrava = false;   // voltou a funcionar
      if (!document.pointerLockElement && this.querPonteiro && !this.bloqueada && !this.tq) this.aoPerderPonteiro?.();
    });
  }
  travar() { if (this.gp || this.tq) return; try { const p = this.tela.requestPointerLock?.(); p?.catch?.(() => {}); } catch { this.semTrava = true; } }
  /** Liga/desliga o modo de jogo em terceira pessoa (ponteiro preso). */
  usarPonteiro(sim) { this.querPonteiro = sim; if (sim && !this.bloqueada) this.travar(); else if (!sim && document.pointerLockElement) document.exitPointerLock(); }
  get bloqueada() { return this.bloqueios.size > 0; }
  /** comPonteiro: true mantém o ponteiro preso (cenas); false libera o cursor (menus). */
  bloquear(id, comPonteiro = false) { this.bloqueios.add(id); if (!comPonteiro && document.pointerLockElement) document.exitPointerLock(); }
  liberar(id) { this.bloqueios.delete(id); if (!this.bloqueada && this.querPonteiro) this.travar(); }
  /** Segurando a tecla/botão (KeyW, ShiftLeft, Mouse0…). ui=true ignora os bloqueios. */
  segurando(c, ui = false) { return (ui || !this.bloqueada) && this.baixas.has(c); }
  /** Apertou neste quadro. */
  pressionou(c, ui = false) { return (ui || !this.bloqueada) && this.novas.has(c); }
  soltou(c, ui = false) { return (ui || !this.bloqueada) && this.soltas.has(c); }
  /** Solta tudo (troca de capítulo, controle desligado). */
  soltarTudo() { this.controle?.soltarTudo(); this.toque?.soltarTudo(); this.baixas.clear(); }
  /** Consome a tecla: ninguém mais a vê neste quadro. */
  consumir(c) { this.novas.delete(c); }
  /** O controle de Xbox é o aparelho em uso agora? */
  get gp() { return !!this.controle?.ativo; }
  /** Os comandos na tela (toque) são o que está em uso agora? */
  get tq() { return !!this.toque?.ativo; }
  /** A alavanca em uso (do controle ou da tela), ou null. */
  get alavanca() { const a = this.gp ? this.controle.eixo : this.tq ? this.toque.eixo : null; return a?.m > 0 ? a : null; }
  /** Quanto a alavanca foi empurrada (0,3 a 1); no teclado, sempre 1. */
  get forca() { const a = this.alavanca; return a ? Math.min(1, .3 + a.m * .85) : 1; }
  /** Nome da tecla ou do botão que aciona o código. */
  rotulo(c) { return this.controle ? this.controle.rotulo(c) : c.replace(/^(Key|Digit)/, ''); }
  /** Direção WASD/setas/alavanca: {x: direita, y: frente}, comprimento até 1. */
  direcao(ui = false) {
    const a = this.alavanca; if (a && (ui || !this.bloqueada)) { const { x, y } = a, m = Math.hypot(x, y); return { x: x / m, y: -y / m }; }
    const s = (c) => this.segurando(c, ui) ? 1 : 0;
    const x = Math.max(s('KeyD'), s('ArrowRight')) - Math.max(s('KeyA'), s('ArrowLeft'));
    const y = Math.max(s('KeyW'), s('ArrowUp')) - Math.max(s('KeyS'), s('ArrowDown'));
    const n = Math.hypot(x, y) || 1; return { x: x / n, y: y / n };
  }
  fimDoQuadro() { this.novas.clear(); this.soltas.clear(); this.dx = this.dy = this.roda = 0; }
}
