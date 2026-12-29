// rastro.js — a fita clara que a arma deixa no ar enquanto desce. Mostra o caminho e a força do golpe.
import * as THREE from 'three';
const MAX = 14, VIDA = .16, a = new THREE.Vector3(), b = new THREE.Vector3();
export class Rastros {
  constructor(cena) { this.cena = cena; this.l = []; }
  /** Uma vez por quadro para quem está no meio de um golpe. */
  seguir(c, g) {
    let r = this.l.find((x) => x.g === g); if (!r) {
      let m = null; c.ator.grupo.getObjectByName('ArmaD')?.traverse((o) => { if (o.isMesh && o.visible && !m) m = o; }); if (!m) return; if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); const y = m.geometry.boundingBox.max.y;
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MAX * 6), 3)); geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(MAX * 8), 4)); const ix = []; for (let i = 0; i < MAX - 1; i++) { const k = i * 2; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } geo.setIndex(ix);
      const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false })); mesh.frustumCulled = false; this.cena.add(mesh); r = { g, m, y, mesh, p: [], cor: g.f.forte ? [1, .78, .4] : [1, 1, .94] }; this.l.push(r);
    }
    r.m.updateWorldMatrix(true, false); a.set(0, r.y, 0).applyMatrix4(r.m.matrixWorld); b.set(0, r.y * .5, 0).applyMatrix4(r.m.matrixWorld); r.p.push({ a: a.clone(), b: b.clone(), t: 0 }); if (r.p.length > MAX) r.p.shift();
  }
  atualizar(dt) {
    for (const r of [...this.l]) {
      for (const x of r.p) x.t += dt; while (r.p.length && r.p[0].t > VIDA) r.p.shift(); if (!r.p.length) { this.tirar(r); continue; }
      const P = r.mesh.geometry.attributes.position, C = r.mesh.geometry.attributes.color, n = r.p.length; for (let i = 0; i < n; i++) { const x = r.p[i], o = (1 - x.t / VIDA) * (n > 1 ? i / (n - 1) : 0) * (r.g.f.forte ? .75 : .55); P.setXYZ(i * 2, x.a.x, x.a.y, x.a.z); P.setXYZ(i * 2 + 1, x.b.x, x.b.y, x.b.z); C.setXYZW(i * 2, ...r.cor, o); C.setXYZW(i * 2 + 1, ...r.cor, 0); }
      P.needsUpdate = C.needsUpdate = true; r.mesh.geometry.setDrawRange(0, Math.max(0, n - 1) * 6);
    }
  }
  tirar(r) { r.mesh.removeFromParent(); r.mesh.geometry.dispose(); r.mesh.material.dispose(); this.l.splice(this.l.indexOf(r), 1); }
  sair() { [...this.l].forEach((r) => this.tirar(r)); }
}
