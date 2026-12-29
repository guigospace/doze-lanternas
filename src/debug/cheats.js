// cheats.js — o que o painel de debug faz com a partida em andamento.
import * as THREE from 'three';
import { DURACAO_DIA } from '../arena/partida.js';
import { fatorVel, chaoLivre } from '../arena/vida/comum.js';
import { ITENS, RECEITAS } from '../dados/itens.js';
import { nivel01 } from '../dados/habilidades.js';
import { MAX_ALIADOS, mudarForca } from '../dados/aliancas.js';
export const LIGAR = { vida: 'Vida infinita', folego: 'Fôlego infinito', corpo: 'Sem fome, sede e frio', gasto: 'Armas não quebram e flechas não acabam', golpe: 'Matar com um golpe', paz: 'Tributos ignoram você', veloz: 'Correr em dobro', ver: 'Ver tributos e baús através de tudo' };
const KIT = [['mochila', 1], ['espada', 1], ['arco', 1], ['flecha', 30], ['escudo', 1], ['colete', 1], ['racao', 6], ['cantilLimpo', 1], ['cantilLimpo', 1], ['atadura', 10], ['unguento', 5], ['antidoto', 3], ['fogueira', 2], ['tochaMao', 2]], MATERIAIS = ['madeira', 'pedra', 'fibra', 'resina', 'couro', 'metal', 'pena', 'corda', 'erva'];
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export class Cheats {
  constructor(jogo, d) { this.jogo = jogo; this.d = d; }
  get P() { const p = this.jogo.cap?.partida; return p?.jogador ? p : null; }
  aviso(t, tipo = 'bom') { this.jogo.ui.aviso(t, tipo, 2.5); }
  /** Prende os cheats a uma partida nova: uma vez por partida. */
  ligar(P) {
    if (P._debug) return; P._debug = true; const d = this.d, j = P.jogador, inv = P.modulos.inventario, dano = j.receberDano, gastar = inv.gastar;
    j.receberDano = function (...a) { return d.vida ? 0 : dano.apply(this, a); }; inv.gastar = (...a) => { if (!d.gasto) gastar(...a); };
    P.eventos.em('dano', ({ alvo, origem }) => { if (d.golpe && origem?.quem === j && alvo !== j && !alvo.aliado) alvo.vida = 0; });   // quem deu o dano confere a vida logo depois deste aviso
  }
  quadro() {
    const P = this.P, d = this.d; if (!P) return; this.ligar(P); const j = P.jogador, S = P.modulos.sobrevivencia, inv = P.modulos.inventario; if (!j.vivo) return;
    if (d.vida) { Object.assign(j.efeitos, { sangrando: 0, veneno: 0, lento: 0, atordoado: 0 }); }
    if (d.folego) j.folego = j.folegoMax; if (d.corpo) { S.fome = S.sede = S.calor = 100; S.molhado = 0; }
    if (d.gasto && ITENS[inv.arma]?.municao && inv.contar('flecha') < 5) inv.adicionar('flecha', 20);
    if (d.veloz !== !!P._veloz) { P._veloz = d.veloz; fatorVel(P, 'debug', d.veloz ? 2 : 1); }
    if (d.paz) for (const c of this.rivais) if (c.ia?.alvo === j) { c.ia.visto?.delete(j); c.ia.muda(c.ia.rotina); }
  }
  get rivais() { return this.P?.tributosVivos.filter((c) => !c.ehJogador && !c.aliado) || []; }
  perto(l, pos = (x) => x.pos) { const j = this.P.jogador.pos; return [...l].sort((a, b) => dist(pos(a), j) - dist(pos(b), j))[0]; }
  // ---- jogador ----
  curar() { const { P } = this, j = P.jogador, S = P.modulos.sobrevivencia; j.vida = j.vidaMax; j.folego = j.folegoMax; j.preso = 0; for (const k in j.efeitos) j.efeitos[k] = 0; S.fome = S.sede = S.calor = 100; this.aviso('Vida, fôlego e necessidades no máximo'); }
  /** Depois de mexer nos atributos: vida e fôlego máximos dependem deles. */
  recalcular() { const j = this.P?.jogador; if (!j) return; j.vidaMax = 100 + nivel01(j.hab, 'tempera') * 30; j.folegoMax = 100 + nivel01(j.hab, 'folego') * 50; j.vida = Math.min(j.vida, j.vidaMax); }
  ir(onde) {
    const { P } = this, M = P.mundo, j = P.jogador; let p = null, y = null;
    if (onde === 'coroa') p = { x: 5, z: 5 }; if (onde === 'topo') { const c = M.caixas.find((x) => x.alto); p = { x: c.pos.x * .5, z: c.pos.z * .5 }; y = c.pos.y; }
    if (onde === 'bau') { const c = this.perto(M.caixas.filter((x) => !x.vazia && !x.alto)); if (c) p = chaoLivre(P, c.pos, 1.1, 1.8); }
    if (onde === 'agua') { const a = P.modulos.tributos.comando.agua(j); if (a) p = P.modulos.tributos.comando.nav.secoPerto(a.x, a.z); }
    if (onde === 'rival') { const c = this.perto(this.rivais); if (c) p = chaoLivre(P, c.pos, 6, 9); }
    if (!p) return this.aviso('Não há nada assim na arena agora', 'ruim'); j.escala = null; j.ator.vel?.set(0, 0, 0); j.pos.set(p.x, y === null ? M.chaoEm(p.x, p.z, M.alturaEm(p.x, p.z) + 1) + .05 : y + .1, p.z); return true;
  }
  // ---- itens ----
  /** A bolsa cresce de 4 em 4 quando enche: aqui nada cai no chão. */
  por(id, n, x) { const inv = this.P.modulos.inventario, p = ITENS[id].pilha || 1; while (id !== 'mochila' && inv.espacos.filter((e) => !e).length < Math.ceil(n / p)) inv.espacos.push(null, null, null, null); if (id !== 'mochila' || !inv.mochila) inv.dar(id, n, x); }
  dar(id, n = 1) { this.por(id, n); this.aviso(`Recebido: ${ITENS[id].nome} (${n})`); }
  kit() { for (const [id, n] of KIT) this.por(id, n, { q: .9 }); this.aviso('Kit completo na bolsa'); }
  materiais() { for (const id of MATERIAIS) this.por(id, ITENS[id].pilha); this.aviso('Materiais na bolsa'); }
  receitas() { const inv = this.P.modulos.inventario; for (const r of RECEITAS) if (!inv.conhece(r.faz)) inv.aprender(r.faz); }
  // ---- rivais e aliados ----
  matar(l) { for (const c of l) c.morrer({ tipo: 'perigo' }); this.aviso(l.length === 1 ? `${l[0].nome} morreu` : `${l.length} tributos morreram`); }
  matarPerto() { const c = this.perto(this.rivais); if (c) this.matar([c]); }
  deixar(n) { const l = this.rivais; if (l.length > n) this.matar(l.slice(0, l.length - n)); else this.aviso(`Já há ${l.length} rivais ou menos`, 'ruim'); }
  vencer() { this.matar(this.P.tributosVivos.filter((c) => !c.ehJogador)); }
  morrer() { this.d.vida = false; this.P.jogador.morrer({ tipo: 'perigo' }); }
  aliar() {
    const A = this.P.modulos.tributos.comando.alianca; if (A.aliados.length >= MAX_ALIADOS) return this.aviso(`O limite é de ${MAX_ALIADOS} aliados`, 'ruim');
    for (const c of [...this.rivais].sort((a, b) => dist(a.pos, this.P.jogador.pos) - dist(b.pos, this.P.jogador.pos))) if (A.aliar(c) !== false) { this.trazer([c]); return this.aviso(`${c.nome} agora é seu aliado`); }
    this.aviso('Ninguém pôde se aliar', 'ruim');
  }
  trazer(l = this.P.modulos.tributos.comando.alianca.aliados) { const { P } = this, A = P.modulos.tributos.comando.alianca; if (!l.length) return this.aviso('Você não tem aliados', 'ruim'); for (const c of l) { const p = chaoLivre(P, P.jogador.pos, 1.8, 3.2); c.pos.set(p.x, p.y, p.z); if (!c.ia.junto) A.juntar(c); } return true; }
  laco() { const A = this.P.modulos.tributos.comando.alianca, e = this.jogo.estado; for (const c of A.aliados) mudarForca(e, c.ficha.id, 100); this.aviso('Laço com os aliados no máximo'); }
  // ---- mundo ----
  /** Avança até a hora pedida, aos poucos, para os avisos de noite e manhã acontecerem. */
  hora(h) { const { P } = this; if (P.fase !== 'jogo') return this.aviso('Espere a largada', 'ruim'); let falta = (h - P.hora + 24) % 24 || 24; while (falta > 0) { const k = Math.min(.2, falta); P.avancarRelogio(k * DURACAO_DIA / 24); falta -= k; } this.aviso(`Dia ${P.dia}, ${String(Math.floor(P.hora)).padStart(2, '0')}h`); }
  perigo(id) { const { P } = this, a = P.jogador.ator; if (!P.modulos.perigos.disparar(id, { x: a.pos.x + Math.sin(a.rot) * 14, y: a.pos.y, z: a.pos.z + Math.cos(a.rot) * 14 })) this.aviso('Não deu para criar o perigo', 'ruim'); }
  // ---- marcas na tela ----
  desenhar(tela) {
    const P = this.d.ver && !this.d.aberto ? this.P : null; tela.style.display = P ? '' : 'none'; if (!P) return; const g = tela.getContext('2d'), w = innerWidth, h = innerHeight, v = this.v ||= new THREE.Vector3(), cam = this.jogo.camera, j = P.jogador.pos;
    if (tela.width !== w || tela.height !== h) { tela.width = w; tela.height = h; } g.clearRect(0, 0, w, h); g.font = '700 13px "Alegreya Sans", sans-serif'; g.textAlign = 'center';
    const marca = (p, alto, cor, t) => { v.set(p.x, p.y + alto, p.z).project(cam); if (v.z > 1 || Math.abs(v.x) > 1 || Math.abs(v.y) > 1) return; const x = (v.x + 1) * w / 2, y = (1 - v.y) * h / 2; g.fillStyle = cor; g.fillRect(x - 4, y - 4, 8, 8); g.strokeStyle = '#12172b'; g.lineWidth = 3; g.strokeText(t, x, y - 9); g.fillText(t, x, y - 9); };
    for (const c of P.mundo.caixas) if (!c.vazia) marca(c.pos, .6, '#f0a63a', `baú ${Math.round(dist(c.pos, j))} m`); for (const c of P.tributosVivos) if (!c.ehJogador) marca(c.pos, 2, c.aliado ? '#5fd0b4' : '#ff7a62', `${c.nome} ${Math.round(dist(c.pos, j))} m`);
  }
}
