// obra.js — construtor de cenário: junta caixas e peças voxel numa malha só (poucas chamadas), com colisores no mesmo sistema de coordenadas.
import * as THREE from 'three';
import { Voxels, color, hash, noise, materials } from 'guigo-voxel-engine';
import { Mundo } from '../../core/mundo.js';
import { create } from '../../core/objetos.js';
import { gerar, LEVE } from '../../core/cenario.js';

const FACES = [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]];
const _v = new THREE.Vector3(), _n = new THREE.Matrix3(), CACHE = new Map();
/** Lista numérica que cresce sem lixo: os cenários juntam milhões de números. */
class Lista {
  constructor(T) { this.a = new T(384); this.length = 0; }
  cabe(n) { const t = this.length + n; if (t > this.a.length) { const b = new this.a.constructor(Math.max(t, this.a.length * 2)); b.set(this.a.subarray(0, this.length)); this.a = b; } return this.a; }
  push(...v) { const a = this.cabe(v.length); for (let i = 0; i < v.length; i++) a[this.length++] = v[i]; }
  get v() { return this.a.subarray(0, this.length); }
}
export const novo = () => ({ P: new Lista(Float32Array), N: new Lista(Float32Array), C: new Lista(Float32Array), I: new Lista(Uint32Array) });
export function malhaDe(b, tam, sombra = true) {   // b = [iluminado, brilho]
  const n0 = b[0].P.length / 3, geo = new THREE.BufferGeometry(), junta = (k) => new THREE.BufferAttribute(new Float32Array(b[0][k].length + b[1][k].length), 3);
  for (const [nome, k] of [['position', 'P'], ['normal', 'N'], ['color', 'C']]) { const a = junta(k); a.array.set(b[0][k].v, 0); a.array.set(b[1][k].v, b[0][k].length); geo.setAttribute(nome, a); }
  const idx = new Uint32Array(b[0].I.length + b[1].I.length); idx.set(b[0].I.v, 0); for (let i = 0, a = b[1].I.a; i < b[1].I.length; i++) idx[b[0].I.length + i] = a[i] + n0;
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  if (b[0].I.length) geo.addGroup(0, b[0].I.length, 0); if (b[1].I.length) geo.addGroup(b[0].I.length, b[1].I.length, 1);
  geo.computeBoundingSphere(); geo.computeBoundingBox();
  const m = new THREE.Mesh(geo, materials(tam)); m.castShadow = sombra; m.receiveShadow = true; return m;
}

