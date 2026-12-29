// gente.js — quem está no salão: os 23 tributos, cada um fazendo alguma coisa, os Arquitetos na galeria e as apresentações no palco.
import * as THREE from 'three';
import { Ator } from '../../core/ator.js';
import { sorteador, dist2D, girarPara } from '../../core/util.js';
import { HABILIDADES } from '../../dados/habilidades.js';
import { cidadao, semSombra } from '../capital/comum.js';
import { Obra } from '../distrito/obra.js';
import { boneco } from '../distrito/pecas.js';
import { PALCO, GALERIA } from './salao.js';
const PI = Math.PI, G = PI / 180, OSSOS = ['Tronco', 'Cabeca', 'BracoD', 'BracoE', 'AntebracoD', 'AntebracoE', 'PernaD', 'PernaE', 'Capa'];
const ARMA = { laminas: 'sword1H', hastes: 'spear', pontaria: 'bow', forca: 'axe2H', agilidade: 'dagger', oficio: 'axe2H', furtividade: 'dagger', armadilhas: 'spear', folego: 'spear', tempera: 'sword2H', forrageio: 'staff', medicina: 'staff' };
export const melhorHab = (t) => Object.entries(t.habilidades).sort((a, b) => b[1] - a[1])[0][0];

/** Gestos do capítulo, dados a cada corpo. Chaves: { t, p: { Osso: [graus] } }. */
const BATE = (f) => ({ BracoD: [-58, 0, f ? 12 : -14], BracoE: [-58, 0, f ? -12 : 14], AntebracoD: [-38, 0, 0], AntebracoE: [-38, 0, 0] }), APERTO = (y) => ({ BracoD: [-52 - y, 0, 4], AntebracoD: [-22, 0, 0], Tronco: [5, 0, 0] });
const GESTOS = {
  ExiPalmas: Array.from({ length: 11 }, (_, i) => ({ t: i * .16, p: i && i < 10 ? BATE(i % 2) : {} })),
  ExiAperto: [{ t: 0, p: {} }, { t: .3, p: APERTO(0) }, { t: .5, p: APERTO(12) }, { t: .7, p: APERTO(-4) }, { t: .9, p: APERTO(0) }],
  ExiSim: [0, .2, .4, .6, .8].map((t, i) => ({ t, p: i % 2 ? { Cabeca: [18, 0, 0] } : {} })), ExiNao: [0, .18, .36, .54, .72, .9].map((t, i) => ({ t, p: i && i < 5 ? { Cabeca: [4, i % 2 ? 24 : -24, 0] } : {} })),
  ExiAceno: [0, .3, .5, .7, .9, 1.1, 1.4].map((t, i) => ({ t, p: i && i < 6 ? { BracoD: [-20, 0, -145], AntebracoD: [-10, 0, i % 2 ? -26 : 14], Cabeca: [-4, 0, 0] } : {} })),
  ExiFesta: [0, .25, .45, .65, .85, 1.2].map((t, i) => ({ t, p: i && i < 5 ? { BracoD: [i % 2 ? -160 : -130, 0, -16], BracoE: [i % 2 ? -160 : -130, 0, 16], Cabeca: [-12, 0, 0] } : {} })),
  ExiPensa: [{ t: 0, p: {} }, { t: .4, p: { BracoD: [-44, 0, 10], AntebracoD: [-92, 0, 0], Cabeca: [6, -14, 7] } }, { t: 1.4, p: { BracoD: [-44, 0, 10], AntebracoD: [-94, 0, 0], Cabeca: [5, -18, 8] } }],
};
export function darGestos(a) {
  const q = new THREE.Quaternion(), e = new THREE.Euler(), ossos = OSSOS.filter((o) => a.grupo.getObjectByName(o)), alt = a.p.measurements.leg * .025;
  for (const [nome, ch] of Object.entries(GESTOS)) {
    const ts = ch.map((k) => k.t), tr = ossos.map((o) => new THREE.QuaternionKeyframeTrack(o + '.quaternion', ts, ch.flatMap((k) => { const r = k.p[o] || [0, 0, 0]; return q.setFromEuler(e.set(r[0] * G, r[1] * G, r[2] * G)).toArray(); })));
    tr.push(new THREE.VectorKeyframeTrack('Quadril.position', [0], [0, alt, 0]), new THREE.QuaternionKeyframeTrack('Quadril.quaternion', [0], [0, 0, 0, 1])); const c = new THREE.AnimationClip(nome, ts.at(-1), tr); c.userData = { loop: false }; a.p.addClip(c);
  } return a;
}

