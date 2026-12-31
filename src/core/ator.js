// ator.js — um corpo animado no mundo: humanoide (criador de personagens) ou criatura. Anda, pula, rola, toca clipes.
import * as THREE from 'three';
import { createCharacter } from 'guigo-voxel-character-creator';
import { createCreature } from 'guigo-voxel-creature-creator';
import { clipesDoCorpo } from './clipes.js';
import { criarComRosto } from './rosto.js';
import { girarPara, limitar } from './util.js';

const LACO = new Set(['Idle', 'Walk', 'Run', 'Correr', 'Fly', 'Glide', 'Swim', 'Coil']);
// Mirar mexe só do tronco para cima: as pernas seguem numa camada própria, no ritmo do passo (antes o corpo deslizava com as pernas paradas).
const PERNAS = /^(PernaD|PernaE|Quadril|Saia)\./, metades = new WeakMap();
const metade = (clipe, qual) => {
  let m = metades.get(clipe); if (!m) metades.set(clipe, m = {}); if (m[qual]) return m[qual];
  let l = clipe.tracks.filter((t) => PERNAS.test(t.name) === (qual !== 'tronco'));
  if (qual === 'lado') l = l.map((t) => { if (!/^Perna.\.quaternion/.test(t.name)) return t; const v = Float32Array.from(t.values), q = new THREE.Quaternion(); for (let i = 0; i < v.length; i += 4) q.set(0, 0, v[i] * .55, v[i + 3]).normalize().toArray(v, i); return new THREE.QuaternionKeyframeTrack(t.name, t.times, v); });   // passo para o lado: a perna abre em vez de ir à frente
  return m[qual] = new THREE.AnimationClip(clipe.name + '/' + qual, clipe.duration, l);
};
const GRAVIDADE = 18, QUEDA = 25;   // cai mais rápido do que sobe: pulo menos flutuante

