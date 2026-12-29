// chamas.js — o fogo que o Incendiário joga: um círculo avisa onde vai cair, queima por uns segundos e apaga. Na água não pega.
import * as THREE from 'three';
import { Cubos } from '../vida/comum.js';
import { dist } from './golpes.js';
const DISCO = new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2);
const RAIO = 1.9, VOO = .95, DURA = 5.5, DANO = 8, CORES = [0xfff2a6, 0xffc23a, 0xff7a1e, 0xd8341c];
export class Chamas {
  constructor(partida, fx) { Object.assign(this, { partida, fx, jogo: partida.jogo, l: [], cubos: null }); }
  /** De quem é o fogo não importa para as chamas, mas ele e o grupo dele sabem evitar. */
  poupa(f, v) { const d = f.dono; return v === d || (!!d.bando && d.bando === v.bando) || (!!d.aliado && (v.aliado || v.ehJogador)); }
  jogar(dono, pos) {
    const M = this.partida.mundo, p = { x: pos.x, y: M.chaoEm(pos.x, pos.z, (pos.y ?? M.alturaEm(pos.x, pos.z)) + .5), z: pos.z }, f = { pos: p, raio: RAIO, dono, t: -VOO, de: { x: dono.pos.x, y: dono.pos.y + 1.5, z: dono.pos.z }, em: 0, molhado: M.aguaEm(p.x, p.z) > .1 };
    this.cubos ||= new Cubos(this.partida.cena, 260, { brilho: true }); this.l.push(f); this.fx.avisar(dono, VOO, { circulo: { pos: p, raio: RAIO } }); return f;
  }
  /** A chama em que c está pisando, ou null. */
  em(c) { return this.l.find((f) => f.t >= 0 && !this.poupa(f, c) && dist(f.pos, c.pos) < f.raio + .2 && Math.abs(c.pos.y - f.pos.y) < 1.5) || null; }
  atualizar(dt) {
    if (!this.l.length && !this.cubos?.l.length) return; const P = this.partida, chuva = P.mundo.clima === 'chuva', j = P.jogador;
    for (const f of [...this.l]) {
      const antes = f.t; f.t += dt; if (!P.atores.includes(f.dono) || f.t > (chuva ? DURA * .5 : DURA)) { this.tirar(f); continue; } const perto = !j || dist(f.pos, j.pos) < 60;
      if (f.t < 0) { if (perto) { const k = 1 + f.t / VOO; this.cubos.emitir({ x: f.de.x + (f.pos.x - f.de.x) * k, y: f.de.y + (f.pos.y - f.de.y) * k + Math.sin(k * Math.PI) * 2.4, z: f.de.z + (f.pos.z - f.de.z) * k, vida: .3, tam: .22, cresce: -.6, cor: CORES[Math.floor(Math.random() * 3)] }); } continue; }
      if (antes < 0) { this.jogo.audio.tocar('explosao', { vol: .35, dist: j ? dist(f.pos, j.pos) : 0 }); if (f.molhado) { this.tirar(f); continue; } P.barulho(f.pos, 22, f.dono); f.chao = new THREE.Mesh(DISCO, new THREE.MeshBasicMaterial({ color: 0xff6a1e, transparent: true, opacity: .5, depthWrite: false })); f.chao.position.set(f.pos.x, f.pos.y + .06, f.pos.z); f.chao.scale.setScalar(f.raio); P.cena.add(f.chao); }
      f.chao.material.opacity = Math.min(1, (DURA - f.t) * 1.5) * (.42 + .12 * Math.sin(f.t * 13));
      if (perto && (f.em -= dt) <= 0) { f.em = .03; for (let i = 0; i < 3; i++) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * f.raio; this.cubos.emitir({ x: f.pos.x + Math.sin(a) * r, y: f.pos.y + .1, z: f.pos.z + Math.cos(a) * r, vy: 1.4 + Math.random() * 1.6, vida: .7, tam: .34, cresce: -.6, cor: CORES[Math.floor(Math.random() * 4)] }); } }
      for (const v of P.atores) if (v.vivo && !(v.invulneravel > 0) && !this.poupa(f, v) && dist(v.pos, f.pos) < f.raio && Math.abs(v.pos.y - f.pos.y) < 1.5) v.receberDano(DANO * dt, { tipo: 'perigo', continuo: true, quem: f.dono, texto: 'nas chamas' });
    }
    this.cubos.atualizar(dt);
  }
  tirar(f) { f.chao?.removeFromParent(); f.chao?.material.dispose(); this.l.splice(this.l.indexOf(f), 1); }
  sair() { this.cubos?.dispose(); [...this.l].forEach((f) => this.tirar(f)); }
}