// onde cada um fica. faz: clipe repetido, 'Sit', 'anda' (rota) ou null; olha: rotação
const LUGARES = [
  ...[-8, -5, -2].flatMap((z) => [{ x: -7, z, rot: PI / 2, fila: true }, { x: 7, z, rot: -PI / 2, fila: true }]),
  { x: -1.7, z: 3.3, rot: PI, par: true }, { x: .7, z: 3.6, rot: PI - .1, faz: 'ExiPalmas', cada: 7 }, { x: 3, z: 3.2, rot: PI + .2, faz: 'ExiPensa', cada: 5 },
  { x: -13.2, z: 11.35, rot: 0, faz: 'PickUp', cada: 4 }, { x: -11.3, z: 11.35, rot: 0, faz: 'PickUp', cada: 5.5 }, { x: -9.3, z: 12.4, rot: -PI / 2 },
  { x: 11.2, z: 12, rot: PI / 2, faz: 'Attack', cada: 2.6, arma: 'staff' }, { x: 13, z: 12, rot: -PI / 2, faz: 'Attack', cada: 2.6, atraso: 1.3, arma: 'staff' }, { x: 16.7, z: 11.9, rot: PI / 2, faz: 'Attack', cada: 2.2, arma: 'sword1H' },
  { x: -4, z: 6.3, rot: PI / 2, faz: 'ExiSim', cada: 5 }, { x: -2.8, z: 6.3, rot: -PI / 2, faz: 'ExiPensa', cada: 6 }, { x: 7.4, z: 5.4, rot: 2.4, faz: 'ExiFesta', cada: 9 }, { x: 8.3, z: 4.5, rot: -.75, faz: 'ExiSim', cada: 6 },
  { x: -6.3, z: 13, rot: PI, faz: 'Sit' }, { x: -5, z: 13, rot: PI, faz: 'Sit' },
  { x: -7.6, z: 8.6, rot: 0, faz: 'anda', rota: [[-1.6, 8.7], [-7.8, 8.6]] }, { x: 9.4, z: 8.6, rot: 0, faz: 'anda', rota: [[9.6, 1.4], [9.4, 9.6]] },
];

