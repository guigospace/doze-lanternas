// comum.js — peças usadas pelo trem, pela capital, pelo final e pela derrota.
import * as THREE from 'three';
import { Voxels, mesh, darken, mix } from 'guigo-voxel-engine';
import { randomNpc, registerPart } from 'guigo-voxel-character-creator';
import { CABELOS_CAPITAL, MODA } from '../../dados/guardaroupa.js';
import { sorteador, limitar } from '../../core/util.js';
import { lanterna } from '../titulo/index.js';

/** Cena de corte: tudo o que passa por ela termina na hora se o jogador segurar Espaço. */
export class Cena {
  constructor(jogo, jogador = null) { this.jogo = jogo; this.jogador = jogador; this.ativa = false; this.pulou = false; this.prog = 0; this.meus = []; }
  /** Cancela uma caminhada de cena que ficou pela metade (cena pulada). */
  parar() { const a = this.jogador?.ator; if (a?.destino) { const d = a.destino; a.destino = null; d.ok(false); a.laco('Idle'); } }
  comecar() {
    this.parar();
    this.ativa = true; this.pulou = false; this.prog = 0; const j = this.jogador; if (j) { j.controle = false; j.semCamera = true; j.ator.laco('Idle'); }
    this.jogo.entrada.bloquear('cena', true); this.jogo.ui.faixas(true); this.jogo.ui.objetivo(null); this.jogo.ui.dica(null);
    this.el?.remove(); this.el = this.jogo.ui.el('div', { class: 'tq-pular', 'data-toca': 'Space', style: 'right:26px;bottom:2.6vh;z-index:25;font-size:15px;opacity:.75;width:190px;text-align:right', html: '<span data-tq="Segure aqui para pular"><span class="tecla">Espaço</span> segure para pular</span><div class="barra" style="height:3px;margin-top:5px;background:#0000"><i style="width:0"></i></div>' });
  }
  acabar() {
    this.parar();
    this.ativa = false; this.el?.remove(); this.el = null; this.jogo.ui.legenda(null); this.jogo.ui.faixas(false); this.jogo.entrada.liberar('cena');
    const j = this.jogador; if (j) { j.controle = true; j.semCamera = false; j.cam.pronta = false; }
  }
  /** Executa fn(cena) entre comecar() e acabar(). */
  async rodar(fn) { this.comecar(); try { await fn(this); } finally { this.acabar(); } }
  atualizar(dt) {
    if (!this.ativa || this.pulou) return;
    this.prog = this.jogo.entrada.segurando('Space', true) ? this.prog + dt : 0;
    const i = this.el?.querySelector('i'); if (i) i.style.width = limitar(this.prog / .7, 0, 1) * 100 + '%';
    if (this.prog >= .7) { this.pulou = true; this.el?.remove(); this.jogo.ui.legenda(null); for (const a of this.meus) a.t = a.dur; }
  }
  animar(dur, fn, ease) {
    const p = this.jogo.animar(this.pulou ? .001 : dur, fn, ease), a = this.jogo.anims.at(-1); this.meus.push(a);
    return p.then(() => { this.meus = this.meus.filter((x) => x !== a); });
  }
  esperar(s) { return this.animar(s, null); }
  camera(de, para, dur) {
    const v = (a) => new THREE.Vector3(...a), p0 = v(de.pos), a0 = v(de.alvo), p1 = v((para || de).pos), a1 = v((para || de).alvo), a = new THREE.Vector3();
    return this.animar(dur, (k) => { this.jogo.camera.position.lerpVectors(p0, p1, k); this.jogo.camera.lookAt(a.lerpVectors(a0, a1, k)); });
  }
  async legenda(texto, dur = 3.2) { if (this.pulou) return; this.jogo.ui.legenda(texto); await this.esperar(dur); this.jogo.ui.legenda(null); }
  /** Falas sem escolha somem se a cena foi pulada. */
  async falar(nome, falas, op = {}) { if (this.pulou && !op.escolhas) return undefined; return this.jogo.ui.dialogo(nome, this.pulou ? [falas].flat().slice(-1) : falas, op); }
}

