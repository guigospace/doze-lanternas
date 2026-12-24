// teatro.js — a Casa dos Lances: palco, plateia instanciada, luzes e reações.
import * as THREE from 'three';
import { Voxels, mesh, materials } from 'guigo-voxel-engine';
import { sorteador, amortecer, limitar } from '../../core/util.js';

export const ALTURA_PALCO = 1.1;
export const LUGAR = { jogador: { x: 1.8, z: -1.3 }, benvinda: { x: -2, z: -1.7 }, coxia: { x: 8.6, z: -4.4 } };
const COR = { carisma: 'F0A63A', intimidacao: 'E8432B', astucia: '4FC2A0' };
const S = .1;

/** Uma pessoa sentada, com extravagância diferente em cada variante (voxel de 6 cm, olha para +Z). */
function espectador(i) {
  const v = new Voxels(), pele = ['C98E6B', 'F0D9C4', '8D5A3E', 'E2B08C', '5A3A2A', 'D9C7E8'][i], [a, b, c] = [['1F6F6A', 'F0A63A', 'F4E4C4'], ['7A3E8E', 'F2C14E', 'D8432B'], ['E8E2D0', 'D8432B', '2B2B33'], ['C0507A', 'F4E4C4', '4FB3BF'], ['2F4F8F', 'E0A458', 'F4E4C4'], ['3D8F7C', 'F28CA6', 'F0A63A']][i];
  v.box(-4, 0, -4, 5, 11, -3, '5A1A1E'); v.box(-4, 0, -4, 5, 1, 4, '4A1418');                     // poltrona
  v.box(-3, 1, -2, 4, 8, 2, a); v.box(-2, 3, 2, 3, 7, 3, b); v.box(-5, 3, -1, -3, 7, 2, a); v.box(4, 3, -1, 6, 7, 2, a);
  v.box(-3, 1, 0, 4, 3, 5, b); v.box(-4, 2, 2, -2, 4, 5, pele); v.box(3, 2, 2, 5, 4, 5, pele);     // colo e mãos
  v.box(-2, 9, -2, 3, 14, 3, pele); v.box(-1, 8, -1, 2, 9, 2, pele); v.set(-1, 12, 3, '20202A'); v.set(1, 12, 3, '20202A'); v.box(-1, 10, 3, 2, 11, 4, i % 2 ? 'A8282C' : '6B2430');
  if (i === 0) { v.cylinder(0, 0, 14, 15, 5.5, b); v.box(-2, 15, -2, 3, 18, 3, a); v.box(-2, 15, 3, 3, 16, 4, c); }          // aba larga
  if (i === 1) { for (let k = 0; k < 9; k++) v.box(-3 + (k >> 2), 14 + k, -2, 4 - (k >> 2), 15 + k, 3, k % 3 ? a : b); }      // coque-torre
  if (i === 2) { v.ellipsoid(-4, 13, 0, 3, 3, 3, c); v.ellipsoid(4, 13, 0, 3, 3, 3, c); v.box(-3, 14, -3, 4, 15, 3, c); }     // dois pompons
  if (i === 3) { v.box(-3, 14, -3, 4, 16, 3, c); v.line(2, 15, 0, 6, 23, -2, 1.2, .5, b); v.line(2, 15, 0, 3, 24, -4, 1, .5, a); } // plumas
  if (i === 4) { for (let x = -7; x < 8; x++) { const h = 13 - Math.abs(x); if (Math.abs(x) > 2) v.box(x, 7, -3, x + 1, 7 + h / 1.6, -2, x % 2 ? b : c); } v.box(-2, 14, -2, 3, 15, 3, '3B3B4A'); } // gola em leque
  if (i === 5) { v.box(-3, 13, -3, 4, 15, 3, b); v.box(-4, 9, -3, -2, 15, 1, b); v.box(3, 9, -3, 5, 15, 1, b); v.box(-2, 11, 3, 3, 13, 4, c); } // máscara de óculos
  return v.geometry({ size: .06 });
}
function paleta() {   // a placa de lance que a plateia ergue
  const v = new Voxels(); v.box(0, 0, 0, 1, 8, 1, '6B4423'); for (let x = -4; x < 5; x++) for (let y = -4; y < 5; y++) if (x * x + y * y < 20) v.set(x, 12 + y, 0, x * x + y * y > 12 ? 'D8432B' : 'F4E4C4'); return v.geometry({ size: .06 });
}
function lanternaPapel(cor) {
  const v = new Voxels(); v.ellipsoid(0, 6, 0, 5, 6, 5, (x, y) => (y % 3 === 0 ? 'C9762A' : cor), true); v.box(-3, 0, -3, 4, 1, 4, '3A2A22'); v.box(-3, 12, -3, 4, 13, 4, '3A2A22'); v.box(0, 13, 0, 1, 34, 1, '2A2018'); return v.geometry({ size: .06 });
}