export class Obra {
  /** mundo = null: só visual (peças que se mexem). */
  constructor(cena, mundo, { bloco = 24, tam = 0.1 } = {}) { this.cena = cena; this.mundo = mundo; this.bloco = bloco; this.tam = tam; this.baldes = new Map(); this.M = new THREE.Matrix4(); this.rot = 0; this.pilha = []; this.luzes = []; this.vivas = []; this.t = 0; }
  /** Executa fn com a origem em (x, y, z), girada `rot` em Y. y omitido = altura do terreno. */
  em(x, z, rot, fn, y = null) {
    const p = this.ponto(x, 0, z); this.pilha.push([this.M, this.rot]);
    const base = y ?? (this.pilha.length === 1 && this.mundo ? this.mundo.alturaEm(p.x, p.z) : 0);
    this.M = this.M.clone().multiply(new THREE.Matrix4().makeRotationY(rot).setPosition(x, base, z)); this.rot += rot;
    try { fn(this); } finally { [this.M, this.rot] = this.pilha.pop(); } return this;
  }
  ponto(x, y, z) { return new THREE.Vector3(x, y, z).applyMatrix4(this.M); }
  _balde(p, brilho) { const k = this.bloco ? `${Math.floor(p.x / this.bloco)},${Math.floor(p.z / this.bloco)}` : 'u'; if (!this.baldes.has(k)) this.baldes.set(k, [novo(), novo()]); return this.baldes.get(k)[brilho ? 1 : 0]; }
  /** Caixa de centro (x,z) e base y. col: true = colisor. rx/rz = inclinação. */
  cx(x, y, z, w, h, d, cor, { brilho = false, rx = 0, ry = 0, rz = 0, col = false } = {}) {
    const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y + h / 2, z).premultiply(this.M), b = this._balde(this.ponto(x, y, z), brilho), c = color(cor), H = [w / 2, h / 2, d / 2];
    _n.setFromMatrix4(m);
    for (const [ax, s] of FACES) {
      const u = (ax + 1) % 3, w2 = (ax + 2) % 3, i0 = b.P.length / 3, n = [0, 0, 0]; n[ax] = s; _v.set(...n).applyMatrix3(_n).normalize(); const nx = _v.x, ny = _v.y, nz = _v.z;
      for (const [a, e] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const q = [0, 0, 0]; q[ax] = s * H[ax]; q[u] = a * H[u]; q[w2] = e * H[w2]; _v.set(...q).applyMatrix4(m); b.P.push(_v.x, _v.y, _v.z); b.N.push(nx, ny, nz); b.C.push(c[0], c[1], c[2]); }
      if (s > 0) b.I.push(i0, i0 + 1, i0 + 2, i0, i0 + 2, i0 + 3); else b.I.push(i0, i0 + 2, i0 + 1, i0, i0 + 3, i0 + 2);
    }
    if (col) this.col(x, z, w, d, { base: y, topo: y + h, rot: ry }); return this;
  }
  /** Geometria do motor (com grupos liso/brilho) na posição local. */
  geo(g, x = 0, y = 0, z = 0, rot = 0, esc = 1) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rot, 0)), Array.isArray(esc) ? new THREE.Vector3(...esc) : new THREE.Vector3(esc, esc, esc)).premultiply(this.M), p = this.ponto(x, y, z);
    const P = g.attributes.position.array, N = g.attributes.normal.array, C = g.attributes.color.array, I = g.index.array; _n.getNormalMatrix(m);
    const e = m.elements, n = _n.elements;
    for (const gr of g.groups) {
      const b = this._balde(p, gr.materialIndex === 1), mapa = new Int32Array(P.length / 3).fill(-1), oi = b.I.cabe(gr.count), max = Math.min(P.length, gr.count * 3), op = b.P.cabe(max), on = b.N.cabe(max), oc = b.C.cabe(max); let v = b.P.length, w = b.I.length;
      for (let i = gr.start; i < gr.start + gr.count; i++) {
        const k = I[i]; let j = mapa[k];
        if (j < 0) {
          j = mapa[k] = v / 3; const q = k * 3, x = P[q], y = P[q + 1], z = P[q + 2], nx = N[q], ny = N[q + 1], nz = N[q + 2];
          op[v] = e[0] * x + e[4] * y + e[8] * z + e[12]; op[v + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; op[v + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
          const a = n[0] * nx + n[3] * ny + n[6] * nz, c = n[1] * nx + n[4] * ny + n[7] * nz, d = n[2] * nx + n[5] * ny + n[8] * nz, h = 1 / (Math.sqrt(a * a + c * c + d * d) || 1); on[v] = a * h; on[v + 1] = c * h; on[v + 2] = d * h;
          oc[v] = C[q]; oc[v + 1] = C[q + 1]; oc[v + 2] = C[q + 2]; v += 3;
        }
        oi[w++] = j;
      }
      b.P.length = b.N.length = b.C.length = v; b.I.length = w;
    } return this;
  }
  /** Peça em voxels, guardada em cache pela chave: vox('nome', v => v.box(...), {x,y,z,rot,esc,tam}). */
  vox(chave, fn, { x = 0, y = 0, z = 0, rot = 0, esc = 1, tam = 0.1, origem = 'base' } = {}) {
    const k = chave + tam + origem; if (!CACHE.has(k)) { const v = new Voxels(); fn(v); CACHE.set(k, v.geometry({ size: tam, origin: origem, quantize: 24 })); }
    return this.geo(CACHE.get(k), x, y, z, rot, esc);
  }
  /** Objeto do núcleo (arvore, pedra, caixote…), reduzido `f` vezes para pesar pouco. */
  nucleo(nome, op, x, y, z, rot = 0, esc = 1, f = 1) {
    const k = nome + JSON.stringify(op) + f; if (!CACHE.has(k)) { const m = create(nome, op); CACHE.set(k, f === 1 ? m.geometry : null); if (f > 1) CACHE.set(k, niveis(nome, op, f)); }
    return this.geo(CACHE.get(k), x, y, z, rot, esc);
  }
  /**
   * Peça do guigo-voxel-world-creator (catálogo em skills/voxel-world-creator/references/catalog.md do pacote).
   * y: base; sem y, assenta no chão (na raiz da obra). f: redução do detalhe. oco: mantém o interior. larg/alt/fundo: estica até essa medida (m).
   * col: 'fina' = caixas da peça (padrão) | [w, d, h] = uma caixa só | número = cilindro desse raio | false. luz: acende as luzes da peça.
   */
  asset(id, params = {}, { x = 0, y = null, z = 0, rot = 0, esc = 1, f = 1, oco = false, col = 'fina', res = .5, luz = false, gira = true, afunda = 0 } = {}) {
    const chao = y ?? (this.pilha.length || !this.mundo ? 0 : this.mundo.alturaEm(x, z)), E = Array.isArray(esc) ? esc : [esc, esc, esc];
    this.em(x, z, rot, () => {
      for (const q of gerar(id, params, { f: LEVE && f < 2 ? 2 : f, oco })) {
        const M = q.modelo, e = [E[0] * q.esc, E[1] * q.esc, E[2] * q.esc]; this.geo(M.geo, q.x * E[0], q.y * E[1], q.z * E[2], q.rot, e);
        if (col === 'fina') this.em(q.x * E[0], q.z * E[2], q.rot, () => { for (const b of M.caixas(res)) this.col((b.min[0] + b.max[0]) / 2 * e[0], (b.min[2] + b.max[2]) / 2 * e[2], (b.max[0] - b.min[0]) * e[0], (b.max[2] - b.min[2]) * e[2], { base: b.min[1] * e[1] - (b.min[1] < .1 ? 1 : 0), topo: b.max[1] * e[1] }); }, q.y * E[1]);
        if (luz) for (const a of M.ancoras) if (a.kind === 'light') this.em(q.x * E[0], q.z * E[2], q.rot, () => this.luz(a.position[0] * e[0], a.position[1] * e[1], a.position[2] * e[2]), q.y * E[1]);
        for (const g of M.giros) this.em(q.x * E[0], q.z * E[2], q.rot, () => this._giro(g, e, gira), q.y * E[1]);
      }
      if (Array.isArray(col)) this.col(0, 0, col[0], col[1], { base: -2, topo: col[2] }); else if (typeof col === 'number') this.colC(0, 0, col, { base: -2, topo: 8 });
    }, chao - afunda); return this;
  }
  /** Parte que gira sozinha (pás do moinho, roda-d'água): malha própria, com o eixo no centro dela. */
  _giro(g, e, gira) {
    const c = g.centro; if (!gira || !this.cena) return this.geo(g.geo, 0, 0, 0, 0, e);
    const grupo = new THREE.Group(), m = new THREE.Mesh(g.geo, materials(this.tam)), o = new THREE.Group(); m.position.set(-c[0], -c[1], -c[2]); m.castShadow = m.receiveShadow = true; o.add(m); grupo.add(o);
    grupo.position.copy(this.ponto(c[0] * e[0], c[1] * e[1], c[2] * e[2])); grupo.rotation.y = this.rot; grupo.scale.set(...e); this.cena.add(grupo); m.userData.fixa = true;
    this.vivas.push({ m, anima: (_, t) => { o.rotation[g.eixo] = t * g.vel; } });
  }
  col(x, z, w, d, { base = -1e3, topo = 1e3, rot = 0 } = {}) { if (!this.mundo) return null; const p = this.ponto(x, base, z), t = this.ponto(x, topo, z); return this.mundo.caixa(p.x, p.z, w, d, { base: p.y, topo: t.y, rot: this.rot + rot }); }
  colC(x, z, r, { base = -1e3, topo = 1e3 } = {}) { if (!this.mundo) return null; const p = this.ponto(x, base, z), t = this.ponto(x, topo, z); return this.mundo.circulo(p.x, p.z, r, { base: p.y, topo: t.y }); }
  luz(x, y, z, cor = 0xffa040, forca = 14, dist = 10) { const p = this.ponto(x, y, z); this.luzes.push({ p, cor, forca, dist }); return this; }
  /** Peça que se mexe: constrói à parte e chama anima(malha, t, dt) a cada quadro. */
  viva(x, y, z, fn, anima, rot = 0, { sombra = true } = {}) {
    const o = new Obra(null, null, { bloco: 0 }); fn(o); const g = new THREE.Group(), m = o.unica(sombra); g.add(m); const p = this.ponto(x, y, z); g.position.copy(p); g.rotation.y = this.rot + rot; m.userData.grupo = g;
    this.cena.add(g); this.vivas.push({ m, anima }); return m;
  }
  unica(sombra = true) { const b = this.baldes.get('u') || [novo(), novo()]; return malhaDe(b, this.tam, sombra); }
  finalizar(sombra = true) { this.malhas = [...this.baldes.values()].map((b) => { const m = malhaDe(b, this.tam, sombra); this.cena.add(m); return m; }); this.baldes.clear(); return this; }
  atualizar(dt) { this.t += dt; for (const v of this.vivas) v.anima(v.m, this.t, dt); }
  dispose() { for (const m of this.malhas || []) m.geometry.dispose(); for (const v of this.vivas) if (!v.m.userData.fixa) v.m.geometry.dispose(); }
}
import { levels } from '../../core/objetos.js';
const niveis = (nome, op, f) => levels(nome, op, [[f, 99, true]])[0].geometry;

