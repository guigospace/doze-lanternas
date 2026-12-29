// estilos.js — o que cada personalidade faz de diferente na arena (dados/estilos.js). Só preferências: quem fica sem escolha age como qualquer um.
import { ITENS } from '../../dados/itens.js';
import { nivel01 } from '../../dados/habilidades.js';

import { seDetestam } from '../../dados/aliancas.js';
import { dif, dist, rumo } from './golpes.js';
import { Jeitos } from './jeitos.js';
const COMIDA = ['bagas', 'raiz', 'cogumelo', 'ninho'], MATERIAL = ['erva', 'arbustoFibra', 'pedra', 'resina', 'sucata'], VIRA = { bagas: 'baga', raiz: 'raiz', cogumelo: 'cogumelo', ninho: 'pena', erva: 'erva', arbustoFibra: 'fibra', pedra: 'pedra', resina: 'resina', sucata: 'metal' };
const MAX_LACOS = 5, ARMADAS = 9;   // na mão ao mesmo tempo; no chão por caçador
export const Estilos = {
  /** Quanto o estilo soma à vontade de brigar com v. nossos = companheiros por perto. */
  vontade(ia, v, nossos) {
    const { c } = ia; switch (ia.estilo) {
      case 'carismatico': return nossos ? .18 : -.55;
      case 'furtivo': return !v.ciente || v.ehJogador ? (Math.abs(dif(rumo(v.pos, c.pos), v.ator.rot)) > 1.4 ? .35 : -.15) : v.ciente(c) ? -.15 : .35;
      case 'camper': return ia.temTiro ? .2 : -.5;
      case 'lutador': return c.dadosArma.distancia ? 0 : .15;
      default: return 0;
    }
  },
  /** O que faz numa folga, em vez de só andar. true = já escolheu. */
  folga(ia) {
    const { c, partida: P, comando: K, r } = ia; if (P.muralha || K.banho || c.aliado || c.daCoroa || P.noite || ia.jogo.tempo < (ia.tFolga || 0)) return false; const l = K.lider(c), segue = l && l !== c; if (segue && (!['sobrevivente', 'cacador'].includes(ia.estilo) || dist(l.pos, c.pos) > 25)) return false; ia.tFolga = ia.jogo.tempo + 5;
    if (ia.estilo === 'cacador' && ia.lacos > 0 && K.armadilhasDe(c) < ARMADAS) { const d = this.lugarDeArmadilha(ia); if (d) { ia.arma_ = 0; ia.muda('armar', { destino: d }); return true; } }
    if (ia.estilo === 'furtivo' && ia.jogo.tempo > (ia.tEspreita || 0)) { const d = this.tocaia(ia); if (d) { ia.tEspreita = ia.jogo.tempo + 75; ia.pronto = false; ia.muda('emboscar', { destino: d }); return true; } }
    if (r.chance(ia.estilo === 'sobrevivente' ? .9 : .28)) { const x = this.recurso(ia, segue ? 20 : ia.estilo === 'sobrevivente' ? 60 : 26, ia.sup < 70 ? COMIDA : [...COMIDA, ...MATERIAL]); if (x) { ia.colheita = x; ia.muda('procurar', { destino: { x: x.pos.x, z: x.pos.z } }); return true; } }
    return false;
  },
  /** Acabou uma tarefa: Sobrevivente e Caçador emendam algumas seguidas antes de andar para outro lugar. */
  segue(ia) { if (!['sobrevivente', 'cacador'].includes(ia.estilo)) return; ia.emenda = (ia.emenda || 0) + 1; if (ia.emenda % 5) { ia.tFolga = 0; this.folga(ia); } },
  /** Recurso cheio mais perto que nenhum outro rival está indo colher. */
  recurso(ia, max, tipos) { let m = null, md = max; for (const x of ia.partida.mundo.recursosPerto?.(ia.c.pos, max, tipos) || []) { const d = dist(x.pos, ia.c.pos) * (1 + ia.r() * .4); if (d < md && !ia.comando.rivais.some((o) => o.ia !== ia && o.vivo && o.ia.colheita === x)) { md = d; m = x; } } return m; },
  /** Tira o recurso do mapa de verdade e guarda. Quem junta material faz ataduras e, com o tempo, um colete. */
  colher(ia) {
    const { c, r } = ia, x = ia.colheita, f = nivel01(c.hab, 'forrageio'); ia.colheita = null; if (x?.furto) return void x.furto(); const tem = x?.colher ? x.cheio && x.colher() : true, tipo = tem ? x?.tipo : null; if (!tem) return;
    if (!tipo || COMIDA.includes(tipo)) { ia.sup = Math.min(100, ia.sup + 45 + 30 * f); c.curar(8); }
    this.guardar(c, tipo ? VIRA[tipo] : r.de(['baga', 'raiz', 'cogumelo', 'fruta']), r.int(1, 3) + Math.round(f * 2)); if (tipo && MATERIAL.includes(tipo)) { ia.material = (ia.material || 0) + 1; if (['erva', 'arbustoFibra'].includes(tipo)) ia.ataduras = Math.min(4, (ia.ataduras || 0) + 1); if (ia.estilo === 'cacador') ia.lacos = Math.min(MAX_LACOS, ia.lacos + 1); if (ia.material >= 7 && !c.armadura) { c.armadura = ITENS.colete.armadura; this.guardar(c, 'colete', 1); } }
  },
  guardar(c, id, n) { const e = (c.itens ||= []).find((i) => i.id === id); if (e && id !== 'colete') e.n = Math.min(12, (e.n || 1) + n); else c.itens.push({ id, n }); if (c.itens.length > 9) c.itens.shift(); },
  /** Um segundo de vida: curativos, armadilhas e flechas novas. */
  passar(ia, dt) {
    const { c } = ia; ia.tEstilo = (ia.tEstilo || 0) + dt; if (ia.tEstilo < 1) return; const s = ia.tEstilo; ia.tEstilo = 0; Jeitos.passar(ia); const briga = ['lutar', 'fugir', 'render', 'final', 'hesitar'].includes(ia.estado) || !!c.duelo;
    if (!briga && ia.ataduras > 0 && c.vida < c.vidaMax * .6 && ia.jogo.tempo > (ia.tCura || 0)) { ia.ataduras--; ia.tCura = ia.jogo.tempo + 12; c.curar(ITENS.atadura.vida * (1 + nivel01(c.hab, 'medicina') * .6)); c.efeitos.sangrando = 0; }
    if (ia.estilo === 'cacador') { ia.tLaco = (ia.tLaco || 0) + s; if (ia.tLaco > 24) { ia.tLaco = 0; ia.lacos = Math.min(MAX_LACOS, ia.lacos + 1); } }
    if (ia.estilo === 'camper' && !briga && ia.temArco) { ia.tFlecha = (ia.tFlecha || 0) + s; if (ia.tFlecha > 9 && ia.flechas < 12) { ia.tFlecha = 0; ia.flechas++; if (ia.flechas > 3 && !c.dadosArma.distancia) ia.empunhar(ia.temArco); } }
  },
  // ---- Caçador
  /** Onde se enxerga pouco e alguém deve passar: mato, beira d'água, perto de baú fechado. */
  lugarDeArmadilha(ia) {
    const { c, partida: P, r } = ia, M = P.mundo, l = P.modulos.perigos?.armadilhas || []; let m = null, mq = .35; for (let i = 0; i < 16; i++) { const a = r() * 6.283, d = r.entre(4, 34), x = c.pos.x + Math.sin(a) * d, z = c.pos.z + Math.cos(a) * d; if (Math.hypot(x, z) > ia.nav.R - 10 || M.aguaEm(x, z) > .05 || l.some((t) => Math.hypot(t.pos.x - x, t.pos.z - z) < 4)) continue; const p = { x, z }, q = (M.cobertura?.(p) || 0) + (M.caixas.some((b) => !b.vazia && !b.alto && dist(b.pos, p) < 5) ? .5 : 0) + (ia.comando.beira?.(p) ? .3 : 0) - d * .006; if (q > mq) { mq = q; m = p; } }
    return m && ia.nav.secoPerto(m.x, m.z);
  },
  armar(ia) { const { c, partida: P, r } = ia, l = P.modulos.perigos; if (!l?.armar || ia.lacos <= 0) return; ia.lacos--; const t = l.armar(r.chance(.55) ? 'laco' : 'estrepe', { x: c.pos.x, y: c.pos.y, z: c.pos.z }, c, .45 + .45 * nivel01(c.hab, 'armadilhas')); t.oculta = P.mundo.cobertura?.(c.pos) || 0; },
  /** Ao fugir, passa por trás de uma armadilha dele para quem vem atrás pisar. */
  isca(ia, v) { if (ia.estilo !== 'cacador' || !v) return null; const c = ia.c, l = (ia.partida.modulos.perigos?.armadilhas || []).filter((t) => t.dono === c && dist(t.pos, c.pos) < 40 && dist(t.pos, c.pos) > 3 && Math.abs(dif(rumo(c.pos, t.pos), rumo(c.pos, v.pos))) > 1.1).sort((a, b) => dist(a.pos, c.pos) - dist(b.pos, c.pos))[0]; if (!l) return null; const a = rumo(v.pos, l.pos); return ia.nav.secoPerto(l.pos.x + Math.sin(a) * 6, l.pos.z + Math.cos(a) * 6); },
  // ---- Furtivo
  /** Moita ou canto escuro perto de onde alguém está. */
  tocaia(ia) { const { c, partida: P } = ia, M = P.mundo, alvo = P.tributosVivos.filter((v) => ia.hostil(v) && dist(v.pos, c.pos) < 90).sort((a, b) => dist(a.pos, c.pos) - dist(b.pos, c.pos))[0], p = alvo && dist(alvo.pos, c.pos) > 25 ? { x: (alvo.pos.x + c.pos.x) / 2, z: (alvo.pos.z + c.pos.z) / 2 } : c.pos; let m = null, md = 45; for (const e of M.esconderijos || []) { const q = e.pos || e, d = dist(q, p); if (d < md && (M.cobertura?.(q) || 0) >= .5 && !ia.comando.rivais.some((o) => o !== c && o.vivo && o.ia.estado === 'emboscar' && dist(o.pos, q) < 8)) { md = d; m = q; } } return m && ia.nav.secoPerto(m.x, m.z); },
  /** Bateu e a surpresa acabou: some de novo em vez de trocar golpes. */
  some(ia, v) { return ia.estilo === 'furtivo' && ia.t > 5 && ia.c.vida < ia.c.vidaMax * .6 && v.vida > v.vidaMax * .35 && ia.jogo.tempo > (ia.tSumiu || 0) && ia.partida.tributosVivos.length > 3 && !ia.partida.muralha; },
  // ---- Lutador
  /** Rola para o lado de flecha que vem na direção dele. */
  desviarDeTiro(ia) {
    const { c } = ia, chance = ia.estilo === 'lutador' ? .65 : ia.estilo === 'camper' ? .3 : 0; if (!chance || c.esquivando > 0 || c.golpe) return false;
    for (const p of ia.partida.modulos.combate.projeteis?.voando || []) { if (p.quem === c || p.lido?.has(c)) continue; const dx = c.pos.x - p.pos.x, dz = c.pos.z - p.pos.z, n = Math.hypot(p.vel.x, p.vel.z) || 1, ux = p.vel.x / n, uz = p.vel.z / n, f = dx * ux + dz * uz; if (f < 0 || f > n * .32 || Math.abs(dx * uz - dz * ux) > .9) continue; (p.lido ||= new Set()).add(c); if (!ia.golpes.podeFerir(p.quem, c) || !ia.r.chance(chance)) continue; const s = dx * uz - dz * ux > 0 ? 1 : -1; if (ia.golpes.esquivar(c, { x: uz * s, z: -ux * s })) return true; }
    return false;
  },
  // ---- Camper
  /** Alguém chegou perto demais: abre distância por uns segundos e volta a atirar. true = está correndo. */
  abrir(ia, v, d, dt, anda) {
    if (ia.estilo !== 'camper' || !ia.temTiro) return false; const agora = ia.jogo.tempo; if (!(ia.abrindo > 0)) { if (d > 6 || ia.cansou || agora < (ia.tAbriu || 0) || !ia.visto.has(v)) return false; ia.abrindo = 2.6; ia.tAbriu = agora + 7; ia.rumoAbre = ia.longeDe(v.pos, 18); ia.c.ator.nomeAcao === 'Aim' && ia.c.ator.soltar(); ia.tMira = 0; ia.avisoMira?.fim(); ia.avisoMira = null; }
    ia.abrindo -= dt; if (d > 13 || ia.cansou) ia.abrindo = 0; if (ia.abrindo > 0) { anda(ia.rumoAbre, 5, 2); return true; } return false;
  },
  // ---- Carismático
  /** Quem ele pode chamar para o grupo: perto, sem rancor e que tope. */
  quemChamar(ia, K, estado, max) { const { c, partida: P } = ia; return P.tributosVivos.filter((o) => o !== c && o.ia && !o.aliado && !o.bando && !o.duelo && dist(o.pos, c.pos) < max && !o.ia.rancor.has(c) && !ia.rancor.has(o) && !['lutar', 'render', 'coroa', 'espera'].includes(o.ia.estado) && !seDetestam(estado, c.ficha.id, o.ficha.id)).sort((a, b) => dist(a.pos, c.pos) - dist(b.pos, c.pos))[0] || null; },
};
/** Quanto desvia a mais. Quem estudou você lê os seus golpes; quem você estudou é mais fácil de acertar. */
export const reflexo = (ia) => (ia.estilo === 'lutador' ? .3 : ia.estilo === 'camper' ? .1 : 0) + (ia.alvo?.ehJogador ? (ia.c.ficha.estudouVoce ? .1 : 0) - (ia.c.ficha.estudado ? .12 : 0) : 0);
export const alcanceDeBau = (ia) => (ia.estilo === 'sobrevivente' ? 260 : ia.estilo === 'ladrao' ? 190 : 110);
