// musica.js — trilha composta na hora: seções de 8 compassos com acordes, motivo e instrumentos sorteados, que nunca repetem a seção anterior.
// Cada clima tem uma força de base (0 calmo … 1 perigo) e a cena pode subir ou descer essa força a qualquer momento.
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
const MODOS = { maior: [0, 2, 4, 5, 7, 9, 11], menor: [0, 2, 3, 5, 7, 8, 10], dorico: [0, 2, 3, 5, 7, 9, 10], frigio: [0, 1, 3, 5, 7, 8, 10], lidio: [0, 2, 4, 6, 7, 9, 11] };
// passo: segundos por semicolcheia. ac: progressões (graus). voz: timbres da melodia. mel: quanto a melodia aparece. respiro: chance de uma seção só de fundo
export const CLIMAS = {
  vila: { passo: .19, raiz: 57, modo: 'dorico', ac: [[0, 3, 0, 4], [0, 5, 3, 4], [0, 6, 3, 0], [0, 2, 3, 6]], voz: ['dedilhado', 'flauta'], mel: .7, forca: .12, respiro: .25 },
  trem: { passo: .155, raiz: 50, modo: 'dorico', ac: [[0, 0, 3, 3], [0, 6, 3, 4], [0, 2, 6, 3]], voz: ['dedilhado', 'sino'], mel: .55, forca: .22, respiro: .2 },
  capital: { passo: .14, raiz: 60, modo: 'lidio', ac: [[0, 1, 0, 4], [0, 4, 5, 1], [0, 2, 5, 4], [0, 5, 1, 4]], voz: ['metal', 'sino', 'dedilhado'], mel: .75, forca: .3, respiro: .12 },
  noite: { passo: .25, raiz: 53, modo: 'menor', ac: [[0, 5, 0, 3], [0, 2, 5, 6], [0, 3, 5, 0]], voz: ['sino', 'flauta'], mel: .4, forca: .06, respiro: .45 },
  arena: { passo: .185, raiz: 50, modo: 'dorico', tenso: 'frigio', ac: [[0, 6, 3, 0], [0, 3, 6, 4], [0, 2, 3, 0], [0, 5, 6, 0]], voz: ['flauta', 'dedilhado', 'sino'], mel: .5, forca: .12, respiro: .4 },
  arenaNoite: { passo: .21, raiz: 47, modo: 'menor', tenso: 'frigio', ac: [[0, 5, 0, 1], [0, 3, 5, 0], [0, 0, 5, 6]], voz: ['sino', 'flauta'], mel: .35, forca: .2, respiro: .45 },
  tensao: { passo: .15, raiz: 45, modo: 'frigio', ac: [[0, 1, 0, 1], [0, 0, 5, 1], [0, 3, 1, 0]], voz: ['corda'], mel: .35, forca: .62, respiro: 0 },
  luto: { passo: .27, raiz: 52, modo: 'menor', ac: [[0, 5, 3, 4], [0, 3, 0, 5], [5, 2, 6, 0]], voz: ['flauta', 'sino'], mel: .6, forca: .04, respiro: .25 },
  vitoria: { passo: .13, raiz: 60, modo: 'maior', ac: [[0, 4, 5, 3], [0, 3, 4, 0], [3, 4, 5, 0]], voz: ['metal', 'dedilhado'], mel: .9, forca: .4, respiro: 0 },
};
const FRASES = [[0, 3, 4, 8, 10], [0, 2, 6, 8, 12], [0, 4, 6, 12], [2, 4, 8, 11, 12], [0, 6, 8, 14], [0, 3, 6, 8, 12, 14], [4, 6, 8, 12]];
const TAMBOR = [[0, 6, 10], [0, 3, 8, 11], [0, 4, 7, 10, 12], [0, 6, 8, 14], [0, 3, 6, 10, 13]];
/**
 * Compositor de um clima. nota(m) recebe cada evento { t, tipo, f, dur, vol }: quem chama decide como soar (ou só conta, nos testes).
 * r: função 0..1. forca(): força pedida agora pela cena.
 */
