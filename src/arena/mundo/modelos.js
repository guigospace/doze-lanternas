// modelos.js — plantas, pedras, recursos e enfeites da arena em voxels. Cada fábrica devolve { v, s } (s = tamanho do voxel em metros), base em y=0.
import { Voxels, mix, darken, hash, noise, seededRandom } from 'guigo-voxel-engine';
const A = .125, M = .1, P = .05;
const cascaDe = (e, c, s = 1) => (x, y, z) => mix(e, c, (Math.floor(hash(x, y >> 2, z, s) * 3) / 2) * .8);
/** Folhagem: 3 tons, claros em cima, com buracos nas beiras. */
function copa(v, cx, cy, cz, rx, ry, rz, [e, m, c], s = 1) {
  v.ellipsoid(cx, cy, cz, rx, ry, rz, (x, y, z) => { const t = (y - cy) / ry * .55 + noise(x, y, z, 4, s) * .9; return t > .72 ? c : t > .25 ? m : e; }, false, (x, y, z) => (noise(x, y, z, 3.4, s + 5) - .45) * .7);
}
const neve = (v, alcance = 1, cor = 'EEF4F8') => { for (const q of [...v.cells.values()]) { let livre = true; for (let k = 1; k <= 2; k++) if (v.has(q.x, q.y + k, q.z)) { livre = false; break; } if (livre && hash(q.x, q.y, q.z, 3) < alcance) v.set(q.x, q.y, q.z, cor); } };
function folhosa(cores, casca, { h = 26, larg = 14, n = 4, s = 1, alto = 11 }) {
  const v = new Voxels(), r = seededRandom(s), cc = cascaDe(...casca, s); v.cylinder(0, 0, 0, h + 8, (y) => (y < 4 ? 4.2 - y * .35 : 2.8 - y / h * .9), cc);
  for (let k = 0; k < 4; k++) { const a = k * 1.57 + r(); v.line(0, 2, 0, Math.cos(a) * 6, 0, Math.sin(a) * 6, 1.4, .6, cc); }
  copa(v, 0, h + 14, 0, larg, alto, larg, cores, s);
  for (let k = 0; k < n; k++) { const a = k / n * 6.28 + r(), d = larg * .8, x = Math.cos(a) * d, z = Math.sin(a) * d, y = h + 4 + r() * 9; v.line(0, h * .7, 0, x, y, z, 1.3, .7, cc); copa(v, x, y + 2, z, larg * .62, alto * .62, larg * .62, cores, s + k); }
  return { v, s: A };
}
function conifera(cores, casca, { h = 62, larg = 14, s = 1, comNeve = false }) {
  const v = new Voxels(), cc = cascaDe(...casca, s); v.cylinder(0, 0, 0, h - 6, (y) => 2.5 - y / h * 1.7, cc);
  for (let y = 12; y < h; y++) { const t = (y - 12) / (h - 12), dente = ((h - y) % 9) / 9, R = (1 - t) * larg * (.62 + .45 * dente) + .8; v.cylinder(0, 0, y, y + 1, R, (x, yy, z) => { if (Math.hypot(x, z) > R - 1.6 && hash(x, y, z, s) > .72) return null; return dente < .3 ? cores[2] : dente < .65 ? cores[1] : cores[0]; }); }
  if (comNeve) neve(v, .86); return { v, s: A };
}
function pedrao(cores, { s = 1, rx = 9, ry = 11, rz = 8, topo = null }) {
  const v = new Voxels(), r = seededRandom(s), b = (cx, cz, k) => v.ellipsoid(cx, ry * k * .35, cz, rx * k, ry * k, rz * k, (x, y, z) => { const t = noise(x, y, z, 3.5, s) * .7 + y / ry * .4; return t > .62 ? cores[2] : t > .35 ? cores[1] : cores[0]; }, false, (x, y, z) => (noise(x, y, z, 4, s + 2) - .5) * .55);
  b(0, 0, 1); b(rx * .8 * (r() < .5 ? 1 : -1), rz * .5, .55); if (topo) neve(v, .7, topo); for (const q of [...v.cells.values()]) if (q.y < -1) v.delete(q.x, q.y, q.z); return { v, s: A };
}
const VERDE = ['2F5B2A', '447A35', '6A9E48'], cinzas = ['6A6F75', '858B90', 'A3A8AB'];
/** Tufo de lâminas: usado em mato, capim, urze… */
function laminas({ n, h, larg, cores, s = 1, esp = 1, ponta = null, abre = .16 }) {
  const v = new Voxels(), r = seededRandom(s);
  for (let k = 0; k < n; k++) { const x0 = (r() - .5) * larg, z0 = (r() - .5) * larg, hh = Math.max(2, Math.round(h * (.6 + r() * .4))), dx = (r() - .5) * 2 * abre * hh, dz = (r() - .5) * 2 * abre * hh; for (let y = 0; y < hh; y++) { const t = y / hh, q = Math.floor(t * 3) / 3, x = Math.round(x0 + dx * q * q * 1.6), z = Math.round(z0 + dz * q * q * 1.6), c = ponta && y >= hh - 2 ? ponta : cores[Math.min(cores.length - 1, Math.floor(t * cores.length))]; for (let e = 0; e < esp; e++) v.set(x + e, y, z, c); } } return v;
}
function moita(cores, s, frutas, { rx = 9, ry = 7, talo = null, n = 16 } = {}) {
  const v = new Voxels(), r = seededRandom(s); copa(v, 0, ry * .75, 0, rx, ry, rx * .9, cores, s); for (const q of [...v.cells.values()]) if (q.y < 0) v.delete(q.x, q.y, q.z);
  if (frutas) for (let k = 0, q = 0; q < n && k < 400; k++) { const a = r() * 6.28, y = 3 + Math.floor(r() * ry * 1.2); for (let d = rx + 3; d > 1; d--) { const x = Math.round(Math.cos(a) * d), z = Math.round(Math.sin(a) * d); if (!v.has(x, y, z)) continue; const X = Math.round(Math.cos(a) * (d + 1)), Z = Math.round(Math.sin(a) * (d + 1)); v.box(X, y, Z, X + 2, y + 2, Z + 2, frutas[0]); v.set(X, y + 1, Z, frutas[1]); if (talo) v.set(X, y + 2, Z, talo); q++; break; } }
  return v;
}
export const MODELOS = {
  carvalho: (s) => folhosa(VERDE, ['5B4128', '83603A'], { s, h: 24 + s % 3 * 3, larg: 15 }),
  platano: (s) => folhosa(s % 2 ? ['6B6A2A', '96892F', 'C2A83E'] : ['4A6B30', '6F8C3A', '9BAA4C'], ['7E7663', 'A79E86'], { s, h: 25, larg: 14 }),
  betula(s) {
    const v = new Voxels(), r = seededRandom(s), h = 48, k = (r() - .5) * 5; v.curve([[0, 0, 0], [k * .4, h * .5, 0], [k, h, 1]], 1.7, .8, (x, y, z) => (hash(0, y >> 1, z > 0 ? 1 : 0, s) > .76 ? '3A3834' : hash(x, y, z, 2) > .6 ? 'CFCBBF' : 'E9E5DA'));
    const f = ['8A9A34', 'B0B440', 'D3CC62']; for (let q = 0; q < 6; q++) { const a = q * 2.4 + r(), y = h * (.5 + q * .1), x = Math.cos(a) * 6 + k * .7, z = Math.sin(a) * 6; v.line(k * .5, y - 5, 0, x, y, z, .7, .4, 'CFCBBF'); copa(v, x, y, z, 7.5 - q * .5, 5, 7.5 - q * .5, f, s + q); } return { v, s: A };
  },
  pinheiro: (s) => conifera(['1F4030', '2C5A3C', '43774C'], ['4E3826', '6E5136'], { s, h: 58 + s % 3 * 6 }),
  pinheiroNeve: (s) => conifera(['223F3A', '315A50', '4B7A6C'], ['4A3A30', '675245'], { s, h: 54 + s % 3 * 6, comNeve: true }),
  troncoMorto(s) {
    const v = new Voxels(), r = seededRandom(s), c = cascaDe('5C544A', '8D8374', s), k = (r() - .5) * 8; v.curve([[0, 0, 0], [k * .3, 14, 1], [k, 30, -1]], 2.7, 1.2, c);
    for (let q = 0; q < 6; q++) { const a = r() * 6.28, y = 12 + q * 3.5, l = 6 + r() * 7; v.curve([[k * y / 30, y, 0], [k * y / 30 + Math.cos(a) * l * .6, y + 3, Math.sin(a) * l * .6], [k * y / 30 + Math.cos(a) * l, y + 8 + r() * 4, Math.sin(a) * l]], 1, .4, c); } return { v, s: A };
  },
  acacia(s) {
    const v = new Voxels(), r = seededRandom(s), c = cascaDe('5E432C', '8A6740', s), f = ['66702E', '87903C', 'ABB058']; v.curve([[0, 0, 0], [2, 9, 1], [-1, 17, 0]], 2.2, 1.5, c);
    for (let q = 0; q < 4; q++) { const a = q * 1.57 + r(), x = Math.cos(a) * 11, z = Math.sin(a) * 11, y = 27 + r() * 5; v.curve([[-1, 16, 0], [x * .5, 22, z * .5], [x, y, z]], 1.1, .6, c); copa(v, x, y + 2, z, 11, 3.2, 11, f, s + q); } return { v, s: A };
  },
  salgueiro(s) {
    const o = folhosa(['3E5230', '566B38', '7B8A4A'], ['3F3426', '5F5038'], { s, h: 20, larg: 15, alto: 9 }), v = o.v, r = seededRandom(s + 9);
    for (let k = 0; k < 74; k++) { const a = r() * 6.28, d = 9 + r() * 12, x = Math.round(Math.cos(a) * d), z = Math.round(Math.sin(a) * d); let y = 44; while (y > 12 && !v.has(x, y, z)) y--; if (y <= 12) continue; while (v.has(x, y, z)) y--; const l = 8 + r() * 13; for (let q = 0; q < l && y - q > 5; q++) v.set(x, y - q, z, q % 4 < 2 ? '61753C' : '7B8A4A'); } return o;
  },
  mangue(s) {
    const v = new Voxels(), r = seededRandom(s), c = cascaDe('4A372A', '755A42', s); v.curve([[0, 13, 0], [2, 22, 1], [0, 32, 0]], 2.4, 1.5, c);
    for (let k = 0; k < 8; k++) { const a = k * .785 + r() * .5, d = 7 + r() * 5; v.curve([[0, 15, 0], [Math.cos(a) * d * .6, 12, Math.sin(a) * d * .6], [Math.cos(a) * d, 0, Math.sin(a) * d], [Math.cos(a) * d * 1.05, -8, Math.sin(a) * d * 1.05]], 1, .7, c); }
    for (let k = 0; k < 4; k++) { const a = k * 1.57 + r(); copa(v, Math.cos(a) * 8, 34 + r() * 5, Math.sin(a) * 8, 12, 6, 12, ['2C4A2C', '3E6334', '5D8044'], s + k); } return { v, s: A };
  },
  palmeira(s) {
    const v = new Voxels(), r = seededRandom(s), k = 6 + r() * 7, h = 46 + s % 3 * 4; v.curve([[0, 0, 0], [k * .25, h * .35, 0], [k * .7, h * .75, 0], [k, h, 0]], 1.9, 1.2, (x, y) => (y % 4 === 0 ? '7A5E3E' : '9C7B52'));
    for (let q = 0; q < 9; q++) { const a = q / 9 * 6.28 + r() * .3, l = 15 + r() * 4, cs = Math.cos(a), sn = Math.sin(a); for (let t = 0; t <= l; t += .5) { const u = t / l, y = h + 1 + Math.sin(u * 2.3) * 5 - u * u * 9, w = Math.sin(Math.min(1, u * 1.15) * 3.1) * 2.6; for (let e = -w; e <= w; e += .6) v.set(Math.round(k + cs * t - sn * e), Math.round(y - Math.abs(e) * .5), Math.round(sn * t + cs * e), Math.abs(e) < .6 ? '8DB24E' : q % 2 ? '4C8A3B' : '3A7533'); } }
    for (let q = 0; q < 3; q++) v.ellipsoid(k + Math.cos(q * 2.1) * 2.4, h - 1, Math.sin(q * 2.1) * 2.4, 1.6, 1.6, 1.6, '6B4A2A'); return { v, s: A };
  },
  bananeira(s) {
    const v = new Voxels(), r = seededRandom(s); v.cylinder(0, 0, 0, 15, (y) => 1.9 - y * .05, (x, y) => (y % 5 === 0 ? '8C9A4A' : '9FB05A'));
    for (let q = 0; q < 8; q++) { const a = q * .785 + r() * .4, l = 14 + r() * 3, cs = Math.cos(a), sn = Math.sin(a); for (let t = 1; t <= l; t += .5) { const u = t / l, y = 14 + Math.sin(u * 2.2) * 11 - u * 3, w = Math.sin(Math.min(1, u * 1.05 + .08) * 3.1) * 3.2; for (let e = -w; e <= w; e += .7) if (hash(Math.round(t), Math.round(e), q, s) > .08) v.set(Math.round(cs * t - sn * e), Math.round(y - Math.abs(e) * .35), Math.round(sn * t + cs * e), Math.abs(e) < .7 ? 'B9CF6A' : t % 3 < 1.5 ? '5BA044' : '4A8F3B'); } } return { v, s: A };
  },
  rocha: (s) => pedrao(cinzas, { s, topo: '6D8A46' }), rochaNeve: (s) => pedrao(['5F6B78', '7A8794', '98A5B0'], { s, topo: 'F0F5F8' }),
  rochaVermelha(s) { const v = new Voxels(), r = seededRandom(s); let w = 10, x0 = 0; const f = ['A34D2F', 'C26A41', 'B65C38', 'D28757']; for (let y = 0, k = 0; y < 22; k++) { const h = 2 + Math.floor(r() * 3), c = f[k % 4], W = w * (.8 + r() * .35); v.cylinder(x0, 0, y, y + h, (yy) => W, (x, yy, z) => (hash(x >> 1, y, z >> 1, s) > .8 && Math.hypot(x - x0, z) > W - 1.5 ? null : c)); y += h; w *= y > 13 ? 1.06 : .9; x0 += (r() - .5) * 1.5; } return { v, s: A }; },
  serac(s) { const v = new Voxels(), r = seededRandom(s); for (let q = 0; q < 4; q++) { const a = q * 1.7 + r(), d = q ? 5 : 0, h = q ? 12 + r() * 10 : 30, w = q ? 3 : 5, kx = Math.cos(a) * .2, kz = Math.sin(a) * .2; for (let y = 0; y < h; y++) { const e = Math.max(1, w * (1 - (y / h) ** 2)), cx = Math.cos(a) * d + kx * y, cz = Math.sin(a) * d + kz * y; for (let x = Math.floor(cx - e); x <= cx + e; x++) for (let z = Math.floor(cz - e); z <= cz + e; z++) if (Math.abs(x - cx) + Math.abs(z - cz) < e * 1.45) v.set(x, y, z, x + z > cx + cz ? (y % 7 < 1 ? 'E4F4FA' : 'A7D6EA') : '79B8D6'); } } neve(v, .8, 'F4FAFC'); return { v, s: A }; },
  basalto(s) { const v = new Voxels(), r = seededRandom(s); for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const d = Math.hypot(a + (b & 1) * .5, b); if (d > 2.3) continue; const h = Math.round((1 - d / 3) * 24 + (r() - .5) * 8) + 2, x = Math.round(a * 4 + (b & 1) * 2), z = b * 4, c = ['3B3A41', '47464E', '53525B'][Math.floor(r() * 3)]; for (let y = 0; y < h; y++) v.cylinder(x, z, y, y + 1, 2.35, y === h - 1 ? '6B6A74' : y % 9 === 8 ? '2E2D33' : c); } return { v, s: A }; },
  cristal(s) { const v = new Voxels(), r = seededRandom(s); for (let q = 0; q < 8; q++) { const a = r() * 6.28, d = q ? 2 + r() * 4 : 0, l = q ? 3 + Math.floor(r() * 3) : 6, h = q ? 3 + Math.floor(r() * 8) : 14, x = Math.round(Math.cos(a) * d - l / 2), z = Math.round(Math.sin(a) * d - l / 2); v.box(x, 0, z, x + l, h, z + l, (X, Y, Z) => (Y === h - 1 ? 'FFF3EE' : X === x || Z === z ? 'E3BDB8' : 'F1D6CF')); } return { v, s: A }; },
  cacto(s) { const v = new Voxels(), r = seededRandom(s), c = (x, y, z) => ((x + z) & 1 ? '3F7A4C' : '568F58'); const h = 13 + s % 3 * 3; for (let q = 0; q < 5; q++) { const a = q * 1.256 + r() * .4, d = q ? 3 : 0, k = q ? h * (.45 + r() * .4) : h; v.cylinder(Math.cos(a) * d, Math.sin(a) * d, 0, k, (y) => 2 + Math.sin(y / k * 3.1) * .5, c); v.cylinder(Math.cos(a) * d, Math.sin(a) * d, Math.round(k), Math.round(k) + 1, 1.3, q % 2 ? 'E2643C' : 'F0C24A'); } return { v, s: A }; },
  cogumelao(s) { const v = new Voxels(), r = seededRandom(s), h = 17 + s % 3 * 3, R = 11; v.curve([[0, 0, 0], [1.5, h * .5, 0], [0, h, 0]], 2.4, 1.7, (x, y) => (y % 5 ? 'D9CDB8' : 'BFB19B')); v.ellipsoid(0, h, 0, R, 7, R, (x, y, z) => (y < h + 1 ? (Math.floor(Math.atan2(z, x) * 5) & 1 ? 'B79CC0' : 'CDB6D3') : noise(x, y, z, 3, s) > .64 ? 'E9D7EC' : y > h + 4 ? '8A4E92' : '733E7E')); for (const q of [...v.cells.values()]) if (q.y < h - 1 && Math.hypot(q.x, q.z) > 3.4) v.delete(q.x, q.y, q.z); for (let k = 0; k < 9; k++) { const a = r() * 6.28, d = 4 + r() * 5; v.set(Math.round(Math.cos(a) * d), h - 2, Math.round(Math.sin(a) * d), 'B8F0C0', true); } return { v, s: A }; },
  arbusto: (s) => ({ v: moita(VERDE, s, null, { rx: 11, ry: 9 }), s: M }),
  poste(s) { const v = new Voxels(); v.cylinder(0, 0, 0, 4, 2, '3E4350'); v.curve([[0, 4, 0], [0, 38, 0], [3, 44, 0], [9, 45, 0]], .8, .7, (x, y) => (y % 11 === 0 ? '7A5038' : '4C5262')); v.box(7, 41, -2, 12, 44, 2, '3E4350'); v.box(8, 40, -1, 11, 41, 1, s % 2 ? 'FFC76A' : '55504A', s % 2 === 1); return { v, s: A }; },
  entulho(s) { const v = new Voxels(), r = seededRandom(s), c = ['8D8880', 'A39D92', '9A5F48', '757069']; for (let q = 0; q < 13; q++) { const a = r() * 6.28, d = r() * 7, x = Math.round(Math.cos(a) * d), z = Math.round(Math.sin(a) * d), l = 2 + Math.floor(r() * 4), w = 2 + Math.floor(r() * 4), h = Math.max(1, Math.round((8 - d) * .7 + r() * 2)); v.box(x - l, 0, z - w, x + l, h, z + w, c[Math.floor(r() * 4)]); } for (let q = 0; q < 3; q++) v.line(r() * 4 - 2, 3, r() * 4 - 2, r() * 14 - 7, 11, r() * 14 - 7, .3, .3, '7A4630'); return { v, s: A }; },
  tuboes(s) { const v = new Voxels(), c = (x, y, z) => (z % 10 === 0 ? '4E3526' : noise(x, y, z, 4, s) > .6 ? '6E6E70' : '96573A'); const tubo = (cx, cy) => { for (let x = -5; x <= 5; x++) for (let y = -5; y <= 5; y++) { const d = Math.hypot(x, y); if (d <= 4.6 && d > 3) for (let z = -13; z < 13; z++) v.set(cx + x, cy + y, z, c); } }; tubo(-5, 4); tubo(5, 4); if (s % 2) tubo(0, 12); return { v, s: A }; },
  ossinhos(s) { const v = new Voxels(), c = (x, y, z) => (hash(x, y, z, s) > .7 ? 'D6C9AC' : 'EDE3CC'); for (let k = 0; k < 5; k++) for (const l of [-1, 1]) v.curve([[0, 5, k * 3 - 6], [l * 4, 6, k * 3 - 6], [l * 5, 0, k * 3 - 6]], .5, .4, c); v.line(0, 5, -8, 0, 5, 8, .8, .6, c); return { v, s: M }; },
  toco: () => { const v = new Voxels(); v.cylinder(0, 0, 0, 4, (y) => 3.4 - y * .15, (x, y, z) => (y === 3 ? (Math.floor(Math.hypot(x, z)) & 1 ? 'D9B27A' : 'C49A62') : '6E5136')); return { v, s: A }; },
  // ---- mato alto (1 m²)
  matoVerde: (s) => ({ v: laminas({ n: 17, h: 12, larg: 11, cores: ['3E6B2E', '5C8C3A', '8DB352'], s }), s: M }), matoSeco: (s) => ({ v: laminas({ n: 16, h: 11, larg: 11, cores: ['8F7A48', 'B59C5E', 'D9C487'], s }), s: M }), junco: (s) => ({ v: laminas({ n: 15, h: 15, larg: 11, cores: ['3F5230', '5F7440', '8B9A58'], ponta: s % 2 ? '6B432A' : null, abre: .08, s }), s: M }),
  // ---- enfeites baixos
  tufo: (s) => ({ v: laminas({ n: 9, h: 6, larg: 8, cores: ['456F31', '6B9A43', '8FB857'], s }), s: P }), tufoSeco: (s) => ({ v: laminas({ n: 9, h: 7, larg: 8, cores: ['86724A', 'AD9660', 'CDB880'], s }), s: P }),
  urze: (s) => ({ v: laminas({ n: 13, h: 9, larg: 11, cores: ['4E5A3A', '6A6446', '9A5C96'], ponta: s % 2 ? 'C98BC6' : 'A866A4', s }), s: P }), flor: (s) => ({ v: laminas({ n: 6, h: 8, larg: 10, cores: ['4A7A34', '6B9A43'], ponta: ['F2D25A', 'EFEBDD', 'D7634B'][s % 3], s, esp: 1 }), s: P }),
  samambaia(s) { const v = new Voxels(), r = seededRandom(s); for (let q = 0; q < 7; q++) { const a = q * .9 + r() * .3, l = 9 + r() * 4; for (let t = 0; t < l; t++) { const u = t / l, y = Math.round(Math.sin(u * 2.4) * 6), w = Math.round((1 - u) * 2.4 * (t % 2)); for (let e = -w; e <= w; e++) v.set(Math.round(Math.cos(a) * t - Math.sin(a) * e), y, Math.round(Math.sin(a) * t + Math.cos(a) * e), u > .6 ? '7DAE50' : '4C8240'); } } return { v, s: P }; },
  ninfeia(s) { const v = new Voxels(); v.cylinder(0, 0, 0, 1, 7, (x, y, z) => (Math.abs(Math.atan2(z, x)) < .35 ? null : Math.hypot(x, z) > 5.6 ? '7FA24A' : '557D3A')); if (s % 2) { v.box(-2, 1, -2, 2, 2, 2, 'E9C8D8'); v.box(-1, 2, -1, 1, 4, 1, 'F6E7C0'); } return { v, s: P }; },
  concha(s) { const v = new Voxels(); v.ellipsoid(0, 0, 0, 3, 2.6, 4, (x) => (x & 1 ? 'F1D9C6' : 'DE9E86')); if (s % 2) v.box(4, 0, 2, 7, 1, 5, 'F6EFE0'); return { v, s: P }; },
  cascalho(s) { const v = new Voxels(), r = seededRandom(s); for (let q = 0; q < 6; q++) { const x = Math.floor(r() * 14 - 7), z = Math.floor(r() * 14 - 7), l = 1 + Math.floor(r() * 3); v.box(x, 0, z, x + l + 1, l, z + l, ['8D8880', 'A09A90', '9A6450'][q % 3]); } return { v, s: P }; },
  lascaGelo(s) { const v = new Voxels(), r = seededRandom(s); for (let q = 0; q < 4; q++) v.line(r() * 6 - 3, 0, r() * 6 - 3, r() * 12 - 6, 4 + r() * 7, r() * 12 - 6, 1.2, .3, q & 1 ? 'BFE4F2' : '8CC8E2'); return { v, s: P }; },
  // ---- recursos
  r_pedra(s) { const v = new Voxels(), r = seededRandom(s); for (let q = 0; q < 5; q++) { const a = q * 1.3, d = q ? 4.5 : 0, k = q ? 3 + r() * 1.5 : 5; v.ellipsoid(Math.cos(a) * d, k * .5, Math.sin(a) * d, k, k * .85, k, (x, y, z) => (y > k ? 'C3C8CC' : hash(x, y, z, s) > .85 ? '4B5560' : '8E969D'), false, (x, y, z) => (noise(x, y, z, 2, s) - .5) * .5); } for (const q of [...v.cells.values()]) if (q.y < 0) v.delete(q.x, q.y, q.z); return { v, s: P }; },
  r_arbustoFibra: (s) => { const v = laminas({ n: 24, h: 17, larg: 6, cores: ['7E8A44', 'B7B25C', 'E3D68C'], s, abre: .42 }); v.box(-3, 5, -3, 3, 7, 3, 'C9A85A'); return { v, s: P }; },
  r_bagas: (s) => ({ v: moita(['2E5E34', '437C41', '639C52'], s, ['3F5FC4', '8FA8F0']), s: P }), r_bagasRuins: (s) => ({ v: moita(['34583A', '4A7444', '6D9150'], s, ['5148B8', 'A48FE6'], { talo: 'B0383A', rx: 8, ry: 8 }), s: P }),
  r_cogumelo(s) { const v = new Voxels(); for (const [x, z, h, R] of [[0, 0, 6, 4], [5, 3, 4, 3], [-4, 4, 3, 2.6]]) { v.cylinder(x, z, 0, h, 1.2, 'EFE4CC'); v.ellipsoid(x, h, z, R, R * .75, R, (X, y, Z) => (y < h ? null : hash(X, y, Z, s) > .84 ? 'F4E3C2' : 'B8642F')); } return { v, s: P }; },
  r_raiz(s) { const v = laminas({ n: 9, h: 9, larg: 5, cores: ['4C8A3C', '73AE50'], s, abre: .4 }); v.ellipsoid(0, 0, 0, 3.4, 3, 3.4, (x, y) => (y < 0 ? null : y > 1 ? 'E9964A' : 'D67C34')); v.ellipsoid(0, -.5, 0, 6, 1.6, 6, (x, y, z) => (y < 0 ? null : v.has(x, y, z) ? null : '6B4E34')); return { v, s: P }; },
  r_erva: (s) => ({ v: laminas({ n: 13, h: 10, larg: 7, cores: ['6D8076', '93A79B', 'BFD0C4'], ponta: 'EAF2E4', s, abre: .25 }), s: P }),
  r_resina(s) { const v = new Voxels(); v.cylinder(0, 0, 0, 9, (y) => 3.6 - y * .12, (x, y, z) => (y === 8 ? 'C49A62' : hash(x, y >> 1, z, s) > .5 ? '6E5136' : '5B4128')); v.ellipsoid(2.5, 6, 1, 2.6, 3, 2.6, (x, y) => (y > 6 ? 'FFD27A' : 'E8932E'), true); v.ellipsoid(3, 1, 1.5, 2.6, 1.8, 2.4, (x, y) => (y < 0 ? null : 'E8932E'), true); return { v, s: P }; },
  r_sucata(s) { const v = new Voxels(), r = seededRandom(s); v.box(-7, 0, -4, 5, 2, 5, '6E7680'); v.box(-4, 2, -5, 7, 4, 2, 'A2573A'); for (let k = 0; k < 8; k++) { const a = k * .785; v.box(Math.round(Math.cos(a) * 5) - 1, 5 + Math.round(Math.sin(a) * 5), 2, Math.round(Math.cos(a) * 5) + 1, 7 + Math.round(Math.sin(a) * 5), 4, 'AEB7C0'); } for (let x = -4; x < 4; x++) for (let y = -4; y < 4; y++) if (Math.hypot(x + .5, y + .5) > 1.6 && Math.hypot(x + .5, y + .5) < 4.4) v.set(x, y + 6, 3, '8C95A0'); v.line(-5, 2, 0, -9 * r() - 2, 11, -3, .7, .5, 'C98B3C'); return { v, s: P }; },
  r_ninho(s) { const v = new Voxels(); for (let y = 0; y < 4; y++) v.cylinder(0, 0, y, y + 1, 6 + y * .5, (x, Y, z) => (y > 0 && Math.hypot(x, z) < 4 ? null : hash(x, y, z, s) > .5 ? '8A6A42' : 'B08C5A')); for (const [x, z] of [[-1.5, 0], [1.5, 1], [0, -2]]) v.ellipsoid(x, 2.4, z, 1.5, 2, 1.5, 'E6EEF0'); v.line(4, 3, 3, 8, 8, 5, .4, .3, 'F4F4F0'); v.line(-5, 3, 1, -8, 7, -2, .4, .3, '5A6A86'); return { v, s: P }; },
};
/** Enfeites que balançam com o vento (força). */
export const VENTO = { matoVerde: .09, matoSeco: .09, junco: .06, tufo: .1, tufoSeco: .1, urze: .06, flor: .1, samambaia: .05, arbusto: .012, r_arbustoFibra: .06, r_erva: .06, palmeira: .0022, bananeira: .006, betula: .0015, carvalho: .001, platano: .001, salgueiro: .002, pinheiro: .0012, pinheiroNeve: .0008 };
