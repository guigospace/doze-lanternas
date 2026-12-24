// elevador.js — a noite anterior: descida curta até o subsolo da arena, com o par de distrito.
import * as THREE from 'three';
import { Voxels, mesh, materials } from 'guigo-voxel-engine';
import { Ator } from '../../core/ator.js';
import { Mundo } from '../../core/mundo.js';
import { sorteador } from '../../core/util.js';

export function criarElevador(jogo, configJogador, par) {
  const cena = new THREE.Scene(), r = sorteador('elevador'), mundo = new Mundo(), desc = []; cena.background = new THREE.Color(0x0b1024); cena.fog = new THREE.Fog(0x0b1024, 14, 60);
  const c = new Voxels(); c.box(-24, -2, -16, 24, 0, 16, (x, y, z) => (((x >> 2) + (z >> 2)) & 1 ? '4A3346' : '2A1B22')); c.box(-24, 44, -16, 24, 46, 16, 'C98A3A');
  for (const x of [-24, -12, 0, 11, 22]) c.box(x, 0, -16, x + 1, 44, -15, 'E0A458'); for (const z of [-16, -5, 5, 15]) for (const x of [-24, 23]) c.box(x, 0, z, x + 1, 44, z + 1, 'E0A458'); c.box(-24, 16, -16, 24, 17, -15, 'C98A3A'); c.box(-3, 43, -3, 3, 44, 3, 'FFE2A8', true);
  const cab = mesh(c, { size: .06, origin: 'none' }); cena.add(cab); desc.push(cab.geometry);
  const jan = new Voxels(); jan.box(0, 0, 0, 2, 3, 1, 'FFFFFF', true); const gj = jan.geometry({ size: .12 }), luzes = new THREE.InstancedMesh(gj, materials(.12), 420), M = new THREE.Matrix4(), co = new THREE.Color(); luzes.frustumCulled = false;
  const ps = Array.from({ length: 420 }, (_, i) => { const torre = r.int(0, 17); luzes.setColorAt(i, co.set(r.de(['#f0a63a', '#ffd98a', '#d8432b', '#6fa8b8'])).multiplyScalar(r.entre(.4, 1))); return { x: (torre - 9) * 3.1 + r.int(0, 4) * .4, y: r.entre(-22, 30), z: -9 - (torre * 7 % 5) * 4 }; }); cena.add(luzes); desc.push(gj, luzes);
  const and = new Voxels(); and.box(-60, 0, 0, 60, 3, 2, '1D2440'); and.box(-60, 3, 0, 60, 4, 2, 'F0A63A', true); const andares = Array.from({ length: 4 }, (_, i) => { const m = mesh(and, { size: .06, origin: 'none' }); m.position.set(0, i * 4, -1.5); cena.add(m); desc.push(m.geometry); return m; });
  cena.add(new THREE.HemisphereLight(0x8d96d8, 0x3a2430, 1.5)); const l = new THREE.PointLight(0xffd090, 14, 9, 1.3); l.position.set(0, 2.4, .6); cena.add(l);
  const eu = new Ator(configJogador, { mundo, cena, x: .42, z: -.1, rot: -.25 }), ele = par ? new Ator({ ...par.config, rightWeapon: null, leftWeapon: null }, { mundo, cena, x: -.45, z: -.2, rot: .3 }) : null;
  let t = 0;
  return {
    cena, eu, ele,
    atualizar(dt) {
      t += dt; const v = 3.4; ps.forEach((p, i) => { p.y += v * dt * .55; if (p.y > 30) p.y -= 52; luzes.setMatrixAt(i, M.makeTranslation(p.x, p.y, p.z)); }); luzes.instanceMatrix.needsUpdate = true;
      for (const m of andares) { m.position.y += v * dt; if (m.position.y > 9) m.position.y -= 16; } l.intensity = 14 + Math.sin(t * 31) * .8; eu.atualizar(dt); ele?.atualizar(dt);
      jogo.camera.position.set(Math.sin(t * .22) * .35, 1.5 + Math.sin(t * 9) * .006, 3.5 - Math.min(t, 12) * .05); jogo.camera.lookAt(0, 1.15, -.3);
    },
    sair() { eu.dispose(); ele?.dispose(); desc.forEach((x) => x.dispose()); },
  };
}