/** Pergunta com relógio. opcoes: [texto]. Devolve o índice, ou -1 se o tempo acabar. */
export function perguntar(jogo, { titulo, pergunta, opcoes, tempo = 9, topo = '50%' }) {
  return new Promise((ok) => {
    const p = jogo.ui.painel(`<h2 style="font-size:32px">${jogo.ui.escapar(titulo)}</h2><p style="font-size:21px;margin:10px 0 14px">${jogo.ui.escapar(pergunta)}</p><div class="barra" style="background:#0002;margin-bottom:14px"><i style="width:100%;background:var(--brasa)"></i></div><div style="display:grid;gap:8px">${opcoes.map((o, i) => `<button class="botao" style="text-align:left;background:#fff7e4" data-i="${i}">${i + 1}. ${jogo.ui.escapar(o)}</button>`).join('')}</div>`,
      { estilo: `left:50%;top:${topo};transform:translate(-50%,-50%);width:min(620px,92vw);z-index:40` });
    let fim = false; const i = p.el.querySelector('i');
    const sair = (r) => { if (fim) return; fim = true; removeEventListener('keydown', k); p.fechar(); ok(r); };
    const k = (e) => { const n = +e.key - 1; if (n >= 0 && n < opcoes.length) sair(n); };
    addEventListener('keydown', k); p.el.onclick = (e) => { const n = e.target.dataset?.i; if (n !== undefined) sair(+n); };
    let s = Math.ceil(tempo);
    jogo.animar(tempo, (q) => { if (fim) return; i.style.width = (1 - q) * 100 + '%'; const r = Math.ceil((1 - q) * tempo); if (r < s) { s = r; if (r < 5) jogo.audio.tocar('tique'); } }, (t) => t).then(() => sair(-1));
  });
}

/** Soma em estado.entrevista e avisa. */
const NOMES = { carisma: 'Carisma', intimidacao: 'Intimidação', astucia: 'Astúcia' };
export function empurrar(jogo, id, q, aviso = true) {
  const e = jogo.estado.entrevista; e[id] = Math.round(limitar((e[id] || 0) + q, 0, 1) * 1000) / 1000;
  if (aviso && Math.abs(q) >= .005) jogo.ui.aviso(`${NOMES[id]} ${q > 0 ? '+' : '−'}${Math.round(Math.abs(q) * 100)}`, q > 0 ? 'bom' : 'ruim');
}
export function lacar(jogo, id, q, nome) {
  const l = jogo.estado.lacos; l[id] = Math.round(limitar((l[id] || 0) + q, 0, 1) * 1000) / 1000;
  jogo.ui.aviso(q >= .1 ? `${nome} confia mais em você.` : q > 0 ? `${nome} confia um pouco mais em você.` : `${nome} confia menos em você.`, q >= .1 ? 'bom' : q > 0 ? '' : 'ruim');
}
export function anotar(jogo, texto) { const d = jogo.estado.dicas; if (!d.includes(texto)) d.push(texto); jogo.ui.aviso('Anotado: ' + texto, 'bom', 7); }

