// miniaturas.js — um modelo voxel por distrito (o ofício em miniatura) e a lanterna do sorteio.
// Coordenadas: centro em 0, chão em y = 0, frente em +Z, raio ~22 voxels.
import * as THREE from 'three';
import { Voxels, mesh, mix, hash } from 'guigo-voxel-engine';
export const VOXEL_MINI = 0.05;
const xadrez = (a, b) => (x, y, z) => ((x + y + z) & 1 ? a : b);
const tijolo = (a, b) => (x, y, z) => (y % 3 === 0 || (x + z + (y % 6 < 3 ? 2 : 0)) % 5 === 0 ? b : a);
/** Casinha com telhado de duas águas ao longo de X. */
function casa(v, x, z, l, p, h, parede, telha, y0 = 0) {
  v.box(x, y0, z, x + l, y0 + h, z + p, (a, y, c) => (y === y0 + h - 1 || a === x || a === x + l - 1 ? mix(parede, '2A2018', .3) : parede));
  for (let i = 0; i <= p / 2; i++) v.box(x - 1, y0 + h + i, z - 1 + i, x + l + 1, y0 + h + i + 1, z + p + 1 - i, i % 2 ? telha : mix(telha, '2A2018', .2));
  v.box(x + (l >> 1) - 1, y0, z + p, x + (l >> 1) + 1, y0 + 4, z + p + 1, '3A2A22'); v.box(x + 1, y0 + 3, z + p, x + 3, y0 + 5, z + p + 1, 'FFC95E', true);
}
const roda = (r, dentes, cor, eixo) => { const v = new Voxels(); for (let x = -r - 3; x <= r + 2; x++) for (let y = -r - 3; y <= r + 2; y++) { const d = Math.hypot(x + .5, y + .5), a = Math.atan2(y + .5, x + .5), dente = Math.cos(a * dentes) > .1, raio = Math.abs(Math.sin(a * 3)) < .22; if ((d <= r && d > r - 3) || (d > r - .5 && d < r + 2 && dente) || d < 2.6 || (d < r && raio)) v.box(x, y, -1, x + 1, y + 1, 2, d < 2 ? eixo : d > r ? mix(cor, '2A2018', .2) : cor); } return v; };
const cavalo = (v, x, z, s, cor) => { v.box(x, 4, z, x + 9, 8, z + 4, cor); for (const [a, b] of [[0, 0], [0, 3], [8, 0], [8, 3]]) v.box(x + a, 0, z + b, x + a + 1, 4, z + b + 1, mix(cor, '2A2018', .4)); const f = s > 0 ? x + 8 : x - 1; v.box(f, 7, z + 1, f + 2, 12, z + 3, cor); v.box(s > 0 ? f + 1 : f - 2, 10, z + 1, s > 0 ? f + 4 : f + 1, 12, z + 3, cor); v.box(f, 9, z + 1, f + 1, 13, z + 3, '3A2A22'); const t = s > 0 ? x - 1 : x + 9; v.box(t, 4, z + 1, t + 1, 8, z + 3, '3A2A22'); };
const cogu = (v, x, z, h, r, cor) => { v.cylinder(x, z, 0, h, Math.max(1, r * .28), 'CBB9E8'); v.ellipsoid(x, h, z, r, r * .6, r, (a, y) => (y < h ? null : hash(a, y, x, 4) > .86 ? 'E6FFF4' : cor), true); };

