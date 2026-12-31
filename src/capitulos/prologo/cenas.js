// cenas.js — as cinco ilustrações vivas do prólogo. Cada uma: { cena, camera, dur, aoEntrar(), atualizar(dt, t), dispose() }.
import * as THREE from 'three';
import { Voxels, mesh, darken, mix, hash } from 'guigo-voxel-engine';
import { material } from '../../core/cenario.js';
import { iluminar } from '../../core/luz.js';
import { Mundo } from '../../core/mundo.js';
import { Ator } from '../../core/ator.js';
import { distrito } from '../../dados/distritos.js';
import { sorteador, limitar, suave } from '../../core/util.js';
import { Obra, MundoDistrito, terreno, aguaVoxel, Particulas, noise } from '../distrito/obra.js';
import { casa, farol, lanternaFixa, fogo, barril, caixote, corda, MAD, MADE, MADC, FERRO, PEDRA } from '../distrito/pecas.js';
import { figura } from '../distrito/gente.js';
import { horizonte } from '../capital/cidade.js';
import { Plateia, estrelas, limparCena } from '../capital/comum.js';

const rampa = (t, a, b) => suave(limitar((t - a) / (b - a), 0, 1));
const soltar = (cena, ...coisas) => { for (const c of coisas) c?.dispose?.(); const meus = new Set(); cena.traverse((o) => { if (o.userData.meu) meus.add(o.material); if (o.isLight) o.dispose?.(); }); limparCena(cena); for (const m of meus) { m.map?.dispose(); m.dispose(); } };

