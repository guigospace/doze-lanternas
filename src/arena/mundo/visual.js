// visual.js — tudo que fica em cima do terreno: plantas e recursos instanciados com LOD e corte por visão, marcos, prédios, Coroa, caixas, borda.
import * as THREE from 'three';
import { MODELOS, VENTO } from './modelos.js';
import { MARCOS3D, CORES_GRUTA, ROCHA_GRUTA, COBRE, montar, predio, coroa3D, pedestal, caixa3D, DOBRADICA } from './marcos.js';
import { PLANTAS } from './biomas.js';
import { N, H, RAIO, PASSO } from './gerar.js';
import { farol3D } from './farol.js';
import { malhar } from './malhar.js';
import { Voxels, hash } from 'guigo-voxel-engine';
const tempo = { value: 0 };
/** Materiais [iluminado, aceso]: variação por voxel, tom por instância e vento, num programa só.
 *  faixa = [começa a surgir, surgiu, começa a sumir, sumiu] em metros: os níveis de detalhe se misturam ponto a ponto, sem salto. encolhe: some afundando no chão. */
function materiais(s, { vento = 0, pulso = 0, faixa = [-2, -1, 1e8, 2e8], encolhe = 0 } = {}) {
  const u = { faixa: { value: new THREE.Vector4(...faixa) }, encolhe: { value: encolhe }, voxel: { value: s }, vento: { value: vento }, pulso: { value: pulso }, tempo }, patch = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLoc; varying vec3 vNor; varying float vTom; varying vec2 vMis; uniform float vento, tempo, encolhe; uniform vec4 faixa;').replace('#include <begin_vertex>', `#include <begin_vertex>
vLoc = position; vNor = normal; vTom = .5; vMis = vec2(1., 0.);
#ifdef USE_INSTANCING
 vec3 raizI = instanceMatrix[3].xyz; float dI = length((raizI - cameraPosition) * vec3(1., .6, 1.));
 vMis = vec2(clamp((dI - faixa.x) / (faixa.y - faixa.x), 0., 1.), clamp((dI - faixa.z) / (faixa.w - faixa.z), 0., 1.));
 if (encolhe > .5) { transformed *= 1. - vMis.y; vMis.y = 0.; } else if (vMis.x <= 0. || vMis.y >= 1.) transformed *= 0.;
 vTom = fract(sin(dot(raizI.xz, vec2(12.9898, 78.233))) * 43758.5453);
 float fV = tempo * 1.6 + raizI.x * .22 + raizI.z * .17; float qV = position.y * position.y * vento; transformed.x += (sin(fV) + .4 * sin(fV * 2.7)) * qV; transformed.z += cos(fV * .8) * qV * .6;
#endif`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vLoc; varying vec3 vNor; varying float vTom; varying vec2 vMis; uniform float voxel, tempo, pulso;
float hV(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }`).replace('#include <color_fragment>', `#include <color_fragment>
float gM = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715)))); if (gM >= vMis.x || gM < vMis.y) discard;
diffuseColor.rgb *= .93 + hV(floor(vLoc / voxel - vNor * .5) + 50.) * .14; diffuseColor.rgb *= vec3(.9 + vTom * .22, .92 + vTom * .16, .94 + vTom * .08);
diffuseColor.rgb *= 1. + pulso * (.5 + .5 * sin(tempo * 2.2 + vTom * 40.));`);
  };
  const a = new THREE.MeshLambertMaterial({ vertexColors: true }), b = new THREE.MeshBasicMaterial({ vertexColors: true }); a.onBeforeCompile = b.onBeforeCompile = patch; return [a, b];
}
const frustum = new THREE.Frustum(), mp = new THREE.Matrix4(), esfera = new THREE.Sphere(), eixoY = new THREE.Vector3(0, 1, 0);
/** Instâncias com LOD, corte por visão e itens que somem. niveis: [{ geo, ate, sombra, de, mats }] do perto ao longe; na faixa de troca o item entra nos dois níveis. */
const MAT_SOMBRA = new THREE.MeshLambertMaterial();
const SOBRA = 2, SOMBRA = 48;   // m que a câmera pode andar antes de refazer a lista; além de SOMBRA o mapa de sombra não alcança
class Grupo {
  constructor(cena, itens, niveis, alt, sombra, raio) {
    this.itens = itens; this.niveis = niveis; this.alt = alt; this.raio = raio || alt * .75; const n = itens.length; this.mat = new Float32Array(n * 16); this.vis = new Uint8Array(n).fill(1);
    const m = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
    itens.forEach((e, i) => { m.compose(p.set(e.x, e.y, e.z), q.setFromAxisAngle(eixoY, e.rot || 0), s.setScalar(e.esc || 1)); this.mat.set(m.elements, i * 16); });
    this.ims = niveis.map((l) => { const im = new THREE.InstancedMesh(l.geo, l.geo.groups.length > 1 ? l.mats : l.mats[0], n); im.count = 0; im.frustumCulled = false; im.receiveShadow = l.de < 55; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); cena.add(im); return im; });
    // a sombra sai de uma malha só dela, já reduzida: some no desenho normal (0 cópias) e aparece só no mapa de sombra
    if (sombra) { const im = this.imS = new THREE.InstancedMesh(sombra.geo, MAT_SOMBRA, n); im.count = this.nS = 0; im.frustumCulled = false; im.castShadow = true; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.onBeforeShadow = () => { im.count = this.nS; }; im.onAfterShadow = () => { im.count = 0; }; this.ateS = Math.min(sombra.ate, SOMBRA + (raio || 0)); cena.add(im); }
  }
  _por(l, n, i) { this.ims[l].instanceMatrix.array.set(this.mat.subarray(i * 16, i * 16 + 16), n * 16); }
  atualizar(c) {
    const L = this.niveis, k = L.length, cont = new Array(k).fill(0), max = L[k - 1].ate, S = this.imS; let nS = 0; for (let i = 0; i < this.itens.length; i++) {
      if (!this.vis[i]) continue; const e = this.itens[i], dx = e.x - c.x, dz = e.z - c.z, d = Math.hypot(dx, dz, (e.y - c.y) * .6); if (d > max + SOBRA) continue;
      if (d > 16) { esfera.center.set(e.x, e.y + this.alt * .5, e.z); esfera.radius = this.raio + (d < 40 ? 4 : 1.5); if (!frustum.intersectsSphere(esfera)) continue; }
      for (let l = 0; l < k; l++) if (d > L[l].de - SOBRA && d < L[l].ate + SOBRA) this._por(l, cont[l]++, i);
      if (S && d < this.ateS) S.instanceMatrix.array.set(this.mat.subarray(i * 16, i * 16 + 16), nS++ * 16);
    }
    if (S) { this.nS = nS; S.visible = nS > 0; S.instanceMatrix.clearUpdateRanges(); if (nS) { S.instanceMatrix.addUpdateRange(0, nS * 16); S.instanceMatrix.needsUpdate = true; } }
    this.ims.forEach((im, l) => { im.count = cont[l]; im.visible = cont[l] > 0; im.instanceMatrix.clearUpdateRanges(); if (cont[l]) { im.instanceMatrix.addUpdateRange(0, cont[l] * 16); im.instanceMatrix.needsUpdate = true; } });
  }
}
export function criarVisual(m, jogo) {
  const toque = !!jogo.entrada?.tq || !!globalThis.matchMedia?.('(pointer: coarse)').matches, PERTO = toque ? .42 : 1, FIM = toque ? .65 : 1;   // celular: troca antes e enxerga plantas miúdas até menos longe
  const d = m.d, cena = m.cena, geos = new Set(), mats = new Set(), grupos = [], G = (g) => (geos.add(g), g), Mt = (s, o) => { const l = materiais(s, o); l.forEach((x) => mats.add(x)); return l; };
  const nivel = (o, f, ate, sombra, enche) => ({ geo: G(Array.isArray(o) ? montar(o, f) : malhar(f === 1 ? o.v : o.v.reduce(f, enche), o.s * f)), ate, sombra });   // o = peça { v, s } com redução f, ou lista de partes com voxel mínimo f (m)
  const ondeEsta = new Map();   // item → [grupo, índice]
  const grupo = (itens, o, faixas, op, alt, raio) => { if (!itens.length) return null; const mis = (a) => Math.max(4, a * .16), F = faixas.map(([f, a, ...r], i) => [f, i < faixas.length - 1 ? a * PERTO : a > 200 ? a : a * FIM, ...r]), L = F.map(([f, ate, som, enche], i) => { const u = i === F.length - 1, de = i ? F[i - 1][1] : -9, q = i ? de - mis(de) : -9, some = u && ate < 200;
      return { ...nivel(o, f, ate, som, enche), de: q, mats: Mt(o.s ?? .1, { ...op, faixa: [q, i ? de : -8, u ? (some ? ate * .72 : 1e8) : ate - mis(ate), u && !some ? 2e8 : ate], encolhe: some ? 1 : 0 }) }; }), iS = F.findLastIndex(([, , som]) => som), g = new Grupo(cena, itens, L, alt, iS < 0 ? null : { geo: L[iS].geo, ate: F[iS][1] }, raio); itens.forEach((e, i) => ondeEsta.set(e, [g, i])); grupos.push(g); return g; };
  const porModelo = (l, chave) => { const r = new Map(); for (const e of l) { const k = chave(e); if (!r.has(k)) r.set(k, []); r.get(k).push(e); } return r; };
  // plantas: duas variações das mais comuns
  const cont = {}; for (const p of d.plantas) cont[p.modelo] = (cont[p.modelo] || 0) + 1;
  let ix = 0; for (const p of d.plantas) p.var = cont[p.modelo] > 60 ? ix++ % 2 : 0;
  for (const [k, l] of porModelo(d.plantas, (p) => `${p.modelo}:${p.var}`)) { const [nome, v] = k.split(':'), P = PLANTAS[nome]; grupo(l, MODELOS[nome](3 + +v * 5), P.h > 3 ? [[1, 26, true], [2, 62, true], [4, 170, false, P.r < .3 ? .1 : .2], [6, 420, false, P.r < .3 ? .06 : .16]] : [[1, 26, true], [2, 62, true], [3, 210, false, .25]], { vento: VENTO[nome] || 0 }, P.h * 1.3); }
  const tocos = d.plantas.filter((p) => PLANTAS[p.modelo].arv).map((p) => ({ x: p.x, y: p.y, z: p.z, rot: p.rot, esc: p.esc * Math.min(1.6, p.r / .32), planta: p })), gt = grupo(tocos, MODELOS.toco(), [[1, 50, true], [2, 130, false]], {}, .6); gt?.vis.fill(0); const tocoDe = new Map(tocos.map((t) => [t.planta, t]));
  // recursos soltos
  const soltos = m.recursos.filter((e) => !e.planta).map((e) => ({ x: e.pos.x, y: e.pos.y, z: e.pos.z, rot: e.rot, esc: e.esc * 1.15, rec: e })), itemDe = new Map(soltos.map((s) => [s.rec, s]));
  for (const [t, l] of porModelo(soltos, (s) => s.rec.tipo)) grupo(l, MODELOS[`r_${t}`](5), [[1, 32, true], [2, 120, false]], { vento: VENTO[`r_${t}`] || 0, pulso: .16 }, 1);
  // enfeites e mato alto
  for (const [n, l] of porModelo(d.enfeites, (e) => e.modelo)) l.forEach((e, i) => { e.var = i % 2; }), [0, 1].forEach((v) => grupo(l.filter((e) => e.var === v), MODELOS[n](3 + v), [[1, 27, false], [2, 66, false, .2]], { vento: VENTO[n] || 0 }, .7));
  const mato = []; for (let k = 0; k < N * N; k++) if (d.mato[k]) { const i = k % N, j = k / N | 0; mato.push({ x: i + .5 - H + (hash(i, j, 1) - .5) * .5, y: Math.max(d.alt[k] * PASSO, -.3), z: j + .5 - H + (hash(i, j, 2) - .5) * .5, rot: hash(i, j, 3) * 6.28, esc: .85 + hash(i, j, 4) * .45, var: hash(i, j, 5) > .5 ? 1 : 0 }); }
  for (const v of [0, 1]) grupo(mato.filter((e) => e.var === v), MODELOS[d.B.mato](5 + v), [[1, 27, false], [2, 44, false, .1], [3, 68, false, .1], [5, 115, false, .1]], { vento: VENTO[d.B.mato] }, 1.6);
  // marcos, prédios, Coroa, pedestais
  const mG = Mt(.2), malha = (v, s, x, y, z, rot, mt = mG, sombra = true) => { const g = G(v.geometry({ size: s, origin: 'none', quantize: 24 })), o = new THREE.Mesh(g, g.groups.length > 1 ? mt : mt[0]); o.position.set(x, y, z); o.rotation.y = rot; o.castShadow = sombra; o.receiveShadow = true; o.updateMatrixWorld(); cena.add(o); return o; };
  const marcos = d.marcos.map((k) => ({ k, g: grupo([k], MARCOS3D[k.tipo]({ cores: CORES_GRUTA[d.id], musgo: COBRE[d.id], rocha: ROCHA_GRUTA[d.id], cobre: COBRE[d.id] }), [[0, 36, true], [.2, 95, true], [.4, 500, false]], {}, 9, k.raio + 5) }));
  for (const [v, l] of porModelo(d.predios, (p) => p.v)) grupo(l, predio(v), [[0, 34, true], [.2, 90, true], [.4, 400, false]], {}, 7, 8);
  malha(coroa3D(d.coroa.monolitos), .2, 0, d.coroa.y, 0, 0); malha(farol3D(), .2, 0, d.coroa.y, 0, 0);
  grupo(d.pedestais.map((p) => ({ ...p, rot: p.rot })), { v: pedestal(), s: .05 }, [[1, 45, true], [2, 220, false]], {}, 1);
  // caixas: cada uma num suporte que some de longe (o inventário mexe só na malha)
  const mC = Mt(.05), gC = [1, 2, 3].map((q) => G(caixa3D(q).geometry({ size: .05, origin: 'none' }))), suportes = [], abrindo = [];
  // aberta: o corpo oco fica no lugar e a tampa vira para trás, presa na dobradiça
  const vaos = {}, vao = (q) => vaos[q] ??= ['corpo', 'tampa'].map((p) => { const g = G(caixa3D(q, p).geometry({ size: .05, origin: 'none' })); if (p === 'tampa') g.translate(...DOBRADICA.map((v) => -v * .05)); return g; });
  const abrir = (o, s, q) => { const [corpo, tampa] = vao(q), mt = (g) => (g.groups.length > 1 ? mC : mC[0]), l = new THREE.Mesh(tampa, mt(tampa)); o.geometry = corpo; o.material = mt(corpo); l.castShadow = l.receiveShadow = true; l.position.set(...DOBRADICA.map((v) => v * .05)); s.add(l); abrindo.push({ l, k: 0 }); };
  const caixas = d.caixas.map((c, i) => { const g = gC[c.qualidade - 1], o = new THREE.Mesh(g, g.groups.length > 1 ? mC : mC[0]), s = new THREE.Group(); o.castShadow = o.receiveShadow = true; s.position.set(c.x, c.y, c.z); s.rotation.y = c.rot; s.add(o); cena.add(s); suportes.push(s); return { aberta: false, abrir() { if (!this.aberta) { this.aberta = true; abrir(o, s, c.qualidade); } }, id: `caixa-${i}`, pos: s.position.clone(), rot: c.rot, qualidade: c.qualidade, alto: !!c.alto, malha: o }; });
  // ---- borda: cortina de fitas de luz entre postes de pedra
  const uB = { tempo, foco: { value: new THREE.Vector3() }, cor: { value: new THREE.Color('#FFB04A') }, cor2: { value: new THREE.Color('#5A62E8') }, noite: { value: 0 } };
  const gB = G(new THREE.CylinderGeometry(RAIO + .9, RAIO + .9, 34, 128, 1, true)), mB = new THREE.ShaderMaterial({ uniforms: uB, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec3 vP; void main(){ vP = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }',
    fragmentShader: `varying vec3 vP; uniform float tempo, noite; uniform vec3 foco, cor, cor2;
