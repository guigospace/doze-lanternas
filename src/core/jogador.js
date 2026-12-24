// jogador.js — controle do tributo nos trechos de exploração (e base do combate na arena) + pontos de interação.
import * as THREE from 'three';
import { Ator } from './ator.js';
import { CameraTerceira } from './camera.js';
import { amortecer, girarPara } from './util.js';
export class Jogador {
  /** @param {{ mundo, cena, x?, z?, rot?, config?, camera?: object }} o config padrão: a do tributo salvo */
  constructor(jogo, { mundo, cena, x = 0, z = 0, rot = 0, config = null, camera = {} }) {
    this.jogo = jogo; this.mundo = mundo;
    this.ator = new Ator(config || jogo.estado.tributo.config, { mundo, cena, x, z, rot });
    this.cam = new CameraTerceira(jogo, camera); this.cam.giro = rot;
    this.controle = true;      // false: cenas mandam no corpo
    this.multVel = 1; this.podeCorrer = true; this.podePular = true; this.passo = 0; this.agachado = false;
    jogo.entrada.usarPonteiro(true);
  }
  get pos() { return this.ator.pos; }
  /**
   * Parado, o corpo acompanha a câmera assim que o jogador a gira (senão ele parece girar ao contrário na tela).
   * Devolve true enquanto vira depressa o bastante para mexer os pés. pode=false: golpe, diálogo, alvo travado…
   */
  acompanhar(dt, anda, pode = true) {
    const g = this.cam.giro, a = this.ator; if (anda) this.segue = false;
    if (anda || !pode) { this.giroParado = g; this.velGiro = 0; return false; }
    if (Math.abs(g - (this.giroParado ??= g)) > .04) this.segue = true; if (!this.segue) return false;
    const era = a.rot; a.rot = girarPara(a.rot, g, 16, dt); this.velGiro = amortecer(this.velGiro || 0, Math.abs(a.rot - era) / Math.max(dt, .001), 10, dt); return this.velGiro > .7;
  }
  atualizar(dt) {
    const e = this.jogo.entrada, a = this.ator;
    if (this.controle) {
      const d = e.direcao(), f = this.cam.frente(new THREE.Vector3());
      const dx = f.x * d.y - f.z * d.x, dz = f.z * d.y + f.x * d.x, anda = d.x || d.y;
      this.correndo = !!anda && this.podeCorrer && !this.agachado && e.segurando('ShiftLeft');
      const vel = anda ? (this.correndo ? 5.2 : (this.agachado ? 1.3 : 2.6) * e.forca) * this.multVel : 0;
      const vira = this.acompanhar(dt, vel > .05, !e.bloqueada && !a.acao?.manter); a.mover(dx, dz, vel, dt, { animar: !vira }); if (vira) a.laco('Walk', .15, .9);
      if (this.podePular && e.pressionou('Space') && a.noChao && !a.acao) { a.pular(); this.jogo.audio.tocar('pulo'); }
      if (anda && a.noChao) { this.passo += vel * dt; if (this.passo > (this.correndo ? 1.7 : 0.95)) { this.passo = 0; this.jogo.audio.tocar('passo'); } }
    }
    a.atualizar(dt);
    this.cam.noAr = !a.noChao;
    if (!this.semCamera) this.cam.atualizar(dt, a.pos, this.mundo);
  }
  dispose() { this.ator.dispose(); }
}
/** Pontos de interação: mostra "E — texto" no mais próximo e executa a ação ao apertar. */
export class Interacoes {
  constructor(jogo) { this.jogo = jogo; this.lista = []; this.ocupado = false; }
  /** { pos: Vector3|{x,y,z}, raio=1.8, texto: string|()=>string, acao: ()=>any, quando?: ()=>bool, segurar?: segundos } Devolve o próprio ponto. */
  add(p) { this.lista.push({ raio: 1.8, ...p, prog: 0 }); return this.lista.at(-1); }
  remover(p) { this.lista = this.lista.filter((q) => q !== p); }
  atualizar(dt, pos) {
    const e = this.jogo.entrada;
    let m = null, md = 1e9;
    if (!this.ocupado && !e.bloqueada) for (const p of this.lista) {
      const d = Math.hypot(p.pos.x - pos.x, p.pos.z - pos.z) + Math.abs((p.pos.y ?? pos.y) - pos.y) * 0.3;
      if (d < p.raio && d < md && (!p.quando || p.quando())) { m = p; md = d; }
    }
    if (this.atual && this.atual !== m) this.atual.prog = 0;
    this.atual = m;
    if (!m) { this.jogo.ui.dica(null); return; }
    const t = typeof m.texto === 'function' ? m.texto() : m.texto;
    if (m.segurar) {
      m.prog = e.segurando('KeyE') ? m.prog + dt : 0;
      this.jogo.ui.dica(t, 'E', m.prog / m.segurar);
      if (m.prog < m.segurar) return; m.prog = 0;
    } else { this.jogo.ui.dica(t, 'E'); if (!e.pressionou('KeyE')) return; e.consumir('KeyE'); }
    this.jogo.audio.tocar('interagir');
    const r = m.acao(); if (r?.then) { this.ocupado = true; r.catch((x) => console.error(x)).finally(() => { this.ocupado = false; }); }
  }
}
