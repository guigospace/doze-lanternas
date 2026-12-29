// jeitos.js — o que Ladrão, Vingativo, Traidor, Incendiário e Protetor fazem de diferente (as outras seis estão em estilos.js). Só preferências.
import { ITENS } from '../../dados/itens.js';
import { dif, dist, rumo } from './golpes.js';
const bolsa = (P) => { const inv = P.modulos.inventario; return inv?.espacos ? inv.espacos.filter((e) => e && !inv.equipado(e)) : []; };
export const Jeitos = {
  vontade(ia, v) {
    const { c } = ia; let w = ia.odio === v ? .75 : 0; switch (ia.estilo) {
      case 'ladrao': w -= v.vida < v.vidaMax * .35 ? 0 : .35; break;
      case 'traidor': w += v.vida < v.vidaMax * .5 ? .35 : -.15; break;
      case 'protetor': if (ia.parceiro?.vivo && dist(ia.parceiro.pos, c.pos) < 14) w += .15; break;
      case 'incendiario': w += .08;
    } return w;
  },
  /** Folga: o Ladrão vai atrás do que não é dele; o Incendiário queima quem está escondido. true = já escolheu. */
  folga(ia) {
    const { c, partida: P } = ia;
    if (ia.estilo === 'incendiario') { const v = P.tributosVivos.find((x) => ia.hostil(x) && dist(x.pos, c.pos) > 4 && dist(x.pos, c.pos) < 15 && (P.mundo.cobertura?.(x.pos) || 0) >= .5 && (!x.ehJogador || ia.susp > .3)); return !!v && this.atear(ia, v, dist(v.pos, c.pos)); }
    if (ia.estilo !== 'ladrao') return false; let m = null, md = 1e9; const ve = (pos, d, x) => { if (d < md) { md = d; m = { pos, ...x }; } };
    for (const g of P.modulos.presentes?.caindo || []) if (g.pousou && dist(g.pos, c.pos) < 120) ve(g.pos, dist(g.pos, c.pos) * .5, { furto() {} });   // chegar perto já basta: presentes.js entrega
    for (const x of ia.comando.rivais) if (!x.vivo && !x.saqueado && x.itens?.length && dist(x.pos, c.pos) < 70) ve(x.pos, dist(x.pos, c.pos), { furto: () => this.revirar(ia, x) });
    if (!m) return false; ia.colheita = m; ia.muda('procurar', { destino: { x: m.pos.x, z: m.pos.z } }); return true;
  },
  /** Corpo que ninguém revistou: leva a melhor parte. O jogador só acha o que sobrou. */
  revirar(ia, x) {
    if (x.saqueado) return; x.saqueado = true; const c = ia.c, leva = x.itens.splice(0, 3), arma = x.arma; c.itens.push(...leva); x.levaram = [x.levaram || [], leva.map((i) => i.id)].flat(); if (leva.some((i) => ITENS[i.id]?.tipo === 'cura')) ia.ataduras = Math.min(4, (ia.ataduras || 0) + 1);
    if (arma !== 'punhos' && ITENS[arma] && !ITENS[arma].distancia && !x.levaram.includes(arma) && ia.pronta(arma) && ia.valor(arma) > ia.valor(c.arma)) { ia.empunhar(arma); x.levaram.push(arma); }
  },
  // ---- Ladrão: roubar quem está vivo
  querRoubar(ia, v) { return ia.estilo === 'ladrao' && !ia.c.aliado && !v.ehCriatura && ia.odio !== v && ia.jogo.tempo > (ia.tRoubo || 0) && ia.partida.tributosVivos.length > 3 && !ia.partida.muralha && ia.c.vida > ia.c.vidaMax * .4 && v.alvo !== ia.c && (v.ehJogador ? bolsa(ia.partida).length > 1 : !!v.itens?.length); },
  roubar(ia, dt, anda) {
    const { c, alvo: v, jogo: J, partida: P } = ia; if (!v?.vivo || ia.t > 16 || !ia.hostil(v)) { ia.tRoubo = J.tempo + 25; return ia.muda('patrulhar'); } const d = dist(c.pos, v.pos), frente = v.ehJogador ? v.controle.cam.giro : v.ator.rot, olha = Math.abs(dif(rumo(v.pos, c.pos), frente)) < .8;
    ia.flagra = olha && d < 9 ? (ia.flagra || 0) + dt : 0; if (ia.flagra > (v.ehJogador ? .9 : .5)) { ia.flagra = 0; ia.tRoubo = J.tempo + 30; if (v.ehJogador) ia.fx.sinal(c, '!', { tipo: 'medo', texto: 'Foi visto', dur: 1.4 }); return ia.fugir(v); }
    c.agachado = d < 8; const g = v.ator.rot; if (d > 1.45) return void anda({ x: v.pos.x - Math.sin(g) * .9, y: v.pos.y, z: v.pos.z - Math.cos(g) * .9 }, d > 8 ? 4.4 : 3.5, .5);
    ia.tRoubo = J.tempo + 70; c.agachado = false; c.ator.tocar('PickUp', { vel: 1.8 });
    if (v.ehJogador) { const inv = P.modulos.inventario, e = ia.r.de(bolsa(P)); if (e) { const id = e.id, n = inv.remover(id, Math.min(e.n, ia.r.int(1, 3))); if (n) { c.itens.push({ id, n }); ia.levou = J.tempo + 9; J.audio.tocar('alarme', { vol: .6 }); J.ui.aviso(`${c.nome} roubou: ${ITENS[id].nome}${n > 1 ? ` ×${n}` : ''}. Vá atrás para recuperar`, 'ruim', 6); } } }
    else { const i = v.itens.splice(ia.r.int(0, v.itens.length - 1), 1)[0]; if (i) c.itens.push(i); v.ia.rancor.add(c); }
    ia.fugir(v);
  },
  // ---- Incendiário
  atear(ia, v, d) {
    const { c, partida: P } = ia, ch = P.modulos.combate.chamas; if (ia.estilo !== 'incendiario' || !ch || (c.aliado && !c.ficha.estudado) || ia.jogo.tempo < (ia.tFogo || 0) || d < 3.4 || d > 15 || c.golpe || c.bloqueando || c.nadando || P.mundo.aguaEm(v.pos.x, v.pos.z) > .1 || !ia.comando.podeAtacar(c, v)) return false;
    ia.tFogo = ia.jogo.tempo + ia.r.entre(9, 14); ia.joga = .55; c.ator.olharPara(v.pos); c.ator.tocar('PickUp', { vel: 2 }); const u = v.velMundo || v.ator.vel || { x: 0, z: 0 }; ch.jogar(c, { x: v.pos.x + (u.x || 0) * .35, y: v.pos.y, z: v.pos.z + (u.z || 0) * .35 }); return true;
  },
  // ---- Vingativo e Protetor
  /** Marca quem ele vai perseguir até o fim. */
  odiar(ia, v, motivo = '') {
    if (!v?.vivo || v.ehCriatura || v === ia.c || ia.odio?.vivo) return; ia.odio = v; ia.rancor.add(v); ia.tregua = ia.largou = 0; ia.grato = false; if (motivo) { ia.c.furioso = true; if (v.ehJogador) ia.jogo.ui.aviso(motivo, 'ruim', 6); }
  },
  /** Um segundo de vida. */
  passar(ia) {
    const { c, partida: P, jogo: J } = ia, j = P.jogador; if (ia.odio && !ia.odio.vivo) { ia.odio = null; c.furioso = false; } const perto = !c.distante && dist(c.pos, j.pos) < 30;
    if (ia.odio === j && perto && ia.visto.has(j) && Math.floor(ia.t) % 4 === 0) ia.fx.sinal(c, '💢', { tipo: 'raiva', texto: c.furioso ? 'Furioso' : 'Quer vingança', dur: 1.3 }); if (ia.levou > J.tempo && perto) ia.fx.sinal(c, '🧤', { tipo: 'alerta', texto: 'Roubou você', dur: 1.2 });
    const p = ia.estilo === 'protetor' && !c.aliado ? ia.parceiro : null; if (!p?.vivo || c.distante || J.tempo - (p.tempoAtaque ?? -99) > 3) return; const v = p.ultimoAtacante;
    if (v?.vivo && v !== ia.alvo && ia.hostil(v) && dist(v.pos, c.pos) < 40 && !ia.corpo.grave && c.vida > c.vidaMax * .2) { ia.visto.set(v, J.tempo); ia.paz = 0; if (perto) ia.fx.sinal(c, '🛡️', { tipo: 'raiva', texto: `Protegendo ${p.nome}`, dur: 2 }); ia.muda('lutar', { alvo: v }); }
  },
  /** Alguém morreu: quem perdeu o parceiro ou um companheiro quer vingança. */
  luto(rivais, morto, por) {
    if (!por || por.ehCriatura) return; for (const c of rivais) { if (!c.vivo || c.aliado || c === por) continue; const ia = c.ia, meu = ia.parceiro === morto, eu = por.ehJogador;
      if (ia.estilo === 'protetor' && meu) this.odiar(ia, por, eu ? `${c.nome} quer vingança pela morte de ${morto.nome}` : ' '); else if (ia.estilo === 'vingativo' && (meu || (c.bando && c.bando === morto.bando))) this.odiar(ia, por, eu ? `${c.nome} quer vingança pela morte de ${morto.nome}` : ' '); }
  },
  /** Traidor em grupo: a hora certa é com o companheiro fraco ou o fim perto. Devolve quem ele vai trair. */
  vitima(ia, grupo, vivos) { const c = ia.c; if (ia.estilo !== 'traidor') return null; const v = grupo.filter((x) => x !== c && dist(x.pos, c.pos) < 12).sort((a, b) => a.vida - b.vida)[0]; return v && c.vida > c.vidaMax * .5 && (v.vida < v.vidaMax * .5 || vivos <= 9) ? v : null; },
};
