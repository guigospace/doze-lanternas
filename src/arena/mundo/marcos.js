// marcos.js — os marcos, os prédios em ruína, a Coroa, os pedestais e as caixas em voxels. Medidas batem com marcos-dados.js.
// Cada marco é uma lista de partes { v, s, x, y, z, rot }: peças do world-creator (0,1 m) e formas próprias (0,2 m). montar() junta tudo numa geometria por nível de detalhe.
import * as THREE from 'three';
import { Voxels, darken, hash, noise, seededRandom } from 'guigo-voxel-engine';
import { defineTexture, hasTexture, textureSampler } from 'guigo-voxel-world-creator';
import { peca, folhagem } from './modelos.js';
import { malhar, metade } from './malhar.js';
import { PREDIOS } from './marcos-dados.js';
const G = .2, u = (m) => Math.round(m / G);
const tijolo = (a, b, c = a) => (x, y, z) => { const f = Math.floor(y / 2), t = hash(Math.floor((x + z + (f & 1) * 2) / 4), f, 0, 5); return t > .7 ? c : t > .32 ? a : b; };
/** Textura do pacote como cor por voxel. Paredes: u anda na horizontal, v sobe. */
const tx = (id, semente = 1) => { const a = textureSampler(id, semente); return (x, y, z) => a.sample(x, y, z); };
const blocos = (id, cores, rejunte, op = { width: 4, height: 2 }) => { if (!hasTexture(id)) defineTexture({ id, pattern: 'bricks', colors: cores.map((c) => '#' + c), accent: '#' + rejunte, options: op }); return id; };
/** Peça do pacote numa posição do marco. */
const poe = (asset, params, x = 0, z = 0, rot = 0, { y = 0, ...op } = {}) => ({ ...peca(asset, params, op), x, y, z, rot });
const pedraC = tijolo('9A968C', '86827A', 'ADA99E'), limpa = (v) => { for (const q of [...v.cells.values()]) if (q.y < -3) v.delete(q.x, q.y, q.z); };
export const MARCOS3D = {
  torre() {   // torre do pacote, deitada aos poucos para o lado +X
    const o = peca('wall-tower', { radius: 2.8, height: 13, style: 'ruined', shape: 'round', flag: false, doors: [] }, { fundo: 5 }), v = new Voxels(); for (const q of o.v.cells.values()) v.set(q.x + Math.round(q.y * .13), q.y, q.z, q.color, q.glow);
    return [{ v, s: o.s }, poe('ruined-wall', { length: 2.4, height: 1.1, seed: 3 }, -4.5, 3.6, .5, { fundo: 3 }), poe('rock', { size: 1.5, style: 'cluster', seed: 2 }, 4, -4, 0, { fundo: 3 }), poe('rock', { size: .8, style: 'mossy', seed: 4 }, -3.4, 5.2, 1, { fundo: 3 })];
  },
  arvoreGigante() {
    const v = new Voxels(), r = seededRandom(4), c = (x, y, z) => { const a = Math.floor(Math.atan2(z, x) * 7); return a & 1 ? '6B4E34' : noise(x, y, z, 5, 2) > .55 ? '8C6A47' : '7A5A3B'; };
    { const R = (y) => (y < 14 ? 16 - y * .42 : 10.4 - (y - 14) * .06); v.cylinder(0, 0, 0, 62, R, (x, y, z) => (Math.hypot(x, z) < R(y) - 2 ? '6B4E34' : c(x, y, z))); } for (let k = 0; k < 6; k++) { const a = .3 + k * 1.047; v.curve([[Math.cos(a) * 8, 12, Math.sin(a) * 8], [Math.cos(a) * 18, 5, Math.sin(a) * 18], [Math.cos(a) * 30, -2, Math.sin(a) * 30]], 4, 1.6, c); }
    for (let k = 0; k < 5; k++) { const a = k * 1.257, x = Math.cos(a) * 24, z = Math.sin(a) * 24; v.curve([[0, 46, 0], [x * .5, 56, z * .5], [x, 62 + r() * 10, z]], 4, 1.6, c); }
    const copa = peca('tree', { species: 'oak', height: 10.5, seed: 2, leaves: folhagem(['2F5F2C', '417C37', '569544'], '7FAE50') }, { k: 2, so: ['leaves'] }), p = [{ v, s: G }, { ...copa, y: -.6 }];
    p.push(poe('fern', { size: 1.5, seed: 2 }, 3.4, 4.4, 0, { desce: 2 }), poe('mushroom', { height: .5, count: 6, style: 'flat', seed: 3 }, -3.6, 3.3), poe('fern', { size: 1.2, seed: 5 }, -4.8, -2.6, 0, { desce: 2 })); return p;
  },
  ossada() {
    const v = new Voxels(), c = (x, y, z) => (noise(x, y, z, 3, 1) > .6 ? 'CFC1A2' : hash(x, y, z) > .8 ? 'DDD2B8' : 'EDE4CE');
    for (let k = 0; k < 6; k++) { const z = u(-5 + k * 2), h = 19 - Math.abs(k - 2.5) * 1.4; for (const l of [-1, 1]) if (!(k === 4 && l > 0)) v.curve([[0, h, z], [l * 9, h - 1, z], [l * 14, h * .55, z + 1], [l * 13, -3, z + 2]], 1.7, 1.1, c); else v.curve([[l * 13, -3, z], [l * 14, 6, z]], 1.3, .8, c); }
    for (let z = -34; z < 32; z++) { const h = 19 - Math.abs(z / 26) ** 2 * 5; v.cylinder(0, z, Math.round(h - 1), Math.round(h + (z % 5 < 2 ? 4 : 2)), 1.9, c); }
    v.ellipsoid(0, 5, 40, 6.5, 6, 8, c); v.box(-3, 0, 45, 3, 5, 54, c); for (const l of [-1, 1]) { v.ellipsoid(l * 5.6, 7, 43, 2, 2, 2.2, '2B2620'); v.curve([[l * 4, 10, 36], [l * 11, 14, 32], [l * 14, 10, 42]], 1.5, .5, c); } return [{ v, s: G }];
  },
  estufa() {
    const v = new Voxels(), f = '3F5B58', L = 18, C = 30, vidro = (k, y, z) => { const t = hash(Math.floor(k / 5), Math.floor(y / 5), Math.floor(z / 6), 3); return t > .62 ? (hash(k, y, z) > .1 ? 'BFE0DC' : null) : null; };
    const arco = (x) => Math.round(15 + Math.sqrt(Math.max(0, 1 - (x / L) ** 2)) * 9);
    for (let z = -C; z <= C; z++) { const nervura = z % 10 === 0; for (const l of [-L, L]) for (let y = 0; y < 15; y++) { const c = y < 3 ? pedraC : nervura || y === 14 ? f : vidro(z, y, l); if (c) v.set(l, y, z, c); } for (let x = -L; x <= L; x++) { const y = arco(x), c = nervura || x % 9 === 0 ? f : vidro(x, z, 1); if (c && !(z > 8 && z < 22 && x > 2 && !nervura)) v.set(x, y, z, c); if (c && Math.abs(x) > 14) v.set(x, y - 1, z, c); } }
    for (const z of [-C, C]) for (let x = -L; x <= L; x++) { if (Math.abs(x) < 6) continue; for (let y = 0; y < arco(x); y++) { const c = y < 3 ? pedraC : x % 6 === 0 || y === 14 ? f : vidro(x, y, z); if (c) v.set(x, y, z, c); } }
    v.box(-11, 0, -17, -6, 4, 18, (x, y, z) => (y === 3 && x > -11 && x < -7 && z > -17 && z < 17 ? '4A3826' : '8A6A48')); const p = [{ v, s: G }], H = { y: .8 };
    ['tropical', 0, 'flowering', 1, 'round', 0].forEach((e, k) => p.push(e ? (e === 1 ? poe('flowers', { kind: 'poppy', count: 9, size: 1, seed: 2 }, -1.7, -2.9 + k * 1.15, 0, H) : poe('bush', { size: 1.1, style: e, seed: 2 + k }, -1.7, -2.9 + k * 1.15, k, H)) : poe('fern', { size: 1.2, seed: 2 + k }, -1.7, -2.9 + k * 1.15, k, H)));
    p.push(poe('fern', { size: 1.4, seed: 7 }, 2.7, -4.9, 0, { desce: 2 }), poe('bush', { size: 1.5, style: 'tropical', seed: 5 }, 4.3, -6.2, 0, { fundo: 3 }), poe('plant-pot', { plant: 'bush', height: .9, seed: 2 }, 2.9, 4.9)); return p;
  },
  ponte() {   // arco de pedra do pacote (no eixo X) e os quatro marcos de luz
    const v = new Voxels(); for (const x of [-26, 25]) for (const z of [-9, 8]) { v.box(x, 4, z, x + 2, 17, z + 2, '5C5768'); v.box(x, 15, z, x + 2, 16, z + 2, 'FFC76A', true); v.box(x, 17, z, x + 2, 18, z + 2, '45414F'); }
    return [poe('bridge', { length: 17.5, width: 3.4, rise: 1.6, style: 'stone', supports: 3 }, 0, 0, Math.PI / 2), { v, s: G }, poe('reeds', { height: 1.3, width: 1.2, seed: 2 }, -6.6, 2.9, 0, { y: -.6 }), poe('rock', { size: 1.4, style: 'mossy', seed: 3 }, 7.4, -3, 0, { fundo: 4 })];
  },
  aqueduto() {
    const v = new Voxels(), pedra = blocos('aqueduto', ['B39A78', 'A08968', 'C6AE8B', 'BDA380'], '86704F', { width: 5, height: 3 }), c = tx(pedra), aro = 'D2BC98';
    for (const p of [-12, -6, 6, 12]) { const x = u(p); v.box(x - 4, -4, -5, x + 4, 32, 5, c); v.box(x - 5, -4, -6, x + 5, 3, 6, aro); v.box(x - 5, 29, -6, x + 5, 32, 6, aro); }
    const cai = (x, y) => Math.abs(x) < 15 + noise(x, y, 0, 3, 4) * 10; for (let x = -64; x < 64; x++) { const k = ((x + 60) % 30 + 30) % 30, dx = k > 15 ? 30 - k : k, vao = dx < 4 ? 0 : Math.sqrt(Math.max(0, 1 - ((15 - dx) / 11) ** 2)) * 9; for (let y = 32; y < 47; y++) { if (cai(x, y)) continue; const beira = y === 42 || y === 46, L = beira ? 6 : 5; for (let z = -L; z < L; z++) { if (y < 32 + vao || (y > 42 && z > -4 && z < 3)) continue; v.set(x, y, z, beira || y < 34 + vao && dx >= 4 ? aro : c(x, y, z)); } } }
    return [{ v, s: G }, poe('ruined-wall', { length: 2.4, height: 1.1, stone: pedra, seed: 2 }, 1.5, 3.4, .25, { fundo: 3 }), poe('ruined-wall', { length: 2.8, height: .7, stone: pedra, seed: 5 }, -1.2, -2.8, -.3, { fundo: 3 }), poe('broken-column', { height: .9, radius: .5, fallen: true, stone: pedra, seed: 3 }, -3.4, 4.6, .8, { fundo: 3 })];
  },
  torreSino() { return [poe('watchtower', { height: 12.5, width: 4.6, style: 'stone', roofTexture: 'slate_roof' }, 0, 0, 0, { fundo: 6 }), poe('barrel', { contents: 'closed', broken: true }, -3.2, 1.6, .6), poe('rock', { size: 1.2, style: 'cluster', seed: 2 }, -3, -2.6, 0, { fundo: 3 })]; },
  caverna({ cores = cinza, rocha = 'stone', cobre = null } = {}) {   // salão de rocha do pacote, com a boca alargada para 3 m
    const o = peca('cave-chamber', { width: 13, depth: 12, height: 4.6, rock: rocha, seed: 1 }, { fora: ['columns', 'floor'], fundo: 3 }), v = o.v, f = 1 / o.s, t = cobre ?? cores[3]; for (const q of [...v.cells.values()]) { const x = Math.abs(q.x + .5) / f; if (x < 1.7 && q.z > 2 * f && q.y / f < 3 - (x / 1.7) ** 2 * .9 + (hash(q.x, q.z >> 1) - .5) * .5) v.delete(q.x, q.y, q.z); }
    const topo = [...v.cells.values()].filter((q) => q.y > 1.4 * f && !v.has(q.x, q.y + 1, q.z) && !v.has(q.x, q.y + 6, q.z) && hash(q.x, q.y, q.z) < .82); const acima = new Map(); for (const q of v.cells.values()) { const k = q.x * 4096 + q.z; if (!(acima.get(k) > q.y)) acima.set(k, q.y); } for (const q of topo) if (acima.get(q.x * 4096 + q.z) === q.y) v.set(q.x, q.y, q.z, hash(q.x >> 1, q.y >> 1, q.z >> 1, 4) > .5 ? t : darken(t, .9));
    // veios de âmbar aceso nas paredes de dentro
    const p = [o]; [[-3.6, -2.2, 1.2], [3.1, -1.6, -1.2], [-2.2, -3.6, .3]].forEach(([x, z, r], k) => p.push(poe('crystal-cluster', { height: .55 + k * .12, count: 4, color: 'amber', seed: 2 + k }, x, z, r))); return p;
  },
  circulo({ musgo = '7C9468' } = {}) {   // nove pedras; uma tombou e duas ainda seguram a verga
    const p = [], pinta = (o) => { o.v.paint((x, y, z) => (noise(x, y, z, 5, 3) > .63 - (y < 5 ? .12 : 0) ? (hash(x >> 1, y >> 1, z >> 1) > .4 ? musgo : darken(musgo, .85)) : null)); return o; };
    for (let k = 0; k < 9; k++) { const a = k / 9 * 6.28318, x = Math.cos(a) * 6.4, z = Math.sin(a) * 6.4; p.push(pinta(k === 4 ? poe('standing-stone', { height: 3.4, style: 'fallen', seed: 2 }, x, z, .5, { fundo: 2 }) : k === 7 ? poe('standing-stone', { height: 3.8, style: 'trilithon', seed: 2 }, x, z, Math.PI / 2 - a, { fundo: 4 }) : poe('standing-stone', { height: [2.9, 2.5, 3.2][k % 3], seed: 1 + k % 3 }, x, z, Math.PI / 2 - a, { fundo: 4, k: 1.25 }))); }
    const v = new Voxels(), r = (x, z) => Math.floor(Math.hypot(x, z) / 2); v.cylinder(0, 0, -3, 2, 8, (x, y, z) => (r(x, z) & 1 ? '8E8D86' : 'A6A59C')); v.box(-3, 2, -2, 3, 3, 2, 'B9B8AE'); p.push({ v, s: G }); return p;
  },
  moinho() { return [poe('windmill', { height: 8.5, condition: 'ruined', door: 'closed', lit: 0, sailAngle: 32, seed: 1 }, 0, .75, 0, { fundo: 5, fora: ['floors', 'stairs'] }), poe('cart', { broken: true, load: 'hay', seed: 2 }, 4.9, 3.4, .7), poe('sack', { count: 3, seed: 2 }, -2.6, 3.9, .4)]; },
  balao() {
    const v = new Voxels(), pano = (x, y, z) => { const a = Math.floor((Math.atan2(z + 3, x + 8) + 3.2) * 2.2); return a & 1 ? 'C2432E' : hash(x >> 1, y >> 1, z >> 1) > .75 ? 'DCCFB2' : 'EFE4CB'; };
    v.ellipsoid(-10, 1, -5, 21, 11, 17, pano, false, (x, y, z) => (noise(x, y, z, 6, 2) - .45) * .75 + (Math.hypot(x, z - 2) < 9 && y < 11 ? 9 : 0)); for (const q of [...v.cells.values()]) if (q.y < 0) v.delete(q.x, q.y, q.z);
    v.box(-14, 0, -9, -13, 18, -8, '5B4128'); v.box(18, 0, -9, 26, 6, -1, (x, y, z) => (x === 18 || x === 25 || z === -9 || z === -2 || y === 0 ? ((x + y + z) & 1 ? '9A7444' : 'B78D58') : null)); v.box(17, 5, -10, 27, 6, 0, (x, y, z) => (x < 19 || x > 24 || z < -8 || z > -3 ? '7A5026' : null)); for (const [x, z] of [[18, -9], [18, -2], [25, -9]]) v.curve([[x, 6, z], [x - 9, 12, z - 1], [-2, 8, -4]], .4, .4, 'CDBB92'); return [{ v, s: G }, poe('campfire', { lit: false }, .6, 4.6), poe('crate', { size: .8, contents: 'cloth', seed: 2 }, 5.6, 1.2, .4), poe('barrel', { contents: 'water' }, 5.3, 2.3, .2), poe('sack', { count: 2, seed: 3 }, 2.2, 4.1, 1)];   // o acampamento de quem caiu
  },
  antena() {
    const v = new Voxels(), chapa = tx({ id: 'rusty_iron' }), f = (x, y, z) => (noise(x, y, z, 4, 3) > .55 ? '8F5238' : '6A7280'); const l = (y) => 9 - y * .1; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) v.line(a * 9, -2, b * 9, a * 2, 70, b * 2, .9, .7, f); for (let y = 0; y < 66; y += 11) { const p = l(y), q = l(y + 11); for (const [a, b, c, d] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) { v.line(a * p, y, b * p, c * q, y + 11, d * q, .35, .35, f); v.line(a * q, y + 11, b * q, c * q, y + 11, d * q, .4, .4, f); } }
    for (let x = -9; x <= 9; x++) for (let y = -9; y <= 9; y++) { const d = Math.hypot(x, y); if (d < 9.3 && hash(x >> 1, y >> 1, 1) > .12) v.set(x + 2, 50 + y, Math.round(8 - d * d * .05) - (y >> 2), d > 8 ? '8B92A0' : 'C4C9D0'); } v.line(0, 50, 2, 2, 50, 13, .5, .3, f); v.box(-1, 70, -1, 1, 74, 1, 'E0482E', true); v.box(-27, -2, -7, -17, 11, 6, (x, y, z) => (y === 10 ? '54503F' : z === 5 && x > -24 && x < -20 && y < 9 ? '2B2836' : chapa(x, y, z)));
    return [{ v, s: G }, poe('crate', { size: .9, contents: 'closed', seed: 2 }, -3.9, 2.1, .2), poe('barrel', { contents: 'closed' }, -2.8, 2.2, .5), poe('barrel', { contents: 'closed', broken: true }, -5.6, 2.3, 1.2)];
  },
};
const cinza = ['6B6E68', '7D8078', '8F9189', '5F7F48'];
/** O que cobre as pedras em cada bioma (sem isto, musgo). */
export const COBRE = { gelo: 'E4EDF3', deserto: 'CDB890' };
/** Rocha do salão da gruta em cada bioma. */
export const ROCHA_GRUTA = { gelo: 'ice', deserto: 'sandstone', ilhas: 'volcanic' };
export const CORES_GRUTA = { floresta: cinza, gelo: ['6FA6C4', '8CC0DA', 'A9D6E8', 'EEF4F8'], deserto: ['86402A', '9E4B2E', 'B65F38', 'CC8355'], ilhas: ['4E4D56', '5E5D66', '706F78', '4B9843'] };
/** Junta as partes de um marco numa geometria só. detalhe = tamanho mínimo do voxel em metros (0 = tudo no tamanho original). */
export function montar(partes, detalhe = 0) {
  const g = partes.map((p) => { let v = p.v, s = p.s; const n = p.niveis ??= []; for (let k = 0; s < detalhe * .9; k++, s *= 2) v = n[k] ??= metade(v); return [malhar(v, s), p]; }).filter(([a]) => a.attributes.position?.count), nv = g.reduce((s, [a]) => s + a.attributes.position.count, 0);
  const P = new Float32Array(nv * 3), Nn = new Float32Array(nv * 3), C = new Float32Array(nv * 3), I = [[], []]; let b = 0;
  for (const [a, { x = 0, y = 0, z = 0, rot = 0 }] of g) {
    const c = Math.cos(rot), s = Math.sin(rot), p = a.attributes.position, n = a.attributes.normal, k = a.attributes.color; for (let i = 0; i < p.count; i++) { const j = (b + i) * 3, X = p.getX(i), Z = p.getZ(i), nx = n.getX(i), nz = n.getZ(i); P[j] = X * c + Z * s + x; P[j + 1] = p.getY(i) + y; P[j + 2] = Z * c - X * s + z; Nn[j] = nx * c + nz * s; Nn[j + 1] = n.getY(i); Nn[j + 2] = nz * c - nx * s; C[j] = k.getX(i); C[j + 1] = k.getY(i); C[j + 2] = k.getZ(i); }
    const ix = a.index.array, gr = a.groups.length ? a.groups : [{ start: 0, count: ix.length, materialIndex: 0 }]; for (const q of gr) for (let i = q.start; i < q.start + q.count; i++) I[q.materialIndex || 0].push(ix[i] + b); b += p.count; a.dispose();
  }
  const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.BufferAttribute(P, 3)); r.setAttribute('normal', new THREE.BufferAttribute(Nn, 3)); r.setAttribute('color', new THREE.BufferAttribute(C, 3)); const t = new Uint32Array(I[0].length + I[1].length); t.set(I[0]); t.set(I[1], I[0].length); r.setIndex(new THREE.BufferAttribute(t, 1));
  r.addGroup(0, I[0].length, 0); if (I[1].length) r.addGroup(I[0].length, I[1].length, 1); r.computeBoundingSphere(); return r;
}
const ALVENARIA = [['predio_a', ['A06A52', '95604A', 'B0775E', '8C5A45'], '6F5546'], ['predio_b', ['8E8C88', '7F7D7A', '9C9A95', '88857E'], '66635E'], ['predio_c', ['B3A488', 'A6977B', 'C2B497', 'AC9D80'], '86785F']];
/** Prédio em ruína: cada trecho de PREDIOS vira parede com reboco descascado, janelas com verga e peitoril, e o topo quebrado rente à altura gravada. */
export function predio(k) {
  const v = new Voxels(), [id, cores, rej] = ALVENARIA[k], c = tx(blocos(id, cores, rej, { width: 3, height: 1 })), reb = '6E6A64', verga = ['C9BFA8', 'B9B7B1', '8F6A50'][k], reboco = ['D6C6A8', 'B9BDBB', 'D9CDB2'][k];
  v.box(-23, -8, -23, 23, 0, 23, (x, y, z) => (y < -1 ? '605D57' : hash(x >> 2, 0, z >> 2, k) > .84 ? null : (x >> 2) + (z >> 2) & 1 ? '8C8880' : '7D7972'));
  for (const [x, z, w, d, h] of PREDIOS[k]) {
    const x0 = u(x - w / 2), x1 = u(x + w / 2), z0 = u(z - d / 2), z1 = u(z + d / 2), H = u(h), deitado = w > d;
    for (let a = x0; a < x1; a++) for (let b = z0; b < z1; b++) {
      const t = deitado ? a : b, top = H - (hash(t >> 1, k, z0 + x0) > .6 ? 1 : 0), m = ((t % 11) + 11) % 11;
      for (let y = 0; y < top; y++) { const n = y % 13, jan = h > 2.2 && n > 4 && n < 10 && m > 3 && m < 8; if (jan) continue; const quina = h > 2.2 && ((n === 10 || n === 4) && m > 2 && m < 9); v.set(a, y, b, n === 12 ? reb : quina ? verga : noise(t, y, k * 9, 5, 7) > .6 && y > 1 ? reboco : y > top - 3 && hash(t, y, 5) > .55 ? '6F8A48' : c(a, y, b)); }
    }
    if (h > 3 && hash(z0, x0, 3) > .6) { const t = hash(x0, z0, 1), a = Math.floor(deitado ? x0 + 1 + (x1 - x0 - 2) * t : (x0 + x1) / 2), b = Math.floor(deitado ? (z0 + z1) / 2 : z0 + 1 + (z1 - z0 - 2) * t); let y = H; while (!v.has(a, y - 1, b)) y--; const e = hash(x0, z0, 2) > .5 ? 1 : -1; for (let q = 0; q < 3; q++) v.set(a, y + q, b, '7A4630'); v.set(a + (deitado ? e : 0), y + 2, b + (deitado ? 0 : e), '7A4630'); }   // ferro torto no alto
  }
  const p = [{ v, s: G }], E = [[-3.3, -3.4], [3.2, -3.3], [3.3, 3.2]][k]; p.push(poe('rock', { size: .7, style: 'cluster', stone: id, seed: 2 + k }, E[0], E[1], k), poe('grass-tuft', { height: .5, style: 'green', seed: 2 }, -E[0] * .9, E[1] * .8), poe('fern', { size: .9, seed: 3 }, E[0] * .7, -E[1] * .9, 0, { desce: 2 })); return p;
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
/** Caixas: 1 madeira, 2 metal índigo, 3 laca preta com filete aceso. 0,9 × 0,6 × 0,6 m. parte: 'corpo' (oco, sem tampa) | 'tampa' | null = fechada. */
export const DOBRADICA = [0, 8, -6];
export function caixa3D(q, parte = null) {
  const fica = (y) => !parte || (parte === 'tampa') === (y >= 8), v = new Voxels(), so = (...a) => { const [x0, y0, z0, x1, y1, z1, c, l] = a; v.box(x0, y0, z0, x1, y1, z1, (x, y) => (fica(y) ? c : null), l); }, [a, b, f] = [['9C7242', '83602F', '5C5248'], ['4A5578', '3D4766', 'A9B2C4'], ['2B2433', '231C2A', 'E8A33A']][q - 1];
  v.box(-9, 0, -6, 9, 12, 6, (x, y, z) => { if (!fica(y)) return null; if (parte && x > -9 && x < 8 && z > -6 && z < 5) { if (parte === 'tampa' ? y < 11 : y > 0) return null; if (y === 0) return '1E1814'; } const bx = x === -9 || x === 8, by = y === 0 || y === 11, bz = z === -6 || z === 5; if ((bx && by) || (bx && bz) || (by && bz)) return f; if (y === 8) return darken(b, .55); return ((x + 20) >> 2) & 1 ? a : b; });
  so(-2, 6, 6, 2, 10, 7, f); if (q === 3) { so(-9, 8, 6, 9, 9, 7, 'FFB84A', true); so(-1, 7, 7, 1, 9, 8, 'FF6A3C', true); } if (q === 2) for (const x of [-6, 5]) so(x, 0, 6, x + 1, 12, 7, f); return v;
}
