// alianca.js — os aliados do jogador na arena: encontro, companhia, pedidos, socorro, traição e o acordo do fim. Quem é aliado vem de estado.aliancas (Sala de Exibição).
import './alianca.css';
import { ACORDOS, MAX_ALIADOS, aliancasDe, aliarAoJogador, barradoPor, chanceDeAlianca, desfazerComJogador, mudarForca, nomeForca, propensao } from '../../dados/aliancas.js';
import { ITENS } from '../../dados/itens.js';
import { falar } from '../../dados/falas.js';
import { genero } from '../../core/estado.js';
import { girarPara, limitar } from '../../core/util.js';
import { prepararClipes } from './clipes.js';
import { criarFogueira } from './fogueira.js';
import { dist, rumo } from './golpes.js';
import { acenar } from './aceno.js';
const PERTO = 8;   // metros: até aqui se ouve o que o aliado diz
const COMIDA = ['fruta', 'raiz', 'baga', 'cogumelo', 'racao', 'peixeAssado', 'carneAssada', 'ensopado'], ARMAS = ['faca', 'bastao', 'espada', 'lanca', 'espadao', 'machado', 'arco', 'besta'];
/** O que ele vai buscar sozinho, com a frase de quem avisa que já volta. */
const VAI = { sede: 'Vou beber água ali e já volto.', fome: 'Vou pegar alguma coisa para comer.', bau: 'Vi uma caixa. Vou dar uma olhada.', frio: 'Preciso me esquentar um pouco.', cura: 'Vou procurar uma erva para esse machucado.' };
/** O que um aliado pode pedir: ícone, itens que servem e jeitos de pedir. */
const PEDIDOS = {
  veneno: { icone: '🧪', nome: 'envenenado', fem: 'envenenada', itens: ['antidoto'], falas: ['Acho que é veneno. Você tem antídoto?', 'Eu tô com veneno no corpo. Preciso de um antídoto.'] },
  cura: { icone: '🩹', nome: 'ferido', fem: 'ferida', itens: ['atadura', 'unguento'], falas: ['Tá doendo muito. Você tem uma atadura?', 'Eu me machuquei feio. Tem alguma coisa pra curar?', 'Não para de doer. Tem atadura ou unguento aí?'] },
  sede: { icone: '💧', nome: 'com sede', itens: ['cantilLimpo', 'cantilSujo'], falas: ['Tô com muita sede. Você tem água?', 'Minha boca tá seca. Sobrou água no cantil?', 'Preciso beber alguma coisa logo.'] },
  fome: { icone: '🍖', nome: 'com fome', itens: COMIDA, falas: ['Tô com fome. Tem alguma coisa pra comer?', 'Não como nada faz tempo. Você tem comida?', 'Minha barriga tá roncando. Divide comigo?'] },
  frio: { icone: '🥶', nome: 'com frio', itens: ['tochaMao', 'capa'], falas: ['Tô congelando. Você tem uma tocha ou uma capa?', 'Que frio! Tem alguma coisa pra me esquentar?'] },
  arma: { icone: '🗡️', nome: 'sem arma', itens: ARMAS, falas: ['Eu tô sem arma. Tem alguma sobrando?', 'Só com as mãos eu não ajudo muito. Você tem outra arma?'] },
  flecha: { icone: '➶', nome: 'sem flechas', itens: ['flecha'], falas: ['Minhas flechas acabaram. Você tem algumas?', 'Sem flecha, esse arco não serve de nada. Tem alguma aí?'] },
};
const ICONE = { sede: '💧', fome: '🍖', bau: '📦', frio: '🔥', cura: '🌿' };
const LADOS = ['sul', 'sudeste', 'leste', 'nordeste', 'norte', 'noroeste', 'oeste', 'sudoeste'];
const lanternas = (f) => (f >= 75 ? 4 : f >= 45 ? 3 : f >= 20 ? 2 : 1);
export class Aliancas {
  constructor(partida, comando) {
    Object.assign(this, { partida, comando, jogo: partida.jogo, r: partida.r, fase: '', objetivo: null, passo: 0, tRisco: 0, tCasual: 40, linhas: new Map(), marcas: new Map() }); const est = this.jogo.estado, ev = partida.eventos, x = partida.parametros;
    this.A = aliancasDe(est).jogador; if (import.meta.env?.DEV && x?.aliados) { for (const t of est.elenco) if (!t.ehJogador && this.A.membros.length < +x.aliados) aliarAoJogador(est, t.id, +x.forca || undefined); if (x.acordo) this.A.acordo = x.acordo; }   // ?aliados=2&forca=50&acordo=batalha (testes)
    ev.em('anoiteceu', () => this.pesar(1.6)); ev.em('dano', (d) => this.dano(d)); ev.em('morte', (m) => this.morte(m));
    this.el = this.jogo.ui.el('div', { class: 'al-painel', role: 'status' });
  }
  get aliados() { return this.partida.atores.filter((a) => a.vivo && a.aliado); }
  get tregua() { return ['reuniao', 'contagem', 'tregua'].includes(this.fase); }
  parceiro(c) { return c.distrito === this.partida.jogador.distrito; }
  forca(c) { return this.A.forca[c.ficha.id] ?? 50; }
  perto(c) { const j = this.partida.jogador.pos; return dist(c.pos, j) < PERTO && Math.abs(c.pos.y - j.y) < 4; }
  /** Sinal sobre a cabeça: de longe só o ícone aparece, sem a fala. */
  balao(c, icone, o) { if (o.texto && !this.perto(c)) { if (!icone) return; o = { ...o, texto: '' }; } c.ia.fx.sinal(c, icone, o); }
  /** Fala do aliado. Só se ouve de perto: de longe fica guardada por 25 s (guardar) ou se perde, e o ícone aparece sozinho. */
  fala(c, cat, reserva, dur = 3.2, icone = '', tipo = 'amigo', guardar = false) { if (!this.perto(c)) { if (guardar) c.ia.porDizer = { a: [cat, reserva, dur, icone, tipo], ate: this.jogo.tempo + 25 }; if (icone) c.ia.fx.sinal(c, icone, { tipo, dur }); return ''; } const t = falar(this.jogo, cat, { nome: c.nome, jogador: this.partida.jogador.nome, distrito: c.distrito }, reserva); c.ia.fx.sinal(c, icone, { tipo, texto: t, dur }); c.ia.falou = this.jogo.tempo + dur; return t; }
  publico(acao) { this.partida.eventos.emitir('publico', { acao }); }
  onde(c) { const j = this.partida.jogador.pos; return LADOS[Math.round(((rumo(j, c.pos) + 6.283) % 6.283) / .785) % 8]; }
  /** Cada rival criado passa por aqui: quem fez aliança já entra como aliado. */
  entrar(c) {
    if (this.A.membros.includes(c.ficha.id)) { c.aliado = true; if (this.parceiro(c)) this.jogo.estado.aliancaParceiro = true; }
    const livre = () => c.vivo && !this.partida.ocupado && this.partida.fase === 'jogo' && !this.fase;
    this.partida.interacoes?.add({ pos: c.pos, raio: 3.7, texto: () => { if (!c.aliado) return `Falar com ${c.nome}`; const p = c.ia.pedido; return p ? `Ajudar ${c.nome} (${this.adj(c, p)})` : `Falar com ${c.nome}`; }, quando: () => livre() && (c.aliado ? c.ia.junto && !['lutar', 'fugir', 'acenar'].includes(c.ia.estado) && (!!c.ia.pedido || dist(c.pos, this.partida.jogador.pos) < 2.4) : c.ia.estado === 'render' && dist(c.pos, this.partida.jogador.pos) < 2.5), acao: () => (c.aliado ? this.conversa(c) : this.poupar(c)) });
  }
  adj(c, p) { return genero(c.ficha, PEDIDOS[p].nome, PEDIDOS[p].fem || PEDIDOS[p].nome); }
  /** Laço mais forte ou mais fraco, com um sinal claro para o jogador. */
  laco(c, q, quieto = false) { if (!c.aliado) return; const a = lanternas(this.forca(c)), f = mudarForca(this.jogo.estado, c.ficha.id, q), l = this.linhas.get(c); if (l) { l.el.classList.remove('sobe', 'desce'); void l.el.offsetWidth; l.el.classList.add(q > 0 ? 'sobe' : 'desce'); } if (!quieto || lanternas(f) !== a) c.ia.fx.numero({ x: c.pos.x, y: c.pos.y + 2, z: c.pos.z }, q > 0 ? '🏮 +' : '🏮 −', q > 0 ? 'som' : 'meu'); if (f <= 4) this.romper(c, 'fraca'); }
  // ---- acontecimentos
  dano({ alvo, q, origem }) {
    const j = this.partida.jogador, de = origem.quem, agora = this.jogo.tempo; if (!de || origem.continuo) return; if (alvo === j && de !== j) this.apanhei = agora;
    if (alvo.aliado && de !== j) { alvo.ia.apanhou = agora; alvo.ia.quemBate = de; }
    if (de === j && !alvo.aliado) for (const c of this.aliados) if (c.ia.perigo && (alvo === c.ia.quemBate || alvo.alvo === c)) c.ia.perigo.ajudou = true;
    if (de === j && alvo.aliado && alvo.vivo) { const ia = alvo.ia; ia.golpesMeus = agora - (ia.tMeu ?? -99) < 25 ? (ia.golpesMeus || 0) + 1 : 1; ia.tMeu = agora; if (ia.golpesMeus >= 3) return this.romper(alvo, 'agressao'); this.laco(alvo, -10); if (!alvo.aliado) return; this.balao(alvo, '!', { tipo: 'alerta', texto: ia.golpesMeus === 1 ? 'Ei! Sou eu!' : 'Para com isso!', dur: 2.4 }); if (ia.golpesMeus === 2) this.jogo.ui.aviso(`Mais um golpe e ${alvo.nome} vai lutar contra você`, 'ruim', 5); }
  }
  morte({ quem, por }) {
    if (quem.ehCriatura || !quem.ia) return; const j = this.partida.jogador, p = quem.ia.perigo;
    if (quem.aliado) {
      const viuEfugiu = p && !p.ajudou && !p.chegou && !p.ocupado && p.t > 7; if (viuEfugiu) this.publico('abandonouAliado'); this.jogo.ui.aviso(viuEfugiu ? `${quem.nome} morreu sem a sua ajuda` : `${quem.nome} lutava ao seu lado e morreu`, 'ruim', 6); quem.aliado = false; desfazerComJogador(this.jogo.estado, quem.ficha.id); this.partida.eventos.emitir('alianca', { com: quem, fim: true, motivo: 'morte' });
      for (const c of this.aliados) if (dist(c.pos, quem.pos) < 40) { if (viuEfugiu) this.laco(c, -10); if (c.aliado) this.fala(c, 'arena.aliado.luto', `Não… ${quem.nome}…`, 4); }
    } else if (por === j || por?.aliado) for (const c of this.aliados) if (c.ia.junto && dist(c.pos, j.pos) < 20 && dist(quem.pos, j.pos) < 25) this.laco(c, 4, true);
  }
  aliar(c) { if (c.aliado || !c.vivo || !aliarAoJogador(this.jogo.estado, c.ficha.id)) return false; c.aliado = c.ia.junto = true; if (this.parceiro(c)) this.jogo.estado.aliancaParceiro = true; c.bando = null; c.ia.parado = false; c.ia.tJunto = this.jogo.tempo; c.ia.rancor.delete(this.partida.jogador); c.ia.muda('aliado'); this.jogo.audio.tocar('sucesso'); this.jogo.ui.aviso(`${c.nome} agora luta ao seu lado`, 'bom', 5); this.partida.eventos.emitir('alianca', { com: c }); return true; }
  romper(c, motivo) {
    if (!c.aliado) return; const ia = c.ia, j = this.partida.jogador, J = this.jogo; Object.assign(ia, { junto: false, trama: 0, perigo: null, pedido: null, parado: false }); c.aliado = false; desfazerComJogador(J.estado, c.ficha.id); this.partida.eventos.emitir('alianca', { com: c, fim: true, motivo }); if (motivo === 'final' || !c.vivo) return;
    if (motivo === 'agressao' || motivo === 'traicao') {
      ia.rancor.add(j); ia.visto.set(j, J.tempo); ia.susp = 1; J.audio.tocar('alarme');
      if (motivo === 'traicao') { this.fala(c, 'arena.aliado.trai', 'Desculpa. Só um de nós pode vencer.', 3, '!', 'raiva'); J.ui.aviso(`${c.nome} traiu você!`, 'ruim', 6); }
      else { this.publico('traiuAliado'); this.balao(c, '!', { tipo: 'raiva', texto: 'Eu confiei em você!', dur: 3 }); J.ui.aviso(`${c.nome} agora é ${genero(c.ficha, 'seu inimigo', 'sua inimiga')}`, 'ruim', 6); for (const o of this.aliados) if (dist(o.pos, c.pos) < 30) this.laco(o, -18); }
      return ia.vontade(j) < -.35 ? ia.fugir(j) : ia.muda('lutar', { alvo: j });
    }
    ia.tregua = J.tempo + 40; ia.muda('dispersar', { destino: ia.longeDe(j.pos, 60) }); if (motivo === 'fraca') J.ui.aviso(`${c.nome} perdeu a confiança em você e foi embora`, 'ruim', 6); this.balao(c, '', { tipo: 'medo', texto: motivo === 'fraca' ? 'Eu me viro melhor sem você.' : 'Boa sorte, então.', dur: 4 });
  }
  /** Chance de tramar uma traição neste momento: laço fraco, pouca lealdade e fim perto. Laço forte quase nunca quebra. */
  risco(c) { const f = this.forca(c), n = this.partida.tributosVivos.length, k = f >= 75 ? .008 : f >= 45 ? .025 : f >= 20 ? .08 : .17; return k * (1.5 - c.ia.p.lealdade) * (c.ia.estilo === 'traidor' ? 1.8 : c.ia.estilo === 'protetor' ? .3 : 1) + (c.ia.estilo === 'traidor' && this.partida.jogador.vida < this.partida.jogador.vidaMax * .4 ? .1 : 0) + (n <= 7 ? (100 - f) * .0005 : 0) - (this.parceiro(c) ? this.jogo.estado.lacos.parceiro * .01 : 0); }
  pesar(mult = 1) { if (this.fase || this.comando.banho) return; for (const c of this.aliados) if (c.ia.junto && !c.ia.trama && !c.ia.perigo && this.jogo.tempo - (c.ia.tJunto || 0) > 80 && this.r.chance(limitar(this.risco(c) * mult, 0, .5))) { c.ia.trama = this.r.entre(28, 60); c.ia.sinais = 0; } }
  // ---- conversas
  /** Do que este aliado mais precisa agora (chave de PEDIDOS) ou null. */
  precisa(c) { const k = c.ia.corpo; return c.efeitos.veneno > 4 ? 'veneno' : c.vida < c.vidaMax * .5 ? 'cura' : k.sede < 42 ? 'sede' : k.calor < 42 ? 'frio' : c.ia.sup < 40 ? 'fome' : c.arma === 'punhos' && !c.ia.guardou ? 'arma' : c.dadosArma.distancia && c.ia.flechas < 3 ? 'flecha' : null; }
  tenho(p) { const inv = this.partida.modulos.inventario; return PEDIDOS[p].itens.filter((id) => inv?.contar(id)); }
  /** Tudo que dá para entregar, armas primeiro. A que está na mão também vale. */
  presentes() { const inv = this.partida.modulos.inventario, l = [...new Set([...ARMAS, 'flecha', ...PEDIDOS.cura.itens, 'antidoto', ...PEDIDOS.sede.itens, ...COMIDA, ...PEDIDOS.frio.itens])].filter((id) => inv?.contar(id)); return l.slice(0, 7); }
  rotulo(id) { const inv = this.partida.modulos.inventario; return ITENS[id].nome + (inv.arma === id && inv.contar(id) < 2 ? ' (está na sua mão)' : ''); }
  dar(c, p, id) {
    const inv = this.partida.modulos.inventario, ia = c.ia, d = ITENS[id], arma = d.tipo === 'arma', queria = !!p && PEDIDOS[p].itens.includes(id), n = arma ? inv.entregar(id) : inv.remover(id, id === 'flecha' ? 8 : ['fruta', 'baga', 'raiz', 'cogumelo'].includes(id) ? 2 : 1); if (!n) return false;
    if (d.tipo === 'comida') { ia.sup = 100; c.curar(10); } else if (d.tipo === 'agua') { ia.corpo.sede = 100; if (d.vira) inv.dar(d.vira); } else if (d.tipo === 'cura' && id !== 'antidoto') { c.curar(d.vida * 1.6); c.efeitos.sangrando = 0; } else if (id === 'antidoto') { c.efeitos.veneno = 0; c.curar(15); } else if (id === 'flecha') ia.flechas += n; else if (arma) this.empunhar(c, id); else { ia.corpo.calor = 100; ia.abrigado = true; }
    ia.pedido = null; ia.tPedido = 0; if (ia.trama) ia.trama = 0; this.jogo.audio.tocar('sucesso'); this.laco(c, queria ? 14 : 4); if (queria) this.publico('ajudouAliado'); this.fala(c, 'arena.aliado.presente', 'Obrigado. Eu não vou esquecer.', 4); this.jogo.ui.aviso(arma ? `${c.nome} agora usa ${ITENS[c.arma].nome.toLowerCase()}` : `${c.nome} confia mais em você`, 'bom', 4); return true;
  }
  /** O aliado passa a usar a arma recebida e devolve a antiga. As animações que faltarem são feitas aqui, durante a conversa. */
  empunhar(c, id) {
    const ia = c.ia, velha = ia.guardou || c.arma; ia.guardou = null; if (ITENS[id].distancia) { ia.reserva = velha !== 'punhos' && !ITENS[velha].distancia ? velha : 'punhos'; ia.flechas = Math.max(ia.flechas, 6); } else ia.reserva = 'punhos';
    if (!ia.pronta(id)) { c.ator.vestir({ rightWeapon: ITENS[id].modelo, leftWeapon: null }); prepararClipes(c.ator); } if (c.desgaste) c.desgaste[id] = 0; c.querEscudo = c.querEscudo && ia.pronta(id, true); this.partida.modulos.combate.equipar(c, id);
    if (velha !== 'punhos' && velha !== ia.reserva && velha !== id) { this.partida.modulos.inventario.dar(velha); this.jogo.ui.aviso(`${c.nome} deixou ${ITENS[velha].nome.toLowerCase()} com você`, '', 4); }
  }
  async conversa(c) {
    const ia = c.ia, J = this.jogo, p = ia.pedido || this.precisa(c), tem = p ? this.tenho(p).slice(0, 2) : [], outros = this.presentes().filter((id) => !tem.includes(id)), dados = { nome: c.nome, jogador: this.partida.jogador.nome, distrito: c.distrito }; c.ator.olharPara(this.partida.jogador.pos); ia.falando = true; let r;
    try { r = await J.ui.dialogo(c.nome, ia.trama > 0 && ia.trama < 25 ? this.r.de(['Hã? Não, nada. Eu tô bem.', 'O quê? Não, eu só tava pensando.', 'Nada, não. Continua andando.']) : p ? ia.textoPedido || this.r.de(PEDIDOS[p].falas) : falar(J, 'arena.aliado.oi', dados, 'Oi. O que foi?'), { ator: c.ator, escolhas: [...tem.map((id) => ({ texto: `Toma: ${this.rotulo(id)}`, valor: 'dar:' + id })), ...(outros.length ? [{ texto: tem.length ? 'Quero te dar outra coisa.' : 'Quero te dar uma coisa.', valor: 'mais' }] : []), ...(p && !tem.length ? [{ texto: 'Agora eu não tenho. Vou procurar.', valor: 'nada' }] : []), { texto: ia.parado ? 'Vem comigo.' : 'Espera aqui um pouco.', valor: 'fica' }, { texto: 'É melhor cada um ir para o seu lado.', valor: 'fim' }, ...(p && !tem.length ? [] : [{ texto: 'Nada. Vamos.', valor: 'nada' }])] });
      if (r === 'mais' && c.vivo && c.aliado) r = await J.ui.dialogo(c.nome, `O que é? ${c.arma === 'punhos' ? 'Eu tô sem arma.' : `Eu tô usando ${ITENS[c.arma].nome.toLowerCase()}.`}`, { ator: c.ator, escolhas: [...outros.map((id) => ({ texto: `${ITENS[id].icone} ${this.rotulo(id)}`, valor: 'dar:' + id })), { texto: 'Deixa pra lá.', valor: 'nada' }] }); } finally { ia.falando = false; }
    if (!c.vivo || !c.aliado) return; if (r?.startsWith?.('dar:')) this.dar(c, p, r.slice(4)); if (r === 'fica') { ia.parado = !ia.parado; this.balao(c, '', { tipo: 'amigo', texto: ia.parado ? 'Tá, eu espero aqui.' : 'Vamos.', dur: 2 }); } if (r === 'fim') this.romper(c, 'acordo');
  }
  /** Rival quase morto pede para viver: poupar sempre agrada; às vezes ele aceita vir junto. */
  podeRender(c) { const ia = c.ia; return !ia.rendeu && !c.bando && !this.fase && this.partida.tributosVivos.length > 3 && dist(c.pos, this.partida.jogador.pos) < 7 && this.r.chance(.3 + .5 * ia.p.cautela); }
  async poupar(c) {
    const ia = c.ia, vaga = this.aliados.length < MAX_ALIADOS && this.partida.tributosVivos.length > 5 && propensao(c.ficha) > .25; ia.falando = true; let r; try { r = await this.jogo.ui.dialogo(c.nome, 'Por favor, não me mata! Eu vou embora e você nunca mais me vê.', { ator: c.ator, expressao: 'surprised', escolhas: [{ texto: 'Vai embora. Eu não vou te atacar.', valor: 'vai' }, ...(vaga ? [{ texto: 'Vem comigo. A gente se ajuda.', valor: 'vem' }] : [])] }); } finally { ia.falando = false; } if (!c.vivo || ia.estado !== 'render') return; this.soltarRendido(c);
    if (r === 'vem') { const x = barradoPor(this.jogo.estado, c.ficha.id), contra = x && this.jogo.estado.elenco.find((t) => t.id === x); if (this.r.chance(chanceDeAlianca(this.jogo.estado, c.ficha, .3))) this.aliar(c); else this.balao(c, '', { tipo: 'medo', texto: contra ? `Com ${contra.nome} do seu lado? Não dá.` : 'Obrigado, mas eu prefiro ir só.', dur: 3 }); }
  }
  soltarRendido(c) { const ia = c.ia; ia.grato = true; ia.rancor.delete(this.partida.jogador); this.partida.eventos.emitir('poupou', { quem: c }); this.publico('poupou'); ia.muda('dispersar', { destino: ia.longeDe(this.partida.jogador.pos, 50) }); this.balao(c, '', { tipo: 'amigo', texto: falar(this.jogo, 'arena.rival.grato', { nome: c.nome, jogador: this.partida.jogador.nome }, 'Obrigado. Eu não vou esquecer isso.'), dur: 3 }); }
  render(ia, dt) { const { c } = ia, j = this.partida.jogador, a = c.ator; a.mover(0, 0, 0, dt, { animar: false }); a.laco('Agachado', .2); a.rot = girarPara(a.rot, rumo(c.pos, j.pos), 8, dt); if (!ia.falando) { this.balao(c, '🏳️', { tipo: 'medo', texto: ia.suplica ||= falar(this.jogo, 'arena.rival.suplica', { nome: c.nome }, 'Por favor, me deixa ir!'), dur: .3 }); if (ia.t > 9 || dist(c.pos, j.pos) > 14) this.soltarRendido(c); } }
  // ---- companhia
  /** Estado 'acenar': para, acena, fala e vem correndo. */
  chegando(ia, dt, anda) {
    const { c } = ia, j = this.partida.jogador, d = dist(c.pos, j.pos), a = c.ator; if (ia.t < 1.8 || ia.falando) { a.mover(0, 0, 0, dt, { animar: !a.acao }); a.rot = girarPara(a.rot, rumo(c.pos, j.pos), 9, dt); if (!ia.acenou) { ia.acenou = true; acenar(a); this.fala(c, 'arena.aliado.encontro', `${j.nome}! Sou eu!`, 3.4, '👋', 'amigo', true); if (d > 12) this.jogo.ui.aviso(`${c.nome} viu você e está vindo`, 'bom', 5); this.jogo.audio.nota(520, .16, { f2: 780, onda: 'triangle', vol: .14 }); } return; }
    if (d > 45) { ia.acenou = false; return ia.muda('buscar'); } if (d < 4.5 && Math.abs(c.pos.y - j.pos.y) < 2 || ia.t > 25) return this.juntar(c); anda(j.pos, 5, 3);
  }
  juntar(c) { const ia = c.ia; ia.junto = true; ia.tJunto = this.jogo.tempo; ia.muda('aliado'); this.jogo.audio.tocar('sucesso'); this.jogo.ui.aviso(`${c.nome} agora anda com você`, 'bom', 5); this.partida.eventos.emitir('aliadoChegou', { com: c }); }
  acompanhar(ia, dt, anda) {
    const { c } = ia, j = this.partida.jogador, d = dist(c.pos, j.pos) + Math.max(0, Math.abs(c.pos.y - j.pos.y) - 1.4) * 2, a = c.ator; if (ia.guardou) { if (ia.empunhar(ia.guardou)) ia.guardou = null; }   // acabou a briga: volta para o arco
    if (ia.trama > 0) {   // sinais antes da traição: fica para trás, calado, sem olhar para você
      ia.trama -= dt; if (ia.trama < 20 && d < 14 && (ia.sinais || 0) < (ia.trama < 9 ? 2 : 1)) { ia.sinais = (ia.sinais || 0) + 1; ia.falou = this.jogo.tempo + 4; this.balao(c, '…', { tipo: 'medo', texto: ia.sinais > 1 ? 'aperta a arma na mão' : 'evita olhar para você', dur: 4 }); }
      const costas = Math.abs(Math.atan2(Math.sin(rumo(j.pos, c.pos) - j.ator.rot), Math.cos(rumo(j.pos, c.pos) - j.ator.rot))); if (!this.fase && (ia.trama <= 0 || (ia.trama < 6 && d < 4 && costas > 1.8))) { ia.trama = 0; return this.romper(c, 'traicao'); }
    }
    if (ia.parado || ia.falando) { a.mover(0, 0, 0, dt); if (ia.falando) a.rot = girarPara(a.rot, rumo(c.pos, j.pos), 8, dt); else a.rot += Math.sin(ia.t * .7) * dt * .5; return; }
    const i = Math.max(0, this.aliados.indexOf(c)), s = [1.9, -1.9, 0][i % 3], q = (ia.trama > 0 && ia.trama < 20 ? 4.5 : 2.2) + (i === 2 ? 1.4 : 0), g = j.ator.rot, alvo = { x: j.pos.x - Math.sin(g) * q + Math.cos(g) * s, y: j.pos.y, z: j.pos.z - Math.cos(g) * q - Math.sin(g) * s };
    if (d > 60 && !this.comando.visivel(c)) { const p = this.comando.nav.secoPerto(alvo.x - Math.sin(j.controle.cam.giro) * 12, alvo.z - Math.cos(j.controle.cam.giro) * 12); c.pos.x = p.x; c.pos.z = p.z; c.pos.y = this.partida.mundo.chaoEm(p.x, p.z); c.nav = null; }
    if (d < 3.4 + (i === 2 ? 1 : 0)) { a.mover(0, 0, 0, dt); a.rot = girarPara(a.rot, j.ator.rot, 2, dt); } else anda(alvo, d > 7 ? 5.3 : d > 4.5 ? 3 : 2.2, .8); c.curar(.1 * dt);
  }
  // ---- a cada quarto de segundo
  atualizar(dt) {
    this.marcar(); if ((this.passo += dt) < .25) return; dt = this.passo; this.passo = 0; const P = this.partida, j = P.jogador, l = this.aliados, agora = this.jogo.tempo; if (!j.vivo || P.terminada) return this.painel([]);
    const v = P.tributosVivos; if (this.fase) this.andamento(dt, l); else if (v.length > 1 && l.length === v.length - 1) this.comecarFim(l);
    if (!this.fase) {
      for (const c of l) { const g = c.ia.porDizer; if (g && (agora > g.ate || this.perto(c))) { c.ia.porDizer = null; if (agora <= g.ate) this.fala(c, ...g.a); }
        if (!c.ia.junto) this.procurar(c, dt); else { this.pedir(c, dt); this.cuidarDeSi(c, dt); } if (c.aliado) this.socorro(c, dt); }
      if ((this.tRisco += dt) > 100) { this.tRisco = 0; this.pesar(); }
      if ((this.tCasual -= dt) < 0) { this.tCasual = this.r.entre(55, 100); const c = this.r.de(l.filter((x) => x.ia.junto && x.ia.estado === 'aliado' && !x.ia.trama && !x.ia.pedido && dist(x.pos, j.pos) < 9)); if (c && agora - (this.apanhei ?? -99) > 15) this.fala(c, 'arena.aliado.casual', 'Fica de olho. Tem gente por perto.', 4); }
    }
    this.painel(this.aliados);
  }
  /** Ainda separados: no banho cada um cuida de si (mas ajuda se estiver do lado); depois, quem vê acena, e quem não acha vai procurar. */
  procurar(c, dt) {
    const ia = c.ia, P = this.partida, j = P.jogador, K = this.comando, d = dist(c.pos, j.pos), livre = !K.banho || dist(j.pos, P.mundo.coroa) > 30, E = ia.estado; if (c.distante !== true && d < 13 && !['lutar', 'fugir', 'espera', 'escapar'].includes(E) && c.vida > c.vidaMax * .4) { const x = K.rivais.find((r) => r.vivo && !r.aliado && r.ia.alvo === j && r.ia.estado === 'lutar' && dist(r.pos, j.pos) < 7 && Math.abs(r.pos.y - c.pos.y) < 2); if (x) { ia.visto.set(x, this.jogo.tempo); this.balao(c, '!', { tipo: 'amigo', texto: 'Eu te ajudo!', dur: 2 }); return ia.muda('lutar', { alvo: x }); } }
    if (!livre || ['espera', 'lutar', 'fugir', 'acenar', 'coroa', 'escapar'].includes(E)) return; if (d < 26 && (d < 8 || P.mundo.visaoLivre(c.pos, j.pos, 1.3))) { ia.acenou = false; return ia.muda('acenar'); }
    ia.tBusca = (ia.tBusca || 0) + dt; if (ia.tBusca > 15 && E !== 'buscar' && (E !== 'cuidar' || ia.t > 20)) { ia.muda('buscar'); if (!ia.avisou) { ia.avisou = true; this.jogo.ui.aviso(`${c.nome} está procurando você. Vem do ${this.onde(c)}`, 'bom', 6); } }
  }
  // ---- autonomia: o aliado resolve sozinho o que puder e só pede o que não encontra
  /** O que ele faria agora por conta própria: { tipo, pos, … } ou null. Perto do caminho aproveita antes; longe só quando precisa mesmo. */
  tarefa(c) {
    const ia = c.ia, k = ia.corpo, P = this.partida, M = P.mundo, j = P.jogador, no = c.pos, livre = (x) => (ia.pulou || []).every((y) => dist(x, y) > 2), perto = (l, max, pos = (x) => x.pos) => { let m = null, md = max; for (const x of l) { const q = pos(x), d = dist(q, no); if (d < md && dist(q, j.pos) < 60 && livre(q)) { md = d; m = x; } } return m && { x: m, d: md }; };
    const recurso = (tipos, max) => perto((M.recursos || []).filter((x) => x.cheio !== false && tipos.includes(x.tipo)), max);
    const bau = (max) => perto(M.caixas.filter((x) => !x.vazia && !x.alto && x.pos.y - M.alturaEm(x.pos.x, x.pos.z) < 1.2 && !this.aliados.some((o) => o !== c && o.ia.tarefa?.caixa === x) && dist(x.pos, j.pos) > 3), max);
    if (k.calor < 55) { const f = perto(P.fogos.filter((x) => x.calor > 0), 35); return f ? { tipo: 'frio', pos: f.x.pos, tol: 2.2 } : { tipo: 'frio', pos: { x: no.x, z: no.z }, fogo: true }; }
    if (k.sede < 85) { const a = this.comando.agua(c), d = a ? dist(a, no) : 1e9; if (a && livre(a) && d < (k.sede < 60 ? 60 : 14)) return { tipo: 'sede', pos: a }; }
    if (ia.sup < 85) { const x = recurso(['bagas', 'raiz', 'cogumelo', 'ninho'], ia.sup < 60 ? 50 : 10); if (x) return { tipo: 'fome', pos: x.x.pos, rc: x.x }; }
    if (c.vida < c.vidaMax * .6) { const x = recurso(['erva'], 40); if (x) return { tipo: 'cura', pos: x.x.pos, rc: x.x }; }
    const falta = this.falta(c), b = bau(falta ? 60 : 18); return b ? { tipo: 'bau', pos: b.x.pos, caixa: b.x } : null;
  }
  /** Só uma caixa resolve: está sem arma, sem flecha, ou com sede, fome ou ferida que não deu para curar ali perto. */
  falta(c) { return !!this.precisa(c); }
  cuidarDeSi(c, dt) {
    const ia = c.ia, j = this.partida.jogador, agora = this.jogo.tempo; if (ia.estado !== 'aliado' || ia.trama || ia.parado || ia.falando || ia.perigo || this.partida.ocupado && ia.pedido) return;
    if ((ia.tTarefa = (ia.tTarefa ?? 6) - dt) > 0) return; ia.tTarefa = 3; if (agora - (this.apanhei ?? -99) < 10 || agora - (ia.apanhou ?? -99) < 10 || dist(c.pos, j.pos) > 30 || this.comando.banho) return;
    const t = this.tarefa(c); if (!t) return; ia.tarefa = t; ia.feito = 0; ia.pedido = null; ia.tPedido = 0; ia.muda('virar', { destino: t.pos }); if (dist(t.pos, c.pos) > 5 || t.fogo) this.fala(c, 'arena.aliado.vai.' + t.tipo, VAI[t.tipo], 3.2, ICONE[t.tipo]);
  }
  /** Estado 'virar': vai, resolve e volta para o lado do jogador. */
  virar(ia, dt, anda) {
    const { c } = ia, t = ia.tarefa, P = this.partida, j = P.jogador, a = c.ator, volta = (ok = true) => { ia.fogo?.apagar(); ia.fogo = null; ia.tarefa = null; ia.tTarefa = ok ? 5 : 12; if (a.nomeAcao === 'Sit') a.soltar(); if (!ok && t) (ia.pulou ||= []).push({ x: t.pos.x, z: t.pos.z }), ia.pulou.length > 6 && ia.pulou.shift(); ia.muda('aliado'); };
    if (!t || ia.falando) { if (!t) volta(); else { a.mover(0, 0, 0, dt); a.rot = girarPara(a.rot, rumo(c.pos, j.pos), 8, dt); } return; } if (ia.t > 45 || dist(c.pos, j.pos) > 68 || (t.rc && t.rc.cheio === false) || t.caixa?.vazia) return volta(false);
    if (!ia.feito) { if (!t.fogo && !anda(t.pos, dist(t.pos, c.pos) > 6 ? 4.8 : 2.4, t.tol || 1.4)) return; ia.feito = .01; if (t.fogo) { const f = a.frente(); ia.fogo = criarFogueira(P, c.pos.x + f.x * 1.3, c.pos.z + f.z * 1.3, c); } a.tocar(t.tipo === 'frio' ? 'Sit' : 'PickUp', { manter: t.tipo === 'frio', vel: t.tipo === 'frio' ? 1 : .6 }); }
    ia.feito += dt; a.mover(0, 0, 0, dt, { animar: false }); ia.fogo?.atualizar(dt); if (t.tipo === 'frio') { if (ia.corpo.calor > 88 || ia.feito > 30 || (dist(c.pos, j.pos) > 30 && ia.corpo.calor > 60)) volta(); return; } a.rot = girarPara(a.rot, rumo(c.pos, t.pos), 6, dt); if (ia.feito < 2.2) return;
    if (t.tipo === 'sede') ia.corpo.sede = 100; else if (t.tipo === 'fome') { ia.sup = Math.min(100, ia.sup + 50); t.rc.colher?.(); } else if (t.tipo === 'cura') { c.curar(c.vidaMax * .3); c.efeitos.sangrando = 0; t.rc.colher?.(); } else if (!this.abrir(c, t.caixa)) return volta(false);
    volta(); if (this.r.chance(.5)) this.fala(c, 'arena.aliado.voltou', 'Pronto. Vamos.', 2.6);
  }
  /** Abre a caixa e pega só o que vai usar. O resto fica lá para o jogador. Devolve se achou algo útil. */
  abrir(c, x) {
    const ia = c.ia, l = this.partida.modulos.inventario.olhar(x), nota = (id) => ia.valor(id); let achou = false; const pega = (f) => { const i = l.findIndex(f); if (i < 0) return null; achou = true; return l.splice(i, 1)[0]; };
    const melhor = l.filter((e) => ARMAS.includes(e.id)).sort((p, q) => nota(q.id) - nota(p.id)).find((e) => ia.pronta(e.id) && nota(e.id) > (c.arma === 'punhos' ? 0 : nota(c.arma) * 1.15)); if (melhor) { pega((e) => e === melhor); const velha = c.arma; if (ITENS[melhor.id].distancia) { ia.reserva = velha === 'punhos' ? 'punhos' : velha; ia.flechas = Math.max(ia.flechas, 8); } this.partida.modulos.combate.equipar(c, melhor.id); if (velha !== 'punhos' && !ITENS[melhor.id].distancia) l.push({ id: velha, n: 1, q: .5 }); }
    if (c.dadosArma.distancia && ia.flechas < 12) { const f = pega((e) => e.id === 'flecha'); if (f) ia.flechas += f.n; } if (ia.sup < 75 && pega((e) => COMIDA.includes(e.id))) ia.sup = 100; if (ia.corpo.sede < 75 && pega((e) => PEDIDOS.sede.itens.includes(e.id))) ia.corpo.sede = 100;
    if (c.vida < c.vidaMax * .7) { const e = pega((y) => PEDIDOS.cura.itens.includes(y.id)); if (e) { c.curar(ITENS[e.id].vida * 1.6); c.efeitos.sangrando = 0; } } if (!l.length) { x.vazia = true; if (x.malha?.scale) x.malha.scale.y *= .45; } ia.pulou = [...(ia.pulou || []), { x: x.pos.x, z: x.pos.z }].slice(-6); return achou;
  }
  /** Marcador sobre a cabeça de cada aliado, visível através de tudo; fora da tela, quem aponta é a seta do painel. */
  marcar() {
    const P = this.partida, l = P.fase === 'jogo' && !P.semHud && !P.terminada ? this.aliados : [], j = P.jogador, fx = P.modulos.combate.fx; for (const [c, x] of this.marcas) if (!l.includes(c)) { x.el.remove(); this.marcas.delete(c); }
    for (const c of l) {
      let x = this.marcas.get(c); if (!x) { const el = this.jogo.ui.el('div', { class: 'al-marca', pai: fx.camada, html: '<b></b><i></i>' }); x = { el, b: el.firstChild, k: '' }; this.marcas.set(c, x); }
      const d = dist(c.pos, j.pos), t = d > 12 ? `${c.nome} ${Math.round(d / 5) * 5} m` : c.nome; if (x.k !== t) { x.k = t; x.b.textContent = t; } x.el.classList.toggle('longe', d > 30); x.el.classList.toggle('perigo', !!c.ia.perigo); fx.por(x.el, fx.tela(c.pos.x, c.pos.y + c.ator.altura + .3, c.pos.z));
    }
  }
  /** O que falta ao aliado e ele não achou por perto: pede uma vez, espera, e se ninguém ajudar improvisa. */
  pedir(c, dt) {
    const ia = c.ia, p = this.precisa(c); if (!p || ia.estado === 'virar') { ia.pedido = null; ia.tPedido = 0; ia.semSaida = 0; return; }
    if (p !== 'veneno' && (ia.semSaida = (ia.semSaida || 0) + dt) < 25) return;   // primeiro tenta sozinho (cuidarDeSi)
    if (ia.pedido !== p) { if (p !== 'veneno' && this.jogo.tempo - (ia.ultPedido ?? -999) < 240) return this.improvisar(c, p); ia.ultPedido = this.jogo.tempo; ia.pedido = p; ia.tPedido = 0; ia.tFala = 0; } ia.tPedido += dt; ia.tFala -= dt;
    if (ia.tFala <= 0 && ia.estado === 'aliado' && !ia.trama && this.perto(c)) { ia.tFala = 120; ia.textoPedido = this.r.de(PEDIDOS[p].falas); this.balao(c, PEDIDOS[p].icone, { tipo: 'amigo', texto: ia.textoPedido, dur: 5 }); ia.falou = this.jogo.tempo + 5; }
    if (ia.tPedido > 90) this.improvisar(c, p);
  }
  /** Já pediu há pouco ou cansou de esperar: dá um jeito sozinho, sem ficar pedindo de novo. */
  improvisar(c, p) {
    const ia = c.ia; ia.tPedido = 0; ia.pedido = null; ia.semSaida = -60; if (p === 'sede') ia.corpo.sede = 75; if (p === 'fome') ia.sup = 75; if (p === 'frio') ia.corpo.calor = 80; if (p === 'arma' && !ia.armar('bastao')) this.empunhar(c, 'bastao'); if (p === 'flecha') ia.flechas += 5; if (p === 'cura') { c.curar(c.vidaMax * .2); c.efeitos.sangrando = 0; }
  }
  /** Aliado em perigo que o jogador pode ver: aviso claro e 14 s para reagir. Bater em quem ataca é salvar; chegar perto já basta para não abandonar. */
  socorro(c, dt) {
    const ia = c.ia, P = this.partida, j = P.jogador, agora = this.jogo.tempo, d = dist(c.pos, j.pos), b = ia.quemBate, bate = b?.vivo && !b.aliado && agora - (ia.apanhou ?? -99) < 4; let p = ia.perigo;
    if (!p) { if (!bate || agora < (ia.perigoApos || 0) || d > 35 || !(d < 12 || (this.comando.visivel(c) && P.mundo.visaoLivre(j.pos, c.pos, 1.3))) || !(c.vida < c.vidaMax * .7 || P.perto(c.pos, 9, (x) => x.alvo === c && !x.aliado).length > 1)) return; p = ia.perigo = { t: 0, calmo: 0, d0: d, chegou: d < 6, ajudou: j.golpe?.alvo === b, ocupado: this.comando.banho }; this.fala(c, 'arena.aliado.perigo', 'Socorro! Me ajuda aqui!', 3, '🆘', 'raiva'); this.jogo.ui.aviso(`${c.nome} precisa de ajuda!`, 'ruim', 5); this.jogo.audio.tocar('alarme', { vol: .6 }); return; }
    p.t += dt; p.calmo = bate ? 0 : p.calmo + dt; if (d < 7 || d < p.d0 - 7 || (b && dist(b.pos, j.pos) < 6)) p.chegou = true; if (agora - (this.apanhei ?? -99) < 5 || j.vida < j.vidaMax * .3 || j.preso > 0) p.ocupado = true;
    const abandonou = !p.ajudou && !p.chegou && !p.ocupado, acabou = !b?.vivo || p.calmo > 4 || p.t > 32; if (!acabou && !(abandonou && p.t > 14)) return; ia.perigo = null; ia.perigoApos = agora + 18;
    if (p.ajudou) { this.laco(c, 18); ia.trama = 0; this.publico('salvouAliado'); this.fala(c, 'arena.aliado.salvo', 'Você me salvou! Obrigado.', 4, '', 'amigo', true); this.jogo.ui.aviso(`Você salvou ${c.nome}. A aliança ficou mais forte`, 'bom', 5); }
    else if (abandonou && p.t > 7) { this.laco(c, -22); this.publico('abandonouAliado'); this.jogo.ui.aviso(`${c.nome} pediu ajuda e você não foi. A aliança ficou mais fraca`, 'ruim', 6); if (c.aliado) this.fala(c, 'arena.aliado.abandonado', 'Você viu e não fez nada!', 4, '', 'raiva', true); }
  }
  // ---- só restou a aliança
  comecarFim(l) {
    const J = this.jogo, a = this.A.acordo; this.acordo = ACORDOS[a] ? a : l.reduce((s, c) => s + c.ia.p.agressividade, 0) / l.length > .5 ? 'batalha' : 'cacada'; this.fase = 'reuniao'; this.t = 0; for (const c of l) { Object.assign(c.ia, { trama: 0, perigo: null, pedido: null, parado: false }); this.partida.modulos.combate.golpes.cancelar(c); c.ia.muda('final'); }
    J.audio.tocar('alarme'); J.ui.legenda('Arquitetos: “Só restou uma aliança. E só uma pessoa pode vencer.”', 6); this.objetivo = ['A aliança chegou ao fim', this.acordo === 'batalha' ? 'O acordo é lutar aqui. A luta começa depois da contagem' : 'O acordo é fugir e depois caçar. Ninguém ataca ainda'];
  }
  /** Estado 'final': forma uma roda em volta do jogador e encara. */
  roda(ia, dt, anda) { const { c } = ia, j = this.partida.jogador, l = this.aliados, i = l.indexOf(c), g = this.giro ??= j.controle.cam.giro, u = g + (i - (l.length - 1) / 2) * 1.1, d = dist(c.pos, j.pos); if (this.fase === 'contagem' || (d < 6.5 && d > 3)) { c.ator.mover(0, 0, 0, dt); c.ator.rot = girarPara(c.ator.rot, rumo(c.pos, j.pos), 7, dt); return; } if (d > 26 && ia.t > 5 && !this.comando.visivel(c)) { const n = this.comando.nav.secoPerto(j.pos.x - Math.sin(j.controle.cam.giro) * 11, j.pos.z - Math.cos(j.controle.cam.giro) * 11); c.pos.set(n.x, this.partida.mundo.chaoEm(n.x, n.z), n.z); c.nav = null; } anda({ x: j.pos.x + Math.sin(u) * 4.6, y: j.pos.y, z: j.pos.z + Math.cos(u) * 4.6 }, d > 9 ? 5.2 : 2.6, .7); }
  andamento(dt, l) {
    const J = this.jogo, K = this.comando, j = this.partida.jogador; this.t += dt; if (this.fase === 'fim') return; if (!l.length) { this.fase = 'fim'; this.objetivo = null; return; }
    if (this.fase !== 'tregua') for (const c of l) if (!['final', 'escapar', 'fugir'].includes(c.ia.estado)) c.ia.muda('final');
    if (this.fase === 'reuniao') { if (this.t < 5 || (this.t < 16 && l.some((c) => dist(c.pos, j.pos) > 9))) return; this.fase = 'contagem'; this.t = 0; this.seg = 6; const c = this.r.de(l), t = this.fala(c, 'arena.aliado.final', this.acordo === 'batalha' ? 'Chegou a hora. Foi bom lutar do seu lado.' : 'Corre. Da próxima vez, a gente vai ter que lutar.', 5); if (t) J.ui.legenda(`${c.nome}: “${t}”`, 4); return; }
    if (this.fase === 'contagem') {
      const s = Math.ceil(6 - this.t); if (s !== this.seg && s >= 0) { this.seg = s; if (s <= 3 && s > 0) { J.audio.tocar('tique', { vol: 3, tom: 1.2 }); J.ui.legenda(this.acordo === 'batalha' ? `A luta começa em ${s}…` : `A fuga começa em ${s}…`, 1.4); } } if (this.t < 6) return; J.audio.tocar('sino');
      if (this.acordo === 'batalha') { J.ui.legenda('Agora é cada um por si!', 3); this.objetivo = ['Vença seus antigos aliados', 'Só uma pessoa pode sair viva']; return this.inimigos(l); }
      this.fase = 'tregua'; this.t = 0; this.seg = 99; const g = this.r() * 6.283, R = K.nav.R * .72; l.forEach((c, i) => { const a = g + (i + .5) * 6.283 / l.length; let d = c.ia.dentroDaMuralha({ x: Math.sin(a) * R, z: Math.cos(a) * R }); d = K.nav.secoPerto(d.x, d.z); c.ia.junto = false; c.ia.muda('dispersar', { destino: d }); });
      return;
    }
    const s = Math.max(0, Math.ceil((25 - this.t) / 5) * 5); if (s !== this.seg) { this.seg = s; this.objetivo = ['Fuja e se prepare', `Ninguém pode atacar. A caça começa em ${s || 5} segundos`]; } if (this.t < 25) return;
    J.audio.tocar('alarme'); J.ui.legenda('Acabou a trégua. Agora vocês se caçam.', 5); this.objetivo = ['Cace seus antigos aliados', 'Eles também estão caçando você']; this.inimigos(l);
  }
  inimigos(l) {
    this.fase = 'fim'; this.comando.cacada = true; const j = this.partida.jogador, perto = this.acordo === 'batalha'; for (const c of l) this.romper(c, 'final');
    for (const c of l) { const ia = c.ia; Object.assign(ia, { tregua: 0, paz: 0, largou: 0, grato: false, atraido: null }); ia.visto.clear(); ia.corpo.sede = Math.max(60, ia.corpo.sede); ia.sup = Math.max(60, ia.sup); if (!perto) { ia.susp = 0; ia.muda('patrulhar'); ia.destino = null; continue; } const v = [j, ...l].filter((x) => x !== c && x.vivo).sort((a, b) => dist(a.pos, c.pos) - dist(b.pos, c.pos))[0]; ia.susp = 1; ia.visto.set(v, this.jogo.tempo); ia.muda('lutar', { alvo: v }); }
  }
  // ---- painel: nome, lanterninhas do laço, vida, pedido e direção
  painel(l) {
    const P = this.partida, j = P.jogador; this.el.style.display = l.length && P.fase === 'jogo' && !P.semHud ? '' : 'none';
    for (const [c, x] of this.linhas) if (!l.includes(c)) { x.el.remove(); this.linhas.delete(c); }
    for (const c of l) {
      let x = this.linhas.get(c); if (!x) { const el = this.jogo.ui.el('div', { class: 'al-linha', pai: this.el, html: '<b></b><span class="al-lan"><i>🏮</i><i>🏮</i><i>🏮</i><i>🏮</i></span><em></em><div class="al-vida"><i></i></div>' }); el.querySelector('b').textContent = c.nome; x = { el, lan: [...el.querySelectorAll('.al-lan i')], em: el.querySelector('em'), vida: el.querySelector('.al-vida i') }; this.linhas.set(c, x); }
      const n = lanternas(this.forca(c)), d = dist(c.pos, j.pos), perigo = !!c.ia.perigo; if (x.n !== n) { x.n = n; x.lan.forEach((e, i) => e.classList.toggle('on', i < n)); x.el.title = `Aliança: ${nomeForca(this.forca(c))}`; }
      const t = perigo ? '🆘' : c.ia.pedido ? PEDIDOS[c.ia.pedido].icone : '', g = d > 12 ? Math.round((j.controle.cam.giro - rumo(j.pos, c.pos)) * 57.3 / 15) * 15 : null, k = t + g + Math.round(d / 5); if (x.k !== k) { x.k = k; x.em.innerHTML = `${t}${g === null ? '' : `<s style="transform:rotate(${g}deg)">▲</s>${Math.round(d / 5) * 5} m`}`; } x.el.classList.toggle('perigo', perigo); const w = Math.round(c.vida / c.vidaMax * 100) + '%'; if (x.w !== w) { x.w = w; x.vida.style.width = w; }
    }
  }
  sair() { this.el.remove(); for (const x of this.marcas.values()) x.el.remove(); }
}
