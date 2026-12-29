// escalar.js — escalada livre em paredões, rochas, ruínas e colunas. Serve ao jogador (teclas) e aos rivais (sempre para cima ou para baixo).
// c.escala existe enquanto o corpo está agarrado: { n: normal da parede, monta?, impulso, vida }.
import { nivel01 } from '../../dados/habilidades.js';
import { girarPara, limitar } from '../../core/util.js';
const RAIO = .36, PEITO = .75, MAO = 1.4, PE = .3, MINIMO = .66, DEGRAU = 1.5, SUAVE = (k) => k * k * (3 - 2 * k), TERRA = { terra: true };
export class Escalada {
  constructor(partida) { this.partida = partida; this.jogo = partida.jogo; this.M = partida.mundo; this.conta = { rivais: 0, topo: 0 }; }
  /** O que ocupa este ponto: terreno, colisor ou null. */
  solido(x, y, z) { if (this.M.alturaEm(x, z) > y) return TERRA; for (const c of this.M.perto(x, z)) if (c.topo > y && c.base < y && this.M.dentro(c, x, z)) return c; return null; }
  /** Primeiro sólido em linha reta: { d, x, z (ponto livre antes dele), n } ou null. `dentro` = já começou dentro. */
  sonda(x, y, z, dx, dz, L) {
    let px = x, pz = z; if (this.solido(x, y, z)) return { dentro: true };
    for (let d = .05; d <= L; d += .05) { const qx = x + dx * d, qz = z + dz * d, s = this.solido(qx, y, qz); if (s) return { d: d - .05, x: px, z: pz, s, n: this.normal(s, px, pz, qx, qz, dx, dz) }; px = qx; pz = qz; } return null;
  }
  normal(s, px, pz, qx, qz, dx, dz) {
    if (s.terra) { const mx = Math.floor(px) !== Math.floor(qx), mz = Math.floor(pz) !== Math.floor(qz); return (mx === mz ? Math.abs(dx) >= Math.abs(dz) : mx) ? { x: -Math.sign(dx), z: 0 } : { x: 0, z: -Math.sign(dz) }; }
    if (s.r !== undefined) { const n = Math.hypot(px - s.x, pz - s.z) || 1; return { x: (px - s.x) / n, z: (pz - s.z) / n }; }
    const ax = px - s.x, az = pz - s.z, lx = ax * s.cos - az * s.sen, lz = ax * s.sen + az * s.cos, em = Math.abs(lx) - s.w / 2 > Math.abs(lz) - s.d / 2, nx = em ? Math.sign(lx) : 0, nz = em ? 0 : Math.sign(lz); return { x: nx * s.cos + nz * s.sen, z: -nx * s.sen + nz * s.cos };
  }
  /** Altura do topo da parede logo adiante, procurando de `y` até `y + alto`; null se não acaba. */
  topo(x, z, y, alto) { let h = null; for (let q = 0; q <= alto; q += .1) if (!this.solido(x, y + q, z)) { h = y + q; break; } return h === null ? null : this.M.chaoEm(x, z, h + .02); }
  cabe(x, z, y) { for (const q of [.3, .8, 1.4]) if (this.solido(x, y + q, z)) return false; return true; }
  pode(c) { return c.vivo && !c.escala && !c.golpe && !(c.preso > 0) && !(c.efeitos.atordoado > 0) && !(c.esquivando > 0) && !(c.semEscalar > this.jogo.tempo) && !c.ehCriatura; }
  /** Tenta agarrar a parede na direção (dx, dz). reto = quanto precisa estar de frente (0..1). */
  comecar(c, dx, dz, { reto = .8, alcance = .3 } = {}) {
    if (!this.pode(c)) return false; const p = c.pos; if (this.M.farol?.raio(p) < 7.2) return false;   // as paredes do farol são lisas: lá se sobe pela escada
    const h = this.sonda(p.x, p.y + PEITO, p.z, dx, dz, RAIO + alcance); if (!h || h.dentro || h.s.liso || -(h.n.x * dx + h.n.z * dz) < reto) return false;
    const ix = h.x - h.n.x * .25, iz = h.z - h.n.z * .25, topo = this.topo(ix, iz, p.y + .1, 26); if (topo !== null && topo - p.y < MINIMO) return false;
    if (this.solido(h.x + h.n.x * RAIO, p.y + PEITO, h.z + h.n.z * RAIO)) return false;
    this.prender(c, h.n, h.x + h.n.x * RAIO, p.y, h.z + h.n.z * RAIO); if (topo !== null && topo - p.y < DEGRAU && this.cabe(h.x - h.n.x * .5, h.z - h.n.z * .5, topo)) this.montar(c, topo); return true;
  }
  /** Na beirada: vira de frente para a parede e desce agarrado. */
  descer(c, dx, dz) {
    if (!this.pode(c) || !c.ator.noChao) return false; const p = c.pos; if (this.M.farol?.raio(p) < 7.2) return false;
    let q = 0; for (let d = .25; d <= .9; d += .1) if (this.M.chaoEm(p.x + dx * d, p.z + dz * d, p.y) < p.y - 1.8) { q = d; break; } if (!q) return false;
    const h = this.sonda(p.x + dx * (q + .45), p.y - .4, p.z + dz * (q + .45), -dx, -dz, 1.2); if (!h || h.dentro || h.s.liso) return false; const x = h.x + h.n.x * RAIO, z = h.z + h.n.z * RAIO; if (this.solido(x, p.y - 1, z)) return false;
    this.prender(c, h.n, x, p.y - 1.3, z, .4); c.escala.desceu = true; return true;
  }
  prender(c, n, x, y, z, dur = .14) {
    const a = c.ator, p = c.pos; a.soltar(); a.congelado = true; a.vel.set(0, 0, 0); a.noChao = true; a.saltando = false; c.nadando = false; c.correndo = false; c.bloqueando && this.partida.modulos.combate?.golpes.bloquear(c, false);
    c.escala = { n, impulso: 0, vida: c.vida, t: 0, anda: 0, entra: { x0: p.x, y0: p.y, z0: p.z, x, y, z, t: 0, dur } }; if (c.ehJogador) { this.jogo.audio.tocar('passo', { vol: 1.4 }); this.partida.eventos.emitir('escalou', {}); } else this.conta.rivais++;
  }
  montar(c, topo) { const E = c.escala, p = E.entra || c.pos, n = E.n; E.monta = { x0: p.x, y0: p.y, z0: p.z, x1: p.x - n.x * (RAIO + .4), y1: topo, z1: p.z - n.z * (RAIO + .4), t: 0, dur: .3 + .13 * Math.min(1.5, topo - p.y) }; }
  /** Larga a parede. impulso: { x, z, y } em m/s. */
  soltar(c, impulso = null, chao = false) {
    if (!c.escala) return; const a = c.ator; c.escala = null; a.congelado = false; a.noChao = chao; a.vel.set(impulso?.x || 0, impulso?.y || 0, impulso?.z || 0); c.semEscalar = this.jogo.tempo + (chao ? .25 : .45); if (!chao) { a.soltar(); if (impulso) { a.saltando = true; a.tocar('Salto', { manter: true, fade: .06 }); } }
  }
  /** Um quadro agarrado. lat: -1..1 (direita positiva), sobe: -1..1. Devolve quanto se moveu. */
  atualizar(c, dt, lat, sobe) {
    const E = c.escala, a = c.ator, p = c.pos, M = this.M; if (!E) return 0; if (!c.vivo) { this.soltar(c); return 0; }
    E.t += dt; if (E.vida - c.vida > 9 && !E.monta) { this.soltar(c, { x: E.n.x * 2, y: 1, z: E.n.z * 2 }); if (c.ehJogador) this.jogo.ui.aviso('O golpe derrubou você da parede', 'ruim', 3); return 0; } E.vida = Math.max(c.vida, E.vida - 6 * dt);
    a.rot = girarPara(a.rot, Math.atan2(-E.n.x, -E.n.z), 14, dt); c.semFolego = .5; a.laco('Escalar', .12, E.anda);
    if (E.entra) { const e = E.entra, k = SUAVE(Math.min(1, (e.t += dt) / e.dur)); p.set(e.x0 + (e.x - e.x0) * k, e.y0 + (e.y - e.y0) * k, e.z0 + (e.z - e.z0) * k); E.anda = 1; if (e.t >= e.dur) E.entra = null; return 0; }
    if (E.monta) { const m = E.monta, k = Math.min(1, (m.t += dt) / m.dur), v = SUAVE(Math.min(1, k * 1.5)), f = SUAVE(limitar((k - .4) / .6, 0, 1)); p.set(m.x0 + (m.x1 - m.x0) * f, m.y0 + (m.y1 - m.y0) * v, m.z0 + (m.z1 - m.z0) * f); E.anda = 1.6; if (k >= 1) { this.conta.topo++; this.soltar(c, null, true); a.laco('Idle', .15); } return 0; }
    const ag = nivel01(c.hab, 'agilidade'), lento = (c.efeitos.lento > 0 ? .5 : 1) * (E.cansado ? .5 : 1), n = Math.hypot(lat, sobe); if (n > 1) { lat /= n; sobe /= n; }
    let vy = sobe * (sobe < 0 ? 2.1 : 1.45 + .95 * ag) * lento, vl = lat * (1.3 + .8 * ag) * lento; if (E.impulso > 0) { E.impulso -= dt; vy = E.iy * 5.4; vl = E.il * 5; }
    const x0 = p.x, y0 = p.y, z0 = p.z, n0 = E.n, dir = { x: n0.z, z: -n0.x }, s = Math.sign(vl);   // dir: a direita de quem olha para a parede
    if (vl) {
      const lx = dir.x * s, lz = dir.z * s, q = Math.abs(vl) * dt, canto = this.sonda(p.x, p.y + PEITO, p.z, lx, lz, RAIO + q);
      if (canto && !canto.dentro) { if (!canto.s.liso) { E.n = canto.n; p.x = canto.x + canto.n.x * RAIO; p.z = canto.z + canto.n.z * RAIO; } }
      else if (!canto) {
        const nx = p.x + lx * q, nz = p.z + lz * q, f = this.frente(nx, p.y, nz, n0); if (f) this.colar(p, E, f);
        else { const v = this.sonda(p.x + lx * .62 - n0.x * (RAIO + .3), p.y + PEITO, p.z + lz * .62 - n0.z * (RAIO + .3), -lx, -lz, .7); if (v && !v.dentro && !v.s.liso && !this.solido(v.x + v.n.x * RAIO, p.y + PEITO, v.z + v.n.z * RAIO)) E.entra = { x0: p.x, y0: p.y, z0: p.z, x: v.x + v.n.x * RAIO, y: p.y, z: v.z + v.n.z * RAIO, t: 0, dur: .24 }, E.n = v.n; }   // dobra a quina
      }
    }
    if (E.entra) return 1;
    if (vy > 0) {
      const ix = p.x - E.n.x * (RAIO + .3), iz = p.z - E.n.z * (RAIO + .3);
      if (!this.solido(ix, p.y + MAO, iz)) { const h = M.chaoEm(ix, iz, p.y + MAO); if (h > p.y + .05 && this.cabe(p.x - E.n.x * (RAIO + .4), p.z - E.n.z * (RAIO + .4), h)) { this.montar(c, h); return 1; } vy = 0; }
      if (vy && !this.solido(p.x, p.y + 1.75, p.z)) p.y += vy * dt;
    } else if (vy < 0) {
      p.y += vy * dt; const ch = M.chaoEm(p.x, p.z, Math.max(p.y, y0) + .1); if (p.y <= ch + .02) { p.y = ch; this.soltar(c, null, true); c.semEscalar = this.jogo.tempo + .5; return 1; }
      if (M.aguaEm(p.x, p.z) > 1.2 && p.y < M.alturaEm(p.x, p.z) + M.aguaEm(p.x, p.z) - .9) { this.soltar(c); return 1; }
    }
    let f = this.frente(p.x, p.y, p.z, E.n); if (f) { this.colar(p, E, f); if (this.solido(p.x, p.y + PEITO, p.z)) f = null; } if (!f) { if (vy < 0) { this.soltar(c); return 1; } p.set(x0, y0, z0); E.n = n0; if (vl && vy > 0) return this.atualizar(c, 0, 0, sobe); }
    const andou = Math.hypot(p.x - x0, p.y - y0, p.z - z0) / Math.max(dt, .001); E.anda = andou > .1 ? limitar(andou / 1.7, .5, 2.4) * (vy < -.1 ? -1 : 1) : 0;
    E.passo = (E.passo || 0) + andou * dt; if (E.passo > .75) { E.passo = 0; if (c.ehJogador) { this.jogo.audio.tocar('passo', { vol: .7 }); this.partida.barulho(p, 5 * (1 - nivel01(c.hab, 'furtividade') * .55), c); } }
    if (andou > .1) { const custo = (E.impulso > 0 ? 0 : 7.6) * (1 - .3 * ag - .25 * nivel01(c.hab, 'folego')) * Math.min(1, n); c.folego = Math.max(0, c.folego - custo * dt); }
    if (c.folego <= 0) { if (c.ehJogador) { this.soltar(c); this.jogo.ui.aviso('Você ficou sem fôlego e escorregou', 'ruim', 3.5); } else E.cansado = true; } return andou;
  }
  /** A parede ainda está na frente? Procura no peito e, perto do topo, no pé. */
  frente(x, y, z, n) { for (const h of [PEITO, PE]) { const f = this.sonda(x, y + h, z, -n.x, -n.z, RAIO + .55); if (f && !f.dentro && !f.s.liso) return f; } return null; }
  colar(p, E, f) { E.n = f.n; p.x = f.x + f.n.x * RAIO; p.z = f.z + f.n.z * RAIO; const R = this.M.raio - .6, r = Math.hypot(p.x, p.z); if (r > R) { p.x *= R / r; p.z *= R / r; } }
  impulso(c, lat, sobe) { const E = c.escala; if (!E || E.entra || E.monta || E.impulso > 0 || !c.gastarFolego(13)) return false; const n = Math.hypot(lat, sobe); E.impulso = .2; E.il = n ? lat / n : 0; E.iy = n ? Math.max(0, sobe / n) : 1; return true; }
}
