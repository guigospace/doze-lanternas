// entrada.js — teclado e mouse. Bloqueios por id: enquanto houver um, o jogo não recebe comandos.
// Andando, o ponteiro some e o movimento do mouse gira a câmera. O jogo NÃO pede a trava do navegador (Pointer Lock), porque ela mostra um aviso toda vez.
// Sem a trava o mouse para na borda da janela. Para isso não limitar o giro: a janela inteira vale mais de uma volta, voltar da borda gira pouco,
// e andar de lado com o mouse já encostado naquele lado continua o giro. Parado, a câmera nunca gira sozinha. Quem quiser a trava liga na Pausa.
const GANHO = 1.8, VOLTA = .3, LADO = 520;   // giro com o mouse solto; quanto vale o caminho de volta da borda; pontos por segundo andando de lado
export class Entrada {
  constructor(tela) {
    this.tela = tela; this.baixas = new Set(); this.novas = new Set(); this.soltas = new Set();
    this.dx = 0; this.dy = 0; this.roda = 0; this.bloqueios = new Set(); this.querPonteiro = false; this.sensibilidade = 1;
    this.gpdx = 0; this.gpdy = 0; this.controle = null; this.toque = null;   // controle de Xbox (controle.js) e comandos na tela (toque.js)
    this.prender = false; this.semTrava = true;   // semTrava: ninguém precisa pedir a trava ao navegador
    this.px = this.py = null; this.borda = { x: 0, y: 0 };   // de que borda o mouse está voltando
    addEventListener('keydown', (e) => {
      if (e.target.matches?.('input,textarea,select')) return;
      if (e.code === 'Space' && e.target.matches?.('button')) return;   // Espaço aciona o botão em foco
      if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code) || (e.ctrlKey && e.code !== 'KeyR')) {
        if (!(e.target.closest?.('button') && e.code === 'Tab')) e.preventDefault();
      }
      if (this.segurarAlt(e)) e.preventDefault();
      if (e.code !== 'Escape' && this.emJogo) this.travar();
      if (!e.repeat) { this.baixas.add(e.code); this.novas.add(e.code); }
    });
    addEventListener('keyup', (e) => { if (e.code === 'AltLeft' && this.altNosso) { this.altNosso = false; e.preventDefault(); } this.baixas.delete(e.code); this.soltas.add(e.code); });
    addEventListener('blur', () => { this.baixas.clear(); this.px = null; this.parar(); this.aoPerderFoco?.(); });
    const daTela = (e) => e.target === tela || (this.emJogo && !e.target.closest?.('button, input, select, textarea, a, .interativo'));   // com o ponteiro solto, um clique em cima do painel de vida também é um golpe
    addEventListener('mousedown', (e) => {
      if (this.tq || !daTela(e)) return;   // no toque: clique que o navegador inventa depois do dedo
      if (e.button === 1) e.preventDefault(); if (this.prender && this.querPonteiro && !this.bloqueada && !document.pointerLockElement) this.travar();   // o clique vale do mesmo jeito
      const c = 'Mouse' + e.button; this.baixas.add(c); this.novas.add(c);
    });
    addEventListener('mouseup', (e) => { const c = 'Mouse' + e.button; if (this.baixas.delete(c)) this.soltas.add(c); });
    addEventListener('contextmenu', (e) => { if (daTela(e)) e.preventDefault(); });
    addEventListener('dragstart', (e) => { if (daTela(e)) e.preventDefault(); });
    addEventListener('mousemove', (e) => { if (!this.tq) this.mexeu(e); });
    document.documentElement.addEventListener('mouseleave', () => { this.px = null; });
    document.documentElement.addEventListener('mouseenter', (e) => { this.px = e.clientX; this.py = e.clientY; });   // volta sem dar tranco
    addEventListener('wheel', (e) => { if (daTela(e)) this.roda += Math.sign(e.deltaY); }, { passive: true });
    document.addEventListener('pointerlockerror', () => { this.semTrava = true; });
    document.addEventListener('pointerlockchange', () => {
      this.px = null; this.parar(); if (document.pointerLockElement) this.semTrava = false;
      else if (this.prender && this.querPonteiro && !this.bloqueada && !this.tq) this.aoPerderPonteiro?.();   // com a trava ligada, o Esc do navegador só solta o mouse: vira pausa aqui
    });
  }
  /** Alt esquiva. Sem isto o navegador leva o foco para o menu dele (Alt sozinho, Alt+D, Alt+F...), a janela perde o foco e o jogo pausa. Alt+F4 continua valendo. */
  segurarAlt(e) {
    if (e.code === 'F4' || !(this.emJogo || this.emTreino)) return false;
    if (e.code === 'AltLeft') return (this.altNosso = true); return e.altKey && !e.ctrlKey;
  }
  /** O jogador está no comando do corpo, em terceira pessoa. */
  get emJogo() { return this.querPonteiro && !this.bloqueada; }
  /** Treinos do distrito: o mouse move a mira, sem câmera livre. */
  get emTreino() { return this.bloqueios.has('treino'); }
  parar() { this.borda.x = this.borda.y = 0; }
  mexeu(e) {
    if (document.pointerLockElement) { this.dx += e.movementX; this.dy += e.movementY; return; }
    const x = e.clientX, y = e.clientY; if (this.px === null) { this.px = x; this.py = y; return; }
    const dx = x - this.px, dy = y - this.py; this.px = x; this.py = y; if (!this.emJogo) { this.parar(); this.dx += dx; this.dy += dy; return; }
    this.dx += dx * GANHO * this.volta('x', x, dx, innerWidth); this.dy += dy * GANHO * this.volta('y', y, dy, innerHeight);
  }
  /** Encostou na borda: até o meio da janela, o movimento contrário é só o jogador buscando espaço e gira pouco. */
  volta(k, v, d, max) {
    const b = this.borda, l = v <= 2 ? -1 : v >= max - 3 ? 1 : 0; if (l) b[k] = l; else if (b[k] && (b[k] > 0 ? v < max * .55 : v > max * .45)) b[k] = 0;
    return b[k] && d * b[k] < 0 ? VOLTA : 1;
  }
  /** Uma vez por quadro: andando de lado com o mouse já no fim daquele lado, a câmera acompanha. */
  ler(dt) {
    if (!dt || this.tq || this.gp || this.px === null || document.pointerLockElement || !this.emJogo || this.semBorda) return;
    const l = this.px < innerWidth * .06 ? -1 : this.px > innerWidth * .94 ? 1 : 0; if (l && this.direcao().x * l > .5) this.dx += l * LADO * dt;
  }
  travar() { if (!this.prender || document.pointerLockElement || this.gp || this.tq || !document.hasFocus()) return; try { const p = this.tela.requestPointerLock?.(); p?.catch?.(() => {}); } catch { this.semTrava = true; } }
  /** Liga/desliga o modo de jogo em terceira pessoa. */
  usarPonteiro(sim) { this.querPonteiro = sim; this.semBorda = false; if (sim && !this.bloqueada) this.travar(); else if (!sim) this.destravar(); }
  destravar() { if (document.pointerLockElement) document.exitPointerLock(); }
  get bloqueada() { return this.bloqueios.size > 0; }
  /** O ponteiro sempre aparece em menus e cenas. Só o treino, que mira com o mouse, continua com ele preso (se a opção estiver ligada). */
  bloquear(id) { this.bloqueios.add(id); if (id !== 'treino') this.destravar(); }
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
