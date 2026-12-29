// aceno.js — clipe "Acenar": braço esquerdo erguido, balançando a mão. Feito da pose parada (com a arma que estiver na mão).
import * as THREE from 'three';
const G = Math.PI / 180, q = new THREE.Quaternion(), b = new THREE.Quaternion(), e = new THREE.Euler(), feitos = new WeakMap(), DUR = 1.7, T = [0, .28, .5, .72, .94, 1.16, 1.38, 1.7];
const K = { BracoE: [[0, 0, 0], ...Array(6).fill([0, 0, 148]), [0, 0, 0]], AntebracoE: [[0, 0, 0], [0, 0, -30], [0, 0, 26], [0, 0, -30], [0, 0, 26], [0, 0, -30], [0, 0, 10], [0, 0, 0]], Tronco: [[0, 0, 0], ...Array(6).fill([0, 0, -5]), [0, 0, 0]] };
export function acenar(ator) {
  const p = ator.p, id = p.clips.Idle; if (!id || !p.group.getObjectByName('BracoE')) return; let c = feitos.get(id);
  if (!c) {
    const l = id.tracks.map((t) => { const [osso, tipo] = t.name.split('.'), n = t.getValueSize(), v0 = Array.from(t.values.slice(0, n)); if (tipo !== 'quaternion' || !K[osso]) return new t.constructor(t.name, [0, DUR], [...v0, ...v0]); b.fromArray(v0); return new THREE.QuaternionKeyframeTrack(t.name, T, K[osso].flatMap((r) => q.setFromEuler(e.set(r[0] * G, r[1] * G, r[2] * G)).multiply(b).toArray())); });
    c = new THREE.AnimationClip('Acenar', DUR, l); c.userData = {}; feitos.set(id, c);
  }
  p.clips.Acenar = c; ator.tocar('Acenar', { fade: .12 });
}
