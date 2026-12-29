// nucleo.js — uma luta de verdade fora da arena: monta uma Partida pequena com o mesmo combate e o mesmo Cerebro dos rivais, dentro de um tablado.
// Nada daqui toca o jogo salvo: o combate recebe um "jogo" derivado, com estado e câmera próprios. As coordenadas são locais (centro do tablado = 0,0).
import * as THREE from 'three';
import { Partida } from '../arena/partida.js';
import { instalar } from '../arena/modulos/combate.js';
import { Cerebro } from '../arena/luta/cerebro.js';
import { Navegador } from '../arena/luta/navegar.js';
import { prepararClipes } from '../arena/luta/clipes.js';
import { objeto } from '../arena/vida/objetos.js';
import { sumir } from '../arena/vida/comum.js';
import { dist, rumo } from '../arena/luta/golpes.js';
import { Mundo } from '../core/mundo.js';
import { temClipes } from '../core/rosto.js';
import { limitar } from '../core/util.js';
import { Holograma, CORES_HOLO, CORES_ALIADO, passarTempo } from './holograma.js';
import { cortina, RAIO, ALTO } from './cenario.js';
import { DIFICULDADES, ESTILOS, ITENS, armaDoEstilo, fichaDoHolograma, levaEscudo, sortearEstilos } from './opcoes.js';
const FLECHAS = 99, LACOS = 3, SOME = .9;
class MundoRingue extends Mundo {
  constructor(cena, raio) { super({ limites: { raio } }); Object.assign(this, { cena, clima: null, bioma: null, caixas: [], recursos: [], esconderijos: [], coroa: { x: 0, z: 0, raio: 2 }, pedestais: [{ x: 0, z: raio * .55, rot: Math.PI }] }); this.raio = raio + .85; }   // a malha dos rivais vai até a beirada: quem encosta nela ainda consegue voltar
  cobertura() { return 0; } tetoEm() { return 0; } temperaturaEm() { return 22; } recursosPerto() { return []; }
}
const zerado = () => ({ tempo: 0, golpes: 0, acertos: 0, causado: 0, perfeitas: 0, aparos: 0, sofrido: 0, recebidos: 0, ultimo: null, ultimoRecebido: null, janela: [] });
export class Ringue {
  /** centro: onde o tablado fica na cena. camera: limites da câmera em coordenadas locais. */
  constructor(jogo, { cena, centro = { x: 0, z: 0 }, raio = RAIO, camera = null } = {}) {
    this.real = jogo; this.raio = raio; const g = this.grupo = new THREE.Group(); g.position.set(centro.x, ALTO, centro.z); cena.add(g);
    /* a câmera do combate é local; a de verdade a copia, deslocada até o tablado */
    const e = jogo.estado, t = e.tributo; this.cam = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, .08, 600);
    this.jogo = Object.create(jogo, { camera: { value: this.cam }, estado: { value: { semente: 'ringue' + Math.random(), tributo: { ...structuredClone(t), vivo: true }, elenco: [], falas: {}, aliancas: null, mortes: [], lacos: { parceiro: 0, mentor: 0 }, entrevista: { carisma: 0, intimidacao: 0, astucia: 0, respostas: [] }, estatisticas: { eliminacoes: 0, dias: 0, danoCausado: 0, presentes: 0 } } }, debug: { value: null } });
    this.mundo = new MundoRingue(g, raio); const P = this.partida = new Partida(this.jogo, this.mundo); P.hora = 12; P.fase = 'espera'; this.nav = new Navegador(this.mundo);
    const C = this.combate = P.modulos.combate = instalar(P); this.eu = P.jogador; this.eu.controle.cam.limites = camera; this.eu.controle.semCamera = false;
    this.rivais = []; this.holos = new Map(); this.armadilhas = []; this.op = {}; this.stats = zerado(); this.vez = 0; this.parede = cortina(raio); g.add(this.parede.m); this.comando = this.montarComando();
    P.modulos.tributos = { rivais: this.rivais, comando: this.comando, aliados: [], fervor: 1.2, aliar() {}, romper() {}, estadoDe: (c) => c.ia?.estado }; P.modulos.perigos = { ativos: [], armadilhas: this.armadilhas, emPerigo: () => null, tempExtra: () => 0, armar: (...a) => this.armar(...a) };
    P.eventos.em('dano', (x) => this.houveDano(x)); P.eventos.em('morte', (x) => this.houveMorte(x)); P.eventos.em('aparou', ({ quem }) => { if (quem === this.eu) this.stats.aparos++; }); P.eventos.em('esquivaPerfeita', ({ quem }) => { if (quem === this.eu) this.stats.perfeitas++; }); P.eventos.em('equipou', ({ quem }) => this.holos.get(quem)?.pintar());
    this.combate.fx.poeira = () => {};   // chão de metal: sem terra voando
  }
  montarComando() {
    const nada = () => {}, r = () => this.partida.r, ponto = () => { const a = r()() * 6.283, d = r().entre(1, this.raio - 2); return { x: Math.sin(a) * d, z: Math.cos(a) * d }; };
    return { nav: this.nav, rivais: this.rivais, fervor: 1.2, banho: false, cacada: true, lider: () => null, ponto, destinoDe: ponto, recanto: ponto, esconderijo: ponto, agua: () => null, beira: () => false, armadilhasDe: (c) => this.armadilhas.filter((t) => t.dono === c).length, visivel: () => true,
      podeAtacar: (c, v) => (c.aliado || this.op.ataque !== false) && this.rivais.filter((x) => x !== c && x.vivo && x.ia.alvo === v && (x.golpe || x.ia.tMira > 0)).length < (DIFICULDADES[this.op.dificuldade]?.juntos || 2),
      alianca: { tregua: false, aliados: [], podeRender: () => false, chegando: nada, acompanhar: nada, render: nada, roda: nada, virar: nada }, grupos: { lider: () => null, morte: nada, nascer: () => false } };
  }
  get inimigos() { return this.rivais.filter((c) => !c.aliado); }
  get lutando() { return this.partida.fase === 'jogo' && !this.partida.terminada; }

  // ---- começo e fim
  /** op: { arma, escudo, estilo, quantos, dificuldade, armaRival?, escudoRival?, aliados?, habilidades?, infinita?, infinitaRival?, ataque? }. Devolve quando os corpos estão prontos; a contagem começa em seguida. */
  async comecar(op) {
    const vez = ++this.vez, P = this.partida, C = this.combate, eu = this.eu, D = DIFICULDADES[op.dificuldade] || DIFICULDADES.normal; this.op = op; this.limpar(); P.fase = 'espera'; P.terminada = false; this.acabou = null; this.stats = zerado();
    this.levantar(); if (op.habilidades) Object.assign(eu.hab, op.habilidades); eu.vidaMax = 100 + ((eu.hab.tempera ?? 1) - 1) / 9 * 30; eu.folegoMax = 100 + ((eu.hab.folego ?? 1) - 1) / 9 * 50; eu.vida = eu.vidaMax; eu.folego = eu.folegoMax; eu.armadura = D.alivio || 0;
    const escudo = !!op.escudo && levaEscudo(op.arma); if (eu.arma !== op.arma || !!eu.escudo !== escudo) C.equipar(eu, op.arma, { escudo });
    const n = limitar(op.quantos || 1, 1, 4), estilos = sortearEstilos(op.estilo, n), conta = {}, total = {}; for (const e of estilos) total[e] = (total[e] || 0) + 1;
    for (let i = 0; i < n; i++) { const e = estilos[i], k = conta[e] = (conta[e] || 0) + 1; await this.criar(e, D, op, { nome: ESTILOS[e].nome + (total[e] > 1 ? ` ${k}` : ''), i, n }); if (vez !== this.vez || this.fora) return false; }
    for (let i = 0; i < (op.aliados || 0); i++) { await this.criar('lutador', DIFICULDADES.normal, { ...op, armaRival: 'espada', escudoRival: false }, { nome: op.aliados > 1 ? `Aliado ${i + 1}` : 'Aliado', i, n: op.aliados, aliado: true }); if (vez !== this.vez || this.fora) return false; }
    P.fase = 'contagem'; this.contagem = 2.4; this.parede.ligar(true); return true;
  }
  /** Um corpo novo, com as animações das armas dele já prontas: fazê-las no meio da luta travaria a tela. */
  async criar(estilo, D, op, { nome, i, n, aliado = false }) {
    const P = this.partida, C = this.combate, ficha = fichaDoHolograma(estilo, op.dificuldade, nome), arma = op.armaRival || armaDoEstilo(estilo), longe = !!ITENS[arma].distancia, reserva = longe ? (Math.random() < .5 ? 'faca' : 'lanca') : 'punhos', comEscudo = levaEscudo(arma) && (op.escudoRival ?? (['carismatico', 'protetor'].includes(estilo) && !op.armaRival));
    const a = aliado ? (i ? -1 : 1) * 2.2 : (i - (n - 1) / 2) * (n > 3 ? .5 : .62), x = aliado ? a : Math.sin(Math.PI + a) * this.raio * .55, z = aliado ? this.raio * .6 : Math.cos(Math.PI + a) * this.raio * .55;
    const c = C.criarCombatente(ficha, { x, z, rot: rumo({ x, z }, this.eu.pos), vidaMax: D.vida }), holo = new Holograma(c.ator, { aliado }); this.holos.set(c, holo); if (!aliado && op.vitoriasRival) c.vitoriasCom = { [arma]: op.vitoriasRival }; c.coresDano = aliado ? CORES_ALIADO : CORES_HOLO; c.itens = []; c.visivel = true; c.aliado = aliado; c.bando = aliado ? null : 'ringue'; await quadro();
    if (this.fora) return; for (const [id, esc] of [[reserva, false], [arma, comEscudo]]) { const v = { rightWeapon: ITENS[id].modelo, leftWeapon: esc ? 'shield' : null }; if (!temClipes({ ...c.ator.p.config, ...v })) { c.ator.vestir(v); prepararClipes(c.ator); holo.pintar(); await quadro(); if (this.fora) return; } }
    C.equipar(c, arma, { escudo: comEscudo }); const ia = new Cerebro(P, c, this.comando); Object.assign(ia, { reserva, flechas: longe ? FLECHAS : 0, temArco: longe ? arma : undefined, curas: estilo === 'sobrevivente' ? 1 : 0, tPrepara: estilo === 'cacador' ? .1 : 2 + Math.random() * 3 });
    /* aqui ninguém dorme, conversa, sente fome ou vai embora: o cérebro só decide como lutar */
    Object.assign(ia, { fugir: (v) => ia.muda('lutar', { alvo: v || ia.alvo }), desiste() {}, cansouDeCacar: () => false, escaparPerigo: () => false, falar() {}, vontade: () => 1, cabeNoCerco: () => true, longeDe: (p) => this.longeDe(c, p) }); ia.corpo.passar = () => {}; ia.corpo.cuidar = () => {}; this.rivais.push(c); return c;
  }
  /** Espaço mais aberto do tablado para quem quer distância de p: pela beirada, sem se encurralar. */
  longeDe(c, p) { let m = null, mq = -1e9; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, x = Math.sin(a) * (this.raio - 1.6), z = Math.cos(a) * (this.raio - 1.6), vai = rumo(c.pos, { x, z }), q = Math.hypot(x - p.x, z - p.z) - Math.max(0, Math.cos(vai - rumo(c.pos, p))) * 9 + Math.random(); if (q > mq) { mq = q; m = { x, z }; } } return m; }
  levantar() {
    const c = this.eu, a = c.ator, p = this.mundo.pedestais[0]; this.combate.golpes.cancelar(c); this.combate.golpes.bloquear(c, false); this.combate.controle.soltarMira(); this.combate.travado = null; this.combate.controle.agachado = false;
    Object.assign(c, { vivo: true, invulneravel: 0, esquivando: 0, preso: 0, contra: 0, pausa: 0, golpe: null, ultimoAtacante: null, desgaste: null, flechas: FLECHAS }); for (const k in c.efeitos) c.efeitos[k] = 0; c.ficha.vivo = true; c.vida = c.vidaMax; c.folego = c.folegoMax;
    a.soltar(); a.vel.set(0, 0, 0); a.noChao = true; a.pos.set(p.x, 0, p.z); a.rot = p.rot; const cam = c.controle.cam; cam.giro = p.rot; cam.inclina = .24; cam.pronta = false; c.controle.segue = false; c.controle.giroParado = p.rot;
  }
  limpar() {
    for (const c of this.rivais) this.tirar(c); this.rivais.length = 0; this.holos.clear(); for (const t of this.armadilhas) sumir(t.malha); this.armadilhas.length = 0; this.partida.atores = [this.eu]; this.partida.mortosHoje = [];
    const { projeteis: p, fx } = this.combate; for (const v of p.voando) p.guardar(v.m); p.voando = []; for (const x of [...p.presas]) p.tirar(x); for (const a of fx.avisos) a.fim(); for (const x of fx.sinais.values()) x.el.remove(); fx.sinais.clear(); if (this.combate.chamas) this.combate.chamas.l.length = 0; this.combate.golpes.lenta = 0;
  }
  tirar(c) { c.ator.dispose(); this.holos.get(c)?.dispose(); }
  terminar(venceu) { if (this.acabou) return; this.partida.terminada = true; this.combate.travado = null; this.parede.ligar(false); this.acabou = { venceu, ...this.stats, t: 0 }; for (const c of this.rivais) if (c.vivo) { this.combate.golpes.cancelar(c); this.combate.golpes.bloquear(c, false); c.ator.soltar(); c.tSome = venceu ? 0 : -.5; } }

  // ---- o que aconteceu
  houveDano({ alvo, q, origem: o }) {
    const s = this.stats, eu = this.eu; if (o.quem === eu && alvo !== eu && !alvo.aliado) { s.causado += q; s.janela.push([s.tempo, q]); if (!o.continuo) { s.acertos++; s.ultimo = { q, alvo: alvo.nome, como: o.surpresa ? 'pelas costas' : o.contra ? 'contra-ataque' : o.bloqueado ? 'bloqueado' : o.tipo === 'flecha' ? 'flecha' : 'golpe' }; } }
    if (alvo === eu) { s.sofrido += q; if (!o.continuo) { s.recebidos++; s.ultimoRecebido = { q, de: o.quem?.nome || 'Laço', como: o.bloqueado ? 'bloqueado' : o.tipo === 'flecha' ? 'flecha' : 'golpe' }; } } const h = this.holos.get(alvo); if (h && !o.continuo) h.u.uBrilho.value = .8;
    if (alvo.ia && alvo.vivo && o.quem && o.quem !== alvo && !o.continuo) alvo.ia.visto.set(o.quem, this.real.tempo);
    if (alvo === eu ? this.op.infinita : !alvo.aliado && this.op.infinitaRival) alvo.vida = alvo.vidaMax;
  }
  houveMorte({ quem }) {
    if (quem !== this.eu) { quem.tSome = 0; const p = quem.pos; for (let i = 0; i < 4; i++) this.combate.fx.estilhacos({ x: p.x, y: p.y + .35 + i * .4, z: p.z }, quem.coresDano, 16, { forca: 1.8, sobe: 3.4, grav: 2.5, vida: 1.1, tam: .075 }); this.real.audio.nota(720, .5, { f2: 180, onda: 'triangle', vol: .16 }); }
    if (quem === this.eu) this.terminar(false); else if (!this.inimigos.some((c) => c.vivo)) this.terminar(true);
  }

  // ---- armadilhas do Caçador
  armar(tipo, pos, dono) { const malha = objeto('laco'); malha.position.set(pos.x, .03, pos.z); malha.scale.setScalar(1.25); this.grupo.add(malha); const t = { tipo: 'laco', pos: { x: pos.x, y: 0, z: pos.z }, dono, malha, espera: 1 }; this.armadilhas.push(t); return t; }
  verArmadilhas(dt) {
    for (const t of [...this.armadilhas]) { if ((t.espera -= dt) > 0) continue; const a = this.partida.atores.find((x) => x.vivo && x !== t.dono && x.bando !== t.dono.bando && x.ator.noChao && !(x.invulneravel > 0) && dist(x.pos, t.pos) < .45); if (!a) continue;
      this.armadilhas.splice(this.armadilhas.indexOf(t), 1); sumir(t.malha); a.receberDano(8, { quem: t.dono, tipo: 'perigo' }); a.preso = Math.max(a.preso, 1.6); this.real.audio.tocar('bloqueio'); if (a === this.eu) this.real.ui.aviso('Você pisou num laço. Bloqueie enquanto se solta', 'ruim', 2.5); }
  }
  /** Marcas de cada personalidade que o tablado, sem mato nem baús, não deixaria ver. */
  jeito(c, dt) {
    const ia = c.ia, v = ia.alvo; if (!v || c.golpe || c.esquivando > 0 || c.efeitos.atordoado > 0 || c.preso > 0) { ia.fazendo = null; return false; } const d = dist(c.pos, v.pos);
    if (ia.fazendo) { c.ator.mover(0, 0, 0, dt); if (v.golpe && d < 3) { ia.fazendo = null; c.ator.soltar(); return false; } if ((ia.fazendo.t -= dt) <= 0) { const f = ia.fazendo; ia.fazendo = null; f.fim(); } return true; }
    ia.tPrepara -= dt; if (ia.tPrepara > 0 || d < (ia.estilo === 'cacador' ? 2.8 : 3.6) || this.op.ataque === false) return false;
    if (ia.estilo === 'cacador' && this.comando.armadilhasDe(c) < LACOS) { ia.tPrepara = 4 + Math.random() * 3; const fr = c.ator.frente(), p = { x: c.pos.x + fr.x * .8, z: c.pos.z + fr.z * .8 }; if (Math.hypot(p.x, p.z) > this.raio - 1) return false; c.ator.tocar('PickUp', { vel: 1.3 }); ia.fazendo = { t: .8, fim: () => this.armar('laco', p, c) }; return true; }
    if (ia.curas > 0 && c.vida < c.vidaMax * .45) { ia.curas--; c.ator.tocar('PickUp', { vel: .9 }); this.combate.fx.sinal(c, '🩹', { tipo: 'amigo', texto: 'Se curando', dur: 1.3 }); ia.fazendo = { t: 1.3, fim: () => { c.curar(c.vidaMax * .3); } }; return true; } return false;
  }

  // ---- um quadro
  atualizar(dt) {
    const P = this.partida, C = this.combate, eu = this.eu, s = this.stats, op = this.op; passarTempo(dt); this.parede.atualizar(dt); eu.flechas = FLECHAS; eu.desgaste = null; P.r();
    if (P.fase === 'contagem' && (this.contagem -= dt) <= 0) { P.fase = 'jogo'; for (const c of this.rivais) c.ia.muda('lutar', { alvo: this.alvoDe(c) }); this.aoLutar?.(); }
    if (this.lutando) { s.tempo += dt; if (eu.golpe && eu.golpe !== this.ultimoGolpe) { this.ultimoGolpe = eu.golpe; s.golpes++; } while (s.janela.length && s.janela[0][0] < s.tempo - 5) s.janela.shift(); this.verArmadilhas(dt * C.ritmo); }
    C.atualizar(dt); const d1 = dt * C.ritmo; this.nav.cota = 4; for (const c of this.rivais) this.mexer(c, d1, dt); this.separar(); this.espelhar();
    if (this.acabou && !this.acabou.dito && (this.acabou.t += dt) > (this.acabou.venceu ? 1.5 : 1.9)) { this.acabou.dito = true; this.aoFim?.(this.acabou); }
  }
  alvoDe(c) { let m = null, md = 1e9; for (const v of this.partida.atores) if (v.vivo && nosso(v) !== nosso(c)) { const d = dist(v.pos, c.pos); if (d < md) { md = d; m = v; } } return m; }
  mexer(c, dt, dt0) {
    const a = c.ator, ia = c.ia, u = this.holos.get(c).u, P = this.partida; u.uBrilho.value = Math.max(0, u.uBrilho.value - dt0 * 4);
    if (c.tSome !== undefined) { c.tSome += dt0; u.uSome.value = limitar(c.tSome / SOME, 0, 1); if (u.uSome.value >= 1) a.grupo.visible = false; else a.atualizar(dt, this.real.camera); return; }
    if (u.uSome.value > 0) u.uSome.value = Math.max(0, u.uSome.value - dt0 * 1.5);   // nasce montando os pedacinhos
    if (this.lutando) {
      c.desgaste = null; c.bando = c.aliado ? null : 'ringue';   /* aqui ninguém troca de lado */ if (ia.temArco) ia.flechas = Math.max(ia.flechas, 9); if (this.op.ataque === false && !c.aliado) { ia.tProx = Math.max(ia.tProx, .4); ia.combo = 0; if (c.golpe && !c.golpe.feito) this.combate.golpes.cancelar(c); }
      if (!ia.alvo?.vivo || ia.estado !== 'lutar') { const v = this.alvoDe(c); if (v && (ia.estado !== 'fugir' || ia.t > 2)) ia.muda('lutar', { alvo: v }); } for (const v of P.atores) if (v.vivo && nosso(v) !== nosso(c)) ia.visto.set(v, this.real.tempo);
      const du = this.combate.tempoDe(c, dt); if (!this.jeito(c, du)) { if ((ia.tPensa -= dt) <= 0) { ia.tPensa = .2; ia.pensar(.2); } ia.agir(du); }
      const some = ia.estilo === 'furtivo' && !c.golpe && !c.aliado && ia.alvo && dist(c.pos, ia.alvo.pos) > 3.6; u.uOp.value += ((some ? .2 : .8) - u.uOp.value) * (1 - Math.exp(-(some ? 2.5 : 9) * dt0));   // o Furtivo quase some de longe
    } else a.mover(0, 0, 0, dt);
    const x = c.pos.x, z = c.pos.z; a.atualizar(this.combate.tempoDe(c, dt), this.real.camera); const k = Math.max(dt, .001); a.velMundo = { x: (x - (c.px ?? x)) / k, z: (z - (c.pz ?? z)) / k }; c.px = x; c.pz = z;
  }
  /** Corpos não ocupam o mesmo lugar. O jogador só é empurrado por quem está colado nele. */
  separar() {
    const l = this.partida.atores.filter((c) => c.vivo && !(c.esquivando > 0)); for (let i = 0; i < l.length; i++) for (let k = i + 1; k < l.length; k++) { const a = l[i], b = l[k], dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z, d = Math.hypot(dx, dz), m = .62; if (d >= m || Math.abs(a.pos.y - b.pos.y) > 1.4) continue; const ux = d > .01 ? dx / d : 1, uz = d > .01 ? dz / d : 0, e = (m - d) * .5, pa = a.ehJogador ? .3 : b.ehJogador ? 1.7 : 1; a.pos.x -= ux * e * pa; a.pos.z -= uz * e * pa; b.pos.x += ux * e * (2 - pa); b.pos.z += uz * e * (2 - pa); }
    for (const c of l) this.mundo.resolver(c.pos, c.ator.raio, c.ator.altura);
  }
  /** A câmera de verdade fica no mesmo lugar da local, somada à posição do tablado. */
  espelhar() { const c = this.real.camera, l = this.cam; if (l.aspect !== c.aspect) { l.aspect = c.aspect; l.updateProjectionMatrix(); } c.position.copy(l.position).add(this.grupo.position); c.quaternion.copy(l.quaternion); }
  dispose() { this.fora = true; this.vez++; this.limpar(); this.combate.sair(); this.combate.controle.roda?.remove(); this.combate.controle.ajuda?.remove(); this.parede.dispose(); this.partida.eventos.limpar(); this.grupo.removeFromParent(); }
}
const nosso = (c) => !!(c.ehJogador || c.aliado);   // de que lado está
const quadro = () => new Promise((ok) => setTimeout(ok));
