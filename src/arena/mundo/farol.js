// farol.js — o Farol da Coroa em voxels de 0,2 m e a luz dele: apagada durante os Jogos, brasa fraca à noite, feixe girando quando sobra um só tributo.
import * as THREE from 'three';
import { Voxels, hash, noise } from 'guigo-voxel-engine';
import { FAROL as F, COLUNAS, voltaEm, degrauEm, noVao } from './farol-dados.js';
const G = .2, V = (m) => Math.round(m / G), OURO = 'E8A33A', OURO2 = 'B9782A';
export function farol3D() {
  const v = new Voxels(), L = 27, alt = new Map(), k2 = (x, z) => x * 99 + z, laje = V(F.topo - F.laje), topo = V(F.topo);
  const info = (x, z) => { const X = (x + .5) * G, Z = (z + .5) * G; return [Math.hypot(X, Z), voltaEm(X, Z)]; };
  for (let x = -L; x < L; x++) for (let z = -L; z < L; z++) { const [r, t] = info(x, z); let h = 0; if (r < F.rTorre || (r < F.r0 && t > F.giro)) h = laje; else if (r < F.r1 && t < F.giro) h = V(degrauEm(t)) + (r < F.r0 ? 2 : 0); if (r < F.r1) alt.set(k2(x, z), Math.min(h, r < F.r0 ? laje : 99)); }
  const H = (x, z) => alt.get(k2(x, z)) || 0;
  for (let x = -L; x < L; x++) for (let z = -L; z < L; z++) {
    const h = H(x, z); if (!h) continue; const [r, t] = info(x, z), fora = Math.min(H(x + 1, z), H(x - 1, z), H(x, z + 1), H(x, z - 1)), k = Math.floor(t / (F.giro / F.n)), rod = r < F.r0 && r >= F.rTorre && t < F.giro, borda = r > F.r1 - .22;
    for (let y = Math.max(0, Math.min(fora, h - 1)); y < h; y++) {
      const cima = y === h - 1, fiada = Math.floor(y / 3), junta = Math.floor((t * 23.5 + (fiada & 1) * 2) / 5); let c = y % 12 === 0 ? '35344E' : hash(junta, fiada, 3) > .72 ? '6A6886' : hash(junta, fiada, 3) > .3 ? '56546F' : '4A4862', luz = false;
      if (r >= F.r0 && t < F.giro && cima) c = borda ? (k % 4 === 0 ? OURO : '6C6A88') : hash(k, Math.floor(r * 2.4), 7) > .5 ? '9C99B2' : '8A87A2';   // piso claro: os degraus se leem de longe
      else if (r >= F.r0 && t < F.giro && y === h - 2 && borda) c = '56556F';
      else if (rod && cima) { c = '5E5C7A'; if (k % 5 === 2 && r > F.r0 - .24) { c = 'FFC25E'; luz = true; } }
      else if (borda && t < F.giro) {   // arcos cegos no flanco da rampa, com moldura dourada
        const s = t * F.r1 / 1.9, q = Math.abs(s - Math.floor(s) - .5) * 1.9, alto = h - 8, arco = alto - (q > .3 ? (q - .3) * 9 : 0); if (alto > 5 && q < .72 && y > 1 && y < arco) c = q > .52 || y > arco - 1.4 ? OURO2 : '15142A';
      }
      v.set(x, y, z, c, luz);
    }
  }
  // porta lacrada no vão da entrada
  for (let y = 1; y < 13; y++) for (let w = -4; w <= 4; w++) { const a = F.a0 - (F.giro + .64) + w * .066, X = Math.round(Math.cos(a) * 15 - .5), Z = Math.round(Math.sin(a) * 15 - .5); if (y > 9 && Math.abs(w) > 13 - y) continue; v.set(X, y, Z, Math.abs(w) === 4 || y === 12 || (y > 9 && Math.abs(w) === 13 - y) ? OURO : w === 0 ? '15142A' : '4A3324'); }
  // plataforma: piso em anéis, borda dourada sem parapeito
  for (let x = -L; x < L; x++) for (let z = -L; z < L; z++) { const [r, t] = info(x, z); if (r > F.rTopo || noVao(r, t)) continue; const beira = r > F.rTopo - .24 || noVao(r + .22, t) || noVao(r, t - .05) || noVao(r, t + .05); for (let y = laje; y < topo; y++) { const s = Math.floor(t / 6.2832 * 24), cima = y === topo - 1; v.set(x, y, z, beira ? OURO : cima ? (Math.abs(r - 2.2) < .12 || Math.abs(r - 3.9) < .1 ? OURO2 : (s + Math.floor(r / .8)) & 1 ? '9C99B2' : '7E7B98') : '2F2E48'); } if (r > F.r0 && r < F.rTopo - .5 && t > F.giro) v.set(x, laje - 1, z, '24233A'); }
  // quatro colunas finas seguram a lanterna acima das cabeças
  const y1 = V(F.topo + 3);
  for (const c of COLUNAS) { const x = V(c.x), z = V(c.z), n = Math.hypot(x, z); v.box(x - 1, topo, z - 1, x + 1, y1 - 5, z + 1, '3A3954'); v.box(x - 2, topo, z - 2, x + 2, topo + 1, z + 2, OURO); v.box(x - 2, y1 - 6, z - 2, x + 2, y1 - 5, z + 2, OURO); v.curve([[x, y1 - 5, z], [x * .9, y1 - 1, z * .9], [x / n * 5, y1 + 1, z / n * 5]], 1.3, 1.1, '3A3954'); }
  v.cylinder(0, 0, y1, y1 + 2, 8, (x, y, z) => (y === y1 && Math.hypot(x, z) > 6.4 ? OURO : '2F2E48')); v.cylinder(0, 0, y1 + 2, y1 + 3, 6.4, OURO2);
  for (let k = 0; k < 8; k++) { const a = k * .7854 + .39, x = Math.round(Math.cos(a) * 5.2 - .5), z = Math.round(Math.sin(a) * 5.2 - .5); v.box(x, y1 + 3, z, x + 1, y1 + 9, z + 1, '24233A'); }
  v.cylinder(0, 0, y1 + 9, y1 + 10, 7.2, OURO); v.cylinder(0, 0, y1 + 10, y1 + 15, (y) => 6.4 - (y - y1 - 10) * 1.15, (x, y, z) => (noise(x, y, z, 3, 4) > .55 ? '3A3954' : '2F2E48')); v.box(-1, y1 + 15, -1, 1, y1 + 18, 1, OURO); return v;
}
/** A lanterna. estado: 0 apagada · brasa à noite · 1 acesa com o feixe girando. */
export function criarLuzFarol(cena, co) {
  const g = new THREE.Group(); g.position.set(co.x, co.y + F.luz, co.z); cena.add(g); const apagada = new THREE.Color('#2a2c44'), brasa = new THREE.Color('#c8782a'), acesa = new THREE.Color('#fff0bd');
  const mV = new THREE.MeshBasicMaterial({ color: apagada.clone(), fog: false, toneMapped: false }), gV = new THREE.BoxGeometry(1.25, 1.05, 1.25), vidro = new THREE.Mesh(gV, mV); vidro.rotation.y = .4; g.add(vidro);
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d'), q = x.createRadialGradient(32, 32, 1, 32, 32, 32); q.addColorStop(0, 'rgba(255,226,160,1)'); q.addColorStop(.3, 'rgba(255,180,90,.35)'); q.addColorStop(1, 'rgba(255,140,50,0)'); x.fillStyle = q; x.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(cv), mH = new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), halo = new THREE.Sprite(mH); g.add(halo);
  const mF = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { f: { value: 0 } }, vertexShader: 'varying float d; void main(){ d = position.z / 95.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying float d; uniform float f; void main(){ float a = pow(1. - clamp(d, 0., 1.), 1.6) * .34 * f; gl_FragColor = vec4(vec3(1., .86, .55) * a, a); }' });
  const gF = new THREE.CylinderGeometry(7, .5, 95, 12, 1, true).translate(0, 47.5, 0).rotateX(Math.PI / 2), feixe = new THREE.Group(); for (const a of [0, Math.PI]) { const m = new THREE.Mesh(gF, mF); m.rotation.y = a; m.frustumCulled = false; feixe.add(m); } feixe.rotation.x = .03; g.add(feixe);
  let forca = 0, noite = 0, t = 0, quadros = 0;
  return {
    get forca() { return forca; }, get noite() { return noite; },
    atualizar(dt, ehNoite, venceu) {
      t += dt; forca = venceu ? Math.min(1, forca + dt / 1.6) : Math.max(0, forca - dt); noite += ((ehNoite ? 1 : 0) - noite) * Math.min(1, dt * .7);
      const pisca = .88 + .12 * Math.sin(t * 2.1) * Math.sin(t * 5.3); mV.color.copy(apagada).lerp(brasa, noite * pisca).lerp(acesa, forca); mH.opacity = Math.max(noite * .7 * pisca, forca); halo.scale.setScalar(7 + forca * 9); halo.visible = mH.opacity > .01;
      mF.uniforms.f.value = forca; feixe.visible = forca > 0 || quadros++ < 3;   /* desenhado no começo, sem força, só para preparar o material: feito na hora, travava a vitória */ feixe.rotation.y += dt * .75;
    },
    sair() { for (const o of [mV, gV, tex, mH, mF, gF]) o.dispose(); g.removeFromParent(); },
  };
}
