// fogueira.js — a fogueira de acampamento dos rivais: calor em partida.fogos e um clarão que se vê de longe.
import * as THREE from 'three';
import { Voxels, mesh, seededRandom } from 'guigo-voxel-engine';
let base = null, chama = null, tex = null;
function modelos() {
  if (base) return; const b = new Voxels(), r = seededRandom(5); for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283; b.box(Math.round(Math.cos(a) * 8) - 2, 0, Math.round(Math.sin(a) * 8) - 2, Math.round(Math.cos(a) * 8) + 1, 2 + (k % 2), Math.round(Math.sin(a) * 8) + 1, k % 3 ? '6B6E74' : '82868C'); } for (let k = 0; k < 4; k++) { const a = k / 4 * 6.283 + .4; b.line(Math.cos(a) * 6, 1, Math.sin(a) * 6, 0, 6, 0, 1.4, 1, k % 2 ? '5B3B22' : '6B4728'); }
  base = mesh(b, { size: .05 }); const c = new Voxels(); for (let y = 0; y < 13; y++) { const w = 3.6 * (1 - y / 14); for (let x = -4; x <= 4; x++) for (let z = -4; z <= 4; z++) if (Math.hypot(x, z) < w + (r() - .5)) c.set(x, y + 2, z, y < 4 ? 'FFF0A6' : y < 8 ? 'FFB23A' : 'F0582A', true); } chama = mesh(c, { size: .05 });
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d'), k = g.createRadialGradient(32, 32, 2, 32, 32, 32); k.addColorStop(0, 'rgba(255,190,90,.9)'); k.addColorStop(.35, 'rgba(255,130,40,.3)'); k.addColorStop(1, 'rgba(255,90,20,0)'); g.fillStyle = k; g.fillRect(0, 0, 64, 64); tex = new THREE.CanvasTexture(cv);
}
export function criarFogueira(partida, x, z, dono) {
  modelos(); const g = new THREE.Group(), f = chama.clone(), b = base.clone(), h = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); h.scale.setScalar(5); h.position.y = .6; b.castShadow = true; g.add(b, f, h); g.position.set(x, partida.mundo.chaoEm(x, z, (dono?.pos.y ?? partida.mundo.alturaEm(x, z)) + .2), z); partida.cena.add(g);
  const fogo = { pos: g.position, raio: 4, calor: 22, dono }; partida.fogos.push(fogo); let t = Math.random() * 9;
  return { pos: g.position, atualizar(dt) { t += dt; f.scale.set(1 + .12 * Math.sin(t * 11), 1 + .2 * Math.sin(t * 8 + 1), 1 + .12 * Math.cos(t * 9)); f.rotation.y = Math.floor(t * 9) * 1.57; h.material.opacity = .75 + .2 * Math.sin(t * 7); }, apagar() { const i = partida.fogos.indexOf(fogo); if (i >= 0) partida.fogos.splice(i, 1); g.remove(f, h); h.material.dispose(); setTimeout(() => g.removeFromParent(), 60000); } };
}
