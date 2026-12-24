// relevo.js — o continente de Meridara: 12 regiões + a capital, cada uma uma malha que se ergue sozinha.
import * as THREE from 'three';
import { Voxels, mesh, mix, hash, noise } from 'guigo-voxel-engine';
import { DISTRITOS } from '../../dados/distritos.js';
import { miniatura } from './miniaturas.js';
import { limitar, suave } from '../../core/util.js';
const GX = 284, GZ = 224, T = 0.1, MAR = 0.17;
const cel = ([x, y]) => [142 + (x - 50) * 2.6, 110 + (y - 46) * 1.92];
const SITIOS = [{ id: 0, bioma: 'capital', c: cel([50, 46]), base: 9, raio: 30 }, ...DISTRITOS.map((d) => ({ id: d.id, bioma: d.bioma, c: cel(d.mapa), raio: d.bioma === 'ilhas' ? 27 : 36, base: { deserto: 5, porto: 4, montanha: 13, ilhas: 4, cidade: 8, pantano: 3, jardim: 6, cidadealta: 9, terracos: 7, estepe: 6, gelo: 10, caverna: 8 }[d.bioma] }))];
const n2 = (x, z, e, s) => noise(x, 0, z, e, s);
/** Altura (em células) e cor do topo por bioma. */
const BIOMAS = {
  capital: { h: (x, z, d) => 9 - Math.floor(d / 11), c: (x, z, d) => (Math.floor(d / 4) % 3 === 0 ? 'D9BE94' : Math.floor(Math.atan2(z, x) * 6 / Math.PI) % 2 ? '7E9A5E' : 'E6D3AC') },
  deserto: { h: (x, z) => 4 + Math.sin((x + n2(x, z, 12, 4) * 18) * .32) * 1.8 + n2(x, z, 16, 5) * 4, c: (x, z, d, h) => mix('C98A42', 'F0C27A', h / 9 + hash(x, z) * .12), alto: (x, z) => (n2(x, z, 9, 71) > .8 ? 5 : 0), corAlto: 'B5653A' },
  porto: { h: (x, z) => 3.4 + n2(x, z, 14, 6) * 3, c: (x, z) => mix('6E6A5E', '8E7A66', n2(x, z, 6, 7) + hash(x, z) * .15) },
  montanha: { h: (x, z) => 7 + Math.pow(1 - Math.abs(n2(x, z, 13, 8) * 2 - 1), 1.6) * 17 + n2(x, z, 5, 9) * 3, c: (x, z, d, h) => (h > 19 ? 'F2F5F8' : h > 14 ? mix('6E7F9E', '9AA6B8', hash(x, z)) : mix('55704E', '6E7F7A', (h - 6) / 9)) },
  ilhas: { h: (x, z) => { const i = [[0, 0, 13], [-16, 11, 7], [14, 14, 8], [15, -13, 7], [-13, -15, 6]].some(([a, b, r]) => Math.hypot(x - a, z - b) < r + (n2(x, z, 5, 10) - .5) * 5); return i ? 4 + n2(x, z, 6, 11) * 2.4 : 1.6; }, c: (x, z, d, h) => (h < 3 ? mix('2E9AA4', '6AD0C4', n2(x, z, 4, 12)) : h < 5 ? 'F2DFB0' : '6FA85A') },
  cidade: { h: (x, z) => 7 + Math.floor(n2(x, z, 11, 13) * 3), c: (x, z) => (((x + 300) % 9 < 1.2 || (z + 300) % 9 < 1.2) ? 'CDBB92' : mix('8A8458', 'A89A66', n2(x, z, 7, 14))), casa: ['D9C9A3', '5B4A78'] },
  pantano: { h: (x, z) => (n2(x, z, 6, 15) > .53 ? 2 : 3 + n2(x, z, 5, 16) * 1.8), c: (x, z, d, h) => (h < 3 ? '3C5F5C' : mix('43552F', '6A7A3E', n2(x, z, 4, 17))) },
  jardim: { h: (x, z) => 5 + n2(x, z, 16, 18) * 3, c: (x, z) => { const f = Math.floor((x + n2(x, z, 20, 19) * 14 + 300) / 4) % 6; return f === 0 ? 'D77FA1' : f === 2 ? 'E8C25A' : f === 4 && hash(x, z) > .3 ? 'A98AD8' : mix('6B9A4A', '8FBF66', hash(x, z) * .5); } },
  cidadealta: { h: (x, z) => { const k = n2(x, z, 9, 20); return k > .56 ? 13 : k > .42 ? 9 : 5; }, c: (x, z, d, h) => (h > 11 ? '9AA05E' : h > 7 ? 'C98A66' : '9A5A4E') },
  terracos: { h: (x, z, d) => 4 + Math.floor(n2(x, z, 18, 21) * 6) * 1.6, c: (x, z, d, h) => (Math.floor(h) % 3 === 0 ? mix('D9A83A', 'F2CC62', hash(x, z)) : Math.floor(h) % 3 === 1 ? '7F9E42' : mix('C79A34', '6A8C3C', hash(x, z) * .4)) },
  estepe: { h: (x, z) => 4.5 + n2(x, z, 22, 22) * 4.5, c: (x, z) => mix('9AA24E', 'CDB96A', n2(x, z, 8, 23) + (hash(x, z) - .5) * .2) },
  gelo: { h: (x, z) => 9 + n2(x, z, 15, 24) * 7 - (Math.abs(n2(x, z, 12, 25) - .5) < .035 ? 5 : 0), c: (x, z, d, h) => (Math.abs(n2(x, z, 12, 25) - .5) < .05 ? '7FB4D8' : mix('D4E6F0', 'FFFFFF', hash(x, z) * .5 + h / 34)) },
  caverna: { h: (x, z) => 7 + Math.abs(n2(x, z, 8, 26) - .5) * 20, c: (x, z, d, h) => (hash(x, z, 5) > .985 ? '58D6B0' : mix('3A3158', '6A5C94', n2(x, z, 5, 27) + (h - 8) / 20)), brilho: (x, z) => hash(x, z, 5) > .985 },
};
const ARVORES = { deserto: [.006, 'cacto'], montanha: [.03, 'pinho'], ilhas: [.05, 'palma'], pantano: [.03, 'copa', '5B6B3A'], jardim: [.012, 'copa', '5A8A3E'], terracos: [.01, 'copa', '6A8C3C'], estepe: [.004, 'copa', '7F9A4A'], capital: [.02, 'copa', 'C8553D'], porto: [.012, 'caixa'], cidade: [.03, 'casa'], gelo: [.008, 'bloco'], cidadealta: [.012, 'copa', '9A7A3E'] };
function enfeite(v, tipo, x, y, z, cor) {
  const c = '5A3A22';
  if (tipo === 'cacto') { v.box(x, y, z, x + 1, y + 4, z + 1, '5F8F4E'); v.set(x + 1, y + 2, z, '5F8F4E'); }
  if (tipo === 'pinho') { v.set(x, y, z, c); v.box(x - 1, y + 1, z - 1, x + 2, y + 2, z + 2, '2F5A44'); v.set(x, y + 2, z, '3F7058').set(x, y + 3, z, '3F7058'); }
  if (tipo === 'palma') { v.box(x, y, z, x + 1, y + 4, z + 1, '8A6238'); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) v.set(x + a, y + 4, z + b, '4F9A4A').set(x + a * 2, y + 3, z + b * 2, '4F9A4A'); }
  if (tipo === 'copa') { v.set(x, y, z, c); v.box(x - 1, y + 1, z - 1, x + 2, y + 3, z + 2, (a, b, d) => mix(cor, 'F4E4C4', hash(a, b, d) * .2)); v.set(x, y + 3, z, cor); }
  if (tipo === 'casa') { v.box(x - 1, y, z - 1, x + 2, y + 2, z + 1, 'D9C9A3'); v.box(x - 1, y + 2, z - 1, x + 2, y + 3, z + 1, '5B4A78'); v.set(x, y, z + 1, 'FFC95E', true); }
  if (tipo === 'caixa') v.box(x, y, z, x + 2, y + 1, z + 2, hash(x, z) > .5 ? 'E07A3A' : '5A6672');
  if (tipo === 'bloco') v.box(x, y, z, x + 2, y + 2, z + 2, 'A8D0E8');
}
export function criarRelevo() {
  const grupo = new THREE.Group(), dono = new Int8Array(GX * GZ).fill(-1), alt = new Uint8Array(GX * GZ), folga = new Float32Array(GX * GZ), ix = (x, z) => x * GZ + z;
  for (let x = 0; x < GX; x++) for (let z = 0; z < GZ; z++) {
    const wx = x + (n2(x, z, 15, 1) - .5) * 17, wz = z + (n2(x, z, 15, 2) - .5) * 17; let a = 1e9, b = 1e9, s = null;
    for (const q of SITIOS) { const d = Math.hypot(wx - q.c[0], wz - q.c[1]) + (q.id === 0 ? 5 : 0); if (d < a) { b = a; a = d; s = q; } else if (d < b) b = d; }
    folga[ix(x, z)] = a - s.raio + (n2(x, z, 7, 3) - .5) * 12;
    if (folga[ix(x, z)] > 0 || b - a < 1.7) continue;
    const dx = x - s.c[0], dz = z - s.c[1], d = Math.hypot(dx, dz), B = BIOMAS[s.bioma]; let h = B.h(dx, dz, d) + (B.alto?.(dx, dz) || 0);
    h = s.base + (h - s.base) * suave(limitar((d - 11.5) / 7, 0, 1)); if (s.bioma !== 'ilhas') h = Math.max(2, h - Math.max(0, folga[ix(x, z)] + 5) * .4);
    dono[ix(x, z)] = s.id; alt[ix(x, z)] = Math.max(1, Math.round(h));
  }
  const de = (x, z) => (x < 0 || z < 0 || x >= GX || z >= GZ ? -1 : dono[ix(x, z)]), origem = new THREE.Vector3(-GX / 2 * T, 0, -GZ / 2 * T);
  const vs = SITIOS.map(() => new Voxels()), rs = SITIOS.map(() => new Voxels());
  for (let x = 0; x < GX; x++) for (let z = 0; z < GZ; z++) {
    const id = de(x, z); if (id < 0) continue; const s = SITIOS[id], v = vs[id], B = BIOMAS[s.bioma], h = alt[ix(x, z)], dx = x - s.c[0], dz = z - s.c[1], d = Math.hypot(dx, dz);
    let baixo = h - 1, borda = false; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { if (de(x + a, z + b) !== id) { baixo = 0; borda = true; } else baixo = Math.min(baixo, alt[ix(x + a, z + b)]); }
    const topo = B.alto?.(dx, dz) && d > 16 ? B.corAlto : B.c(dx, dz, d, h);
    for (let y = baixo; y < h; y++) v.set(x, y, z, y === h - 1 ? topo : y % 4 === 1 ? mix(topo, '3A2A22', .62) : mix(topo, '4A3424', .45), y === h - 1 && !!B.brilho?.(dx, dz));
    if (borda) rs[id].set(x, h, z, 'FFC04A', true);
    const A = ARVORES[s.bioma]; if (A && !borda && d > 14 && h > 2 && !(s.bioma === 'ilhas' && h < 4) && hash(x, z, 91) < A[0] && [[2, 0], [-2, 0], [0, 2], [0, -2]].every(([a, b]) => de(x + a, z + b) === id)) enfeite(v, A[1], x, h, z, A[2]);
  }
  const regioes = SITIOS.map((s, i) => {
    const g = new THREE.Group(), centro = new THREE.Vector3(origem.x + s.c[0] * T, s.base * T, origem.z + s.c[1] * T);
    const chao = mesh(vs[i], { size: T, origin: 'none', quantize: 22 }); chao.position.copy(origem); const aro = mesh(rs[i], { size: T, origin: 'none' }); aro.position.copy(origem); aro.castShadow = aro.visible = false;
    const mini = miniatura(s.id); mini.position.copy(centro); g.add(chao, aro, mini); grupo.add(g);
    return { id: s.id, grupo: g, aro, mini, centro, ergue: 0, alvo: 0 };
  });
  // mar: uma célula por texel, mais claro junto à costa; onde há terra, o tampo escuro da mesa
  const tela = Object.assign(document.createElement('canvas'), { width: GX, height: GZ }), c2 = tela.getContext('2d'), img = c2.createImageData(GX, GZ);
  for (let x = 0; x < GX; x++) for (let z = 0; z < GZ; z++) { const f = folga[ix(x, z)], k = (z * GX + x) * 4; let c; if (f <= 0) c = [30, 20, 18]; else { const t = limitar(Math.floor(f / 3.5) / 7 + (hash(x, z, 6) - .5) * .05, 0, 1); c = f < 1.6 ? [214, 232, 224] : [[58, 24], [140, 48], [158, 92]].map(([a, b]) => a + (b - a) * t); } img.data.set([...c, 255], k); }
  c2.putImageData(img, 0, 0); const tx = new THREE.CanvasTexture(tela); tx.magFilter = THREE.NearestFilter; tx.colorSpace = THREE.SRGBColorSpace;
  const mar = new THREE.Mesh(new THREE.PlaneGeometry(GX * T, GZ * T).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: tx })); mar.position.y = MAR; mar.receiveShadow = true;
  const bt = Object.assign(document.createElement('canvas'), { width: 142, height: 112 }), c3 = bt.getContext('2d'); c3.fillStyle = '#fff'; for (let i = 0; i < 150; i++) c3.fillRect(hash(i, 1) * 142 | 0, hash(i, 2) * 112 | 0, 2 + hash(i, 3) * 4 | 0, 1);
  const tb = new THREE.CanvasTexture(bt); tb.magFilter = THREE.NearestFilter; tb.wrapS = tb.wrapT = THREE.RepeatWrapping; const ondas = new THREE.Mesh(mar.geometry, new THREE.MeshBasicMaterial({ map: tb, transparent: true, opacity: .16, depthWrite: false })); ondas.position.y = MAR + .012; grupo.add(mar, ondas);
  // moldura laqueada
  const mol = new Voxels(), mx = GX / 4 + 3, mz = GZ / 4 + 3, corM = (x, y, z) => ((x + z + 400) % 12 === 0 && y === 3 ? 'F0A63A' : y === 3 ? 'B8341F' : '7E2014');
  mol.box(-mx, 0, -mz, mx, 4, -mz + 3, corM).box(-mx, 0, mz - 3, mx, 4, mz, corM).box(-mx, 0, -mz, -mx + 3, 4, mz, corM).box(mx - 3, 0, -mz, mx, 4, mz, corM);
  for (const [a, b] of [[-mx, -mz], [mx - 5, -mz], [-mx, mz - 5], [mx - 5, mz - 5]]) mol.box(a, 0, b, a + 5, 6, b + 5, (x, y) => (y === 5 ? 'F0A63A' : '5E170E')); const moldura = mesh(mol, { size: T * 2, origin: 'none' }); moldura.position.y = -.35; grupo.add(moldura);
  const p = new THREE.Vector3();
  return {
    grupo, regioes, largura: GX * T, fundo: GZ * T,
    /** Região sob o raio (THREE.Ray) ou −1. Marcha pelo relevo. */
    apontar(raio) { for (let y = 3.2; y > .1; y -= .06) { const t = (y - raio.origin.y) / raio.direction.y; if (t < 0) return -1; raio.at(t, p); const x = Math.floor((p.x - origem.x) / T), z = Math.floor((p.z - origem.z) / T), id = de(x, z); if (id >= 0) { const r = regioes[id], perto = Math.hypot(p.x - r.centro.x, p.z - r.centro.z) < .95 ? 1.6 : 0; if (alt[ix(x, z)] * T + r.ergue + perto >= y) return id; } } return -1; },
    atualizar(dt, t) { tb.offset.set(t * .004, t * .002); for (const r of regioes) { r.ergue += (r.alvo - r.ergue) * (1 - Math.exp(-9 * dt)); r.grupo.position.y = r.ergue; r.aro.visible = r.alvo > .3; r.mini.userData.animar(t); } },
    livrar() { for (const r of regioes) for (const m of [r.grupo.children[0], r.aro]) m.geometry.dispose(); mar.geometry.dispose(); mar.material.dispose(); ondas.material.dispose(); tx.dispose(); tb.dispose(); moldura.geometry.dispose(); },
  };
}