let brilho = null;
/** Marca suave de quem o jogador estudou: um losango de luz sobre a cabeça. */
function marca() {
  if (!brilho) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), k = g.createRadialGradient(32, 32, 2, 32, 32, 31); k.addColorStop(0, "rgba(255,170,50,.85)"); k.addColorStop(1, 'rgba(255,170,60,0)'); g.fillStyle = k; g.fillRect(0, 0, 64, 64); g.fillStyle = '#ffc04d'; g.beginPath(); g.moveTo(32, 19); g.lineTo(41, 32); g.lineTo(32, 45); g.lineTo(23, 32); g.fill(); brilho = new THREE.CanvasTexture(c); }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: brilho, transparent: true, opacity: .75, depthWrite: false, fog: false })); s.scale.setScalar(.5); return s;
}
export class Pessoa {
  constructor(t, l, { mundo, livre, cena, i }) {
    this.t = t; this.l = l; this.i = i; this.mundo = mundo; const arma = l.fila ? ARMA[melhorHab(t)] : l.arma || null, bow = arma === 'bow';
    this.a = darGestos(new Ator({ ...t.config, rightWeapon: arma && !bow ? arma : null, leftWeapon: bow ? 'bow' : null }, { mundo: l.fila ? livre : mundo, cena, x: l.x, z: l.z, rot: l.rot, lod: true })); this.arma = arma;
    this.tempo = l.atraso ?? 1 + i * .37 % 3; this.passo = 0; this.acumula = 0; this.rot = l.rot; this.ocupada = false; this.pousar(); if (l.faz === 'Sit') this.sentar();
  }
  /** Fica junto do corpo e some enquanto a pessoa conversa. */
  marcar(dt) { if (this.t.estudado && !this.m) { this.m = marca(); this.a.grupo.parent.add(this.m); } if (!this.m) return; this.tm = (this.tm || this.i) + dt; this.m.visible = this.a.grupo.visible && !this.falando; this.m.position.set(this.pos.x, this.pos.y + this.a.altura + (this.l.faz === 'Sit' ? -.25 : .3) + Math.sin(this.tm * 1.6) * .03, this.pos.z); }
  get pos() { return this.a.pos; }
  pousar() { this.erguer(); if (this.l.faz !== 'anda') this.col = this.mundo.circulo(this.pos.x, this.pos.z, .26, { topo: 1.8 }); }
  erguer() { if (this.col) this.mundo.remover(this.col); this.col = null; }
  sentar() { this.a.tocar('Sit', { manter: true }); }
  /** Conversa-se de mãos vazias (os gestos são dados de novo ao corpo refeito). */
  guardarArma() { if (this.arma) { this.a.vestir({ rightWeapon: null, leftWeapon: null }); darGestos(this.a); } }
  pegarArma() { if (this.arma) { const bow = this.arma === 'bow'; this.a.vestir({ rightWeapon: bow ? null : this.arma, leftWeapon: bow ? 'bow' : null }); darGestos(this.a); } }
  /** Cancela a caminhada e deixa a pessoa parada onde está. */
  parar() { const d = this.a.destino; this.a.destino = null; d?.ok(false); this.a.laco('Idle'); }
  /** Muda de lugar de vez (o aliado vai para o tapete). */
  async mudar(x, z, rot, limite = 14) { this.erguer(); this.l = { x, z, rot, faz: null }; this.rot = rot; this.a.soltar(); this.a.mundo = this.livre || this.a.mundo; this.ocupada = true; this.limite = limite; const chegou = await this.a.irAte(x, z, 1.9); if (!this.morta) { if (!chegou) this.pos.set(x, 0, z); this.ocupada = false; this.pousar(); } }
  atualizar(dt, camera, vez) {
    this.marcar(dt); const { a, l } = this; if (this.limite > 0 && a.destino && (this.limite -= dt) <= 0) this.parar();
    if (!this.ocupada && !this.falando) {
      if (l.faz === 'anda') { const [x, z] = l.rota[this.passo % l.rota.length], dx = x - a.pos.x, dz = z - a.pos.z, n = Math.hypot(dx, dz); this.tempo -= dt; if (n < .25 || this.tempo < -13) { this.passo++; this.tempo = 2 + this.passo % 3; } if (this.tempo <= 0 && n >= .25) a.mover(dx / n, dz / n, 1.3, dt); else a.mover(0, 0, 0, dt); }
      else if (l.faz !== 'Sit') { a.mover(0, 0, 0, dt); a.rot = girarPara(a.rot, this.rot, 5, dt); if (l.faz && (this.tempo -= dt) <= 0) { this.tempo = l.cada; a.tocar(l.faz, { vel: .9 }); } }
    } else if (this.falando) { a.mover(0, 0, 0, dt); a.rot = girarPara(a.rot, this.alvo ?? a.rot, 9, dt); }
    // o corpo nunca perde detalhe aqui dentro; só quem está a mais de 18 m se mexe em quadros alternados
    this.acumula += dt; if (camera.position.distanceToSquared(a.pos) > 324 && (vez + this.i) % 2 && !this.falando) return; a.atualizar(this.acumula, camera); this.acumula = 0;
  }
  dispose() { this.morta = true; this.m?.removeFromParent(); this.m?.material.dispose(); this.erguer(); this.a.dispose(); }
}