const M = {
  // Auréola: anéis de marfim em degraus e, no alto, um halo de luz suspenso.
  0(v) {
    [[20, 0, 3], [16, 3, 6], [11, 6, 10], [7, 10, 17], [4, 17, 27]].forEach(([r, a, b], i) => v.cylinder(0, 0, a, b, r, (x, y, z) => (y === b - 1 ? 'F4E4C4' : i > 2 && y % 3 === 1 && (x + z) % 3 === 0 ? 'FFC95E' : i % 2 ? 'E2CB9D' : 'D9BE94')));
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, x = Math.round(Math.cos(a) * 17.5), z = Math.round(Math.sin(a) * 17.5); v.box(x, 3, z, x + 1, 7, z + 1, 'D8432B'); v.set(x, 7, z, 'FFC95E', true); }
    v.cylinder(0, 0, 27, 32, (y) => (32 - y) * .7, 'D8432B');
    const h = new Voxels(); for (let x = -12; x < 12; x++) for (let z = -12; z < 12; z++) { const d = Math.hypot(x + .5, z + .5); if (d < 11 && d > 8.6) h.set(x, 0, z, Math.floor(Math.atan2(z, x) * 4) % 2 ? 'FFD98A' : 'F0A63A', true); } return [{ v: h, pos: [0, 30, 0], eixo: 'y', vel: .3 }];
  },
  // Fornos de cúpula acesos e lâminas de vidro cravadas na areia
  1(v) {
    for (const [x, z, r] of [[-9, -4, 9], [10, -8, 6]]) { v.ellipsoid(x, 0, z, r, r * 1.15, r, (a, y, c) => (y < 0 ? null : tijolo('B5653A', '8A4528')(a, y, c))); const t = Math.round(r * .9); v.box(x - 2, t, z - 2, x + 2, t + 9, z + 2, tijolo('9A5230', '6E3820')); v.box(x - 1, t + 9, z - 1, x + 1, t + 10, z + 1, 'FF7A1E', true); v.box(x - 3, 0, z + r - 2, x + 3, 5, z + r + 1, '3A2018'); v.box(x - 2, 0, z + r, x + 2, 4, z + r + 2, (a, y) => (y < 2 ? 'FFF2A6' : 'FF9A2E'), true); }
    for (const [x, z, h, i] of [[8, 9, 17, 2], [13, 5, 12, 3], [3, 13, 10, -2], [15, 12, 8, 3]]) for (let y = 0; y < h; y++) { const w = Math.max(1, Math.round((1 - y / h) * 3)), dx = Math.round(y / h * i); v.box(x + dx, y, z, x + dx + w, y + 1, z + 2, y % 4 === 3 ? 'C8F4F2' : '4FB3BF', y > h - 3); }
    for (let i = 0; i < 4; i++) { const x = -17 + i * 5, c = ['4FB3BF', 'F0A63A', '7FD0A8', 'D8432B'][i]; v.box(x, 0, 13, x + 3, 5, 16, c); v.box(x + 1, 5, 14, x + 2, 8, 15, c); }
  },
  // Casco em construção, com cavernas à mostra, e guindaste
  2(v) {
    for (let x = -19; x <= 15; x++) { const t = Math.max(0, (x - 4) / 12), w = Math.max(1, 7 * (1 - t * t)), alto = 11 + Math.round(t * 5); for (let y = 0; y < alto; y++) { const k = Math.round(w * Math.sqrt(Math.min(1, (y + 1) / 8))); if (x > -7 || x % 4 === 0) { const c = y > alto - 3 ? 'E07A3A' : y < 4 ? '6E3328' : '8C4B3A'; v.box(x, y + 3, -k, x + 1, y + 4, -k + 1, c); v.box(x, y + 3, k, x + 1, y + 4, k + 1, c); if (y === 0) v.box(x, 3, -k, x + 1, 4, k + 1, '5A2A20'); } } }
    v.box(-7, 11, -5, 6, 12, 6, 'A8743E'); for (let x = -18; x < 16; x += 6) v.box(x, 0, -8, x + 2, 3, 9, '6B4423');
    v.box(-15, 0, -14, -11, 28, -10, (x, y) => (y % 4 < 1 || x === -15 || x === -12 ? '5A6672' : null)); v.box(-20, 28, -14, 12, 30, -10, (x, y) => (x % 4 === 0 || y === 29 ? 'E07A3A' : '8C4B3A')); v.box(8, 18, -12, 9, 28, -11, '2A2A30'); v.box(6, 15, -13, 11, 18, -10, '7D8691');
    v.cylinder(17, -13, 0, 19, 3, tijolo('7A4A3E', '53302A')); v.cylinder(17, -13, 19, 20, 2, 'FF7A1E', true);
  },
  // Torre de vigia num penhasco; a ave circula solta
  3(v) {
    v.ellipsoid(0, 0, 0, 17, 15, 14, (x, y, z) => (y < 0 ? null : mix('4E5A72', '9AA6B8', hash(x, y >> 1, z, 3) * .5 + y / 30)), false, (x, y, z) => (hash(x >> 2, y >> 2, z >> 2, 5) - .5) * .35);
    v.box(-5, 10, -5, 5, 30, 5, tijolo('A9AFBC', '7C8596')); v.box(-7, 30, -7, 7, 32, 7, '6B4423'); for (const [x, z] of [[-6, -6], [5, -6], [-6, 5], [5, 5]]) v.box(x, 32, z, x + 1, 38, z + 1, '6B4423'); for (let i = 0; i < 7; i++) v.box(-8 + i, 38 + i, -8 + i, 8 - i, 39 + i, 8 - i, i % 2 ? 'C8553D' : 'A8432E');
    v.box(-1, 20, 5, 1, 24, 6, 'FFC95E', true); v.box(7, 31, -1, 14, 32, 0, '6B4423'); v.box(-16, 0, 11, -15, 18, 12, '6B4423'); v.box(-15, 11, 11, -8, 18, 12, (x, y) => (y === 14 ? 'E9E4D4' : 'C8553D'));
    const a = new Voxels(); a.box(-1, 0, -4, 1, 2, 4, '6B4A2E'); a.box(-1, 1, 4, 1, 3, 6, 'E9E4D4'); a.set(0, 1, 6, 'F0A63A'); for (let i = 1; i < 10; i++) { const y = i > 5 ? 2 : 1; a.box(i, y, -2 + (i >> 2), i + 1, y + 1, 3 - (i >> 2), i > 7 ? '2A2018' : '8A6238'); a.box(-i - 1, y, -2 + (i >> 2), -i, y + 1, 3 - (i >> 2), i > 7 ? '2A2018' : '8A6238'); } a.box(-2, 0, -8, 2, 1, -4, 'C8A070');
    return [{ v: a, orbita: 19, alto: 44, vel: .55 }];
  },
  // Corais, concha com pérola e bote de mergulho com sino
  4(v) {
    const galho = (x, z, h, c) => { v.line(x, 0, z, x, h * .6, z, 1.2, 1, c); for (const s of [-1, 1]) { v.line(x, h * .35, z, x + s * h * .35, h * .75, z, 1, .6, c); v.line(x + s * h * .35, h * .75, z, x + s * h * .3, h, z + s, .7, .3, c); } v.line(x, h * .6, z, x, h, z - 1, .9, .3, c); };
    galho(-14, -7, 20, 'F0866A'); galho(-6, -12, 14, 'E0607A'); galho(16, -11, 15, 'F0A63A'); galho(17, 9, 9, 'E0607A');
    v.ellipsoid(-10, 2, 8, 8, 2.5, 6, (x) => (x % 3 ? 'F5EBD3' : 'D9BFA4')); for (let i = 0; i < 9; i++) v.box(-17 + (i >> 2), 3 + i, 3 - (i >> 1), -3 - (i >> 2), 4 + i, 4 - (i >> 1), (x) => (x % 3 ? 'F5EBD3' : 'E8A090')); v.ellipsoid(-10, 6, 8, 3, 3, 3, 'FFFFFF', true);
    for (let y = 0; y < 4; y++) v.box(-1 - y, 2 + y, 5 - (y >> 1), 14 + y, 3 + y, 11 + (y >> 1), y === 3 ? 'F5EBD3' : '2E8C9A'); v.box(-1, 5, 6, 14, 6, 10, 'A8743E'); v.box(5, 5, 7, 6, 24, 8, '6B4423'); v.box(6, 12, 7, 13, 23, 8, (x, y) => (x - 6 < (23 - y) * .7 ? (y % 5 === 0 ? 'F0866A' : 'F5EBD3') : null)); v.cylinder(0, 8, 6, 11, 2.6, 'B08D3C');
  },
  // Torre do relógio e engrenagens que giram de verdade
  5(v) {
    v.box(-7, 0, -8, 7, 30, 4, (x, y, z) => ((x === -7 || x === 6) && y % 3 ? '5B4A78' : y % 10 === 0 ? 'B08D3C' : 'D9C9A3')); for (let i = 0; i < 8; i++) v.box(-8 + i, 30 + i, -9 + i, 8 - i, 31 + i, 5 - i, i % 2 ? '5B4A78' : '493A63'); v.box(-1, 38, -3, 1, 43, -1, 'F0A63A');
    for (let x = -6; x < 6; x++) for (let y = -6; y < 6; y++) { const d = Math.hypot(x + .5, y + .5); if (d < 6) v.set(x, 22 + y, 4, d > 5 ? 'B08D3C' : 'FFF2CF', d <= 5); } v.box(0, 22, 5, 1, 27, 6, '2A2018'); v.box(0, 22, 5, 4, 23, 6, '2A2018');
    casa(v, -20, -2, 10, 9, 8, 'D9C9A3', '5B4A78'); casa(v, 10, -8, 10, 9, 10, 'CDBB92', '493A63'); v.box(10, 0, 9, 14, 7, 11, '493A63');
    return [{ v: roda(8, 10, 'B08D3C', 'D8432B'), pos: [12, 10, 12], eixo: 'z', vel: .7 }, { v: roda(5, 7, '9AA0B5', 'D8432B'), pos: [-1, 8, 12], eixo: 'z', vel: -1.05 }];
  },
  // Palafitas, covos de vime e taboas
  6(v) {
    v.cylinder(0, 0, 0, 1, 21, (x, y, z) => (hash(x >> 1, 0, z >> 1, 2) > .5 ? '3C5A50' : '466A5C'));
    for (const [x, z, h] of [[-13, -9, 9], [4, -12, 12]]) { for (const [a, b] of [[0, 0], [10, 0], [0, 8], [10, 8]]) v.box(x + a, 0, z + b, x + a + 1, h, z + b + 1, '4A3524'); v.box(x - 1, h - 1, z - 1, x + 12, h, z + 12, '6B4F34'); casa(v, x, z, 11, 8, 6, '7A6246', '5B6B3A', h); }
    v.line(-2, 8, -4, 4, 11, -6, .6, .6, '6B4F34');
    for (const [x, z] of [[-13, 9], [-2, 12], [9, 8]]) for (let i = 0; i < 9; i++) for (let a = 0; a < 14; a++) { const r = 3.2 - Math.abs(i - 3) * .35, t = a / 14 * 6.3; if (i % 3 === 0 || a % 2) v.set(Math.round(x + i), Math.round(3.5 + Math.sin(t) * r), Math.round(z + Math.cos(t) * r), i % 3 === 0 ? '8A6238' : 'C9A060'); }
    for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 15 + hash(i) * 5, x = Math.round(Math.cos(a) * r), z = Math.round(Math.sin(a) * r), h = 6 + Math.floor(hash(i, 1) * 8); v.box(x, 0, z, x + 1, h, z + 1, '7F9A4A'); if (i % 2) v.box(x, h, z, x + 1, h + 3, z + 1, '6B4423'); }
    v.box(16, 1, 0, 17, 13, 1, '4A3524'); v.box(15, 11, 1, 18, 15, 4, 'B9A0E0', true);
  },
  // Alambique de cobre, estufa e canteiros
  7(v) {
    v.box(-20, 0, -14, -2, 9, -3, (x, y, z) => (x % 5 === 0 || y === 0 || y === 8 ? 'F3EFD9' : 'A8D8C4')); for (let i = 0; i < 6; i++) v.box(-20, 9 + i, -14 + i, -2, 10 + i, -3 - i, (x) => (x % 5 === 0 || i === 5 ? 'F3EFD9' : '8CCAB4'));
    v.cylinder(8, -7, 0, 3, 6, '6A6058'); v.cylinder(8, -7, 1, 2, 6.4, 'FF7A1E', true); v.ellipsoid(8, 10, -7, 7, 7.5, 7, (x, y) => (y % 6 === 0 ? '8E4A24' : 'C8743A')); v.cylinder(8, -7, 16, 21, 2.2, 'D98A4A'); v.curve([[8, 21, -7], [13, 23, -5], [17, 17, -2], [17, 8, 0]], 1.2, .8, 'D98A4A'); v.cylinder(17, 0, 0, 7, 2.8, (x, y) => (y < 5 ? '7FD0A8' : 'E8F6EC')); 
    ['D77FA1', 'F0A63A', '8A6AD0', 'F3EFD9', 'D8432B'].forEach((c, i) => { const x = -20 + i * 8; v.box(x, 0, 4, x + 6, 2, 19, '6B4A30'); for (let z = 5; z < 18; z += 2) for (let a = 1; a < 6; a += 2) { const h = 3 + Math.floor(hash(x + a, z) * 3); v.box(x + a, 2, z, x + a + 1, h, z + 1, '5A8A3E'); v.set(x + a, h, z, c); v.set(x + a, h + 1, z, c); } });
  },
  // Torres-tear ligadas por cordas, com panos estendidos
  8(v) {
    const torre = (x, z, h, c) => { v.box(x, 0, z, x + 8, h, z + 8, (a, y, b) => ((a === x || a === x + 7) && (b === z || b === z + 7) ? '5A3A22' : y % 9 === 0 ? 'C9A878' : 'F2D8A7')); for (let y = 5; y < h - 3; y += 9) v.box(x + 3, y, z + 8, x + 5, y + 3, z + 9, 'FFC95E', true); for (let i = 0; i < 5; i++) v.box(x - 1 + i, h + i, z - 1 + i, x + 9 - i, h + i + 1, z + 9 - i, c); };
    torre(-20, -8, 34, '3E5C8A'); torre(12, -10, 40, 'B8405E'); torre(-3, -19, 26, '3E5C8A');
    const varal = (x0, y0, x1, y1, z, cs) => { for (let x = x0; x < x1; x++) { const t = (x - x0) / (x1 - x0), y = Math.round(y0 + (y1 - y0) * t - Math.sin(t * Math.PI) * 4); v.set(x, y, z, '3A2A22'); const i = Math.floor(t * cs.length * 1.0001), l = t * cs.length % 1; if (l > .15 && l < .85) v.box(x, y - 8 - (i % 2) * 4, z, x + 1, y, z + 1, (a, b) => ((y - b) % 4 === 0 ? 'F2D8A7' : cs[i])); } };
    varal(-12, 31, 12, 36, 0, ['B8405E', 'F0A63A', '3E5C8A', 'D8432B']); varal(-12, 17, 12, 20, 2, ['3D8F7C', 'F2D8A7', 'B8405E']);
    v.box(-9, 0, 9, -8, 12, 10, '6B4423'); v.box(8, 0, 9, 9, 12, 10, '6B4423'); v.box(-9, 11, 9, 9, 12, 10, '6B4423'); for (let x = -7; x < 8; x++) v.box(x, 2, 9, x + 1, 11, 10, (a, y) => (y < 7 ? ((a + y) % 4 < 2 ? 'B8405E' : 'F0A63A') : a % 2 ? 'F2D8A7' : null));
  },
  // Terraços de grão, colmeias de palha e moinho
  9(v) {
    [[21, 0, 3], [16, 3, 6], [11, 6, 9]].forEach(([r, a, b]) => { v.cylinder(0, 0, a, b, r, (x, y) => (y === b - 1 ? '6A8C3C' : '9A7A52')); for (let x = -r; x < r; x++) for (let z = -r; z < r; z++) { const d = Math.hypot(x + .5, z + .5); if (d < r - 1 && d > r - 5 && (x + z) % 2 === 0) v.box(x, b, z, x + 1, b + 2 + Math.floor(hash(x, z, 1) * 2), z + 1, hash(x, z) > .5 ? 'D9A83A' : 'F2CC62'); } });
    v.cylinder(0, -2, 9, 27, (y) => 6 - (y - 9) * .12, (x, y) => (y % 6 === 0 ? 'E2CB9D' : 'FBEBB8')); v.cylinder(0, -2, 27, 33, (y) => (33 - y) * .9, 'A8432E'); v.box(-1, 9, 3, 2, 14, 5, '6B4423');
    for (const [x, z] of [[-9, 14], [-3, 17], [4, 17], [10, 14]]) { v.ellipsoid(x, 3, z, 2.6, 4.5, 2.6, (a, y) => (y < 3 ? null : y % 2 ? 'E0B050' : 'B98030')); v.set(x, 4, z + 2, '2A2018'); }
    const p = new Voxels(); p.box(-1, -1, 0, 1, 1, 2, '6B4423'); for (let i = 2; i < 14; i++) for (const [a, b, c, d] of [[1, 0, 0, 1], [-1, 0, 0, -1], [0, 1, -1, 0], [0, -1, 1, 0]]) { p.set(a * i, b * i, 0, '6B4423'); if (i > 3) for (let k = 1; k < 4; k++) p.set(a * i + c * k, b * i + d * k, 0, k === 3 || i % 4 === 0 ? 'D9A83A' : 'FBEBB8'); }
    return [{ v: p, pos: [0, 24, 5], eixo: 'z', vel: .5 }];
  },
  // Tendas redondas, cavalos e feixe de lanças longas
  10(v) {
    for (const [x, z, r, c] of [[-10, -8, 9, '4F7A5B'], [9, -11, 7, 'A8743E']]) { v.cylinder(x, z, 0, 7, r, (a, y) => (y === 5 ? c : y === 4 && a % 2 ? c : 'E8D9A8')); v.cylinder(x, z, 7, 13, (y) => (13 - y) * r / 6, (a, y) => (y % 3 === 0 ? c : 'D4BF88')); v.box(x - 2, 0, z + r - 1, x + 2, 5, z + r + 1, 'D8432B'); }
    cavalo(v, -14, 10, 1, '8A5A34'); cavalo(v, 5, 13, -1, '5A3A22'); cavalo(v, 9, 4, 1, 'D9C9A3');
    [[-20, 2], [-2, 2], [19, -1]].forEach(([x, z], i) => { v.box(x, 0, z, x + 1, 26, z + 1, '6B4423'); v.box(x - 1, 26, z, x + 2, 28, z + 1, 'C9D2DA'); v.box(x, 28, z, x + 1, 31, z + 1, 'C9D2DA'); v.box(x + 1, 19, z, x + 6, 24, z + 1, (a, y) => (a - x + Math.abs(y - 21) > 6 ? null : i % 2 ? 'D8432B' : 'F0A63A')); });
  },
  // Blocos de gelo serrados, serra grande e arco de costelas
  11(v) {
    const gelo = (x, y, z, a, b, c) => v.box(x, y, z, x + a, y + b, z + c, (i, j, k) => (j === y + b - 1 ? 'F2F7FA' : i === x || k === z + c - 1 ? 'A8D0E8' : '8FB8D4'));
    gelo(-19, 0, -9, 9, 7, 9); gelo(-9, 0, -9, 9, 7, 9); gelo(-15, 7, -8, 9, 7, 8); gelo(3, 0, -4, 7, 6, 7); gelo(-18, 0, 4, 7, 5, 6);
    for (const z of [-14, -9, -4]) for (let i = 0; i <= 20; i++) { const a = i / 20 * Math.PI, x = Math.round(13 - Math.cos(a) * 8), y = Math.round(Math.sin(a) * 24); v.box(x, y, z, x + 2, y + 2, z + 2, 'EFE8D4'); }
    for (let x = -8; x < 13; x++) v.box(x, 7 - (x % 3 === 0 ? 1 : 0), 12, x + 1, 11, 13, '9AA6B4'); v.box(-11, 6, 11, -8, 13, 14, 'D8432B'); v.box(13, 6, 11, 16, 13, 14, 'D8432B'); v.box(-3, 0, 11, 0, 7, 14, '6B4423'); v.box(6, 0, 11, 9, 7, 14, '6B4423');
    for (const x of [14, 20]) v.box(x, 0, 2, x + 1, 1, 14, '6B4423'); v.box(13, 1, 3, 22, 3, 12, '8A5A34'); gelo(14, 3, 4, 6, 5, 6);
  },
  // Boca de caverna com fungos que brilham
  12(v) {
    v.ellipsoid(0, 0, -5, 20, 23, 15, (x, y, z) => (y < 0 ? null : mix('2E2748', '5E5088', hash(x, y >> 1, z, 8) * .5 + y / 50)), false, (x, y, z) => (hash(x >> 2, y >> 2, z >> 2, 6) - .5) * .25);
    for (let x = -9; x < 9; x++) for (let y = 0; y < 13; y++) for (let z = 0; z < 14; z++) if ((x / 9) ** 2 + (y / 13) ** 2 < 1) { v.delete(x, y, z); if (z === 0) v.set(x, y, 0, '0E0B1C'); }
    for (const x of [-6, -2, 3, 6]) v.box(x, 9 - (x & 1), 5, x + 1, 13, 6, '5E5088');
    cogu(v, -13, 13, 11, 5.5, '58D6B0'); cogu(v, 1, 5, 6, 3.6, '7FF0CE'); cogu(v, 13, 13, 8, 4.5, '58D6B0'); cogu(v, -5, 17, 4, 2.6, 'B98AF0'); cogu(v, 7, 18, 5, 3, '58D6B0'); cogu(v, -5, 7, 4, 2.4, 'B98AF0'); cogu(v, 18, 4, 5, 3, 'B98AF0');
  },
};
const cache = new Map();
/** Grupo com a miniatura do distrito (0 = capital). userData.animar(t) mexe as partes soltas. */
export function miniatura(id) {
  if (!cache.has(id)) { const v = new Voxels(), partes = M[id](v) || []; cache.set(id, { g: mesh(v, { size: VOXEL_MINI, origin: 'none' }), partes: partes.map((p) => ({ ...p, m: mesh(p.v, { size: VOXEL_MINI, origin: 'none' }) })) }); }
  const c = cache.get(id), grupo = new THREE.Group(); grupo.add(c.g.clone());
  const soltas = c.partes.map((p) => { const m = p.m.clone(); if (p.pos) m.position.fromArray(p.pos).multiplyScalar(VOXEL_MINI); grupo.add(m); return { ...p, m }; });
  grupo.userData.animar = (t) => { for (const p of soltas) { if (p.orbita) { const a = t * p.vel; p.m.position.set(Math.cos(a) * p.orbita, p.alto + Math.sin(t * .9) * 2, Math.sin(a) * p.orbita).multiplyScalar(VOXEL_MINI); p.m.rotation.set(0, -a, 0); p.m.rotateZ(.35); } else p.m.rotation[p.eixo] = t * p.vel; } };
  return grupo;
}
/** Lanterna de papel. userData.chama(0..1) acende. */
export function lanterna(tam = VOXEL_MINI) {
  const v = new Voxels(), g = new THREE.Group(); v.box(-3, 0, -3, 3, 1, 3, '3A2A22'); v.box(-2, 13, -2, 2, 14, 2, '3A2A22'); v.box(0, 14, 0, 1, 17, 1, '3A2A22');
  const papel = new Voxels(); papel.ellipsoid(0, 7, 0, 5.4, 6.5, 5.4, (x, y) => (y < 1 || y > 12 ? null : y % 3 === 0 ? 'B85A20' : 'FFFFFF'));
  const corpo = mesh(papel, { size: tam, origin: 'none' }); corpo.castShadow = false; const mat = corpo.material = new THREE.MeshBasicMaterial({ vertexColors: true });
  g.add(mesh(v, { size: tam, origin: 'none' }), corpo); const luz = new THREE.PointLight(0xffa040, 0, 9, 1.6); luz.position.y = 7 * tam; g.add(luz);
  const a = new THREE.Color(0x5a4a40), b = new THREE.Color(0xffb84a); g.userData.luz = luz; g.userData.chama = (k, forca = 8) => { mat.color.lerpColors(a, b, k); luz.intensity = k * forca; }; g.userData.chama(0); g.userData.livrar = () => { mat.dispose(); corpo.geometry.dispose(); };
  return g;
}