export class Compositor {
  constructor(clima, { r = Math.random, forca = () => 0 } = {}) { this.c = CLIMAS[clima] || CLIMAS.vila; this.r = r; this.pedido = forca; this.n = 0; this.f = Math.max(this.c.forca, forca()); this.ultima = {}; this.secao(); }
  de(l, menos) { const q = l.length > 1 ? l.filter((x) => x !== menos) : l; return q[Math.floor(this.r() * q.length)]; }
  /** Sorteia os próximos 8 compassos. */
  secao() {
    const c = this.c, u = this.ultima, r = this.r, calmo = this.f < .4; const s = { ac: this.de(c.ac, u.ac), voz: this.de(c.voz, u.voz), tom: this.de([0, 0, 5, -2, 3], u.tom), frase: this.de(FRASES, u.frase), resp: this.de(FRASES, u.resp), tambor: this.de(TAMBOR, u.tambor), arp: this.de([[0, 2, 4, 2], [0, 4, 2, 6], [4, 2, 0, 2], [0, 2, 4, 6]], u.arp) };
    s.vazio = calmo && !u.vazio && this.n > 0 && r() < c.respiro; s.mel = !s.vazio && r() < c.mel + .25; s.comArp = !s.vazio && r() < .55; s.oitava = r() < .3 ? 12 : 0;
    let g = Math.floor(r() * 5); s.notas = Array.from({ length: 6 }, () => { g = Math.max(-2, Math.min(8, g + this.de([-2, -1, 1, 2, 3, -3]))); return g; }); this.s = this.ultima = s;
  }
  /** Passo atual em segundos: com perigo o andamento sobe. */
  get passo() { return this.c.passo * (1 - .22 * Math.max(0, this.f - .3)); }
  /** Compõe uma semicolcheia. */
  andar(nota) {
    const { c, r } = this, k = this.n % 16, comp = Math.floor(this.n / 16) % 8; if (this.n && this.n % 128 === 0) this.secao();
    const alvo = Math.max(c.forca, Math.min(1, this.pedido())); if (k % 4 === 0) this.f += (alvo - this.f) * (alvo > this.f ? .5 : .1);   // o perigo chega depressa e vai embora devagar
    const f = this.f, s = this.s, P = this.passo, esc = MODOS[f > .5 && c.tenso || c.modo], raiz = c.raiz + s.tom, gr = (g) => raiz + esc[((g % 7) + 7) % 7] + 12 * Math.floor(g / 7), a = s.ac[comp % 4], hum = () => .85 + r() * .3;
    const por = (tipo, m, dur, vol, em = 0) => nota({ tipo, f: hz(m), dur: dur * P, vol: vol * hum(), em });
    if (k === 0) { for (const [i, g] of [0, 2, 4].entries()) por('fundo', gr(a + g) - (i ? 0 : 12), 17, i ? .075 : .12); if (f > .3 || comp % 2 === 0) por('grave', gr(a) - 24, f > .55 ? 4 : 14, .2); }
    // melodia: pergunta em dois compassos, resposta variada nos dois seguintes, silêncio no fim da seção
    if (s.mel && f < .75 && comp < 7) { const par = Math.floor(comp / 2) % 2, frase = comp % 2 ? s.resp : s.frase, i = frase.indexOf(k); if (i >= 0 && r() > .1 + f * .35) { const g = a + s.notas[(i + par) % 6] + (par && i === frase.length - 1 ? 1 : 0); por(s.voz, gr(g) + 12 * (g < 1 ? 1 : 0) + s.oitava, ((frase[i + 1] ?? 16) - k) * 1.15, .17 * (1 - f * .4)); } }
    if (s.comArp && f < .7 && k % 2 === 0 && comp > 0 && r() < .5 + f * .5) por('dedilhado', gr(a + s.arp[(k / 2) % 4]) + 12, 3, .055);
    // camadas do perigo, da mais discreta à mais forte
    if (f > .3 && (k === 0 || k === 3) && comp % (f > .45 ? 1 : 2) === 0) por('pulso', 38, 2.5, .24 * Math.min(1, f + .3));   // coração
    if (f > .45 && (k % 2 === 0 || f > .8)) por('corda', gr(a + [0, 0, 1, 0, 4, 0, 1, 2][(k >> 1) % 8]) - 12 + (f > .7 && comp % 4 === 3 ? 12 : 0), 1.3, .075 * Math.min(1, (f - .35) * 2.4) * (k % 4 ? .75 : 1));
    if (f > .58 && s.tambor.includes(k)) por('tambor', k ? 43 : 36, 3, .5 * (f - .15));
    if (f > .72 && k % 4 === 2) por('chocalho', 80, .7, .09 * f); if (f > .8 && comp % 4 === 3 && k >= 12) por('tambor', 40 + k - 12, 2, .4);
    if (f > .66 && k === 0 && comp % 4 === 0) por('metal', gr(a) - 12, 10, .085);
    this.n++; return P;
  }
}
/** Toca eventos do compositor num contexto de áudio. */
export function soar(c, saida, ruido, e, t) {
  const { tipo, f, dur, vol } = e, g = c.createGain(), fim = t + dur, env = (at, sus = .0005) => { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + at); g.gain.exponentialRampToValueAtTime(sus, fim); };
  const osc = (onda, freq, det = 0, alvo = g, f2 = 0) => { const o = c.createOscillator(); o.type = onda; o.frequency.setValueAtTime(freq, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + Math.min(dur, .18)); o.detune.value = det; o.connect(alvo); o.start(t); o.stop(fim + .05); return o; };
  const filtro = (tp, freq, q = .7) => { const b = c.createBiquadFilter(); b.type = tp; b.frequency.value = freq; b.Q.value = q; b.connect(g); return b; };
  g.connect(saida);
  if (tipo === 'fundo') { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + dur * .35); g.gain.linearRampToValueAtTime(.0005, fim); const b = filtro('lowpass', 700); osc('sawtooth', f, -7, b); osc('sawtooth', f, 7, b); }
  else if (tipo === 'grave') { env(.04); osc('triangle', f); }
  else if (tipo === 'flauta') { env(.07); const o = osc('sine', f), v = c.createOscillator(), vg = c.createGain(); v.frequency.value = 5; vg.gain.value = f * .006; v.connect(vg); vg.connect(o.frequency); v.start(t); v.stop(fim + .05); osc('triangle', f, 4); }
  else if (tipo === 'sino') { env(.004); osc('sine', f); const g2 = c.createGain(); g2.gain.value = .28; g2.connect(g); osc('sine', f * 2.76, 0, g2); }
  else if (tipo === 'metal') { env(.05); const b = filtro('lowpass', f * 3.2); osc('sawtooth', f, -5, b); osc('square', f, 5, b); }
  else if (tipo === 'corda') { env(.012); osc('sawtooth', f, 3, filtro('lowpass', 900 + f * 2, 1.4)); }
  else if (tipo === 'pulso') { env(.01); osc('sine', f, 0, g, f * .62); }
  else if (tipo === 'tambor') { env(.003); osc('sine', f * 1.9, 0, g, f * .8); const s = c.createBufferSource(), b = filtro('lowpass', 420); s.buffer = ruido; s.connect(b); s.start(t, f % 1); s.stop(t + .06); }
  else if (tipo === 'chocalho') { env(.004); const s = c.createBufferSource(), b = filtro('highpass', 5200); s.buffer = ruido; s.connect(b); s.start(t, f % 1); s.stop(fim); }
  else { env(.004); osc('triangle', f); osc('sine', f * 2, 0); }   // dedilhado
}
/** Eco curto de sala: tira o som seco de sintetizador. */
export function sala(c, seg = 2.2) { const n = Math.floor(c.sampleRate * seg), b = c.createBuffer(2, n, c.sampleRate); for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3; } const v = c.createConvolver(); v.buffer = b; return v; }