/** Põe os 23 no salão. O parceiro de distrito fica perto da entrada; quem se apresenta fica ao lado do palco. */
export function povoar(estado, ctx) {
  const r = sorteador(estado.semente + 'salao'), rivais = r.embaralhar(estado.elenco.filter((t) => !t.ehJogador)), k = rivais.findIndex((t) => t.distrito === estado.tributo.distrito), par = k >= 0 ? rivais.splice(k, 1)[0] : null;
  return LUGARES.map((l, i) => { const t = l.par && par ? par : rivais.shift(); if (!t) return null; const p = new Pessoa(t, l, { ...ctx, i }); p.livre = ctx.livre; return p; }).filter(Boolean);
}

export const CHEFE = 'Zenóbia Prumo, chefe dos Arquitetos';
export class Arquitetos {
  constructor(mundo, cena) {
    this.l = [-4.4, -2.2, 0, 2.2, 4.4].map((x, i) => { const c = cidadao('arq' + i), a = semSombra(darGestos(new Ator({ ...c, breasts: i % 2 === 0, headwear: i === 2 ? 'aur-halo' : i % 2 ? 'none' : 'aur-disco', headwearColor1: 'F0A63A', headwearColor2: '1F6F6A', top: i === 2 ? 'royalCoat' : 'longCoat', topColor1: i === 2 ? 'D8432B' : '1F6F6A', topColor2: 'E0A458', bottom: 'dressPants', bottomColor1: '1D2440', bottomColor2: 'E0A458', accessories: [] }, { mundo: null, cena, x, z: GALERIA.z, rot: 0, lod: true }))); a.pos.y = GALERIA.pe; return { a, t: 1 + i * 1.7, x }; });
    this.humor = null; this.r = sorteador('arquitetos');
  }
  get chefe() { return this.l[2].a; }
  /** Nota 1 a 12: palmas, acenos de cabeça ou tédio. */
  reagir(n) { this.l.forEach((q, i) => { q.t = 4 + i * .4; setTimeout(() => !this.fim && q.a.tocar(n >= 9 ? (i % 2 ? 'ExiFesta' : 'ExiPalmas') : n >= 5 ? (i % 2 ? 'ExiSim' : 'ExiPalmas') : i % 2 ? 'ExiNao' : 'ExiPensa'), i * 120); }); }
  atualizar(dt, camera, alvo) { for (const { a } of this.l) a.rot = girarPara(a.rot, Math.atan2(alvo.x - a.pos.x, alvo.z - a.pos.z), 2, dt); for (const q of this.l) { if ((q.t -= dt) <= 0) { q.t = this.r.entre(4, 9); q.a.tocar(this.r.de(['ExiSim', 'ExiPensa', 'ExiPensa', 'ExiNao'])); } q.a.atualizar(dt, camera); } }
  dispose() { this.fim = true; for (const q of this.l) q.a.dispose(); }
}

