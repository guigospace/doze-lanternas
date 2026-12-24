// farol-dados.js — medidas do Farol da Coroa (sem malhas): torre maciça com escada externa em espiral, plataforma aberta e as contas de "onde estou" usadas por colisão e IA.
// Alturas relativas ao chão da Coroa. `t` = quanto já se andou da espiral, em radianos: 0 no primeiro degrau, `giro` na chegada; de `giro` a 2π fica o vão da entrada.
const U = Math.PI * 2;
export const FAROL = { a0: -.56, giro: 5, n: 34, degrau: .2, base: .2, rBase: 5.8, rTorre: 2.2, r0: 3, r1: 4.7, rTopo: 5.2, topo: 7.2, laje: .4, vao: 2.2, rCaixa: 1.5, rColuna: 2.7, luz: 11.1 };
const F = FAROL, DA = F.giro / F.n, RM = (F.r0 + F.r1) / 2;
export const voltaEm = (x, z) => (((F.a0 - Math.atan2(z, x)) % U) + U) % U;
export const degrauEm = (t) => F.base + F.degrau * (Math.min(F.n - 1, Math.floor(t / DA)) + 1);
export const naEscada = (t) => F.a0 - t;
/** Buraco da plataforma por onde a escada chega. */
export const noVao = (r, t) => r > F.r0 && t > F.giro - F.vao && t < F.giro;
const polar = (t, r) => ({ x: Math.cos(F.a0 - t) * r, z: Math.sin(F.a0 - t) * r });
const CHEGA = F.giro + .32, corredor = (k) => CHEGA + k * U / 4;
/** Caixas raras e colunas ficam nas mesmas quatro diagonais: sobram quatro corredores até o centro. */
export const CAIXAS_TOPO = [0, 1, 2, 3].map((k) => { const p = polar(corredor(k + .5), F.rCaixa); return { ...p, rot: Math.atan2(p.x, p.z) }; });
export const COLUNAS = [0, 1, 2, 3].map((k) => polar(corredor(k + .5), F.rColuna));
/** Colisores: [forma, …]. Quem usa soma a posição da Coroa. */
export function colisoresDoFarol() {
  const l = [{ x: 0, z: 0, r: F.rBase, base: -1, topo: F.base }, { x: 0, z: 0, r: F.r0, base: -1, topo: F.topo, vazaCamera: true }, { x: 0, z: 0, r: F.rTorre - .1, base: -1, topo: F.topo - F.laje }, { x: 0, z: 0, r: F.r0, base: F.topo - F.laje, topo: F.topo }];
  // o corpo não encosta na parede de verdade (há um rodapé): assim a câmera do ombro nunca entra na torre
  const setor = (t, dt, ra, rb, base, topo) => { const p = polar(t, (ra + rb) / 2); l.push({ ...p, w: rb - ra, d: rb * dt * 1.02, rot: t - F.a0, base, topo }); };
  for (let k = 0; k < F.n; k++) setor((k + .5) * DA, DA, F.r0 - .1, F.r1, -1, F.base + F.degrau * (k + 1));
  const arco = U - F.vao, m = 14; for (let k = 0; k < m; k++) setor(F.giro + (k + .5) * arco / m, arco / m, F.r0 - .1, F.rTopo, F.topo - F.laje, F.topo);
  for (const c of COLUNAS) l.push({ ...c, r: .2, base: F.topo, topo: F.topo + 3 });
  l.push({ x: 0, z: 0, r: 1.6, base: F.topo + 3, topo: F.luz + 1 }); return l;
}
/** O farol posto no mundo: responde onde cada corpo está e por onde se sobe e desce. */
export class FarolDaCoroa {
  constructor(co) { this.x = co.x; this.z = co.z; this.y = co.y; this.topo = co.y + F.topo; this.pe = this.em(polar(U - .637, 6.52)); this.entrada = this.em(polar(U - .3, 3.9)); this.chegada = this.em(polar(CHEGA, 3.9), F.topo);
    this.nos = [this.chegada, { x: 0, z: 0 }, ...[0, 1, 2, 3].map((k) => polar(corredor(k), 2.3)), ...[5.75, 6.2, .4, .85, 1.3, 1.75, 2.2, 2.55].map((t) => polar(t, 4.1))].map((p, i) => (i ? this.em(p, F.topo) : p)); }
  em(p, h = F.base) { return { x: this.x + p.x, y: this.y + h, z: this.z + p.z }; }
  raio(p) { return Math.hypot(p.x - this.x, p.z - this.z); }
  volta(p) { return voltaEm(p.x - this.x, p.z - this.z); }
  /** { topo, t, r } se o corpo está em cima da escada ou da plataforma; null no chão. Precisa de p.y. */
  onde(p) {
    if (p.y === undefined) return null; const r = this.raio(p); if (r > F.rTopo + .3) return null; const h = p.y - this.y, t = this.volta(p);
    if (h > F.topo - .55) return { topo: true, t, r }; if (t < F.giro && r < F.r1 + .12 && r > F.r0 - .15 && degrauEm(t) - h < .5) return { topo: false, t, r }; return null;
  }
  /** Destino no ar ao lado do farol (o aliado que anda atrás do jogador, quem foi visto na beira): traz para o piso firme mais próximo. */
  firmar(d) {
    if (d.y === undefined || d.y - this.y < 1 || this.onde(d)) return d; const r = this.raio(d); if (r > 8.5) return d; const t = this.volta(d); if (r < F.r0 && d.y < this.topo - 1) return d;
    return d.y > this.topo - 1 || t > F.giro ? this.em(polar(t, Math.min(r, 4.4)), F.topo) : this.ponto(t, Math.min(r, 4.4));
  }
  noVaoDaEntrada(p, R) { const r = this.raio(p), t = this.volta(p); return r < R && t > F.giro; }
  ponto(t, r = RM) { return this.em(polar(t, r), degrauEm(Math.max(0, Math.min(F.giro, t)))); }
  /** Superfície de cima no ponto (o que cai do céu bate aqui), ou null fora do farol. */
  teto(x, z) { const r = Math.hypot(x - this.x, z - this.z); if (r > F.rTopo) return null; const t = voltaEm(x - this.x, z - this.z); if (!noVao(r, t)) return this.topo; return r < F.r1 ? this.y + degrauEm(t) : null; }
  /** Corpo que foi parar dentro da pedra (chegou da simulação de longe, foi empurrado): devolve-o para fora. */
  expulsar(p, raio) {
    const r = this.raio(p); if (r >= F.r1) return false; const h = p.y - this.y; if (h > F.topo - 1) return false; const t = this.volta(p), vao = t > F.giro;
    if (vao ? r > F.r0 - .6 : r > F.r0 - .6 && degrauEm(t) - h < 1.1) return false; const a = Math.atan2(p.z - this.z, p.x - this.x), R = (vao ? F.r0 : F.r1) + raio + .02; p.x = this.x + Math.cos(a) * R; p.z = this.z + Math.sin(a) * R; return true;
  }
}
