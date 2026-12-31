// tocha.js — a tocha acesa na mão esquerda: prende o objeto ao antebraço, segura o braço erguido por cima de qualquer clipe e diz onde está a chama.
import * as THREE from 'three';
import { create } from '../../core/objetos.js';
const G = Math.PI / 180, e = new THREE.Euler(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), CHAMA = .4;
export class TochaMao {
  constructor(ator) { this.ator = ator; this.malha = create('tochaMao'); this.malha.castShadow = true; this.chama = new THREE.Vector3(); this.guardados = []; this.t = 0; this.costas = false; ator.antesDoClipe = () => this.devolver(); ator.depoisDoClipe = (dt) => this.posar(dt); this.posar(0); }
  osso(n) { return this.ator.grupo.getObjectByName(n); }
  /** Devolve o braço ao que o clipe tinha deixado: o mixer só regrava o que mudou. */
  devolver() { for (const [o, r] of this.guardados) o.quaternion.copy(r); this.guardados.length = 0; }
  gira(o, x, y, z) { this.guardados.push([o, o.quaternion.clone()]); o.quaternion.setFromEuler(e.set(x * G, y * G, z * G, 'XYZ')); }
  posar(dt) {
    const a = this.ator, m = this.malha, braco = this.osso('BracoE'), ante = this.osso('AntebracoE'), tronco = this.osso('Tronco'); if (!braco || !ante || !tronco) return; this.t += dt * (2 + (a.velPlana || 0) * 2.2);
    const dono = this.costas ? tronco : ante; if (m.parent !== dono) dono.add(m);
    if (this.costas) { m.position.set(.2, .1, -.2); m.quaternion.setFromEuler(e.set(-24 * G, 0, -20 * G, 'XYZ')); }   // mãos ocupadas (escalada, nado): presa ao cinto, atrás
    else {
      const b = Math.sin(this.t) * Math.min(1, .25 + (a.velPlana || 0) * .2); this.gira(braco, -30 + b * 5, 0, 46); this.gira(ante, -62 + b * 3, 0, 0);
      const [x, y, z] = ante.userData.hand || [0, -.25, 0]; m.position.set(x + .0125, y + .0125, z + .0125); a.grupo.updateWorldMatrix(true, false); braco.parent.updateWorldMatrix(true, false); ante.updateWorldMatrix(true, false);
      ante.getWorldQuaternion(q).invert(); a.grupo.getWorldQuaternion(q2); m.quaternion.copy(q).multiply(q2).multiply(q2.setFromEuler(e.set((14 + b * 4) * G, 0, -20 * G, 'XYZ')));   // em pé, um pouco para a frente, em qualquer pose do corpo
    }
    m.updateWorldMatrix(true, false); m.localToWorld(this.chama.set(0, CHAMA, 0));
  }
  dispose() { this.devolver(); this.ator.antesDoClipe = this.ator.depoisDoClipe = null; this.malha.removeFromParent(); }
}
