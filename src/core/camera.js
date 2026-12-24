// camera.js — câmera em terceira pessoa por cima do ombro.
import * as THREE from 'three';
import { amortecer, limitar } from './util.js';
const v = new THREE.Vector3(), o = new THREE.Vector3();
export class CameraTerceira {
  constructor(jogo, { distancia = 4.2, altura = 1.55, ombro = 0.55, limites = null, minDist = 1.4, maxDist = 7 } = {}) {
    Object.assign(this, { jogo, distancia, altura, ombro, limites, minDist, maxDist }); this.giro = Math.PI; this.inclina = 0.22; this.tremor = 0; this.zoom = 1; this.foco = new THREE.Vector3(); this.pronta = false; this.real = distancia;
  }
  /** giro = ângulo Y para onde a câmera olha: direção da frente = (sen, cos). */
  frente(s = new THREE.Vector3()) { return s.set(Math.sin(this.giro), 0, Math.cos(this.giro)); }
  /** Raio de mira completo (com inclinação). */
  mira(s = new THREE.Vector3()) { return this.jogo.camera.getWorldDirection(s); }
  tremer(f = 0.3) { this.jogo.entrada.controle?.vibrar(f); this.tremor = Math.max(this.tremor, f); }
  atualizar(dt, alvo, mundo) {
    const e = this.jogo.entrada, cam = this.jogo.camera;
    if (!e.bloqueada) {
      const k = 0.0023 * e.sensibilidade * this.zoom;
      this.giro -= e.dx * k; this.inclina = limitar(this.inclina + e.dy * k, -0.7, 1.25);
      if (e.roda) this.distancia = limitar(this.distancia + e.roda * 0.4, this.minDist, this.maxDist);
    }
    if (!this.pronta) { this.foco.copy(alvo); this.pronta = true; }
    this.foco.x = amortecer(this.foco.x, alvo.x, 22, dt); this.foco.z = amortecer(this.foco.z, alvo.z, 22, dt); this.foco.y = amortecer(this.foco.y, alvo.y, this.noAr ? 5 : 12, dt);
    const c = Math.cos(this.inclina), sx = Math.sin(this.giro), sz = Math.cos(this.giro), D = this.distancia * this.zoom;
    o.set(this.foco.x - sz * this.ombro, this.foco.y + this.altura, this.foco.z + sx * this.ombro);
    let livre = D;
    if (mundo) for (let d = 0.4; d <= D; d += 0.25) {
      const x = o.x - sx * c * d, y = o.y + Math.sin(this.inclina) * d, z = o.z - sz * c * d;
      let bate = mundo.alturaEm(x, z) > y - 0.15;
      if (!bate) for (const k of mundo.perto(x, z)) if (!k.vazaCamera && (k.w === undefined ? k.r > 0.45 : true) && k.topo > y && k.base < y && mundo.dentro(k, x, z, 0.1)) { bate = true; break; }
      if (bate) { livre = Math.max(0.35, d - 0.25); break; }
    }
    this.real = livre < this.real ? livre : amortecer(this.real, livre, 6, dt);
    v.set(o.x - sx * c * this.real, o.y + Math.sin(this.inclina) * this.real, o.z - sz * c * this.real);
    const L = this.limites; if (L) { v.x = limitar(v.x, L.minX, L.maxX); v.y = limitar(v.y, L.minY ?? -1e3, L.maxY ?? 1e3); v.z = limitar(v.z, L.minZ, L.maxZ); }
    if (this.tremor > 0.002) { v.x += (Math.random() - 0.5) * this.tremor; v.y += (Math.random() - 0.5) * this.tremor; this.tremor *= Math.exp(-6 * dt); }
    cam.position.copy(v);
    o.set(this.foco.x - sz * this.ombro + sx * c * 10, this.foco.y + this.altura - Math.sin(this.inclina) * 10, this.foco.z + sx * this.ombro + sz * c * 10);
    cam.lookAt(o);
  }
}
