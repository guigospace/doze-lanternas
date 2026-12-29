// gente.js — moradores no ofício e bichos com níveis de detalhe.
import * as THREE from 'three';
import { randomNpc } from 'guigo-voxel-character-creator';
import { createCreatureLOD, QUADRUPED_PRESETS, BIRD_PRESETS, OCTOPUS_PRESETS, SERPENT_PRESETS } from 'guigo-voxel-creature-creator';
import { Ator } from '../../core/ator.js';
import { cabeloDeGente, roupaDoDistrito } from '../../dados/guardaroupa.js';
import { sorteador, dist2D, girarPara } from '../../core/util.js';
import { FALAS, falar } from '../../dados/falas.js';
const SEM = { rightWeapon: null, leftWeapon: null };
export function figura(d, semente, extra = {}) { const r = sorteador(`${d.id}-${semente}`); const n = randomNpc('human', `${d.id}-${semente}`, { role: 'peasant' }), ela = extra.breasts ?? n.breasts; return { ...n, hair: cabeloDeGente(r, ela), ...roupaDoDistrito(d, r, { ela, morador: true }), ...SEM, ...extra }; }

/** ficha: { nome, x, z, rot, faz: clipe | 'anda' | null, cada: s, rota: [[x,z]…], arma, cfg, falas: [], som, dizer?: () => texto (troca o sorteio) } */
export class Morador {
  constructor(jogo, d, f, { mundo, cena, i }) {
    this.jogo = jogo; this.f = f; this.a = new Ator(figura(d, 'm' + i, { ...(f.arma ? { rightWeapon: f.arma } : {}), ...f.cfg }), { mundo, cena, x: f.x, z: f.z, rot: f.rot ?? 0, lod: true });
    this.t = i * .7; this.n = 0; this.passo = 0; this.rot0 = f.rot ?? 0; this.falando = false; this.d = d; this.vez = 0; this.fala = Math.floor(Math.random() * 2);
    if (f.faz === 'Sit') this.a.tocar('Sit', { manter: true });
  }
  get pos() { return this.a.pos; }
  atualizar(dt, camera, jogador) {
    const { a, f } = this;
    if (!this.falando) {
      if (f.faz === 'anda') { const [x, z] = f.rota[this.passo % f.rota.length], dx = x - a.pos.x, dz = z - a.pos.z, n = Math.hypot(dx, dz); this.t -= dt; if (n < .25 || this.t < -14) { this.passo++; this.t = 2 + (this.passo * 1.3) % 2.5; } if (this.t <= 0 && n >= .25) a.mover(dx / n, dz / n, 1.3, dt); else a.mover(0, 0, 0, dt); }
      else { if (f.faz !== 'Sit') { a.mover(0, 0, 0, dt); a.rot = girarPara(a.rot, this.rot0, 5, dt); } if (f.faz && f.faz !== 'Sit') { this.t -= dt; if (this.t <= 0) { this.t = f.cada ?? 2.4; a.tocar(f.faz, { vel: .85, impacto: () => { if (f.som && jogador) this.jogo.audio.tocar(f.som, { vol: .4, dist: dist2D(a.pos, jogador) }); } }); } } }
    } else if (f.faz !== 'Sit') { a.mover(0, 0, 0, dt); a.rot = girarPara(a.rot, this.alvo ?? a.rot, 9, dt); }
    a.atualizar(dt, camera);
  }
  /** As falas do cenário (com as dicas) se alternam com as novas do distrito: fixa, nova, fixa, nova, nova, fixa… */
  proxima() {
    const { f, jogo, d } = this, n = this.vez++, fixa = () => f.falas[this.fala++ % f.falas.length]; if (f.dizer) return f.dizer();
    if (n < 3 ? n % 2 === 0 : n % 3 === 2) return fixa();
    if (/menin|crian|garot|guri|aprendiz/i.test(f.nome)) return falar(jogo, 'distrito.morador.crianca');
    if (/autômato/i.test(f.nome)) return falar(jogo, 'distrito.morador.automato');
    const c = `distrito.morador.${d.id}`, sobra = (jogo.estado.falas?.[c]?.length ?? 0) < (FALAS[c]?.length ?? 0);   // metade das vezes, uma fala do ofício daqui
    return falar(jogo, sobra && Math.random() < .5 ? c : ['distrito.morador', c], { distrito: d.nome }, f.falas[0]);
  }
  async conversar(jogador, ver) {
    this.falando = true; if (this.f.faz !== 'Sit') this.a.soltar(); this.alvo = Math.atan2(jogador.pos.x - this.pos.x, jogador.pos.z - this.pos.z);
    const t = this.proxima(); try { await this.jogo.ui.dialogo(this.f.nome, t, { ator: this.a, expressao: this.f.exp ?? 'happy' }); ver?.(); } finally { this.falando = false; }
  }
  dispose() { this.a.dispose(); }
}
const PRE = { quadruped: QUADRUPED_PRESETS, bird: BIRD_PRESETS, octopus: OCTOPUS_PRESETS, serpent: SERPENT_PRESETS };
/** ficha: { tipo, preset, cfg, x, z, raio (passeio), escala, voa: {r, y, vel, cx, cz}, y } */
export class Bicho {
  constructor(f, { mundo, cena, i }) {
    this.f = f; this.mundo = mundo; this.cena = cena; this.p = createCreatureLOD(f.tipo, { ...PRE[f.tipo][f.preset], ...f.cfg }, { cache: true, distances: [24, 60] });
    this.g = this.p.group; this.g.scale.setScalar(f.escala ?? 1); this.g.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
    this.mixer = new THREE.AnimationMixer(this.g); this.pos = this.g.position; this.pos.set(f.x ?? 0, f.y ?? 0, f.z ?? 0); this.t = i * 2.1; this.rot = i; this.alvo = null; cena.add(this.g); this.laco(f.voa ? (this.p.clips.Glide ? 'Glide' : 'Swim') : 'Idle');
    this.col = f.colide ? mundo.circulo(this.pos.x, this.pos.z, f.colide) : null;
  }
  laco(n) { if (this.n === n || !this.p.clips[n]) return; const a = this.mixer.clipAction(this.p.clips[n]); a.reset().play(); if (this.a) this.a.crossFadeTo(a, .25, false); this.a = a; this.n = n; }
  atualizar(dt, camera) {
    const { f, pos } = this; this.t += dt;
    if (f.voa) { const v = f.voa, a = this.t * (v.vel ?? .35); pos.set((v.cx ?? 0) + Math.cos(a) * v.r, v.y + Math.sin(this.t * .7) * (v.osc ?? .8), (v.cz ?? 0) + Math.sin(a) * v.r); this.g.rotation.y = -a; this.g.rotation.z = -.2; if (this.p.clips.Fly) this.laco(Math.sin(this.t * .5) > .3 ? 'Fly' : 'Glide'); }
    else if (f.raio) {
      this.esp = (this.esp ?? 1 + Math.random() * 3) - dt;
      if (this.alvo) { const dx = this.alvo[0] - pos.x, dz = this.alvo[1] - pos.z, n = Math.hypot(dx, dz), v = f.vel ?? .8; if (n < .2 || this.esp < -9) { this.alvo = null; this.esp = 2 + Math.random() * 5; this.laco('Idle'); } else { pos.x += dx / n * v * dt; pos.z += dz / n * v * dt; this.rot = girarPara(this.rot, Math.atan2(dx, dz), 4, dt); this.mundo.resolver(pos, .4, 1); } }
      else if (this.esp <= 0) { const a = Math.random() * 6.3, r = Math.random() * f.raio; this.alvo = [f.x + Math.cos(a) * r, f.z + Math.sin(a) * r]; this.laco('Walk'); }
      pos.y = this.mundo.chaoEm(pos.x, pos.z, pos.y + .5); this.g.rotation.y = this.rot;
    } else { this.g.rotation.y = f.rot ?? 0; if (f.y === undefined) pos.y = this.mundo.chaoEm(pos.x, pos.z); }
    this.mixer.update(dt); this.p.lod.update(camera);
  }
  dispose() { this.mixer.stopAllAction(); this.cena.remove(this.g); this.p.dispose(); }
}