export function criarTeatro(cena) {
  const r = sorteador('casa-dos-lances'), descartar = [], add = (m, x = 0, y = 0, z = 0) => { m.position.set(x, y, z); cena.add(m); descartar.push(m.geometry); return m; };
  const inst = (geo, n, tam = .06) => { const m = new THREE.InstancedMesh(geo, materials(tam), n); m.frustumCulled = false; cena.add(m); descartar.push(geo, m); return m; };
  cena.background = new THREE.Color(0x0b0e1a); cena.fog = new THREE.Fog(0x0b0e1a, 22, 46);

  // ---- palco ----
  const p = new Voxels();
  p.box(-95, 0, -80, 95, 10, 24, '2A1B22'); p.box(-95, 10, -80, 95, 11, 24, (x, y, z) => { const a = Math.hypot(x - 18, z + 13); return a < 26 ? (Math.floor(a / 3) % 2 ? 'C9762A' : '7A2A24') : ((x >> 3) + (z >> 3)) & 1 ? '3B2A3A' : '4A3346'; });
  p.box(-95, 1, 24, 95, 10, 25, (x, y) => (y === 9 || y === 1 ? 'F0A63A' : (Math.abs(x) % 12 < 6 ? 'A8282C' : '7A1A1F')));
  const palco = add(mesh(p, { size: S, origin: 'none' })); palco.castShadow = false;
  const c = new Voxels();   // cortina de fundo, com um vão no meio
  for (let x = -66; x < 66; x++) { const d = Math.round(Math.sin(x * .55) * 1.4 + Math.sin(x * .21)), vao = Math.max(0, 40 - Math.abs(x) * 1.15); c.box(x, Math.round(vao), d, x + 1, 62, d + 2, d > 0 ? 'B02A2A' : d < -1 ? '5E1218' : '8A1C22'); if (vao > 0) c.box(x, Math.round(vao), d, x + 1, Math.round(vao) + 2, d + 2, 'F0A63A'); }
  for (const l of [-1, 1]) for (let i = 0; i < 3; i++) for (let k = 0; k < 13; k++) { const x = l * (58 + i * 4 + k) - (l < 0 ? 1 : 0), z = 12 + i * 15 + Math.round(Math.sin(k * .8) * 1.4); c.box(x, 0, z, x + 1, 62, z + 2, k % 5 === 0 ? '17404A' : k % 2 ? '1F5560' : '1B4A55'); }   // pernas laterais
  add(mesh(c, { size: .15, origin: 'none' }), 0, ALTURA_PALCO, -7.6).castShadow = false;
  const f = new Voxels();   // mural atrás do vão: a etiqueta de lote gigante
  f.box(-38, 0, 0, 38, 42, 1, '1D2440'); for (let y = 4; y < 40; y++) { const l = y > 30 ? 40 - y : 13; f.box(-l, y, 1, l, y + 1, 2, 'E2CB9D'); } f.box(-2, 33, 2, 2, 36, 3, '1D2440'); f.box(-10, 6, 2, 10, 7, 3, '7A5A3A'); f.box(-10, 17, 2, 10, 18, 3, '7A5A3A'); for (let i = 0; i < 12; i++) f.box(-9 + (i % 6) * 3, 9 + (i > 5 ? 4 : 0), 2, -7 + (i % 6) * 3, 11 + (i > 5 ? 4 : 0), 3, 'D8432B', true);
  add(mesh(f, { size: .15, origin: 'none' }), 0, ALTURA_PALCO, -8.6);
  const k = new Voxels();   // boca de cena
  for (const s of [-1, 1]) { const x0 = s < 0 ? -78 : 66; k.box(x0, 0, 0, x0 + 12, 64, 6, (x, y) => (y % 16 < 2 ? 'F0A63A' : '1F3F4A')); k.box(x0 - 2, 0, -1, x0 + 14, 4, 8, 'C98A3A'); k.box(x0 - 2, 58, -1, x0 + 14, 62, 8, 'C98A3A'); }
  for (let x = -78; x < 78; x++) { const h = 62 - Math.round(7 * (1 - (x / 78) ** 2) * -1); k.box(x, 58 + Math.round(4 * Math.cos(x * .16)), 1, x + 1, h + 6, 5, x % 13 === 0 ? 'F0A63A' : '1F3F4A'); }
  add(mesh(k, { size: .15, origin: 'none' }), 0, 0, 2.2);
  const est = new Voxels();   // estrado redondo do lote e púlpito
  est.cylinder(18, 0, 0, 2, 11, 'F4E4C4'); est.cylinder(18, 0, 2, 3, 10, (x, y, z) => (Math.hypot(x - 18, z) > 8 ? 'D8432B' : '2B2B33'));
  add(mesh(est, { size: S, origin: 'none' }), 0, ALTURA_PALCO, LUGAR.jogador.z);
  const pul = new Voxels();   // púlpito de leiloeira
  pul.box(-9, 0, -4, 9, 2, 5, 'C98A3A'); pul.box(-7, 2, -3, 7, 28, 4, (x, y) => (Math.abs(x) + Math.abs(y - 15) < 9 ? 'F0A63A' : '1F6F6A')); pul.box(-9, 28, -4, 9, 30, 6, 'E2CB9D'); pul.box(-4, 30, -1, 3, 31, 2, 'F4E4C4'); pul.box(4, 30, 0, 8, 31, 4, '6B4423');
  const pulpito = add(mesh(pul, { size: .035 }), LUGAR.benvinda.x + .18, ALTURA_PALCO, LUGAR.benvinda.z + .55); pulpito.rotation.y = .28;
  const mt = new Voxels();   // o Arrematador: martelo gigante que cai quando o tempo acaba
  mt.box(-2, -46, -2, 2, 0, 2, '8B5A2B'); mt.box(-16, -60, -7, 16, -44, 7, (x) => (Math.abs(x) > 11 ? 'F0A63A' : 'A8743E')); mt.box(-3, -2, -3, 3, 3, 3, 'C9A227');
  const martelo = add(mesh(mt, { size: S, origin: 'none' }), 0, 10, -5.6);
  const cam = new Voxels();   // câmera de estúdio sobre trilho
  cam.box(-4, 0, -4, 5, 2, 5, '3B3B4A'); cam.box(0, 2, 0, 1, 18, 1, '9AA0B5'); cam.box(-4, 18, -8, 5, 26, 6, '2B2B33'); cam.cylinder(0, -10, 0, 0, 1, '2B2B33'); cam.box(-2, 20, -11, 3, 25, -8, '1A1A22'); cam.box(-1, 21, -12, 2, 24, -11, 'E8432B', true); cam.box(-3, 26, -4, 3, 30, 0, '3B3B4A');
  const camera = add(mesh(cam, { size: .06 }), 4.6, 0, 4);

  // ---- colunas de lance: três medidores de luz no cenário + lâmpadas da boca de cena ----
  const caixa = new Voxels(); caixa.box(0, 0, 0, 4, 2, 2, 'FFFFFF', true); const lamp = new Voxels(); lamp.box(0, 0, 0, 2, 2, 2, 'FFFFFF', true);
  const NIVEIS = 14, colunas = inst(caixa.geometry({ size: S }), NIVEIS * 3, S), lamps = inst(lamp.geometry({ size: .08 }), 64, .08), M = new THREE.Matrix4(), co = new THREE.Color();
  ['carisma', 'intimidacao', 'astucia'].forEach((id, i) => { for (let j = 0; j < NIVEIS; j++) colunas.setMatrixAt(i * NIVEIS + j, M.makeTranslation(-6.6 + i * .65, ALTURA_PALCO + .4 + j * .28, -6.2)); });
  for (let i = 0; i < 64; i++) { const a = i / 63, x = -10 + a * 20; lamps.setMatrixAt(i, M.makeTranslation(x, 8.55 + .6 * Math.cos(x / .15 * .16), 3.05)); }
  const suporte = new Voxels(); suporte.box(-12, 0, 0, 12, 46, 2, '1D2440'); suporte.box(-13, 0, -1, 13, 3, 4, 'C98A3A'); add(mesh(suporte, { size: S, origin: 'none' }), -5.95, ALTURA_PALCO, -6.55);

  // ---- lanternas penduradas: doze, uma por distrito ----
  const lant = inst(lanternaPapel('F6B24A'), 12); for (let i = 0; i < 12; i++) lant.setMatrixAt(i, M.makeTranslation(-7.7 + i * 1.4, 6.1 + Math.abs(i - 5.5) * .16, -3.6));

  // ---- sala ----
  const s = new Voxels();
  for (let i = 0; i < 13; i++) s.box(-46, 0, i * 5, 46, 1 + i, i * 5 + 5, (x) => (Math.abs(x) < 3 ? '8A1C22' : '1B1A2C'));
  s.box(-46, 0, -14, 46, 1, 0, '15131F'); s.box(-48, 0, -4, -46, 40, 68, '1A2446'); s.box(46, 0, -4, 48, 40, 68, '1A2446'); s.box(-48, 0, 66, 48, 40, 68, (x, y) => (y % 12 < 1 ? 'C98A3A' : '1A2446'));
  for (const l of [-1, 1]) for (const y of [12, 23]) { const x0 = l < 0 ? -46 : 38; s.box(x0, y, 4, x0 + 8, y + 1, 50, '4A3346'); s.box(l < 0 ? -39 : 38, y + 1, 4, l < 0 ? -38 : 39, y + 4, 50, (x, yy, z) => (z % 8 < 1 || yy === y + 3 ? 'F0A63A' : '7A1A1F')); }
  add(mesh(s, { size: .25, origin: 'none' }), 0, -.2, 5.4).castShadow = false;

  // ---- plateia ----
  const lugares = [];
  for (let i = 0; i < 12; i++) for (let j = -11; j <= 11; j++) if (Math.abs(j) > 0 && r() > .06) lugares.push({ x: j * .9 + (i % 2 ? .2 : -.2), y: .05 + i * .25, z: 6.1 + i * 1.25, g: Math.PI });
  for (const l of [-1, 1]) for (const y of [3.05, 5.8]) for (let j = 0; j < 9; j++) lugares.push({ x: l * 10.2, y, z: 7.2 + j * 1.2, g: l < 0 ? Math.PI * .68 : -Math.PI * .68 });
  const grupos = Array.from({ length: 6 }, () => []); lugares.forEach((q) => { Object.assign(q, { f: r() * 6.28, lim: r(), v: r.entre(.8, 1.25), e: r.entre(.92, 1.1) }); grupos[r.int(0, 5)].push(q); });
  const gente = grupos.map((g, i) => { const m = inst(espectador(i), g.length); m.receiveShadow = true; return m; }), pal = inst(paleta(), lugares.length);

  // ---- luz ----
  const hemi = new THREE.HemisphereLight(0x7d86c8, 0x3a2430, 1.15); cena.add(hemi);
  const foco = (x, z, alvo, forca, sombra) => { const l = new THREE.SpotLight(0xfff0d0, forca, 30, .3, .5, 1.1); l.position.set(x, 11, z); l.target.position.set(alvo.x, 1, alvo.z); if (sombra) { l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -.0008; l.shadow.normalBias = .03; } cena.add(l, l.target); return l; };
  const fJog = foco(4.5, 6, LUGAR.jogador, 105, true), fBen = foco(-4.5, 6, LUGAR.benvinda, 105, false), contra = foco(0, -6.8, { x: 0, z: -1 }, 60, false);
  const sala = new THREE.PointLight(0xffc080, 60, 34, 1.15); sala.position.set(0, 7.4, 6); cena.add(sala);
  const feixe = (l, op) => { const h = l.position.distanceTo(l.target.position), g = new THREE.ConeGeometry(1.5, h, 20, 1, true).translate(0, -h / 2, 0).rotateX(-Math.PI / 2), m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xffe2a8, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); m.position.copy(l.position); m.lookAt(l.target.position); cena.add(m); descartar.push(g, m.material); return m; };
  const cones = [feixe(fJog, .035), feixe(fBen, .025)];

  const est0 = { palmas: 0, riso: 0, espanto: 0, paletas: 0 }, alvoCor = new THREE.Color(0xfff0d0), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), Z = new THREE.Vector3();
  const nivel = { carisma: 0, intimidacao: 0, astucia: 0 }, visto = { ...nivel };
  let t = 0, queda = 0, medidor = -1, penumbra = 0, penAlvo = 0;
  return {
    estado: est0, nivel, camera, martelo,
    /** Reação que se dissipa: palmas, riso, espanto, paletas (0..1). */
    reagir(o) { for (const [a, b] of Object.entries(o)) est0[a] = Math.max(est0[a], b); },
    corDoFoco(cor) { alvoCor.set(cor || 0xfff0d0); },
    /** Apaga a sala e deixa só o foco do jogador (0..1). */
    escurecer(v) { penAlvo = v; },
    bater() { queda = 1; },
    atualizar(dt) {
      t += dt;
      est0.palmas = Math.max(0, est0.palmas - dt * .28); est0.riso = Math.max(0, est0.riso - dt * .7); est0.espanto = Math.max(0, est0.espanto - dt * .4); est0.paletas = Math.max(0, est0.paletas - dt * .2);
      penumbra = amortecer(penumbra, penAlvo, 3, dt); fJog.color.lerp(alvoCor, Math.min(1, dt * 3)); cones[0].material.color.copy(fJog.color); fJog.intensity = 105 + 50 * est0.palmas; fBen.intensity = 105 * (1 - penumbra * .85); contra.color.copy(fJog.color); hemi.intensity = 1.15 * (1 - penumbra * .6); sala.intensity = 60 * (1 - penumbra * .8) + 40 * est0.palmas; cones[1].material.opacity = .025 * (1 - penumbra);
      queda = Math.max(0, queda - dt * .55); const b = queda > .75 ? (1 - queda) / .25 : queda / .75; martelo.rotation.z = Math.sin(t * .5) * .03 + b * .55 * Math.sign(1); martelo.position.y = 10 - Math.sin(b * Math.PI / 2) * .5;
      let np = 0;
      grupos.forEach((g, i) => { g.forEach((q, j) => {
        const pulo = est0.riso * Math.abs(Math.sin(t * 13 * q.v + q.f)) * .1 + est0.palmas * Math.abs(Math.sin(t * 9 * q.v + q.f)) * .14 + Math.sin(t * 1.4 * q.v + q.f) * .008, tras = -est0.espanto * .22 * q.v + est0.riso * Math.sin(t * 7 + q.f) * .12;
        E.set(tras, q.g + Math.sin(t * .5 + q.f) * .08, Math.sin(t * 6 * q.v + q.f) * .07 * (est0.riso + est0.palmas * .6)); Q.setFromEuler(E); P.set(q.x, q.y + pulo, q.z); Z.setScalar(q.e); gente[i].setMatrixAt(j, M.compose(P, Q, Z));
        const sobe = limitar((est0.paletas - q.lim * .85) * 6, 0, 1); if (sobe > 0) { P.y += .15 + sobe * .75; P.x += q.g > 0 ? -.3 : .3; E.set(0, q.g, Math.sin(t * 5 * q.v + q.f) * .2); Q.setFromEuler(E); pal.setMatrixAt(np++, M.compose(P, Q, Z)); }
      }); gente[i].instanceMatrix.needsUpdate = true; });
      pal.count = np; pal.instanceMatrix.needsUpdate = true;
      const passo = Math.floor(t * 8); if (passo !== medidor) { medidor = passo; ['carisma', 'intimidacao', 'astucia'].forEach((id, i) => { visto[id] += Math.sign(Math.round(nivel[id] * NIVEIS) / NIVEIS - visto[id]) * Math.min(1 / NIVEIS, Math.abs(nivel[id] - visto[id])); for (let j = 0; j < NIVEIS; j++) colunas.setColorAt(i * NIVEIS + j, co.set('#' + COR[id]).multiplyScalar(j < visto[id] * NIVEIS - .01 ? 1.3 : .13)); }); colunas.instanceColor.needsUpdate = true; for (let i = 0; i < 64; i++) lamps.setColorAt(i, co.set(0xffc96a).multiplyScalar((i + passo) % 4 < 2 || est0.palmas > .4 ? 1.2 : .3)); lamps.instanceColor.needsUpdate = true; }
    },
    sair() { for (const x of descartar) x.dispose?.(); },
  };
}
