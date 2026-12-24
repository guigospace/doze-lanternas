// escada.js — sobe e desce do Farol da Coroa. A malha do Navegador só conhece o terreno; aqui o caminho é a espiral e, no alto, um grafo pequeno que contorna caixas, colunas e o vão.
import { FAROL } from '../mundo/farol-dados.js';
const GIRO = FAROL.giro, PASSO = .32;
export class Escada {
  constructor(mundo, nav) {
    this.m = mundo; this.f = mundo.farol; this.nav = nav; const n = this.f.nos; const D = this.D = n.map((a) => n.map((b) => (a === b ? 0 : this.reto(a, b) ? Math.hypot(a.x - b.x, a.z - b.z) : 1e9)));
    for (let k = 0; k < n.length; k++) for (let i = 0; i < n.length; i++) for (let j = 0; j < n.length; j++) D[i][j] = Math.min(D[i][j], D[i][k] + D[k][j]);
  }
  onde(p) { return this.f.onde(p); }
  /** Um dos dois está no farol e há um andar de diferença: linha reta não serve. */
  separados(a, b) { return Math.abs((a.y ?? 0) - (b.y ?? 0)) > 1.4 && !!(this.f.onde(a) || this.f.onde(b)); }
  /** Dá para ir reto pelo piso do alto? `corta` = metros do fim que não contam (a caixa que se quer abrir). */
  reto(a, b, corta = 0) {
    const d = Math.hypot(b.x - a.x, b.z - a.z), y = this.f.topo, n = Math.ceil(d / .25); for (let i = 1; i <= n; i++) { if (d * (1 - i / n) < corta) return true; const x = a.x + (b.x - a.x) * i / n, z = a.z + (b.z - a.z) * i / n; if (this.m.chaoEm(x, z, y + .1) < y - .3 || this.nav.bate(x, z, y, .3)) return false; } return true;
  }
  /** Próximo ponto no alto para chegar a `alvo`. */
  noAlto(p, alvo, corta) {
    if (this.reto(p, alvo, corta)) return alvo; const N = this.f.nos, a = N.map((q) => (this.reto(p, q) ? Math.hypot(p.x - q.x, p.z - q.z) : 1e9)), b = N.map((q) => (this.reto(q, alvo, corta) ? Math.hypot(alvo.x - q.x, alvo.z - q.z) : 1e9)); let m = 1e9, r = null;
    for (let i = 0; i < N.length; i++) for (let j = 0; j < N.length; j++) { const c = a[i] + this.D[i][j] + b[j]; if (c < m) { m = c; r = [i, j]; } }
    if (!r) return N.reduce((x, q) => (Math.hypot(p.x - q.x, p.z - q.z) < Math.hypot(p.x - x.x, p.z - x.z) ? q : x)); let i = r[0];
    if (a[i] < .5) { if (i === r[1]) return alvo; let k = i, mk = 1e9; for (let q = 0; q < N.length; q++) if (q !== i && this.reto(N[i], N[q])) { const c = Math.hypot(N[i].x - N[q].x, N[i].z - N[q].z) + this.D[q][r[1]]; if (c < mk) { mk = c; k = q; } } i = k; }
    return N[i];
  }
  /** Para onde pisar agora, ou null se o farol não entra no caminho (aí vale a malha normal). */
  rumo(p, dest, tol) {
    const f = this.f, eu = f.onde(p), la = f.onde(dest);
    if (!eu && !la) { if (f.noVaoDaEntrada(p, 5.2) && f.raio(dest) > 5.6) return f.pe; return null; }   // sai do nicho da entrada antes de seguir viagem
    if (!eu) { if (!f.noVaoDaEntrada(p, 7.6)) return { malha: f.pe }; return f.raio(p) > 4.5 ? f.entrada : f.ponto(.25); }
    if (eu.topo) { if (la?.topo) return this.noAlto(p, dest, tol + .3); if (eu.r > FAROL.r0 && Math.abs(eu.t - GIRO) < .55) return f.ponto(GIRO - .45); return this.noAlto(p, f.chegada, 0); }
    if (la && !la.topo && Math.abs(la.t - eu.t) < PASSO) return dest;
    if (la && (la.topo || la.t > eu.t)) return eu.t + PASSO >= GIRO ? f.chegada : f.ponto(eu.t + PASSO);
    return eu.t < PASSO + .05 ? f.entrada : f.ponto(eu.t - PASSO);
  }
  /** Leva c. Devolve undefined se não é assunto do farol; senão, true ao chegar. */
  andar(c, dest, vel, dt, { tol = 1, girar = true, simples = false } = {}) {
    const p = c.pos, f = this.f; dest = f.firmar(dest); if (f.raio(p) > 9 && !f.onde(dest)) return undefined; const alvo = this.rumo(p, dest, tol); if (!alvo) return undefined; if (alvo.malha) return this.nav.andar(c, alvo.malha, vel, dt, { tol: .5, girar, simples, chao: true }) && false;
    const E = c.escada ||= { t: 0, x: p.x, y: p.y, z: p.z, ruim: 0, quando: -9, desvia: 0 }, agora = performance.now(); if (c.nav) { c.nav.l = null; c.nav.ang = null; }
    if (Math.hypot(dest.x - p.x, dest.z - p.z) < tol && dest.y !== undefined && Math.abs(dest.y - p.y) < (f.onde(dest)?.topo ? .15 : 1.3)) { E.t = 0; if (!simples) c.ator.mover(0, 0, 0, dt); return true; }
    if (simples) { let falta = vel * dt; for (let i = 0; i < 40 && falta > .001; i++) { const q = this.rumo(p, dest, tol); if (!q || q.malha) break; const n = Math.hypot(q.x - p.x, q.z - p.z); if (n < .02) break; const k = Math.min(.3, falta, n); p.x += (q.x - p.x) / n * k; p.z += (q.z - p.z) / n * k; p.y = this.m.chaoEm(p.x, p.z, p.y + .3); c.ator.rot = Math.atan2(q.x - p.x, q.z - p.z) || c.ator.rot; falta -= k; } return false; }
    let ang = Math.atan2(alvo.x - p.x, alvo.z - p.z);
    // saída garantida: sem progresso, tenta de lado; insistindo, volta ao meio do caminho
    if (agora - E.quando > 1500) { E.t = 0; E.ruim = 0; E.x = p.x; E.y = p.y; E.z = p.z; } E.quando = agora; E.t += dt; if (E.t > 1.2) { if (Math.hypot(p.x - E.x, p.z - E.z, p.y - E.y) < vel * .3) { E.ruim++; E.desvia = .5; E.lado = E.ruim % 2 ? 1 : -1; if (E.ruim > 5) { const o = f.onde(p), q = !o ? f.pe : o.topo ? f.chegada : f.ponto(o.t); p.set(q.x, q.y, q.z); E.ruim = 0; } } else E.ruim = 0; E.t = 0; E.x = p.x; E.y = p.y; E.z = p.z; }
    if (E.desvia > 0) { E.desvia -= dt; ang += 1.1 * E.lado; } c.ator.mover(Math.sin(ang), Math.cos(ang), Math.min(vel, Math.hypot(alvo.x - p.x, alvo.z - p.z) / Math.max(dt, .001)), dt, { girar }); return false;
  }
}