// ---------------- peças ----------------
/** Clarão macio em volta de uma luz. */
function clarao(tam) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, '#ffe9b0'); g.addColorStop(.25, '#ffb84a88'); g.addColorStop(1, '#ff902000'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, depthTest: false, fog: false })); s.scale.setScalar(tam); s.userData.meu = true; return s;
}
/** O Grande Farol: a mesma torre apagada e acesa, com facho que gira. */
class GrandeFarol {
  constructor(cena, x, y, z, { h = 30, r = 5, fachos = true, alcance = 90, abre = 7 } = {}) {
    this.obras = [false, true].map((aceso) => { const o = new Obra(null, null, { bloco: 0 }); o.em(0, 0, 0, () => { this.yl = farol(o, { h, r, aceso, luzCena: false, faixa: 'A8432E', cor: 'E3DCC8', topo: 'C9A15A' }); }, 0); const m = o.unica(); m.position.set(x, y, z); cena.add(m); return m; });
    this.g = new THREE.Group(); this.g.position.set(x, y + this.yl, z); cena.add(this.g); this.mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide });
    if (fachos) for (const s of [0, Math.PI]) {
      const g = new THREE.CylinderGeometry(abre, .8, alcance, 8, 6, true).translate(0, alcance / 2, 0).rotateX(Math.PI / 2 + .035), p = g.attributes.position, c = new Float32Array(p.count * 3);
      for (let i = 0; i < p.count; i++) { const k = (1 - limitar(p.getZ(i) / alcance, 0, 1)) ** 1.7 * .15; c.set([k, k * .78, k * .42], i * 3); }
      g.setAttribute('color', new THREE.BufferAttribute(c, 3)); const m = new THREE.Mesh(g, this.mat); m.rotation.y = s; m.userData.meu = true; m.frustumCulled = false; this.g.add(m);
    }
    this.halo = clarao(r * 5.4); this.halo.position.set(0, 0, 0); this.g.add(this.halo); this.luz = new THREE.PointLight(0xffc873, 0, 120, 1.1); this.luz.position.set(x, y + this.yl + 3, z + r + 3); cena.add(this.luz); this.forca = 1; this.brilho(0);
  }
  brilho(k) { this.obras[0].visible = k <= .02; this.obras[1].visible = k > .02; this.g.visible = k > .02; this.mat.opacity = k; this.halo.material.opacity = k * .85; this.luz.intensity = k * 160 * this.forca; }
}
/** Povo magro em marcha: bonecos instanciados com dois quadros de passo; uns levam tocha, outros cajado ou trouxa. */
class Povo {
  constructor(cena, itens, semente = 'povo') {
    const r = sorteador(semente), PANO = ['6B5A48', '574F4A', '7A6446', '4E5648', '6A4A40', '5C5560'], PELE = ['B98A68', '8D5A3E', 'D3A283', '6A4530'];
    this.itens = itens.map((p) => ({ f: r() * 9, e: r.entre(.9, 1.08), ...p, t: p.t ?? r.int(0, 5) })); this.o = new THREE.Object3D(); this.t = 0;
    this.malhas = [0, 1, 2, 3, 4, 5].flatMap((t) => [0, 1].map((passo) => {
      const v = new Voxels(), a = PANO[t], b = PANO[(t + 2) % 6], pele = PELE[t % 4], q = passo ? 1 : -1;
      for (const s of [-1, 1]) { const z = s * q * 2; v.box(s < 0 ? -3 : 1, 0, z - 1, s < 0 ? -1 : 3, 5, z + 1, pele); v.box(s < 0 ? -3 : 1, 5, (z >> 1) - 1, s < 0 ? -1 : 3, 10, (z >> 1) + 1, darken(b, .8)); }
      v.box(-3, 9, -1, 3, 18, 1, a); v.box(-3, 9, -2, 3, 11, 2, darken(a, .8)); v.box(-3, 18, -2, 3, 23, 3, pele); v.box(-3, 21, -2, 3, 24, 2, ['2A2018', '4A3324', '6B6660'][t % 3]); v.box(-3, 18, -3, 3, 23, -2, ['2A2018', '4A3324', '6B6660'][t % 3]);
      v.box(-5, 10, -q - 1, -3, 17, -q + 1, a);
      if (t < 4) { v.box(3, 15, 0, 5, 18, 2, a); v.box(3, 17, 2, 5, 23, 4, pele); v.box(3, 21, 3, 4, 32, 4, '5F3F26'); v.box(2, 32, 2, 5, 35, 5, 'FF8A2A', true); v.box(3, 35, 3, 4, 38, 4, 'FFE08A', true); }
      else if (t === 4) { v.box(3, 11, 0, 5, 17, 2, a); v.box(4, 0, 3, 5, 25, 4, '5F3F26'); v.box(4, 13, 1, 5, 14, 4, pele); }
      else { v.box(3, 10, q - 1, 5, 17, q + 1, a); v.box(-4, 13, -6, 4, 20, -2, '8A7450'); }
      const m = mesh(v, { size: .073 }), l = this.itens.filter((i) => i.t === t), im = new THREE.InstancedMesh(m.geometry, m.material, Math.max(1, l.length)); im.count = l.length; im.castShadow = true; im.frustumCulled = false; im.userData.l = l; im.userData.passo = passo; cena.add(im); return im;
    }));
    this.atualizar(0);
  }
  atualizar(dt, onde = null) {
    this.t += dt; const o = this.o; if (onde) for (const p of this.itens) onde(p, this.t, dt);
    for (const im of this.malhas) { im.userData.l.forEach((p, i) => { const c = this.t * 2.6 + p.f, meu = p.parado ? 0 : Math.floor(c) % 2; o.position.set(p.x, (p.y ?? 0) + (p.parado ? 0 : Math.abs(Math.sin(c * Math.PI)) * .05), p.z); o.rotation.set(0, p.rot ?? 0, Math.sin(c * 1.6) * .03); o.scale.setScalar(meu === im.userData.passo ? p.e : 0); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.instanceMatrix.needsUpdate = true; }
  }
}
/** Disco no céu, em blocos: sol tapado com coroa pálida. */
function solPreto(cena, x, y, z, R = 9, s = 1.1) {
  const l = []; for (let i = -R - 2; i <= R + 2; i++) for (let j = -R - 2; j <= R + 2; j++) { const d = Math.hypot(i, j); if (d < R + .3) l.push([i, j, 0]); else if (d < R + 1.4) l.push([i, j, 1]); else if (d < R + 2.6 && hash(i, j, 3) > .62) l.push([i, j, 2]); }
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(s, s, .2), new THREE.MeshBasicMaterial({ fog: false }), l.length), M = new THREE.Matrix4(), c = new THREE.Color(); l.forEach(([i, j, t], k) => { M.setPosition(i * s, j * s, 0); m.setMatrixAt(k, M); m.setColorAt(k, c.set([0x07080f, 0xd9dcea, 0x5a607c][t])); }); m.position.set(x, y, z); m.userData.meu = true; m.frustumCulled = false; cena.add(m); return m;
}
/** Muralha da represa da capital: comportas fechadas ou jorrando. Frente = +Z. */
function represa(o, { w = 44, h = 13, aberta = false } = {}) {
  for (let i = 0; i < 6; i++) o.cx(0, i * h / 6 - 3, -i * .3, w, h / 6 + (i ? 0 : 3), 5 - i * .4, i % 2 ? '6E7080' : '62646F'); o.cx(0, h, -1.4, w + 1, .7, 4, 'C9A15A');
  for (let i = 0; i < 5; i++) { const x = (i - 2) * w / 5.4; o.cx(x, -3, 2.3, 5, h * .72 + 3, .7, '474955'); o.cx(x, h * .72, 2.4, 5.6, .8, 1.2, 'C9A15A'); if (!aberta) { o.cx(x, -3, 2.7, 4, h * .66 + 3, .4, '7A4A34'); for (let k = 0; k < 3; k++) o.cx(x, 1 + k * 2.6, 2.95, 4, .4, .3, '3A3A44'); } else { o.cx(x, h * .66, 2.7, 4, 1.3, .5, '7A4A34'); } }
  for (let i = 0; i < 12; i++) o.cx((i - 5.5) * w / 12, h + .7, .3, 1.4, 1, .8, '6E7080');
}
/** Homem ajoelhado, de roupa rasgada. Olha para +Z. cabeca gira em x (positivo = curvada). */
function ajoelhado(tam = .05) {
  const g = new THREE.Group(), v = new Voxels(), P = 'C08A66', A = '9A8468', B = '6B5844';
  for (const s of [-5, 1]) { v.box(s, 0, -10, s + 4, 3, 2, B); v.box(s, 0, -13, s + 4, 4, -10, P); v.box(s, 2, -3, s + 4, 9, 2, B); }
  v.box(-5, 8, -5, 5, 11, 3, darken(A, .75));
  for (let y = 10; y < 22; y++) { const z = Math.round((y - 10) * .5); v.box(-5, y, z - 4, 5, y + 1, z + 2, y % 5 === 0 ? darken(A, .86) : A); if (y < 20) v.box(-5 + (y % 3 === 0), y, z - 6, 5 - (y % 4 === 0), y + 1, z - 4, y < 13 && hash(y, 2) > .5 ? darken('A85A44', .8) : 'A85A44'); }
  for (const [x, z] of [[-4, -8], [-1, -9], [2, -8]]) v.box(x, 4, z, x + 3, 11, z + 3, darken('A85A44', .85));
  for (const s of [-1, 1]) { v.line(s * 6, 20, 6, s * 5, 15, 12, 1.5, 1.4, A); v.line(s * 5, 15, 12, s * 1.6, 17, 17, 1.3, 1.2, P); } v.box(-2, 15, 16, 2, 20, 19, P);
  const c = mesh(v, { size: tam, origin: 'none' }); g.add(c);
  const w = new Voxels(); w.box(-4, 0, -4, 4, 8, 4, P); w.box(-4, 5, -5, 4, 9, 4, '3A2A20'); w.box(-5, 1, -5, 5, 8, 1, '3A2A20'); w.box(-3, -1, 1, 3, 2, 5, '3A2A20'); w.box(-2, -2, -2, 2, 0, 2, P); const cab = mesh(w, { size: tam, origin: 'none' }); cab.position.set(0, 23 * tam, 7 * tam); g.add(cab);
  for (const m of [c, cab]) { m.castShadow = true; m.receiveShadow = true; } g.userData.cabeca = cab; return g;
}

// ---------------- 1. a marcha ----------------
export function marcha() {
  const cena = new THREE.Scene(), r = sorteador('pr1'), rx = (z) => Math.sin(z * .075) * 4.5;
  const luz = iluminar(cena, { cor: 0xffa878, intensidade: 2.3, ceu: 0xa49ad8, chao: 0x5a4650, ambiente: 2, direcao: [9, 7, 5], area: 34, fundo: 0x4a3f6e, neblina: [46, 190] }); luz.seguir({ x: 0, y: 0, z: 0 }); estrelas(cena, 220, 320);
  const f = (x, z) => { const d = Math.abs(x - rx(z)); return rampa(d, 3.6, 17) * (1.2 + 3.2 * noise(x, 0, z, 9, 4)) + rampa(-z, 30, 50) * 5; }, f0 = f, mundo = new MundoDistrito({ altura: f, raio: 90 });
  terreno(cena, mundo, { cor: (x, z) => { const d = Math.abs(x - rx(z)) + hash(Math.round(x * 2), Math.round(z * 2)) * .8; return d < 3 ? (hash(x, z, 5) > .5 ? '8A7860' : '7C6B55') : hash(x, z, 1) > .5 ? '56603E' : '4C5638'; }, lado: () => '5A4A3C' });
  const gf = new GrandeFarol(cena, 9, 5, -56, { h: 38, r: 6.4, alcance: 110, abre: 9 }); gf.brilho(1);
  horizonte(cena, [[-14, -62, .5], [-3, -70, .55], [22, -66, .55], [30, -58, .42], [-24, -70, .5], [38, -74, .6], [-10, -84, .7], [18, -88, .75], [2, -92, .7], [50, -84, .6], [-34, -88, .6]].map(([x, z, e], i) => ({ x, z, y: 4.5, e, t: i % 5 })), 'pr1');
  const o = new Obra(cena, null); for (let i = 0; i < 25; i++) o.cx(-19 + i * 2.4, 3.6, -47, 2.4, i % 2 ? 4.2 : 3.4, 1.4, i % 2 ? '6A5A8A' : '5A4A7A'); for (const s of [-1, 1]) { o.cx(1.6 + s * 3.4, 3.6, -46.6, 2, 7.4, 2, '6A5A8A'); o.cx(1.6 + s * 3.4, 11, -46.6, 2.6, .6, 2.6, 'C9A15A'); }
  o.em(-41, -44, .5, () => represa(o, { w: 40, h: 12 }), 0); const peca = (id, q, x, z, rot = 0, f = 1, afunda = .15) => o.asset(id, q, { x, y: f0(x, z) - afunda, z, rot, f, col: false });
  for (const [x, z, k] of [[-11, 8, 1], [12, 3, 2], [-14, -10, 3], [16, -14, 4], [-10, 17, 5]]) peca('tree', { species: 'dead', bark: material('tabua', '54443A'), height: 5, seed: 1 + k % 2 }, x, z, k * 1.3, 1);
  for (const [x, z, k] of [[-22, -22, 1], [-17, -30, 2], [24, -26, 3], [29, -20, 4], [-27, -12, 5], [21, -34, 2], [26, -6, 1]]) peca('tree', { species: k % 3 ? 'pine' : 'dead', height: 7, seed: 1 }, x, z, k, 2);
  for (const [x, z, t, k] of [[-7.2, 13, 1.3, 1], [8.4, -4, 1.8, 2], [-9.6, -2, 2.2, 1], [13.5, -9, 2.6, 2], [-8, 21, .9, 2]]) peca('rock', { size: t, style: k % 2 ? 'boulder' : 'mossy', seed: k }, x, z, k * 2, 1, t * .15); peca('fence', { style: 'broken', length: 5 }, -6.4, 4.5, 1.35); peca('fence', { style: 'broken', length: 4, seed: 2 }, 7, 8.5, 1.5); peca('cart', { load: 'hay', broken: true }, -7.4, 9.6, .7, 1, .05); for (let k = 0; k < 34; k++) { const z = 22 - k * 1.3, l = (k % 2 ? 1 : -1) * r.entre(4, 8.5), x = rx(z) + l; peca('grass-tuft', { style: 'dry', height: .5, seed: 1 + k % 2 }, x, z, k, 1, .04); } o.finalizar();
  const itens = Array.from({ length: 210 }, (_, i) => ({ s: i / 210 * 74, d: r.entre(-2.4, 2.4), v: r.entre(.92, 1.08) }));
  const topo = Array.from({ length: 15 }, (_, i) => { const u = (i - 7) * 2.6; return { x: -41 + Math.cos(.5) * u, z: -44 - Math.sin(.5) * u, y: 12.7, parado: true, rot: .5, e: 1.5, t: i % 4 }; });
  const povo = new Povo(cena, itens, 'pr1'), guarda = new Povo(cena, topo, 'pr1b'), tochas = [0, 1].map(() => { const l = new THREE.PointLight(0xff8a30, 26, 13, 1.5); cena.add(l); return l; });
  const passo = (p, t, dt) => { p.s = (p.s + dt * 1.15) % 74; const z = 27 - p.s; p.z = z; p.x = rx(z) + p.d; p.y = f(p.x, z); p.rot = Math.PI + Math.atan2(rx(z) - rx(z - 1), 1) * 1; };
  const brasas = new Particulas(cena, { n: 70, cor: 'FFA040', tam: .06, nascer: (p, ini) => { p.z = 22 - Math.random() * 40; p.x = rx(p.z) + (Math.random() - .5) * 5; p.y = 2.4 + (ini ? Math.random() * 3 : 0); p.v = .5 + Math.random(); }, mover(p, dt, t) { p.y += p.v * dt; p.x += Math.sin(t * 2 + p.f) * .3 * dt; p.e = Math.max(.05, 1 - (p.y - 2.4) / 3.4); if (p.y > 5.6) this.nascer(p); } });
  povo.atualizar(0, passo);
  return { cena, dur: 15, camera: { de: [[-5.5, 3.7, 25], [2.5, 7.2, -20]], para: [[-3, 4.6, 19], [3.5, 8.2, -22]], fov: 46, ideal: 2 },
    atualizar(dt, t) { povo.atualizar(dt, passo); guarda.atualizar(dt); brasas.atualizar(dt); gf.g.rotation.y = .9 + t * .16; tochas.forEach((l, i) => { const z = 13 - i * 13; l.position.set(rx(z), 2.6, z); l.intensity = 26 + Math.sin(t * 11 + i * 2) * 4; }); },
    dispose() { soltar(cena, o); } };
}

// ---------------- 2. a nona noite ----------------
export function enchente() {
  const cena = new THREE.Scene(), r = sorteador('pr2'); iluminar(cena, { cor: 0xaab4e0, intensidade: 2.2, ceu: 0x8c9ac8, chao: 0x3a4258, ambiente: 2.7, direcao: [-6, 8, 5], area: 34, fundo: 0x323c5a, neblina: [34, 170] });
  const agua = aguaVoxel(cena, 0, '2C4056', { tam: 320, opacidade: .94, brilho: '9FB2CC' });
  const o = new Obra(cena, null), c = (x, z, rot, y, op) => o.em(x, z, rot, () => casa(o, { sem: z < -5 ? 2 : 1, acesa: 0, degraus: false, f: z < -5 ? 2 : 1, ...op }), y - .5);   // cumeeira a 4,9 m: a água cobre portas e janelas
  const A = { cor: 'B0A088', corTeto: 'A85A44' }, B = { cor: 'A0907C', corTeto: '74505A' }; c(-6.5, 5, .5, -2.5, A); c(5.8, 1, -.45, -2.1, { cor: 'A8A08C', corTeto: '6A5A3C', teto: 'palha', w: 5.6 }); c(-13, -7, .2, -2.7, B); c(1, -13, .9, -2.3, A); c(13.5, -10, -.2, -2.6, B); c(-5, -24, -.3, -2.5, A); c(10, -27, .4, -2.2, B); c(-20, -22, .8, -2.7, A); c(22, -20, .1, -2.4, B);
  for (const [x, z, s] of [[-1.5, -5, 1.2], [9.5, -4, 1], [-11, 0, 1.1], [17, -16, 1.5], [-15, -15, 1.4], [5, -20, 1.3]]) o.em(x, z, s, () => o.asset('tree', { species: 'oak', height: 4, leaves: material('folha', '4A5A3C'), seed: 1 }, { y: 0, esc: .8 + s * .25, rot: s * 9, f: z < -10 ? 2 : 1, col: false }), -1.2);
  // ilha da capital: Farol apagado, casario às escuras
  for (let i = 0; i < 6; i++) o.cx(12, i * 1.1 - 2, -64, 46 - i * 5, 1.2 + (i ? 0 : 2), 30 - i * 3, i % 2 ? '3A4038' : '42483C'); for (let i = 0; i < 16; i++) { const x = -6 + i * 2.4; if (Math.abs(x - 12) < 7) continue; o.cx(x, 4, -56 - r.entre(0, 6), 2, r.entre(3, 9), 2, i % 2 ? '2E2C4A' : '353054'); }
  o.em(-34, -50, .55, () => represa(o, { w: 40, h: 13, aberta: true }), 0);
  // o que a água deixou de fora: moinho parado, celeiro, pinheiros e um poste torto
  o.asset('windmill', { height: 10, look: 'wood', sailAngle: 28, lit: 0, door: 'closed' }, { x: 33, y: -4.4, z: -37, rot: -.7, f: 2, col: false, gira: false }); o.asset('silo', { height: 7 }, { x: -25, y: -3.4, z: -30, f: 2, col: false }); for (const [x, z, k] of [[-16, -28, 1], [17.5, -30, 2], [31, -24, 3], [-9, -34, 4], [21, -9, 5]]) o.asset('tree', { species: k % 2 ? 'pine' : 'dead', height: 7, seed: 1 }, { x, y: -2.6, z, rot: k, f: 2, col: false }); o.asset('lamp-post', { style: 'wood', height: 4, lit: false }, { x: -2.6, y: -1.6, z: 1.4, rot: .5, col: false }); o.finalizar();
  const gf = new GrandeFarol(cena, 12, 4.4, -62, { h: 31, r: 5, fachos: false }); solPreto(cena, -13, 45, -120, 9, 1.3);
  // jorros das comportas e espuma
  const J = []; for (let i = 0; i < 5; i++) for (let k = 0; k < 60; k++) J.push({ u: (i - 2) * 40 / 5.4 + r.entre(-1.8, 1.8), f: r(), v: r.entre(.7, 1.1), s: r.entre(.6, 1.3) });
  const jm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(), J.length), M = new THREE.Matrix4(), tom = new THREE.Color(); J.forEach((p, i) => jm.setColorAt(i, tom.set([0x5f7f9c, 0x7c9ab4, 0x9db6ca, 0x4d6c8a][i % 4]))); jm.userData.meu = true; jm.frustumCulled = false; cena.add(jm);
  const jorrar = (t) => { J.forEach((p, i) => { const q = (p.f + t * .5 * p.v) % 1, z = 3 + q * 9, y = 8.6 * (1 - q * q), s = p.s * (1 + q); M.makeScale(s, s * 1.3, s); M.setPosition(-34 + Math.cos(.55) * p.u + Math.sin(.55) * z, y, -50 - Math.sin(.55) * p.u + Math.cos(.55) * z); jm.setMatrixAt(i, M); }); jm.instanceMatrix.needsUpdate = true; }; jorrar(0);
  // gente ilhada num telhado, com a única luz da cena, e coisas à deriva
  const povo = new Povo(cena, [{ x: 5.3, z: .18, t: 0 }, { x: 6.1, z: .55, t: 5 }, { x: 4.6, z: -.16, t: 4 }, { x: .6, z: -13.3, t: 1 }, { x: 9.8, z: -27.5, t: 2 }].map((p, i) => ({ ...p, y: i < 3 ? 2.3 : 2.1, rot: .3 - i * .5, parado: true })), 'pr2'), vela = new THREE.PointLight(0xff8a30, 22, 11, 1.4); vela.position.set(5.4, 4.6, 2.2); cena.add(vela);
  const boia = [[-1.4, 8.5, (p) => { p.asset('boat', { style: 'rowboat', length: 2.8 }, { y: -.12, rot: 1.2, col: false }); }], [2.2, 10.4, (p) => lanternaFixa(p, 0, 0, 0, 'F6B24A', 1)], [-3.6, 11.5, (p) => barril(p, 0, 0)], [3.8, 7, (p) => p.cx(0, 0, 0, 1.9, .12, .3, MADC)], [.6, 5, (p) => p.cx(0, 0, 0, 1.2, .5, .7, MADC)], [-9.5, 9.6, (p) => p.cx(0, 0, 0, 2.2, .12, .34, MAD)], [8, 8, (p) => caixote(p, 0, 0, .7)]].map(([x, z, fn], i) => { const q = new Obra(null, null, { bloco: 0 }); fn(q); const m = q.unica(); m.position.set(x, 0, z); m.userData.b = [x, z, i]; cena.add(m); return m; }), lv = new THREE.PointLight(0xffa040, 7, 6, 1.5); cena.add(lv);
  const chuva = new Particulas(cena, { n: 260, cor: '8FA0C0', tam: .035, opacidade: .55, nascer: (p, ini) => { p.x = (Math.random() - .5) * 34; p.z = 14 - Math.random() * 32; p.y = ini ? Math.random() * 14 : 14; p.v = 11 + Math.random() * 4; }, mover(p, dt) { p.y -= p.v * dt; p.x -= 1.4 * dt; if (p.y < 0) this.nascer(p); } });
  return { cena, dur: 12, camera: { de: [[-2, 3.4, 19], [1.5, 6.6, -18]], para: [[1.6, 2.8, 15.5], [1, 7, -20]], fov: 48, ideal: 2 },
    atualizar(dt, t) { agua.userData.t.value = t * 1.6; jorrar(t); povo.atualizar(dt); chuva.atualizar(dt); vela.intensity = 22 + Math.sin(t * 10) * 4; for (const m of boia) { const [x, z, i] = m.userData.b; m.position.set(x + t * .16, Math.sin(t * 1.3 + i * 2) * .1 - .12, z + Math.sin(t * .4 + i) * .2); m.rotation.set(Math.sin(t + i) * .09, i + t * .05, Math.sin(t * 1.2 + i * 3) * .1); } lv.position.copy(boia[1].position); lv.position.y += .7; },
    dispose() { soltar(cena, o); } };
}

