// controle.js — do teclado e do mouse para o corpo do tributo: correr, agachar, nadar, golpear, mirar, bloquear, esquivar, travar alvo.
import * as THREE from 'three';
import { nivel01 } from '../../dados/habilidades.js';
import { amortecer, girarPara, limitar } from '../../core/util.js';
import { FUNDO_NADO, dif, dist, rumo } from './golpes.js';
const f = new THREE.Vector3(), o = new THREE.Vector3(), mv = new THREE.Vector3();
export class Controle {
  constructor(partida, api) {
    Object.assign(this, { partida, api, jogo: partida.jogo, c: partida.jogador, j: partida.jogador.controle }); this.travado = null; this.passo = 0; this.tSeq = 0; this.fila = false; this.agachado = false; this.mirando = false; this.carga = 0; this.recarga = 0; this.passada = 0; this.balanco = 0; this.exausto = false;
    this.c.ator.aoPousar = (v) => { if (v > 7) { this.api.fx.poeira(this.c.pos, 10); this.jogo.audio.tocar('passo', { vol: 2 }); } if (v > 10.5 && !this.c.nadando) { this.c.receberDano((v - 10.5) * 8 * (1 - nivel01(this.c.hab, 'agilidade') * .5), { tipo: 'queda' }); this.c.efeitos.lento = Math.max(this.c.efeitos.lento, 1.5); } };
  }
  get livre() { return this.j.controle && this.c.vivo && !this.jogo.entrada.bloqueada; }
  atualizar(dt, dtCorpo) {
    const { c, j, jogo } = this, e = jogo.entrada, a = c.ator, cam = j.cam, luta = this.partida.fase === 'jogo'; let vel = 0, dx = 0, dz = 0, girar = true;
    if (c.escala) return this.escalando(dt, dtCorpo); if (this.roda) this.roda.style.display = 'none';
    e.semBorda = !!this.travado;   /* com alvo travado quem gira a câmera é a trava, não a borda da tela */
    this.recarga = Math.max(0, this.recarga - dt); this.tSeq = Math.max(0, this.tSeq - dt); if (!this.tSeq && !c.golpe) this.passo = 0;
    const emCena = !j.controle; const ef = c.efeitos, tonto = ef.atordoado > 0 && !(c.esquivando > 0);
    if (this.livre) {
      const d = e.direcao(); cam.frente(f); dx = f.x * d.y - f.z * d.x; dz = f.z * d.y + f.x * d.x; const anda = !!(d.x || d.y);
      const longe = c.dadosArma.distancia; if (luta && !c.nadando && !this.partida.ocupado) this.acoes(dt, longe, anda, dx, dz);
      if (e.pressionou('ControlLeft') || e.pressionou('KeyC')) { this.agachado = !this.agachado; jogo.audio.tocar('passo', { vol: .6 }); }
      if (e.segurando('ShiftLeft') && anda || c.nadando) this.agachado = false; if (c.folego <= 1) this.exausto = true; else if (c.folego > 22) this.exausto = false;
      const corre = anda && j.podeCorrer && !this.mirando && !c.bloqueando && !c.golpe && !this.exausto && e.segurando('ShiftLeft') && !c.nadando;
      c.correndo = j.correndo = corre; if (corre) { c.folego = Math.max(0, c.folego - (8.5 - 3.5 * nivel01(c.hab, 'folego')) * dt); }
      const ag = nivel01(c.hab, 'agilidade'); vel = anda ? (corre ? 5.2 + .8 * ag : this.agachado ? 1.35 + .7 * nivel01(c.hab, 'furtividade') : this.mirando ? 1.5 : c.bloqueando ? 1.4 : 2.7) * (corre ? 1 : e.forca) * j.multVel : 0;
      if (ef.lento > 0) vel *= .5; if (c.golpe) vel *= c.golpe.feito ? .45 : 0; if (c.preso > 0 || tonto || c.esquivando > 0 || c.bloqueando) vel = 0;   /* guarda e preparo do golpe: pés plantados */
      if (c.nadando) vel = anda ? 1.5 + 1.1 * nivel01(c.hab, 'folego') : 0;
      if (this.mirando || c.bloqueando) girar = false;   /* andando, o corpo SEMPRE olha para onde vai, com ou sem alvo travado; só o arco anda mirando */
      if (j.podePular && e.pressionou('Space') && a.noChao && !a.acao && !c.preso && !c.nadando && c.gastarFolego(7)) { this.agachado = false; a.pular(5.9 + ag); jogo.audio.tocar('pulo'); }
      if (this.travado) this.travar(dt, corre, vel > .05 && girar); else if (this.mirando && !c.golpe) a.rot = girarPara(a.rot, cam.giro, 16, dt); else if (c.bloqueando) a.rot = girarPara(a.rot, this.ladoDaGuarda(cam.giro), 16, dt);
      this.vira = j.acompanhar(dt, vel > .05, !this.travado && !this.mirando && !c.bloqueando && !c.golpe && !(c.esquivando > 0) && !c.nadando && !tonto);
    } else if (!emCena) { this.vira = false; j.giroParado = cam.giro; this.soltarMira(); if (c.bloqueando) this.api.golpes.bloquear(c, false); c.correndo = false; }
    if (this.livre && luta && (dx || dz) && !c.golpe && !c.bloqueando && !this.mirando && !this.exausto && !this.partida.ocupado) {
      const S = this.partida.escalada; if (!c.correndo && S.descer(c, dx, dz)) { this.travado = null; return this.escalando(dt, dtCorpo); }   // andando até a beirada: desce agarrado; correndo, salta
      { const no = a.noChao ? .2 : .04; this.tParede = this.empurra(dx, dz) ? (this.tParede || 0) + dt : 0; if (this.tParede > no) { this.tParede = 0; if (S.comecar(c, dx, dz)) { this.travado = null; return this.escalando(dt, dtCorpo); } } }
    } else this.tParede = 0;
    if (emCena || !c.vivo) this.agachado = false; j.agachado = c.agachado = this.agachado;
    if (c.golpe && !c.golpe.feito) girar = false;
    if (!emCena) this.andar(dx, dz, vel, dt, girar);
    const guarda = j.controle; j.controle = false; j.atualizar(dtCorpo); j.controle = guarda; this.nado(dt); this.mira(dt);
    c.escondido = !c.correndo && !c.golpe && !c.nadando && (this.partida.mundo.cobertura?.(c.pos) || 0) > (this.agachado ? .25 : .5);   // no mato alto basta não correr; agachado, o mato baixo também serve
  }
  /** Está empurrando uma parede de frente? */
  empurra(dx, dz) { const p = this.c.pos, h = this.partida.escalada.sonda(p.x, p.y + .75, p.z, dx, dz, .62); return !!h && !h.dentro && !h.s.liso && -(h.n.x * dx + h.n.z * dz) > .8; }
  /** Agarrado: W sobe, S desce, A e D vão para os lados, Espaço dá um impulso (com S, salta para trás), C larga. */
  escalando(dt, dtCorpo) {
    const { c, j, jogo } = this, e = jogo.entrada, S = this.partida.escalada, d = this.livre ? e.direcao() : { x: 0, y: 0 }, E = c.escala, f = this.livre ? e.forca : 1; this.vira = false; this.soltarMira(); this.travado = null; j.segue = false; j.giroParado = j.cam.giro; c.correndo = j.correndo = false; c.escondido = this.agachado = c.agachado = j.agachado = false;
    if (this.livre && !E.monta) {
      if (e.pressionou('KeyC') || e.pressionou('ControlLeft') || e.pressionou('KeyQ')) { S.soltar(c); jogo.audio.tocar('passo', { vol: .6 }); }
      else if (e.pressionou('Space')) { if (d.y < -.4) { const n = E.n; if (c.gastarFolego(7)) { S.soltar(c, { x: n.x * 5, y: 4.6, z: n.z * 5 }); c.ator.rot = Math.atan2(n.x, n.z); jogo.audio.tocar('pulo'); } } else if (S.impulso(c, d.x, d.y)) jogo.audio.tocar('pulo', { vol: .7 }); else if (c.folego < 7) jogo.audio.tocar('erro', { vol: .5 }); }
    }
    if (c.escala) S.atualizar(c, dt, d.x * f, d.y * f); if (c.folego <= 1) this.exausto = true; if (c.escala?.desceu && c.escala.t < .9) j.cam.giro = girarPara(j.cam.giro, c.ator.rot, 6, dt);   // desceu pela beirada: a câmera passa para fora do paredão
    const guarda = j.controle; j.controle = false; j.atualizar(dtCorpo); j.controle = guarda; if (!c.escala) this.nado(dt); this.mira(dt); this.pintarRoda();
  }
  /** Fôlego em volta de uma mão, ao lado do corpo, e os comandos nas primeiras escaladas. */
  pintarRoda() {
    const { c, jogo } = this; if (!this.roda) { this.roda = jogo.ui.el('div', { class: 'esc-roda', html: '<i></i>' }); this.ajuda = null; this.subidas = 0; }
    const on = !!c.escala && !this.partida.semHud, p = on && this.api.fx.tela(c.pos.x, c.pos.y + 1.5, c.pos.z), k = c.folego / c.folegoMax; this.roda.style.display = p ? '' : 'none'; if (p) { this.roda.style.left = p[0] + 46 + 'px'; this.roda.style.top = p[1] - 18 + 'px'; this.roda.style.setProperty('--k', k * 100 + '%'); this.roda.classList.toggle('pouco', k < .28); }
    if (on && !this.ajuda && this.subidas < 3 && !c.escala.monta && c.escala.t > .3) { this.subidas++; this.ajuda = jogo.ui.el('div', { class: 'esc-ajuda', html: '<span class="tecla">Espaço</span> Impulso <span class="tecla">C</span> Soltar' }); } if (!on && this.ajuda) { this.ajuda.remove(); this.ajuda = null; }
  }
  andar(dx, dz, vel, dt, girar) {
    const { c } = this, a = c.ator, anda = vel > .05; if (c.nadando) { a.laco(this.temClipe('Nadar'), .25, anda ? 1.1 : .55); if (anda) { a.rot = girarPara(a.rot, Math.atan2(dx, dz), 6, dt); c.pos.x += dx * vel * dt; c.pos.z += dz * vel * dt; } return; }
    if (this.agachado) { a.mover(dx, dz, vel, dt, { girar, animar: false }); a.laco(this.temClipe(anda || this.vira ? 'AndarAgachado' : 'Agachado'), .15, anda ? 1.1 : 1); } else { a.mover(dx, dz, vel, dt, { girar, animar: !this.vira }); if (this.vira) a.laco('Walk', .15, .9); }
    if (anda && a.noChao) { this.passada += vel * dt; if (this.passada > (c.correndo ? 1.7 : .95)) { this.passada = 0; const fu = 1 - nivel01(c.hab, 'furtividade') * .55; this.jogo.audio.tocar('passo', { vol: this.agachado ? .3 : c.escondido ? .4 : 1 }); this.partida.barulho(c.pos, (c.correndo ? 17 : this.agachado ? 1.5 : c.escondido ? 2 : 6) * fu, c); if (c.correndo) this.api.fx.poeira(c.pos, 2); } }
  }
  temClipe(n) { return this.c.ator.tem(n) ? n : 'Walk'; }
  acoes(dt, longe, anda, dx, dz) {
    const { c, api, jogo } = this, e = jogo.entrada, a = c.ator, tonto = c.efeitos.atordoado > 0;
    if (e.pressionou('AltLeft') || e.pressionou('KeyQ')) { const fr = a.frente(o); this.soltarMira(); if (api.esquivar(c, anda ? { x: dx, z: dz } : { x: -fr.x, z: -fr.z })) { this.agachado = false; this.passo = 0; this.fila = false; if (!anda) this.j.segue = true; } }   /* rolou para trás: levanta olhando de novo para a frente */
    if (e.pressionou('KeyR') || e.pressionou('Mouse1')) this.travado = this.travado ? null : this.procurarAlvo();
    if (longe) return this.arco(dt);
    if (this.mirando) this.soltarMira();
    if (e.pressionou('Mouse0')) { if (c.golpe) this.fila = c.golpe.t > c.golpe.f.prep * .4 || c.golpe.feito; else this.golpear(); }
    const g = c.golpe; if (g?.carregar && !g.feito && !e.segurando('Mouse0')) g.carregar = false; if (g?.carregar && g.carga >= 1 && !g.pronta) { g.pronta = true; api.fx.faiscas({ x: c.pos.x, y: c.pos.y + 1.4, z: c.pos.z }); jogo.audio.tocar('bom', { vol: .6 }); }
    if (g?.feito && this.fila && g.t > g.f.prep + g.f.recup * .55) { this.fila = false; c.golpe = null; this.golpear(); }
    const quer = e.segurando('Mouse2') && !c.golpe && !(c.esquivando > 0) && !tonto; api.golpes.bloquear(c, quer && c.folego > 2);
  }
  golpear() {
    const { c, api } = this, cam = this.j.cam; let alvo = this.travado;
    // ajuda leve: puxa o corpo para o inimigo mais próximo do centro da câmera
    if (!alvo) { let m = 1e9; for (const v of this.partida.perto(c.pos, c.dadosArma.alcance + 2.2, (v) => v !== c && !v.aliado && Math.abs(v.pos.y - c.pos.y) < 2)) { const d = dist(c.pos, v.pos), an = Math.abs(dif(rumo(c.pos, v.pos), cam.giro)); if (an < 1.1 && d + an * 2 < m) { m = d + an * 2; alvo = v; } } }
    const g = api.golpes.iniciar(c, { alvo, dir: alvo ? null : cam.frente(o), passo: this.passo, carregar: true }); if (g) { this.passo = (this.passo + 1) % 3; this.tSeq = 1.5; }
  }
  arco(dt) {
    const { c, api, jogo } = this, e = jogo.entrada, d = c.dadosArma, p = nivel01(c.hab, 'pontaria'), besta = c.arma === 'besta';
    const quer = (e.segurando('Mouse2') || e.segurando('Mouse0')) && !(c.esquivando > 0) && !(c.efeitos.atordoado > 0) && c.ator.noChao; if (!quer && this.mirando && !e.soltou('Mouse0')) return this.soltarMira();
    if (quer && !this.mirando) { if (this.recarga > 0) return; if (!this.municao()) { if (e.pressionou('Mouse0') || e.pressionou('Mouse2')) { jogo.ui.aviso('Sem flechas', 'ruim', 2); jogo.audio.tocar('erro'); } return; } this.mirando = true; this.carga = 0; c.ator.tocar('Aim', { manter: true, vel: 1.5 }); }
    if (!this.mirando) return; const puxa = e.segurando('Mouse0');
    if (puxa) { this.carga = Math.min(1, this.carga + dt / (besta ? .35 : d.cadencia * (.85 - .35 * p))); }
    this.balanco += dt; const tr = (.012 * (1 - .8 * p) + (c.folego < 15 ? .012 : 0)) * (this.carga > .9 ? 1.2 : .7); this.j.cam.giro += Math.cos(this.balanco * 1.7) * tr * dt * 2.4; this.j.cam.inclina += Math.sin(this.balanco * 2.3) * tr * dt * 2.4;
    if (e.soltou('Mouse0')) { if (this.carga > .22) this.disparar(d, p); this.carga = 0; if (!e.segurando('Mouse2')) this.soltarMira(); }
  }
  disparar(d, p) {
    const { c, api, jogo } = this, cam = jogo.camera, M = this.partida.mundo, r = this.j.cam.mira(o); this.gastarMunicao(); let t = 3; const L = 70;
    // ponto sob a mira: primeiro obstáculo ou corpo no raio da câmera
    fora: for (; t < L; t += .4) { mv.copy(cam.position).addScaledVector(r, t); if (M.alturaEm(mv.x, mv.z) > mv.y) break; for (const v of this.partida.atores) if (v.vivo && v !== c && Math.hypot(v.pos.x - mv.x, v.pos.z - mv.z) < .5 && mv.y > v.pos.y + (v.voo || 0) - .1 && mv.y < v.pos.y + (v.voo || 0) + v.ator.altura + .2) break fora; for (const k of M.perto(mv.x, mv.z)) if (k.topo > mv.y && k.base < mv.y && M.dentro(k, mv.x, mv.z)) break fora; }
    const fr = c.ator.frente(), de = new THREE.Vector3(c.pos.x + fr.x * .45 - fr.z * .1, c.pos.y + c.ator.altura * .76, c.pos.z + fr.z * .45 + fr.x * .1), dir = mv.clone().sub(de).normalize(), forca = c.arma === 'besta' ? 1 : .45 + .55 * this.carga, erro = (1 - this.carga) * .05 * (1 - p * .6); dir.x += (Math.random() - .5) * erro; dir.y += (Math.random() - .5) * erro; dir.z += (Math.random() - .5) * erro;
    api.projeteis.lancar({ quem: c, de, dir: dir.normalize(), velocidade: d.velocidade * forca, dano: d.dano * (.8 + .7 * p) * (.4 + .6 * this.carga) * (this.carga >= 1 ? 1.12 : 1), empurrao: d.empurrao });
    jogo.audio.tocar('arco'); this.partida.barulho(c.pos, 11, c); this.api.golpes.gastar(c, 1); api.fx.tremer(.05); c.ator.empurrar(-fr.x * .8, -fr.z * .8); this.recarga = c.arma === 'besta' ? d.cadencia * (.8 - .3 * p) : .28; if (c.arma === 'besta' || !this.municao()) this.soltarMira(); else c.ator.tocar('Aim', { manter: true, vel: 1.3 });
  }
  municao() { const inv = this.partida.modulos.inventario; return inv?.contar ? inv.contar('flecha') : this.c.flechas || 0; }
  gastarMunicao() { const inv = this.partida.modulos.inventario; if (inv?.remover) inv.remover('flecha', 1); else this.c.flechas--; }
  soltarMira() { if (!this.mirando) return; this.mirando = false; this.carga = 0; if (this.c.ator.nomeAcao === 'Aim') this.c.ator.soltar(); }
  procurarAlvo() {
    const { c } = this, g = this.j.cam.giro; let m = 1e9, r = null; for (const v of this.partida.perto(c.pos, 16, (v) => v !== c && !v.aliado)) { const d = dist(c.pos, v.pos), an = Math.abs(dif(rumo(c.pos, v.pos), g)); if (an < .7 && d + an * 9 < m && this.partida.mundo.visaoLivre(c.pos, v.pos)) { m = d + an * 9; r = v; } }
    this.jogo.audio.tocar(r ? 'clique' : 'erro', { vol: .5 }); return r;
  }
  /** A guarda se vira sozinha para o inimigo mais próximo à vista; sem ninguém, para onde a câmera olha. */
  ladoDaGuarda(giro) {
    const p = this.c.pos; let m = 6, r = giro; for (const v of this.partida.perto(p, 6, (v) => v !== this.c && !v.aliado && Math.abs(v.pos.y - p.y) < 2 && (v.alvo === this.c || v.ehCriatura))) { const d = dist(p, v.pos), u = rumo(p, v.pos); if (d < m && Math.abs(dif(u, giro)) < 1) { m = d; r = u; } } return r;
  }
  /** Mantém a câmera no alvo travado (e o corpo, quando parado); a roda do mouse troca de alvo ao mover para o lado. */
  travar(dt, corre, anda) {
    const { c, j } = this, v = this.travado, d = dist(c.pos, v.pos);
    /* a trava cai sozinha: alvo morto, aliado, longe, ou o jogador correu para outro lado. Nunca pula para alguém atrás da câmera */
    this.tFuga = corre && Math.abs(dif(rumo(c.pos, v.pos), c.ator.rot)) > 1.2 ? (this.tFuga || 0) + dt : 0;
    this.tSome = Math.abs(v.pos.y - c.pos.y) > 3 && !this.partida.mundo.visaoLivre(c.pos, v.pos) ? (this.tSome || 0) + dt : 0;   /* outro andar do farol, sem linha de visão */
    if (!v.vivo || v.aliado || d > 20 || this.tFuga > .35 || this.tSome > 1.2) { this.tFuga = 0; this.travado = null; return; }   /* não pula sozinha para outro inimigo */
    const r = rumo(c.pos, v.pos); if (!c.golpe && !(c.esquivando > 0) && !c.correndo && !anda) c.ator.rot = girarPara(c.ator.rot, r, 14, dt); if (corre) return;
    const e = this.jogo.entrada; this.tOlha = Math.abs(e.dx) + Math.abs(e.dy) > 3 ? .7 : Math.max(0, (this.tOlha || 0) - dt); if (this.tOlha > 0) { if (Math.abs(dif(r, j.cam.giro)) > .6) this.travado = null; return; }   /* quem mexe na câmera manda nela */
    /* colado no alvo o ângulo muda de uma vez e a câmera virava do avesso (o "controle invertido"): perto ela gira devagar, e nunca passa de um limite */
    const lim = (d < 1.6 ? .7 : 3.2) * dt, vira = dif(r - .1, j.cam.giro) * (1 - Math.exp(-6 * dt)); j.cam.giro += limitar(vira, -lim, lim); j.cam.inclina = amortecer(j.cam.inclina, limitar(.2 + (c.pos.y - v.pos.y - (v.voo || 0)) / Math.max(4, d), -.35, .7), 3, dt);
  }
  nado(dt) {
    const { c } = this, M = this.partida.mundo, p = c.pos, fundo = M.aguaEm(p.x, p.z), era = c.nadando, nivel = M.alturaEm(p.x, p.z) + fundo; c.nadando = c.vivo && fundo > FUNDO_NADO && p.y < nivel - .6;
    if (c.nadando) {
      if (!era) { this.jogo.audio.tocar('agua'); this.api.fx.estilhacos({ ...p, x: p.x, z: p.z, y: nivel }, ['#bfe3ee', '#8cc4d6', '#ffffff'], 18, { sobe: 4 }); this.api.golpes.cancelar(c); this.api.golpes.bloquear(c, false); this.soltarMira(); this.travado = null; }
      c.ator.congelado = true; c.ator.noChao = true; c.ator.vel.set(0, 0, 0); M.resolver(p, c.ator.raio, c.ator.altura); p.y = amortecer(p.y, nivel - .92 + Math.sin(this.jogo.tempo * 2) * .04, 9, dt); c.semFolego = .6;
      c.folego = Math.max(0, c.folego - (7 - 4.5 * nivel01(c.hab, 'folego')) * dt); if (c.folego <= 0) { this.tAfoga = (this.tAfoga || 0) + dt; if (this.tAfoga > 1) { this.tAfoga = 0; c.receberDano(9, { tipo: 'queda', texto: 'afogamento' }); this.jogo.ui.aviso('Sem ar! Volte para a margem', 'ruim', 1.5); } }
    } else if (era) { c.ator.congelado = false; c.ator.noChao = false; }
  }
  mira(dt) {
    const { c, j, jogo } = this, fx = this.api.fx, cam = j.cam, alvo = this.mirando ? .56 : 1; cam.zoom = amortecer(cam.zoom, alvo, 9, dt); if ((this.tPerto = (this.tPerto || 0) - dt) <= 0) { this.tPerto = .25; this.emLuta = this.partida.perto(c.pos, 5.5, (v) => v !== c && !v.aliado && (v.alvo === c || v === this.travado || !!c.golpe)).length > 0; } const lu = this.emLuta && !this.mirando;
    cam.ombro = amortecer(cam.ombro, this.mirando ? .72 : lu ? 1.05 : .55, lu ? 3 : 9, dt); cam.altura = amortecer(cam.altura, this.agachado ? 1.12 : c.nadando ? 1.5 : lu ? 1.85 : 1.55, lu ? 3 : 8, dt);
    const g = c.golpe, carga = this.mirando ? this.carga : g?.carregar ? g.carga : 0; fx.mira.style.opacity = this.mirando ? 1 : carga > .05 ? .9 : 0; fx.mira.style.setProperty('--p', carga * 100 + '%'); const ab = this.mirando ? 1 + (1 - this.carga) * .7 : 1; fx.mira.style.transform = `scale(${ab.toFixed(2)})`;
    if (this.travado?.vivo) { fx.trava.style.display = ''; const v = this.travado, p = fx.tela(v.pos.x, v.pos.y + (v.voo || 0) + v.ator.altura * .55, v.pos.z); if (p) fx.trava.style.transform = `translate(0,0)`; fx.trava.style.left = p ? p[0] - 13 + 'px' : '-99px'; fx.trava.style.top = p ? p[1] - 13 + 'px' : '-99px'; fx.sinal(v, '', { tipo: 'raiva', texto: v.nome, dur: .2, vida: true }); } else fx.trava.style.display = 'none';
  }
}
