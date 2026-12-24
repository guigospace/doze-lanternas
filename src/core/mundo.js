// mundo.js — chão e colisões. Todo cenário andável é um Mundo (ou o estende e troca alturaEm).
export class Mundo {
  constructor({ limites = null } = {}) {
    this.limites = limites;          // { minX, maxX, minZ, maxZ } ou { raio } (círculo na origem)
    this.celula = 4; this.grade = new Map(); this.soltos = 0; this.degrau = 0.45;
  }
  /** Altura do terreno (sem objetos). Sobrescreva para relevo. */
  alturaEm(x, z) { return 0; }
  /** Profundidade da água no ponto (0 = seco). */
  aguaEm(x, z) { return 0; }
  _por(c, x0, z0, x1, z1) {
    c.chaves = [];
    for (let i = Math.floor(x0 / this.celula); i <= Math.floor(x1 / this.celula); i++)
      for (let j = Math.floor(z0 / this.celula); j <= Math.floor(z1 / this.celula); j++) {
        const k = i * 73856093 ^ j * 19349663; if (!this.grade.has(k)) this.grade.set(k, new Set());
        this.grade.get(k).add(c); c.chaves.push(k);
      }
    return c;
  }
  /** Cilindro. base/topo em metros absolutos; padrão infinito. Devolve o colisor (para remover). */
  circulo(x, z, r, { base = -1e3, topo = 1e3 } = {}) { return this._por({ x, z, r, base, topo }, x - r, z - r, x + r, z + r); }
  /** Caixa centrada em x,z com largura w (X) e fundo d (Z), girada `rot` rad em Y. Dá para subir nela se topo for finito. */
  caixa(x, z, w, d, { base = -1e3, topo = 1e3, rot = 0 } = {}) {
    const e = rot ? Math.hypot(w, d) / 2 : 0, ex = e || w / 2, ez = e || d / 2;
    return this._por({ x, z, w, d, cos: Math.cos(rot), sen: Math.sin(rot), base, topo }, x - ex, z - ez, x + ex, z + ez);
  }
  remover(c) { for (const k of c.chaves) this.grade.get(k)?.delete(c); }
  *perto(x, z, r = 0) {
    const vistos = new Set();
    for (let i = Math.floor((x - r) / this.celula); i <= Math.floor((x + r) / this.celula); i++)
      for (let j = Math.floor((z - r) / this.celula); j <= Math.floor((z + r) / this.celula); j++)
        for (const c of this.grade.get(i * 73856093 ^ j * 19349663) || []) if (!vistos.has(c)) { vistos.add(c); yield c; }
  }
  static local(c, x, z) { const dx = x - c.x, dz = z - c.z; return [dx * c.cos - dz * c.sen, dx * c.sen + dz * c.cos]; }
  dentro(c, x, z, folga = 0) {
    if (c.r !== undefined) return Math.hypot(x - c.x, z - c.z) < c.r + folga;
    const [lx, lz] = Mundo.local(c, x, z); return Math.abs(lx) < c.w / 2 + folga && Math.abs(lz) < c.d / 2 + folga;
  }
  /** Chão real sob um corpo em altura y: terreno ou topo de objeto alcançável. */
  chaoEm(x, z, y = 1e9) {
    let h = this.alturaEm(x, z);
    for (const c of this.perto(x, z)) if (c.topo < 900 && c.topo > h && c.topo <= y + this.degrau && this.dentro(c, x, z)) h = c.topo;
    return h;
  }
  /** Empurra pos {x,y,z} para fora dos colisores e para dentro dos limites. Altera pos; devolve true se tocou em algo. */
  resolver(pos, raio = 0.3, altura = 1.6) {
    let tocou = false;
    for (let it = 0; it < 2; it++) for (const c of this.perto(pos.x, pos.z, raio)) {
      if (pos.y + this.degrau >= c.topo || pos.y + altura <= c.base) continue;
      if (c.r !== undefined) {
        const dx = pos.x - c.x, dz = pos.z - c.z, d = Math.hypot(dx, dz), m = c.r + raio;
        if (d < m) { const k = d > 1e-4 ? m / d : 0; pos.x = c.x + (k ? dx * k : m); pos.z = c.z + dz * k; tocou = true; }
      } else {
        const [lx, lz] = Mundo.local(c, pos.x, pos.z), hx = c.w / 2, hz = c.d / 2;
        let nx = lx, nz = lz;
        const cx = Math.max(-hx, Math.min(hx, lx)), cz = Math.max(-hz, Math.min(hz, lz)), ex = lx - cx, ez = lz - cz, d = Math.hypot(ex, ez);
        if (d >= raio) continue;
        if (d > 1e-5) { nx = cx + ex / d * raio; nz = cz + ez / d * raio; }
        else if (hx - Math.abs(lx) < hz - Math.abs(lz)) nx = (Math.sign(lx) || 1) * (hx + raio); else nz = (Math.sign(lz) || 1) * (hz + raio);
        pos.x = c.x + nx * c.cos + nz * c.sen; pos.z = c.z - nx * c.sen + nz * c.cos; tocou = true;
      }
    }
    const L = this.limites;
    if (L?.raio) { const d = Math.hypot(pos.x, pos.z); if (d > L.raio - raio) { const k = (L.raio - raio) / d; pos.x *= k; pos.z *= k; tocou = true; } }
    else if (L) {
      const x = Math.max(L.minX + raio, Math.min(L.maxX - raio, pos.x)), z = Math.max(L.minZ + raio, Math.min(L.maxZ - raio, pos.z));
      if (x !== pos.x || z !== pos.z) { pos.x = x; pos.z = z; tocou = true; }
    }
    return tocou;
  }
  /** Há visão livre entre dois pontos? (amostras a cada 0,5 m, contra colisores e relevo) */
  visaoLivre(a, b, alturaOlhos = 1.4) {
    const d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(d / 0.5);
    for (let i = 1; i < n; i++) {
      const t = i / n, x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t, y = a.y + (b.y - a.y) * t + alturaOlhos;
      if (this.alturaEm(x, z) > y) return false;
      for (const c of this.perto(x, z)) if (c.topo > y && c.base < y && this.dentro(c, x, z)) return false;
    }
    return true;
  }
}
