// luz.js — sol com sombra que segue o jogador + céu simples.
import * as THREE from 'three';
/** { cor, intensidade, ceu, chao, ambiente, direcao:[x,y,z], area, fundo, neblina:[perto,longe] } */
export function iluminar(cena, { cor = 0xfff0d0, intensidade = 2.6, ceu = 0xbfd4ff, chao = 0x6b5a45, ambiente = 2.3, direcao = [8, 14, 6], area = 28, fundo = 0x9fc0dc, neblina = [40, 130], mapa = 2048 } = {}) {
  if (globalThis.matchMedia?.('(pointer: coarse)').matches) mapa = Math.min(mapa, 1024);   // celular: sombra mais leve
  const sol = new THREE.DirectionalLight(cor, intensidade), dir = new THREE.Vector3(...direcao).normalize();
  sol.castShadow = true; sol.shadow.mapSize.set(mapa, mapa); sol.shadow.bias = -0.0006; sol.shadow.normalBias = 0.03;
  Object.assign(sol.shadow.camera, { left: -area, right: area, top: area, bottom: -area, near: 1, far: 140 });
  const hemi = new THREE.HemisphereLight(ceu, chao, ambiente);
  cena.background = new THREE.Color(fundo); cena.fog = neblina ? new THREE.Fog(fundo, ...neblina) : null;
  cena.add(sol, sol.target, hemi);
  const luz = { sol, hemi, dir, seguir(p) { const q = area / mapa * 16, x = Math.round(p.x / q) * q, z = Math.round(p.z / q) * q; sol.target.position.set(x, p.y || 0, z); sol.position.copy(sol.target.position).addScaledVector(dir, 60); } };
  luz.seguir({ x: 0, y: 0, z: 0 }); return luz;
}
