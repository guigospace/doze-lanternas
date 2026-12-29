// marcos.js — os marcos, os prédios em ruína, a Coroa, os pedestais e as caixas em voxels (0,2 m nos grandes). Medidas batem com marcos-dados.js.
import { Voxels, mix, darken, hash, noise, seededRandom } from 'guigo-voxel-engine';
import { PREDIOS } from './marcos-dados.js';
const G = .2, u = (m) => Math.round(m / G);
const tijolo = (a, b, c = a) => (x, y, z) => { const f = Math.floor(y / 2), t = hash(Math.floor((x + z + (f & 1) * 2) / 4), f, 0, 5); return t > .7 ? c : t > .32 ? a : b; };
const pedraC = tijolo('9A968C', '86827A', 'ADA99E'), limpa = (v) => { for (const q of [...v.cells.values()]) if (q.y < -3) v.delete(q.x, q.y, q.z); };
const monte = (v, x, z, w, d, h, c) => v.ellipsoid(u(x), 0, u(z), u(w) / 2 + .5, u(h), u(d) / 2 + .5, c, false, (a, b, e) => (noise(a, b, e, 2.5, 8) - .4) * .5);
export const MARCOS3D = {
  torre() {
    const v = new Voxels(), H = 74, inc = .13;
    for (let y = 0; y < H; y++) { const R = 13.4 - y * .035, cx = y * inc, fim = 62 + noise(0, 0, 0, 1) * 4; for (let x = Math.floor(cx - R - 1); x <= cx + R + 1; x++) for (let z = -15; z <= 15; z++) { const d = Math.hypot(x + .5 - cx, z + .5); if (d > R || d < R - 2.6) continue; const a = Math.atan2(z, x - cx); if (y > fim - 14 + noise(Math.cos(a) * 9, 0, Math.sin(a) * 9, 4, 3) * 26) continue; if (y % 18 > 9 && y % 18 < 15 && Math.abs(((a + 7) * 4 / 6.283 + Math.floor(y / 18) * .5) % 1 - .5) < .07) continue; v.set(x, y, z, y % 18 === 0 ? '6A6474' : pedraC(Math.round(a * 13), y, 0)); } }
    v.box(-3, 0, 11, 4, 11, 15, '2B2836'); monte(v, -4.5, 3.6, 2.2, 1.6, 1, pedraC); monte(v, 4, -4, 1.6, 2.2, .8, pedraC); return v;
  },
  arvoreGigante() {
    const v = new Voxels(), r = seededRandom(4), c = (x, y, z) => { const a = Math.floor(Math.atan2(z, x) * 7); return a & 1 ? '6B4E34' : noise(x, y, z, 5, 2) > .55 ? '8C6A47' : '7A5A3B'; };
    v.cylinder(0, 0, 0, 62, (y) => (y < 14 ? 16 - y * .42 : 10.4 - (y - 14) * .06), c); for (let k = 0; k < 6; k++) { const a = .3 + k * 1.047; v.curve([[Math.cos(a) * 8, 12, Math.sin(a) * 8], [Math.cos(a) * 18, 5, Math.sin(a) * 18], [Math.cos(a) * 30, -2, Math.sin(a) * 30]], 4, 1.6, c); }
    for (let k = 0; k < 5; k++) { const a = k * 1.257, x = Math.cos(a) * 24, z = Math.sin(a) * 24, y = 62 + r() * 12; v.curve([[0, 46, 0], [x * .5, 56, z * .5], [x, y, z]], 4, 2, c); v.ellipsoid(x, y + 5, z, 19, 9, 19, (X, Y, Z) => { const t = (Y - y) / 14 + noise(X, Y, Z, 5, k) * .7; return t > .85 ? '7FA850' : t > .45 ? '4C7F3C' : '315E30'; }, false, (X, Y, Z) => (noise(X, Y, Z, 5, 9) - .45) * .7); }
    for (let k = 0; k < 9; k++) { const a = r() * 6.28, d = 14 + r() * 16; const x = Math.round(Math.cos(a) * d), z = Math.round(Math.sin(a) * d); let y = 58; while (y > 30 && !v.has(x, y + 3, z)) y++, y > 80 && (y = 0); if (y > 30) { for (let q = 0; q < 12; q++) v.set(x, y + 2 - q, z, '5D7A3C'); } } return v;
  },
  ossada() {
    const v = new Voxels(), c = (x, y, z) => (noise(x, y, z, 3, 1) > .6 ? 'CFC1A2' : hash(x, y, z) > .8 ? 'DDD2B8' : 'EDE4CE');
    for (let k = 0; k < 6; k++) { const z = u(-5 + k * 2), h = 19 - Math.abs(k - 2.5) * 1.4; for (const l of [-1, 1]) if (!(k === 4 && l > 0)) v.curve([[0, h, z], [l * 9, h - 1, z], [l * 14, h * .55, z + 1], [l * 13, -3, z + 2]], 1.7, 1.1, c); else v.curve([[l * 13, -3, z], [l * 14, 6, z]], 1.3, .8, c); }
    for (let z = -34; z < 32; z++) { const h = 19 - Math.abs(z / 26) ** 2 * 5; v.cylinder(0, z, Math.round(h - 1), Math.round(h + (z % 5 < 2 ? 4 : 2)), 1.9, c); }
    v.ellipsoid(0, 5, 40, 6.5, 6, 8, c); v.box(-3, 0, 45, 3, 5, 54, c); for (const l of [-1, 1]) { v.ellipsoid(l * 5.6, 7, 43, 2, 2, 2.2, '2B2620'); v.curve([[l * 4, 10, 36], [l * 11, 14, 32], [l * 14, 10, 42]], 1.5, .5, c); } return v;
  },
  estufa() {
    const v = new Voxels(), f = '3F5B58', L = 18, C = 30, vidro = (k, y, z) => { const t = hash(Math.floor(k / 5), Math.floor(y / 5), Math.floor(z / 6), 3); return t > .62 ? (hash(k, y, z) > .1 ? 'BFE0DC' : null) : null; };
    const arco = (x) => Math.round(15 + Math.sqrt(Math.max(0, 1 - (x / L) ** 2)) * 9);
    for (let z = -C; z <= C; z++) { const nervura = z % 10 === 0; for (const l of [-L, L]) for (let y = 0; y < 15; y++) { const c = y < 3 ? pedraC : nervura || y === 14 ? f : vidro(z, y, l); if (c) v.set(l, y, z, c); } for (let x = -L; x <= L; x++) { const y = arco(x), c = nervura || x % 9 === 0 ? f : vidro(x, z, 1); if (c && !(z > 8 && z < 22 && x > 2 && !nervura)) v.set(x, y, z, c); if (c && Math.abs(x) > 14) v.set(x, y - 1, z, c); } }
    for (const z of [-C, C]) for (let x = -L; x <= L; x++) { if (Math.abs(x) < 6) continue; for (let y = 0; y < arco(x); y++) { const c = y < 3 ? pedraC : x % 6 === 0 || y === 14 ? f : vidro(x, y, z); if (c) v.set(x, y, z, c); } }
    v.box(-11, 0, -17, -6, 4, 18, (x, y) => (y === 3 ? '4A3826' : '8A6A48')); for (let z = -16; z < 17; z += 3) v.ellipsoid(-8.5, 6, z, 2.6, 3 + hash(z) * 2, 2, z & 1 ? '5A9646' : '3F7A3A'); return v;
  },
  ponte() {
    const v = new Voxels(), c = tijolo('8F8A7E', '7B776C', 'A5A093'); for (let k = 0; k < 4; k++) for (const l of [-1, 1]) { const x = u(l * (8.75 - k * .9)); v.box(x - 3, -22, -8, x + 3, 2 * (k + 1), 8, c); }
    for (let x = -29; x < 29; x++) { const arco = Math.abs(x) < 24 ? Math.sqrt(1 - (x / 24) ** 2) * 11 - 7 : -22; for (let z = -8; z < 8; z++) { for (let y = Math.floor(Math.min(4, arco)); y < 8; y++) v.set(x, y, z, y === 7 ? (hash(x >> 1, 0, z >> 1) > .5 ? 'A5A093' : '938E82') : c); if ((z < -7 || z > 6) && !(x > 6 && x < 15 && z > 0)) for (let y = 8; y < 12; y++) v.set(x, y, z, y === 11 ? 'B4AFA2' : c); } }
    for (const x of [-26, 25]) for (const z of [-8, 6]) { v.box(x, 8, z, x + 2, 17, z + 2, '5C5768'); v.box(x, 15, z, x + 2, 16, z + 2, 'FFC76A', true); } return v;
  },
  aqueduto() {
    const v = new Voxels(), c = tijolo('B39A78', '9E8767', 'C6AE8B'); for (const p of [-12, -6, 6, 12]) { const x = u(p); v.box(x - 4, -3, -5, x + 4, 32, 5, c); v.box(x - 5, 30, -6, x + 5, 32, 6, 'C6AE8B'); }
    const cai = (x, y) => Math.abs(x) < 15 + noise(x, y, 0, 3, 4) * 10; for (let x = -64; x < 64; x++) { const k = ((x + 60) % 30 + 30) % 30 - 0, dx = k > 15 ? 30 - k : k, vao = dx < 4 ? 0 : Math.sqrt(Math.max(0, 1 - ((15 - dx) / 11) ** 2)) * 9; for (let y = 32; y < 46; y++) { if (cai(x, y)) continue; for (let z = -5; z < 5; z++) { if (y < 32 + vao) continue; if (y > 42 && z > -4 && z < 3) continue; v.set(x, y, z, c); } } } monte(v, 1.5, 3.4, 2.4, 1.8, 1, c); monte(v, -1, -2.6, 2.6, 2, .5, c); return v;
  },
  torreSino() {
    const v = new Voxels(); v.cylinder(0, 0, -3, 2, 15.5, pedraC); v.cylinder(0, 0, 2, 66, (y) => 11.4 - y * .065, (x, y, z) => { if (Math.hypot(x, z) < 11.4 - y * .065 - 2.4) return null; const f = Math.floor((y + Math.atan2(z, x) * 5) / 11) & 1; return y % 17 > 11 && z > 4 && Math.abs(x) < 2 ? '2B2836' : f ? 'A39C8E' : 'B5AE9F'; });
    v.cylinder(0, 0, 66, 68, 11, '3A3850'); for (let k = 0; k < 8; k++) { const a = k * .785; v.box(Math.round(Math.cos(a) * 6), 68, Math.round(Math.sin(a) * 6), Math.round(Math.cos(a) * 6) + 1, 78, Math.round(Math.sin(a) * 6) + 1, '3A3850'); } v.cylinder(0, 0, 70, 76, (y) => 3.6 - (y - 70) * .35, '7A5A32'); v.box(-1, 76, -1, 1, 78, 1, '3A3850'); v.cylinder(0, 0, 78, 85, (y) => 8 - (y - 78) * 1.1, '5A5F6E'); v.box(-3, 2, 9, 3, 12, 12, '4A3324'); return v;
  },
  caverna({ cores = cinza } = {}) {
    const v = new Voxels(), [a, b, c, t] = cores; v.ellipsoid(0, 0, -5, 34, 25, 36, (x, y, z) => { if (Math.abs(x + .5) < 15.5 - (y > 11 ? (y - 11) * 2 : 0) && y < 15 && z > -20) return null; const q = noise(x, y, z, 6, 2); return q > .62 ? c : q > .4 ? b : a; }, false, (x, y, z) => (noise(x, y, z, 9, 4) - .5) * .55); limpa(v);
    for (const q of [...v.cells.values()]) if (!v.has(q.x, q.y + 1, q.z) && q.y > 6 && hash(q.x, q.y, q.z) < .85) v.set(q.x, q.y, q.z, t);
    // veios de âmbar aceso nas paredes de dentro
    for (const [x, y, z] of [[-15, 6, -12], [-15, 9, 2], [14, 7, -6], [14, 4, 8], [-5, 8, -21], [6, 5, -21]]) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { if (Math.abs(a) + Math.abs(b) > 1) continue; Math.abs(x) > 10 ? v.set(x, y + b, z + a, b ? 'E8932E' : 'FFD27A', true) : v.set(x + a, y + b, z + 1, b ? 'E8932E' : 'FFD27A', true); } return v;
  },
  circulo({ musgo = '7C9468' } = {}) {
    const v = new Voxels(); for (let k = 0; k < 9; k++) { const a = k / 9 * 6.28318, cx = Math.cos(a) * 32, cz = Math.sin(a) * 32, h = k === 4 ? 8 : 15 + hash(k) * 5, cs = Math.cos(a), sn = Math.sin(a); for (let x = -6; x <= 6; x++) for (let z = -6; z <= 6; z++) { const p = x * cs + z * sn, q = -x * sn + z * cs; if (Math.abs(p) > 1.9 || Math.abs(q) > 3.6) continue; for (let y = -3; y < h - Math.abs(q) * .5 + noise(x, 0, z, 2, k); y++) v.set(Math.round(cx + x), y, Math.round(cz + z), y > 3 && y < 12 && Math.abs(q) < .8 && p < -1 && y % 3 ? '3F4B52' : noise(x, y, z, 3, k) > .62 ? musgo : y & 4 ? 'B9B8AE' : 'A6A59C'); } }
    v.cylinder(0, 0, -2, 2, 8, (x, y, z) => (Math.floor(Math.hypot(x, z) / 2) & 1 ? '8E8D86' : 'A6A59C')); v.box(-3, 2, -2, 3, 3, 2, 'B9B8AE'); return v;
  },
  moinho() {
    const v = new Voxels(); v.cylinder(0, 0, -3, 38, (y) => 13.4 - Math.max(0, y) * .1, (x, y, z) => { if (Math.hypot(x, z) < 9 - y * .08) return null; return z > 6 && Math.abs(x) < 3 && y < 11 ? '4A3324' : y % 15 > 9 && Math.abs(x) < 2 ? '2B2836' : noise(x, y, z, 4, 1) > .66 ? '9A6A50' : 'D8CDB6'; }); v.cylinder(0, 0, 38, 47, (y) => 11.5 - (y - 38) * 1.2, (x, y) => (y & 2 ? '7A4030' : '8F4E3A'));
    v.line(0, 38, 9, 0, 38, 16, 1.4, 1.4, '5B4128'); for (let k = 0; k < 4; k++) { const a = .5 + k * 1.571, cs = Math.cos(a), sn = Math.sin(a), l = k === 2 ? 13 : 28; v.line(0, 38, 16, cs * l, 38 + sn * l, 16, .8, .6, '6E5136'); for (let t = 6; t < l; t++) for (let e = 1; e < 7; e++) if ((t % 5 === 0 || e === 6) || (hash(t >> 2, e >> 1, k) > .55)) v.set(Math.round(cs * t - sn * e), Math.round(38 + sn * t + cs * e), 16, t % 5 === 0 || e === 6 ? '6E5136' : 'D9CDB0'); } return v;
  },
  balao() {
    const v = new Voxels(), pano = (x, y, z) => { const a = Math.floor((Math.atan2(z + 3, x + 8) + 3.2) * 2.2); return a & 1 ? 'C2432E' : hash(x >> 1, y >> 1, z >> 1) > .75 ? 'DCCFB2' : 'EFE4CB'; };
    v.ellipsoid(-10, 1, -5, 21, 11, 17, pano, false, (x, y, z) => (noise(x, y, z, 6, 2) - .45) * .75 + (Math.hypot(x, z - 2) < 9 && y < 11 ? 9 : 0)); for (const q of [...v.cells.values()]) if (q.y < 0) v.delete(q.x, q.y, q.z);
    v.box(-14, 0, -9, -13, 18, -8, '5B4128'); v.box(18, 0, -9, 26, 6, -1, (x, y, z) => (x === 18 || x === 25 || z === -9 || z === -2 || y === 0 ? ((x + y + z) & 1 ? '9A7444' : 'B78D58') : null)); v.box(17, 5, -10, 27, 6, 0, (x, y, z) => (x < 19 || x > 24 || z < -8 || z > -3 ? '7A5026' : null)); for (const [x, z] of [[18, -9], [18, -2], [25, -9]]) v.curve([[x, 6, z], [x - 9, 12, z - 1], [-2, 8, -4]], .4, .4, 'CDBB92'); v.cylinder(21, 4, 0, 3, 2.4, 'E8A33A'); return v;
  },
  antena() {
    const v = new Voxels(), f = (x, y, z) => (noise(x, y, z, 4, 3) > .55 ? '8F5238' : '6A7280'); const l = (y) => 9 - y * .1; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) v.line(a * 9, -2, b * 9, a * 2, 70, b * 2, .9, .7, f); for (let y = 0; y < 66; y += 11) { const p = l(y), q = l(y + 11); for (const [a, b, c, d] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) { v.line(a * p, y, b * p, c * q, y + 11, d * q, .35, .35, f); v.line(a * q, y + 11, b * q, c * q, y + 11, d * q, .4, .4, f); } }
    for (let x = -9; x <= 9; x++) for (let y = -9; y <= 9; y++) { const d = Math.hypot(x, y); if (d < 9.3 && hash(x >> 1, y >> 1, 1) > .12) v.set(x + 2, 50 + y, Math.round(8 - d * d * .05) - (y >> 2), d > 8 ? '8B92A0' : 'C4C9D0'); } v.line(0, 50, 2, 2, 50, 13, .5, .3, f); v.box(-1, 70, -1, 1, 74, 1, 'E0482E', true); v.box(-27, -2, -7, -17, 11, 6, (x, y, z) => (y === 10 ? '54503F' : z === 5 && x > -24 && x < -20 && y < 9 ? '2B2836' : '7D8072')); return v;
  },
};
const cinza = ['6B6E68', '7D8078', '8F9189', '5F7F48'];
/** O que cobre as pedras em cada bioma (sem isto, musgo). */
export const COBRE = { gelo: 'E4EDF3', deserto: 'CDB890' };
export const CORES_GRUTA = { floresta: cinza, gelo: ['6FA6C4', '8CC0DA', 'A9D6E8', 'EEF4F8'], deserto: ['86402A', '9E4B2E', 'B65F38', 'CC8355'], ilhas: ['4E4D56', '5E5D66', '706F78', '4B9843'] };
export function predio(k) {
  const v = new Voxels(), c = [tijolo('A06A52', '8C5A45', 'B47C62'), tijolo('8E8C88', '7C7A77', 'A09E98'), tijolo('B3A488', '9F9178', 'C4B69A')][k], reb = '6E6A64';
  v.box(-23, -8, -23, 23, 0, 23, (x, y, z) => (y < -1 ? '605D57' : hash(x >> 2, 0, z >> 2, k) > .82 ? null : (x >> 2) + (z >> 2) & 1 ? '8C8880' : '7D7972')); 
  for (const [x, z, w, d, h] of PREDIOS[k]) { const x0 = u(x - w / 2), x1 = u(x + w / 2), z0 = u(z - d / 2), z1 = u(z + d / 2), H = u(h), deitado = w > d; for (let a = x0; a < x1; a++) for (let b = z0; b < z1; b++) { const t = deitado ? a : b, top = H - noise(t, 0, 0, 5, k + z0) * H * .45 - (hash(t >> 1, k) > .7 ? 2 : 0); for (let y = 0; y < top; y++) { const jan = y % 13 > 4 && y % 13 < 10 && ((t % 11) + 11) % 11 > 3 && ((t % 11) + 11) % 11 < 8; if (jan && h > 2.8) continue; v.set(a, y, b, y % 13 === 12 ? reb : c); } } }
  return v;
}
export function coroa3D(mon) {
  const v = new Voxels(); v.cylinder(0, 0, 0, 1, 29, (x, y, z) => { const d = Math.hypot(x, z); return d > 26.6 && d < 27.7 ? 'E8A33A' : (Math.floor(d / 3) + Math.floor(Math.atan2(z, x) * 4)) & 1 ? '4B4A62' : '56556F'; });
  const pts = []; mon.forEach((m, k) => {
    const cs = Math.cos(-m.rot), sn = Math.sin(-m.rot), H = u(m.h), cx = u(m.x), cz = u(m.z), w = 3 + (k % 3) * .5;
    for (let x = -10; x <= 10; x++) for (let z = -10; z <= 10; z++) for (let y = 0; y < H + 3; y++) { const p = x * cs + z * sn + y * .035, q = -x * sn + z * cs, af = 1 - y / H * .28; if (Math.abs(p) > 2.6 * af || Math.abs(q) > w * af || y > H - (p + 2.6) * 1.1) continue; const veio = Math.abs(q - Math.sin(y * .32 + k) * 1.3) < .55 && p < -2.6 * af + 1.1 && y > 3 && y < H - 6 && y % 9 !== 0; v.set(cx + x, y, cz + z, veio ? 'FFB84A' : noise(x, y, z, 4, k) > .6 ? '3A3954' : y % 7 === 0 ? '24233A' : '2F2E48', veio); }
    pts.push([cx - cs * H * .035, H - 5, cz - sn * H * .035]);
  });
  // cordões de lanternas entre os monólitos
  pts.forEach((a, k) => { const b = pts[(k + 1) % pts.length]; for (let t = 0; t <= 1; t += .02) { const x = a[0] + (b[0] - a[0]) * t, z = a[2] + (b[2] - a[2]) * t, y = a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * 6; v.set(Math.round(x), Math.round(y), Math.round(z), '8A7A5E'); } for (const t of [.25, .5, .75]) { const x = Math.round(a[0] + (b[0] - a[0]) * t), z = Math.round(a[2] + (b[2] - a[2]) * t), y = Math.round(a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * 6); v.box(x - 1, y - 4, z - 1, x + 1, y - 1, z + 1, t === .5 ? 'FF7A3C' : 'FFD489', true); v.box(x - 1, y - 1, z - 1, x + 1, y, z + 1, '3A2A2A'); } }); return v;
}
export function pedestal() { const v = new Voxels(); v.cylinder(0, 0, 0, 8, (y) => (y < 2 ? 17 : y < 6 ? 15.4 : 16.4), (x, y, z) => { const d = Math.hypot(x, z); if (y === 7) return d > 13.6 ? '8D8BA2' : d > 12.4 ? null : (Math.floor((Math.atan2(z, x) + 3.15) * 12 / 6.29) & 1) ? '565571' : '615F7E'; return y < 2 ? '3E3D55' : '4B4A66'; }); for (let a = 0; a < 6.28; a += .03) { v.set(Math.round(Math.cos(a) * 13 - .5), 6, Math.round(Math.sin(a) * 13 - .5), 'FFC25E', true); } return v; }
/** Caixas: 1 madeira, 2 metal índigo, 3 laca preta com filete aceso. 0,9 × 0,6 × 0,6 m. */
export function caixa3D(q) {
  const v = new Voxels(), [a, b, f] = [['9C7242', '83602F', '5C5248'], ['4A5578', '3D4766', 'A9B2C4'], ['2B2433', '231C2A', 'E8A33A']][q - 1];
  v.box(-9, 0, -6, 9, 12, 6, (x, y, z) => { const bx = x === -9 || x === 8, by = y === 0 || y === 11, bz = z === -6 || z === 5; if ((bx && by) || (bx && bz) || (by && bz)) return f; if (y === 8) return darken(b, .55); return ((x + 20) >> 2) & 1 ? a : b; });
  v.box(-2, 6, 6, 2, 10, 7, f); if (q === 3) { v.box(-9, 8, 6, 9, 9, 7, 'FFB84A', true); v.box(-1, 7, 7, 1, 9, 8, 'FF6A3C', true); } if (q === 2) for (const x of [-6, 5]) v.box(x, 0, 6, x + 1, 12, 7, f); return v;
}