/** Mundo com relevo em degraus de 12,5 cm e bordas seguras: ninguém cai de penhasco nem entra em água funda. */
export class MundoDistrito extends Mundo {
  constructor({ altura = () => 0, agua = null, raio = 22.5, queda = 2.2, fundo = 0.7 } = {}) { super({ limites: { minX: -raio, maxX: raio, minZ: -raio, maxZ: raio } }); this.f = altura; this.nivelAgua = agua; this.queda = queda; this.fundo = fundo; this.seguros = new WeakMap(); this.memo = new Map(); }
  alturaEm(x, z) {
    const i = Math.floor(x * 2), j = Math.floor(z * 2), k = i * 4099 + j; let h = this.memo.get(k);
    if (h === undefined) { h = Math.round(this.f(i / 2 + .25, j / 2 + .25) * 8) / 8; this.memo.set(k, h); } return h;
  }
  aguaEm(x, z) { return this.nivelAgua === null ? 0 : Math.max(0, this.nivelAgua - this.alturaEm(x, z)); }
  _ruim(x, z, y, chao) { const g = this.chaoEm(x, z, y); return g < chao - this.queda || (this.nivelAgua !== null && g < this.nivelAgua - this.fundo); }
  resolver(pos, raio, altura) {
    const s = this.seguros.get(pos), r = super.resolver(pos, raio, altura);
    if (!s) { this.seguros.set(pos, { x: pos.x, z: pos.z, g: this.chaoEm(pos.x, pos.z, pos.y) }); return r; }
    if (Math.hypot(pos.x - s.x, pos.z - s.z) < 2 && this._ruim(pos.x, pos.z, pos.y, s.g)) {
      if (!this._ruim(pos.x, s.z, pos.y, s.g)) pos.z = s.z; else if (!this._ruim(s.x, pos.z, pos.y, s.g)) pos.x = s.x; else { pos.x = s.x; pos.z = s.z; }
    }
    s.x = pos.x; s.z = pos.z; const g = this.chaoEm(pos.x, pos.z, pos.y); if (g <= pos.y + .5) s.g = g; return r;
  }
}

