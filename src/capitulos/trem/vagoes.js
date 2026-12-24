// vagoes.js — o trem noturno "Rasante": três vagões (casco em voxels de 10 cm, mobília em 5 cm) e a paisagem que passa.
import * as THREE from 'three';
import { Voxels, mesh, mix, darken, hash } from 'guigo-voxel-engine';
import { sorteador, limitar } from '../../core/util.js';
export const PASSO = 14, COMP = 13, FIM = PASSO * 2 + COMP;   // vagão i ocupa z de i*14 a i*14+13
const ESTILO = [
  { par: '3B2E52', par2: '4A3A66', chao: '5A3A2C', tapete: '8E2F2A', friso: 'D9A441', teto: '2A2340' },
  { par: '5B2B2E', par2: '6E3533', chao: '4A3228', tapete: '2F5B57', friso: 'E0B25A', teto: '3A1E26' },
  { par: '24404A', par2: '2D4F59', chao: '3A3430', tapete: '6B4A7A', friso: 'C9A15A', teto: '182C36' },
];
/** Casco de um vagão: x −23..23, y −1..32, z 0..130 (dm). */
function casco(i) {
  const v = new Voxels(), e = ESTILO[i], L = COMP * 10, jan = (z, y) => { const k = (z + 5) % 25; return y >= 10 && y < 23 && k >= 6 && k < 21 && z > 5 && z < L - 6; };
  const quadro = (z, y) => { const k = (z + 5) % 25; return y >= 9 && y < 24 && k >= 5 && k < 22 && z > 4 && z < L - 5; };
  v.box(-22, -1, 0, 22, 0, L, (x, y, z) => (Math.abs(x + .5) < 6 ? (Math.abs(x + .5) > 5 ? e.friso : (z + Math.abs(x)) % 12 === 0 ? darken(e.tapete, .75) : e.tapete) : (x % 4 === 0 ? darken(e.chao, .75) : mix(e.chao, darken(e.chao, .85), hash(x >> 2, 0, z >> 4)))));
  for (const s of [-1, 1]) for (let z = 0; z < L; z++) for (let y = 0; y < 29; y++) {
    if (jan(z, y)) continue;
    const c = quadro(z, y) ? e.friso : y < 8 ? (z % 6 === 0 ? darken(e.par, .6) : darken(e.par, .8)) : y === 8 ? e.friso : (z % 12 < 6 ? e.par : e.par2);
    v.set(s < 0 ? -22 : 21, y, z, c);
    v.set(s < 0 ? -23 : 22, y, z, quadro(z, y) ? 'D9A441' : y >= 25 ? 'B5382A' : y < 3 ? '141828' : y === 5 ? 'E0A640' : '232C50');
  }
  for (let x = -23; x < 23; x++) { const h = 29 + Math.round(3 * Math.sqrt(Math.max(0, 1 - ((x + .5) / 23) ** 2))); for (let z = 0; z < L; z++) { v.set(x, h - 1, z, z % 25 === 20 ? e.friso : e.teto); v.set(x, h, z, '1A2140'); if (Math.abs(x + .5) > 17) v.set(x, h - 2, z, e.teto); } }
  for (const z of [0, L - 1]) for (let x = -22; x < 22; x++) for (let y = 0; y < 31; y++) if (!(Math.abs(x + .5) < 7 && y < 22)) v.set(x, y, z, Math.abs(x + .5) < 8 && y < 23 ? e.friso : y < 8 ? darken(e.par, .8) : e.par);
  if (i < 2) for (let z = L; z < L + 10; z++) for (let x = -8; x < 8; x++) { v.set(x, -1, z, '2A2A34'); v.set(x, 23, z, '1E1E28'); if (x === -8 || x === 7) for (let y = 0; y < 23; y++) v.set(x, y, z, z % 2 ? '17171F' : '2C2C38'); }
  v.box(-20, -6, 4, 20, -1, L - 4, '0E1120'); for (const z of [16, 32, L - 32, L - 16]) for (const x of [-20, 17]) for (let a = -6; a <= 6; a++) for (let b = -6; b <= 6; b++) if (a * a + b * b < 38) v.box(x, -9 + a, z + b, x + 3, -8 + a, z + b + 1, a * a + b * b > 24 ? '8A8F9C' : '3A3F50');
  // luminárias embutidas
  for (let z = 8; z < L; z += 25) v.box(-3, 30, z, 3, 31, z + 4, 'FFD890', true);
  const m = mesh(v, { size: .1, origin: 'none' }); m.position.z = i * PASSO; return m;
}
// ---------- mobília (5 cm) ----------
const M = { mad: '6B4024', madC: '8A5630', madE: '432817', lat: 'D9A441', pano: 'F0E2C2' };
const mesa = (v, x, z, pano) => { v.box(x - 10, 14, z - 9, x + 10, 15, z + 9, pano || M.mad); if (pano) for (const s of [-10, 9]) v.box(x + s, 9, z - 9, x + s + 1, 14, z + 9, (a, y, b) => ((b + 40) % 4 < 2 || y > 10 ? darken(pano, .9) : null) || darken(pano, .8)); v.box(x - 2, 1, z - 2, x + 2, 14, z + 2, M.madE); v.box(x - 5, 0, z - 5, x + 5, 1, z + 5, M.madE); };
const cadeira = (v, x, z, s, c) => { v.box(x - 5, 7, z - 5, x + 5, 9, z + 5, c); v.box(x - 5, 9, z + (s > 0 ? -5 : 3), x + 5, 21, z + (s > 0 ? -3 : 5), (a, y) => (y === 20 ? M.lat : a % 4 === 0 ? darken(c, .8) : c)); for (const a of [-5, 4]) for (const b of [-5, 4]) v.box(x + a, 0, z + b, x + a + 1, 7, z + b + 1, M.madE); };
const sofa = (v, s, z0, z1, c) => { const X = s * 42, a = Math.min(X, X - s * 16), b = Math.max(X, X - s * 16); v.box(a, 2, z0, b, 9, z1, (x, y, z) => (y === 8 && z % 12 === 0 ? darken(c, .7) : c)); const e = Math.min(X, X - s * 4); v.box(e, 9, z0, e + 4, 19, z1, (x, y, z) => ((z % 6 === 3 && y % 5 === 3) ? M.lat : darken(c, .85))); for (const z of [z0, z1 - 3]) v.box(a, 9, z, b, 14, z + 3, darken(c, .75)); };
const abajur = (v, x, y, z) => { v.box(x - 1, y, z - 1, x + 1, y + 5, z + 1, M.lat); v.cylinder(x, z, y + 5, y + 10, (k) => 4.5 - (k - y - 5) * .5, 'FFC873', true); };
function mobiliaA() {
  const v = new Voxels();
  for (const [z0, c] of [[10, '7A2F3A'], [62, '2F5B57']]) {   // cabines-leito com cortina
    v.box(-42, 6, z0, -22, 10, z0 + 40, M.mad); v.box(-41, 10, z0 + 1, -23, 13, z0 + 39, M.pano); v.box(-41, 13, z0 + 12, -22, 14, z0 + 39, c); v.box(-41, 13, z0 + 2, -24, 16, z0 + 10, 'FFFFFF');
    v.box(-42, 32, z0, -24, 35, z0 + 40, M.mad); v.box(-41, 35, z0 + 1, -25, 38, z0 + 39, c);
    for (const z of [z0 - 1, z0 + 40]) v.box(-42, 0, z, -21, 48, z + 1, (x, y) => (y % 16 === 0 ? M.lat : M.madE));
    v.box(-22, 48, z0, -21, 49, z0 + 40, M.lat); for (let z = z0; z < z0 + 9; z++) v.box(-22 + (z % 2), 4, z, -21 + (z % 2), 48, z + 1, z % 2 ? c : darken(c, .75));
    for (let y = 6; y < 34; y += 5) v.box(-22, y, z0 + 36, -21, y + 1, z0 + 40, M.lat);
  }
  sofa(v, 1, 30, 74, '9A3B36'); sofa(v, 1, 150, 216, '3E6C68'); sofa(v, -1, 140, 190, '6B4A86');
  v.box(30, 0, 92, 42, 16, 124, (x, y, z) => (z % 16 === 0 ? M.madE : y === 15 ? M.madC : M.mad)); abajur(v, 36, 16, 98); v.box(33, 16, 108, 39, 20, 114, 'E9E0CC'); v.box(34, 16, 117, 38, 23, 120, '3E8E7A');
  v.box(-42, 0, 206, -28, 30, 240, (x, y, z) => (y % 8 === 0 || z === 206 || z === 239 ? M.madE : hash(z, y >> 3, 1) > .25 ? ['B5382A', 'D9A441', '3E6C68', '6B4A86', 'E8D9B8'][Math.floor(hash(z >> 1, y >> 3, 3) * 5)] : '1A1218')); abajur(v, -35, 30, 223);
  const m = mesh(v, { size: .05, origin: 'none' }); return m;
}
function mobiliaB() {
  const v = new Voxels(), prato = (x, z) => { v.box(x - 2, 15, z - 2, x + 3, 16, z + 3, 'FFFFFF'); v.box(x - 1, 16, z - 1, x + 2, 17, z + 2, ['C9702E', '6A8C3C', 'B5382A'][(x + z + 99) % 3]); };
  for (const s of [-1, 1]) for (const z of [36, 92, 148]) { if (s > 0 && z === 148) continue; mesa(v, s * 31, z, M.pano); cadeira(v, s * 31, z - 17, 1, '8E2F2A'); cadeira(v, s * 31, z + 17, -1, '8E2F2A'); prato(s * 28, z - 5); prato(s * 33, z + 4); abajur(v, s * 38, 15, z); }
  // balcão da cozinha
  v.box(18, 0, 178, 42, 20, 190, (x, y, z) => (y >= 18 ? 'E8D9B8' : y % 6 === 0 ? M.lat : x % 5 === 0 ? M.madE : M.mad)); v.box(18, 0, 190, 22, 20, 214, (x, y) => (y >= 18 ? 'E8D9B8' : M.mad));
  v.box(38, 22, 196, 43, 44, 240, (x, y, z) => (y % 7 === 1 ? M.madE : hash(z >> 1, y >> 2, 5) > .5 ? ['7FB7A8', 'D9A441', 'B5382A'][(z >> 1) % 3] : '2A161A'));
  for (let i = 0; i < 4; i++) v.cylinder(24 + i * 5, 184, 20, 24 + i % 2, 2, i % 2 ? '8A8F9C' : 'C9702E');
  v.box(-42, 0, 188, -28, 34, 240, (x, y, z) => (y % 11 === 0 || z % 26 === 6 ? M.madE : 'A8B7BE')); abajur(v, -35, 34, 200);
  return mesh(v, { size: .05, origin: 'none' });
}
function mobiliaC() {
  const v = new Voxels(), est = (s, z0, z1) => v.box(s < 0 ? -42 : 30, 0, z0, s < 0 ? -30 : 42, 52, z1, (x, y, z) => { const face = x === (s < 0 ? -31 : 30); if (!face) return M.madE; if (y % 10 === 0 || (z - z0) % 20 === 0) return M.mad; const r = hash(z >> 1, Math.floor(y / 10), s + 7); return y % 10 > 8 ? '14100F' : ['C9A15A', '7A3A32', '4E6E72', 'E2CB9D', '5A4070'][Math.floor(r * 5)]; });
  est(-1, 4, 40); est(1, 4, 40); est(-1, 62, 96); est(1, 104, 140); est(-1, 206, 254); est(1, 216, 254);
  mesa(v, 31, 74); v.box(24, 15, 68, 30, 16, 76, 'E2CB9D'); v.box(33, 15, 70, 38, 18, 80, '7A3A32'); abajur(v, 38, 15, 72); cadeira(v, 31, 57, 1, '4E6E72');
  // projetor
  v.box(27, 0, 160, 39, 16, 172, M.mad); v.box(26, 16, 158, 40, 28, 174, '3A3F50'); v.box(28, 28, 160, 32, 38, 172, 'C9A15A'); v.box(34, 28, 160, 38, 38, 172, 'C9A15A'); v.cylinder(0, 0, 0, 0, 0, M.mad); v.box(20, 20, 163, 26, 25, 169, 'D9A441'); v.box(19, 21, 164, 20, 24, 168, 'BFF3FF', true);
  // tablado da gravação
  v.cylinder(-22, 166, 0, 3, 18, (x, y, z) => { const d = Math.hypot(x + 22, z - 166); return y === 2 ? (d > 16 ? M.lat : (Math.floor(d) % 5 === 0 ? '37546A' : '1E3140')) : M.madE; });
  for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283; v.set(Math.round(-22 + Math.cos(a) * 17), 3, Math.round(166 + Math.sin(a) * 17), '7FE8FF', true); }
  return mesh(v, { size: .05, origin: 'none' });
}
function locomotiva() {
  const v = new Voxels(); v.box(-10, 0, 0, 10, 13, 34, (x, y, z) => (y === 11 ? 'B5382A' : y === 3 ? 'E0A640' : '1C2444'));
  for (let i = 0; i < 12; i++) v.box(-10 + (i >> 1), 0, 34 + i, 10 - (i >> 1), 13 - i, 35 + i, i % 4 === 0 ? 'E0A640' : 'B5382A');
  for (const x of [-6, 4]) v.box(x, 4, 38, x + 2, 6, 47, 'FFF0B0', true); v.box(-11, 7, 20, 11, 10, 30, 'FFD890', true); for (let z = 3; z < 18; z += 4) v.box(-3, 13, z, 3, 15, z + 2, '3A4266');
  const m = mesh(v, { size: .23, origin: 'none' }); m.position.set(0, -.3, FIM + .6); return m;
}
/** Monta o trem na cena e cadastra as colisões. */
export function montarTrem(cena, mundo) {
  const malhas = [0, 1, 2].map(casco); malhas.push(mobiliaA(), mobiliaB(), mobiliaC(), locomotiva()); malhas[4].position.z = PASSO; malhas[5].position.z = PASSO * 2; cena.add(...malhas);
  const cx = (x0, z0, x1, z1, i, topo = 900) => mundo.caixa((x0 + x1) / 40, (z0 + z1) / 40 + i * PASSO, (x1 - x0) / 20, (z1 - z0) / 20, { base: 0, topo });
  for (let i = 0; i < 3; i++) for (const z of [0, COMP]) for (const s of [-1, 1]) if (!(i === 0 && z === 0)) mundo.caixa(s * 1.5, i * PASSO + z, 1.6, .12);
  for (const z of [COMP + .5, PASSO + COMP + .5]) for (const s of [-1, 1]) mundo.caixa(s * 1.5, z, 1.4, 1);
  cx(-42, 9, -21, 51, 0); cx(-42, 61, -21, 103, 0); cx(26, 30, 42, 74, 0, .45); cx(26, 150, 42, 216, 0, .45); cx(-42, 140, -26, 190, 0, .45); cx(30, 92, 42, 124, 0, .8); cx(-42, 206, -28, 240, 0, 1.5);
  for (const s of [-1, 1]) for (const z of [36, 92, 148]) if (!(s > 0 && z === 148)) cx(s * 31 - 11, z - 22, s * 31 + 11, z + 22, 1, .75); cx(18, 178, 42, 256, 1, 1); cx(-42, 188, -28, 240, 1, 1.7);
  for (const [s, a, b] of [[-1, 4, 40], [1, 4, 40], [-1, 62, 96], [1, 104, 140], [-1, 206, 254], [1, 216, 254]]) cx(s < 0 ? -42 : 30, a, s < 0 ? -30 : 42, b, 2);
  cx(20, 52, 42, 84, 2, .75); cx(19, 158, 40, 174, 2, 1.4); mundo.circulo(-1.1, PASSO * 2 + 8.3, .92, { base: 0, topo: .15 });
  // vidros, porta e pingentes que balançam
  const vidro = new THREE.MeshBasicMaterial({ color: 0x8fb4ff, transparent: true, opacity: .07, side: THREE.DoubleSide, depthWrite: false }), gv = new THREE.PlaneGeometry(FIM, 1.4).rotateY(Math.PI / 2);
  for (const x of [-2.24, 2.24]) { const m = new THREE.Mesh(gv, vidro); m.position.set(x, 1.65, FIM / 2); cena.add(m); }
  const p = new Voxels(); p.box(-14, 0, 0, 14, 44, 2, (x, y, z) => (Math.abs(x + .5) > 12 || y > 41 || y < 2 ? 'D9A441' : Math.hypot(x + .5, y - 27) < 8 ? '8FE0FF' : y % 9 === 0 ? '5A2230' : '7A2F3A')); for (let y = 16; y < 22; y++) p.box(8, y, -1, 10, y + 1, 0, 'FFE08A', true);
  const porta = mesh(p, { size: .05 }); porta.position.set(0, 0, FIM - .16); cena.add(porta);
  const fundo = porta.clone(); fundo.position.set(0, 0, .06); fundo.rotation.y = Math.PI; cena.add(fundo);   /* a porta de trás do primeiro vagão fica fechada */
  const l = new Voxels(); l.box(0, -8, 0, 1, 0, 1, 'D9A441'); l.cylinder(.5, .5, -16, -8, (y) => 2 + (-y - 8) * .35, (x, y) => (y === -9 ? 'D9A441' : 'FFB85A'), true); l.box(-1, -18, -1, 2, -16, 2, 'B5382A');
  const lm = mesh(l, { size: .035, origin: 'none' }), zs = []; for (let i = 0; i < 3; i++) for (const z of [2.6, 6.5, 10.4]) for (const x of [-1.25, 1.25]) zs.push([x, i * PASSO + z]);
  const pend = new THREE.InstancedMesh(lm.geometry, lm.material, zs.length); pend.frustumCulled = false; cena.add(pend);
  const o = new THREE.Object3D(); const balancar = (ang) => { zs.forEach(([x, z], i) => { o.position.set(x, 2.98, z); o.rotation.set(ang * .25, 0, ang * (1 + (i % 3) * .06)); o.updateMatrix(); pend.setMatrixAt(i, o.matrix); }); pend.instanceMatrix.needsUpdate = true; }; balancar(0);
  const luzes = [0, 1, 2].flatMap((i) => [3.4, 9.6].map((z) => { const q = new THREE.PointLight([0xffb878, 0xffa860, 0xa8d4ff][i], 9, 8.5, 1.5); q.position.set(0, 2.5, i * PASSO + z); cena.add(q); return q; }));
  return { balancar, porta, luzes };
}
// ---------- paisagem ----------
// [chão, chão2, relevo, tipo de planta, cor, cor2, densidade, luz]
const PAIS = {
  deserto: ['9A6A48', 'B58258', 3, 'vidro', '4FB3BF', 'F6E3B4', .010, 'FFB45A'], porto: ['3A4452', '4A5564', 1, 'guindaste', '8C4B3A', 'E07A3A', .004, 'FF8A3A'], montanha: ['4C5870', '6E7F9E', 9, 'pinheiro', '2E4A44', '3E6358', .02, 'FFD890'],
  ilhas: ['1E5A70', '247086', .4, 'pedra', '6A5A58', '8A7670', .008, '9FF0FF'], cidade: ['4A4458', '5B5268', 1.5, 'casa', '6B5A3A', '8A7648', .014, 'FFD36A'], pantano: ['33422E', '42553A', .8, 'junco', '6A7A3A', '8A9A4A', .05, 'C9FF8A'],
  jardim: ['4A6A3C', '5C804A', 2, 'copa', 'D77FA1', '7FA65A', .018, 'FFE0A0'], cidadealta: ['4A3448', '5C4058', 6, 'torre', 'B8405E', '3E5C8A', .008, 'FFC873'], terracos: ['8A6A2E', '6A8C3C', 7, 'feixe', 'D9A83A', 'F0C95A', .04, 'FFD36A'],
  estepe: ['6A6A3E', '7C7A48', 2, 'moita', 'A8743E', '4F7A5B', .012, 'FFB45A'], gelo: ['A9C0D4', 'D4E2EE', 5, 'cristal', '8FB8D4', 'E6F4FF', .012, 'A8E6FF'], caverna: ['352C54', '43386A', 6, 'cogumelo', '58D6B0', 'CBB9E8', .02, '58D6B0'],
  aureola: ['2C2848', '383258', 1, 'agulha', '4A3F78', '6A5AA8', .02, 'FFD36A'],
};
const FALA = { deserto: 'Lá fora só tem dunas de areia.', porto: 'O trem passa por um porto. Ainda tem gente trabalhando.', montanha: 'Montanhas altas, sem nenhuma casa por perto.', ilhas: 'O trilho passa por cima da água.', cidade: 'Uma cidade cheia de relógios.', pantano: 'Um pântano cheio de vaga-lumes.', jardim: 'Muitas árvores floridas. Dá para sentir o cheiro daqui.', cidadealta: 'Casas penduradas por cordas, umas em cima das outras.', terracos: 'Plantações até onde dá para ver.', estepe: 'Um rebanho levanta a cabeça para ver o trem passar.', gelo: 'Neve por todo lado. O vidro está gelado.', caverna: 'O trem atravessa uma caverna. As paredes brilham.' };
export const falaDaJanela = (b) => FALA[b] || 'Está escuro, não dá para ver nada.';
const T = 48, U = .8, N = T / U;   // trecho de 48 m, voxel de 80 cm
function planta(v, t, x, y, z, a, b, luz, h) {
  if (t === 'pinheiro') { v.box(x, y, z, x + 1, y + 2, z + 1, '3A2A22'); for (let i = 0; i < 3; i++) v.box(x - 2 + i, y + 2 + i * 2, z - 2 + i, x + 3 - i, y + 4 + i * 2, z + 3 - i, i % 2 ? a : b); }
  else if (t === 'copa') { v.box(x, y, z, x + 1, y + 3, z + 1, '4A3428'); v.ellipsoid(x + .5, y + 5, z + .5, 2.6, 2.2, 2.6, h > .5 ? a : b); }
  else if (t === 'vidro' || t === 'cristal') { const k = 3 + Math.floor(h * 7); v.line(x, y, z, x + h * 3, y + k, z, 1.2, .5, h > .6 ? b : a, h > .86); }
  else if (t === 'casa') { const k = 4 + Math.floor(h * 4); v.box(x, y, z, x + 5, y + k, z + 5, (i, j, l) => (j === y + 2 && (l + i) % 3 === 1 ? luz : a), false); v.box(x, y + 2, z + 1, x + 1, y + 3, z + 2, luz, true); v.box(x + 4, y + 2, z + 3, x + 5, y + 3, z + 4, luz, true); v.box(x - 1, y + k, z - 1, x + 6, y + k + 1, z + 6, b); v.box(x + 1, y + k + 1, z + 1, x + 4, y + k + 2, z + 4, b); }
  else if (t === 'junco') { v.box(x, y, z, x + 1, y + 2 + Math.floor(h * 3), z + 1, h > .5 ? a : b); if (h > .93) v.set(x, y + 6, z, luz, true); }
  else if (t === 'torre') { const k = 9 + Math.floor(h * 8); v.box(x, y, z, x + 1, y + k, z + 1, '3A2C3A'); for (let i = 3; i < k; i += 4) { v.box(x - 2, y + i, z - 2, x + 3, y + i + 3, z + 3, i % 8 === 3 ? a : b); v.box(x - 3, y + i + 1, z, x - 2, y + i + 2, z + 1, luz, true); v.box(x + 3, y + i + 1, z, x + 4, y + i + 2, z + 1, luz, true); } }
  else if (t === 'feixe') { v.box(x, y, z, x + 2, y + 2, z + 2, a); v.set(x, y + 2, z, b); }
  else if (t === 'moita') v.ellipsoid(x, y + 1, z, 1.8, 1.6, 1.8, h > .5 ? a : b);
  else if (t === 'pedra') { v.ellipsoid(x, y, z, 2 + h * 3, 2 + h * 5, 2 + h * 2, h > .5 ? a : b); if (h > .8) v.set(x, y + 9, z, luz, true); }
  else if (t === 'cogumelo') { const k = 2 + Math.floor(h * 6); v.box(x, y, z, x + 1, y + k, z + 1, b); v.box(x - 2, y + k, z - 2, x + 3, y + k + 1, z + 3, a, true); v.box(x - 1, y + k + 1, z - 1, x + 2, y + k + 2, z + 2, a, true); }
  else if (t === 'guindaste') { v.box(x, y, z, x + 1, y + 14, z + 1, a); v.box(x - 5, y + 13, z, x + 9, y + 14, z + 1, b); v.box(x + 7, y + 7, z, x + 8, y + 13, z + 1, '5A6672'); v.set(x, y + 14, z, luz, true); }
  else if (t === 'agulha') { const k = 6 + Math.floor(h * 16); v.box(x, y, z, x + 3, y + k, z + 3, (i, j, l) => (j % 3 === 1 && (i + l) % 2 ? 'B99A5A' : a)); v.box(x - 1, y + k, z - 1, x + 4, y + k + 1, z + 4, luz, true); v.box(x, y + 3, z + 1, x + 1, y + k - 1, z + 2, h > .5 ? luz : 'E9517A', true); }
}
function trecho(b, semente) {
  const [c1, c2, relevo, t, a, a2, dens, luz] = PAIS[b], v = new Voxels(), r = sorteador(b + semente), onda = (x, z) => Math.sin(z / N * 6.283 + x * .13) * .5 + Math.sin(z / N * 12.566 + x * .31) * .3 + .5;
  for (const s of [-1, 1]) for (let i = 0; i < N; i++) for (let z = 0; z < N; z++) {
    const x = s < 0 ? -5 - i : 4 + i, h = b === 'terracos' ? Math.floor(i / 7) + Math.round(onda(i, z)) : Math.round(onda(x, z) * relevo * limitar((i - 9) / 14, 0, 1) + (i > 40 ? (i - 40) * relevo * .06 : 0));
    v.box(x, h - 2, z, x + 1, h + 1, z + 1, hash(x, 1, z) > .7 ? c2 : c1); if (b === 'ilhas' && hash(x, 3, z) > .985) v.set(x, h, z, 'BFEFFF', true);
    if (i > (t === 'junco' || t === 'feixe' ? 6 : 13) && r() < dens) planta(v, t, x, h + 1, z, a, a2, luz, r());
  }
  v.box(-4, -2, 0, 4, -1, N, (x, y, z) => (z % 3 === 0 ? '4A3A34' : '2A2A34')); for (const x of [-2, 1]) v.box(x, -1, 0, x + 1, 0, N, '7A8090');
  for (const z of [10, 40]) { v.box(5, 0, z, 6, 7, z + 1, '3A3F50'); v.box(4, 6, z, 6, 7, z + 1, luz, true); v.box(-6, 0, z + 14, -5, 7, z + 15, '3A3F50'); v.box(-6, 6, z + 14, -4, 7, z + 15, luz, true); }
  return mesh(v, { size: U, origin: 'none' });
}
export class Paisagem {
  constructor(cena, biomaCasa, semente) {
    const r = sorteador(semente + 'rota'), outros = r.embaralhar(Object.keys(PAIS).filter((b) => b !== biomaCasa && b !== 'aureola')).slice(0, 4);
    this.rota = [biomaCasa, ...outros]; this.modelos = Object.fromEntries([...this.rota, 'aureola'].map((b) => [b, trecho(b, semente)])); this.vel = 24; this.n = 0; this.cena = cena; this.chegando = false;
    for (const m of Object.values(this.modelos)) m.castShadow = false;
    this.t = Array.from({ length: 5 }, (_, i) => { const m = this.modelos[biomaCasa].clone(); m.position.set(0, -.75, -2 * T + i * T + 12); m.userData.b = biomaCasa; cena.add(m); return m; }); this.n = 2;
  }
  proximo() { return this.chegando ? 'aureola' : this.rota[Math.floor(this.n++ / 5) % this.rota.length]; }
  /** Bioma ao lado do trem agora. */
  get aqui() { return this.t.reduce((a, m) => (Math.abs(m.position.z + 4) < Math.abs(a.position.z + 4) ? m : a)).userData.b; }
  trocarTudo(b) { for (const m of this.t) { m.geometry = this.modelos[b].geometry; m.userData.b = b; } }
  atualizar(dt) { for (const m of this.t) { m.position.z -= this.vel * dt; if (m.position.z < -2.5 * T) { m.position.z += 5 * T; const b = this.proximo(); m.geometry = this.modelos[b].geometry; m.userData.b = b; } } }
}