// ---------------- poses de palco ----------------
const POSES = {
  PoseAberta: [.5, { Tronco: [-8, 0, 0], Cabeca: [-10, 0, 0], BracoD: [-20, 0, -108], BracoE: [-20, 0, 108], AntebracoD: [-14, 0, 0], AntebracoE: [-14, 0, 0], PernaD: [0, 0, -7], PernaE: [0, 0, 7], Capa: [14, 0, 0] }],
  PoseDura: [.4, { Tronco: [10, -14, 0], Cabeca: [6, 12, 0], BracoD: [-34, 0, -30], BracoE: [16, 0, 26], AntebracoD: [-86, 0, 0], AntebracoE: [-24, 0, 0], PernaD: [-16, 0, -6], PernaE: [14, 0, 6], Capa: [8, 0, 0] }],
  PoseMeia: [.55, { Tronco: [2, 34, 0], Cabeca: [4, -46, 6], BracoD: [-62, 0, 8], BracoE: [14, 0, 8], AntebracoD: [-104, 0, 0], AntebracoE: [-12, 0, 0], PernaD: [4, 0, 0], PernaE: [-8, 0, 3], Capa: [6, 0, 0] }],
  Reverencia: [.9, { Tronco: [44, 0, 0], Cabeca: [16, 0, 0], BracoD: [-54, 0, 30], BracoE: [24, 0, 34], AntebracoD: [-60, 0, 0], AntebracoE: [-10, 0, 0], Capa: [-20, 0, 0] }],
  Erguer: [.8, { Tronco: [-6, 0, 0], Cabeca: [-16, 0, 0], BracoD: [-166, 0, -8], BracoE: [6, 0, 10], AntebracoD: [-6, 0, 0], AntebracoE: [-10, 0, 0], Capa: [8, 0, 0] }],
};
const G = Math.PI / 180, OSSOS = ['Tronco', 'Cabeca', 'BracoD', 'BracoE', 'AntebracoD', 'AntebracoE', 'PernaD', 'PernaE', 'Capa', 'AsaD', 'AsaE'];
/** Clipe de uma vez a partir de chaves { t, p: { Osso: [graus] } }; saída suave entre chaves marcadas com `sai`. */
function fazerClipe(g, altura, nome, dur, chaves) {
  const q = new THREE.Quaternion(), e = new THREE.Euler(), ts = [], ps = [];
  chaves.forEach((k, i) => { if (k.sai && i) for (let j = 1; j < 6; j++) { const f = j / 6, s = 1 - (1 - f) ** 3, a = chaves[i - 1]; ts.push(a.t + (k.t - a.t) * f); ps.push(Object.fromEntries(OSSOS.map((o) => [o, [0, 1, 2].map((n) => (a.p[o]?.[n] || 0) + ((k.p[o]?.[n] || 0) - (a.p[o]?.[n] || 0)) * s)]))); } ts.push(k.t); ps.push(k.p); });
  const tr = OSSOS.filter((o) => g.getObjectByName(o)).map((o) => new THREE.QuaternionKeyframeTrack(o + '.quaternion', ts, ps.flatMap((p) => { const r = p[o] || [0, 0, 0]; return q.setFromEuler(e.set(r[0] * G, r[1] * G, r[2] * G)).toArray(); })));
  tr.push(new THREE.VectorKeyframeTrack('Quadril.position', [0], [0, altura, 0]), new THREE.QuaternionKeyframeTrack('Quadril.quaternion', [0], [0, 0, 0, 1]));
  const c = new THREE.AnimationClip(nome, dur, tr); c.userData = { loop: false }; return c;
}
/** Dá as poses de palco a um Ator (toque com { manter: true }). */
export function darPoses(ator) {
  const clip = (n, d, k) => fazerClipe(ator.grupo, ator.p.measurements.leg * .025, n, d, k);
  for (const [n, [d, p]] of Object.entries(POSES)) ator.p.addClip(clip(n, d, [{ t: 0, p: {} }, { t: d * .6, p, sai: true }, { t: d, p }]));
  const onda = (s) => [0, .2, .4, .6, .8, 1, 1.2].map((t, i) => ({ t: t * 1.2, p: i % 6 ? { ['Braco' + s]: [-20, 0, (s === 'D' ? -1 : 1) * 148], ['Antebraco' + s]: [-10, 0, (s === 'D' ? -1 : 1) * (i % 2 ? 26 : -12)], Cabeca: [-4, s === 'D' ? -26 : 26, 0], Capa: [4, 0, 0] } : {} }));
  ator.p.addClip(clip('AcenoD', 1.44, onda('D'))); ator.p.addClip(clip('AcenoE', 1.44, onda('E')));
  return ator;
}