export class Ator {
  /**
   * @param {object} cfg configuração do criador de personagens (ou da criatura, com `tipo`)
   * @param {{ mundo, cena, x?, z?, rot?, lod?, tipo?, escala?, raio? }} o tipo = 'quadruped' | 'bird' | … para criatura
   */
  constructor(cfg, { mundo, cena, x = 0, z = 0, rot = 0, lod = false, tipo = null, escala = 1, raio = null } = {}) {
    this.p = tipo ? createCreature(tipo, cfg, { cache: true })
      : lod ? criarComRosto(cfg, { cache: true, distances: [40, 90] }) : createCharacter(cfg, { cache: true });
    this.mundo = mundo; this.cena = cena; this.ehCriatura = !!tipo; this.raio = raio ?? (tipo ? 0.45 * escala : 0.28);
    this.grupo = this.p.group; this.grupo.scale.setScalar(escala); this.altura = this.p.heightMeters * escala;
    this.grupo.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    this.pos = this.grupo.position; this.pos.set(x, mundo ? mundo.chaoEm(x, z) : 0, z);
    /* YXZ: o motor regrava a rotação do corpo ao trocar de arma; na ordem padrão (XYZ), quem olhava além de 90° voltava como x=z=180° e passava a girar espelhado */
    this.grupo.rotation.order = 'YXZ'; this.rot = rot; this.grupo.rotation.y = rot;
    this.vel = new THREE.Vector3();      // y = queda; x/z = empurrões (dissipam)
    this.noChao = true; this.congelado = false; this.velAndar = 1.7; this.velCorrer = 5;
    this.mixer = new THREE.AnimationMixer(this.grupo); if (!tipo) clipesDoCorpo(this.p);
    this.atual = null; this.acao = null; this.nomeAcao = null;    // acao = clipe de uma vez em curso
    this.mixer.addEventListener('finished', (e) => { if (this.acao?.a === e.action) this._fimAcao(true); });
    cena?.add(this.grupo);
    this.laco('Idle', 0);
  }
  tem(nome) { return !!this.p.clips[nome]; }
  /** Clipe em laço (Idle, Walk, Run…), com transição. */
  laco(nome, fade = 0.18, vel = 1) {
    if (!this.p.clips[nome]) nome = 'Idle'; this.semPasso = 0; if (this.pernas) this._pernas(nome, vel);
    if (this.nomeLaco === nome && this.atual) { this.atual.timeScale = vel; return; }
    this.nomeLaco = nome;
    const a = this.mixer.clipAction(this.p.clips[nome]);
    a.reset(); a.setLoop(THREE.LoopRepeat, Infinity); a.timeScale = vel; a.enabled = true;
    if (this.acao) { a.stop(); this.atual = a; return; }   // entra quando a ação acabar; até lá parado, senão se mistura com ela pela metade
    a.play(); if (this.atual && this.atual !== a) this.atual.crossFadeTo(a, fade, false); else a.setEffectiveWeight(1);
    this.atual = a;
  }
  /** Pernas por baixo de quem mira. */
  _pernas(nome, vel = 1) {
    const a = this.mixer.clipAction(metade(this.p.clips[nome], nome === 'Walk' && this.deLado ? 'lado' : 'pernas')), era = this.pernas; if (era === a) { a.timeScale = vel; return; }
    a.reset(); a.setLoop(THREE.LoopRepeat, Infinity); a.timeScale = vel; a.setEffectiveWeight(1); a.play(); if (era && era !== true) era.crossFadeTo(a, .15, false); else a.fadeIn(.08); this.pernas = a;
  }
  /**
   * Clipe de uma vez (Attack, Jump, Roll, Hit, Death, PickUp, Sit, Aim, Block…). Promessa: true se terminou, false se interrompido.
   * impacto(ator) é chamado no instante do contato; manter = fica na pose final (Death, Sit, Aim, Block) até soltar().
   */
  tocar(nome, { vel = 1, impacto = null, tempoImpacto = null, manter = false, fade = 0.08, travaMov = false } = {}) {
    const c = this.p.clips[nome]; if (!c) return Promise.resolve(false);
    const mira = nome === 'Aim' && !this.ehCriatura, era = mira ? this.pernas : null; if (era) this.pernas = null; if (this.acao) this._fimAcao(false);
    if (mira) { if (era) this.pernas = era; else { this.pernas = true; this._pernas(this.nomeLaco || 'Idle', this.atual?.timeScale ?? 1); } }
    const a = this.mixer.clipAction(mira ? metade(c, 'tronco') : c); a.reset(); a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; a.timeScale = vel; a.enabled = true; a.setEffectiveWeight(1);
    a.play(); if (this.atual && this.atual !== a) this.atual.crossFadeTo(a, fade, false);
    this.nomeAcao = nome;
    const ti = tempoImpacto ?? c.userData?.impact ?? c.duration * 0.45;
    return new Promise((ok) => { this.acao = { a, nome, ok, impacto, ti, manter, travaMov, feito: false }; });
  }
  _fimAcao(completa) {
    const x = this.acao; if (!x) return;
    if (completa && x.manter) { if (!x.feito2) { x.feito2 = true; x.ok(true); } return; }
    this.acao = null; this.nomeAcao = null; if (this.pernas) { this.pernas.fadeOut(.15); this.pernas = null; }
    const l = this.atual; if (l) { l.reset(); l.play(); l.setEffectiveWeight(1); l.enabled = true; x.a.crossFadeTo(l, 0.15, false); } else x.a.stop();
    if (!x.feito2) x.ok(completa);
  }
  /** Interrompe a ação em curso (ou a pose mantida) e volta ao laço. */
  soltar() { if (this.acao) { this.acao.manter = false; this._fimAcao(false); } }
  /** Troca armas/roupas em jogo: valores do criador (rightWeapon, leftWeapon, top…). */
  vestir(valores) {
    const soArma = this.p.trocarArma && Object.keys(valores).every((k) => k === 'rightWeapon' || k === 'leftWeapon');
    const r = soArma ? this.p.trocarArma(valores, { mixer: this.mixer }) : this.p.updateConfig(valores, { mixer: this.mixer });
    if (r?.actions && this.atual && r.actions.get?.(this.atual)) this.atual = r.actions.get(this.atual);
    this.grupo.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); clipesDoCorpo(this.p);
    const n = this.nomeLaco; if (this.acao) { this.acao.ok(false); this.acao = null; this.nomeAcao = null; }
    this.mixer.stopAllAction(); this.atual = null; this.pernas = null; this.nomeLaco = null; this.laco(n || 'Idle', 0);
  }
  olharPara(alvo) { this.rot = Math.atan2(alvo.x - this.pos.x, alvo.z - this.pos.z); }
  /** Direção para onde o ator olha, no plano. */
  frente(v = new THREE.Vector3()) { return v.set(Math.sin(this.rot), 0, Math.cos(this.rot)); }
  empurrar(dx, dz, dy = 0) { this.vel.x += dx; this.vel.z += dz; if (dy) { this.vel.y = dy; this.noChao = false; } }
  pular(v = 6.2) { if (!this.noChao) return false; this.vel.y = v; this.noChao = false; this.saltando = true;
    /* a pose dura o tempo do voo: 0,8 s de clipe esticados até a queda prevista */
    if (this.tem('Salto')) this.tocar('Salto', { vel: .8 / (v / GRAVIDADE + v / Math.sqrt(GRAVIDADE * QUEDA)), fade: .06, manter: true }); else this.tocar('Jump', { vel: 1.1 }); return true; }
  /**
   * Move no plano com velocidade (m/s) em direção (dx,dz) unitária. Chame uma vez por quadro; anima sozinho.
   * girar=false mantém o rosto (mirando).
   */
  mover(dx, dz, velocidade, dt, { girar = true, animar = true } = {}) {
    const anda = velocidade > 0.05 && (dx || dz) && !this.acao?.travaMov;
    if (anda) {
      const antes = { x: this.pos.x, z: this.pos.z }, h0 = this.pos.y;
      this.pos.x += dx * velocidade * dt; this.pos.z += dz * velocidade * dt;
      if (this.noChao) {   // encostas íngremes barram
        const h1 = this.mundo.chaoEm(this.pos.x, this.pos.z, h0);
        if (h1 - h0 > Math.max(0.5, velocidade * dt * 2.2)) { this.pos.x = antes.x; this.pos.z = antes.z; }
      }
      if (girar) this.rot = girarPara(this.rot, Math.atan2(dx, dz), 12, dt);
    }
    { const s = Math.sin(this.rot), c = Math.cos(this.rot); this.deLado = !!anda && Math.abs(dx * c - dz * s) > Math.abs(dx * s + dz * c) * 1.2; } this.passeia = !!anda && animar; this.semPasso = 0;
    if (animar) {
      if (!anda) this.laco('Idle');
      else if (velocidade > (this.velAndar + this.velCorrer) / 2 && this.tem('Run')) this.laco(this.tem('Correr') ? 'Correr' : 'Run', 0.15, limitar(velocidade / this.velCorrer, 0.6, 1.6));
      else this.laco('Walk', 0.18, limitar(velocidade / this.velAndar, 0.6, 2) * (!girar && dx * Math.sin(this.rot) + dz * Math.cos(this.rot) < -.35 ? -1 : 1));   // de costas, o passo anda para trás
    }
    this.velPlana = anda ? velocidade : 0;
  }
  /** Anda até um ponto (cenas). Promessa resolvida ao chegar. */
  irAte(x, z, velocidade = this.velAndar) { this.destino?.ok(false); return new Promise((ok) => { this.destino = { x, z, velocidade, ok }; }); }
  /** Uma vez por quadro, depois de mover(). */
  atualizar(dt, camera = null) {
    if (this.destino) {
      const d = this.destino, dx = d.x - this.pos.x, dz = d.z - this.pos.z, n = Math.hypot(dx, dz);
      if (n < 0.12) { this.destino = null; this.laco('Idle'); d.ok(true); } else this.mover(dx / n, dz / n, Math.min(d.velocidade, n / dt), dt);
    }
    if (this.passeia && (this.semPasso += dt) > .12) { this.passeia = false; this.velPlana = 0; if (/^(Walk|Run|Correr)$/.test(this.nomeLaco)) this.laco('Idle'); }   // ninguém mais o move (parou para conversar, cena): os pés param junto
    if (this.mundo && !this.congelado) {
      this.pos.x += this.vel.x * dt; this.pos.z += this.vel.z * dt;
      const f = Math.exp(-(this.noChao ? 7 : 1.5) * dt); this.vel.x *= f; this.vel.z *= f;
      this.mundo.resolver(this.pos, this.raio, this.altura);
      const chao = this.mundo.chaoEm(this.pos.x, this.pos.z, this.pos.y);
      if (this.noChao && this.pos.y - chao < 0.5) this.pos.y = this.pos.y + (chao - this.pos.y) * Math.min(1, dt * 18);
      else {
        this.noChao = false; this.vel.y -= (this.vel.y < 0 ? QUEDA : GRAVIDADE) * dt; this.pos.y += this.vel.y * dt;
        if (this.pos.y <= chao && this.vel.y <= 0) { this.queda = -this.vel.y; this.pos.y = chao; this.vel.y = 0; this.noChao = true; if (this.saltando) { this.saltando = false; if (this.nomeAcao === 'Salto') this.soltar(); this.amassa = .16; } this.aoPousar?.(this.queda); }
      }
    }
    this.grupo.rotation.y = this.rot;
    const x = this.acao; if (x && !x.feito && x.a.time >= x.ti) { x.feito = true; x.impacto?.(this); }
    this.antesDoClipe?.(); this.mixer.update(dt); this.depoisDoClipe?.(dt);   // a tocha segura o braço esquerdo por cima do clipe
    if (this.amassa > 0) { this.amassa = Math.max(0, this.amassa - dt); const q = this.quadril ??= this.grupo.getObjectByName('Quadril'); if (q) q.position.y -= Math.sin(this.amassa / .16 * Math.PI) * .07; }   // joelhos cedem ao pousar
    if (camera && this.p.lod) this.p.lod.update(camera);
  }
  dispose() { this.mixer.stopAllAction(); this.cena?.remove(this.grupo); this.p.dispose(); }
}
