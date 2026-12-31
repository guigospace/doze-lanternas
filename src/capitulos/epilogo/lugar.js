// lugar.js — o distrito do jogador montado para o epílogo: mesma vila do capítulo 01, com cartazes, multidão e o farol aceso ou não.
import * as THREE from 'three';
import { mix, materials } from 'guigo-voxel-engine';
import { createCharacter, portrait } from 'guigo-voxel-character-creator';
import { iluminar } from '../../core/luz.js';
import { sorteador } from '../../core/util.js';
import { arredores } from '../distrito/arredores.js';
import { Obra, MundoDistrito, terreno, aguaVoxel } from '../distrito/obra.js';
import { palanque, sino, varal, lanternaFixa, MADE } from '../distrito/pecas.js';
import { farolDoDistrito } from '../distrito/farois.js';
import { geoPessoa } from '../distrito/cerimonia.js';
const CENARIOS = import.meta.glob('../distrito/cenarios/d*.js');

const fotos = new Map();
/** Retrato do personagem num canvas (guardado por configuração). */
export function retrato(cfg, fundo) {
  const k = JSON.stringify(cfg) + fundo; if (fotos.has(k)) return fotos.get(k); const p = createCharacter(cfg, { cache: true }), c = document.createElement('canvas'); c.width = c.height = 256;
  try { c.getContext('2d').drawImage(portrait(p, { size: 256, framing: 'bust', background: '#' + fundo }), 0, 0, 256, 256); } catch (e) { console.warn('retrato', e); } finally { p.dispose(); } fotos.set(k, c); return c;
}
/** Cartaz de papel: foto, nome e uma linha. tipo: 'festa' | 'velho' (um ano depois) | 'luto' (o parceiro). */
function folha(foto, nome, linha, cor, tipo) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 360; const g = c.getContext('2d'), luto = tipo === 'luto';
  g.fillStyle = luto ? '#d8d2c4' : '#f4e4c4'; g.fillRect(0, 0, 256, 360); g.fillStyle = luto ? '#4a4650' : '#' + cor; g.fillRect(10, 10, 236, 236); if (luto) g.filter = 'grayscale(1)'; g.drawImage(foto, 18, 18, 220, 220); g.filter = 'none';
  g.textAlign = 'center'; g.fillStyle = luto ? '#3a3640' : '#8e2f2a'; g.font = '700 46px "Grenze Gotisch", serif'; g.fillText(nome, 128, 294, 236); g.fillStyle = '#4a3a30'; g.font = '700 23px "Alegreya Sans", sans-serif'; g.fillText(linha, 128, 332, 236);
  if (tipo === 'velho') { g.fillStyle = '#b9ab92a0'; g.fillRect(0, 0, 256, 360); g.globalCompositeOperation = 'destination-out'; for (const [x, y, w] of [[0, 330, 60], [200, 0, 80], [226, 300, 40]]) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y); g.lineTo(x + w * .4, y + w); g.fill(); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide, transparent: tipo === 'velho', alphaTest: .4 });
}