// ---------------- 3. os três dias de trevas ----------------
export function trevas() {
  const cena = new THREE.Scene(), r = sorteador('pr3'); iluminar(cena, { cor: 0x6a7cc0, intensidade: .8, ceu: 0x46528a, chao: 0x0c0e18, ambiente: .5, direcao: [-6, 7, -9], area: 18, fundo: 0x1c2442, neblina: [18, 70] });
  const o = new Obra(cena, null); for (let i = -14; i < 14; i++) for (let j = -9; j < 9; j++) o.cx(i * 1.6 + (j % 2) * .8, -.5 + hash(i, j) * .06, j * 1.6 - 2, 1.56, .5, 1.56, mix('4A4A58', '6A6470', hash(i, j, 2)));
  o.cx(0, -.6, 0, 120, .5, 90, '23252F'); const cinza = material('tijolo', '3E3E52'); for (let i = 0; i < 9; i++) { const a = i / 8 * Math.PI, x = Math.cos(a) * 17, z = -9 - Math.sin(a) * 9; if (i % 3 === 1) o.asset('ruined-wall', { length: 5, height: 4.5, opening: i > 4 ? 'arch' : 'window', stone: cinza, seed: i }, { x, y: 0, z, rot: Math.atan2(-x, 4 - z), col: false }); else o.asset('broken-column', { height: 3 + hash(i, 4) * 3, radius: .6, fallen: i % 2 === 0, stone: cinza, seed: 1 + i % 3 }, { x, y: 0, z, rot: i, col: false }); }
  o.asset('barricade', { style: 'junk', length: 4 }, { x: -10.6, y: 0, z: -4.6, rot: .7, col: false }); o.asset('barricade', { style: 'stakes', length: 4 }, { x: 10.8, y: 0, z: -4.2, rot: -.7, col: false }); for (const [x, z, k] of [[-5.6, 1.9, 1], [6.9, 2.4, 2]]) o.asset('battle-debris', { size: 2, amount: 5, color: material('pano', k > 1 ? '5E3A44' : '3E4A6A'), seed: k }, { x, y: .02, z, rot: k, col: false });
  const chao = [[-3.4, -2.9], [3.2, -3.1], [.3, -3.4], [6.8, -2.2], [-7, -2.4], [-1.9, 3.9], [2.6, 4.1]]; for (const [i, [x, z]] of chao.entries()) o.em(x, z, i, () => { o.cx(0, 0, 0, .38, .26, .26, i < 5 ? 'F6B24A' : '4A4452', { brilho: i < 5, rz: .3 }); o.cx(.22, .06, 0, .07, .28, .28, MADE, { rz: .3 }); o.cx(-.22, -.06, 0, .07, .28, .28, MADE, { rz: .3 }); }, 0); o.finalizar();
  const gf = new GrandeFarol(cena, 0, 0, -10, { h: 34, r: 5.2, fachos: false }), luzes = [0, 1, 2].map((i) => { const l = new THREE.PointLight(0xff9a40, 11, 13, 1.4); l.position.set([-5.2, 0, 5.2][i], .7, [-2.9, -3.3, -2.7][i]); cena.add(l); return l; });
  const mundo = new Mundo(), ARMAS = ['sword1H', 'staff', 'spear', 'axe2H', 'sword1H', 'spear'], pares = [[-4.7, .4, 0], [-1.4, 1.6, .5], [2, 1.4, -.4], [5.6, .4, .3], [-7.7, -1.6, .2], [.5, -.9, .15]], mortos = [[-3, 3.4, 1], [3.7, 3.6, 4], [7.6, -1, 2.5], [-9.6, 2.2, 0], [-.6, -4, 2]];
  const novo = (i, x, z, rot, arma) => new Ator(figura(distrito(i % 12 + 1), 'lider' + i, { rightWeapon: arma }), { mundo, cena, x, z, rot, lod: true });
  const lutas = pares.map(([x, z, g], i) => { const d = .78, a = novo(i * 2, x - Math.cos(g) * d, z + Math.sin(g) * d, Math.PI / 2 + g, ARMAS[i % 6]), b = novo(i * 2 + 1, x + Math.cos(g) * d, z - Math.sin(g) * d, -Math.PI / 2 + g, ARMAS[(i + 2) % 6]); return { a, b, t: i * .17, n: i, cai: [99, 8.5, 5.5, 99, 7, 10][i] }; });
  const caidos = mortos.map(([x, z, rot], i) => { const a = novo(12 + i, x, z, rot, null); a.tocar('Death', { manter: true, vel: 40 }); return a; }), todos = [...lutas.flatMap((l) => [l.a, l.b]), ...caidos]; for (const a of todos) { a.congelado = true; a.p.setExpression?.('angry'); a.atualizar(.1); }
  let cam = null, som = null;
  return { cena, dur: 13, camera: { de: [[-2, 1.15, 8.6], [-.3, 2.1, -4]], para: [[1.8, 1.4, 7.4], [.2, 2.3, -4]], fov: 44, ideal: 2 }, aoEntrar(jogo) { cam = jogo.camera; som = jogo.audio; },
    atualizar(dt, t) {
      for (const l of lutas) { l.t -= dt; if (l.fim || l.t > 0) continue; l.t = .7 + (l.n * .31) % .4; const x = l.n++ % 2 ? [l.a, l.b] : [l.b, l.a]; if (t > l.cai) { l.fim = true; l.a.tocar('Attack', { vel: 1.1, impacto: () => l.b.tocar('Death', { manter: true }) }); } else x[0].tocar('Attack', { vel: 1.1, impacto: () => { x[1].tocar('Hit'); if (l.n % 3 === 0) som?.tocar('bloqueio', { vol: .16 }); } }); }
      for (const a of todos) a.atualizar(dt, cam); luzes.forEach((l, i) => { l.intensity = (11 + Math.sin(t * 9 + i * 2) * 2.5 + Math.sin(t * 23 + i) * 1.5) * (1 - .35 * rampa(t, 6, 13)); });
    }, dispose() { for (const a of todos) a.dispose(); soltar(cena, o); } };
}

