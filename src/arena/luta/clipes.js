// clipes.js — clipes da luta derivados dos do corpo (com a arma que ele estiver segurando): Golpe2, Golpe3, Guarda, Agachado e AndarAgachado (só o jogador, quando pede), Rendido (mãos para cima), Nadar.
import * as THREE from 'three';
import { golpesComPeso } from './peso.js';
const G = Math.PI / 180, q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), e = new THREE.Euler(), feitos = new WeakMap();
const giro = (x, y, z) => q2.setFromEuler(e.set(x * G, y * G, z * G));
/** Copia o clipe trocando trilhas: fn(osso, tipo, k 0..1, valores) altera no lugar. */
function derivar(base, nome, dur, fn, loop = false) {
  const c = base.clone(); c.name = nome; c.uuid = THREE.MathUtils.generateUUID(); const k = dur / base.duration; c.duration = dur;
  for (const t of c.tracks) { t.times = Float32Array.from(t.times, (x) => x * k); t.values = Float32Array.from(t.values); const [osso, tipo] = t.name.split('.'), n = tipo === 'quaternion' ? 4 : 3; for (let i = 0; i < t.times.length; i++) { const v = Array.from(t.values.slice(i * n, i * n + n)); fn(osso, tipo, t.times[i] / dur, v); for (let j = 0; j < n; j++) t.values[i * n + j] = v[j]; } }
  c.userData = { ...base.userData, loop }; if (base.userData?.impact) c.userData.impact = base.userData.impact * k; return c;
}
const antes = (v, x, y, z) => { q1.fromArray(v); giro(x, y, z).multiply(q1).toArray(v); };
const fixo = (v, x, y, z) => giro(x, y, z).toArray(v);
export function prepararClipes(ator) {
  const p = ator.p, at = p.clips.Attack, id = p.clips.Idle, an = p.clips.Walk; if (!at || !p.group.getObjectByName('Quadril')) return;
  const chave = at; let f = feitos.get(chave);
  if (!f || f.id !== id) {
    const perna = (p.measurements?.leg || 20) * .025, baixa = perna * .3;
    f = { id, l: [
      derivar(at, 'Golpe2', at.duration, (o, t, k, v) => { if (t !== 'quaternion') return; if (o === 'Tronco') { v[1] *= -1.3; v[2] *= -1; q1.fromArray(v).normalize().toArray(v); } if (o === 'Quadril') antes(v, 0, -26 * Math.sin(Math.PI * k), 0); }),
      derivar(at, 'Golpe3', at.duration * 1.12, (o, t, k, v) => { const c = (at.userData?.impact ?? at.duration * .45) / at.duration; if (o === 'Quadril' && t === 'quaternion') { const u = Math.min(1, k / c); antes(v, 0, -360 * u * u * (3 - 2 * u), 0); } if (o === 'Quadril' && t === 'position') v[1] += Math.sin(Math.min(1, k / c) * Math.PI) * .12; }),
      derivar(id, 'Guarda', .5, (o, t, k, v) => { if (t !== 'quaternion') return; if (o === 'BracoD' || o === 'BracoE') antes(v, -48, 0, 0); if (o === 'AntebracoE' && !p.config.rightWeapon) antes(v, -50, 0, 0); if (o === 'AntebracoD' && !p.config.rightWeapon) antes(v, -50, 0, 0); if (o === 'Tronco') antes(v, 9, 0, 0); if (o === 'PernaD') antes(v, 12, 0, 0); if (o === 'PernaE') antes(v, -14, 0, 0); }),
      derivar(id, 'Agachado', id.duration, (o, t, k, v) => { if (o === 'Quadril' && t === 'position') v[1] -= baixa; if (t !== 'quaternion') return; if (o === 'Tronco') antes(v, 34, 0, 0); if (o === 'Cabeca') antes(v, -26, 0, 0); if (o === 'PernaD') fixo(v, 44, 0, 0); if (o === 'PernaE') fixo(v, -46, 0, 0); }, true),
      derivar(an, 'AndarAgachado', an.duration, (o, t, k, v) => { if (o === 'Quadril' && t === 'position') v[1] -= baixa * (.75 + .3 * Math.abs(Math.cos(k * 6.283))); if (t !== 'quaternion') return; if (o === 'Tronco') antes(v, 34, 0, 0); if (o === 'Cabeca') antes(v, -26, 0, 0); if (o === 'PernaD') fixo(v, -46 * Math.cos(k * 6.283), 0, 0); if (o === 'PernaE') fixo(v, 46 * Math.cos(k * 6.283), 0, 0); }, true),
      derivar(id, 'Rendido', id.duration, (o, t, k, v) => { if (t !== 'quaternion') return; if (o === 'Cabeca') antes(v, 10, 0, 0); if (o === 'BracoD') fixo(v, -150, 0, -22); if (o === 'BracoE') fixo(v, -150, 0, 22); if (o === 'AntebracoD' || o === 'AntebracoE') fixo(v, -24, 0, 0); }, true),
      derivar(an, 'Escalar', 1.05, (o, t, k, v) => { const f = k * 6.283, s = Math.sin(f); if (o === 'Quadril' && t === 'position') v[1] += .03 * Math.cos(f * 2); if (t !== 'quaternion') return; if (o === 'Quadril') fixo(v, 0, 5 * s, 5 * s); if (o === 'Tronco') fixo(v, 4, -6 * s, -4 * s); if (o === 'Cabeca') fixo(v, -24, 0, 0); if (o === 'BracoD') fixo(v, -142 - 26 * s, 0, 14); if (o === 'BracoE') fixo(v, -142 + 26 * s, 0, -14); if (o === 'AntebracoD') fixo(v, -28 + 24 * s, 0, 0); if (o === 'AntebracoE') fixo(v, -28 - 24 * s, 0, 0); if (o === 'PernaD') fixo(v, -30 + 26 * s, 0, 10); if (o === 'PernaE') fixo(v, -30 - 26 * s, 0, -10); }, true),
      derivar(an, 'Nadar', 1.3, (o, t, k, v) => { const f = k * 6.283; if (t !== 'quaternion') return; if (o === 'Quadril') fixo(v, 68, 0, 6 * Math.sin(f)); if (o === 'Tronco') fixo(v, 0, 10 * Math.sin(f), 0); if (o === 'Cabeca') fixo(v, -52, 0, 0); if (o === 'BracoD') fixo(v, -95 - 80 * Math.cos(f), 0, -16); if (o === 'BracoE') fixo(v, -95 + 80 * Math.cos(f), 0, 16); if (o === 'PernaD') fixo(v, 16 * Math.sin(f * 2), 0, 0); if (o === 'PernaE') fixo(v, -16 * Math.sin(f * 2), 0, 0); }, true),
    ] }; const g = golpesComPeso(p); if (g) f.l = [...f.l.filter((c) => !c.name.startsWith('Golpe')), ...g]; else f.l.push(derivar(at, 'Golpe1', at.duration, () => {}), derivar(at, 'GolpeF', at.duration, () => {})); feitos.set(chave, f);
  }
  for (const c of f.l) p.addClip ? p.addClip(c) : (p.clips[c.name] = c);
}
