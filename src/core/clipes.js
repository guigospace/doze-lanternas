// clipes.js — clipes que o motor não traz: Cadeira (sentar em assento), Sit de quem usa saia, Salto (pose de voo, sem o agachamento que atrasava o pulo) e Correr (com escudo).
import * as THREE from 'three';
const G = Math.PI / 180, q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), e = new THREE.Euler(), feitos = new WeakMap();
const giro = (x, y, z) => q2.setFromEuler(e.set(x * G, y * G, z * G));
const trilha = (c, osso) => c.tracks.find((t) => t.name === `${osso}.quaternion`);
/** Amostra uma trilha de rotação em k (0..1). */
const em = (t, k) => { const n = t.times.length, i = Math.min(n - 1, Math.round(k * (n - 1))); return new THREE.Quaternion().fromArray(t.values, i * 4); };
function salto(p) {
  const id = p.clips.Idle, DUR = .8, T = [0, .16, .45, .8], armado = !!(p.config?.rightWeapon || p.config?.leftWeapon), l = [];
  // [subida, joelhos recolhidos, topo, pernas prontas para o chão] em graus, somados à pose parada (que já segura a arma)
  const K = { PernaD: [[14, 0, -2], [-46, 0, -4], [-52, 0, -5], [-14, 0, -4]], PernaE: [[-8, 0, 2], [22, 0, 4], [16, 0, 5], [6, 0, 4]], Tronco: [[6, 0, 0], [9, 0, 0], [8, 0, 0], [4, 0, 0]], Cabeca: [[-6, 0, 0], [-7, 0, 0], [-3, 0, 0], [4, 0, 0]], Capa: [[4, 0, 0], [16, 0, 0], [30, 0, 0], [44, 0, 0]],
    BracoD: armado ? [[0, 0, 0], [-6, 0, -5], [-6, 0, -7], [-2, 0, -4]] : [[10, 0, -6], [30, 0, -18], [14, 0, -30], [-10, 0, -24]], BracoE: armado ? [[0, 0, 0], [-6, 0, 5], [-6, 0, 7], [-2, 0, 4]] : [[-10, 0, 6], [-38, 0, 16], [-24, 0, 28], [-12, 0, 24]] };
  for (const t of id.tracks) { const [osso, tipo] = t.name.split('.');
    if (tipo !== 'quaternion' || !K[osso]) { const n = t.getValueSize(), v = Array.from(t.values.slice(0, n)); l.push(new t.constructor(t.name, [0, DUR], [...v, ...v])); continue; }
    const b = em(t, 0), v = []; for (const r of K[osso]) v.push(...giro(...r).multiply(b).toArray()); l.push(new THREE.QuaternionKeyframeTrack(t.name, T, v)); }
  const c = new THREE.AnimationClip('Salto', DUR, l); c.userData = {}; return c;
}
/** Correr com escudo: o do motor deixa o braço duro e aberto para o lado; aqui o escudo cobre a frente do corpo e balança com a passada. */
function correr(p) {
  const run = p.clips.Run, blo = p.clips.Block; if (!run || !blo) return null;
  const c = run.clone(); c.name = 'Correr'; c.uuid = THREE.MathUtils.generateUUID(); c.userData = { ...run.userData };
  for (const osso of ['BracoE', 'AntebracoE', 'ArmaE', 'BracoD']) { const t = trilha(c, osso), alvo = trilha(blo, osso); if (!t) continue; t.values = Float32Array.from(t.values); const g = alvo && em(alvo, 1), n = t.times.length;
    for (let i = 0; i < n; i++) { const f = t.times[i] / c.duration * Math.PI * 2; q1.fromArray(t.values, i * 4); if (osso !== 'BracoD' && g) q1.slerp(g, .62); const s = osso === 'BracoE' ? -11 * Math.cos(f) : osso === 'BracoD' ? 24 * Math.cos(f) : 0; if (s) q1.premultiply(giro(s, 0, 0)); q1.toArray(t.values, i * 4); } }
  return c;
}
/**
 * Sentar. O do motor não serve em dois casos: com saia ele mede as pernas presas no pano e deixa a pessoa em pé;
 * e é sempre um sentar de chão, de pernas esticadas. chao = no chão; senão, em cadeira (pés caídos para a frente).
 */
