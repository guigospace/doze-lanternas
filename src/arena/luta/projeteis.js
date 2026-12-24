// projeteis.js — flechas e virotes: voam em arco, cravam no chão ou no corpo e podem ser recolhidos.
import * as THREE from 'three';
import { Voxels, mesh } from 'guigo-voxel-engine';
const f = new THREE.Vector3(), alvoV = new THREE.Vector3();
export class Projeteis {
  constructor(partida, golpes, fx) {
    Object.assign(this, { partida, golpes, fx }); this.voando = []; this.presas = []; this.pool = [];
    const v = new Voxels(); v.box(0, 0, -11, 1, 1, 9, 'B98549'); v.box(-1, 0, 9, 2, 1, 11, 'AEB3B9'); v.box(0, 0, 11, 1, 1, 13, 'DDE3EA'); v.box(-1, 0, -13, 2, 1, -9, 'F4E4C4'); v.box(0, -1, -13, 1, 2, -9, 'D8432B'); this.modelo = mesh(v, { size: .025 });
  }
  malha() { const m = this.pool.pop() || this.modelo.clone(); m.visible = true; m.castShadow = true; this.partida.cena.add(m); return m; }
  guardar(m) { m.removeFromParent(); m.visible = false; this.pool.push(m); }
  /** { quem, de: Vector3, dir: Vector3 unitário, velocidade, dano, tipoItem, grav, veneno, cor } */
  lancar({ quem, de, dir, velocidade = 34, dano = 20, item = 'flecha', grav = 7.5, empurrao = 2, sangra = .25, aoAcertar = null }) {
    const m = this.malha(); m.position.copy(de); const p = { m, quem, pos: de.clone(), vel: dir.clone().multiplyScalar(velocidade), dano, item, grav, empurrao, sangra, t: 0, aoAcertar }; m.lookAt(f.copy(p.pos).add(p.vel)); this.voando.push(p); return p;
  }
  /** Direção para acertar `alvo` compensando queda e movimento, com erro em radianos. */
  mirarEm(de, alvo, velocidade, erro = 0, grav = 7.5) {
    const d = Math.hypot(alvo.pos.x - de.x, alvo.pos.z - de.z), t = d / velocidade, vx = (alvo.ator.velMundo?.x || 0) * .7, vz = (alvo.ator.velMundo?.z || 0) * .7; alvoV.set(alvo.pos.x + vx * t, alvo.pos.y + alvo.ator.altura * .6 + (alvo.voo || 0) + .5 * grav * t * t, alvo.pos.z + vz * t);
    const dir = alvoV.clone().sub(de).normalize(); dir.x += (Math.random() - .5) * erro * 2; dir.y += (Math.random() - .5) * erro * 1.2; dir.z += (Math.random() - .5) * erro * 2; return dir.normalize();
  }
  atualizar(dt) {
    const P = this.partida, M = P.mundo;
    for (let i = this.voando.length - 1; i >= 0; i--) {
      const p = this.voando[i]; p.t += dt; let fim = p.t > 5; const passos = Math.max(1, Math.ceil(p.vel.length() * dt / .3)), h = dt / passos;
      for (let k = 0; k < passos && !fim; k++) {
        p.vel.y -= p.grav * h; p.pos.addScaledVector(p.vel, h);
        for (const c of P.atores) {
          if (!c.vivo || c === p.quem || !this.golpes.podeFerir(p.quem, c)) continue; const y = p.pos.y - c.pos.y - (c.voo || 0); if (y < -.05 || y > c.ator.altura + .12 || Math.hypot(p.pos.x - c.pos.x, p.pos.z - c.pos.z) > (c.ator.raio || .3) + .14) continue;
          const n = Math.hypot(p.vel.x, p.vel.z) || 1, cabeca = !c.ehCriatura && y > c.ator.altura * .78, inv = c.invulneravel > 0;
          const r = this.golpes.acertar(p.quem, c, p.dano * (cabeca ? 1.6 : 1), { tipo: 'flecha', dir: { x: p.vel.x / n, z: p.vel.z / n }, empurrao: p.empurrao, sangra: p.sangra, forte: cabeca }); if (inv) continue; if (r > 0) p.aoAcertar?.(c); if (cabeca && p.quem.ehJogador && r > 0) this.fx.numero({ x: c.pos.x, y: c.pos.y + 2, z: c.pos.z }, 'Na cabeça', 'forte');
          if (Math.random() < .55) this.cair(p, c); else { this.fx.estilhacos(p.pos, '#b98549', 5, { forca: 2 }); this.guardar(p.m); } this.voando.splice(i, 1); fim = null; break;
        }
        if (fim === null) break;
        const chao = M.alturaEm(p.pos.x, p.pos.z), agua = M.aguaEm(p.pos.x, p.pos.z); if (agua > .1 && p.pos.y < chao + agua) { this.fx.estilhacos(p.pos, ['#bfe3ee', '#7db7cc'], 8, { sobe: 3, forca: 1 }); P.jogo.audio.tocar('agua', { dist: this.golpes.distJ({ pos: p.pos }), vol: .5 }); this.guardar(p.m); this.voando.splice(i, 1); fim = null; break; }
        let bate = p.pos.y <= chao; if (!bate) for (const c of M.perto(p.pos.x, p.pos.z)) if (c.topo > p.pos.y && c.base < p.pos.y && M.dentro(c, p.pos.x, p.pos.z)) { bate = true; break; }
        if (bate) { this.fincar(p); this.voando.splice(i, 1); fim = null; break; }
      }
      if (fim === null) continue; if (fim) { this.guardar(p.m); this.voando.splice(i, 1); continue; }
      p.m.position.copy(p.pos); p.m.lookAt(f.copy(p.pos).add(p.vel));
    }
  }
  cair(p, c) { p.pos.set(c.pos.x + (Math.random() - .5) * .9, 0, c.pos.z + (Math.random() - .5) * .9); p.pos.y = this.partida.mundo.chaoEm(p.pos.x, p.pos.z, c.pos.y + .3) + .05; p.m.position.copy(p.pos); p.m.rotation.set(0, Math.random() * 6, 0); this.registrar(p); }
  fincar(p) { const P = this.partida; P.jogo.audio.tocar('acerto', { vol: .25, tom: 1.7, dist: this.golpes.distJ({ pos: p.pos }) }); this.fx.poeira(p.pos, 3); P.barulho(p.pos, 7, p.quem); if (Math.random() < .18) { this.fx.estilhacos(p.pos, '#b98549', 6, { forca: 2 }); return this.guardar(p.m); } p.m.position.copy(p.pos).addScaledVector(p.vel, -.004); this.registrar(p); }
  registrar(p) {
    const P = this.partida, x = { m: p.m, item: p.item, pos: p.m.position.clone() };
    x.ponto = P.interacoes?.add({ pos: x.pos, raio: 1.5, texto: 'Recolher flecha', quando: () => !P.jogador?.golpe, acao: () => { const sobra = P.modulos.inventario?.adicionar ? P.modulos.inventario.adicionar(x.item, 1) : (P.jogador.flechas = (P.jogador.flechas || 0) + 1, 0); if (sobra) return P.jogo.ui.aviso('Sem espaço para a flecha', 'ruim'); P.jogo.audio.tocar('coletar'); this.tirar(x); } });
    this.presas.push(x); if (this.presas.length > 36) this.tirar(this.presas[0]);
  }
  tirar(x) { this.presas = this.presas.filter((y) => y !== x); if (x.ponto) this.partida.interacoes.remover(x.ponto); this.guardar(x.m); }
  sair() { for (const p of this.voando) p.m.removeFromParent(); for (const x of this.presas) x.m.removeFromParent(); }
}
