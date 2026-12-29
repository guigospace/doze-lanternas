// grupos.js — alianças entre rivais (estado.aliancas.grupos): andam e lutam juntos, se desfazem com mortes, brigas e o fim perto, e outras nascem entre quem sobrou.
import { aliancasDe, formarGrupos, propensao, seDetestam } from '../../dados/aliancas.js';
import { limitar } from '../../core/util.js';
import { dist } from './golpes.js';
import { Estilos } from './estilos.js';
import { Jeitos } from './jeitos.js';
const CADA = 40, FIM = 5;   // segundos entre checagens; com 5 vivos ninguém mais confia em ninguém
const COROA = 11, BASTA = 4, MAIOR = 4;   // vivos quando o Bando da Coroa se forma e quando se volta contra si mesmo; tamanho máximo de um grupo
export class Grupos {
  constructor(partida, comando) { Object.assign(this, { partida, K: comando, jogo: partida.jogo, r: partida.r, t: 0, tAviso: -99, n: 0, conta: { nasceram: 0, acabaram: 0, traicoes: 0 } }); this.A = aliancasDe(this.jogo.estado); if (!this.A.grupos.length) formarGrupos(this.jogo.estado); }
  /** Depois de criar os rivais: marca cada um com o grupo dele. */
  ligar(rivais) { this.rivais = rivais; for (const g of this.A.grupos) for (const c of this.de(g)) c.bando = g.id; this.parceiros(); }
  /** Cada Protetor anda com o parceiro de distrito, que vai na frente. Se o parceiro é o jogador, não o ataca antes do fim. */
  parceiros() {
    for (const c of this.rivais) c.ia.parceiro = [this.partida.jogador, ...this.rivais].find((x) => x !== c && x.distrito === c.distrito) || null;
    for (const c of this.rivais) { const p = c.ia.parceiro; if (c.ia.estilo !== 'protetor' || c.aliado || !p?.ia || p.aliado || c.bando && c.bando === p.bando) continue; const meu = this.A.grupos.find((x) => x.id === c.bando); if (meu) { meu.membros = meu.membros.filter((x) => x !== c.ficha.id); c.bando = null; if (this.de(meu).length < 2) this.desfazer(meu, { calado: true }); }
      const g = this.A.grupos.find((x) => x.id === p.bando); if (g) { g.membros.push(c.ficha.id); g.forca = Math.max(g.forca, 70); c.bando = g.id; } else { const n = { id: 'p' + this.n++, membros: [p.ficha.id, c.ficha.id], forca: 90, par: true }; this.A.grupos.push(n); p.bando = c.bando = n.id; } }
  }
  de(g) { return g.membros.map((id) => this.rivais.find((c) => c.ficha.id === id)).filter((c) => c?.vivo && !c.aliado); }
  lider(c) { const g = c.bando && this.A.grupos.find((x) => x.id === c.bando); return g ? this.de(g)[0] || null : null; }
  /** Avisos raros: só quando acontece perto, ou de vez em quando. */
  avisar(t, pos) { const agora = this.jogo.tempo, d = dist(pos, this.partida.jogador.pos); if (this.partida.fase !== 'jogo' || agora - this.tAviso < 100 || !(d < 45 || this.r.chance(.3))) return; this.tAviso = agora; this.jogo.ui.aviso(t, '', 4.5); }
  nascer(a, b) { if (a.bando || b.bando || a.aliado || b.aliado || !a.vivo || !b.vivo) return false; const g = { id: 'n' + this.n++, membros: [a.ficha.id, b.ficha.id], forca: this.r.int(30, 65) }; this.A.grupos.push(g); a.bando = b.bando = g.id; for (const c of [a, b]) { c.ia.rancor.delete(c === a ? b : a); if (['lutar', 'hesitar'].includes(c.ia.estado)) c.ia.muda('patrulhar'); } this.conta.nasceram++; this.avisar(`${a.nome} e ${b.nome} se aliaram`, a.pos); return true; }
  /** Carismático: traz mais um para o grupo dele, ou começa um. */
  chamar(c) {
    const g = c.bando && this.A.grupos.find((x) => x.id === c.bando); if (g && (g.coroa || this.de(g).length >= MAIOR)) return; const o = Estilos.quemChamar(c.ia, this.K, this.jogo.estado, 16); if (!o || !this.r.chance(.25 + propensao(o.ficha) * .6)) return;
    if (!g) return void this.nascer(c, o); g.membros.push(o.ficha.id); g.forca = limitar(g.forca + 15, 0, 100); o.bando = g.id; for (const x of this.de(g)) { x.ia.rancor.delete(o); o.ia.rancor.delete(x); } if (['lutar', 'hesitar'].includes(o.ia.estado)) o.ia.muda('patrulhar'); this.avisar(`${o.nome} entrou no grupo de ${c.nome}`, o.pos);
  }
  /** Bando da Coroa: com poucos vivos, os mais violentos se juntam, tomam o centro e caçam os mais fracos. */
  formarCoroa() {
    const violento = (c) => c.ia.p.agressividade + (c.ficha.nota || 5) * .04 + (c.abates || 0) * .12 + c.vida / c.vidaMax * .3 + (c.arma === 'punhos' ? -.4 : 0), l = this.rivais.filter((c) => c.vivo && !c.aliado && c.ia.estado !== 'render').sort((a, b) => violento(b) - violento(a)).slice(0, 3); this.feita = true; if (l.length < 3 || this.partida.tributosVivos.length < BASTA + 3) return;
    for (const c of l) { const g = this.A.grupos.find((x) => x.id === c.bando); if (g) { g.membros = g.membros.filter((x) => x !== c.ficha.id); if (this.de(g).length < 2) this.desfazer(g, { calado: true }); } }
    this.coroa = { id: 'coroa', coroa: true, membros: l.map((c) => c.ficha.id), forca: 100 }; this.A.grupos.push(this.coroa); for (const c of l) { c.bando = 'coroa'; c.daCoroa = true; if (c.duelo && l.includes(c.duelo.com)) c.duelo = null; for (const o of l) c.ia.rancor.delete(o); if (!['lutar', 'coroa'].includes(c.ia.estado) || l.includes(c.ia.alvo)) c.ia.muda('patrulhar', { destino: this.K.nav.secoPerto(this.r.entre(-9, 9), this.r.entre(-9, 9)) }); }
    const [a, b, c] = l.map((x) => x.nome); this.partida.anuncio = this.jogo.tempo + 12; this.jogo.ui.legenda(`${a}, ${b} e ${c} formaram o Bando da Coroa. Eles vão dominar o centro e caçar os mais fracos.`, 7); this.jogo.audio.tocar('alarme', { vol: .7 }); this.partida.eventos.emitir('bando', { membros: l });
  }
  /** Para onde o bando vai: ora guarda a Coroa, ora vai atrás de quem está pior. */
  rumoDaCoroa(c) {
    const P = this.partida, nav = this.K.nav, r = this.r, co = P.mundo.coroa, v = P.tributosVivos.filter((x) => x !== c && c.ia.hostil(x)); if (!v.length || r.chance(.4)) return nav.secoPerto(co.x + r.entre(-13, 13), co.z + r.entre(-13, 13));
    const forca = (x) => c.ia.constructor.poderDe(x) + dist(x.pos, c.pos) / 160, alvo = v.sort((x, y) => forca(x) - forca(y))[0]; if (alvo.ehJogador && this.jogo.tempo > (this.tMira || 0)) { this.tMira = this.jogo.tempo + 150; this.jogo.ui.aviso('O Bando da Coroa está vindo atrás de você', 'ruim', 6); }
    return nav.secoPerto(alvo.pos.x + r.entre(-6, 6), alvo.pos.z + r.entre(-6, 6));
  }
  /** traidor: quem ataca o outro na hora da separação. */
  desfazer(g, { traidor = null, vitima = null, calado = false } = {}) {
    const l = this.de(g); this.A.grupos.splice(this.A.grupos.indexOf(g), 1); for (const c of l) { c.bando = null; c.daCoroa = false; c.ia.paz = g.coroa ? 0 : this.jogo.tempo + 12; } this.conta.acabaram++; if (l.length < 2) return;
    const v = vitima || traidor && l.find((c) => c !== traidor && dist(c.pos, traidor.pos) < 12); if (v) { this.conta.traicoes++; traidor.ia.paz = v.ia.paz = 0; v.ia.rancor.add(traidor); traidor.ia.visto.set(v, this.jogo.tempo); traidor.ia.muda('lutar', { alvo: v }); if (!calado) this.avisar(`${traidor.nome} traiu ${v.nome}`, v.pos); return; }
    for (const c of l.slice(1)) if (['patrulhar', 'investigar'].includes(c.ia.estado)) c.ia.muda('patrulhar', { destino: c.ia.longeDe(l[0].pos, 40) }); if (!calado) this.avisar(`A aliança de ${l[0].nome} e ${l[1].nome} acabou`, l[0].pos);
  }
  morte(c) { const n = this.partida.tributosVivos.length; c.daCoroa = false; for (const g of [...this.A.grupos]) { if (g.membros.includes(c.ficha.id)) { g.membros = g.membros.filter((x) => x !== c.ficha.id); g.forca -= 15; } if (this.de(g).length < 2) this.desfazer(g, { calado: true }); else if (g.coroa) { if (n <= BASTA) { this.coroa = null; this.jogo.ui.legenda('O Bando da Coroa se desfez. Agora é cada um por si.', 6); this.desfazer(g, { calado: true, traidor: this.r.de(this.de(g)) }); } } else if (n <= (g.par ? 3 : FIM)) this.desfazer(g); else if (n <= 8) g.forca -= 12; } }
  /** Uma vez por segundo. */
  segundo() {
    const vivos = this.partida.tributosVivos.length; if (!this.feita && !this.K.banho && vivos <= COROA && vivos > BASTA + 2 && !this.partida.muralha && this.jogo.tempo > (this.partida.anuncio || 0)) this.formarCoroa();
    if (this.t % 4 === 0) { const j = this.partida.jogador.pos; for (const c of this.rivais) if (c.vivo && c.daCoroa && !c.distante && dist(c.pos, j) < 34 && c.ia.estado !== 'emboscar') c.ia.fx.sinal(c, '👑', { tipo: 'raiva', texto: 'Bando da Coroa', dur: 1.4 }); }
    if (this.t % 6 === 0 && !this.K.banho && vivos > FIM + 1) for (const c of this.rivais) if (c.vivo && !c.aliado && !c.duelo && c.ia.estilo === 'carismatico' && ['patrulhar', 'procurar', 'descansar'].includes(c.ia.estado) && (this.lider(c) || c) === c) this.chamar(c);
    if (this.t % 6 === 3 && !this.K.banho) for (const c of this.rivais) if (c.vivo && c.ia.estilo === 'traidor' && c.bando && !c.aliado && !c.daCoroa && !c.duelo) { const g = this.A.grupos.find((x) => x.id === c.bando), v = g && Jeitos.vitima(c.ia, this.de(g), vivos); if (v && this.r.chance(.4)) { this.desfazer(g, { traidor: c, vitima: v }); if (c.distante && v.distante && !v.duelo) { c.duelo = { com: v, t: 0 }; v.duelo = { com: c, t: 0 }; } } }
    if (++this.t < CADA) return; this.t = 0; const n = this.partida.tributosVivos.length, r = this.r;
    for (const g of [...this.A.grupos]) { if (g.coroa || g.par) continue; const l = this.de(g), leal = l.reduce((s, c) => s + c.ia.p.lealdade, 0) / (l.length || 1); g.forca = limitar(g.forca + r.entre(-9, 5) + leal * 4 - (n <= 9 ? 9 : 0), 0, 100); if (!this.K.banho && (g.forca < 12 || r.chance((1 - leal) * .05))) this.desfazer(g, { traidor: r.chance(.55) ? l.sort((a, b) => a.ia.p.lealdade - b.ia.p.lealdade)[0] : null }); }
    if (this.K.banho || n <= 7 || this.A.grupos.length > 4 || !r.chance(.6)) return;
    const l = this.rivais.filter((c) => c.vivo && !c.bando && !c.aliado && !c.duelo && !['lutar', 'fugir', 'render'].includes(c.ia.estado)); let m = null, mq = .42; for (let i = 0; i < l.length; i++) for (let k = i + 1; k < l.length; k++) { const d = dist(l[i].pos, l[k].pos); if (d > 55 || l[i].ia.rancor.has(l[k]) || l[k].ia.rancor.has(l[i]) || seDetestam(this.jogo.estado, l[i].ficha.id, l[k].ficha.id)) continue; const q = (propensao(l[i].ficha) + propensao(l[k].ficha)) / 2 + (l[i].distrito === l[k].distrito ? .25 : 0) - d / 300; if (q > mq) { mq = q; m = [l[i], l[k]]; } } if (m) this.nascer(...m);
  }
}