/** Uma apresentação de cada vez: sobe, ataca os bonecos, recebe a nota, desce. */
export class Apresentacoes {
  constructor({ jogo, cena, pessoas, salao, estilhacos, arquitetos, aoTerminar }) {
    Object.assign(this, { jogo, cena, salao, estilhacos, arquitetos, aoTerminar }); this.fila = pessoas.filter((p) => p.l.fila); this.feitas = []; this.atual = null; this.t = 5; this.fase = 'espera'; this.livre = true; this.r = sorteador('palco');
    this.bonecos = [0, 1, 2].map(() => { const g = new THREE.Group(), o = new Obra(g, null, { bloco: 0 }); boneco(o, 0, 0, 0); o.finalizar(); g.visible = false; cena.add(g); return { g, o, cai: 0 }; });
  }
  get ocupado() { return !!this.atual; }
  /** pode: ninguém pediu o palco e o jogador não está em cima dele. */
  atualizar(dt, pode, jogador) {
    const p = this.atual; for (const b of this.bonecos) if (b.cai > 0) { b.cai -= dt * .7; b.g.rotation.x = -Math.min(1, (1 - b.cai) * 5) * 1.35 * Math.min(1, b.cai * 5); }
    if (!p) { this.t -= dt; const sobre = Math.abs(jogador.x) < 5.8 && Math.abs(jogador.z - PALCO.z) < 6.8; if (this.t <= 0 && pode && !sobre) { const n = this.fila.find((q) => !q.falando && !q.ocupada && !q.aliada); if (n) this.chamar(n); else this.t = 2; } return; }
    this.t += dt; const a = p.a;
    if (this.fase === 'sobe') { if (!a.destino || this.t > 8) { p.parar(); a.pos.x = PALCO.x; a.pos.z = PALCO.z; this.fase = 'mostra'; this.t = 0; this.golpes = 0; } }
    else if (this.fase === 'mostra') {
      const n = Math.floor(this.t / 1.15), alvo = this.bonecos[this.golpes % 3]; a.mover(0, 0, 0, dt); a.rot = girarPara(a.rot, Math.atan2(alvo.g.position.x - a.pos.x, alvo.g.position.z - a.pos.z), 10, dt);
      if (n > this.golpes - 1 && this.golpes < 6 && this.t > this.golpes * 1.15 + .35) { this.golpes++; const b = alvo, dist = dist2D(jogador, PALCO); if (this.golpes === 4 && !p.arma?.match(/2H|spear|staff|bow/)) a.tocar('Roll'); else a.tocar('Attack', { vel: 1.2, impacto: () => { b.cai = 1; this.estilhacos.soltar(b.g.position.x, PALCO.y + 1.2, b.g.position.z, 0xf0c060); this.jogo.audio.tocar(p.arma === 'bow' ? 'arco' : 'acerto', { vol: .5, dist }); } }); }
      if (this.t > 7.6) { this.fase = 'nota'; this.t = 0; this.visto = 0; this.arquitetos.reagir(p.t.nota); a.rot = PI; }
    } else if (this.fase === 'nota') {
      const n = Math.min(p.t.nota, Math.floor(this.t / .16)); if (n !== this.visto) { this.visto = n; this.salao.lampadas.pintar(n); this.jogo.audio.tocar('tique', { tom: .7 + n * .06, dist: dist2D(jogador, PALCO) }); }
      if (this.t > 3.8) { this.fase = 'desce'; this.t = 0; for (const b of this.bonecos) b.g.visible = false; this.feitas.push(p); this.aoTerminar(p); a.irAte(p.l.x, p.l.z, 1.9); }
    } else if (!a.destino || this.t > 8) { p.parar(); a.pos.x = p.l.x; a.pos.z = p.l.z; p.ocupada = false; p.pousar(); this.fila = this.fila.filter((q) => q !== p); this.atual = null; this.t = 4; this.salao.lampadas.pintar(0); this.salao.isolar(false); }
  }
  chamar(p) {
    this.atual = p; this.fase = 'sobe'; this.t = 0; p.ocupada = true; p.erguer(); this.salao.isolar(true); this.salao.lampadas.pintar(0); const longe = p.arma === 'bow' ? 3.4 : p.arma === 'spear' ? 1.55 : 1.25;
    this.bonecos.forEach((b, i) => { const g = PI + (i - 1) * .8; b.g.position.set(PALCO.x + Math.sin(g) * longe, PALCO.y, PALCO.z + Math.cos(g) * longe); b.g.rotation.set(0, g + PI, 0, 'YXZ'); b.g.visible = true; b.cai = 0; }); p.a.irAte(PALCO.x, PALCO.z, 1.9); this.jogo.audio.tocar('sino', { vol: .25, tom: 1.5 });
  }
  dispose() { for (const b of this.bonecos) b.o.dispose(); }
}
export const nomeDaHab = (t) => HABILIDADES[melhorHab(t)].nome;