function sentar(p, nome, chao) {
  const id = p.clips.Idle, DUR = 1.3, T = [0, .22, .5, .82, DUR], F = [0, .35, .73, .97, 1], l = [], perna = chao ? -86 : -70;
  const K = { PernaD: [perna, -4, 0], PernaE: [perna, 4, 0], Saia: [chao ? -80 : -66, 0, 0], Tronco: [3, 0, 0], Cabeca: [2, 0, 0], Capa: [chao ? 47 : 12, 0, 0], BracoD: [-27, 0, -7], BracoE: [-27, 0, 7], AntebracoD: [-38, 0, 0], AntebracoE: [-38, 0, 0] };
  const nomes = new Set(id.tracks.map((t) => t.name.split('.')[0]));
  for (const t of id.tracks) { const [osso, tipo] = t.name.split('.'), n = t.getValueSize(), v0 = Array.from(t.values.slice(0, n));
    if (osso === 'Quadril' && tipo === 'position') { const [x, y, z] = v0, y1 = y * (chao ? .2 : .24), z1 = z - y * .24; l.push(new t.constructor(t.name, T, F.flatMap((f) => [x, y + (y1 - y) * f, z + (z1 - z) * f]))); continue; }
    if (tipo !== 'quaternion' || !K[osso]) { l.push(new t.constructor(t.name, [0, DUR], [...v0, ...v0])); continue; }
    const b = em(t, 0), g = giro(...K[osso]).clone(); l.push(new THREE.QuaternionKeyframeTrack(t.name, T, F.flatMap((f) => b.clone().slerp(g, f).toArray()))); }
  if (!nomes.has('Saia') && p.group.getObjectByName('Saia')) { const g = giro(...K.Saia).clone(), b = new THREE.Quaternion(); l.push(new THREE.QuaternionKeyframeTrack('Saia.quaternion', T, F.flatMap((f) => b.clone().slerp(g, f).toArray()))); }
  const c = new THREE.AnimationClip(nome, DUR, l); c.userData = {}; return c;
}
/** Pegar, entregar, mexer em algo: o do motor dobra os joelhos até o chão; aqui a pessoa fica em pé e só estende o braço. */
function pegar(p) {
  const id = p.clips.Idle, DUR = 1, T = [0, .3, .5, .62, DUR], F = [0, .85, 1, 1, 0], l = [], K = { Tronco: [9, -7, 0], Cabeca: [7, 4, 0], BracoD: [-56, 0, 4], AntebracoD: [-20, 0, 0], BracoE: [6, 0, 3] };
  for (const t of id.tracks) { const [osso, tipo] = t.name.split('.'), v0 = Array.from(t.values.slice(0, t.getValueSize())); if (tipo !== 'quaternion' || !K[osso]) { l.push(new t.constructor(t.name, [0, DUR], [...v0, ...v0])); continue; }
    const b = em(t, 0), g = giro(...K[osso]).clone().multiply(b); l.push(new THREE.QuaternionKeyframeTrack(t.name, T, F.flatMap((f) => b.clone().slerp(g, f).toArray()))); }
  const c = new THREE.AnimationClip('PickUp', DUR, l); c.userData = { impact: .5 }; return c;
}
const guardado = (p, nome, chave, fazer) => { const id = p.clips.Idle, l = feitos.get(id); Object.defineProperty(p.clips, nome, { configurable: true, enumerable: true, get: () => l[chave] ??= fazer(), set(v) { Object.defineProperty(p.clips, nome, { value: v, writable: true, configurable: true, enumerable: true }); } }); };
export function clipesDoCorpo(p) {
  const id = p.clips.Idle; if (!id || !p.group.getObjectByName('Quadril') || !p.group.getObjectByName('PernaD')) return;
  let l = feitos.get(id); if (!l) { l = [salto(p), p.config?.leftWeapon === 'shield' ? correr(p) : null]; feitos.set(id, l); }
  const saia = !!p.group.getObjectByName('Saia'); guardado(p, 'Cadeira', saia ? 'cadeiraSaia' : 'cadeira', () => sentar(p, 'Cadeira', false)); if (saia) guardado(p, 'Sit', 'sitSaia', () => sentar(p, 'Sit', true));
  guardado(p, 'PickUp', 'pegar', () => pegar(p));
  p.clips.Salto = l[0]; if (l[1]) p.clips.Correr = l[1]; else delete p.clips.Correr;
}
