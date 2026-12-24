// cerebro.js — a cabeça de um rival: percebe, decide (personalidade, habilidades, medo, ritmo da edição) e age.
import { nivel01 } from '../../dados/habilidades.js';
import { PERSONALIDADES } from '../../dados/tributos.js';
import { ITENS } from '../../dados/itens.js';
import { girarPara, limitar } from '../../core/util.js';
import { Necessidades } from './necessidades.js';
import { dif, dist, rumo, fichaGolpe } from './golpes.js';
import { criarFogueira } from './fogueira.js';
const FORCA_ARMA = (a) => a === 'punhos' ? .5 : { faca: .8, bastao: .9, espada: 1.15, lanca: 1.2, arco: 1.15, besta: 1.25, espadao: 1.3, machado: 1.35 }[a] || 1;
const FALAS = { hesita: ['Não chega perto!', 'Fica longe de mim.', 'Eu vi você na entrevista…'], foge: ['Para, por favor!', 'Me deixa em paz!', 'Socorro!'], ataca: ['Achei você!', 'Desculpa, é você ou eu.', 'Te peguei!'], tensao: ['Para aí! O que você quer?', 'Não chega mais perto.', 'Calma. Vem devagar.'] };
export class Cerebro {
  constructor(partida, c, comando) {
    Object.assign(this, { partida, c, comando, jogo: partida.jogo, r: partida.r, nav: comando.nav }); this.p = PERSONALIDADES[c.ficha.personalidade] || PERSONALIDADES.sobrevivente;
    this.estado = 'espera'; this.t = 0; this.alvo = null; this.destino = null; this.visto = new Map(); this.susp = 0; this.sup = 70 + this.r() * 30; this.tPensa = this.r() * .3; this.tProx = 0; this.tensao = 0; this.rancor = new Set(); this.jaHesitou = false; this.sorte = this.r.entre(-.12, .12); this.flechas = 0; this.reserva = 'punhos'; this.tMira = 0; this.seguir = true;
    this.corpo = new Necessidades(this); c.ia = this; c.ciente = (a) => (this.visto.get(a) || -9) > this.jogo.tempo - 4 && this.estado !== 'dormir';
  }
  get fx() { return this.partida.modulos.combate.fx; }
  get golpes() { return this.partida.modulos.combate.golpes; }
  get poder() { const c = this.c; return FORCA_ARMA(c.arma) * (.75 + .5 * nivel01(c.hab, c.dadosArma.hab) + (c.ficha.nota || 5) * .03) * (c.escudo ? 1.12 : 1) * (.35 + .65 * c.vida / c.vidaMax) * this.corpo.ritmo; }
  static poderDe(c) { return c.ia ? c.ia.poder : FORCA_ARMA(c.arma) * (.9 + .4 * nivel01(c.hab, c.dadosArma.hab)) * (.35 + .65 * c.vida / c.vidaMax); }
  muda(e, x = {}) {
    if (this.estado === e && !x.alvo && !x.destino) return; if (this.fogo && (e !== 'descansar' && e !== 'cuidar')) { this.fogo.apagar(); this.fogo = null; } this.golpes.bloquear(this.c, false); if (this.c.ator.nomeAcao === 'Aim' || this.c.ator.nomeAcao === 'Sit') this.c.ator.soltar(); this.tMira = 0; this.avisoMira?.fim(); this.avisoMira = null;
    this.estado = e; this.t = 0; if (x.alvo !== undefined) this.alvo = x.alvo; else if (e !== 'lutar' && e !== 'fugir' && e !== 'hesitar' && e !== 'tensao') this.alvo = null; this.c.alvo = this.alvo; if (x.destino) this.destino = x.destino; else if (e !== 'lutar') this.destino = x.destino || null; this.c.agachado = e === 'emboscar';
    this.c.ator.p.setExpression?.({ lutar: 'angry', fugir: 'surprised', hesitar: 'surprised', tensao: 'angry' }[e] || 'neutral');
  }
  falar(tipo, icone, classe, dur = 2) { this.fx.sinal(this.c, icone, { tipo: classe, texto: this.r.de(FALAS[tipo]), dur }); }
  hostil(b) { const a = this.c; if (b === a || !b.vivo || (a.bando && a.bando === b.bando)) return false; if (b.ehJogador) return !a.aliado && !(this.tregua > this.jogo.tempo); if (a.aliado && b.aliado) return false; return true; }
  /** Vista: distância, cone, mato, luz, furtividade. */
  perceber(dt) {
    const { c, partida: P } = this, M = P.mundo, noite = P.noite, clima = { nevoa: .55, neve: .75, areia: .5, chuva: .85 }[M.clima] || 1, base = (noite ? 17 : 36) * clima * (this.estado === 'descansar' ? .4 : 1) * (.9 + .35 * nivel01(c.hab, 'pontaria')); this.vendo = [];
    for (const v of P.atores) {
      if (v === c || !v.vivo) continue; const d = dist(c.pos, v.pos); if (d > 48) continue; if (v.ehCriatura && (d > 12 || !v.fera)) continue;
      let alc = base; if (v.agachado) alc *= .5; if (v.correndo) alc *= 1.25; alc *= 1 - .45 * nivel01(v.hab, 'furtividade'); const cob = M.cobertura?.(v.pos) || 0; alc *= 1 - (v.agachado ? .7 : .3) * cob; if (noite && P.fogos.some((f) => f.calor > 0 && dist(f.pos, v.pos) < 5)) alc = Math.max(alc, 38);
      const ang = Math.abs(dif(rumo(c.pos, v.pos), c.ator.rot)), perto = d < (v.agachado ? 1.3 : 3); if (d > alc || (ang > 1.2 && !perto) || !M.visaoLivre(c.pos, v.pos, 1.3)) continue;
      if (v.ehJogador && !c.aliado && !this.visto.has(v)) { this.susp += dt * (.5 + 2.6 * (1 - d / alc)); this.vendoJ = true; if (this.susp < 1) { if (d < 30) this.fx.sinal(c, '?', { dur: .5, texto: 'Desconfia' }); if (this.susp > .5) this.espia = { v, ate: this.jogo.tempo + .35 }; continue; } if (this.hostil(v) && d < 34) { this.fx.sinal(c, '!', { tipo: 'raiva', dur: 1.1 }); this.jogo.audio.nota(700, .12, { f2: 980, onda: 'triangle', vol: .13 }); } }
      this.visto.set(v, this.jogo.tempo); this.vendo.push(v);
    }
    if (!this.vendo.some((v) => v.ehJogador)) this.susp = Math.max(0, this.susp - dt * .35); for (const [v, t] of this.visto) if (this.jogo.tempo - t > 9 || !v.vivo) this.visto.delete(v);
  }
  ouvir({ pos, raio, quem }) {
    const c = this.c; if (quem?.ehJogador && (this.visto.has(quem) || this.largou > this.jogo.tempo)) return;   /* já sabe quem é: não fica rondando atrás dos passos */
    if (!c.vivo || quem === c || ['lutar', 'fugir', 'coroa', 'hesitar', 'aliado', 'tensao', 'espera', 'cuidar'].includes(this.estado) || (quem && !this.hostil(quem))) return; const d = dist(c.pos, pos); if (d > raio * (this.estado === 'descansar' ? .7 : 1)) return;
    if (this.estado === 'descansar' || this.estado === 'emboscar') { c.ator.rot = rumo(c.pos, pos); if (this.estado === 'emboscar' || d > raio * .5) return; }
    if (this.p.cautela > .7 && !this.r.chance(.4)) { this.muda('patrulhar', { destino: this.longeDe(pos, 30) }); return; } this.fx.sinal(c, '?', { dur: 1.4, texto: 'Ouviu algo' }); this.muda('investigar', { destino: { x: pos.x + this.r.entre(-2, 2), z: pos.z + this.r.entre(-2, 2) } });
  }
  /** Quanto quer brigar com v: > .2 ataca, < -.1 foge. */
  vontade(v) {
    const { c, p } = this, f = this.comando.fervor, razao = this.poder / Math.max(.2, Cerebro.poderDe(v)), aj = this.partida.atores.filter((a) => a.vivo && a !== c && a !== v && !a.ehCriatura && dist(a.pos, c.pos) < 14), nossos = aj.filter((a) => (c.bando && a.bando === c.bando) || (c.aliado && (a.aliado || a.ehJogador))).length, deles = aj.filter((a) => (v.bando && a.bando === v.bando) || (v.ehJogador && a.aliado)).length;
    let w = (p.agressividade - .42) * .9 + limitar(razao - 1, -.8, .8) * (.35 + p.cautela * .4) + (nossos - deles) * .22 + (f - 1) * .5 + this.sorte - p.cautela * .15; if (c.ficha.personalidade === 'oportunista' && v.vida < v.vidaMax * .6) w += .4; if (this.rancor.has(v)) w += .2; if (v.ehJogador) w -= this.partida.entrevista.intimidacao * (.2 + .4 * p.cautela); if (v.ehJogador && c.distrito === v.distrito) w -= .3 + this.jogo.estado.lacos.parceiro * .6; if (c.vida < c.vidaMax * .35) w -= .35 * (1 - (f > 1.6 ? .8 : 0)); const n = this.partida.tributosVivos.length; if (n <= 4) w += n <= 2 ? 1.4 : .35; return w;
  }
  /** Sai de perto da muralha e dos perigos dos Arquitetos. Quem é cauteloso reage já no aviso. */
  escaparPerigo() {
    const P = this.partida, c = this.c, g = P.modulos.perigos?.emPerigo?.(c.pos, 2); if (!g || c.preso > 0) return false;
    if (g.dentro) { const a = Math.atan2(c.pos.x - g.pos.x, c.pos.z - g.pos.z) + this.r.entre(-.4, .4), k = Math.max(6, g.raio * .55); this.muda('escapar', { destino: { x: g.pos.x + Math.sin(a) * k, z: g.pos.z + Math.cos(a) * k } }); return true; }
    if (g.fase === 'aviso' && this.avisado !== g) { this.avisado = g; this.ignora = !this.r.chance(.35 + .6 * this.p.cautela); } if (g.fase === 'aviso' && this.ignora) return false;
    const a = Math.atan2(c.pos.x - g.pos.x, c.pos.z - g.pos.z) || 0, k = g.raio + 9; this.muda('escapar', { destino: { x: g.pos.x + Math.sin(a) * k, z: g.pos.z + Math.cos(a) * k } }); return true;
  }
  /** Com a muralha acesa, nenhum destino fica do lado de fora dela. */
  dentroDaMuralha(d) { const w = this.partida.muralha; if (!w || !d) return d; const x = d.x - w.pos.x, z = d.z - w.pos.z, n = Math.hypot(x, z), m = Math.max(5, w.raio - 9); return n <= m ? d : { x: w.pos.x + x / n * m, z: w.pos.z + z / n * m }; }
  pensar(dt) {
    const { c, partida: P, comando: K, r } = this, E = this.estado; this.perceber(dt);
    if (E !== 'espera' && E !== 'escapar' && E !== 'coroa' && this.escaparPerigo()) return; if (E === 'escapar') { if (this.t > 6) this.muda(c.aliado ? 'aliado' : 'patrulhar'); return; }
    if (P.muralha && this.destino) this.destino = this.dentroDaMuralha(this.destino); if (E !== 'espera') this.corpo.passar(dt); if (E === 'espera' || E === 'coroa' && this.t < 1) return;
    if (this.atraido && this.jogo.tempo > this.atraido.fim) this.atraido = null;
    if (c.aliado) return this.pensarAliado();
    if (E === 'tensao' || E === 'hesitar') return;
    const ini = this.vendo.filter((v) => this.hostil(v)); let foco = null, m = 1e9; for (const v of ini) { const d = dist(c.pos, v.pos) * (v === this.alvo ? .6 : 1) * (v === c.ultimoAtacante ? .6 : 1); if (d < m) { m = d; foco = v; } }
    if (E === 'lutar') {
      const a = this.alvo;
      /* com frio, fome ou sede de verdade, larga a briga; quem acabou de apanhar ainda se defende um pouco */
      if (a?.vivo && this.corpo.grave && !(this.defende > this.jogo.tempo)) return this.corpo.cuidar(a);
      if (a?.vivo && a.ehJogador && this.cansouDeCacar(a, dt)) return; if (!a?.vivo || (!this.visto.has(a) && this.t > 5) || dist(c.pos, a.pos) > 42 || !this.hostil(a)) { this.muda(foco ? 'lutar' : 'investigar', foco ? { alvo: foco } : { destino: a ? { x: a.pos.x, y: a.pos.y, z: a.pos.z } : null }); return; }
      const lim = .16 + .22 * this.p.cautela; if (c.vida < c.vidaMax * lim && !this.decidiu) { this.decidiu = true; if (r.chance(limitar(.75 - (K.fervor - 1) * .35, .1, .9))) return this.fugir(a); }
      if (this.vontade(a) < -.45 && this.t > 2) return this.fugir(a); if (foco && foco !== a && m < dist(c.pos, a.pos) * .5 && this.cabeNoCerco(foco)) this.muda('lutar', { alvo: foco }); return;
    }
    if (E === 'fugir') { if ((this.t > 7 && !ini.length) || this.t > 16) this.muda('patrulhar'); else if (foco && m < 2.4 && this.t > 2.5 && c.folego < 12) this.muda('lutar', { alvo: foco }); return; }
    if (E === 'coroa') { if (foco && m < 6 && c.arma !== 'punhos') this.encarar(foco, m); return; }
    if (E === 'cuidar') return;
    if (foco && !(this.paz > this.jogo.tempo)) { if (foco.ehCriatura ? m < 9 : true) { if (this.encarar(foco, m)) return; } }
    if (E === 'patrulhar' || E === 'procurar' || E === 'investigar') { if (this.corpo.precisa) return this.corpo.cuidar(); if (this.sup < 30 && E !== 'procurar') return this.muda('procurar', { destino: this.fonte() }); }
    if (P.noite && !['descansar', 'vigiar'].includes(E) && this.noiteDe !== P.dia + (P.hora < 12 ? -1 : 0) && P.tributosVivos.length > 3) { this.noiteDe = P.dia + (P.hora < 12 ? -1 : 0); if (!(this.p.agressividade > .7 && r.chance(.45)) && !(c.bando && K.lider(c) !== c)) return this.muda('descansar', { destino: K.recanto(c) }); }
    if (E === 'descansar' && !this.fogo && this.corpo.calor < 42) return this.corpo.cuidar();
    if (E === 'descansar' && !P.noite && this.t > 14 && c.vida > c.vidaMax * .75) return this.muda('patrulhar');
  }
  /** No máximo dois rivais vêm para cima do jogador ao mesmo tempo (no fim da partida, sem limite). */
  cabeNoCerco(v) { if (!v.ehJogador || this.partida.tributosVivos.length <= 3) return true; return this.comando.rivais.filter((x) => x !== this.c && x.vivo && x.ia.alvo === v && x.ia.estado === 'lutar').length < 2; }
  /** Perseguição sem alcançar cansa a paciência: desiste e vai cuidar da vida. */
  cansouDeCacar(v, dt) {
    const d = dist(this.c.pos, v.pos); this.tCaca = d < 5 || this.c.dadosArma.distancia ? 0 : (this.tCaca || 0) + dt; if (this.tCaca < 9 + 9 * this.p.agressividade || this.partida.tributosVivos.length <= 3) return false;
    this.tCaca = 0; this.desiste(v); return true;
  }
  desiste(v) { this.largou = this.jogo.tempo + 30; this.tregua = Math.max(this.tregua || 0, this.jogo.tempo + 20); this.fx.sinal(this.c, '', { tipo: 'alerta', texto: 'Hoje não.', dur: 1.8 }); this.muda('patrulhar', { destino: this.longeDe(v.pos, 35) }); }
  /** Primeiro contato: hesitar (intimidação), conversar (aliança), brigar, fugir ou ignorar. */
  encarar(v, d) {
    const w = this.vontade(v), P = this.partida, c = this.c;
    if (v.ehCriatura) { if (w > -.2 || d < 4) this.muda('lutar', { alvo: v }); else this.fugir(v); return true; }
    if (v.ehJogador) {
      const A = this.comando.alianca; if (A.aceitaConversa(c) && d < 15 && !this.nav.escada?.separados(c.pos, v.pos)) { this.tensao = .15; this.falar('tensao', '✋', 'alerta', 3); this.muda('tensao', { alvo: v }); return true; }
      if (!this.jaHesitou && P.tributosVivos.length > 2 && d < 20 && w > -.1) { this.jaHesitou = true; if (this.r.chance(P.entrevista.intimidacao * (.35 + .6 * this.p.cautela) * 1.2)) { this.falar('hesita', '…', 'medo', 2.6); this.muda('hesitar', { alvo: v }); return true; } }
    }
    if (!this.cabeNoCerco(v) && d > 3) { this.desiste(v); return true; }
    if (w > .12 && (d < 26 || c.dadosArma.distancia)) { if (v.ehJogador && d < 22) this.falar('ataca', '!', 'raiva', 1.8); this.muda('lutar', { alvo: v }); return true; }
    if (w < -.12 && d < 18) { this.fugir(v); return true; } if (d < 7) { this.muda(w > -.05 ? 'lutar' : 'fugir', { alvo: v }); return true; }
    if (v.ehJogador && d < 24 && !c.bando) { this.largou = this.jogo.tempo + 30; this.tregua = Math.max(this.tregua || 0, this.jogo.tempo + 12); this.fx.sinal(c, '', { tipo: 'alerta', texto: 'Hoje não.', dur: 1.8 }); this.muda('patrulhar', { destino: this.longeDe(v.pos, 35) }); return true; }   /* na dúvida, vai embora em vez de seguir */
    return false;
  }
  fugir(v) { if (v && !v.ehCriatura && this.partida.tributosVivos.length <= 2) return this.muda('lutar', { alvo: v }); if (v?.ehJogador && dist(this.c.pos, v.pos) < 20) this.falar('foge', '', 'medo', 1.8); this.decidiu = false; this.muda('fugir', { alvo: v }); this.destino = this.longeDe(v ? v.pos : this.c.pos, 45); }
  longeDe(p, d) { const c = this.c.pos, a = Math.atan2(c.x - p.x, c.z - p.z) + this.r.entre(-.6, .6), R = this.nav.R - 10; let x = c.x + Math.sin(a) * d, z = c.z + Math.cos(a) * d; const n = Math.hypot(x, z); if (n > R) { const g = Math.atan2(x, z) + (this.r() < .5 ? .7 : -.7); x = Math.sin(g) * R * .85; z = Math.cos(g) * R * .85; } return this.nav.secoPerto(x, z); }
  fonte() { let m = null, md = 1e9; for (const x of this.partida.mundo.recursos || []) if (x.cheio !== false && ['bagas', 'raiz', 'cogumelo', 'ninho'].includes(x.tipo)) { const d = dist(x.pos, this.c.pos) * (1 + this.r() * .8); if (d < md) { md = d; m = x; } } return m ? { x: m.pos.x, z: m.pos.z } : this.comando.ponto(this.c.pos, 20, 60); }
  agir(dt) {
    const { c, partida: P, nav } = this, a = c.ator, ag = nivel01(c.hab, 'agilidade'); this.t += dt; this.tProx -= dt; c.correndo = false; let mult = 1 + .12 * ag; if (c.efeitos.lento > 0) mult *= .5; mult *= this.corpo.ritmo; this.mult = mult;
    if (c.preso > 0 || c.efeitos.atordoado > 0 || c.esquivando > 0) { a.mover(0, 0, 0, dt); return; } if (c.golpe && this.estado !== 'lutar') { a.mover(0, 0, 0, dt); return; }
    const anda = (d, v, tol) => { const corre = v > 3.6; if (corre && !this.correr(dt)) v = 2.4; this.passos = (this.passos || 0) + v * dt; if (this.passos > 5) { this.passos = 0; P.barulho(c.pos, (v > 3.6 ? 14 : 6) * (1 - .5 * nivel01(c.hab, 'furtividade')), c); } return nav.andar(c, d, v * mult, dt, { tol }); };
    // desconfiado: para e encara, em vez de seguir andando com o corpo torto
    if (this.espia?.ate > this.jogo.tempo && ['patrulhar', 'procurar', 'emboscar', 'vigiar'].includes(this.estado) && !(this.colhe > 0)) { a.mover(0, 0, 0, dt); a.rot = girarPara(a.rot, rumo(c.pos, this.espia.v.pos), 6, dt); return; }
    this.cansaco(); switch (this.estado) {
      case 'espera': a.mover(0, 0, 0, dt); break;
      case 'escapar': if (!this.destino || anda(this.destino, 5.1, 1.5)) this.muda(c.aliado ? 'aliado' : 'patrulhar'); break;
      case 'coroa': return this.correrCoroa(dt, anda);
      case 'dispersar': if (!this.destino || anda(this.destino, 5, 3)) this.muda('patrulhar'); if (this.t > 26) this.muda('patrulhar'); break;
      case 'patrulhar': { if (!this.destino) this.destino = this.comando.destinoDe(c); if (this.pausa > 0) { this.pausa -= dt; a.mover(0, 0, 0, dt); a.rot += Math.sin(this.t * .9) * dt * .8; if (this.pausa <= 0) { this.destino = null; if (this.r.chance(.16 + .3 * this.p.cautela * (c.ficha.personalidade === 'estrategista' ? 1.6 : 1)) && !c.bando) this.muda('emboscar', { destino: this.comando.esconderijo(c) }); } break; } const l = this.comando.lider(c); if (l && l !== c) { if (dist(l.pos, c.pos) > 3.5 + (this.sorte + .12) * 12) anda(l.pos, dist(l.pos, c.pos) > 10 ? 4.6 : 2.2, 2); else a.mover(0, 0, 0, dt); if (l.ia?.estado === 'lutar' && l.ia.alvo && this.estado !== 'lutar' && !this.corpo.grave && !(this.paz > this.jogo.tempo) && this.hostil(l.ia.alvo) && this.cabeNoCerco(l.ia.alvo)) this.muda('lutar', { alvo: l.ia.alvo }); break; } if (anda(this.destino, this.comando.fervor > 1.35 ? 3.4 : 2.1, 2.5)) this.pausa = this.r.entre(1.5, 5); break; }
      case 'investigar': if (!this.destino || anda(this.destino, 2.6, 1.6) || this.t > 14) { if (this.t > 2) { a.mover(0, 0, 0, dt); a.rot += dt * 1.6 * Math.sign(this.sorte || 1); this.olha = (this.olha || 0) + dt; if (this.olha > 2.4) { this.olha = 0; this.muda('patrulhar'); } } } break;
      case 'procurar': if (!this.destino) this.destino = this.fonte(); if (this.colhe > 0) { this.colhe -= dt; a.mover(0, 0, 0, dt); if (this.colhe <= 0) { this.sup = Math.min(100, this.sup + 45 + 30 * nivel01(c.hab, 'forrageio')); c.itens.push({ id: this.r.de(['baga', 'raiz', 'cogumelo', 'fruta']), n: this.r.int(1, 3) }); if (c.itens.length > 6) c.itens.shift(); c.curar(8); this.muda('patrulhar'); } } else if (anda(this.destino, 2.2, 1.3) || this.t > 60) { this.colhe = 2.4; a.tocar('Interact', { vel: .6 }); } break;
      case 'emboscar': if (this.destino && !this.pronto) { if (anda(this.destino, 2.2, 1) || this.t > 25) { this.pronto = true; this.t = 0; } } else { a.mover(0, 0, 0, dt, { animar: false }); a.laco('Agachado', .3); const v = this.vendo?.find((x) => this.hostil(x) && dist(x.pos, c.pos) < 7); if (v) { this.pronto = false; this.muda('lutar', { alvo: v }); this.tProx = 0; } } if (this.t > 38) { this.pronto = false; this.muda('patrulhar'); } break;
      case 'descansar': if (this.destino && !this.acampou) { if (anda(this.destino, 2.6, 1.5) || this.t > 30) { this.acampou = true; this.t = 0; a.mover(0, 0, 0, dt); a.tocar('Sit', { manter: true }); if (!this.fogo && (this.p.cautela < .72 || P.mundo.bioma?.frio > .6) && P.noite) { const f = a.frente(); this.fogo = criarFogueira(P, c.pos.x + f.x * 1.3, c.pos.z + f.z * 1.3, c); } } } else { a.mover(0, 0, 0, dt, { animar: false }); c.curar(.55 * (1 + nivel01(c.hab, 'medicina')) * dt); if (!this.destino) this.acampou = false; if (!this.acampou) this.destino = { x: c.pos.x, z: c.pos.z }; } this.fogo?.atualizar(dt); break;
      case 'fugir': { if (this.alvo?.vivo && this.t - (this.tRota || 0) > 3) { this.tRota = this.t; if (dist(this.alvo.pos, c.pos) < 18) this.destino = this.longeDe(this.alvo.pos, 35); } if (this.t < .1) this.tRota = 0; if (!this.destino || anda(this.destino, 5.1, 2)) this.destino = this.longeDe(this.alvo?.pos || c.pos, 35); const al = this.alvo; if (al?.golpe && !al.golpe.feito && dist(al.pos, c.pos) < 3 && this.r.chance(dt * 4)) this.golpes.esquivar(c, a.frente()); break; }
      case 'hesitar': { const v = this.alvo; if (!v?.vivo) return this.muda('patrulhar'); a.rot = girarPara(a.rot, rumo(c.pos, v.pos), 9, dt); a.mover(0, 0, 0, dt); if (dist(v.pos, c.pos) < 3.2 && this.t > .8) return this.vontade(v) > .3 ? this.muda('lutar', { alvo: v }) : this.fugir(v); if (this.t > 2.4) { if (this.r.chance(.35 + P.entrevista.intimidacao * .45)) this.fugir(v); else this.muda('lutar', { alvo: v }); } break; }
      case 'cuidar': this.corpo.agir(dt, anda); break;
      case 'tensao': this.comando.alianca.tensionar(this, dt); break;
      case 'aliado': this.comando.alianca.acompanhar(this, dt, anda); break;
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
  correrCoroa(dt, anda) {
    const { c, partida: P } = this, a = c.ator; if (this.abre > 0) { this.abre -= dt; a.mover(0, 0, 0, dt); if (this.abre <= 0) this.pegarCaixa(); return; }
    if (this.vezes > (this.p.agressividade > .6 ? 0 : 1) || this.t > 40) { const v = P.perto(c.pos, 15, (x) => !x.ehCriatura && this.hostil(x)).sort((x, y) => dist(x.pos, c.pos) - dist(y.pos, c.pos))[0]; if (v && this.p.agressividade > .4 && this.comando.banho && this.r.chance(.85)) { this.visto.set(v, this.jogo.tempo); return this.muda('lutar', { alvo: v }); } return this.muda('dispersar', { destino: this.comando.ponto(c.pos, 45, 120) }); }
    if (!this.caixa || this.caixa.vazia || this.caixa.dono && this.caixa.dono !== c && this.caixa.dono.vivo) { let m = null, md = 1e9; for (const x of P.mundo.caixas) { if (x.vazia || (x.dono?.vivo && x.dono !== c) || x.usos > 1) continue; const p = x.pos || x, d = dist(p, c.pos) + this.r() * 5 + (x.alto ? this.subida : 0);   /* as raras valem a subida só para quem tem coragem */ if (dist(p, P.mundo.coroa) < 22 && d < md) { md = d; m = x; } } this.caixa = m; if (m) m.dono = c; else return void (this.vezes = 9); }
    if (anda(this.caixa.pos || this.caixa, 5.2, 1.7)) { this.abre = 1.1 + this.r() * .8; a.tocar('Interact', { vel: 1 }); }
  }
  pegarCaixa() {
    const x = this.caixa, inv = this.partida.modulos.inventario, c = this.c; this.vezes = (this.vezes || 0) + 1; if (!x) return; x.usos = (x.usos || 0) + 1; x.dono = null; this.caixa = null; const l = inv?.saqueRival ? inv.saqueRival(x, 2) : []; for (const i of l) c.itens.push(i);
    const nota = (id) => { const d = ITENS[id]; return FORCA_ARMA(id) * (.7 + nivel01(c.hab, d.hab)); }; let arma = l.map((i) => i.id).filter((id) => ITENS[id]?.tipo === 'arma' && id !== 'escudo').sort((a, b) => nota(b) - nota(a))[0]; if (!arma && c.arma === 'punhos') arma = this.r.de(this.preferidas(x.qualidade || 1)); if (arma && nota(arma) > nota(c.arma)) this.armar(arma); if (l.some((i) => i.id === 'escudo') || this.r.chance(.18)) this.partida.modulos.combate.equipar(c, 'escudo'); this.sup = 100;
  }
  preferidas(q) { const p = { laminas: ['espada', 'faca'], hastes: ['lanca', 'bastao'], pontaria: ['arco', 'besta'], forca: ['machado', 'espadao'] }, l = Object.keys(p).sort((a, b) => (this.c.hab[b] || 1) - (this.c.hab[a] || 1)); return q >= 3 ? [p[l[0]][0], p[l[0]][1], p[l[1]][0]] : q === 2 ? [p[l[0]][0], p[l[1]][0], 'faca', 'lanca'] : ['faca', 'bastao', 'lanca']; }
  armar(id) { if (ITENS[id].distancia) { this.reserva = this.r.chance(.6) ? 'faca' : 'punhos'; this.flechas += this.r.int(9, 16); } this.partida.modulos.combate.equipar(this.c, id); }
  lutar(dt, anda) {
    const { c, alvo: v, golpes: G, partida: P } = this, a = c.ator; if (!v?.vivo) { a.mover(0, 0, 0, dt); return this.muda('investigar', { destino: v ? { x: v.pos.x, y: v.pos.y, z: v.pos.z } : null }); } const d = dist(c.pos, v.pos), raioV = v.ator.raio || .3, ve = this.visto.has(v), h = nivel01(c.hab, 'agilidade');
    if (c.golpe) { a.mover(0, 0, 0, dt, { girar: false }); if (c.golpe.feito && this.combo > 0 && c.golpe.t > c.golpe.f.prep + c.golpe.f.recup * .6 && d < fichaGolpe(c).alcance + .6) { const p = 3 - this.combo; this.combo--; c.golpe = null; if (!G.iniciar(c, { alvo: v, passo: Math.min(2, p) })) this.combo = 0; } return; }
    if (c.dadosArma.distancia) { if (this.flechas <= 0) { P.modulos.combate.equipar(c, this.reserva); return; } if (d > 3.4 || !ve) return this.lutarLonge(dt, anda, d, ve); if (this.reserva !== 'punhos' && d < 2.6) { this.guardou = c.arma; P.modulos.combate.equipar(c, this.reserva); return; } }
    else if (this.guardou && d > 8 && this.flechas > 0) { P.modulos.combate.equipar(c, this.guardou); this.guardou = null; return; }
    const andar = this.nav.escada?.separados(c.pos, v.pos); if (andar && !c.dadosArma.distancia) { if (c.bloqueando) G.bloquear(c, false); return void anda(v.pos, 4.9, 1.1); }   /* um andar de diferença: vai pela escada */
    const f = fichaGolpe(c), alc = f.alcance + raioV; if (d > 12 || !ve) return void anda(v.pos, 4.9, 1.1);
    // reagir ao golpe que vem: uma decisão por golpe, com atraso humano
    const gv = v.golpe; if (gv && !gv.feito && gv !== this.leu && d < fichaGolpe(v, { cfg: v.ehCriatura ? gv.f : null }).alcance + 1 && Math.abs(dif(rumo(v.pos, c.pos), v.ator.rot)) < 1) { this.leu = gv; const p = .22 + .4 * h + .25 * nivel01(c.hab, 'hastes') * (c.escudo ? 1.5 : 1) + (c.ficha.nota || 5) * .018; this.reage = this.r.chance(p) ? { t: this.r.entre(.06, .2) * (1.3 - h * .5), tipo: c.escudo || (c.arma !== 'punhos' && this.r.chance(.45)) ? 'bloqueio' : 'esquiva' } : null; }
    if (this.reage) { this.reage.t -= dt; if (this.reage.t <= 0) { const t = this.reage.tipo; this.reage = null; if (t === 'bloqueio' && c.folego > 15) { a.olharPara(v.pos); G.bloquear(c, true); this.tGuarda = this.r.entre(.5, .9); } else { const s = this.r.chance(.5) ? 1 : -1, u = rumo(v.pos, c.pos) + s * this.r.entre(.5, 1.5); G.esquivar(c, { x: Math.sin(u), z: Math.cos(u) }); this.tProx = Math.min(this.tProx, .35); return; } } }
    if (c.bloqueando) { this.tGuarda -= dt; a.rot = girarPara(a.rot, rumo(c.pos, v.pos), 10, dt); a.mover(0, 0, 0, dt, { girar: false, animar: false }); if (this.tGuarda <= 0) { G.bloquear(c, false); this.tProx = Math.min(this.tProx, .25); } return; }
    const vez = this.comando.podeAtacar(c, v), cans = this.cansou || c.folego < f.custo * 1.2, ux = (v.pos.x - c.pos.x) / (d || 1), uz = (v.pos.z - c.pos.z) / (d || 1), s = this.sorte > 0 ? 1 : -1;
    if (this.tProx <= 0 && vez && !cans) {
      if (d <= alc * .93 && Math.abs(v.pos.y - c.pos.y) < 1.5) { const forte = this.r.chance(.14 + .14 * this.p.agressividade + (v.bloqueando ? .35 : 0)); if (G.iniciar(c, { alvo: v, forte })) { this.combo = forte ? 0 : this.r.chance(.25 + .45 * this.p.agressividade) ? this.r.int(1, 2) : 0; this.tProx = this.r.entre(.55, 1.5) * (1.45 - .6 * this.p.agressividade) * (v.ehJogador ? 1.15 : .85); } }
      else if ((this.tDesvio = Math.max(0, (this.tDesvio || 0) - dt)) === 0 && this.nav.livre(c.pos, rumo(c.pos, v.pos), Math.min(1.2, d))) a.mover(ux, uz, (d > 4 && this.correr(dt) ? 4.6 : 3) * this.mult, dt); else { this.tDesvio ||= .6; anda(v.pos, 3.6, .9); }   /* barrado: segue o desvio um pouco, sem trocar de rumo a cada quadro */
    } else { const ideal = vez ? alc + .5 : 4.2, e = d - ideal; /* esperando a vez: fica de frente; só anda para corrigir a distância ou trocar de lado, e aí vira o corpo */
      if (this.ajusta ? e * this.ajusta < .3 : Math.abs(e) > 1.7) this.ajusta = this.ajusta ? 0 : Math.sign(e);
      this.tLado = Math.max(0, (this.tLado || 0) - dt); if (!this.tLado && !vez && this.r.chance(dt * .3)) { this.tLado = .8; this.sorte = -this.sorte || .05; }
      if (this.ajusta) this.recuar(ux * this.ajusta, uz * this.ajusta, 2.8, dt, v); else this.recuar(uz * s, -ux * s, this.tLado > 0 ? 1.9 : 0, dt, v); }
  }
  lutarLonge(dt, anda, d, ve) {
    const { c, alvo: v, partida: P } = this, a = c.ator, C = P.modulos.combate, po = nivel01(c.hab, 'pontaria'); if (!ve || d > 27 || (this.nav.escada?.separados(c.pos, v.pos) && !P.mundo.visaoLivre(c.pos, v.pos, 1.2))) { if (a.nomeAcao === 'Aim') a.soltar(); this.tMira = 0; this.avisoMira?.fim(); this.avisoMira = null; return void anda(v.pos, 4.2, this.nav.escada?.separados(c.pos, v.pos) ? 3 : 12); }
    const ux = (v.pos.x - c.pos.x) / d, uz = (v.pos.z - c.pos.z) / d, s = this.sorte > 0 ? 1 : -1;
    if (this.tMira > 0) { this.tMira -= dt; this.recuar(0, 0, 0, dt, v); if (this.tMira <= 0) { this.avisoMira = null; if (P.mundo.visaoLivre(c.pos, v.pos, 1.2)) { C.atirar(c, { alvo: v, erro: .075 * (1 - .75 * po) * (v.correndo || v.esquivando > 0 ? 1.7 : 1) }); this.flechas--; this.tProx = c.dadosArma.cadencia + this.r.entre(.5, 1.8); if (this.r.chance(.35)) this.tLado = .9; } else { this.tProx = 1.2; this.tLado = 1.2; if (this.r.chance(.3)) this.sorte = -this.sorte || .05; } a.soltar(); } return; }
    this.tLado = Math.max(0, (this.tLado || 0) - dt);   /* sem linha de tiro: muda de lugar */
    if (this.tProx <= 0 && (v.ehJogador ? this.comando.podeAtacar(c, v) : true)) { this.tMira = c.arma === 'besta' ? 1 : 1.15 - .35 * po; a.tocar('Aim', { manter: true, vel: 1 }); if (v.ehJogador || v.aliado) this.avisoMira = this.fx.avisar(c, this.tMira, { faixa: { comp: Math.min(d, 9), larg: .22 } }); if (v.ehJogador) this.jogo.audio.nota(300, .5, { f2: 620, onda: 'triangle', vol: .08 }); return; }
    this.longe = d < (this.longe ? 9.5 : 7); if (this.longe) this.recuar(-ux + uz * s * .5, -uz - ux * s * .5, 3.2, dt, v); else this.recuar(uz * s, -ux * s, this.tLado > 0 ? 2.4 : 0, dt, v);
  }
  pensarAliado() {
    const { c } = this, j = this.partida.jogador; if (this.estado === 'fugir' && this.t > 4) return this.muda('aliado'); if (this.estado === 'lutar') { if (!this.alvo?.vivo || dist(c.pos, j.pos) > 24) this.muda('aliado'); else if (c.vida < c.vidaMax * .22 && !this.decidiu) { this.decidiu = true; this.fugir(this.alvo); } return; }
    const v = this.vendo.filter((x) => this.hostil(x) && (x.alvo === j || x.alvo === c || x === j.ultimoAtacante || x === this.partida.modulos.combate.travado || dist(x.pos, c.pos) < 6 || (j.golpe && dist(x.pos, j.pos) < 5))).sort((x, y) => dist(x.pos, c.pos) - dist(y.pos, c.pos))[0]; if (v && !this.parado) { this.decidiu = false; this.fx.sinal(c, '!', { tipo: 'amigo', texto: 'Cuidado!', dur: 1.2 }); this.muda('lutar', { alvo: v }); } else if (this.estado !== 'aliado') this.muda('aliado');
  }
  ferido(q, o) {
    const { c } = this, v = o.quem; if (!v || v === c || o.continuo) return; if (this.corpo.grave && !c.aliado && this.defende <= this.jogo.tempo && this.defende > this.jogo.tempo - 12) { this.visto.set(v, this.jogo.tempo); if (this.estado !== 'cuidar' || this.corpo.parou) this.corpo.cuidar(v); return; }   /* já se defendeu e está mal: só quer sair dali */ this.rancor.add(v); if (!(this.defende > this.jogo.tempo - 12)) this.defende = this.jogo.tempo + 5; this.visto.set(v, this.jogo.tempo); if (c.aliado && v.ehJogador) return; if (['lutar', 'fugir'].includes(this.estado) && this.alvo) { if (this.estado === 'lutar' && v !== this.alvo && this.r.chance(.5) && this.hostil(v)) this.muda('lutar', { alvo: v }); return; } this.tregua = 0; if (!this.hostil(v)) return; this.decidiu = false; if (this.vontade(v) > -.25) this.muda('lutar', { alvo: v }); else this.fugir(v);
  }
}