/** Ficha do cenário do distrito (céu, clima, praça…). */
export const cenario = async (d) => (await CENARIOS[`../distrito/cenarios/d${String(d.id).padStart(2, '0')}.js`]()).default;
/** Vila pronta. op: { aceso, tipo: 'festa'|'velho', linha, cartazes } */
export async function montar(jogo, d, { aceso = true, tipo = 'festa', linha = '', cartazes = true } = {}) {
  const e = jogo.estado, def = await cenario(d), r = sorteador(e.semente + 'volta' + tipo), noite = tipo === 'velho';
  const cena = new THREE.Scene(), mundo = new MundoDistrito(def.mundo), luz = iluminar(cena, def.ceu), limpar = [];
  terreno(cena, mundo, def.terreno); const agua = def.agua ? aguaVoxel(cena, def.mundo.agua, def.agua.cor, def.agua) : null;
  const longe = arredores(cena, d, luz, { f: def.mundo.altura, ...def.terreno, agua: def.mundo.agua ?? null });
  const obra = new Obra(cena, mundo), festa = obra.festa = new Obra(cena, null, { bloco: 0 }); def.construir(obra, { cena });
  const pr = { y: mundo.alturaEm(def.praca.x, def.praca.z), ...def.praca }, cs = Math.cos(pr.rot), sn = Math.sin(pr.rot), W = (x, y, z) => [pr.x + x * cs + z * sn, pr.y + y, pr.z - x * sn + z * cs];
  obra.em(pr.x, pr.z, pr.rot, () => palanque(obra, d.cores, { cor: def.palanque }), pr.y); obra.em(def.sino.x, def.sino.z, def.sino.rot, () => sino(obra), pr.y);
  for (const p of def.postos) obra.em(p.x, p.z, p.rot, () => p.fazer(obra), p.y ?? mundo.alturaEm(p.x, p.z));
  const topo = farolDoDistrito(obra, mundo, d, pr, aceso);
  if (!noite) obra.em(pr.x, pr.z, pr.rot, () => { for (const [a, b] of [[[-3.3, 4.6, -1.3], [-6.4, 3.4, 7]], [[3.3, 4.6, -1.3], [6.4, 3.4, 7]], [[-6.4, 3.4, 7], [6.4, 3.4, 7]]]) varal(obra, a, b, d.cores, { n: 13, cai: .5, tam: .34 }); for (const s of [-1, 1]) obra.cx(s * 6.4, 0, 7, .16, 3.5, .16, MADE); }, pr.y);
  else obra.em(pr.x, pr.z, pr.rot, () => { for (const x of [-2, -.7, .7, 2]) lanternaFixa(obra, x, 2.8, -1.1, 'FFC060', 1.14); }, pr.y);
  // cartazes: só onde há chão livre
  const livre = (X, Z, q) => { const y = mundo.chaoEm(X, Z, pr.y + .6); return Math.abs(y - pr.y) < .8 && [...mundo.perto(X, Z, q)].every((c) => !(c.topo > y + .4 && c.base < y + 1.5 && mundo.dentro(c, X, Z, q))); };
  const poeCartaz = (x, z, rot, mat, w = 1) => { const [X, , Z] = W(x, 0, z), y = mundo.chaoEm(X, Z, pr.y + .6), R = pr.rot + rot; obra.em(X, Z, R, () => { obra.cx(0, 0, -.06, .1, 1.9 * w, .1, MADE, { col: true }); obra.cx(0, .55, -.03, 1.06 * w, 1.42 * w, .05, MADE); }, y); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 1.36 * w), mat); m.position.set(X, y + .55 + .71 * w, Z).addScaledVector(new THREE.Vector3(Math.sin(R), 0, Math.cos(R)), .012); m.rotation.y = R; m.receiveShadow = true; cena.add(m); limpar.push(m.geometry); return new THREE.Vector3(X, y, Z); };
  const t = e.tributo, mat = folha(retrato(t.config, d.cores[0]), t.nome, linha, d.cores[0], tipo); limpar.push(mat, mat.map); let n = 0;
  /** Flores e velas que a vila deixou ao pé do retrato de quem não voltou; o meio fica livre para a lanterna. */
  const memorial = (l) => obra.em(l.x, l.z, l.rot, () => { for (const [k, x, z, n] of [['daisy', -.62, .28, 9], ['poppy', .6, .24, 7], ['bluebell', -.42, -.3, 6], ['daisy', .46, -.3, 6]]) obra.asset('flowers', { kind: k, count: n, size: .5, seed: 1 + n % 3 }, { x, y: 0, z, col: false }); for (const [x, z, e] of [[-.34, .5, .9], [.33, .56, .75], [-.86, .52, .7], [.86, .44, .85]]) { obra.cx(x, 0, z, .1, .14 * e, .1, 'EADFC4'); obra.cx(x, .14 * e, z, .04, .06, .04, 'FFC860', { brilho: true }); } obra.cx(0, 0, .1, .7, .035, .3, 'B84A52'); }, l.y);
  let luto = null; if (!noite) for (const [x, z, rot] of [[-7.6, 6.6, 1.3], [7.6, 7, -1.3], [-5.4, 10.6, .9], [5.4, 11, -.9], [-4.2, 3.2, 1], [4.2, 3.4, -1], [0, 11, 0]]) { const [X, , Z] = W(x, 0, z), p = e.elenco.find((q) => q.distrito === t.distrito && !q.ehJogador); if (!livre(X, Z, .7) && x) continue; const m = folha(retrato(p.config, '55505C'), p.nome, 'Vigília 41', '55505C', 'luto'); limpar.push(m, m.map); luto = poeCartaz(x, z, rot, m, .7); luto.rot = pr.rot + rot; memorial(luto); break; }
  // nenhum cartaz de festa na frente do retrato de quem não voltou: ali acontece a conversa com o avô
  for (const [x, z, rot] of [[-4.6, 1.2, .35], [4.4, 1.4, -.35], [-6.6, 4, 1.1], [6.8, 4.6, -1.1], [-6.2, 9, 1.2], [6.2, 9, -1.2], [-3.4, 13, .4], [3.6, 13.4, -.4], [-3, 18, .4], [3, 19, -.4], [-3.4, 24, .4], [3.4, 25, -.4]]) { const [X, , Z] = W(x, 0, z); const dx = luto ? X - luto.x : 9, dz = luto ? Z - luto.z : 9, tapa = Math.hypot(dx, dz) < 4 && dx * Math.sin(luto.rot) + dz * Math.cos(luto.rot) > 0; if (cartazes && n < 9 && !tapa && livre(X, Z, .8)) { poeCartaz(x, z, rot, mat); n++; } }
  obra.finalizar(); festa.finalizar(); if (noite) for (const m of festa.malhas) m.visible = false;
  const lampadas = Array.from({ length: 3 }, (_, i) => { const l = new THREE.PointLight(0xffb060, noite ? 18 : 0, 13, 1.5); l.position.set(...W([0, -4, 4][i], 3.2, [3, 6, 6][i])); cena.add(l); return l; });
  // facho do farol: dois cones de luz girando
  let facho = null; if (aceso) { facho = new THREE.Group(); const g = new THREE.CylinderGeometry(.2, 2.6, 26, 8, 1, true).translate(0, -13, 0).rotateX(-Math.PI / 2), pz = g.attributes.position, cz = new Float32Array(pz.count * 3); for (let i = 0; i < pz.count; i++) cz.fill(Math.abs(pz.getZ(i)) < 1 ? 1 : 0, i * 3, i * 3 + 3); g.setAttribute('color', new THREE.BufferAttribute(cz, 3)); const m = new THREE.MeshBasicMaterial({ color: 0xffe2a0, vertexColors: true, transparent: true, opacity: .3, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false }); for (const a of [0, Math.PI]) { const k = new THREE.Mesh(g, m); k.rotation.y = a; facho.add(k); } facho.position.set(topo.x, topo.y, topo.z); cena.add(facho); limpar.push(g, m); }
  if (noite) { luz.sol.color.set(0x8fa4e8); luz.sol.intensity = .95; luz.dir.set(-.45, 1, .5).normalize(); luz.hemi.color.set(0x4a5a98); luz.hemi.groundColor.set(0x2a2438); luz.hemi.intensity = 1.25; cena.background.set(0x0f1530); cena.fog?.color.set(0x0f1530); if (agua) agua.material.color.multiplyScalar(.35); }

  /** Multidão instanciada. pontos: [x, z, giro] locais; pula conforme `animo`. */
  const chao = (x, z) => { const [X, , Z] = W(x, 0, z); return mundo.chaoEm(X, Z, pr.y + .6); };
  const PELE = ['F6D2BC', 'C98E6B', '8D5A3E', '5A3A2A'], CAB = ['2B1E1A', '5A3A22', 'B5482A', 'C9A15A'], gente = { animo: noite ? 0 : .5, m: [], t: 0 };
  function multidao(pontos) {
    const tipos = Array.from({ length: 5 }, (_, i) => ({ g: geoPessoa(mix(d.cores[i % 3], '3A3040', .25), mix(d.cores[(i + 1) % 3], '2A2430', .45), PELE[i % 4], CAB[(i * 3) % 4]), l: [] }));
    for (const [x, z, giro = Math.PI] of pontos) { const [X, , Z] = W(x, 0, z), y = chao(x, z); if (Math.abs(y - pr.y) > .7 || !livre(X, Z, .3)) continue; r.de(tipos).l.push({ x: X, y, z: Z, rot: pr.rot + giro + r.entre(-.2, .2), e: r.entre(.92, 1.06), f: r() * 9 }); }
    for (const q of tipos) { limpar.push(q.g); if (!q.l.length) continue; const im = new THREE.InstancedMesh(q.g, materials(.047), q.l.length); im.userData.l = q.l; im.castShadow = im.receiveShadow = true; im.frustumCulled = false; cena.add(im); gente.m.push(im); limpar.push(im); } mexer(0);
  }
  const O = new THREE.Object3D(); function mexer(dt) { gente.t += dt * (3 + gente.animo * 5); for (const im of gente.m) { im.userData.l.forEach((p, i) => { O.position.set(p.x, p.y + Math.max(0, Math.sin(gente.t + p.f)) * .2 * gente.animo, p.z); O.rotation.y = p.rot; O.scale.set(1, p.e, 1); O.updateMatrix(); im.setMatrixAt(i, O.matrix); }); im.instanceMatrix.needsUpdate = true; } }
  const ar = def.ar?.(cena) ?? [];
  return { def, cena, mundo, luz, pr, W, chao, livre, obra, luto, topo, gente, multidao, r, lampadas,
    atualizar(dt, foco) { if (agua) agua.userData.t.value += dt; obra.atualizar(dt); for (const a of ar) a.atualizar(dt); if (gente.animo > .02) mexer(dt); if (facho) facho.rotation.y += dt * .5; if (foco) luz.seguir(foco); },
    sair() { obra.dispose(); festa.dispose(); longe?.dispose(); for (const x of limpar) x.dispose?.(); } };
}
