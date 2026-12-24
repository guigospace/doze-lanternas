// partida.js — o estado vivo da arena, compartilhado por todos os módulos (combate, tributos, sobrevivência…).
import { Eventos, sorteador, limitar } from '../core/util.js';
import { nivel01 } from '../dados/habilidades.js';
import { ITENS } from '../dados/itens.js';
export const DURACAO_DIA = 420;   // segundos reais por dia de jogo
/** Quem luta: jogador, tributo ou criatura. */
export class Combatente {
  constructor(partida, { ator, ficha, ehJogador = false, ehCriatura = false, vidaMax = null, arma = 'punhos' }) {
    this.partida = partida; this.ator = ator; this.ficha = ficha; this.ehJogador = ehJogador; this.ehCriatura = ehCriatura;
    this.nome = ficha.nome; this.distrito = ficha.distrito ?? 0; this.hab = ficha.habilidades || {};
    this.vidaMax = vidaMax ?? 100 + nivel01(this.hab, 'tempera') * 30; this.vida = this.vidaMax;
    this.folegoMax = 100 + nivel01(this.hab, 'folego') * 50; this.folego = this.folegoMax;
    this.vivo = true; this.arma = arma; this.invulneravel = 0; this.bloqueando = false; this.armadura = 0; this.preso = 0;
    this.efeitos = { sangrando: 0, veneno: 0, lento: 0, atordoado: 0 };   // segundos restantes
    this.aliado = false; this.escondido = false; this.ultimoAtacante = null;
  }
  get pos() { return this.ator.pos; }
  get dadosArma() { return ITENS[this.arma] || ITENS.punhos; }
  /**
   * Único caminho de dano. origem: { quem?: Combatente, tipo: 'golpe'|'flecha'|'perigo'|'fome'|'sede'|'frio'|'veneno'|'sangue'|'queda', dir?: {x,z}, empurrao?, texto? }
   * Devolve o dano aplicado (0 se esquivou). Emite 'dano' e, se morrer, 'morte'.
   */
  receberDano(q, origem = { tipo: 'perigo' }) {
    if (!this.vivo || q <= 0 || this.partida.terminada) return 0;
    const fisico = ['golpe', 'flecha', 'perigo'].includes(origem.tipo);
    if (fisico && this.invulneravel > 0) { this.partida.eventos.emitir('esquivou', { alvo: this, origem }); return 0; }
    if (fisico) q *= 1 - this.armadura;
    this.vida = Math.max(0, this.vida - q); if (origem.quem) { this.ultimoAtacante = origem.quem; this.tempoAtaque = this.partida.jogo.tempo; }
    if (origem.dir && origem.empurrao) this.ator.empurrar(origem.dir.x * origem.empurrao, origem.dir.z * origem.empurrao);
    this.partida.eventos.emitir('dano', { alvo: this, q, origem });
    if (this.vida <= 0) this.morrer(origem); return q;
  }
  curar(q) { if (this.vivo) this.vida = Math.min(this.vidaMax, this.vida + q); }
  gastarFolego(q) { if (this.folego < q * .5) return false; this.folego = Math.max(0, this.folego - q); this.semFolego = .9; return true; }
  morrer(origem) {
    if (!this.vivo) return; this.vivo = false; this.vida = 0; if (this.ficha.id && !this.ehCriatura) this.ficha.vivo = false;
    this.ator.soltar(); this.ator.tocar('Death', { manter: true, travaMov: true });
    this.partida.eventos.emitir('morte', { quem: this, por: origem?.quem || null, origem });
  }
  /** Relógios de efeito e fôlego; o módulo de combate chama uma vez por quadro para todos. */
  tique(dt) {
    if (!this.vivo) return; const e = this.efeitos;
    this.invulneravel = Math.max(0, this.invulneravel - dt); this.preso = Math.max(0, this.preso - dt);
    if (e.sangrando > 0) this.receberDano(1.6 * dt, { tipo: 'sangue', continuo: true, quem: this.ultimoAtacante });
    if (e.veneno > 0) this.receberDano(1.3 * (1 - nivel01(this.hab, 'tempera') * .6) * dt, { tipo: 'veneno', continuo: true });
    for (const k in e) e[k] = Math.max(0, e[k] - dt);
    this.semFolego = Math.max(0, (this.semFolego || 0) - dt); if (!this.semFolego && !this.correndo) this.folego = Math.min(this.folegoMax, this.folego + 24 * dt);
  }
}
export class Partida {
  constructor(jogo, mundo) {
    this.jogo = jogo; this.mundo = mundo; this.cena = mundo.cena; this.eventos = new Eventos(); this.r = sorteador(jogo.estado.semente + '-partida');
    this.atores = [];                 // todos os Combatentes, vivos ou não
    this.jogador = null;              // Combatente do jogador (o módulo de combate cria); jogador.controle = Jogador (core)
    this.interacoes = null; this.modulos = {};
    this.dia = 1; this.hora = 9;      // hora 0..24; a partida começa às 9h do dia 1
    this.fase = 'contagem';           // contagem → jogo → fim
    this.terminada = false; this.entrevista = jogo.estado.entrevista; this.mortosHoje = [];
    this.fogos = [];                  // fontes de calor/luz: { pos, raio, calor }
    const est = jogo.estado; est.mortes = []; est.aliancaParceiro = false;   // quem matou quem, na ordem: usado nas telas de fim
    this.eventos.em('morte', ({ quem, por, origem }) => {
      if (quem.ehCriatura) return; this.mortosHoje.push(quem); const a = por || (['sangue', 'veneno', 'queda'].includes(origem?.tipo) && jogo.tempo - (quem.tempoAtaque ?? -99) < 20 ? quem.ultimoAtacante : null), T = { fome: 'fome', sede: 'sede', frio: 'frio', veneno: 'envenenamento', sangue: 'perda de sangue', queda: 'queda' };
      est.mortes.push({ id: quem.ficha.id, nome: quem.ficha.nomeCompleto || quem.nome, distrito: quem.distrito, ehJogador: quem.ehJogador, dia: this.dia, por: a && a !== quem ? { nome: a.ehCriatura ? a.nome : a.ficha.nomeCompleto || a.nome, distrito: a.distrito, ehJogador: a.ehJogador, ehCriatura: a.ehCriatura } : null, causa: origem?.texto || T[origem?.tipo] || 'perigo criado pelos Arquitetos' });
    });
  }
  get noite() { return this.hora >= 19.5 || this.hora < 5.5; }
  get tributosVivos() { return this.atores.filter((a) => a.vivo && !a.ehCriatura); }
  /** Combatentes vivos a até `raio` de pos. */
  perto(pos, raio, filtro = () => true) { return this.atores.filter((a) => a.vivo && Math.hypot(a.pos.x - pos.x, a.pos.z - pos.z) <= raio && filtro(a)); }
  avancarRelogio(dt) {
    if (this.fase !== 'jogo') return; const h0 = this.hora, noite = this.noite;
    this.hora += dt * 24 / DURACAO_DIA; if (this.hora >= 24) { this.hora -= 24; this.dia++; }
    if (!noite && this.noite) this.eventos.emitir('anoiteceu', { dia: this.dia }); if (noite && !this.noite) this.eventos.emitir('amanheceu', { dia: this.dia });
    if (h0 < 20.5 && this.hora >= 20.5) this.eventos.emitir('salva', { mortos: this.mortosHoje.splice(0) });   // canhão da noite
  }
  /** Barulho que os outros ouvem (golpe, árvore caindo, passo). */
  barulho(pos, raio, quem = null) { this.eventos.emitir('barulho', { pos: { x: pos.x, y: pos.y, z: pos.z }, raio, quem }); }
}
export { limitar };