// ---------------- 4. o perdão ----------------
export function perdao() {
  const cena = new THREE.Scene(), luz = iluminar(cena, { cor: 0xffc890, intensidade: .3, ceu: 0x7a86b8, chao: 0x2a2838, ambiente: .6, direcao: [3, 9, -7], area: 22, fundo: 0x0e1222, neblina: [34, 150] }), frio = new THREE.Color(0x0e1222), quente = new THREE.Color(0x5c4a68);
  const est = estrelas(cena, 260, 320), o = new Obra(cena, null); for (let i = -12; i < 12; i++) for (let j = -24; j < 8; j++) { const tapete = Math.abs(i * 1.5 + .75) < 2.2; o.cx(i * 1.5 + .75, -.5 + hash(i, j) * .05, j * 1.5, 1.47, .5, 1.47, tapete ? mix('B49A78', 'A08462', hash(i, j, 7)) : mix('6A6488', '5A5478', hash(i, j, 2))); }
  o.cx(0, -.7, -20, 160, .5, 120, '3A3654'); for (const s of [-1, 1]) for (let i = 1; i < 6; i++) { o.asset('broken-column', { whole: true, height: 5, radius: .42, stone: material('reboco', '7466A6') }, { x: s * 8.2, y: 0, z: 2 - i * 6, col: false }); o.cx(s * 8.2, 5, 2 - i * 6, 1, .24, 1, 'C9A15A'); o.asset('banner', { style: 'wall', emblem: 'sun', height: 2.6, color: material('pano', i % 2 ? '8E2F4A' : '4A3A86'), emblemColor: material('pano', 'E2B657') }, { x: s * 7.72, y: 1.9, z: 2 - i * 6, rot: -s * Math.PI / 2, col: false }); if (i < 5) o.asset('plant-pot', { plant: 'bush', height: 1.3, pot: material('reboco', 'C9A15A') }, { x: s * 8.2, y: 0, z: -1 - i * 6, col: false }); } o.finalizar();
  const gf = new GrandeFarol(cena, 0, 0, -36, { h: 33, r: 5.6, alcance: 100, abre: 9 }); gf.forca = 1.5; horizonte(cena, [[-19, -30, .45], [20, -32, .5], [-27, -44, .6], [29, -48, .62], [-15, -58, .6], [16, -60, .6], [-40, -34, .55], [42, -36, .55]].map(([x, z, e], i) => ({ x, z, e, t: (i * 2 + 1) % 5 })), 'pr4');
  const pts = [], r = sorteador('pr4'); for (const s of [-1, 1]) for (let i = 0; i < 74; i++) pts.push({ x: s * r.entre(9.6, 16), y: 0, z: r.entre(-28, 1), rot: -s * r.entre(.9, 1.5) }); const gente = new Plateia(cena, pts, 'pr4'); gente.animo = 0;
  const h = ajoelhado(.05); h.position.set(-1.5, .02, -.6); h.scale.setScalar(1.45); h.rotation.y = Math.PI - .5; cena.add(h); const reb = new THREE.PointLight(0xffd090, 0, 14, 1.2); reb.position.set(-1, 4.2, -4.4); cena.add(reb); const lua = new THREE.PointLight(0xe8dcd8, 40, 13, 1.3); lua.position.set(2.6, 3.4, 4); cena.add(lua);
  const po = new Particulas(cena, { n: 90, cor: 'FFD98A', tam: .035, nascer: (p) => { p.x = (Math.random() - .5) * 14; p.z = 5 - Math.random() * 18; p.y = Math.random() * 6; }, mover(p, dt, t) { p.y += .25 * dt; p.x += Math.sin(t * .5 + p.f) * .2 * dt; p.e = this.k ?? 0.001; if (p.y > 6) p.y = 0; } });
  return { cena, dur: 14, camera: { de: [[3.6, 1.7, 7.4], [-.2, 4.7, -12]], para: [[2.7, 1.6, 6.4], [-.1, 5.2, -12]], fov: 51, ideal: 2 }, aoEntrar(jogo) { this.som = jogo.audio; this.tocou = false; },
    atualizar(dt, t) {
      const pisca = t > 3.6 && t < 4.6 ? (Math.sin(t * 40) > .2 ? .35 : .05) : 0, k = Math.max(pisca, rampa(t, 4.6, 6.4)); if (t > 4.6 && !this.tocou) { this.tocou = true; this.som?.tocar('sino', { vol: .45 }); this.som?.tocar('multidao', { vol: .16 }); }
      gf.brilho(k); gf.g.rotation.y = .55 + Math.max(0, t - 4.6) * .14; reb.intensity = k * 34; luz.sol.intensity = .3 + k * 2; luz.hemi.intensity = .6 + k * 1.1; cena.background.lerpColors(frio, quente, k); cena.fog.color.copy(cena.background); est.material.opacity = .8 - k * .5; gente.animo = rampa(t, 5.4, 8) * .7; gente.atualizar(dt); po.k = Math.max(.001, rampa(t, 5, 8)); po.atualizar(dt); h.userData.cabeca.rotation.x = .75 - rampa(t, 6, 8.5) * .95;
    }, dispose() { soltar(cena, o); } };
}

