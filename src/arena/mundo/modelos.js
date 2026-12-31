// modelos.js — plantas, pedras, recursos e enfeites da arena em voxels: as do guigo-voxel-world-creator (peca, arvore) nas cores dos biomas, e as próprias. Cada fábrica devolve { v, s } (s = tamanho do voxel em metros), base em y=0.
import { Voxels, mix, hash, noise, seededRandom } from 'guigo-voxel-engine';
import { defineTexture, hasTexture } from 'guigo-voxel-world-creator';
import { voxels } from '../../core/cenario.js';
const A = .125, M = .1, P = .05;
const cascaDe = (e, c, s = 1) => (x, y, z) => mix(e, c, (Math.floor(hash(x, y >> 2, z, s) * 3) / 2) * .8);
/** Folhagem: 3 tons, claros em cima, com buracos nas beiras. */
function copa(v, cx, cy, cz, rx, ry, rz, [e, m, c], s = 1) {
  v.ellipsoid(cx, cy, cz, rx, ry, rz, (x, y, z) => { const t = (y - cy) / ry * .55 + noise(x, y, z, 4, s) * .9; return t > .72 ? c : t > .25 ? m : e; }, false, (x, y, z) => (noise(x, y, z, 3.4, s + 5) - .45) * .7);
}
/** Repinta em três tons pela luminosidade original; `se` escolhe as cores que entram. */
export function tinge(v, tons, se = () => true) {
  const l = (c) => Math.sqrt(c[0] * .3 + c[1] * .6 + c[2] * .1); let a = 1e9, b = -1e9; for (const q of v.cells.values()) if (se(q.color)) { const t = l(q.color); if (t < a) a = t; if (t > b) b = t; }
  return v.paint((x, y, z, c) => (se(c) ? tons[Math.min(2, Math.floor((l(c) - a) / (b - a + 1e-6) * 3))] : null));
}
export const apaga = (v) => { for (const q of v.cells.values()) q.glow = false; return v; };
/** Peça do world-creator. k = aumento do voxel (menos triângulos no mesmo tamanho); fundo = voxels de raiz abaixo do chão, para não flutuar em degrau; desce = encosta no chão. */
export function peca(asset, params, { k = 1, fundo = 0, desce = 0, fora = null, so = null } = {}) {
  const o = voxels(asset, params, { fora, so }); let v = o.v; if (desce) { const n = new Voxels(); for (const q of v.cells.values()) n.set(q.x, q.y - desce, q.z, q.color, q.glow); v = n; }
  if (fundo) for (const q of [...v.cells.values()]) if (q.y === 0) for (let y = 1; y <= fundo; y++) v.set(q.x, -y, q.z, q.color); return { v, s: o.s * k };
}
/** Folhagem em manchas de três tons e um brilho raro. */
export function folhagem(tons, acento) { const id = `copa_${tons.join('_')}`.toLowerCase(); if (!hasTexture(id)) defineTexture({ id, pattern: 'blotches', colors: tons.map((c) => '#' + c), accent: '#' + acento, options: { size: 3, accentChance: .025 } }); return id; }
const arvore = (especie, h, { folha, casca, cheia = 1, neve = false, s = 1, k = 1.25, fora = null, fundo = 3 } = {}) => peca('tree', { species: especie, height: +(h / k).toFixed(2), snow: neve, fullness: cheia, seed: s, ...(folha ? { leaves: folhagem(...folha) } : {}), ...(casca ? { bark: casca } : {}) }, { k, fora, fundo });
const mato = (tons, h, s) => { const o = peca('grass-field', { width: 1, depth: 1, height: h, density: 1.35, seed: s }); tinge(o.v, tons); return o; };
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
  carvalho: (s) => arvore('oak', 6.8, { folha: [['2C5F2A', '3D7A34', '4F923D'], '74AC4C'], s }),
  platano: (s) => arvore('autumn', 6.8, { folha: s === 3 ? [['8E7A2C', 'B0923A', 'CBAE48'], 'E2C968'] : [['55762F', '6E8F3A', '8AA648'], 'A9BC5C'], fora: ['ground'], s }),
  betula: (s) => arvore('birch', 7, { folha: [['8E9F38', 'AEB544', 'C9C458'], 'E2D776'], s }),
  pinheiro: (s) => arvore('pine', 8, { folha: [['1D4632', '29593C', '387048'], '4F8857'], s }),
  pinheiroNeve: (s) => arvore('pine', 7.4, { folha: [['24473F', '31594E', '42705F'], '5A8874'], neve: true, s }),
  troncoMorto: (s) => { const o = arvore('dead', 4.8, { s }), v = o.v; for (const q of [...v.cells.values()]) if (q.y > 6 && !v.has(q.x, q.y - 1, q.z)) v.set(q.x, q.y - 1, q.z, q.color); return o; },   // engrossa os galhos, que só se tocavam pela quina
  acacia: (s) => arvore('acacia', 4.9, { folha: [['6E7A32', '88943E', 'A3A94E'], 'BFBE64'], s }),
  salgueiro: (s) => { const o = arvore('willow', 5.9, { folha: [['4A6034', '5F7A3C', '788F48'], '94A65A'], s }), v = o.v; for (const q of [...v.cells.values()]) if (q.y < 15 && Math.hypot(q.x, q.z) > 9) v.delete(q.x, q.y, q.z); return o; },   // cortina aberta embaixo: dá para passar e enxergar
  mangue(s) {   // copa do pacote sobre raízes-escora próprias
    const o = arvore('jungle', 5.6, { folha: [['2C5430', '3C6C36', '527F40'], '71995A'], casca: 'oak_bark', cheia: 1.35, s, fora: ['roots', 'vines'], fundo: 0 }), v = o.v, r = seededRandom(s), c = cascaDe('4A372A', '755A42', s); for (const q of [...v.cells.values()]) if (q.y < 13 && Math.hypot(q.x, q.z) < 6 || q.y < 24 && q.color[1] > q.color[0]) v.delete(q.x, q.y, q.z);
    for (let k = 0; k < 8; k++) { const a = k * .785 + r() * .5, d = 7 + r() * 5; v.curve([[0, 15, 0], [Math.cos(a) * d * .6, 12, Math.sin(a) * d * .6], [Math.cos(a) * d, 0, Math.sin(a) * d], [Math.cos(a) * d * 1.05, -8, Math.sin(a) * d * 1.05]], 1, .7, c); } return o;
  },
  palmeira: (s) => arvore('palm', 6.8, { folha: [['3A7A35', '4B9440', '62AA4C'], '92C464'], s }),
  bananeira(s) {
    const v = new Voxels(), r = seededRandom(s); v.cylinder(0, 0, 0, 15, (y) => 1.9 - y * .05, (x, y) => (y % 5 === 0 ? '8C9A4A' : '9FB05A'));
    for (let q = 0; q < 8; q++) { const a = q * .785 + r() * .4, l = 14 + r() * 3, cs = Math.cos(a), sn = Math.sin(a); for (let t = 1; t <= l; t += .5) { const u = t / l, y = 14 + Math.sin(u * 2.2) * 11 - u * 3, w = Math.sin(Math.min(1, u * 1.05 + .08) * 3.1) * 3.2; for (let e = -w; e <= w; e += .7) if (hash(Math.round(t), Math.round(e), q, s) > .08) v.set(Math.round(cs * t - sn * e), Math.round(y - Math.abs(e) * .35), Math.round(sn * t + cs * e), Math.abs(e) < .7 ? 'B9CF6A' : t % 3 < 1.5 ? '5BA044' : '4A8F3B'); } } return { v, s: A };
  },
  rocha: (s) => peca('rock', { size: 2.5, style: 'mossy', seed: s }, { fundo: 4 }), rochaNeve: (s) => peca('rock', { size: 2.5, style: 'snowy', seed: s }, { fundo: 4 }),
  rochaVermelha: (s) => peca('rock', { size: 2.7, style: 'red', seed: s }, { fundo: 4 }),
  serac: (s) => peca('ice-spikes', { height: 3.7, count: 6, seed: s }, { fundo: 3 }),
  basalto(s) { const v = new Voxels(), r = seededRandom(s); for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const d = Math.hypot(a + (b & 1) * .5, b); if (d > 2.3) continue; const h = Math.round((1 - d / 3) * 24 + (r() - .5) * 8) + 2, x = Math.round(a * 4 + (b & 1) * 2), z = b * 4, c = ['3B3A41', '47464E', '53525B'][Math.floor(r() * 3)]; for (let y = 0; y < h; y++) v.cylinder(x, z, y, y + 1, 2.35, y === h - 1 ? '6B6A74' : y % 9 === 8 ? '2E2D33' : c); } return { v, s: A }; },
  cristal: (s) => { const o = peca('crystal-cluster', { height: 1.9, count: 8, color: 'pink', seed: s }, { fundo: 4 }); return { v: apaga(tinge(o.v, ['CFA79C', 'EBCFC6', 'FFF3EE'])), s: o.s }; },   // sal rosado, sem luz própria
  cacto: (s) => { const o = peca('cactus', { height: s % 2 ? 2.7 : 1.7, style: s % 2 ? 'saguaro' : 'prickly-pear', seed: s }, { fundo: 3 }); tinge(o.v, ['386B45', '4A7F4F', '669A5E'], (c) => c[1] > c[0] * 1.2); return o; },
  cogumelao: (s) => { const o = peca('mushroom', { height: 3.7, count: 1, style: 'brown', seed: s }, { fundo: 3 }); tinge(o.v, ['5E3468', '7A4486', 'A56FB0'], (c) => c[0] > c[2] * 3.6); return o; },
  arbusto: (s) => peca('bush', { size: 2.3, style: s % 2 ? 'round' : 'flowering', bloom: '#EFEBDD', seed: s }, { fundo: 3 }),
  poste: (s) => peca('lamp-post', { style: 'iron', height: 4.8, lit: s % 2 === 1, seed: s }, { fundo: 4 }),
  entulho(s) {   // canto de parede caída, blocos e ferro torto
    const o = peca('ruined-wall', { length: 2, height: 1.1, stone: s % 2 ? 'red_brick' : 'cobblestone', seed: s }, { fundo: 3 }), v = o.v, r = seededRandom(s), c = ['8D8880', 'A39D92', '9A5F48', '757069'];
    for (let q = 0; q < 9; q++) { const a = r() * 6.28, d = 3 + r() * 6, x = Math.round(Math.cos(a) * d), z = Math.round(Math.sin(a) * d), l = 1 + Math.floor(r() * 3), w = 1 + Math.floor(r() * 3); v.box(x - l, -2, z - w, x + l, Math.max(1, Math.round((9 - d) * .6 + r() * 2)), z + w, c[Math.floor(r() * 4)]); }
    for (let q = 0; q < 3; q++) v.line(r() * 6 - 3, 3, r() * 4 - 2, r() * 16 - 8, 13, r() * 14 - 7, .3, .3, '7A4630'); return o;
  },
  tuboes(s) { const v = new Voxels(), c = (x, y, z) => (z % 10 === 0 ? '4E3526' : noise(x, y, z, 4, s) > .6 ? '6E6E70' : '96573A'); const tubo = (cx, cy) => { for (let x = -5; x <= 5; x++) for (let y = -5; y <= 5; y++) { const d = Math.hypot(x, y); if (d <= 4.6 && d > 3) for (let z = -13; z < 13; z++) v.set(cx + x, cy + y, z, c); } }; tubo(-5, 4); tubo(5, 4); if (s % 2) tubo(0, 12); return { v, s: A }; },
  ossinhos(s) { const v = new Voxels(), c = (x, y, z) => (hash(x, y, z, s) > .7 ? 'D6C9AC' : 'EDE3CC'); for (let k = 0; k < 5; k++) for (const l of [-1, 1]) v.curve([[0, 5, k * 3 - 6], [l * 4, 6, k * 3 - 6], [l * 5, 0, k * 3 - 6]], .5, .4, c); v.line(0, 5, -8, 0, 5, 8, .8, .6, c); return { v, s: M }; },
  toco: () => peca('stump', { diameter: .62, height: .42 }, { fundo: 4 }),
  // ---- mato alto (1 m²)
  matoVerde: (s) => mato(['37652C', '55883A', '80AA4C'], 1.2, s), matoSeco: (s) => mato(['8A7444', 'B2985A', 'D6C083'], 1.05, s), junco: (s) => peca('reeds', { height: 1.5, width: 1, cattails: s % 2 === 1, seed: s }),
  // ---- enfeites baixos
  tufo: (s) => peca('grass-tuft', { height: .38, style: 'green', seed: s }), tufoSeco: (s) => peca('grass-tuft', { height: .4, style: 'dry', seed: s }),
  urze: (s) => { const o = peca('flowers', { kind: 'lavender', count: 11, size: .9, seed: s }); tinge(o.v, ['8A4C88', 'A866A4', 'CF97CC'], (c) => c[2] > c[1] * 1.15); return o; }, flor: (s) => peca('flowers', { kind: s % 2 ? 'mixed' : 'daisy', count: 7, size: .85, seed: s }),
  samambaia: (s) => peca('fern', { size: 1.05, seed: s }, { desce: 2 }),
  ninfeia: (s) => peca('lily-pads', { size: 1, count: 3, blooms: s % 2 === 1, seed: s }),
  concha(s) { const v = new Voxels(); v.ellipsoid(0, 0, 0, 3, 2.6, 4, (x) => (x & 1 ? 'F1D9C6' : 'DE9E86')); if (s % 2) v.box(4, 0, 2, 7, 1, 5, 'F6EFE0'); return { v, s: P }; },
  cascalho(s) { const v = new Voxels(), r = seededRandom(s); for (let q = 0; q < 6; q++) { const x = Math.floor(r() * 14 - 7), z = Math.floor(r() * 14 - 7), l = 1 + Math.floor(r() * 3); v.box(x, 0, z, x + l + 1, l, z + l, ['8D8880', 'A09A90', '9A6450'][q % 3]); } return { v, s: P }; },
  lascaGelo: (s) => peca('ice-spikes', { height: .5, count: 5, seed: s }),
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
