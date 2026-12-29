// navegar.js — achar caminho: malha grossa (A*) para longe e desvio local de árvores, penhascos e água para perto.
import { FUNDO_NADO } from './golpes.js';
import { Escada } from './escada.js';
const LADO = 3, DIRS = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]], SONDAS = [0, .4, -.4, .8, -.8, 1.3, -1.3, 1.9, -1.9, 2.6, -2.6];
export class Navegador {
  constructor(mundo) {
    const t0 = performance.now();
    this.m = mundo; this.R = mundo.raio || 150; const n = this.n = Math.ceil(this.R * 2 / LADO), N = n * n; this.passa = new Uint8Array(N); this.g = new Float32Array(N); this.de = new Int32Array(N); this.visto = new Uint32Array(N); this.feito = new Uint32Array(N); this.vez = 0; this.cota = 0;
    const seco = new Uint8Array(N); for (let k = 0; k < N; k++) { const [x, z] = this.ponto(k); seco[k] = Math.hypot(x, z) < this.R - 2 && this.raso(x, z) && !this.bate(x, z, mundo.alturaEm(x, z), .3) ? 1 : 0; }
    this.seco = seco;
    for (let k = 0; k < N; k++) if (seco[k]) { const i = k % n, j = (k / n) | 0, [x, z] = this.ponto(k); for (let d = 0; d < 8; d++) { const a = i + DIRS[d][0], b = j + DIRS[d][1]; if (a < 0 || b < 0 || a >= n || b >= n || !seco[b * n + a]) continue; if (this.trecho(x, z, x + DIRS[d][0] * LADO, z + DIRS[d][1] * LADO, .3)) this.passa[k] |= 1 << d; } }
    // segunda malha, só para quando o seco não liga: atravessar a nado (custa mais)
    this.nado = new Uint8Array(N); this.molhado = new Uint8Array(N); for (let k = 0; k < N; k++) { const [x, z] = this.ponto(k); this.molhado[k] = !seco[k] && Math.hypot(x, z) < this.R - 2 && !this.raso(x, z) ? 1 : 0; }
    for (let k = 0; k < N; k++) if (seco[k] || this.molhado[k]) { const i = k % n, j = (k / n) | 0, [x, z] = this.ponto(k); for (let d = 0; d < 8; d++) { const a = i + DIRS[d][0], b = j + DIRS[d][1], q = b * n + a; if (a < 0 || b < 0 || a >= n || b >= n || (!seco[q] && !this.molhado[q]) || (seco[k] && seco[q])) continue; if (this.trecho(x, z, x + DIRS[d][0] * LADO, z + DIRS[d][1] * LADO, .3, true)) this.nado[k] |= 1 << d; } }
    // paredões que um tributo escala: só ligações retas entre células secas. via: 1 = sobe, 2 = desce agarrado
    this.sobe = new Uint8Array(N); this.desce = new Uint8Array(N); this.via = new Uint8Array(N);
    for (let k = 0; k < N; k++) if (seco[k]) { const i = k % n, j = (k / n) | 0, [x, z] = this.ponto(k); for (const d of [0, 2, 4, 6]) { const a = i + DIRS[d][0], b = j + DIRS[d][1]; if (a < 0 || b < 0 || a >= n || b >= n || !seco[b * n + a] || this.passa[k] & (1 << d)) continue; if (this.paredao(x, z, DIRS[d][0], DIRS[d][1])) { this.sobe[k] |= 1 << d; const q = b * n + a, o = (d + 4) % 8; if (!(this.passa[q] & (1 << o))) this.desce[q] |= 1 << o; } } }
    if (mundo.farol) this.escada = new Escada(mundo, this);
    this.msCarga = performance.now() - t0;
  }
  ponto(k) { return [(k % this.n + .5) * LADO - this.R, (((k / this.n) | 0) + .5) * LADO - this.R]; }
  indice(x, z) { const c = (v) => Math.max(0, Math.min(this.n - 1, Math.floor((v + this.R) / LADO))); return c(z) * this.n + c(x); }
  raso(x, z) { return this.m.aguaEm(x, z) <= FUNDO_NADO || this.m.chaoEm(x, z, this.m.alturaEm(x, z) + this.m.aguaEm(x, z) + .3) > this.m.alturaEm(x, z) + this.m.aguaEm(x, z) - .4; }
  bate(x, z, y, folga = .3) { for (const c of this.m.perto(x, z, folga)) if (c.topo > y + .5 && c.base < y + 1.5 && this.m.dentro(c, x, z, folga)) return true; return false; }
  /** Dá para andar em linha reta? Sobe até 0,49 m por degrau (o limite do Ator), desce até 2,6 m. */
  piso(x, z) { const h = this.m.alturaEm(x, z), a = this.m.aguaEm(x, z); return a > FUNDO_NADO ? h + a - .92 : h; }
  trecho(x0, z0, x1, z1, passo = .3, nadando = false) {
    const d = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(d / passo)); let y = nadando ? this.piso(x0, z0) : this.m.alturaEm(x0, z0);
    for (let i = 1; i <= n; i++) { const t = i / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t, h = nadando ? this.piso(x, z) : this.m.alturaEm(x, z); if (h - y > .49 || y - h > 2.6 || (!nadando && !this.raso(x, z))) return false; if (this.bate(x, z, h, .25)) return false; y = h; } return true;
  }
  /** De (x, z), andando LADO metros, há só subida (com pelo menos um paredão) até 14 m? */
  paredao(x, z, dx, dz) { let y = this.m.alturaEm(x, z), m = 0; const y0 = y; for (let d = .3; d <= LADO + .01; d += .3) { const X = x + dx * d, Z = z + dz * d, h = this.m.alturaEm(X, Z); if (h < y - .3 || !this.raso(X, Z) || this.bate(X, Z, h, .25)) return false; m = Math.max(m, h - y); y = Math.max(y, h); } return m > .66 && y - y0 < 14; }
  /** Ponto seco mais próximo, para destinos dentro d'água ou de pedra. */
  secoPerto(x, z) { const k = this.indice(x, z); if (this.seco[k]) return { x, z }; const i = k % this.n, j = (k / this.n) | 0; for (let r = 1; r < 14; r++) for (let a = -r; a <= r; a++) for (const [p, q] of [[i + a, j - r], [i + a, j + r], [i - r, j + a], [i + r, j + a]]) if (p >= 0 && q >= 0 && p < this.n && q < this.n && this.seco[q * this.n + p]) { const [X, Z] = this.ponto(q * this.n + p); return { x: X, z: Z }; } return { x: 0, z: 0 }; }
  rota(de, para, nadar = false, escala = false) {
    const n = this.n, a0 = this.secoPerto(de.x, de.z), b0 = this.secoPerto(para.x, para.z), a = this.indice(a0.x, a0.z), b = this.indice(b0.x, b0.z); if (a === b) return [b0];
    const V = ++this.vez, bi = b % n, bj = (b / n) | 0, h = (k) => { const x = Math.abs(k % n - bi), y = Math.abs(((k / n) | 0) - bj); return Math.max(x, y) + .414 * Math.min(x, y); };
    const F = [h(a)], K = [a]; const sobe = (i) => { while (i) { const p = (i - 1) >> 1; if (F[p] <= F[i]) break; [F[p], F[i]] = [F[i], F[p]]; [K[p], K[i]] = [K[i], K[p]]; i = p; } }, tira = () => { const k = K[0], f = F.pop(), c = K.pop(); if (F.length) { F[0] = f; K[0] = c; let i = 0; for (;;) { let m = i; const l = 2 * i + 1, r = l + 1; if (l < F.length && F[l] < F[m]) m = l; if (r < F.length && F[r] < F[m]) m = r; if (m === i) break; [F[m], F[i]] = [F[i], F[m]]; [K[m], K[i]] = [K[i], K[m]]; i = m; } } return k; };
    this.g[a] = 0; this.visto[a] = V; this.de[a] = -1; this.via[a] = 0; let melhor = a, mh = h(a), it = 0;
    while (K.length && it++ < 6000) { const k = tira(); if (this.feito[k] === V) continue; this.feito[k] = V; const hk = h(k); if (hk < mh) { mh = hk; melhor = k; } if (k === b) break; for (let d = 0; d < 8; d++) { const b = 1 << d, v = (this.passa[k] | (nadar ? this.nado[k] : 0)) & b ? 0 : !escala ? -1 : this.sobe[k] & b ? 1 : this.desce[k] & b ? 2 : -1; if (v < 0) continue; const q = k + DIRS[d][0] + DIRS[d][1] * n, c = this.g[k] + (d & 1 ? 1.414 : 1) * (this.molhado[q] ? 4 : 1) + (v ? .8 + Math.abs(this.m.alturaEm(...this.ponto(q)) - this.m.alturaEm(...this.ponto(k))) * .4 : 0); if (this.visto[q] !== V || c < this.g[q]) { this.visto[q] = V; this.g[q] = c; this.de[q] = k; this.via[q] = v; F.push(c + h(q) * 1.05); K.push(q); sobe(K.length - 1); } } }
    const l = []; for (let k = melhor; k >= 0 && l.length < 400; k = this.de[k]) { const [x, z] = this.ponto(k); l.push({ x, z, via: this.via[k] }); } l.reverse(); if (melhor === b) l.push(b0); else if (!nadar) return this.rota(de, para, true, escala); else l.falhou = true; l.nada = nadar; return l;
  }
  /** Leva c na direção de `dest`. Devolve true ao chegar (tol). Chame uma vez por quadro. */
  andar(c, dest, vel, dt, { tol = 1, girar = true, simples = false, chao = false } = {}) {
    if (this.escada && !chao) { const r = this.escada.andar(c, dest, vel, dt, { tol, girar, simples }); if (r !== undefined) return r; }
    const p = c.pos, t = this.m.tempoNav, d = Math.hypot(dest.x - p.x, dest.z - p.z), N = c.nav ||= { i: 0, tR: 0, tS: 0, ang: null, px: p.x, pz: p.z, tP: 0 };
    if (d < tol) { if (!simples) c.ator.mover(0, 0, 0, dt); N.ang = null; return true; }
    N.tR -= dt; if (!N.l || N.dx === undefined || Math.hypot(N.dx - dest.x, N.dz - dest.z) > 3 + d * .12 || N.tR <= 0) {
      if (d < 9 && this.trecho(p.x, p.z, dest.x, dest.z)) { N.l = [{ x: dest.x, z: dest.z }]; N.i = 0; N.tR = 1; N.dx = dest.x; N.dz = dest.z; }
      else if (this.cota > 0 || !N.l) { this.cota--; N.l = this.rota(p, dest, false, !!c.ficha?.id && !c.ehCriatura && !(N.evita > performance.now())); if (N.l.falhou && simples) N.l = [this.secoPerto(dest.x, dest.z)]; else if (N.l.falhou && N.l.length < 3) { N.l = null; N.ang = null; c.ator.mover(0, 0, 0, dt); return true; } N.nada = !!N.l.nada; N.i = 0; N.tR = 5 + Math.random() * 3; N.dx = dest.x; N.dz = dest.z; }
    }
    while (N.i < N.l.length - 1 && Math.hypot(N.l[N.i].x - p.x, N.l[N.i].z - p.z) < (N.l[N.i].via || N.l[N.i + 1].via ? .9 : 1.8) && (!N.l[N.i].via || Math.abs(this.m.alturaEm(N.l[N.i].x, N.l[N.i].z) - p.y) < 1.2)) { N.i++; N.tE = 0; } const alvo = N.l[N.i] || dest; let dx = alvo.x - p.x, dz = alvo.z - p.z; const n = Math.hypot(dx, dz) || 1; if (N.i >= N.l.length - 1 && n < .7) N.tR = 0; dx /= n; dz /= n;
    if (simples) { const k = Math.min(vel * (alvo.via ? .45 : 1) * dt, n); p.x += dx * k; p.z += dz * k; p.y = this.m.chaoEm(p.x, p.z, p.y + .6); c.ator.rot = Math.atan2(dx, dz); return false; }
    const S = c.partida?.escalada, alto = !c.ehCriatura && p.y - this.m.alturaEm(p.x, p.z) > 1.5;
    if (S && (alvo.via || alto)) {   // paredão no caminho, ou em cima de uma pedra: agarra e sobe ou desce
      if (alvo.via === 1 && !alto ? S.comecar(c, dx, dz, { reto: .6, alcance: .45 }) : S.descer(c, dx, dz)) { N.tE = 0; return false; }
      if ((N.tE = (N.tE || 0) + dt) > 7) { N.tE = 0; N.tR = 0; N.l = null; N.evita = performance.now() + 25000; return false; } c.ator.mover(dx, dz, Math.min(vel, 3), dt, { girar }); return false;
    }
    N.tS -= dt; if (N.tS <= 0 || N.ang === null) { N.tS = .14; N.ang = this.sondar(c, Math.atan2(dx, dz), Math.min(1.7, n + .2), N); }
    N.tP += dt; if (N.tP > 1.1) { if (Math.hypot(p.x - N.px, p.z - N.pz) < vel * .3) { N.preso = (N.preso || 0) + 1; N.ang = Math.random() * 6.283; N.tS = .7; N.tR = 0; if (N.preso > 6) { const s = this.secoPerto(p.x + (Math.random() - .5) * 5, p.z + (Math.random() - .5) * 5); if (!c.visivel) { p.x = s.x; p.z = s.z; p.y = this.m.alturaEm(s.x, s.z); } N.preso = 0; } } else N.preso = 0; N.px = p.x; N.pz = p.z; N.tP = 0; }
    c.ator.mover(Math.sin(N.ang), Math.cos(N.ang), vel, dt, { girar }); return false;
  }
  sondar(c, ang, L, N) {
    const p = c.pos; for (const s of SONDAS) { const k = s * (N.lado || 1), a = ang + k; if (this.livre(p, a, L, N.nada)) { if (s) N.lado = Math.sign(k) || 1; return a; } } return ang + (Math.random() - .5) * 2;
  }
  livre(p, a, L, nada = false) { const sx = Math.sin(a), sz = Math.cos(a); let y = p.y; for (let d = .45; d <= L; d += .42) { const x = p.x + sx * d, z = p.z + sz * d, h = nada && this.m.aguaEm(x, z) > FUNDO_NADO ? this.piso(x, z) : this.m.chaoEm(x, z, y + .2); if (h - y > .49 || y - h > 2.8 || Math.hypot(x, z) > this.R - 1) return false; if (!nada && this.m.aguaEm(x, z) > FUNDO_NADO && this.m.aguaEm(p.x, p.z) < FUNDO_NADO && h < this.m.alturaEm(x, z) + .3) return false; if (this.bate(x, z, y, .3)) return false; y = h; } return true; }
}
