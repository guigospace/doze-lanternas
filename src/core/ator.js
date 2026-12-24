// ator.js — um corpo animado no mundo: humanoide (criador de personagens) ou criatura. Anda, pula, rola, toca clipes.
import * as THREE from 'three';
import { createCharacter } from 'guigo-voxel-character-creator';
import { createCreature } from 'guigo-voxel-creature-creator';
import { clipesDoCorpo } from './clipes.js';
import { criarComRosto } from './rosto.js';
import { girarPara, limitar } from './util.js';

const LACO = new Set(['Idle', 'Walk', 'Run', 'Correr', 'Fly', 'Glide', 'Swim', 'Coil']);
const GRAVIDADE = 18, QUEDA = 25;   // cai mais rápido do que sobe: pulo menos flutuante

export class Ator {
  /**
   * @param {object} cfg configuração do criador de personagens (ou da criatura, com `tipo`)
   * @param {{ mundo, cena, x?, z?, rot?, lod?, tipo?, escala?, raio? }} o tipo = 'quadruped' | 'bird' | … para criatura
   */
  constructor(cfg, { mundo, cena, x = 0, z = 0, rot = 0, lod = false, tipo = null, escala = 1, raio = null } = {}) {
    this.p = tipo ? createCreature(tipo, cfg, { cache: true })
      : lod ? criarComRosto(cfg, { cache: true, distances: [18, 42] }) : createCharacter(cfg, { cache: true });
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
    if (!this.p.clips[nome]) nome = 'Idle';
    if (this.nomeLaco === nome && this.atual) { this.atual.timeScale = vel; return; }
    this.nomeLaco = nome;
    const a = this.mixer.clipAction(this.p.clips[nome]);
    a.reset(); a.setLoop(THREE.LoopRepeat, Infinity); a.timeScale = vel; a.enabled = true;
    if (this.acao) { this.atual = a; return; }   // entra quando a ação acabar
    a.play(); if (this.atual && this.atual !== a) this.atual.crossFadeTo(a, fade, false); else a.setEffectiveWeight(1);
    this.atual = a;
  }
  /**
   * Clipe de uma vez (Attack, Jump, Roll, Hit, Death, Interact, Sit, Aim, Block…). Promessa: true se terminou, false se interrompido.
   * impacto(ator) é chamado no instante do contato; manter = fica na pose final (Death, Sit, Aim, Block) até soltar().
   */
  tocar(nome, { vel = 1, impacto = null, tempoImpacto = null, manter = false, fade = 0.08, travaMov = false } = {}) {
    const c = this.p.clips[nome]; if (!c) return Promise.resolve(false);
    if (this.acao) this._fimAcao(false);
    const a = this.mixer.clipAction(c); a.reset(); a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; a.timeScale = vel; a.enabled = true; a.setEffectiveWeight(1);
    a.play(); if (this.atual && this.atual !== a) this.atual.crossFadeTo(a, fade, false);
    this.nomeAcao = nome;
    const ti = tempoImpacto ?? c.userData?.impact ?? c.duration * 0.45;
    return new Promise((ok) => { this.acao = { a, nome, ok, impacto, ti, manter, travaMov, feito: false }; });
  }
  _fimAcao(completa) {
    const x = this.acao; if (!x) return;
    if (completa && x.manter) { if (!x.feito2) { x.feito2 = true; x.ok(true); } return; }
    this.acao = null; this.nomeAcao = null;
    const l = this.atual; if (l) { l.reset(); l.play(); l.setEffectiveWeight(1); l.enabled = true; x.a.crossFadeTo(l, 0.15, false); } else x.a.stop();
    if (!x.feito2) x.ok(completa);
  }
  /** Interrompe a ação em curso (ou a pose mantida) e volta ao laço. */
  soltar() { if (this.acao) { this.acao.manter = false; this._fimAcao(false); } }
  /** Troca armas/roupas em jogo: valores do criador (rightWeapon, leftWeapon, top…). */
  vestir(valores) {
    const r = this.p.updateConfig(valores, { mixer: this.mixer });
    if (r?.actions && this.atual && r.actions.get?.(this.atual)) this.atual = r.actions.get(this.atual);
    this.grupo.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); clipesDoCorpo(this.p);
    const n = this.nomeLaco; if (this.acao) { this.acao.ok(false); this.acao = null; this.nomeAcao = null; }
    this.mixer.stopAllAction(); this.atual = null; this.nomeLaco = null; this.laco(n || 'Idle', 0);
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
    this.mixer.update(dt);
    if (this.amassa > 0) { this.amassa = Math.max(0, this.amassa - dt); const q = this.quadril ??= this.grupo.getObjectByName('Quadril'); if (q) q.position.y -= Math.sin(this.amassa / .16 * Math.PI) * .07; }   // joelhos cedem ao pousar
    if (camera && this.p.lod) this.p.lod.update(camera);
  }
  dispose() { this.mixer.stopAllAction(); this.cena?.remove(this.grupo); this.p.dispose(); }
}