// ---------------- 5. dentro do Farol ----------------
const LETRAS = { A: '01110 10001 10001 11111 10001 10001 10001', C: '01111 10000 10000 10000 10000 10000 01111', F: '11111 10000 10000 11110 10000 10000 10000', L: '10000 10000 10000 10000 10000 10000 11111', M: '10001 11011 10101 10101 10001 10001 10001', O: '01110 10001 10001 10001 10001 10001 01110', P: '11110 10001 10001 11110 10000 10000 10000', R: '11110 10001 10001 11110 10100 10010 10001', S: '01111 10000 10000 01110 00001 00001 11110', T: '11111 00100 00100 00100 00100 00100 00100' };
/** Placa de latão com letras em blocos. */
function placa(o, x, y, z, texto, w = 1.2, q = .0195) {
  o.cx(x, y, z, w, .27, .05, '5A3F1E'); o.cx(x, y + .015, z + .012, w - .03, .24, .05, 'E2B657'); for (const s of [-1, 1]) o.cx(x + s * (w / 2 - .035), y + .12, z + .03, .025, .025, .04, '5A3F1E');
  const n = texto.length * 6 - 1; [...texto].forEach((l, i) => LETRAS[l].split(' ').forEach((lin, j) => { for (let k = 0; k < 5; k++) if (lin[k] === '1') o.cx(x + (i * 6 + k - n / 2 + .5) * q, y + .2 - j * q - q * .5, z + .035, q, q, .03, '24160C'); }));
}
/** Alavanca com punho em T. Gira em x: negativo = para cima, positivo = baixada. */
function alavanca(cena, x, y, z, cor) { const p = new Obra(null, null, { bloco: 0 }); p.cx(0, -.035, .22, .07, .07, .46, 'A9B0BA'); p.cx(0, -.05, 0, .16, .1, .1, FERRO); p.cx(0, -.045, .46, .34, .09, .09, cor); for (const s of [-1, 1]) p.cx(s * .18, -.055, .46, .04, .11, .11, 'E2B657'); const m = p.unica(), g = new THREE.Group(); g.add(m); g.position.set(x, y, z); cena.add(g); return g; }
/** Mão direita vista de costas, fechada sobre a barra, com o anel da capital. A origem é o centro da barra. */
function mao() {
  const v = new Voxels(), P = 'E0AE8C', S = 'BE8768', N = 'F0CDB4';
  v.box(-9, -13, 3, 9, 1, 9, P); v.box(-8, -15, 3, 8, -13, 9, P); v.box(-9, -13, 2, 9, 0, 3, S);
  for (let i = 0; i < 4; i++) { const x = -9 + i * 4.6 | 0, h = [5, 7, 6, 4][i]; v.box(x, 0, 3, x + 4, h - 1, 9, P); v.box(x, h - 1, -4, x + 4, h + 1, 8, P); v.box(x, -3, -7, x + 4, h, -4, P); v.box(x, h - 2, 8, x + 4, h, 9, N); if (i < 3) v.box(x + 4, -1, 3, x + 5, h - 1, 7, S); }
  v.box(-13, -9, 1, -9, -3, 7, P); v.box(-13, -6, -5, -9, -3, 2, P);   // polegar por baixo da barra
  v.box(-1, 0, 8, 5, 4, 10, 'FFC83A'); v.box(-1, 0, 2, 0, 4, 10, 'FFC83A'); v.box(-2, -1, 10, 6, 6, 12, 'FFC83A'); v.box(-1, 0, 12, 5, 5, 13, 'FFF0A0'); v.box(0, 1, 12, 4, 4, 14, 'B8202A');   // anel com sinete
  v.box(-7, -20, 2, 7, -15, 9, P);
  v.box(-10, -25, -1, 10, -19, 12, 'FFD15A'); v.box(-11, -23, -2, 11, -21, 13, 'B8842A'); for (let y = -90; y < -25; y++) { const w = 11 + Math.floor((-25 - y) * .1); v.box(-w, y, -2 - (w - 11), w, y + 1, 13 + (w - 11), y % 14 === 0 ? 'E2B657' : (y + 90) % 14 < 2 ? '3A1E52' : '5A2E7A'); }
  const m = mesh(v, { size: .0155, origin: 'none' }); m.castShadow = true; m.receiveShadow = true; return m;
}
export function segredo() {
  const cena = new THREE.Scene(), luz = iluminar(cena, { cor: 0x8fa4e8, intensidade: .5, ceu: 0x8a7a90, chao: 0x3a2c28, ambiente: .8, direcao: [-4, 9, -5], area: 16, fundo: 0x10152a, neblina: [40, 150] });
  const o = new Obra(cena, null, { bloco: 0 }), Z = -2, J = { x: .78, y0: 1.32, y1: 2.5 };
  // parede de pedra com o vão da janela
  for (let j = -6; j < 22; j++) for (let i = -9; i < 9; i++) { const a = .34, x = i * .7 + (j % 2 ? .35 : 0), y = j * a - .4; for (const [x0, x1] of (() => { const p = [x, x + .7]; if (y + a <= J.y0 - .02 || y >= J.y1 + .02 || p[1] <= -J.x || p[0] >= J.x) return [p]; const l = []; if (p[0] < -J.x) l.push([p[0], -J.x]); if (p[1] > J.x) l.push([J.x, p[1]]); return l; })()) if (x1 - x0 > .02) o.cx((x0 + x1) / 2, y, Z - .2, x1 - x0 - .015, a - .015, .5 + hash(i, j) * .05, mix('7A7078', '5E5662', hash(i, j, 3))); }
  for (const [x, y, w, a] of [[0, -3, 14, 3 + J.y0], [0, J.y1, 14, 6], [-3.9, 0, 6.2, 4], [3.9, 0, 6.2, 4]]) o.cx(x, y, Z - .34, w, a, .1, '2E2630');   // fundo: sem luz pelas juntas
  o.cx(0, J.y0 - .13, Z + .02, J.x * 2 + .3, .15, .68, 'B58A4A'); o.cx(0, J.y1, Z + .02, J.x * 2 + .3, .15, .62, 'B58A4A'); for (const s of [-1, 1]) o.cx(s * (J.x + .06), J.y0, Z + .02, .13, J.y1 - J.y0, .62, '8E6A38');
  for (let i = 0; i < 9; i++) o.cx((i - 4) * .8, -1.4, .2, .78, .1, 5, i % 2 ? '5F4630' : '6E5238');
  // painéis
  for (const s of [-1, 1]) { const x = s * 1.62; o.cx(x, .88, Z + .1, 1.34, 1.86, .1, '3E2C22'); o.cx(x, .93, Z + .13, 1.24, 1.76, .1, '6A4A32'); placa(o, x, 2.36, Z + .2, s < 0 ? 'COMPORTAS' : 'FAROL', 1.18); o.cx(x, 1.1, Z + .2, .3, 1.12, .06, '2A2C34'); o.cx(x, 1.16, Z + .22, .1, 1, .06, '0C0D12'); for (const [a, b] of [[-.11, 1.13], [.11, 1.13], [-.11, 2.17], [.11, 2.17]]) o.cx(x + a, b, Z + .25, .03, .03, .03, 'E2B657'); }
  // visor de água quase vazio ao lado das comportas; lâmpada ao lado do farol
  o.cx(-2.1, 1.1, Z + .2, .16, 1.12, .08, 'C9A15A'); o.cx(-2.1, 1.14, Z + .24, .1, 1.04, .06, '16202C'); o.cx(-2.1, 1.14, Z + .25, .1, .16, .06, '4FA8E0', { brilho: true }); for (let i = 0; i < 6; i++) o.cx(-2, 1.24 + i * .17, Z + .27, .06, .015, .03, 'F4E4C4');
  for (const x of [-2.1, 2.1]) o.cx(x, 2.63, Z + .1, .14, 2.4, .14, x < 0 ? '3F6E8C' : 'B06A3A'); o.cx(2.1, 1.5, Z + .2, .22, .3, .08, 'C9A15A');
  lanternaFixa(o, -2.62, 2.5, Z + .5, 'F6B24A', .7); o.cx(-2.62, 2.84, Z + .5, .03, 1.4, .03, MADE);
  // lá fora, bem abaixo: a praça
  for (let i = -16; i < 16; i++) for (let j = 0; j < 22; j++) o.cx(i * 3 + 1.5, -6.5, -14 - j * 3, 2.94, .5, 2.94, Math.abs(i * 3 + 1.5) < 4 ? mix('B49A78', '9C8260', hash(i, j, 7)) : mix('5E5884', '4E4872', hash(i, j, 2))); o.cx(0, -6.9, -100, 400, .4, 200, '2E2C48'); o.finalizar();
  const lampada = [0, 1].map((k) => { const p = new Obra(null, null, { bloco: 0 }); p.cx(0, 0, 0, .13, .17, .08, k ? 'FFE08A' : '3A3430', { brilho: !!k }); const m = p.unica(false); m.position.set(2.1, 1.56, Z + .27); cena.add(m); return m; });
  horizonte(cena, [[-34, -84], [-20, -92], [-8, -88], [6, -94], [18, -88], [32, -92], [46, -84], [-48, -88]].map(([x, z], i) => ({ x, z, y: -6.5, e: .32, t: i % 5 })), 'pr5'); estrelas(cena, 200, 320);
  const h = ajoelhado(.05); h.scale.setScalar(2.9); h.position.set(.25, -6, -31); h.rotation.y = .5; h.userData.cabeca.rotation.x = .7; cena.add(h);
  const abaixada = alavanca(cena, -1.62, 1.66, Z + .24, 'A8322A'), a = alavanca(cena, 1.62, 1.66, Z + .24, 'A8322A'), BAIXA = .72; abaixada.rotation.x = BAIXA; const m = mao(); cena.add(m);
  const sala = new THREE.PointLight(0xffb060, 9, 9, 1.5); sala.position.set(-1.5, 2.9, .3); cena.add(sala); const sala2 = new THREE.PointLight(0xffc890, 6, 7, 1.5); sala2.position.set(1.7, 2.7, .4); cena.add(sala2);
  const foco = new THREE.SpotLight(0xffd890, 0, 90, .15, .5, .6); foco.position.set(0, 26, -10); foco.target = h; cena.add(foco);
  const fm = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide }), fg = new THREE.CylinderGeometry(.3, 3.6, 38, 12, 1, true), fc = new Float32Array(fg.attributes.position.count * 3); for (let i = 0; i < fc.length / 3; i++) { const k = fg.attributes.position.getY(i) > 0 ? .032 : .015; fc.set([k, k * .8, k * .45], i * 3); } fg.setAttribute('color', new THREE.BufferAttribute(fc, 3));
  const facho = new THREE.Group(); for (const e of [.5, .7, .88, 1.04]) { const q = new THREE.Mesh(fg, fm); q.scale.set(e, 1, e); q.userData.meu = true; facho.add(q); } { const A = new THREE.Vector3(0, 26, -10), B = new THREE.Vector3(.25, -6, -31); facho.position.copy(A).add(B).multiplyScalar(.5); facho.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), A.clone().sub(B).normalize()); } cena.add(facho);
  const p = new THREE.Vector3(); let clac = false;
  const mover = (t) => {
    const k = rampa(t, 2.2, 4.4), ang = -BAIXA + k * BAIXA * 2, l = rampa(t, 4.5, 5.6); a.rotation.x = ang; p.set(0, 0, .46).applyEuler(a.rotation).add(a.position); m.position.copy(p); m.rotation.set(-.42 + k * .34, 0, .42 - k * .06);
    lampada[0].visible = l < .1; lampada[1].visible = l >= .1; foco.intensity = l * 75; fm.opacity = l; luz.sol.intensity = .5 + l * .5;
  }; mover(0);
  return { cena, dur: 17, camera: { de: [[.1, 2.5, 1.75], [.06, 1.62, Z]], para: [[0, 2.42, 1.35], [0, 1.62, Z]], fov: 46, ideal: 1.72 }, aoEntrar(jogo) { this.som = jogo.audio; clac = false; },
    atualizar(dt, t) { mover(t); sala.intensity = 9 + Math.sin(t * 7) * .5; if (t > 4.35 && !clac) { clac = true; this.som?.tocar('martelo', { vol: .7, tom: .35 }); this.som?.tocar('bloqueio', { vol: .5, tom: .4 }); this.som?.tocar('sino', { vol: .3, tom: .5 }); } },
    dispose() { foco.dispose(); soltar(cena, o); } };
}
