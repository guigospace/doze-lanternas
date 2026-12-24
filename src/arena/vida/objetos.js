// objetos.js — modelos voxel dos módulos de vida: fogueira, abrigo, saco, armadilhas, lanterna-balão e fendas.
import { Voxels, PIXEL, mix, hash, seededRandom } from 'guigo-voxel-engine';
import { defineObject } from 'guigo-voxel-engine/objects';
const M = ['6B4423', '8A5A30', 'A0703A'], P = ['5E636B', '7C828A', '9AA0A6'];
const lenha = (x, y, z) => M[Math.floor(hash(x >> 1, y, z >> 1, 3) * 3)];
const F = {
  fogueira() { const v = new Voxels(); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; v.ellipsoid(Math.cos(a) * 13, 1, Math.sin(a) * 13, 4, 3.4, 4, (x, y, z) => P[Math.floor(hash(x, y, z, i) * 3)]); } for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 + .3; v.line(Math.cos(a) * 9, 1, Math.sin(a) * 9, 0, 13, 0, 1.8, 1.3, lenha); } v.cylinder(0, 0, 0, 1, 9, '2A2422'); return { voxels: v, size: PIXEL }; },
  abrigo() { // água de um lado só: encosto de galhos e palha, aberto na frente (+Z)
    const v = new Voxels(); for (const x of [-22, 22]) { v.line(x, 0, 14, x, 30, 14, 1.6, 1.3, lenha); v.line(x, 30, 14, x, 0, -24, 1.4, 1.4, lenha); } v.line(-25, 30, 14, 25, 30, 14, 1.5, 1.5, lenha);
    for (let k = 0; k <= 39; k++) { const y = 31 - k * .78, z = 15 - k; for (let x = -24; x <= 24; x++) { const h = hash(x, k >> 2, 1, 5); v.set(x, Math.round(y + 1 + (h > .7 ? 1 : 0)), z, mix(k % 6 < 1 ? '5C5A2E' : '8A7F42', '4E5A2C', h * .8)); if (k % 2) v.set(x, Math.round(y), z, '5C4A26'); } }
    v.box(-18, 0, -16, 18, 2, 10, (x, y, z) => mix('9C8A4A', '6E6532', hash(x, y, z, 9))); return { voxels: v, size: 1.6 * PIXEL }; },
  saco() { const v = new Voxels(); v.ellipsoid(0, 6, 0, 8, 7, 7, (x, y, z) => mix('9A7B4C', '6E5433', hash(x, y, z, 2) * .6 + (y < 4 ? .3 : 0))); v.cylinder(0, 0, 12, 14, 3, 'D8432B'); v.cylinder(0, 0, 14, 17, 4, '9A7B4C'); return { voxels: v, size: PIXEL }; },
  laco() { const v = new Voxels(); for (let i = 0; i < 44; i++) { const a = i / 44 * 6.283; v.set(Math.round(Math.cos(a) * 12), 0, Math.round(Math.sin(a) * 12), i % 3 ? 'C2A66B' : '8A7040'); } v.line(12, 0, 0, 22, 1, 3, .8, .8, 'C2A66B'); v.box(21, 0, 2, 24, 7, 5, lenha); return { voxels: v, size: PIXEL }; },
  estrepe() { const v = new Voxels(), r = seededRandom(4); v.cylinder(0, 0, 0, 1, 14, '3A2E22'); for (let i = 0; i < 11; i++) { const a = r() * 6.283, d = r() * 10, x = Math.cos(a) * d, z = Math.sin(a) * d; v.line(x, 0, z, x + r() * 3 - 1.5, 9 + r() * 4, z + r() * 3 - 1.5, 1.3, .4, (a1, y) => (y > 8 ? 'E8D9A8' : M[1])); } return { voxels: v, size: PIXEL }; },
  lanterna({ cor = 'D8432B' } = {}) { // balão de papel facetado com cesto
    const v = new Voxels(); v.ellipsoid(0, 30, 0, 15, 17, 15, (x, y, z) => { const g = Math.floor((Math.atan2(z, x) + Math.PI) / 6.2832 * 10); return Math.abs(y - 30) < 2 ? cor : mix(g % 2 ? 'F4E4C4' : 'F0A63A', cor, y > 41 ? .8 : .12); }, true); v.cylinder(0, 0, 11, 14, 6, 'B9741B'); for (const [x, z] of [[-5, -5], [5, -5], [-5, 5], [5, 5]]) v.line(x, 4, z, x, 13, z, .6, .6, '6B4423'); v.box(-6, 0, -6, 7, 5, 7, (x, y, z) => ((x + y + z) % 2 ? 'A0703A' : '6B4423')); return { voxels: v, size: 1.4 * PIXEL }; },
  bolhas() { const v = new Voxels(); for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283; v.set(Math.round(Math.cos(a) * 11), 0, Math.round(Math.sin(a) * 11), 'E9F6FA', true); if (i % 2) v.set(Math.round(Math.cos(a) * 5), 0, Math.round(Math.sin(a) * 5), 'BFE3EE', true); } return { voxels: v, size: PIXEL * 1.6 }; },
  estilhaco() { const v = new Voxels(); v.line(0, 0, 0, 0, 22, 0, .5, 3, (x, y) => (y > 14 ? 'BFE3EE' : 'F4FBFF'), true); return { voxels: v, size: PIXEL * 1.5 }; },
};
const D = Object.fromEntries(Object.entries(F).map(([n, f]) => [n, defineObject(f)]));
export function objeto(nome, o = {}) { const m = D[nome].create(o); m.castShadow = true; m.receiveShadow = true; return m; }