/** Terreno em degraus. cor(x, z, h) → cor do topo; lado(x, z, h) → cor das paredes. Perto: células de 0,5 m; longe: 2 m. */
export function terreno(cena, mundo, { cor, lado, perto = 26, longe = 84, sombra = true }) {
  const grupo = new THREE.Group();
  const faz = (c, dentro, R) => {
    const b = novo(), n = Math.ceil(R / c), alt = (i, j) => { const x = (i + .5) * c, z = (j + .5) * c; const grossa = (v) => (Math.floor(v / 2) + .5) * 2; if (c === .5) return Math.max(Math.abs(x), Math.abs(z)) < perto ? mundo.alturaEm(x, z) : Math.min(mundo.alturaEm(x, z), Math.round(mundo.f(grossa(x), grossa(z)) * 2) / 2);   // na emenda, a parede desce até a célula grossa
      return Math.max(Math.abs(x), Math.abs(z)) < perto ? mundo.alturaEm(x, z) - (dentro ? 1.2 : 0) : Math.round(mundo.f(x, z) * 2) / 2; };
    const quad = (pts, nx, ny, nz, k) => { const i0 = b.P.length / 3; for (const p of pts) { b.P.push(...p); b.N.push(nx, ny, nz); b.C.push(k[0], k[1], k[2]); } b.I.push(i0, i0 + 1, i0 + 2, i0, i0 + 2, i0 + 3); };
    for (let i = -n; i < n; i++) for (let j = -n; j < n; j++) {
      const x = (i + .5) * c, z = (j + .5) * c; if (dentro && Math.max(Math.abs(x), Math.abs(z)) < perto - c) continue;
      const h = alt(i, j), x0 = i * c, x1 = x0 + c, z0 = j * c, z1 = z0 + c;
      quad([[x0, h, z1], [x1, h, z1], [x1, h, z0], [x0, h, z0]], 0, 1, 0, color(cor(x, z, h)));
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const h2 = alt(i + di, j + dj); if (h2 >= h) continue; const k = color(lado(x, z, h));
        for (let y1 = h; y1 > h2 + 1e-4;) {   // faixas de até 1 m: paredões com veios
          const y0 = Math.max(h2, y1 - 1), q = 1 - .16 * hash(Math.round(y1), i >> 3, j >> 3, 3), kk = [k[0] * q, k[1] * q, k[2] * q];
          if (di === 1) quad([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], 1, 0, 0, kk);
          else if (di) quad([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], -1, 0, 0, kk);
          else if (dj === 1) quad([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], 0, 0, 1, kk);
          else quad([[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], 0, 0, -1, kk);
          y1 = y0;
        }
      }
    }
    const m = malhaDe([b, novo()], .125, sombra && !dentro); grupo.add(m);
  };
  faz(.5, false, perto); faz(2, true, longe); cena.add(grupo); return grupo;
}