float h1(float n){ return fract(sin(n * 91.7) * 43758.5); }
void main(){ float a = atan(vP.z, vP.x) * ${(RAIO + .9).toFixed(1)}, y = vP.y; vec2 q = floor(vec2(a, y) * 2.5) / 2.5; float col = floor(q.x / 1.2), s = h1(col);
  float sobe = fract(q.y / (7. + s * 9.) - tempo * (.05 + s * .09) + s * 7.); float fita = smoothstep(.55, 1., sobe) * step(.35, h1(col + 3.));
  float alt = 1. - smoothstep(4., 30., y); float perto = 1. - smoothstep(4., 46., distance(vP.xz, foco.xz)); float base = .05 + .05 * noite;
  float f = (fita * (.16 + .9 * perto) + base + perto * .1) * alt; gl_FragColor = vec4(mix(cor2, cor, clamp(s * .8 + perto * .5, 0., 1.)) * f, f); }` }); mats.add(mB);
  const cort = new THREE.Mesh(gB, mB); cort.position.y = 14; cort.renderOrder = 4; cena.add(cort);
  const postes = Array.from({ length: 60 }, (_, k) => { const a = k / 60 * 6.28318, x = Math.cos(a) * (RAIO + .9), z = Math.sin(a) * (RAIO + .9); return { x, z, y: Math.max(-1.2, m.alturaEm(x, z)), rot: -a, esc: 1 }; }), vp = pedestalPoste(); grupo(postes, vp, [[1, 80, true], [2, 330, false, .1]], {}, 6);
  // ---- laço
  let t = 0; const ant = { p: new THREE.Vector3(1e9, 0, 0), q: new THREE.Quaternion() }, agora = new THREE.Quaternion();
  const refazer = (cam) => { cam.updateMatrixWorld(); frustum.setFromProjectionMatrix(mp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); for (const g of grupos) g.atualizar(cam.position); for (const s of suportes) s.visible = s.position.distanceTo(cam.position) < 130; ant.p.copy(cam.position); ant.q.copy(cam.quaternion); t = .35; };
  return {
    caixas, marcos,
    mostrar(e, sim) {
      const alvo = e.planta || itemDe.get(e), l = ondeEsta.get(alvo); if (!l) return; l[0].vis[l[1]] = sim ? 1 : 0;
      if (e.planta) { const q = ondeEsta.get(tocoDe.get(e.planta)); if (q) q[0].vis[q[1]] = sim ? 0 : 1; } t = 0;
    },
    noite(v) { uB.noite.value = v; },
    atualizar(dt, cam, foco) {
      tempo.value += dt; t -= dt; for (let i = abrindo.length; i--;) { const a = abrindo[i]; a.k = Math.min(1, a.k + dt * 2.6); a.l.rotation.x = -1.9 * (1 - (1 - a.k) ** 3); if (a.k === 1) abrindo.splice(i, 1); } uB.foco.value.copy(foco); agora.copy(cam.quaternion);
      if (t <= 0 || ant.p.distanceToSquared(cam.position) > 1.4 || ant.q.angleTo(agora) > .05) refazer(cam);
    },
    sair() { geos.forEach((g) => g.dispose()); mats.forEach((x) => x.dispose()); for (const g of grupos) { g.ims.forEach((i) => i.dispose()); g.imS?.dispose(); } },
  };
}
function pedestalPoste() { const v = new Voxels(); for (let y = -8; y < 26; y++) { const w = y < 0 ? 4 : 3 - Math.floor(y / 10); v.box(-w, y, -w, w, y + 1, w, y % 6 === 0 ? '24233A' : '34334D'); } v.box(-1, 26, -1, 1, 29, 1, 'FFB84A', true); v.box(-2, 29, -2, 2, 30, 2, '24233A'); return { v, s: .2 }; }
