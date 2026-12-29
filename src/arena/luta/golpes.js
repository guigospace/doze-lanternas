// golpes.js — regras do corpo a corpo e do dano: preparo, contato, cone, bloqueio, aparo, esquiva perfeita, golpe pelas costas.
import { tempoDoClipe } from './peso.js';
import { chanceDeAparar, danoNoAparo, folgaDaSequencia, pesoDe, seguraOGolpe, trancoDoGolpe, FOLGADOS, LENTIDAO, PAUSA, velDe } from './ritmo.js';
import { Rastros } from './rastro.js';
import { vantagem, dividir } from './estudo.js';
import { nivel01 } from '../../dados/habilidades.js';
import { ITENS } from '../../dados/itens.js';
import { limitar } from '../../core/util.js';
export const dif = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
export const rumo = (de, para) => Math.atan2(para.x - de.x, para.z - de.z);
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
/** Profundidade (m) a partir da qual se nada. O mundo tem água de até ~1,1 m. */
export const FUNDO_NADO = .95;
export const JANELA_APARO = .22, JANELA_PERFEITA = .24;
/** Números do golpe para quem o dá, já com habilidade, passo da sequência e carga. */
export function fichaGolpe(c, { forte = false, passo = 0, cfg = null } = {}) {
  if (cfg) return { dano: 10, alcance: 1.6, cone: 80, prep: .6, recup: .6, custo: 0, empurrao: 3, clipe: 'Attack', ...cfg, forte };
  const d = c.dadosArma.distancia ? ITENS.punhos : c.dadosArma, h = nivel01(c.hab, d.hab), rapido = 1 + h * (d.hab === 'laminas' ? .28 : d.hab === 'forca' ? .32 : .15), dur = d.cadencia / rapido, npc = !c.ehJogador, vel = npc ? velDe(c) : 1;
  const prep = npc ? limitar(.46 / vel, .4, 1) + (forte ? .3 : 0) : dur * (forte ? .5 : .36);
  return { dano: d.dano * (.85 + .6 * h) * [1, 1.08, 1.4][passo] * (forte ? 1.9 : 1) * (npc ? .82 : 1), alcance: d.alcance + (d.hab === 'hastes' ? .5 * h : 0) + (forte ? .25 : 0), cone: d.cone + (passo === 2 ? 50 : 0), prep, recup: npc ? limitar(.5 / vel, .36, 1) * (forte ? 1.4 : passo === 2 ? 1.4 : 1) : dur * (forte ? .75 : passo === 2 ? .8 : .52),
    custo: d.folego * (1 - .3 * h) * (forte ? 1.7 : 1), empurrao: d.empurrao * (1 + nivel01(c.hab, 'forca') * .8) * (forte ? 1.8 : passo === 2 ? 1.5 : .8), sangra: d.sangra || 0, clipe: forte ? 'GolpeF' : ['Golpe1', 'Golpe2', 'Golpe3'][passo], peso: pesoDe(c), forte, passo };
}
export class Golpes {
  constructor(partida, fx) { this.partida = partida; this.jogo = partida.jogo; this.fx = fx; this.rastros = new Rastros(partida.cena); partida.eventos.em('esquivou', ({ alvo, origem }) => this.esquivou(alvo, origem)); }
  /** Começa um golpe. Devolve o objeto do golpe ou null se não pode. */
  iniciar(c, { alvo = null, dir = null, forte = false, passo = 0, cfg = null, carregar = false } = {}) {
    if (!c.vivo || c.golpe || c.efeitos.atordoado > 0 || c.esquivando > 0) return null;
    const f = fichaGolpe(c, { forte, passo, cfg }); /* atacar não cansa o jogador; os rivais cansam, e demoram a recuperar o ar depois de cada golpe */
    if (f.custo && !c.ehJogador) { if (!c.gastarFolego(f.custo)) return null; c.semFolego = 1.8; }
    if (c.ehJogador && !cfg) {
      const agora = this.jogo.tempo; c.insiste = agora - (c.tGolpe ?? -9) < PAUSA ? (c.insiste || 0) + 1 : 1; c.tGolpe = agora;
      if (c.insiste > FOLGADOS) { f.prep *= LENTIDAO; f.recup *= LENTIDAO; if (c.insiste === FOLGADOS + 1) this.fx.numero({ x: c.pos.x, y: c.pos.y + 1.9, z: c.pos.z }, 'Braços cansados', 'som'); }
    }
    if (alvo) c.ator.olharPara(alvo.pos); else if (dir) c.ator.rot = Math.atan2(dir.x, dir.z);
    this.bloquear(c, false);
    const clipe = c.ator.tem(f.clipe) ? f.clipe : 'Attack', cl = c.ator.p.clips[clipe], ti = cl ? cl.userData?.impact ?? cl.duration * .45 : .4;
    c.ator.tocar(clipe, { vel: ti / f.prep, tempoImpacto: ti });
    const g = c.golpe = { f, alvo, t: 0, ti, dur: cl?.duration ?? 1, feito: false, carregar, carga: 0, clipe, pesado: !!cl?.userData?.peso, acao: c.ator.acao };
    const ameaca = c.ehCriatura || !alvo || alvo.ehJogador || alvo.aliado || this.distJ(c) < f.alcance + 1.2;
    if (!c.ehJogador && !c.aliado && !f.semAviso && ameaca) { g.aviso = this.fx.avisar(c, f.prep, f); if (alvo?.ehJogador) this.jogo.audio.nota(f.forte ? 330 : 520, .09, { f2: f.forte ? 220 : 700, onda: 'triangle', vol: .12 }); }
    return g;
  }
  cancelar(c) { const g = c.golpe; if (!g) return; g.aviso?.fim(); c.golpe = null; if (c.ator.acao === g.acao && c.vivo) c.ator.soltar(); }
  atualizar(c, dt) {
    c.tBloqueio = c.bloqueando ? (c.tBloqueio || 0) + dt : 0; c.contra = Math.max(0, (c.contra || 0) - dt); c.esquivando = Math.max(0, (c.esquivando || 0) - dt); c.tEsquiva = (c.tEsquiva ?? 9) + dt;
    const g = c.golpe; if (!g) return; if (!c.vivo || c.efeitos.atordoado > 0) return this.cancelar(c);
    if (c.ehJogador) { c.tGolpe = this.jogo.tempo; if (g.carga > .5) c.insiste = 0; }   /* golpe segurado é calma, não insistência */
    const f = g.f, a = g.acao?.a; if (g.pesado && a) { a.timeScale = 0; a.time = tempoDoClipe(g); } if (!c.ehCriatura && f.peso && g.t > f.prep * .72 && g.t < f.prep + f.recup * .22 && this.distJ(c) < 30) this.rastros.seguir(c, g);
    if (g.carregar && !g.feito && g.t >= f.prep * .62) {   // segurando: o braço para atrás e a força cresce
      g.carga = Math.min(1, g.carga + dt / .55); if (a && !g.pesado) a.timeScale = .02; if (g.carga > .25 && !f.forte) { const n = fichaGolpe(c, { forte: true, passo: f.passo }); g.base = f; g.f = { ...n, prep: f.prep }; } return;
    }
    if (a && !g.feito && !g.pesado) a.timeScale = g.ti / f.prep;
    g.t += dt;
    if (!g.feito) {
      if (c.ehJogador && !g.lido && g.t > Math.max(f.prep * .35, f.prep - .16)) { g.lido = true; this.lerSequencia(c, g); }
      if (g.alvo?.vivo && g.t < f.prep * .72 && !f.fixo) c.ator.rot += limitar(dif(rumo(c.pos, g.alvo.pos), c.ator.rot), -5 * dt, 5 * dt) * (c.ehJogador ? 1.6 : 1);
      if (!g.passada && g.t > f.prep * (g.pesado ? .7 : .55)) { g.passada = true; const fr = c.ator.frente(), k = f.avanco ?? (c.ehJogador ? 3.2 : 2.6) * (f.forte ? 1.4 : 1); if (!g.alvo || dist(c.pos, g.alvo.pos) > f.alcance * .55) c.ator.empurrar(fr.x * k, fr.z * k); if (!c.ehCriatura) this.jogo.audio.tocar('golpe', { dist: this.distJ(c), tom: (f.forte ? .7 : 1) * [1.1, 1.2, .92, .78][f.peso ?? 1] }); }
      if (g.t >= f.prep) { g.feito = true; if (a && !g.pesado) a.timeScale = Math.max(.6, (g.dur - g.ti) / f.recup); const n = f.aoImpacto ? f.aoImpacto(c, g) : this.contato(c, g); g.acertos = n; }
    } else if (g.t >= f.prep + f.recup) { c.golpe = null; if (c.ator.acao === g.acao && c.vivo) c.ator.soltar(); }
  }
  /** O rival que vem apanhando em sequência pega o ritmo: sai do tranco, ergue a guarda e apara. A guarda sobe perto do impacto. */
  lerSequencia(c, g) {
    const v = g.alvo, ia = v?.ia, agora = this.jogo.tempo; if (!v?.vivo || v.aliado || ia?.estado !== 'lutar' || !(agora - (v.tSeguido ?? -9) < folgaDaSequencia(c)) || v.preso > 0 || dist(c.pos, v.pos) > g.f.alcance + 1) return;
    if (Math.random() >= chanceDeAparar(v.seguidos || 0)) return; v.efeitos.atordoado = 0; v.seguidos = 0; this.cancelar(v); ia.reage = null; ia.combo = 0; ia.leu = g; v.ator.olharPara(c.pos);
    if (v.arma === 'punhos' || v.dadosArma.distancia) { const u = rumo(c.pos, v.pos) + (Math.random() < .5 ? .6 : -.6); if (this.esquivar(v, { x: Math.sin(u), z: Math.cos(u) })) { ia.tProx = Math.min(ia.tProx, .3); return; } }   /* sem com o que aparar, rola para longe */
    this.bloquear(v, false); this.bloquear(v, true); ia.tGuarda = .45; if (g.carga > .25) v.tBloqueio = 1;   /* golpe segurado engana: vira só um bloqueio */
  }
  distJ(c) { const j = this.partida.jogador; return j ? dist(c.pos, j.pos) : 0; }
  /** Acerta todo mundo dentro do alcance e do cone. */
  contato(c, g) {
    const f = g.f, P = this.partida; let n = 0; const mult = 1 + (f.forte ? g.carga * .35 : 0);
    for (const v of P.atores) {
      if (!v.vivo || v === c || !this.podeFerir(c, v)) continue;
      const d = dist(c.pos, v.pos) - (v.ator.raio || .3); if (d > f.alcance || Math.abs(v.pos.y + (v.voo || 0) - c.pos.y - (c.voo || 0)) > 1.7) continue;
      if (d > .35 && Math.abs(dif(rumo(c.pos, v.pos), c.ator.rot)) > f.cone * Math.PI / 360 + .12) continue;
      if (d > .8 && !P.mundo.visaoLivre(c.pos, v.pos, .9)) continue;
      n += this.acertar(c, v, f.dano * mult, f) > 0 ? 1 : 0;
    }
    // rolou para fora do alcance no último instante: também conta como esquiva perfeita
    if (g.alvo?.vivo && g.alvo.tEsquiva < JANELA_PERFEITA && !(g.alvo.invulneravel > 0 && dist(c.pos, g.alvo.pos) <= f.alcance) && dist(c.pos, g.alvo.pos) < f.alcance + 2.6) this.esquivou(g.alvo, { quem: c });
    if (!n && c.ehJogador) this.baterNoMundo(c, f);
    P.barulho(c.pos, n ? 22 : 9, c); if (n && c.arma !== 'punhos' && !c.ehCriatura) this.gastar(c, f.forte ? 2 : 1); return n;
  }
  /** Aliados e gente do mesmo grupo não se machucam. O jogador só acerta um aliado fora de briga (no meio dela, o golpe passa) e nunca na trégua do final. */
  podeFerir(a, b) { if (a.ehCriatura && b.ehCriatura) return a.especie !== b.especie && a.alvo === b; if (a.ehJogador) return !b.aliado || (!this.partida.modulos.tributos?.comando.alianca.tregua && !this.partida.perto(a.pos, 7, (v) => v !== a && !v.aliado && v.alvo).length); if (b.ehJogador) return !a.aliado; if (a.aliado && b.aliado) return false; return !(a.bando && a.bando === b.bando); }
  baterNoMundo(c, f) {
    const fr = c.ator.frente(), x = c.pos.x + fr.x * f.alcance * .7, z = c.pos.z + fr.z * f.alcance * .7;
    for (const k of this.partida.mundo.perto(x, z, .3)) if (k.topo > c.pos.y + .9 && k.base < c.pos.y + 1.2 && this.partida.mundo.dentro(k, x, z, .3)) { this.fx.faiscas({ x, y: c.pos.y + 1.05, z }, { x: -fr.x * .4, z: -fr.z * .4 }); this.jogo.audio.tocar('bloqueio', { vol: .5 }); this.fx.tremer(.07); c.ator.empurrar(-fr.x * 2, -fr.z * 2); return; }
  }
  /** Um acerto: esquiva → aparo → bloqueio → costas → dano. Devolve o dano aplicado. */
  acertar(a, v, q, f = {}) {
    const P = this.partida, fx = this.fx, dir = f.dir || { x: Math.sin(rumo(a.pos, v.pos)), z: Math.cos(rumo(a.pos, v.pos)) }, alto = { x: v.pos.x - dir.x * .2, y: v.pos.y + Math.min(1.1, v.ator.altura * .65) + (v.voo || 0), z: v.pos.z - dir.z * .2 };
    if (f.tipo !== 'flecha' && a?.pos && Math.abs(v.pos.y + (v.voo || 0) - a.pos.y - (a.voo || 0)) > 2.2) return 0;   /* nada fere quem está um andar acima ou abaixo */
    const tipo = f.tipo || 'golpe', origem = { quem: a, tipo, dir, empurrao: f.empurrao || 0, peso: tipo === 'golpe' ? pesoDe(a) : null, forte: !!f.forte }, dJ = this.distJ(v);
    if (v.invulneravel > 0) { v.receberDano(q, origem); return 0; }
    if (a.e && !a.solta && v.ia) q *= .45; if (v.aliado) q *= a.ehJogador ? .3 : .6;   /* aliado aguenta mais: dá tempo de ir ajudar */
    const frente = Math.abs(dif(rumo(v.pos, a.pos), v.ator.rot)) < 1.25;
    if (v.bloqueando && frente && !f.imparavel) {
      if (v.tBloqueio < JANELA_APARO && tipo === 'golpe') {   // aparo: quem atacou fica aberto
        /* só o escudo segura tudo. Com arma, uma parte passa: menos contra arma mais leve, mais contra arma mais pesada */
        const pa = pesoDe(a), pv = pesoDe(v), passa = danoNoAparo(pa, pv, v.escudo), dano = Math.min(q * passa, v.vida - 1);
        this.cancelar(a); a.efeitos.atordoado = Math.max(a.efeitos.atordoado, a.pesada ? .7 : 1.25); a.ator.tocar('Hit', { vel: .6 }); a.ator.empurrar(-dir.x * 4, -dir.z * 4); v.contra = 1.6; v.folego = Math.min(v.folegoMax, v.folego + 14);
        fx.faiscas(alto, dir); fx.faiscas(alto); this.jogo.audio.tocar('bloqueio', { dist: dJ, tom: 1.5, vol: 1.6 }); fx.numero({ ...alto, y: alto.y + .35 }, 'Aparou!', 'som'); this.pausar(a, v, .11 + (pa > pv ? .05 : 0)); if (!v.escudo) v.ator.empurrar(dir.x * (1.5 + Math.max(0, pa - pv) * 2), dir.z * (1.5 + Math.max(0, pa - pv) * 2)); if (v.ehJogador || a.ehJogador) fx.tremer(.14); if (v.ia && a.ehJogador) { v.ia.tGuarda = .1; v.ia.tProx = 0; } P.eventos.emitir('aparou', { quem: v, de: a }); if (dano > 0) v.receberDano(dano, { quem: a, tipo, dir, bloqueado: true, aparado: true }); return 0;
      }
      const esc = v.escudo ? ITENS.escudo.bloqueio : v.arma === 'punhos' || v.dadosArma.distancia ? .3 : .55, corte = limitar(esc + nivel01(v.hab, 'hastes') * .12, 0, .95), custo = q * (v.escudo ? .55 : .9);
      const ok = v.folego >= custo * .6; v.folego = Math.max(0, v.folego - custo); v.semFolego = 1; fx.faiscas(alto, dir); this.jogo.audio.tocar('bloqueio', { dist: dJ }); this.pausar(a, v, .05); this.gastar(v, 1, v.escudo ? 'escudo' : null);
      if (!ok) { this.bloquear(v, false); v.efeitos.atordoado = Math.max(v.efeitos.atordoado, .9); fx.numero(alto, 'Guarda quebrada', 'meu'); if (v.ehJogador) fx.tremer(.3); q *= .6; } else { q *= 1 - corte; origem.empurrao *= .6; origem.bloqueado = true; }
    }
    const surpresa = tipo !== 'perigo' && !v.ehJogador && !v.ciente?.(a) && Math.abs(dif(v.ator.rot, Math.atan2(dir.x, dir.z))) < 1.25;
    if (surpresa) { q *= (a.ia || !a.correndo ? 2.1 : 1.45) + nivel01(a.hab, 'furtividade') * 1.4; fx.numero({ ...alto, y: alto.y + .3 }, 'Pelas costas', 'forte'); origem.surpresa = true; }
    if (a.contra > 0) { q *= v.ehJogador ? 1.3 : 1.6;   /* o troco de um rival dói, mas não decide a luta sozinho */ a.contra = 0; origem.contra = true; }
    if (v.efeitos.atordoado > 0) q *= 1.15;
    if (a.ehJogador && this.pontoFraco(v, f, origem)) { q *= 1.35; origem.fraco = true; fx.numero({ ...alto, y: alto.y + .55 }, 'Ponto fraco', 'forte'); }
    q *= vantagem(a, v, this.partida); if (v.ehJogador && !origem.bloqueado) q = dividir(q, a, this.partida);
    const r = v.receberDano(q, origem); if (r <= 0) return 0;
    if (a.ehJogador && v.ia && tipo === 'golpe') { const agora = this.jogo.tempo, n = f.peso === 3 ? 2 : 1; v.seguidos = agora - (v.tSeguido ?? -9) < folgaDaSequencia(a) ? (v.seguidos || 0) + n : n; v.tSeguido = agora;   /* arma pesada é mais fácil de ler: vale por dois */ }
    if (f.sangra && Math.random() < f.sangra + (origem.fraco && v.ficha.fraqueza === 'medicina' ? .5 : 0) && !origem.bloqueado) v.efeitos.sangrando = Math.max(v.efeitos.sangrando, 6);
    if (f.veneno && !origem.bloqueado) v.efeitos.veneno = Math.max(v.efeitos.veneno, f.veneno);
    if (f.lento) v.efeitos.lento = Math.max(v.efeitos.lento, f.lento); if (f.derruba && v.vivo) v.efeitos.atordoado = Math.max(v.efeitos.atordoado, f.derruba);
    const forte = f.forte || surpresa || origem.contra; this.pausar(a, v, (forte ? .12 : .065) * [.8, .8, 1.25, 1.5][f.peso ?? 1]); this.jogo.audio.tocar('acerto', { dist: dJ, tom: forte ? .8 : 1.05 });
    fx.estilhacos(alto, v.coresDano || ['#c2382a', '#8f2415', '#e0563c'], forte ? 18 : 9, { forca: forte ? 4.5 : 3, dir }); if (a.ehJogador) fx.tremer((forte ? .2 : .09) * [.8, .8, 1.2, 1.5][f.peso ?? 1]); return r;
  }
  /** A fraqueza estudada no trem (ficha.fraqueza) só vale explorada do jeito certo. */
  pontoFraco(v, f, o) {
    switch (v.ficha?.fraqueza) {
      case 'forca': return !!f.forte; case 'agilidade': return !!o.contra; case 'furtividade': return !!o.surpresa;
      case 'folego': return v.folego < v.folegoMax * .45; case 'medicina': return !!f.sangra; case 'armadilhas': return v.preso > 0;
      case 'tempera': return this.partida.noite || v.ia?.corpo.calor < 38 || v.efeitos.veneno > 0; default: return false;
    }
  }
  /** Congela os dois corpos por um instante: o peso do golpe. */
  pausar(a, b, t) { a.pausa = Math.max(a.pausa || 0, t); b.pausa = Math.max(b.pausa || 0, t); }
  /** Reação a qualquer dano (golpes, armadilhas, feras), ouvida do evento 'dano'. */
  reagir({ alvo: v, q, origem: o }) {
    if (o.continuo) { if (v.ehJogador && Math.random() < .02) this.fx.estilhacos({ x: v.pos.x, y: v.pos.y + 1, z: v.pos.z }, o.tipo === 'veneno' ? '#7fae4a' : '#a8301f', 2, { forca: 1 }); return; }
    const y = v.pos.y + v.ator.altura + (v.voo || 0); if (v.ehJogador || o.quem?.ehJogador || v.aliado) this.fx.numero({ x: v.pos.x, y, z: v.pos.z }, Math.max(1, Math.round(q)), v.ehJogador ? 'meu' : o.surpresa || o.contra || q > 38 ? 'forte' : '');
    if (v.ehJogador) { this.fx.dor(o.dir || null, q); this.fx.tremer(limitar(q / 70, .06, .4)); this.jogo.audio.tocar('dor'); }
    if (!v.vivo) { this.cancelar(v); return; } if (o.bloqueado) return;
    const g = v.golpe, descendo = g && !g.feito && g.t > g.f.prep * .5 && o.peso != null && !o.surpresa && !o.contra && seguraOGolpe(pesoDe(v), o.peso, o.forte), firme = v.pesada || (g?.f.forte && q < 30) || descendo; if (q > (v.ehJogador ? 5 : 6) && !firme && !(v.esquivando > 0)) { this.cancelar(v); v.ator.tocar('Hit', { vel: 1.35 }); v.efeitos.atordoado = Math.max(v.efeitos.atordoado, v.ehJogador ? .22 : .32 * (o.quem?.ehJogador && this.jogo.tempo - (v.tSeguido ?? -9) < folgaDaSequencia(o.quem) ? trancoDoGolpe(v.seguidos || 0) : 1)); }
  }
  esquivou(v, o) {
    if (!v.ehJogador && !v.ia) return; const perfeita = v.tEsquiva < JANELA_PERFEITA && o.quem;
    if (perfeita && !v.jaPerfeita) {
      v.jaPerfeita = true; this.partida.eventos.emitir('esquivaPerfeita', { quem: v, de: o.quem }); v.contra = 1.8; v.folego = Math.min(v.folegoMax, v.folego + 18);
      if (v.ehJogador) { this.lenta = .55; this.jogo.audio.nota(880, .5, { f2: 440, onda: 'sine', vol: .22 }); this.jogo.audio.chiado(2200, .5, { f2: 300, vol: .15 }); this.fx.numero({ x: v.pos.x, y: v.pos.y + 1.8, z: v.pos.z }, 'Esquiva perfeita', 'forte'); }
    }
  }
  bloquear(c, sim) {
    if (!!c.bloqueando === !!sim) return; if (sim && (c.golpe || c.esquivando > 0 || c.efeitos.atordoado > 0 || !c.vivo)) return; c.bloqueando = sim; c.tBloqueio = 0;
    const cl = c.escudo && c.ator.tem('Block') ? 'Block' : 'Guarda'; if (sim) c.ator.tocar(cl, { manter: true, vel: 2.2 }); else if (['Block', 'Guarda'].includes(c.ator.nomeAcao)) c.ator.soltar();
  }
  /** Rolamento: invulnerável no meio, custa fôlego. dir {x,z} unitário. */
  esquivar(c, dir) {
    if (!c.vivo || c.esquivando > 0 || c.preso > 0 || c.efeitos.atordoado > 0 || !c.ator.noChao || c.nadando) return false; const g = c.golpe; if (g && g.feito === false && g.t > g.f.prep * .75 && !g.carregar) return false;
    const ag = nivel01(c.hab, 'agilidade'); if (!c.gastarFolego(24 * (1 - .4 * ag))) { if (c.ehJogador) this.jogo.audio.tocar('erro', { vol: .5 }); return false; }
    this.cancelar(c); this.bloquear(c, false); const n = Math.hypot(dir.x, dir.z) || 1, k = (10.5 + 3.5 * ag) * (c.efeitos.lento > 0 ? .6 : 1); c.ator.rot = Math.atan2(dir.x, dir.z); c.ator.vel.x = dir.x / n * k; c.ator.vel.z = dir.z / n * k; c.ator.empurrar(0, 0, 1.4);
    c.ator.tocar('Roll', { vel: 1.55, travaMov: true }); c.invulneravel = Math.max(c.invulneravel, .36 + .1 * ag); c.esquivando = .52; c.tEsquiva = 0; c.jaPerfeita = false; this.jogo.audio.tocar('esquiva', { dist: this.distJ(c) }); this.fx.poeira(c.pos); this.partida.barulho(c.pos, 8, c); return true;
  }
  /** Desgasta arma ou escudo; ao quebrar, troca pelos punhos. */
  gastar(c, n, id = null) {
    if (c.ehCriatura) return; const inv = c.ehJogador && this.partida.modulos.inventario; if (inv?.gastar) return inv.gastar(n, id === 'escudo' ? 'escudo' : 'arma'); id ||= c.arma; if (c.aliado) n *= .4;   /* a arma do aliado dura mais: ele não vive pedindo outra */ const max = ITENS[id]?.durabilidade; if (!max || max === Infinity) return; c.desgaste ||= {}; c.desgaste[id] = (c.desgaste[id] || 0) + n * (c.ehJogador ? 1 : .5);
    if (c.desgaste[id] < max) { if (c.ehJogador && c.desgaste[id] >= max * .8 && c.desgaste[id] - n < max * .8) this.jogo.ui.aviso(`${ITENS[id].nome}: prestes a quebrar`, 'ruim'); return; }
    c.desgaste[id] = 0; this.fx.estilhacos({ x: c.pos.x, y: c.pos.y + 1.1, z: c.pos.z }, ['#b9c1ca', '#7a5026'], 14, { forca: 3 }); if (c.ehJogador) this.jogo.ui.aviso(`${ITENS[id].nome} quebrou`, 'ruim'); this.aoQuebrar?.(c, id); this.partida.eventos.emitir('quebrou', { quem: c, id });
  }
}