// ---------------- moda de Auréola ----------------
const anel = (V, r, y, c, glow) => { for (let x = -r - 1; x <= r; x++) for (let z = -r - 1; z <= r; z++) { const d = Math.hypot(x + .5, z + .5); if (d <= r && d > r - 1.7) V.set(x, y, z, c, glow); } };
const CHAPEUS = {
  'aur-disco': (V, a, b) => { V.cylinder(0, 0, 15, 18, 7, darken(a, .8)); for (let y = 18; y < 21; y++) V.cylinder(0, -1, y, y + 1, 9 + (y - 18) * 3, y === 20 ? a : b); },
  'aur-torre': (V, a, b) => { for (let i = 0; i < 6; i++) V.cylinder(0, 0, 15 + i * 3, 18 + i * 3, 8 - i * 1.1, i % 2 ? a : b); V.box(-1, 33, -1, 1, 35, 1, 'FFE08A', true); },
  'aur-halo': (V, a, b) => { V.cylinder(0, 0, 15, 17, 8.4, b); V.box(-1, 17, -9, 1, 24, -7, b); anel(V, 11, 24, a, true); anel(V, 11, 25, a, true); },
  'aur-leque': (V, a, b) => { V.cylinder(0, 0, 15, 17, 8.4, b); for (let i = -6; i <= 6; i++) { const t = i * .22; V.line(0, 16, -5, Math.sin(t) * 17, 16 + Math.cos(t) * 16, -7, .9, 1.4, i % 2 ? a : b); } },
};
let modaPronta = false;
function moda() { if (modaPronta) return; modaPronta = true; for (const [id, f] of Object.entries(CHAPEUS)) registerPart('headwear', { id, name: id, draw: (c) => f(c.voxels, c.color1, c.color2) }); }
const VIVAS = ['E9517A', '2FB7A8', 'F0A63A', '7B4FD0', 'F4E4C4', 'D8432B', '3E7BE0', 'B7D14A', 'F08AC0', '1F2440'];
/** Cidadão extravagante, sempre igual para a mesma semente. */
export function cidadao(semente) {
  moda(); const r = sorteador('cid' + semente), [a, b, c] = r.embaralhar(VIVAS), n = randomNpc('human', 'cid' + semente, { role: 'merchant' });
  return { ...n, hairColor: r.de(VIVAS), headwear: r.chance(.85) ? r.de(r.chance(.6) ? Object.keys(CHAPEUS) : MODA.chapeu) : 'none', headwearColor1: a, headwearColor2: b, hair: r.de(CABELOS_CAPITAL), top: r.de(MODA.cima), topColor1: b, topColor2: c,
    bottom: r.de(MODA.baixo), bottomColor1: c, bottomColor2: a, shoes: r.de(MODA.pe), shoeColor: a, gloves: 'leather', gloveColor: c, accessories: r.chance(.4) ? [r.de(MODA.capa)] : [], accessoryColor: a,
    facePaint: 'none', glasses: r.de(['none', 'none', 'round', 'monocle', 'halfMoon']), glassesColor: a, earrings: r.de(['none', 'drop', 'many']), earringsColor: 'FFD36A', rightWeapon: null, leftWeapon: null };
}
/** Nível de detalhe da capital: completo até `perto` metros, bloco único só depois de `longe`, com 12% de folga para não ficar trocando. */
export function detalhe(ator, camera, perto = 20, longe = 55) {
  const l = ator.p.lod; if (!l) return; const d = camera.position.distanceTo(ator.pos), n = d < perto * (l.level === 0 ? 1.12 : 1) ? 0 : d < longe * (l.level < 2 ? 1.12 : 1) ? 1 : 2; if (n !== l.level) l.setLevel(n);
}
export function semSombra(ator) { ator.grupo.traverse((o) => { if (o.isMesh) o.castShadow = false; }); return ator; }

