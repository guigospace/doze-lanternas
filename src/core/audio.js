// audio.js — sons e música, tudo sintetizado (WebAudio). audio.tocar(nome, {vol, tom, pos}) e audio.musica(clima).
const ESC = { vila: [0, 2, 3, 7, 9], trem: [0, 3, 5, 7, 10], capital: [0, 2, 4, 7, 9, 11], tensao: [0, 1, 3, 6, 7], arena: [0, 2, 3, 7, 8], noite: [0, 3, 7, 10], vitoria: [0, 2, 4, 5, 7, 9], luto: [0, 3, 5, 7, 8] };
const MUS = { vila: [.62, 57, 'triangle'], trem: [.32, 50, 'triangle'], capital: [.26, 62, 'square'], tensao: [.42, 45, 'sawtooth'], arena: [.7, 50, 'triangle'], noite: [1.1, 45, 'sine'], vitoria: [.3, 60, 'square'], luto: [1, 52, 'sine'] };
export class Audio {
  constructor() { this.volume = 0.7; this.volMusica = 0.5; const ligar = () => { this._ctx(); this.c?.resume(); }; for (const t of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(t, ligar, true);   /* no celular só o fim do toque libera o som */ }
  _ctx() {
    if (this.c || !window.AudioContext) return this.c; const c = this.c = new AudioContext();
    this.g = c.createGain(); this.g.gain.value = this.volume; const k = c.createDynamicsCompressor(); this.g.connect(k); k.connect(c.destination);
    this.gm = c.createGain(); this.gm.gain.value = this.volMusica * 0.35; this.gm.connect(this.g);
    const b = this.ruido = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    if (this.clima) { const m = this.clima; this.clima = null; this.musica(m); } return c;
  }
  definirVolume(v) { this.volume = v; if (this.g) this.g.gain.value = v; }
  definirMusica(v) { this.volMusica = v; if (this.gm) this.gm.gain.value = v * 0.35; }
  /** Nota: f Hz → f2, onda, duração, volume, atraso */
  nota(f, dur = .2, { f2 = f, onda = 'sine', vol = .3, em = 0, ataque = .005, saida = this.g } = {}) {
    const c = this.c; if (!c || c.state !== 'running') return; const t = c.currentTime + em, o = c.createOscillator(), g = c.createGain();
    o.type = onda; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + ataque); g.gain.exponentialRampToValueAtTime(.0005, t + dur); o.connect(g); g.connect(saida); o.start(t); o.stop(t + dur + .02);
  }
  /** Ruído filtrado: f → f2 */
  chiado(f, dur = .15, { f2 = f, q = 1, tipo = 'bandpass', vol = .3, em = 0, ataque = .004 } = {}) {
    const c = this.c; if (!c || c.state !== 'running') return; const t = c.currentTime + em, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.ruido; s.loop = true; b.type = tipo; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(Math.max(30, f2), t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + ataque); g.gain.exponentialRampToValueAtTime(.0005, t + dur); s.connect(b); b.connect(g); g.connect(this.g); s.start(t, Math.random()); s.stop(t + dur + .02);
  }
  /** Sons: ver SONS. dist (m) atenua. */
  tocar(nome, { vol = 1, tom = 1, dist = 0 } = {}) { const v = vol / (1 + (dist / 9) ** 2); if (v < .02 || !this.c) return; (SONS[nome] || SONS.clique)(this, v, tom * (1 + (Math.random() - .5) * .06)); }
  /** Clima: vila, trem, capital, tensao, arena, noite, vitoria, luto ou null. */
  musica(clima) {
    if (clima === this.clima) return; this.clima = clima; clearInterval(this.mt); if (!clima || !this.c) return;
    const [passo, raiz, onda] = MUS[clima] || MUS.vila, esc = ESC[clima] || ESC.vila; let n = 0, grau = 0;
    this.mt = setInterval(() => {
      if (document.hidden) return; const hz = (m) => 440 * 2 ** ((m - 69) / 12), s = { saida: this.gm };
      if (n % 8 === 0) { const b = raiz - 12 + esc[(n / 8 % 4) * 2 % esc.length]; this.nota(hz(b), passo * 7.5, { onda: 'triangle', vol: .3, ataque: .2, ...s }); this.nota(hz(b + 7), passo * 7, { onda: 'sine', vol: .14, ataque: .4, ...s }); }
      if (Math.random() < (n % 2 ? .4 : .8)) { grau = Math.max(0, Math.min(esc.length * 2 - 1, grau + Math.round((Math.random() - .5) * 5))); this.nota(hz(raiz + esc[grau % esc.length] + 12 * Math.floor(grau / esc.length)), passo * 1.8, { onda, vol: onda === 'triangle' || onda === 'sine' ? .2 : .06, ...s }); }
      n++;
    }, passo * 1000);
  }
}
const SONS = {
  clique: (a, v, t) => a.nota(620 * t, .06, { f2: 880, onda: 'triangle', vol: .15 * v }),
  voz: (a, v, t) => a.nota(230 * t, .04, { onda: 'triangle', vol: .05 * v }),
  interagir: (a, v, t) => { a.nota(440 * t, .07, { onda: 'triangle', vol: .15 * v }); a.nota(660 * t, .1, { onda: 'triangle', vol: .15 * v, em: .05 }); },
  passo: (a, v, t) => a.chiado(500 * t, .07, { f2: 180, vol: .1 * v }),
  pulo: (a, v, t) => a.nota(180 * t, .15, { f2: 320, onda: 'sine', vol: .14 * v }),
  esquiva: (a, v, t) => a.chiado(500 * t, .28, { f2: 1700, vol: .22 * v }),
  golpe: (a, v, t) => a.chiado(1800 * t, .16, { f2: 500, vol: .25 * v }),
  acerto: (a, v, t) => { a.nota(150 * t, .16, { f2: 50, vol: .5 * v }); a.chiado(900, .1, { f2: 250, vol: .4 * v }); },
  bloqueio: (a, v, t) => { a.nota(900 * t, .25, { f2: 700, onda: 'square', vol: .1 * v }); a.nota(1370 * t, .3, { vol: .15 * v }); },
  arco: (a, v, t) => { a.nota(260 * t, .12, { f2: 120, onda: 'triangle', vol: .3 * v }); a.chiado(2500, .2, { f2: 900, vol: .12 * v }); },
  dor: (a, v, t) => a.nota(300 * t, .2, { f2: 140, onda: 'sawtooth', vol: .14 * v }),
  canhao: (a, v) => { a.nota(75, 1.8, { f2: 24, vol: .9 * v }); a.chiado(300, 2.4, { f2: 60, tipo: 'lowpass', vol: .7 * v }); a.chiado(150, 2.5, { f2: 50, tipo: 'lowpass', vol: .25 * v, em: .6 }); },
  sino: (a, v, t) => [1, 2.02, 2.98, 4.1].forEach((h, i) => a.nota(196 * h * t, 3 - i * .5, { vol: .24 * v / (i + 1) })),
  sucesso: (a, v) => [523, 659, 784, 1046].forEach((f, i) => a.nota(f, .22, { onda: 'triangle', vol: .2 * v, em: i * .08 })),
  bom: (a, v, t) => a.nota(784 * t, .14, { f2: 990, onda: 'triangle', vol: .2 * v }),
  erro: (a, v) => a.nota(200, .28, { f2: 110, onda: 'square', vol: .12 * v }),
  coletar: (a, v, t) => { a.chiado(1400, .07, { vol: .15 * v }); a.nota(520 * t, .1, { f2: 780, onda: 'triangle', vol: .18 * v, em: .04 }); },
  comer: (a, v, t) => [0, .14, .28].forEach((e) => a.chiado(800 * t, .08, { f2: 400, vol: .22 * v, em: e })),
  beber: (a, v, t) => [0, .16, .32].forEach((e) => a.nota(260 * t, .1, { f2: 420, vol: .2 * v, em: e })),
  martelo: (a, v, t) => { a.nota(1150 * t, .22, { onda: 'triangle', vol: .22 * v }); a.chiado(2600, .05, { vol: .25 * v }); },
  agua: (a, v) => a.chiado(900, .45, { f2: 350, vol: .25 * v }),
  fogo: (a, v) => a.chiado(420, .7, { f2: 180, vol: .22 * v, ataque: .1 }),
  explosao: (a, v) => { a.nota(110, .7, { f2: 28, vol: .8 * v }); a.chiado(700, .9, { f2: 80, tipo: 'lowpass', vol: .7 * v }); },
  rosnado: (a, v, t) => { a.nota(95 * t, .6, { f2: 60, onda: 'sawtooth', vol: .25 * v, ataque: .08 }); a.chiado(260, .6, { f2: 140, vol: .25 * v }); },
  presente: (a, v) => [880, 1174, 1318, 1760, 1318, 1760].forEach((f, i) => a.nota(f, .4, { vol: .13 * v, em: i * .13 })),
  alarme: (a, v) => [0, .35, .7].forEach((e) => a.nota(440, .28, { f2: 620, onda: 'square', vol: .1 * v, em: e })),
  trovao: (a, v) => a.chiado(220, 2.2, { f2: 50, tipo: 'lowpass', vol: .8 * v, ataque: .03 }),
  vento: (a, v) => a.chiado(380, 2.5, { f2: 620, q: 3, vol: .16 * v, ataque: .9 }),
  multidao: (a, v) => { a.chiado(900, 2.2, { f2: 1300, q: .6, vol: .3 * v, ataque: .4 }); a.chiado(1800, 1.8, { q: .8, vol: .12 * v, ataque: .5 }); },
  apito: (a, v) => [523, 622, 784].forEach((f) => a.nota(f, 1.1, { onda: 'triangle', vol: .13 * v, ataque: .06 })),
  tique: (a, v, t) => a.nota(1300 * t, .03, { onda: 'square', vol: .06 * v }),
};
export const NOMES_DE_SONS = Object.keys(SONS);
