// cidade.js — Auréola: tudo tem aro. Prédios em taça, em argola, em arco e em parafuso, praça, passarela, mirante e teatro.
import * as THREE from 'three';
import { Voxels, mesh, mix, darken, hash } from 'guigo-voxel-engine';
import { sorteador } from '../../core/util.js';
import { Mundo } from '../../core/mundo.js';
const JAN = ['FFD98A', 'FFB45A', 'F4A0C8', '9FE8E0'];
const janela = (x, y, z, s) => hash(x, y, z, s) > .52;
const aro = (V, r, y, e, c, g, cx = 0, cz = 0) => { for (let x = -r - 1; x <= r; x++) for (let z = -r - 1; z <= r; z++) { const d = Math.hypot(x + .5, z + .5); if (d <= r && d > r - e) V.set(cx + x, y, cz + z, c, g); } };
// voxel de 80 cm
const PREDIOS = [
  (V, s) => { const H = 26 + s * 5; for (let y = 0; y < H; y++) { const t = y / H, r = 3.2 + Math.max(0, t - .45) ** 2 * 26; for (let x = -13; x <= 13; x++) for (let z = -13; z <= 13; z++) { const d = Math.hypot(x, z); if (d <= r && d > r - 2) { const j = y % 3 === 1 && (x + z) % 2 === 0 && janela(x, y, z, s); V.set(x, y, z, j ? JAN[s % 4] : y % 3 === 2 ? '5A4A8A' : '3A3166', j); } } } aro(V, 12, H, 1.6, 'FFC46A', true); aro(V, 10, H - 1, 10, '2A2350', false); },
  (V, s) => { V.box(-1, 0, -1, 2, 40, 2, '6A5AA0'); for (let i = 0; i < 6; i++) { const y = 4 + i * 6, r = 9 - i, cx = i % 2 ? 2 : -2; for (let k = 0; k < 4; k++) aro(V, r, y + k, 2.4, k === 1 ? (i % 2 ? 'E9517A' : 'FFC46A') : '4A2F5E', k === 1, cx, 0); aro(V, r - 2, y, r, '2E1F42', false, cx, 0); } V.box(0, 40, 0, 1, 48, 1, 'FFE08A', true); },
  (V, s) => { for (let a = 0; a <= 60; a++) { const t = a / 60 * Math.PI, x = Math.round(Math.cos(t) * 11), y = Math.round(Math.sin(t) * 30); V.box(x - 2, Math.max(0, y - 2), -3, x + 3, y + 3, 4, (q, w, e) => (w % 3 === 0 ? '2B5B66' : '1F4450')); if (a % 4 === 0) V.box(x - 1, y, 4, x + 1, y + 1, 5, JAN[(s + 1) % 4], true); if (a % 4 === 2) V.box(x - 1, y, -4, x + 1, y + 1, -3, JAN[(s + 1) % 4], true); } V.cylinder(0, 0, 14, 22, (y) => 5 - Math.abs(y - 18) * .7, (x, y) => (y === 18 ? 'FFE08A' : '7FD0C8'), true); V.box(0, 22, 0, 1, 30, 1, 'C9A15A'); },
  (V, s) => { const H = 34 + s * 3; for (let y = 0; y < H; y++) { const t = y * .1, c = Math.cos(t), n = Math.sin(t), L = 6 - y / H * 2; for (let x = -9; x <= 9; x++) for (let z = -9; z <= 9; z++) { const q = Math.abs(x * c + z * n), w = Math.abs(-x * n + z * c); if (q <= L && w <= L && (q > L - 1.6 || w > L - 1.6)) { const k = q > L - 1.6 && w > L - 1.6; V.set(x, y, z, k ? 'FF8A5A' : y % 4 < 2 && janela(x, y, z, s) ? JAN[(s + 2) % 4] : '5A2440', k || (y % 4 < 2 && janela(x, y, z, s))); } } } V.ellipsoid(0, H + 2, 0, 4, 3, 4, 'FFB45A', true); },
  (V, s) => { for (const [x, z] of [[-7, -7], [7, -7], [0, 8]]) V.line(x, 0, z, x * .2, 30, z * .2, 1.2, 1, '8A7AB8'); for (let y = 8; y < 28; y++) { const r = (y - 7) * .42; V.cylinder(0, 0, y, y + 1, r, (x, q, z) => (y % 3 === 0 && Math.hypot(x, z) > r - 1.6 ? JAN[s % 4] : '3E2A5E'), y % 3 === 0); } V.cylinder(0, 0, 28, 30, 10, 'C9A15A'); aro(V, 11, 30, 1.6, 'F4A0C8', true); },
];
/** Prédios em volta. lugares: [{x, z, e?, rot?}] */
export function horizonte(cena, lugares, semente = 'au', escala = .8) {
  const r = sorteador(semente), geos = PREDIOS.map((f, i) => { const v = new Voxels(); f(v, i); return mesh(v, { size: escala }); }), l = lugares.map((p) => ({ ...p, t: p.t ?? r.int(0, 4), e: (p.e ?? 1) * r.entre(.85, 1.25), rot: p.rot ?? r() * 6.283 })), o = new THREE.Object3D();
  return geos.map((m, t) => { const q = l.filter((p) => p.t === t), im = new THREE.InstancedMesh(m.geometry, m.material, Math.max(1, q.length)); im.count = q.length; im.frustumCulled = false; q.forEach((p, i) => { o.position.set(p.x, p.y ?? -.3, p.z); o.rotation.y = p.rot; o.scale.setScalar(p.e); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); cena.add(im); return im; });
}
/** O grande aro suspenso que dá nome à cidade. */
export function granAro(cena, x, y, z, raio = 46) {
  const v = new Voxels(); aro(v, raio, 0, 1.6, 'FFC873', true); aro(v, raio + 1, 1, 3.4, '5A4A8A', false); for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283; v.box(Math.round(Math.cos(a) * raio), -3, Math.round(Math.sin(a) * raio), Math.round(Math.cos(a) * raio) + 1, 0, Math.round(Math.sin(a) * raio) + 1, i % 2 ? 'F4A0C8' : 'FFE08A', true); }
  const m = mesh(v, { size: 1 }); m.castShadow = false; m.position.set(x, y, z); m.rotation.x = .16; cena.add(m); return m;
}
/** Mundo feito de regiões andáveis (círculos e retângulos). */
export class MundoCidade extends Mundo {
  constructor(regioes) { super(); this.regioes = regioes; }
  resolver(pos, raio = .3, alt = 1.6) {
    const t = super.resolver(pos, raio, alt); let m = null, md = 1e9;
    for (const g of this.regioes) { let x, z; if (g.r) { const dx = pos.x - g.x, dz = pos.z - g.z, d = Math.hypot(dx, dz), k = d > g.r - raio ? (g.r - raio) / d : 1; x = g.x + dx * k; z = g.z + dz * k; } else { x = Math.max(g.x0 + raio, Math.min(g.x1 - raio, pos.x)); z = Math.max(g.z0 + raio, Math.min(g.z1 - raio, pos.z)); } const d = Math.hypot(x - pos.x, z - pos.z); if (d < 1e-6) return t; if (d < md) { md = d; m = [x, z]; } }
    [pos.x, pos.z] = m; return true;
  }
}
/** Chão da cidade fora da parte andável: quadras escuras, ruas e filas de luz miúda. */
function ruas() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#3a3166'; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#2b2450' : '#30295a'; g.fillRect(i * 32 + 4, j * 32 + 4, 24, 24); g.fillStyle = (i * 3 + j) % 4 ? '#8a6a5a' : '#8a5a86'; for (let k = 0; k < 3; k++) { g.fillRect(i * 32 + 1, j * 32 + 6 + k * 9, 1, 2); g.fillRect(i * 32 + 6 + k * 9, j * 32 + 1, 2, 1); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(10, 10); t.magFilter = THREE.NearestFilter; t.anisotropy = 8; return t;
}
export const LUGAR = { praca: 15, passarela: { x: 1.6, z0: 18, z1: 33, y: .5 }, teatro: 41, mirante: 24, oficina: -24 };
/** Monta a cidade andável. Devolve { mundo, arq: pontos da arquibancada, girar(dt) } */
export function montarCidade(cena) {
  const mundo = new MundoCidade([{ x: 0, z: 0, r: 14.7 }, { x0: -11.5, x1: 11.5, z0: 10, z1: 41.6 }, { x0: 12, x1: 26.4, z0: -4.4, z1: 4.4 }, { x0: -26.4, x1: -12, z0: -3.6, z1: 3.6 }]);
  // chão (25 cm): raios e aros na praça, tapete na avenida
  const c = new Voxels(), P = 62;
  for (let x = -P; x < P; x++) for (let z = -P; z < P; z++) { const d = Math.hypot(x + .5, z + .5); if (d > P) continue; const a = Math.atan2(z, x), raia = Math.floor((a + Math.PI) / 6.2832 * 24), luz = Math.abs(d - 34) < .6 || Math.abs(d - 56) < .6; c.set(x, 0, z, luz ? 'FFC873' : d < 14 ? '6A4A7A' : raia % 2 ? (d > 34 ? '3E355E' : '574880') : (d > 34 ? '4A3F70' : '6A5896'), luz); }
  for (let x = -48; x < 48; x++) for (let z = 40; z < 170; z++) if (Math.hypot(x + .5, z + .5) > P) { const b = Math.abs(x + .5), luz = b > 16.4 && b < 17.6 && z % 8 < 3; c.set(x, 0, z, luz ? 'F4A0C8' : b > 17 ? ((x >> 3) + (z >> 3)) % 2 ? '43396A' : '4C4176' : '352C55', luz); }
  for (const s of [-1, 1]) for (let x = 46; x < 108; x++) for (let z = -18; z < 18; z++) if (Math.hypot(x, z) > P) c.set(s > 0 ? x : -x - 1, 0, z, s > 0 ? (z % 6 === 0 ? '7A6250' : '94785E') : ((x >> 2) + (z >> 2)) % 2 ? '2E4A56' : '365664');
  const chao = mesh(c, { size: .25, origin: 'none' }); chao.position.y = -.25; chao.castShadow = false; cena.add(chao);
  const fundo = new THREE.Mesh(new THREE.PlaneGeometry(500, 500).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: ruas(), roughness: 1 })); fundo.position.y = -.5; cena.add(fundo);
  // fonte de luz
  const f = new Voxels(); f.cylinder(0, 0, 0, 5, 26, (x, y, z) => (Math.hypot(x, z) > 24 ? (y === 4 ? 'C9A15A' : '5A4A8A') : '2A6A86')); f.cylinder(0, 0, 5, 6, 23, (x, y, z) => (hash(x >> 1, 0, z >> 1) > .8 ? 'BFF3FF' : '5FC0DA'), true); f.cylinder(0, 0, 6, 26, (y) => 4 - (y - 6) * .1, '8A78C0'); for (let i = 0; i < 3; i++) aro(f, 14 - i * 4, 22 + i * 12, 2, ['FFC873', 'F4A0C8', '9FE8E0'][i], true); f.cylinder(0, 0, 26, 52, 1.3, 'C9A15A'); f.ellipsoid(0, 55, 0, 4, 4, 4, 'FFF2C0', true);
  const fonte = mesh(f, { size: .1 }); cena.add(fonte); mundo.circulo(0, 0, 2.6, { base: 0, topo: 1.6 });
  // passarela + arquibancadas
  const q = LUGAR.passarela, p = new Voxels(); p.box(-16, 0, 0, 16, 5, 150, (x, y, z) => { const b = Math.abs(x + .5); return y < 4 ? '2A2448' : b > 14.4 ? 'FFE08A' : (z >> 3) % 2 ? 'D8432B' : 'C23A28'; }); for (let z = 2; z < 150; z += 6) for (const x of [-17, 16]) p.box(x, 3, z, x + 1, 5, z + 3, 'FFE08A', true);
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) p.box(s < 0 ? -78 - k * 12 : 66 + k * 12, 0, 0, s < 0 ? -66 - k * 12 : 78 + k * 12, 6 + k * 6, 150, (x, y, z) => (y === 5 + k * 6 ? 'C9A15A' : z % 10 === 0 ? '3A3166' : '4A3F78'));
  p.box(-16, 0, -10, 16, 2, -5, '2A2448'); p.box(-16, 0, -5, 16, 4, 0, '2A2448');
  const pas = mesh(p, { size: .1, origin: 'none' }); pas.position.set(0, 0, q.z0); cena.add(pas);
  mundo.caixa(0, 25.5, 3.2, 15, { base: 0, topo: .5 }); mundo.caixa(0, 17.5, 3.2, 1, { base: 0, topo: .25 }); for (const s of [-1, 1]) mundo.caixa(s * 8.4, 25.5, 3.6, 15, { base: 0, topo: 1.8 });
  const arq = []; for (const s of [-1, 1]) for (let k = 0; k < 3; k++) for (let i = 0; i < 17; i++) arq.push({ x: s * (7.2 + k * 1.2), y: .6 + k * .6, z: q.z0 + .6 + i * .86 + (k % 2) * .4, rot: s > 0 ? -Math.PI / 2 : Math.PI / 2 });
  // teatro
  const t = new Voxels(); t.box(-60, 0, 0, 60, 58, 14, (x, y, z) => { const b = Math.abs(x + .5), d = Math.hypot(b, y - 10); if (z === 0) { if (d < 24 && d > 21) return 'C9A15A'; if (b % 12 < 3 && b > 25) return '8A6AB0'; } return y % 14 === 13 ? 'C9A15A' : '4E2A52'; }); t.box(-10, 0, -1, 10, 26, 1, (x, y) => (Math.abs(x + .5) > 8.6 || y > 23 ? 'FFC873' : x % 5 === 0 ? 'A82F24' : 'D8432B')); for (let a = 0; a <= 90; a++) { const g = a / 90 * Math.PI; for (let k = 0; k < 3; k++) t.box(Math.round(Math.cos(g) * (30 + k * 7)), Math.round(10 + Math.sin(g) * (30 + k * 7)), -2, Math.round(Math.cos(g) * (30 + k * 7)) + 1, Math.round(10 + Math.sin(g) * (30 + k * 7)) + 1, 0, ['FFC873', 'F4A0C8', '9FE8E0'][k], true); } for (let x = -58; x < 58; x += 8) t.ellipsoid(x + 2, 60, 6, 3, 4, 3, 'E9517A'); aro(t, 26, 74, 3, 'FFC873', true); t.box(-1, 58, 5, 1, 74, 7, 'C9A15A'); for (const x of [-26, 25]) t.box(x, 58, 6, x + 1, 74, 7, 'C9A15A');
  const teatro = mesh(t, { size: .2, origin: 'none' }); teatro.position.set(0, 0, 41.8); cena.add(teatro);
  // mirante: guarda-corpo, lunetas
  const m = new Voxels(); const g = (x0, z0, x1, z1) => m.box(x0, 0, z0, x1, 11, z1, (x, y, z) => (y >= 9 ? 'C9A15A' : (x + z) % 5 < 2 ? 'E0C9A0' : null) || '6A5240'); g(128, 45, 266, 47); g(128, -47, 266, -45); g(265, -47, 267, 47); for (const z of [-25, 22]) { m.box(256, 0, z, 258, 11, z + 2, '3A3F50'); m.box(250, 11, z - 1, 262, 15, z + 3, 'C9A15A'); } for (const z of [-46, 44]) for (const x of [140, 200, 260]) { m.box(x, 11, z, x + 2, 24, z + 2, '4A3F78'); m.ellipsoid(x + 1, 27, z + 1, 3, 3.4, 3, 'FFD98A', true); }
  const mir = mesh(m, { size: .1, origin: 'none' }); cena.add(mir); for (const z of [-2.4, 2.3]) mundo.caixa(25.6, z, 1.2, .5, { base: 0, topo: 1.5 }); for (const z of [-4.6, 4.6]) mundo.caixa(19.7, z, 13.8, .2, { base: 0, topo: 1.1 });
  // oficina dos Arquitetos: tenda aberta com a maquete
  const o = new Voxels(); o.box(-270, 0, -38, -266, 40, 38, (x, y, z) => (y % 13 === 12 ? 'C9A15A' : z % 9 === 0 ? '1E343E' : '28444F')); for (const s of [-38, 36]) for (let x = -264; x < -135; x += 32) { o.box(x, 0, s, x + 2, 34, s + 2, '1E343E'); o.box(x, 34, -38, x + 2, 36, 38, '1E343E'); o.box(x, 30, s, x + 2, 33, s + 2, '9FE8E0', true); } for (let x = -264; x < -168; x++) for (let z = -38; z < 38; z++) if ((x >> 3) % 2 === 0) o.set(x, 36, z, '35606E');
  o.box(-242, 0, -11, -218, 8, 11, '2A2448'); o.cylinder(-230, 0, 8, 9, 11, '3E7A4A'); for (let i = 0; i < 26; i++) { const a = hash(i, 1, 2) * 6.283, d = 3 + hash(i, 2, 3) * 7; o.box(Math.round(-230 + Math.cos(a) * d), 9, Math.round(Math.sin(a) * d), Math.round(-230 + Math.cos(a) * d) + 1, 10 + Math.round(hash(i, 3, 4) * 3), Math.round(Math.sin(a) * d) + 1, ['2C5E27', '8A8F96', 'B58258', '8FB8D4'][i % 4]); } for (let i = 0; i < 8; i++) o.set(Math.round(-230 + Math.cos(i * .785) * 2.4), 9, Math.round(Math.sin(i * .785) * 2.4), 'FF6A4A', true);
  const of = mesh(o, { size: .1, origin: 'none' }); cena.add(of); mundo.caixa(-23, 0, 2.5, 2.3, { base: 0, topo: .9 }); for (const z of [-3.7, 3.7]) for (let x = -26.3; x < -13; x += 3.2) mundo.circulo(x, z, .12);
  // bancos-lua, postes e vitrines em volta da praça
  const b = new Voxels(); for (let i = 0; i < 16; i++) { const a = (i + .5) / 16 * 6.283, x = Math.cos(a) * 155, z = Math.sin(a) * 155; if (Math.abs(z) < 52 || (z > 0 && Math.abs(x) < 118)) continue; const X = Math.round(x), Z = Math.round(z); b.box(X - 22, 0, Z - 6, X + 22, 40, Z + 6, (q, y) => (y > 36 ? 'C9A15A' : Math.abs(q - X) > 19 || y < 5 ? '6A4A8A' : ['E9517A', '2FB7A8', 'F0A63A', '9FE8E0'][i % 4]), false); mundo.caixa(X / 10, Z / 10, 4.4, 1.2); }
  for (let i = 0; i < 12; i++) { const a = (i + .5) / 12 * 6.283, X = Math.round(Math.cos(a) * 118), Z = Math.round(Math.sin(a) * 118); if (Z > 92 && Math.abs(X) < 60) continue; b.box(X, 0, Z, X + 2, 32, Z + 2, '8A78C0'); aro(b, 6, 32, 2, 'FFE08A', true, X + 1, Z + 1); mundo.circulo(X / 10 + .1, Z / 10 + .1, .18); }
  const ban = mesh(b, { size: .1, origin: 'none' }); cena.add(ban);
  // boutique, ao sul
  const u = new Voxels(); u.box(-40, 0, 0, 40, 44, 10, (x, y, z) => { const k = Math.abs(x + .5); return y > 40 ? 'C9A15A' : k < 7 && y < 24 ? '1A1430' : k > 12 && k < 34 && y > 5 && y < 28 ? 'F4A0C8' : y % 10 === 9 ? 'B03A68' : '8A2F58'; }); for (const s of [-1, 1]) { u.box(s * 23 - 3, 6, 10, s * 23 + 3, 22, 12, 'F4E4C4'); u.ellipsoid(s * 23, 25, 11, 3, 3, 2, 'FFD98A', true); } aro(u, 12, 50, 2.4, 'FFC873', true, 0, 4); u.box(-1, 44, 4, 1, 50, 6, 'C9A15A');
  const bou = mesh(u, { size: .1, origin: 'none' }); bou.position.set(0, 0, -16); cena.add(bou);
  const r = sorteador('horizonte'), l = []; for (let i = 0; i < 15; i++) { const a = i / 15 * 6.283 + .2, x = Math.cos(a) * 31, z = Math.sin(a) * 31; if (Math.abs(z) < 13 || z > 14) continue; l.push({ x, z, e: .7 }); }
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) l.push({ x: s * r.entre(22, 26), z: 20 + i * 14, e: .75 }); for (let i = 0; i < 44; i++) { const a = r() * 6.283, d = r.entre(52, 120), x = Math.cos(a) * d + 6, z = Math.sin(a) * d + 14; if (x > 26 && Math.abs(z) < 14 && d < 70) continue; l.push({ x, z, y: x > 20 ? -14 : -.3, e: r.entre(.9, 1.5) }); }
  horizonte(cena, l); const halo = granAro(cena, 0, 48, 30);
  for (const [cor, x, y, z, i, d] of [[0xffc080, 0, 4.5, 0, 34, 18], [0xff9ac8, 0, 4, -11, 20, 12], [0xffb070, 0, 5, 25, 40, 20], [0xffa060, 0, 4, 38.5, 26, 13], [0x9fe8ff, -20, 2.8, 0, 18, 12], [0xffd9a0, 21, 3, 0, 20, 13]]) { const k = new THREE.PointLight(cor, i, d, 1.5); k.position.set(x, y, z); cena.add(k); }
  return { mundo, arq, girar(dt) { halo.rotation.y += dt * .02; } };
}
