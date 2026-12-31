// malhar.js — voxels → geometria, com o mesmo resultado de Voxels.geometry({ origin: 'none', quantize: 24 }) em bem menos tempo:
// só varre a caixa de cada fatia que tem face à vista. É o que mantém curta a carga da arena com as peças de 0,1 m.
import * as THREE from 'three';
import { Voxels } from 'guigo-voxel-engine';
const TONS = 24, q = (v) => Math.round(Math.pow(Math.max(0, v), 1 / 2.2) * TONS), volta = (k) => Math.pow(k / TONS, 2.2);
/** Geometria indexada com grupos 0 (iluminado) e 1 (aceso); tamanho do voxel em metros. */
export function malhar(v, tam) {
  const cel = v.cells, n = cel.size, geo = new THREE.BufferGeometry(); if (!n) return geo;
  const mi = [1e9, 1e9, 1e9], ma = [-1e9, -1e9, -1e9]; for (const c of cel.values()) { if (c.x < mi[0]) mi[0] = c.x; if (c.y < mi[1]) mi[1] = c.y; if (c.z < mi[2]) mi[2] = c.z; if (c.x > ma[0]) ma[0] = c.x; if (c.y > ma[1]) ma[1] = c.y; if (c.z > ma[2]) ma[2] = c.z; }
  // grade com uma borda vazia em volta: vizinho sempre existe
  const D = [ma[0] - mi[0] + 3, ma[1] - mi[1] + 3, ma[2] - mi[2] + 3], P = [D[1] * D[2], D[2], 1], g = new Uint16Array(D[0] * P[0]), onde = new Int32Array(n), pal = [null], porRef = new Map(), porCor = new Map(); let i = 0;
  for (const c of cel.values()) {
    let par = porRef.get(c.color); if (!par) { const a = q(c.color[0]), b = q(c.color[1]), d = q(c.color[2]), k = (a * 4096 + b) * 4096 + d; par = porCor.get(k); if (!par) { porCor.set(k, par = [pal.length, pal.length + 1]); const cor = [volta(a), volta(b), volta(d)]; pal.push({ cor, m: 0 }, { cor, m: 1 }); } porRef.set(c.color, par); }
    const k = onde[i++] = (c.x - mi[0] + 1) * P[0] + (c.y - mi[1] + 1) * P[1] + c.z - mi[2] + 1; g[k] = par[c.glow ? 1 : 0];
  }
  const B = [0, 1].map(() => ({ P: [], N: [], C: [], I: [] })), pos = [0, 0, 0], a = [0, 0, 0];
  for (let ax = 0; ax < 3; ax++) {
    const u = (ax + 1) % 3, w = (ax + 2) % 3, pu = P[u], pw = P[w], pa = P[ax], nf = D[ax], L = new Int32Array(nf * 4), masc = new Uint16Array(D[u] * D[w]), du = D[u];
    for (const s of [1, -1]) {
      for (let f = 0; f < nf; f++) { L[f * 4] = L[f * 4 + 2] = 1e9; L[f * 4 + 1] = L[f * 4 + 3] = -1; }
      for (let j = 0; j < n; j++) { const k = onde[j]; if (g[k + s * pa]) continue; a[0] = (k / P[0]) | 0; const r = k - a[0] * P[0]; a[1] = (r / D[2]) | 0; a[2] = r - a[1] * D[2]; const f = a[ax] * 4, A = a[u], W = a[w]; if (A < L[f]) L[f] = A; if (A > L[f + 1]) L[f + 1] = A; if (W < L[f + 2]) L[f + 2] = W; if (W > L[f + 3]) L[f + 3] = W; }
      for (let f = 0; f < nf; f++) {
        const u0 = L[f * 4], u1 = L[f * 4 + 1] + 1, w0 = L[f * 4 + 2], w1 = L[f * 4 + 3] + 1; if (u1 <= u0) continue; const base = f * pa, lado = s * pa;
        for (let y = w0; y < w1; y++) for (let x = u0, k = base + y * pw + u0 * pu, m = y * du + u0; x < u1; x++, k += pu, m++) masc[m] = g[k] && !g[k + lado] ? g[k] : 0;
        for (let y = w0; y < w1; y++) for (let x = u0; x < u1;) {
          const m = y * du + x, id = masc[m]; if (!id) { x++; continue; } let l = 1, h = 1; while (x + l < u1 && masc[m + l] === id) l++;
          sobe: while (y + h < w1) { for (let t = 0, o = m + h * du; t < l; t++) if (masc[o + t] !== id) break sobe; h++; }
          for (let t = 0; t < h; t++) masc.fill(0, m + t * du, m + t * du + l);
          const { cor, m: mt } = pal[id], b = B[mt], v0 = b.P.length / 3; pos[ax] = (f + (s > 0 ? 1 : 0) + mi[ax] - 1) * tam;
          for (let c = 0; c < 4; c++) { pos[u] = (x + (c === 1 || c === 2 ? l : 0) + mi[u] - 1) * tam; pos[w] = (y + (c > 1 ? h : 0) + mi[w] - 1) * tam; b.P.push(pos[0], pos[1], pos[2]); b.N.push(ax === 0 ? s : 0, ax === 1 ? s : 0, ax === 2 ? s : 0); b.C.push(cor[0], cor[1], cor[2]); }
          if (s > 0) b.I.push(v0, v0 + 1, v0 + 2, v0, v0 + 2, v0 + 3); else b.I.push(v0, v0 + 2, v0 + 1, v0, v0 + 3, v0 + 2); x += l;
        }
      }
    }
  }
  const nv = B[0].P.length / 3, ni = B[0].I.length, junta = (k) => { const r = new Float32Array(B[0][k].length + B[1][k].length); r.set(B[0][k]); r.set(B[1][k], B[0][k].length); return new THREE.BufferAttribute(r, 3); }, T = nv + B[1].P.length / 3, ix = new (T > 65535 ? Uint32Array : Uint16Array)(ni + B[1].I.length);
  ix.set(B[0].I); for (let k = 0; k < B[1].I.length; k++) ix[ni + k] = B[1].I[k] + nv;
  geo.setAttribute('position', junta('P')); geo.setAttribute('normal', junta('N')); geo.setAttribute('color', junta('C')); geo.setIndex(new THREE.BufferAttribute(ix, 1)); geo.addGroup(0, ni, 0); if (B[1].I.length) geo.addGroup(ni, B[1].I.length, 1); geo.computeBoundingSphere(); return geo;
}
/** Metade do detalhe (blocos 2×2×2, cor média): como Voxels.reduce(2, cheio), sem a costura de partes soltas, que é o que demora nas peças grandes. */
export function metade(v, cheio = .2) {
  const m = new Map(); for (const c of v.cells.values()) { const x = c.x >> 1, y = c.y >> 1, z = c.z >> 1, k = ((x + 2048) * 4096 + y + 2048) * 4096 + z + 2048; let b = m.get(k); if (!b) m.set(k, b = [x, y, z, 0, 0, 0, 0, 0]); const q = c.color; b[3] += q[0]; b[4] += q[1]; b[5] += q[2]; b[6]++; if (c.glow) b[7]++; }
  const r = new Voxels(); for (const b of m.values()) if (b[6] >= 8 * cheio) r.set(b[0], b[1], b[2], [b[3] / b[6], b[4] / b[6], b[5] / b[6]], b[7] > b[6] / 2); return r;
}