/** Água com ondas quadradas. */
export function aguaVoxel(cena, y, cor, { tam = 900, opacidade = .82, brilho = 'FFFFFF' } = {}) {
  const u = { value: 0 }, m = new THREE.MeshStandardMaterial({ color: '#' + cor, roughness: .3, metalness: .15, transparent: true, opacity: opacidade });
  m.onBeforeCompile = (s) => {
    s.uniforms.uT = u; s.uniforms.uB = { value: new THREE.Color('#' + brilho) };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = (modelMatrix * vec4(position,1.)).xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vP; uniform float uT; uniform vec3 uB;').replace('#include <color_fragment>', `#include <color_fragment>
      vec2 c = floor(vP * 3.); float o = sin(c.x*.55 + uT*1.1) + sin(c.y*.7 - uT*.8) + sin((c.x+c.y)*.31 + uT*.6);
      diffuseColor.rgb *= .92 + .06*o; diffuseColor.rgb = mix(diffuseColor.rgb, uB, step(2.35, o)*.45);`);
  };
  const a = new THREE.Mesh(new THREE.PlaneGeometry(tam, tam).rotateX(-Math.PI / 2), m); a.position.y = y; a.receiveShadow = true; cena.add(a); a.userData.t = u; return a;
}

/** Cubinhos no ar: neve, brasas, esporos, pólen, névoa. mover(p, dt, t) altera p {x,y,z,v,f}; nascer(p) sorteia. Uma chamada só. */
export class Particulas {
  constructor(cena, { n = 120, cor = 'FFFFFF', tam = .05, nascer, mover, opacidade = 1 }) {
    this.i = new THREE.InstancedMesh(new THREE.BoxGeometry(tam, tam, tam), new THREE.MeshBasicMaterial({ color: '#' + cor, transparent: opacidade < 1, opacity: opacidade, depthWrite: opacidade === 1 }), n);
    this.i.frustumCulled = false; this.nascer = nascer; this.mover = mover; this.m = new THREE.Matrix4(); this.t = 0;
    this.p = Array.from({ length: n }, (_, k) => { const p = { x: 0, y: 0, z: 0, f: k * 1.7, e: 1 }; nascer(p, true); return p; }); cena.add(this.i);
  }
  atualizar(dt) { this.t += dt; const m = this.m; this.p.forEach((p, k) => { this.mover(p, dt, this.t); m.makeScale(p.e, p.e, p.e); m.setPosition(p.x, p.y, p.z); this.i.setMatrixAt(k, m); }); this.i.instanceMatrix.needsUpdate = true; }
}
const R = Math.random;
export const CLIMAS = {
  neve: (cena) => new Particulas(cena, { n: 260, tam: .06, cor: 'FFFFFF', nascer: (p, ini) => { p.x = R() * 50 - 25; p.z = R() * 50 - 25; p.y = ini ? R() * 14 : 14; p.v = .8 + R(); }, mover(p, dt, t) { p.y -= p.v * dt; p.x += (Math.sin(t * .6 + p.f) * .5 + .9) * dt; if (p.y < -2) this.nascer(p); } }),
  poeira: (cena, cor = 'F6E3B4') => new Particulas(cena, { n: 110, tam: .035, cor, opacidade: .7, nascer: (p, ini) => { p.x = ini ? R() * 50 - 25 : -25; p.z = R() * 50 - 25; p.y = R() * 4; p.v = .6 + R() * 1.4; }, mover(p, dt, t) { p.x += p.v * dt; p.y += Math.sin(t + p.f) * .15 * dt; if (p.x > 25) this.nascer(p); } }),
  polen: (cena, cor = 'FFF1B0') => new Particulas(cena, { n: 90, tam: .04, cor, nascer: (p) => { p.x = R() * 46 - 23; p.z = R() * 46 - 23; p.y = R() * 4; p.v = R(); }, mover(p, dt, t) { p.x += Math.sin(t * .4 + p.f) * .35 * dt; p.z += Math.cos(t * .33 + p.f) * .35 * dt; p.y += Math.sin(t * .7 + p.f) * .2 * dt; } }),
  brasas: (cena, pontos, cor = 'FF9A3A', n = 70) => new Particulas(cena, { n, tam: .05, cor, nascer: (p, ini) => { const q = pontos[Math.floor(R() * pontos.length)]; p.x = q.x + (R() - .5) * .5; p.z = q.z + (R() - .5) * .5; p.b = q.y; p.y = q.y + (ini ? R() * 3 : 0); p.v = .7 + R(); }, mover(p, dt, t) { p.y += p.v * dt; p.x += Math.sin(t * 2 + p.f) * .3 * dt; p.e = Math.max(.1, 1 - (p.y - p.b) / 3.4); if (p.y > p.b + 3.2) this.nascer(p); } }),
  fumaca: (cena, pontos, cor = 'B9B4AE', n = 60) => new Particulas(cena, { n, tam: .3, cor, opacidade: .45, nascer: (p, ini) => { const q = pontos[Math.floor(R() * pontos.length)]; p.x = q.x; p.z = q.z; p.b = q.y; p.y = q.y + (ini ? R() * 5 : 0); p.v = .7 + R() * .5; }, mover(p, dt, t) { p.y += p.v * dt; p.x += (.35 + Math.sin(t + p.f) * .2) * dt; p.e = .5 + (p.y - p.b) * .35; if (p.y > p.b + 5.5) this.nascer(p); } }),
  nevoa: (cena, y = .4, cor = 'C9CFC0') => new Particulas(cena, { n: 44, tam: 1, cor, opacidade: .055, nascer: (p) => { p.x = R() * 50 - 25; p.z = R() * 50 - 25; p.y = y + R() * .8; p.e = 2 + R() * 4; p.v = .2 + R() * .4; }, mover(p, dt) { p.x += p.v * dt; if (p.x > 27) p.x = -27; } }),
};
export { noise, hash };