/** Plateia barata: bonecos instanciados que pulam conforme `animo` (0..1). pontos: [{x,y,z,rot}] */
export class Plateia {
  constructor(cena, pontos, semente = 'p') {
    const r = sorteador(semente), tipos = Array.from({ length: 6 }, () => {
      const [a, b, c] = r.embaralhar(VIVAS), pele = r.de(['EDB998', 'C98E6B', '8D5A3E', '5A3A2A', 'F3E6DC']), v = new Voxels();
      v.box(-3, 0, -2, 3, 6, 2, darken(b, .8)); v.box(-4, 6, -2, 4, 14, 2, a); v.box(-6, 8, -1, -4, 15, 1, b); v.box(4, 8, -1, 6, 15, 1, b); v.box(-4, 14, -3, 4, 21, 3, pele); v.box(-4, 19, -3, 4, 22, 3, c); v.box(-4, 15, -3, 4, 20, -2, c);
      v.set(-2, 17, 3, '20161A'); v.set(1, 17, 3, '20161A'); const h = r.int(0, 3);
      if (h === 0) v.box(-6, 22, -5, 6, 24, 5, b); if (h === 1) for (let i = 0; i < 4; i++) v.box(-4 + i, 22 + i * 3, -4 + i, 4 - i, 25 + i * 3, 4 - i, i % 2 ? a : b); if (h === 2) anel(v, 7, 26, 'FFD36A', true); if (h === 3) v.ellipsoid(0, 24, 0, 5, 4, 5, c);
      return mesh(v, { size: .06 });
    });
    this.itens = pontos.map((p) => ({ ...p, t: r.int(0, 5), f: r() * 9, e: r.entre(.9, 1.15) })); this.animo = .3; this.t = 0; this.o = new THREE.Object3D();
    this.malhas = tipos.map((m, t) => { const l = this.itens.filter((i) => i.t === t), im = new THREE.InstancedMesh(m.geometry, m.material, Math.max(1, l.length)); im.count = l.length; im.userData.l = l; im.frustumCulled = false; cena.add(im); return im; });
    this.atualizar(0);
  }
  atualizar(dt) {
    this.t += dt * (2 + this.animo * 7); const o = this.o;
    for (const im of this.malhas) { im.userData.l.forEach((p, i) => { o.position.set(p.x, p.y + Math.max(0, Math.sin(this.t + p.f)) * .22 * this.animo, p.z); o.rotation.set(0, p.rot + Math.sin(this.t * .4 + p.f) * .2, 0); o.scale.setScalar(p.e); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.instanceMatrix.needsUpdate = true; }
  }
}

/** Lanternas-balão subindo, em instâncias. */
export class Baloes {
  constructor(cena, n, { raio = 30, y0 = -2, y1 = 34, centro = [0, 0], furo = 0, cor = 'F6B24A', vel = .7, escala = 1 } = {}) {
    const m = lanterna(cor), r = sorteador('b' + n + raio); this.im = new THREE.InstancedMesh(m.geometry, m.material, n); this.im.frustumCulled = false; cena.add(this.im); this.y0 = y0; this.y1 = y1; this.vel = vel; this.o = new THREE.Object3D(); this.t = 0;
    this.l = Array.from({ length: n }, () => { const a = r() * 6.283, d = Math.sqrt(r.entre((furo / raio) ** 2, 1)) * raio; return { x: centro[0] + Math.cos(a) * d, z: centro[1] + Math.sin(a) * d, y: r.entre(y0, y1), f: r() * 9, v: r.entre(.6, 1.3), e: escala * r.entre(.6, 1.2) }; }); this.atualizar(0);
  }
  atualizar(dt) { this.t += dt; const o = this.o; this.l.forEach((p, i) => { p.y += this.vel * p.v * dt; if (p.y > this.y1) p.y = this.y0; o.position.set(p.x + Math.sin(this.t * .4 + p.f) * .8, p.y, p.z + Math.cos(this.t * .3 + p.f) * .8); o.rotation.y = this.t * .2 + p.f; o.scale.setScalar(p.e * limitar((this.y1 - p.y) / 4, .01, 1)); o.updateMatrix(); this.im.setMatrixAt(i, o.matrix); }); this.im.instanceMatrix.needsUpdate = true; }
}

/** Fogos: brasas de papel que abrem e caem. */
export class Fogos {
  constructor(cena, n = 420) {
    this.im = new THREE.InstancedMesh(new THREE.BoxGeometry(.22, .22, .22), new THREE.MeshBasicMaterial({ fog: false }), n); this.im.frustumCulled = false; this.o = new THREE.Object3D(); this.c = new THREE.Color(); this.l = Array.from({ length: n }, () => ({ v: 0 })); this.i = 0; this.l.forEach((_, i) => this.im.setColorAt(i, this.c)); cena.add(this.im); this.atualizar(0);
  }
  estourar(x, y, z, cor = 0xffb040, q = 60) { for (let k = 0; k < q; k++) { const p = this.l[this.i = (this.i + 1) % this.l.length], a = Math.random() * 6.283, b = Math.acos(2 * Math.random() - 1), f = 5 + Math.random() * 3; Object.assign(p, { x, y, z, vx: Math.sin(b) * Math.cos(a) * f, vy: Math.cos(b) * f + 1, vz: Math.sin(b) * Math.sin(a) * f, v: 1, d: .4 + Math.random() * .25 }); this.im.setColorAt(this.i, this.c.set(cor)); } this.im.instanceColor.needsUpdate = true; }
  atualizar(dt) { const o = this.o; this.l.forEach((p, i) => { if (p.v > 0) { p.v -= dt * p.d; p.vy -= 3.2 * dt; const f = Math.exp(-.9 * dt); p.vx *= f; p.vz *= f; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; o.position.set(p.x, p.y, p.z); } o.scale.setScalar(Math.max(.0001, p.v || 0)); o.updateMatrix(); this.im.setMatrixAt(i, o.matrix); }); this.im.instanceMatrix.needsUpdate = true; }
}
export function estrelas(cena, n = 500, raio = 260) {
  const r = sorteador('ceu'), p = []; for (let i = 0; i < n; i++) { const a = r() * 6.283, h = r.entre(.06, 1); p.push(Math.cos(a) * raio * Math.sqrt(1 - h * h), h * raio, Math.sin(a) * raio * Math.sqrt(1 - h * h)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); const e = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xdfe6ff, size: 1.6, sizeAttenuation: false, fog: false, transparent: true, opacity: .8 })); cena.add(e); return e;
}
/** Libera as geometrias do cenário (chame depois de descartar os atores). */
export function limparCena(cena) { cena.traverse((o) => { if (o.isMesh || o.isPoints) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); }); cena.clear(); }
export { mix, darken };
