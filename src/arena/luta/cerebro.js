// cerebro.js — a cabeça de um rival: percebe, decide (personalidade, habilidades, medo, ritmo da edição) e age.
import { nivel01 } from '../../dados/habilidades.js';
import { PERSONALIDADES } from '../../dados/tributos.js';
import { estiloDe, indole } from '../../dados/estilos.js';
import { ITENS } from '../../dados/itens.js';
import { Estilos, reflexo, alcanceDeBau } from './estilos.js';
import { Jeitos } from './jeitos.js';
import { falar } from '../../dados/falas.js';
import { temClipes } from '../../core/rosto.js';
import { girarPara, limitar } from '../../core/util.js';
import { Necessidades } from './necessidades.js';
import { dif, dist, rumo, fichaGolpe } from './golpes.js';
import { velDe } from './ritmo.js';
import { criarFogueira } from './fogueira.js';
const FORCA_ARMA = (a) => a === 'punhos' ? .5 : { faca: .8, bastao: .9, espada: 1.15, lanca: 1.2, arco: 1.15, besta: 1.25, espadao: 1.3, machado: 1.35 }[a] || 1;
/** categoria de falas.js e a reserva de cada uma */
const FALAS = { hesita: ['arena.rival.desconfia', 'Não chega perto!'], foge: ['arena.rival.foge', 'Me deixa em paz!'], ataca: ['arena.rival.ataca', 'Achei você!'], poupa: ['arena.rival.poupa', 'Hoje não.'] };
export class Cerebro {
  constructor(partida, c, comando) {
    Object.assign(this, { partida, c, comando, jogo: partida.jogo, r: partida.r, nav: comando.nav }); this.estilo = estiloDe(c.ficha); this.p = indole(c.ficha, PERSONALIDADES[c.ficha.personalidade]); this.lacos = this.estilo === 'cacador' ? 4 : 0; if (this.estilo === 'lutador') c.folego = c.folegoMax += 25;
    this.estado = 'espera'; this.t = 0; this.alvo = null; this.destino = null; this.visto = new Map(); this.susp = 0; this.sup = 70 + this.r() * 30; this.tPensa = this.r() * .3; this.tProx = 0; this.rancor = new Set(); this.jaHesitou = false; this.sorte = this.r.entre(-.12, .12); this.flechas = 0; this.reserva = 'punhos'; this.tMira = 0; this.seguir = true;
    this.corpo = new Necessidades(this); c.ia = this; c.ciente = (a) => (this.visto.get(a) || -9) > this.jogo.tempo - 4 && this.estado !== 'dormir';
  }
  get fx() { return this.partida.modulos.combate.fx; }
  get golpes() { return this.partida.modulos.combate.golpes; }
  get poder() { const c = this.c; return FORCA_ARMA(c.arma) * (.75 + .5 * nivel01(c.hab, c.dadosArma.hab) + (c.ficha.nota || 5) * .03) * (c.escudo ? 1.12 : 1) * (.35 + .65 * c.vida / c.vidaMax) * this.corpo.ritmo; }
  /** Ainda tem como atirar (com a arma na mão ou guardada)? */
  get temTiro() { return this.flechas > 0 && !!(this.c.dadosArma.distancia || this.guardou || this.temArco); }
  static poderDe(c) { return c.ia ? c.ia.poder : FORCA_ARMA(c.arma) * (.9 + .4 * nivel01(c.hab, c.dadosArma.hab)) * (.35 + .65 * c.vida / c.vidaMax); }
  muda(e, x = {}) {
    if (this.estado === e && !x.alvo && !x.destino) return; if (this.fogo && (e !== 'descansar' && e !== 'cuidar')) { this.fogo.apagar(); this.fogo = null; } this.golpes.bloquear(this.c, false); if (this.c.ator.nomeAcao === 'Aim' || this.c.ator.nomeAcao === 'Sit') this.c.ator.soltar(); this.tMira = 0; this.avisoMira?.fim(); this.avisoMira = null;
    this.estado = e; this.t = 0; if (x.alvo !== undefined) this.alvo = x.alvo; else if (e !== 'lutar' && e !== 'fugir' && e !== 'hesitar') this.alvo = null; this.c.alvo = this.alvo; if (x.destino) this.destino = x.destino; else if (e !== 'lutar') this.destino = x.destino || null; this.c.agachado = e === 'emboscar';
    this.c.ator.p.setExpression?.({ lutar: 'angry', fugir: 'surprised', hesitar: 'surprised', render: 'surprised', acenar: 'happy', aliado: 'neutral' }[e] || 'neutral');
  }
  falar(tipo, icone, classe, dur = 2) { const j = this.partida.jogador; if (dist(this.c.pos, j.pos) > 40) return; const [cat, res] = FALAS[tipo]; this.fx.sinal(this.c, icone, { tipo: classe, texto: falar(this.jogo, cat, { nome: this.c.nome, jogador: j.nome, distrito: this.c.distrito }, res), dur }); }
  /** Para onde a vida volta depois de uma pausa: ao lado do jogador, se é aliado e já se encontraram. */
  get rotina() { return this.c.aliado && this.junto ? 'aliado' : 'patrulhar'; }
  /** Os últimos, presos no centro pela muralha: ninguém foge, se rende, dá trégua nem espera. */
  get furia() { const P = this.partida, w = P.muralha; if (!w || this.c.aliado || this.comando.alianca?.tregua) return false; const n = P.tributosVivos.length; return n <= 4 || n <= 7 && (w.raio < w.fim + 45 || dist(this.c.pos, w.pos) < 45); }
  /** Quem está mais perto e é inimigo. */
  presa() { let m = null, md = 1e9; for (const v of this.partida.tributosVivos) { if (!this.hostil(v) || !this.cabeNoCerco(v)) continue; const d = dist(v.pos, this.c.pos); if (d < md) { md = d; m = v; } } return m; }
  hostil(b) { const a = this.c; if (b === a || !b.vivo || (a.bando && a.bando === b.bando)) return false; if (this.furia && !b.ehCriatura) return !(b.ehJogador && this.jogo.debug?.paz); if (b.ehJogador) return !a.aliado && !this.jogo.debug?.paz && !(this.tregua > this.jogo.tempo) && !(this.parceiro === b && this.partida.tributosVivos.length > 4) && !(this.grato && this.partida.tributosVivos.length > 3); if (a.aliado && b.aliado) return false; if ((a.aliado && (b.ia?.grato || b.ia?.estado === 'render')) || (this.grato && b.aliado)) return this.partida.tributosVivos.length <= 3; return true; }   /* grato: foi poupado, e os aliados do jogador respeitam */
  /** Vista: distância, cone, mato, luz, furtividade. */
  perceber(dt) {
    const { c, partida: P } = this, M = P.mundo, noite = P.noite, clima = { nevoa: .55, neve: .75, areia: .5, chuva: .85 }[M.clima] || 1, base = (noite ? 17 : 36) * clima * (this.estado === 'descansar' ? .4 : 1) * (.9 + .35 * nivel01(c.hab, 'pontaria')); this.vendo = []; const fim = P.tributosVivos.length <= 2;   /* no duelo final ninguém passa ao lado sem ver */
    for (const v of P.atores) {
      if (v === c || !v.vivo || (v.ehJogador && !c.aliado && this.jogo.debug?.paz)) continue; const d = dist(c.pos, v.pos); if (d > 48) continue; if (v.ehCriatura && (d > 12 || !v.fera)) continue;
      let alc = base; const quieto = v.agachado || v.escondido; if (quieto) alc *= .5; if (v.correndo) alc *= 1.25; alc *= 1 - .45 * nivel01(v.hab, 'furtividade'); const cob = M.cobertura?.(v.pos) || 0; alc *= 1 - (quieto ? .7 : .3) * cob; if (noite && P.fogos.some((f) => f.calor > 0 && dist(f.pos, v.pos) < 5)) alc = Math.max(alc, 38);
      if (v.ehJogador && !c.aliado && c.ficha.estudouVoce) alc *= 1.2; if ((v.ehJogador || v.aliado) && !c.aliado && this.comando.estudo?.tem('furtivo')) alc *= .7;
      if (fim) alc = Math.max(alc, 12); const ang = Math.abs(dif(rumo(c.pos, v.pos), c.ator.rot)), perto = d < (fim ? 7 : quieto ? 1.3 : 3); if (d > alc || (ang > 1.2 && !perto) || !M.visaoLivre(c.pos, v.pos, 1.3)) continue;
      if (v.ehJogador && !c.aliado && !this.visto.has(v)) { this.susp += dt * (.5 + 2.6 * (1 - d / alc)) * (c.ficha.estudouVoce ? 1.5 : 1); this.vendoJ = true; if (this.susp < 1) { if (d < 30 && this.estado !== 'emboscar') this.fx.sinal(c, '?', { dur: .5, texto: 'Desconfia' }); if (this.susp > .5) this.espia = { v, ate: this.jogo.tempo + .35 }; continue; } if (this.hostil(v) && d < 34 && this.estado !== 'emboscar') { this.fx.sinal(c, '!', { tipo: 'raiva', dur: 1.1 }); this.jogo.audio.nota(700, .12, { f2: 980, onda: 'triangle', vol: .13 }); } }
      this.visto.set(v, this.jogo.tempo); this.vendo.push(v);
    }
    if (!this.vendo.some((v) => v.ehJogador)) this.susp = Math.max(0, this.susp - dt * .35); for (const [v, t] of this.visto) if (this.jogo.tempo - t > 9 || !v.vivo) this.visto.delete(v);
  }
  ouvir({ pos, raio, quem }) {
    const c = this.c; if (quem?.ehJogador && (this.visto.has(quem) || this.largou > this.jogo.tempo)) return;   /* já sabe quem é: não fica rondando atrás dos passos */
    if (!c.vivo || quem === c || ['lutar', 'fugir', 'coroa', 'hesitar', 'aliado', 'acenar', 'buscar', 'render', 'final', 'espera', 'cuidar', 'virar'].includes(this.estado) || (quem && !this.hostil(quem))) return; const d = dist(c.pos, pos); if (d > raio * (this.estado === 'descansar' ? .7 : 1)) return;
    if (this.estado === 'descansar' || this.estado === 'emboscar') { c.ator.rot = rumo(c.pos, pos); if (this.estado === 'emboscar' || d > raio * .5) return; }
    if (this.p.cautela > .7 && !this.r.chance(.4)) { this.muda('patrulhar', { destino: this.longeDe(pos, 30) }); return; } this.fx.sinal(c, '?', { dur: 1.4, texto: 'Ouviu algo' }); this.muda('investigar', { destino: { x: pos.x + this.r.entre(-2, 2), z: pos.z + this.r.entre(-2, 2) } });
  }
  /** Quanto quer brigar com v: > .2 ataca, < -.1 foge. */
  vontade(v) {
    const { c, p } = this, f = this.comando.fervor, razao = this.poder / Math.max(.2, Cerebro.poderDe(v)), aj = this.partida.atores.filter((a) => a.vivo && a !== c && a !== v && !a.ehCriatura && dist(a.pos, c.pos) < 14), nossos = aj.filter((a) => (c.bando && a.bando === c.bando) || (c.aliado && (a.aliado || a.ehJogador))).length, deles = aj.filter((a) => (v.bando && a.bando === v.bando) || (v.ehJogador && a.aliado)).length;
    let w = (p.agressividade - .42) * .9 + limitar(razao - 1, -.8, .8) * (.35 + p.cautela * .4) + (nossos - deles) * .22 + (f - 1) * .5 + this.sorte - p.cautela * .15; if (c.ficha.personalidade === 'oportunista' && v.vida < v.vidaMax * .6) w += .4; w += Estilos.vontade(this, v, nossos) + Jeitos.vontade(this, v) + (c.daCoroa ? .35 : 0); if (v.ehJogador && !nossos && !c.daCoroa && this.comando.estudo?.tem('carismatico')) w -= .35; if (this.rancor.has(v)) w += .2; if (v.ehJogador) w -= this.partida.entrevista.intimidacao * (.2 + .4 * p.cautela); if (v.ehJogador && c.distrito === v.distrito) w -= .3 + this.jogo.estado.lacos.parceiro * .6; if (c.vida < c.vidaMax * .35) w -= .35 * (1 - (f > 1.6 ? .8 : 0)); const n = this.partida.tributosVivos.length; if (n <= 4) w += n <= 2 ? 1.4 : this.comando.cacada ? .9 : .35; if (this.furia && !v.ehCriatura) w = Math.max(w, 0) + 1; return w;
  }
  /** Sai de perto da muralha e dos perigos dos Arquitetos. Quem é cauteloso reage já no aviso. */
  escaparPerigo() {
    const P = this.partida, c = this.c; if (c.preso > 0) return false; if (this.naMuralha()) { this.muda('escapar', { destino: this.paraDentro() }); return true; }
    const ch = P.modulos.combate.chamas?.em(c); if (ch) { const a = Math.atan2(c.pos.x - ch.pos.x, c.pos.z - ch.pos.z), k = ch.raio + 2.2, al = this.alvo; this.muda('escapar', { destino: { x: ch.pos.x + Math.sin(a) * k, z: ch.pos.z + Math.cos(a) * k } }); if (al) this.visto.set(al, this.jogo.tempo); return true; }
    const g = P.modulos.perigos?.emPerigo?.(c.pos, 2); if (!g || g.dentro) return false;
    if (g.fase === 'aviso' && this.avisado !== g) { this.avisado = g; this.ignora = !this.r.chance(.35 + .6 * this.p.cautela); } if (g.fase === 'aviso' && this.ignora) return false;
    const a = Math.atan2(c.pos.x - g.pos.x, c.pos.z - g.pos.z) || 0, k = g.raio + 9; this.muda('escapar', { destino: { x: g.pos.x + Math.sin(a) * k, z: g.pos.z + Math.cos(a) * k } }); return true;
  }
  /** A muralha está chegando? Quem é cauteloso sai bem antes; quem está brigando ou ao lado do jogador, só em cima da hora. */
  naMuralha() { const w = this.partida.muralha; return !!w && dist(this.c.pos, w.pos) > w.raio - (this.furia ? 1.5 : this.junto || this.estado === 'lutar' ? 4 : 7 + 10 * this.p.cautela); }
  /** Um ponto bem para dentro da muralha, do lado em que já está. */
  paraDentro() { const w = this.partida.muralha, p = this.c.pos, a = Math.atan2(p.x - w.pos.x, p.z - w.pos.z) + this.r.entre(-.4, .4), k = Math.max(6, w.raio * .55), q = this.nav.secoPerto(w.pos.x + Math.sin(a) * k, w.pos.z + Math.cos(a) * k); return this.dentroDaMuralha(q); }
  /** Com a muralha acesa, nenhum destino fica do lado de fora dela. */
  dentroDaMuralha(d) { const w = this.partida.muralha; if (!w || !d) return d; const x = d.x - w.pos.x, z = d.z - w.pos.z, n = Math.hypot(x, z), m = Math.max(5, w.raio - (this.furia ? 3 : 9)); return n <= m ? d : { x: w.pos.x + x / n * m, z: w.pos.z + z / n * m }; }
  pensar(dt) {
    const { c, partida: P, comando: K, r } = this, E = this.estado; this.perceber(dt);
    if (E !== 'espera' && E !== 'escapar' && E !== 'coroa' && this.escaparPerigo()) return; if (E === 'escapar') { if (this.t > 6 || (this.furia && this.t > .5 && !this.naMuralha())) this.muda(this.rotina); return; }
    if (P.muralha && this.destino) this.destino = this.dentroDaMuralha(this.destino); if (E !== 'espera') { this.corpo.passar(dt); Estilos.passar(this, dt); } if (E === 'espera' || E === 'coroa' && this.t < 1) return;
    if (this.atraido && this.jogo.tempo > this.atraido.fim) this.atraido = null;
    if (this.furia && !['final', 'virar'].includes(E)) {   // só sobrou lutar: larga o que fazia e vai atrás do mais próximo
      this.paz = this.largou = this.tregua = 0; this.grato = false; if (!['lutar', 'investigar', 'patrulhar'].includes(E)) return this.muda('patrulhar'); const v = E === 'lutar' ? null : this.presa();
      if (v && dist(v.pos, c.pos) < 16) { this.visto.set(v, this.jogo.tempo); if (v.ehJogador) this.falar('ataca', '!', 'raiva', 1.8); return this.muda('lutar', { alvo: v }); } if (v && !(this.tPresa > this.jogo.tempo)) { this.tPresa = this.jogo.tempo + 1.5; this.pausa = 0; this.destino = this.nav.secoPerto(v.pos.x, v.pos.z); }
    }
    if (E === 'final' || E === 'render') return; if (c.aliado && this.junto) return this.pensarAliado();
    if (E === 'hesitar') return;
    const ini = this.vendo.filter((v) => this.hostil(v)); let foco = null, m = 1e9; for (const v of ini) { const d = dist(c.pos, v.pos) * (v === this.alvo ? .6 : 1) * (v === c.ultimoAtacante ? .6 : 1); if (d < m) { m = d; foco = v; } }
    if (E === 'lutar') {
      const a = this.alvo;
      /* com frio, fome ou sede de verdade, larga a briga; quem acabou de apanhar ainda se defende um pouco */
      if (a?.vivo && this.corpo.grave && !(this.defende > this.jogo.tempo)) return this.corpo.cuidar(a);
      if (a?.vivo && a.ehJogador && this.cansouDeCacar(a, dt)) return; if (!a?.vivo || (!this.visto.has(a) && this.t > 5) || dist(c.pos, a.pos) > 42 || !this.hostil(a)) { this.muda(foco ? 'lutar' : 'investigar', foco ? { alvo: foco } : { destino: a ? { x: a.pos.x, y: a.pos.y, z: a.pos.z } : null }); return; }
      const lim = this.odio === a ? .1 : .16 + .22 * this.p.cautela; if (c.vida < c.vidaMax * lim && !this.decidiu && !this.furia) { this.decidiu = true; if (a.ehJogador && K.alianca.podeRender(c)) { this.rendeu = true; this.suplica = null; return this.muda('render'); } if (r.chance(limitar(.75 - (K.fervor - 1) * .35, .1, .9))) return this.fugir(a); }
      if (!this.furia && Estilos.some(this, a)) { this.tSumiu = this.jogo.tempo + 40; this.tEspreita = 0; this.paz = this.jogo.tempo + 12; return this.fugir(a); }
      if (this.vontade(a) < -.45 && this.t > 2) return this.fugir(a); if (foco && foco !== a && m < dist(c.pos, a.pos) * .5 && this.cabeNoCerco(foco)) this.muda('lutar', { alvo: foco }); return;
    }
    if (E === 'roubar') return;
    if (E === 'fugir') { if ((this.t > 7 && !ini.length) || this.t > 16) this.muda('patrulhar'); else if (foco && m < 2.4 && this.t > 2.5 && c.folego < 12) this.muda('lutar', { alvo: foco }); return; }
    if (E === 'coroa') { if (foco && m < 6 && c.arma !== 'punhos') this.encarar(foco, m); return; }
    if ((E === 'cuidar' && !P.muralha) || (E === 'acenar' && !(foco && m < 6))) return;
    if (E === 'emboscar' && this.estilo === 'furtivo' && this.pronto && foco && m > 6.5) return;   // de tocaia: deixa chegar perto
    if (foco && !(this.paz > this.jogo.tempo)) { if (foco.ehCriatura ? m < 9 : true) { if (this.encarar(foco, m)) return; } }
    if (this.sobe && ['patrulhar', 'investigar'].includes(E)) { if (this.jogo.tempo < this.sobeAte && !(this.vezes > 1) && c.vida > c.vidaMax * .4 && dist(c.pos, P.mundo.coroa) < 16) return this.muda('coroa'); this.sobe = false; }   /* venceu a briga lá em cima: volta ao baú */
    if (E === 'patrulhar' || E === 'procurar' || E === 'investigar' || E === 'saquear') { if (this.corpo.precisa) return this.corpo.cuidar(); if (this.sup < 30 && E !== 'procurar' && !P.muralha) return this.muda('procurar', { destino: this.fonte() }); }
    if (P.muralha && ['descansar', 'cuidar', 'procurar', 'saquear', 'emboscar', 'vigiar'].includes(E)) return this.muda('patrulhar');   // a arena está fechando: ninguém dorme nem se esconde
    if (P.noite && !P.muralha && !['descansar', 'vigiar'].includes(E) && this.noiteDe !== P.dia + (P.hora < 12 ? -1 : 0) && P.tributosVivos.length > 3) { this.noiteDe = P.dia + (P.hora < 12 ? -1 : 0); if (!(this.p.agressividade > .7 && r.chance(.45)) && !(c.bando && K.lider(c) !== c)) return this.muda('descansar', { destino: K.recanto(c) }); }
    if (E === 'descansar' && !this.fogo && this.corpo.calor < 42) return this.corpo.cuidar();
    if (E === 'descansar' && !P.noite && this.t > 14 && c.vida > c.vidaMax * .75) return this.muda('patrulhar');
  }
  /** No máximo dois rivais vêm para cima do jogador ao mesmo tempo (no fim da partida, sem limite). */
  cabeNoCerco(v) { if (!v.ehJogador || this.partida.tributosVivos.length <= 3) return true; return this.comando.rivais.filter((x) => x !== this.c && x.vivo && x.ia.alvo === v && x.ia.estado === 'lutar').length < (this.furia ? 3 : 2); }
  /** Perseguição sem alcançar cansa a paciência: desiste e vai cuidar da vida. */
  cansouDeCacar(v, dt) {
    if (this.odio === v || this.furia) return false;
    const d = dist(this.c.pos, v.pos); this.tCaca = d < 5 || this.c.dadosArma.distancia ? 0 : (this.tCaca || 0) + dt; if (this.tCaca < 9 + 9 * this.p.agressividade || this.partida.tributosVivos.length <= 3) return false;
    this.tCaca = 0; this.desiste(v); return true;
  }
  desiste(v) { this.largou = this.jogo.tempo + 30; this.tregua = Math.max(this.tregua || 0, this.jogo.tempo + 20); this.falar('poupa', '', 'alerta', 1.8); this.muda('patrulhar', { destino: this.longeDe(v.pos, 35) }); }
  /** Primeiro contato: hesitar (intimidação), brigar, fugir ou ignorar. */
  encarar(v, d) {
    if (d > 2 && !this.furia && Jeitos.querRoubar(this, v)) { this.flagra = 0; this.muda('roubar', { alvo: v }); return true; }
    const w = this.vontade(v), P = this.partida, c = this.c;
    if (v.ehCriatura) { if (w > -.2 || d < 4) this.muda('lutar', { alvo: v }); else this.fugir(v); return true; }
    if (v.ehJogador) {
      if (!this.jaHesitou && !this.furia && P.tributosVivos.length > 2 && d < 20 && w > -.1) { this.jaHesitou = true; if (this.r.chance(P.entrevista.intimidacao * (.35 + .6 * this.p.cautela) * 1.2)) { this.falar('hesita', '…', 'medo', 2.6); this.muda('hesitar', { alvo: v }); return true; } }
    }
    if (!this.cabeNoCerco(v) && d > 3) { if (this.furia) return false; this.desiste(v); return true; }
    if (w > .12 && (d < 26 || c.dadosArma.distancia)) { if (v.ehJogador && d < 22) this.falar('ataca', '!', 'raiva', 1.8); this.muda('lutar', { alvo: v }); return true; }
    if (w < -.12 && d < 18) { this.fugir(v); return true; } if (d < 7) { this.muda(w > -.05 ? 'lutar' : 'fugir', { alvo: v }); return true; }
    if (v.ehJogador && d < 24 && !c.bando) { this.largou = this.jogo.tempo + 30; this.tregua = Math.max(this.tregua || 0, this.jogo.tempo + 12); this.falar('poupa', '', 'alerta', 1.8); this.muda('patrulhar', { destino: this.longeDe(v.pos, 35) }); return true; }   /* na dúvida, vai embora em vez de seguir */
    return false;
  }
  fugir(v) { if (v && !v.ehCriatura && this.furia) return this.muda('lutar', { alvo: v }); if (v && this.odio === v && this.c.vida > this.c.vidaMax * .12) return this.muda('lutar', { alvo: v }); if (v && !v.ehCriatura && (this.partida.tributosVivos.length <= 2 || this.comando.cacada)) return this.muda('lutar', { alvo: v }); if (v?.ehJogador && dist(this.c.pos, v.pos) < 20) this.falar('foge', '', 'medo', 1.8); this.decidiu = false; this.muda('fugir', { alvo: v }); this.destino = Estilos.isca(this, v) || this.longeDe(v ? v.pos : this.c.pos, 45); }
  longeDe(p, d) { const c = this.c.pos, a = Math.atan2(c.x - p.x, c.z - p.z) + this.r.entre(-.6, .6), R = this.nav.R - 10; let x = c.x + Math.sin(a) * d, z = c.z + Math.cos(a) * d; const n = Math.hypot(x, z); if (n > R) { const g = Math.atan2(x, z) + (this.r() < .5 ? .7 : -.7); x = Math.sin(g) * R * .85; z = Math.cos(g) * R * .85; } return this.nav.secoPerto(x, z); }
  /** Pedra, coluna ou muro por perto onde dá para subir e ficar de pé. */
  acharMirante() {
    const p = this.c.pos, M = this.partida.mundo, l = []; for (const k of M.perto(p.x, p.z, 26)) { const raio = k.r ?? Math.min(k.w, k.d) / 2; if (k.liso || k.topo > 900 || raio < .5 || raio > 4 || M.farol?.raio(k) < 13 || M.aguaEm(k.x, k.z) > .3) continue; const h = k.topo - M.alturaEm(k.x, k.z), d = Math.hypot(k.x - p.x, k.z - p.z); if (h > 1.3 && h < 7 && d > 3 && d < 26 && k.base < M.alturaEm(k.x, k.z) + .3 && M.chaoEm(k.x, k.z, 1e3) < k.topo + .1) l.push({ x: k.x, z: k.z, topo: k.topo, raio: Math.max(raio, .5) }); }
    return l.length ? this.r.de(l) : null;
  }
  fonte() { let m = null, md = 1e9; for (const x of this.partida.mundo.recursos || []) if (x.cheio !== false && ['bagas', 'raiz', 'cogumelo', 'ninho'].includes(x.tipo)) { const d = dist(x.pos, this.c.pos) * (1 + this.r() * .8); if (d < md) { md = d; m = x; } } this.colheita = m; return m ? { x: m.pos.x, z: m.pos.z } : this.comando.ponto(this.c.pos, 20, 60); }
  agir(dt) {
    const { c, partida: P, nav } = this, a = c.ator, ag = nivel01(c.hab, 'agilidade'); this.t += dt; this.tProx -= dt; c.correndo = false; let mult = 1 + .12 * ag; if (c.efeitos.lento > 0) mult *= .5; mult *= this.corpo.ritmo; this.mult = mult;
    if (c.escala) return void P.escalada.atualizar(c, dt, 0, c.escala.desceu ? -1 : 1);
    if (c.preso > 0 || c.efeitos.atordoado > 0 || c.esquivando > 0) { a.mover(0, 0, 0, dt); return; } if (c.golpe && this.estado !== 'lutar') { a.mover(0, 0, 0, dt); return; }
    if (Estilos.desviarDeTiro(this)) return;
    const anda = (d, v, tol) => { const corre = v > 3.6; if (corre && !this.correr(dt)) v = 2.4; this.passos = (this.passos || 0) + v * dt; if (this.passos > 5) { this.passos = 0; P.barulho(c.pos, (v > 3.6 ? 14 : 6) * (1 - .5 * nivel01(c.hab, 'furtividade')), c); } return nav.andar(c, d, v * mult, dt, { tol }); };
    // desconfiado: para e encara, em vez de seguir andando com o corpo torto
    if (this.espia?.ate > this.jogo.tempo && ['patrulhar', 'procurar', 'emboscar', 'vigiar', 'saquear'].includes(this.estado) && !(this.colhe > 0) && !(this.abre > 0)) { a.mover(0, 0, 0, dt); a.rot = girarPara(a.rot, rumo(c.pos, this.espia.v.pos), 6, dt); return; }
    this.cansaco(); switch (this.estado) {
      case 'espera': a.mover(0, 0, 0, dt); break;
      case 'escapar': if (!this.destino || anda(this.destino, 5.1, 1.5)) this.muda(this.rotina); break;
      case 'coroa': return this.correrCoroa(dt, anda);
      case 'dispersar': if (!this.destino || anda(this.destino, 5, 3)) this.muda('patrulhar'); if (this.t > 26) this.muda('patrulhar'); break;
      case 'patrulhar': { if (!this.destino && !P.muralha && (Jeitos.folga(this) || this.querBau() || Estilos.folga(this))) return; if (!this.destino && !P.muralha && !c.bando && !P.noite && this.jogo.tempo > (this.tMirante || 0) && this.r.chance(this.estilo === 'camper' ? .7 : .3)) { this.tMirante = this.jogo.tempo + 60; if ((this.mirante = this.acharMirante())) { this.noAlto = 0; return this.muda('vigiar'); } } if (!this.destino) this.destino = this.comando.destinoDe(c); if (this.pausa > 0) { this.pausa -= dt; a.mover(0, 0, 0, dt); a.rot += Math.sin(this.t * .9) * dt * .8; if (this.pausa <= 0) { this.destino = null; if (!P.muralha && this.r.chance(.16 + .3 * this.p.cautela) && !c.bando) this.muda('emboscar', { destino: this.comando.esconderijo(c) }); } break; } const l = this.comando.lider(c); if (l && l !== c) { if (dist(l.pos, c.pos) > 3.5 + (this.sorte + .12) * 12) anda(l.pos, dist(l.pos, c.pos) > 10 ? 4.6 : 2.2, 2); else a.mover(0, 0, 0, dt); if (l.ia?.estado === 'lutar' && l.ia.alvo && this.estado !== 'lutar' && !this.corpo.grave && !(this.paz > this.jogo.tempo) && this.hostil(l.ia.alvo) && this.cabeNoCerco(l.ia.alvo)) this.muda('lutar', { alvo: l.ia.alvo }); break; } if (anda(this.destino, this.furia ? 4.4 : c.daCoroa ? 3.2 : this.comando.fervor > 1.35 ? 3.4 : 2.1, 2.5)) this.pausa = this.r.entre(1.5, 5); break; }
      case 'investigar': if (!this.destino || anda(this.destino, 2.6, 1.6) || this.t > 14) { if (this.t > 2) { a.mover(0, 0, 0, dt); a.rot += dt * 1.6 * Math.sign(this.sorte || 1); this.olha = (this.olha || 0) + dt; if (this.olha > 2.4) { this.olha = 0; this.muda('patrulhar'); } } } break;
      case 'procurar': if (!this.destino) this.destino = this.fonte(); if (this.colhe > 0) { this.colhe -= dt; a.mover(0, 0, 0, dt); if (this.colhe <= 0) { Estilos.colher(this); this.muda('patrulhar'); Estilos.segue(this); } } else if (anda(this.destino, 2.2, 1.3) || this.t > 60) { this.colhe = 2.4; a.tocar('PickUp', { vel: .6 }); } break;
      case 'armar':   // caçador: esconde uma armadilha
        if (this.arma_ > 0) { this.arma_ -= dt; a.mover(0, 0, 0, dt); if (a.nomeAcao !== 'PickUp') a.tocar('PickUp', { vel: .7 }); if (this.arma_ <= 0) { Estilos.armar(this); this.muda('patrulhar'); Estilos.segue(this); } } else if (!this.destino || this.t > 40) this.muda('patrulhar'); else if (anda(this.destino, 2.6, .8)) this.arma_ = 2.4 - nivel01(c.hab, 'armadilhas'); break;
      case 'vigiar': {   // sobe numa pedra, olha em volta e desce
        const m = this.mirante, d = m ? Math.hypot(m.x - c.pos.x, m.z - c.pos.z) : 0; if (!m || this.t > 50 || this.noAlto > 9) return this.muda('patrulhar'); if (c.pos.y > m.topo - .5 && d < m.raio + .3) { this.noAlto += dt; a.mover(0, 0, 0, dt); a.rot += Math.sin(this.t * .5) * dt * 1.1; break; }
        const ux = (m.x - c.pos.x) / (d || 1), uz = (m.z - c.pos.z) / (d || 1); if (d > m.raio + 3) { anda({ x: m.x, z: m.z }, 2.4, m.raio + 2.9); break; } if (!P.escalada.comecar(c, ux, uz, { reto: .5, alcance: .5 })) a.mover(ux, uz, 1.6, dt); break;
      }
      case 'emboscar': if (this.destino && !this.pronto) { if (anda(this.destino, 2.2, 1) || this.t > 25) { this.pronto = true; this.t = 0; } } else { a.mover(0, 0, 0, dt); const v = this.vendo?.find((x) => this.hostil(x) && dist(x.pos, c.pos) < 7); if (v) { this.pronto = false; this.muda('lutar', { alvo: v }); this.tProx = 0; } } if (this.t > (this.estilo === 'furtivo' ? 70 : 38)) { this.pronto = false; this.muda('patrulhar'); } break;
      case 'descansar': if (this.destino && !this.acampou) { if (anda(this.destino, 2.6, 1.5) || this.t > 30) { this.acampou = true; this.t = 0; a.mover(0, 0, 0, dt); a.tocar('Sit', { manter: true }); if (!this.fogo && (this.p.cautela < .72 || P.mundo.bioma?.frio > .6) && P.noite) { const f = a.frente(); this.fogo = criarFogueira(P, c.pos.x + f.x * 1.3, c.pos.z + f.z * 1.3, c); } } } else { a.mover(0, 0, 0, dt, { animar: false }); c.curar(.55 * (1 + nivel01(c.hab, 'medicina')) * dt); if (!this.destino) this.acampou = false; if (!this.acampou) this.destino = { x: c.pos.x, z: c.pos.z }; } this.fogo?.atualizar(dt); break;
      case 'fugir': { if (this.alvo?.vivo && this.t - (this.tRota || 0) > 3) { this.tRota = this.t; if (dist(this.alvo.pos, c.pos) < 18) this.destino = this.longeDe(this.alvo.pos, 35); } if (this.t < .1) this.tRota = 0; if (!this.destino || anda(this.destino, 5.1, 2)) this.destino = this.longeDe(this.alvo?.pos || c.pos, 35); const al = this.alvo; if (al?.golpe && !al.golpe.feito && dist(al.pos, c.pos) < 3 && this.r.chance(dt * 4)) this.golpes.esquivar(c, a.frente()); break; }
      case 'hesitar': { const v = this.alvo; if (!v?.vivo) return this.muda('patrulhar'); a.rot = girarPara(a.rot, rumo(c.pos, v.pos), 9, dt); a.mover(0, 0, 0, dt); if (dist(v.pos, c.pos) < 3.2 && this.t > .8) return this.vontade(v) > .3 ? this.muda('lutar', { alvo: v }) : this.fugir(v); if (this.t > 2.4) { if (this.r.chance(.35 + P.entrevista.intimidacao * .45)) this.fugir(v); else this.muda('lutar', { alvo: v }); } break; }
      case 'cuidar': this.corpo.agir(dt, anda); break;
      case 'roubar': Jeitos.roubar(this, dt, anda); break;
      case 'buscar': { const j = P.jogador; if (!c.aliado) return this.muda('patrulhar'); anda({ x: j.pos.x, y: j.pos.y, z: j.pos.z }, 3.5, 4); break; }
      case 'acenar': if (!c.aliado) return this.muda('patrulhar'); this.comando.alianca.chegando(this, dt, anda); break;
      case 'render': this.comando.alianca.render(this, dt); break;
      case 'final': this.comando.alianca.roda(this, dt, anda); break;
      case 'virar': if (!c.aliado) return this.muda('patrulhar'); this.comando.alianca.virar(this, dt, anda); break;
      case 'saquear': {   // baú que ninguém abriu ainda
        const x = this.bau; if (!x || x.vazia || this.t > (this.estilo === 'sobrevivente' ? 130 : 75)) { if (x && !x.vazia) (this.semCaminho ||= new Set()).add(x); return this.muda('patrulhar'); } if (this.abre > 0) { this.abre -= dt; a.mover(0, 0, 0, dt); if (this.abre <= 0) { this.caixa = x; this.pegarCaixa(true); this.bau = null; this.muda('patrulhar'); } break; }
        if (anda(x.pos, this.estilo === 'sobrevivente' ? 3.3 : 2.6, 1.7)) { this.abre = 1.4 + this.r() * .8; a.tocar('PickUp', { vel: 1 }); } break;
      }
      case 'aliado': if (!c.aliado) return this.muda('patrulhar'); this.comando.alianca.acompanhar(this, dt, anda); break;
      case 'lutar': return this.lutar(dt, anda);
      default: this.muda('patrulhar');
    }
  }
  /** Sem ar: não corre nem ataca até recuperar metade do fôlego. É a hora de o jogador ir para cima. */
  cansaco() {
    const c = this.c; if (c.folego < 12) this.cansou = true; else if (c.folego > c.folegoMax * .55) this.cansou = false;
    if (this.cansou && ['lutar', 'fugir'].includes(this.estado) && dist(c.pos, this.partida.jogador.pos) < 20) this.fx.sinal(c, '💨', { tipo: 'medo', texto: 'Cansou', dur: .3 }); else if (this.corpo.pior < 38 && ['lutar', 'fugir', 'procurar'].includes(this.estado)) this.corpo.mostrar();
  }
  /** Um quadro de corrida, com o mesmo custo do jogador. false = está sem ar e só consegue andar. */
  correr(dt) { const c = this.c; if (this.cansou) return false; c.correndo = true; c.folego = Math.max(0, c.folego - (8.5 - 3.5 * nivel01(c.hab, 'folego')) * dt); return true; }
  /** Passo curto de luta, só se o chão deixar: o corpo vira para onde anda e, parado, encara `v`. */
  recuar(dx, dz, v, dt, encara = null) { const n = Math.hypot(dx, dz) || 1; dx /= n; dz /= n; if (v > 0 && !this.nav.livre(this.c.pos, Math.atan2(dx, dz), .9)) { const s = this.sorte > 0 ? 1 : -1;[dx, dz] = [dz * s, -dx * s]; if (!this.nav.livre(this.c.pos, Math.atan2(dx, dz), .9)) v = 0; } const a = this.c.ator; a.mover(dx, dz, v * this.mult, dt); if (!(v > 0) && encara) a.rot = girarPara(a.rot, rumo(this.c.pos, encara.pos), 10, dt); }
  /** Quanto a escada do farol pesa para este tributo: negativo = prefere ir lá em cima. */
  get subida() { return this._subida ??= 16 - 22 * this.p.agressividade - (this.c.ficha.nota || 5) * .7 + 9 * this.p.cautela + this.r.entre(-4, 4); }
  irAoTopo() { this.sobe = true; this.vezes = 0; this.sobeAte = this.jogo.tempo + 110; this.muda('coroa'); }
  /** Baú que este tributo quer. Quem foi escolhido para subir (`sobe`) só pensa nos raros do topo; os outros ficam no chão. */
  escolherCaixa() {
    const c = this.c, P = this.partida; if (this.caixa && !this.caixa.vazia && !(this.caixa.dono?.vivo && this.caixa.dono !== c)) return this.caixa; let m = null, md = 1e9;
    for (const x of P.mundo.caixas) { if (x.vazia || (x.dono?.vivo && x.dono !== c) || !!x.alto !== !!this.sobe || (!x.alto && x.usos > 1)) continue; const p = x.pos || x, d = dist(p, c.pos) + this.r() * 5; if (dist(p, P.mundo.coroa) < 22 && d < md) { md = d; m = x; } }
    if (!m && this.sobe) { this.sobe = false; return this.escolherCaixa(); } this.caixa = m; if (m) m.dono = c; return m;
  }
  correrCoroa(dt, anda) {
    const { c, partida: P } = this, a = c.ator; if (this.abre > 0) { this.abre -= dt; a.mover(0, 0, 0, dt); if (this.abre <= 0) this.pegarCaixa(); return; }
    if (this.vezes > (this.sobe ? 1 : this.p.agressividade > .6 ? 0 : 1) || (this.sobe ? this.jogo.tempo > this.sobeAte : this.t > 40)) { this.sobe = false; if (this.caixa?.dono === c) this.caixa.dono = null; this.caixa = null; const v = P.perto(c.pos, 15, (x) => !x.ehCriatura && this.hostil(x)).sort((x, y) => dist(x.pos, c.pos) - dist(y.pos, c.pos))[0]; if (v && this.p.agressividade > .4 && this.comando.banho && this.r.chance(.85)) { this.visto.set(v, this.jogo.tempo); return this.muda('lutar', { alvo: v }); } return this.muda('dispersar', { destino: this.comando.ponto(c.pos, 45, 120) }); }
    if (!this.escolherCaixa()) return void (this.vezes = 9);
    if (anda(this.caixa.pos || this.caixa, 5.2, 1.7)) { this.abre = 1.1 + this.r() * .8; a.tocar('PickUp', { vel: 1 }); }
  }
  /** tudo: fora da largada quem abre leva o que presta e a caixa fica vazia. */
  pegarCaixa(tudo = false) {
    const x = this.caixa, inv = this.partida.modulos.inventario, c = this.c; this.vezes = (this.vezes || 0) + 1; if (!x) return; x.usos = (x.usos || 0) + 1; x.dono = null; this.caixa = null; const n = tudo ? 9 : x.alto ? 3 : 2, l = inv?.saqueRival ? inv.saqueRival(x, n) : []; if (!x.vazia && (tudo || l.length < n || x.usos * n >= 2 + (x.qualidade || 1))) x.vazia = true; x.abrir?.(); for (const i of l) c.itens.push(i);
    const nota = (id) => { const d = ITENS[id]; return FORCA_ARMA(id) * (.7 + nivel01(c.hab, d.hab)); }; let arma = l.map((i) => i.id).filter((id) => ITENS[id]?.tipo === 'arma' && id !== 'escudo').sort((a, b) => nota(b) - nota(a))[0]; if (!arma && c.arma === 'punhos') arma = this.r.de(this.preferidas(x.qualidade || 1)); if (this.estilo === 'camper') { if (this.temArco) this.flechas += this.r.int(5, 10); else if (!ITENS[arma]?.distancia && this.r.chance(.8)) arma = this.r.chance(.65) ? 'arco' : 'besta'; } arma = arma && this.parecida(arma); if (arma && (this.estilo === 'camper' ? !!ITENS[arma].distancia || !this.temArco && nota(arma) > nota(c.arma) : nota(arma) > nota(c.arma))) this.armar(arma); if ((l.some((i) => i.id === 'escudo') || this.r.chance(.18)) && this.pronta(c.arma, true)) this.partida.modulos.combate.equipar(c, 'escudo'); this.sup = 100;
    if (this.sobe && !c.distante) { const v = this.partida.perto(c.pos, 8, (y) => !y.ehCriatura && this.hostil(y) && Math.abs(y.pos.y - c.pos.y) < 1.4)[0]; if (v && this.r.chance(.35 + .6 * this.p.agressividade)) { this.visto.set(v, this.jogo.tempo); this.muda('lutar', { alvo: v }); } else if (this.vezes > 1 || this.r.chance(.4)) this.vezes = 9; }   /* lá em cima ninguém quer dividir */
  }
  preferidas(q) { if (this.estilo === 'camper') return ['arco', 'besta', (this.c.hab.hastes || 1) > (this.c.hab.laminas || 1) ? 'lanca' : 'faca']; const p = { laminas: ['espada', 'faca'], hastes: ['lanca', 'bastao'], pontaria: ['arco', 'besta'], forca: ['machado', 'espadao'] }, l = Object.keys(p).sort((a, b) => (this.c.hab[b] || 1) - (this.c.hab[a] || 1)); return q >= 3 ? [p[l[0]][0], p[l[0]][1], p[l[1]][0]] : q === 2 ? [p[l[0]][0], p[l[1]][0], 'faca', 'lanca'] : ['faca', 'bastao', 'lanca']; }
  /** Armas que este tributo pode acabar usando, da mais provável à menos. */
  get cobicadas() { return [...new Set([...this.preferidas(3), ...this.preferidas(2), ...this.preferidas(1)])]; }
  /** As animações desta arma já existem? Fazê-las no meio do jogo trava a tela por uns 100 ms. */
  pronta(id, escudo = false) { return temClipes({ ...this.c.ator.p.config, rightWeapon: ITENS[id].modelo, leftWeapon: escudo ? 'shield' : null }); }
  /** A própria arma, se está pronta; senão a pronta mais parecida (mesmo tipo, mesma habilidade, força próxima). null se nenhuma. */
  parecida(id) { if (this.pronta(id)) return id; const d = ITENS[id], q = (x) => (ITENS[x].hab === d.hab ? 0 : .3) + Math.abs(FORCA_ARMA(x) - FORCA_ARMA(id)); return Object.keys(ITENS).filter((x) => ITENS[x].tipo === 'arma' && x !== 'escudo' && x !== 'punhos' && !ITENS[x].distancia === !d.distancia && this.pronta(x)).sort((a, b) => q(a) - q(b))[0] || (d.distancia ? this.cobicadas.find((x) => !ITENS[x].distancia && this.pronta(x)) : null) || null; }
  /** Troca de arma sem travar; o escudo vai junto só se o par estiver pronto. */
  empunhar(id) { const c = this.c, par = ['punhos', 'faca', 'espada'].includes(id) && c.querEscudo; if (id !== 'punhos' && !this.pronta(id, par)) { if (!par || !this.pronta(id)) return false; c.querEscudo = false; } return this.partida.modulos.combate.equipar(c, id); }
  armar(id) { id = this.parecida(id); if (!id) return false; if (ITENS[id].distancia) { this.reserva = this.r.chance(.6) && this.pronta('faca') ? 'faca' : this.cobicadas.find((x) => !ITENS[x].distancia && this.pronta(x)) || 'punhos'; this.flechas += this.estilo === 'camper' ? this.r.int(14, 22) : this.r.int(9, 16); this.temArco = id; } return this.empunhar(id); }
  lutar(dt, anda) {
    const { c, alvo: v, golpes: G, partida: P } = this, a = c.ator; if (!v?.vivo) { a.mover(0, 0, 0, dt); return this.muda('investigar', { destino: v ? { x: v.pos.x, y: v.pos.y, z: v.pos.z } : null }); } const d = dist(c.pos, v.pos), raioV = v.ator.raio || .3, ve = this.visto.has(v), h = nivel01(c.hab, 'agilidade');
    if (c.golpe) { a.mover(0, 0, 0, dt, { girar: false }); if (c.golpe.feito && this.combo > 0 && c.golpe.t > c.golpe.f.prep + c.golpe.f.recup * .6 && d < fichaGolpe(c).alcance + .6) { const p = 3 - this.combo; this.combo--; c.golpe = null; if (!G.iniciar(c, { alvo: v, passo: Math.min(2, p) })) this.combo = 0; } return; }
    if (this.joga > 0) { this.joga -= dt; a.mover(0, 0, 0, dt); return; } if (Estilos.abrir(this, v, d, dt, anda) || (ve && Jeitos.atear(this, v, d))) return;
    if (c.dadosArma.distancia) { if (this.flechas <= 0) { if (!this.empunhar(this.reserva)) this.empunhar('punhos'); return; } if (d > 3.4 || !ve) return this.lutarLonge(dt, anda, d, ve); if (this.reserva !== 'punhos' && d < 2.6) { this.guardou = c.arma; if (!this.empunhar(this.reserva)) this.empunhar('punhos'); return; } }
    else if (this.guardou && d > 8 && this.flechas > 0) { this.empunhar(this.guardou); this.guardou = null; return; }
    const andar = this.nav.escada?.separados(c.pos, v.pos); if (andar && !c.dadosArma.distancia) { if (c.bloqueando) G.bloquear(c, false); return void anda(v.pos, 4.9, 1.1); }   /* um andar de diferença: vai pela escada */
    const alto = v.pos.y - c.pos.y; if (!c.dadosArma.distancia && alto > 1.1 && d < 3.4 && a.noChao) { const n = d || 1; if (P.escalada.comecar(c, (v.pos.x - c.pos.x) / n, (v.pos.z - c.pos.z) / n, { reto: .35, alcance: .45 })) return; }   /* a presa subiu numa pedra: sobe atrás */
    const f = fichaGolpe(c), alc = f.alcance + raioV; if (d > 12 || !ve) return void anda(v.pos, 4.9, 1.1);
    // reagir ao golpe que vem: uma decisão por golpe, com atraso humano
    const gv = v.golpe; if (gv && !gv.feito && gv !== this.leu && d < fichaGolpe(v, { cfg: v.ehCriatura ? gv.f : null }).alcance + 1 && Math.abs(dif(rumo(v.pos, c.pos), v.ator.rot)) < 1) { this.leu = gv; const p = .22 + .4 * h + .25 * nivel01(c.hab, 'hastes') * (c.escudo ? 1.5 : 1) + (c.ficha.nota || 5) * .018 + reflexo(this); this.reage = this.r.chance(Math.min(.92, p)) ? { t: this.r.entre(.06, .2) * (1.3 - h * .5), tipo: c.escudo || (c.arma !== 'punhos' && this.r.chance(this.estilo === 'lutador' ? .25 : .45)) ? 'bloqueio' : 'esquiva' } : null; }
    if (this.reage) { this.reage.t -= dt; if (this.reage.t <= 0) { const t = this.reage.tipo; this.reage = null; if (t === 'bloqueio' && c.folego > 15) { a.olharPara(v.pos); G.bloquear(c, true); this.tGuarda = this.r.entre(.5, .9); } else { const s = this.r.chance(.5) ? 1 : -1, u = rumo(v.pos, c.pos) + s * this.r.entre(.5, 1.5); G.esquivar(c, { x: Math.sin(u), z: Math.cos(u) }); this.tProx = Math.min(this.tProx, .35); return; } } }
    if (c.bloqueando) { this.tGuarda -= dt; a.rot = girarPara(a.rot, rumo(c.pos, v.pos), 10, dt); a.mover(0, 0, 0, dt, { girar: false, animar: false }); if (this.tGuarda <= 0) { G.bloquear(c, false); this.tProx = Math.min(this.tProx, .25); } return; }
    const vez = this.comando.podeAtacar(c, v), cans = this.cansou || c.folego < f.custo * 1.2, ux = (v.pos.x - c.pos.x) / (d || 1), uz = (v.pos.z - c.pos.z) / (d || 1), s = this.sorte > 0 ? 1 : -1;
    if (this.tProx <= 0 && vez && !cans) {
      if (d <= alc * .93 && Math.abs(v.pos.y - c.pos.y) < 1.5) { const troco = c.contra > 0 && v.ehJogador, forte = !troco && this.r.chance(.14 + .14 * this.p.agressividade + (v.bloqueando ? .35 : 0)); if (G.iniciar(c, { alvo: v, forte })) { this.combo = forte || troco ? 0 : this.r.chance(.25 + .45 * this.p.agressividade) ? this.r.int(1, 2) : 0; this.tProx = this.r.entre(.55, 1.5) * (1.45 - .6 * this.p.agressividade) * (v.ehJogador ? 1.05 : .8) / velDe(c); } }
      else if ((this.tDesvio = Math.max(0, (this.tDesvio || 0) - dt)) === 0 && this.nav.livre(c.pos, rumo(c.pos, v.pos), Math.min(1.2, d))) a.mover(ux, uz, (d > 4 && this.correr(dt) ? 4.6 : 3) * this.mult, dt); else { this.tDesvio ||= .6; anda(v.pos, 3.6, .9); }   /* barrado: segue o desvio um pouco, sem trocar de rumo a cada quadro */
    } else { const ideal = vez ? alc + .5 : 4.2, e = d - ideal; /* esperando a vez: fica de frente; só anda para corrigir a distância ou trocar de lado, e aí vira o corpo */
      if (this.ajusta ? e * this.ajusta < .3 : Math.abs(e) > 1.7) this.ajusta = this.ajusta ? 0 : Math.sign(e);
      this.tLado = Math.max(0, (this.tLado || 0) - dt); if (!this.tLado && !vez && this.r.chance(dt * .3)) { this.tLado = .8; this.sorte = -this.sorte || .05; }
      if (this.ajusta) this.recuar(ux * this.ajusta, uz * this.ajusta, 2.8, dt, v); else this.recuar(uz * s, -ux * s, this.tLado > 0 ? 1.9 : 0, dt, v); }
  }
  lutarLonge(dt, anda, d, ve) {
    const { c, alvo: v, partida: P } = this, a = c.ator, C = P.modulos.combate, po = nivel01(c.hab, 'pontaria'); const cp = this.estilo === 'camper'; if (!ve || d > (cp ? 34 : 27) || (this.nav.escada?.separados(c.pos, v.pos) && !P.mundo.visaoLivre(c.pos, v.pos, 1.2))) { if (a.nomeAcao === 'Aim') a.soltar(); this.tMira = 0; this.avisoMira?.fim(); this.avisoMira = null; return void anda(v.pos, 4.2, this.nav.escada?.separados(c.pos, v.pos) ? 3 : 12); }
    const ux = (v.pos.x - c.pos.x) / d, uz = (v.pos.z - c.pos.z) / d, s = this.sorte > 0 ? 1 : -1;
    if (this.tMira > 0) { this.tMira -= dt; this.recuar(0, 0, 0, dt, v); if (this.tMira <= 0) { this.avisoMira = null; if (P.mundo.visaoLivre(c.pos, v.pos, 1.2)) { C.atirar(c, { alvo: v, erro: .075 * (1 - .75 * po) * (v.correndo || v.esquivando > 0 ? 1.7 : 1) }); this.flechas--; this.tProx = (c.dadosArma.cadencia + this.r.entre(.5, 1.8)) / velDe(c); if (this.r.chance(.35)) this.tLado = .9; } else { this.tProx = 1.2; this.tLado = 1.2; if (this.r.chance(.3)) this.sorte = -this.sorte || .05; } a.soltar(); } return; }
    this.tLado = Math.max(0, (this.tLado || 0) - dt);   /* sem linha de tiro: muda de lugar */
    if (this.tProx <= 0 && (v.ehJogador ? this.comando.podeAtacar(c, v) : true)) { this.tMira = c.arma === 'besta' ? 1 : 1.15 - .35 * po; a.tocar('Aim', { manter: true, vel: 1 }); if (v.ehJogador || v.aliado) this.avisoMira = this.fx.avisar(c, this.tMira, { faixa: { comp: Math.min(d, 9), larg: .22 } }); if (v.ehJogador) this.jogo.audio.nota(300, .5, { f2: 620, onda: 'triangle', vol: .08 }); return; }
    this.longe = d < (this.longe ? 9.5 : 7) * (cp ? 1.55 : 1); if (this.longe) this.recuar(-ux + uz * s * .5, -uz - ux * s * .5, 3.2, dt, v); else this.recuar(uz * s, -ux * s, this.tLado > 0 ? 2.4 : 0, dt, v);
  }
  pensarAliado() {
    const { c } = this, j = this.partida.jogador; if (this.estado === 'fugir' && this.t > 4) return this.muda('aliado'); if (this.estado === 'lutar') { if (!this.alvo?.vivo || dist(c.pos, j.pos) > 26) this.muda('aliado'); else if (c.vida < c.vidaMax * .32 && !this.decidiu) { this.decidiu = true; this.fugir(this.alvo); } return; }
    const v = this.vendo.filter((x) => this.hostil(x) && (x.alvo === j || x.alvo === c || x.alvo?.aliado || x === j.ultimoAtacante || x === this.partida.modulos.combate.travado || dist(x.pos, c.pos) < 6 || (j.golpe && dist(x.pos, j.pos) < 5))).sort((x, y) => dist(x.pos, c.pos) - dist(y.pos, c.pos))[0]; if (v && !this.falando && !(this.trama > 0 && this.trama < 14 && v.alvo !== c) && (!this.parado || v.alvo === c)) { this.decidiu = false; this.fx.sinal(c, '!', { tipo: 'amigo', texto: 'Cuidado!', dur: 1.2 }); this.muda('lutar', { alvo: v }); } else if (this.estado !== 'aliado' && this.estado !== 'virar') this.muda('aliado');
  }
  /** Quanto uma arma vale nas mãos deste tributo. */
  valor(id) { return FORCA_ARMA(id) * (.7 + nivel01(this.c.hab, ITENS[id].hab)); }
  /** Baú fechado que compensa buscar: o mais perto que ninguém está indo abrir e que o jogador não está abrindo. */
  acharBau(max) {
    const c = this.c, P = this.partida; let m = null, md = max; for (const x of P.mundo.caixas) { if (x.vazia || x.alto || this.semCaminho?.has(x)) continue; const d = dist(x.pos, c.pos) + (this.estilo === 'sobrevivente' && dist(x.pos, P.mundo.coroa) < 45 ? 70 : 0); if (d < md && dist(x.pos, P.jogador.pos) > 9 && !this.comando.rivais.some((o) => o !== c && o.vivo && o.ia.estado === 'saquear' && o.ia.bau === x)) { md = d; m = x; } } return m;
  }
  /** Quem patrulha resolve ir atrás de um baú. Sem arma boa, vai quase sempre. */
  querBau() { const c = this.c; if (c.aliado || this.comando.banho || this.partida.tributosVivos.length <= 3 || c.daCoroa || (this.comando.lider(c) || c) !== c || !this.r.chance(['sobrevivente', 'ladrao'].includes(this.estilo) ? .9 : this.valor(c.arma) < .9 ? .75 : .4)) return false; const x = this.acharBau(alcanceDeBau(this)); if (!x) return false; this.bau = x; this.abre = 0; this.muda('saquear', { destino: x.pos }); return true; }
  ferido(q, o) {
    const { c } = this, v = o.quem; if (!v || v === c || o.continuo) return; if (this.corpo.grave && !c.aliado && this.defende <= this.jogo.tempo && this.defende > this.jogo.tempo - 12) { this.visto.set(v, this.jogo.tempo); if (this.estado !== 'cuidar' || this.corpo.parou) this.corpo.cuidar(v); return; }   /* já se defendeu e está mal: só quer sair dali */ if (this.estado === 'render') { this.grato = false; return this.fugir(v); } if (v.ehJogador && !c.aliado) this.grato = false; this.rancor.add(v); if (!(this.defende > this.jogo.tempo - 12)) this.defende = this.jogo.tempo + 5; if (this.estilo === 'vingativo' && !c.aliado) Jeitos.odiar(this, v); this.visto.set(v, this.jogo.tempo); if (c.aliado && v.ehJogador) return; if (['lutar', 'fugir'].includes(this.estado) && this.alvo) { if (this.estado === 'lutar' && v !== this.alvo && this.r.chance(.5) && this.hostil(v)) this.muda('lutar', { alvo: v }); return; } this.tregua = 0; if (!this.hostil(v)) return; this.decidiu = false; if (this.vontade(v) > -.25) this.muda('lutar', { alvo: v }); else this.fugir(v);
  }
}
