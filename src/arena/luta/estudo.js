// estudo.js — para que serve estudar: reconhecer o rival de longe, bater melhor, a aposta no alvo e a ajuda de cada aliado estudado. E o contrário: quem estudou você.
import { ESTILOS } from '../../dados/estilos.js';
import { item } from '../../dados/itens.js';
import { DANO_ESTUDO, DANO_DELES, premioDaAposta, quemEstudou } from '../../dados/estudo.js';
import { dist } from './golpes.js';
const ACHA = ['fruta', 'raiz', 'erva', 'fibra', 'madeira', 'baga', 'pedra'], VE = 45;
/** Quanto o dano muda por conhecer o adversário, por fúria ou pela ajuda de um aliado Vingativo. */
export function vantagem(a, v, P) {
  let m = 1; if (a.ehJogador && v.ficha?.estudado && !v.ehCriatura) m *= DANO_ESTUDO; if (v.ehJogador && a.ficha?.estudouVoce) m *= DANO_DELES; if (a.furioso) m *= 1.3; if (a.aliado && a.ficha.estudado && a.ia?.estilo === 'vingativo' && v === P.jogador.ultimoAtacante) m *= 1.5; return m;
}
/** Protetor aliado por perto: fica com parte do golpe que era do jogador. Devolve o que sobra. */
export function dividir(q, a, P) {
  const p = P.modulos.tributos?.estudo?.tem('protetor', 4.5); if (!p || p.vida < p.vidaMax * .3) return q; p.ia.fx.sinal(p, '🛡️', { tipo: 'amigo', texto: 'Protegeu você', dur: 1.2 }); p.receberDano(q * .3, { quem: a, tipo: 'golpe' }); return q * .6;
}
export class Estudo {
  constructor(partida, comando) {
    Object.assign(this, { partida, K: comando, jogo: partida.jogo, r: partida.r, placas: new Map(), marcas: [], t: 0, tDica: 0, parado: 0, onde: null, conta: { itens: 0, lacos: 0, dicas: 0 } }); const e = this.e = this.jogo.estado, x = partida.parametros; quemEstudou(e); if (e.aposta) delete e.aposta.fim;   /* tentar de novo vale outra vez */
    if (import.meta.env?.DEV && x?.estudados) { const l = e.elenco.filter((t) => !t.ehJogador).slice(0, +x.estudados); for (const t of l) t.estudado = true; }   // ?estudados=23 (testes)
    partida.eventos.em('morte', (m) => this.morte(m)); partida.eventos.em('aliadoChegou', ({ com: c }) => { if (c.ficha.estudado) this.jogo.esperar(3).then(() => c.vivo && c.aliado && this.jogo.ui.aviso(`${ESTILOS[c.ia.estilo].icone} ${c.nome}: ${ESTILOS[c.ia.estilo].ajuda}`, 'bom', 7)); });
  }
  get alvo() { const id = this.e.aposta && !this.e.aposta.fim && this.e.aposta.id; return id ? this.K.rivais.find((c) => c.ficha.id === id && c.vivo && !c.aliado) || null : null; }
  /** Aliado estudado desse estilo que está com o jogador e a até `raio` dele. */
  tem(estilo, raio = 14) { const j = this.partida.jogador; return this.K.rivais.find((c) => c.vivo && c.aliado && c.ia.junto && c.ia.estilo === estilo && c.ficha.estudado && !(c.ia.trama > 0) && dist(c.pos, j.pos) < raio) || null; }
  morte({ quem, por }) {
    const a = this.e.aposta; if (!a || a.fim || quem.ficha?.id !== a.id || quem.aliado) return; const P = this.partida, ganhou = por === P.jogador || por?.aliado; a.fim = ganhou ? 'ganhou' : 'perdeu'; if (!P.jogador.vivo) return;
    if (!ganhou) { this.jogo.ui.aviso(`${quem.nome} era o seu alvo, mas você não chegou a tempo. Aposta perdida`, 'ruim', 6); P.eventos.emitir('publico', { acao: 'perdeuAposta' }); return; }
    const p = premioDaAposta(quem.ficha), inv = P.modulos.inventario; for (const [id, n] of p.itens) inv?.dar(id, n, { q: .8 }); this.jogo.audio.tocar('sucesso'); this.jogo.ui.aviso(`🎯 Você ganhou a aposta! Prêmio: ${p.itens.map(([id, n]) => item(id).nome + (n > 1 ? ` ×${n}` : '')).join(', ')}`, 'bom', 8);
  }
  atualizar(dt) {
    this.pintar(); if ((this.t -= dt) > 0) return; this.t = .3; const P = this.partida, j = P.jogador, M = P.mundo, camper = this.tem('camper'), alvo = this.alvo, l = this.marcas = []; if (!j.vivo || P.terminada) return this.limpar();
    const vistos = new Set(); for (const c of this.K.rivais) {
      if (!c.vivo || c.aliado) continue; const d = dist(c.pos, j.pos), ve = c.ficha.estudado && d < VE && !(c.agachado && (M.cobertura?.(c.pos) || 0) > .4) && (d < 6 || M.visaoLivre(j.pos, c.pos, 1.4)); if (c === alvo) l.push({ pos: c.pos, txt: '🎯', dist: d < 90 }); else if (ve) l.push({ pos: c.pos, txt: ESTILOS[c.ia.estilo].icone }); else if (camper && d < 70) l.push({ pos: c.pos, cor: '#ff9a5a' });
      if (!ve) continue; vistos.add(c); if (!c.dicaDita && d < 26 && this.jogo.tempo > this.tDica && c.ia.estado !== 'espera' && !this.K.banho) { c.dicaDita = true; this.conta.dicas++; this.tDica = this.jogo.tempo + 9; const E = ESTILOS[c.ia.estilo]; this.jogo.ui.aviso(`${E.icone} ${c.nome}, ${E.nome}. ${E.dica}`, '', 6); }
    }
    for (const c of vistos) if (!this.placas.has(c)) { const el = this.jogo.ui.el('div', { class: 'lu-sinal lu-estudo', pai: P.modulos.combate.fx.camada }); el.textContent = `${ESTILOS[c.ia.estilo].icone} ${c.nome}`; this.placas.set(c, { el, k: '' }); } for (const [c, x] of this.placas) { if (!vistos.has(c)) { x.el.remove(); this.placas.delete(c); } else { const k = c === alvo ? '🎯 ' : ''; if (x.k !== k) { x.k = k; x.el.textContent = `${k}${ESTILOS[c.ia.estilo].icone} ${c.nome}`; } } }
    this.ajudar(.3);
  }
  /** Cada quadro: a placa acompanha a cabeça e sai de baixo do sinal de luta. */
  pintar() { const fx = this.partida.modulos.combate.fx; for (const [c, x] of this.placas) { if (!c.vivo || c.aliado) { x.el.remove(); this.placas.delete(c); continue; } fx.por(x.el, fx.tela(c.pos.x, c.pos.y + c.ator.altura + .22, c.pos.z), fx.sinais.has(c) ? -46 : -2); } }
  limpar() { for (const x of this.placas.values()) x.el.remove(); this.placas.clear(); this.marcas = []; }
  /** O que os aliados estudados fazem de tempos em tempos. */
  ajudar(dt) {
    const P = this.partida, j = P.jogador, agora = this.jogo.tempo, inv = P.modulos.inventario, calmo = agora - (j.tempoAtaque ?? -99) > 12; if (this.onde && dist(this.onde, j.pos) < 1.5) this.parado += dt; else { this.parado = 0; this.onde = { x: j.pos.x, z: j.pos.z }; } if (this.K.banho || !inv) return;
    const dar = (c, id, n, fala) => { const s = inv.adicionar(id, n); if (s >= n) return; this.conta.itens++; c.ia.fx.sinal(c, item(id).icone, { tipo: 'amigo', texto: fala, dur: 3 }); this.jogo.ui.aviso(`${c.nome} deu a você: ${item(id).nome}${n - s > 1 ? ` ×${n - s}` : ''}`, 'bom', 4); }, vez = (c, k, s) => { c[k] ??= agora + s * .4; if (agora < c[k]) return false; c[k] = agora + s; return true; };
    const s = this.tem('sobrevivente', 12); if (s && calmo && vez(s, 'tDivide', 70)) dar(s, this.r.de(ACHA), this.r.int(1, 3), 'Achei isto. Fica com você.');
    const f = this.tem('ladrao', 12); if (f && calmo && agora >= (f.tDivide ??= agora + 20)) { const v = this.K.rivais.find((c) => c.vivo && !c.aliado && dist(c.pos, f.pos) < 40 && c.itens?.length); if (v) { f.tDivide = agora + 80; const i = v.itens.splice(this.r.int(0, v.itens.length - 1), 1)[0]; dar(f, i.id, i.n || 1, `Era de ${v.nome}. Agora é seu.`); } }
    const q = this.tem('cacador', 12), A = P.modulos.perigos?.armadilhas; if (q && A && this.parado > 5 && calmo && A.filter((t) => t.dono === q && dist(t.pos, j.pos) < 16).length < 3 && vez(q, 'tArma', 14)) { const a = this.r() * 6.283, d = this.r.entre(4, 6), p = { x: j.pos.x + Math.sin(a) * d, y: j.pos.y, z: j.pos.z + Math.cos(a) * d }; if (P.mundo.aguaEm(p.x, p.z) < .05) { const t = P.modulos.perigos.armar('laco', p, q, .7); t.vista = t.malha.visible = true; this.conta.lacos++; q.ia.fx.sinal(q, '🪤', { tipo: 'amigo', texto: 'Armei um laço ali.', dur: 3 }); } }
    const t = this.K.rivais.find((c) => c.vivo && c.aliado && c.ia.junto && c.ia.estilo === 'traidor' && c.ficha.estudado); if (t) for (const c of this.K.rivais) if (c.aliado && c.vivo && c.ia.trama > 0 && !c.ia.avisado_) { c.ia.avisado_ = true; this.jogo.ui.aviso(c === t ? `Você conhece o jeito de ${t.nome}: a traição está perto` : `${t.nome} avisou: ${c.nome} quer trair você`, 'ruim', 8); } else if (!c.ia.trama) c.ia.avisado_ = false;
  }
  sair() { this.limpar(); }
}
