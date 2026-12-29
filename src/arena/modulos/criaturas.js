// criaturas.js — fauna natural e feras soltas pelos Arquitetos. Cada padrão avisa antes de ferir.
import * as THREE from 'three';
import { createCreatureLOD } from 'guigo-voxel-creature-creator';
import { Combatente } from '../partida.js';
import { Ator } from '../../core/ator.js';
import { amortecer, girarPara, limitar } from '../../core/util.js';
import { nivel01 } from '../../dados/habilidades.js';
import { ESPECIES, PRESAS, RARAS, especie } from '../luta/especies.js';
import { registrarTipos } from '../luta/tipos.js';
import { FUNDO_NADO, dif, dist, rumo } from '../luta/golpes.js';
const MAX = 10, U = Math.PI * 2;
/** Até onde vai uma caça: segundos sem chegar perto nem ferir, segundos no total e metros de onde ela começou. */
const LIMITE = { fauna: { perto: 12, total: 40, longe: 40 }, solta: { perto: 20, total: 70, longe: 70 }, arquiteto: { perto: 25, total: 90, longe: 90 } };
const DESCANSO = 15, ESQUECE = 35;   // depois de desistir: segundos sem caçar ninguém e sem voltar ao mesmo alvo
const RONDA = 25, RONDA_LONGE = 60, RONDA_PAUSA = 60;   // aves ladras: quanto seguem o jogador, a que distância do ninho e quanto descansam
const SEM_CHAO = new Set(['mergulho', 'ladra', 'polvo']);   // voltam para casa do próprio jeito, não andando
/** Ator de criatura com níveis de detalhe (o do núcleo cria sem LOD). */
function atorCriatura(e, { mundo, cena, x, z, rot }) {
  const a = Object.create(Ator.prototype); a.p = createCreatureLOD(e.tipo, e.cfg, { cache: true, distances: [28, 65] }); Object.assign(a, { mundo, cena, ehCriatura: true, raio: e.raio, grupo: a.p.group, altura: a.p.heightMeters * e.escala, rot, vel: new THREE.Vector3(), noChao: true, congelado: false, velAndar: 1.5, velCorrer: e.vel, atual: null, acao: null, nomeAcao: null });
  a.grupo.scale.setScalar(e.escala); a.grupo.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); a.pos = a.grupo.position; a.pos.set(x, mundo.chaoEm(x, z), z); a.grupo.rotation.y = rot; a.mixer = new THREE.AnimationMixer(a.grupo); a.mixer.addEventListener('finished', (ev) => { if (a.acao?.a === ev.action) a._fimAcao(true); }); cena.add(a.grupo); a.laco('Idle', 0); return a;
}
export function instalar(partida) {
  registrarTipos(); const { jogo, mundo, eventos, r, cena } = partida, C = partida.modulos.combate, G = C.golpes, fx = C.fx, bioma = mundo.bioma.id, lista = []; let tFauna = 2, quadro = 0;
  const nav = partida.modulos.tributos?.comando?.nav, livre = (p, a, L) => nav ? nav.livre(p, a, L) : true, seco = (x, z) => nav ? nav.secoPerto(x, z) : { x, z }, vivas = () => lista.filter((c) => c.vivo);
  function criar(id, x, z, { alvo = null, grupo = null } = {}) {
    id = especie(id); const e = ESPECIES[id], ator = atorCriatura(e, { mundo, cena, x, z, rot: r() * U }), c = new Combatente(partida, { ator, ficha: { nome: e.nome, habilidades: {} }, ehCriatura: true, vidaMax: e.vida });
    Object.assign(c, { especie: id, e, fera: !!e.fera, pesada: !!e.pesada, armadura: e.armadura || 0, coresDano: e.coresDano, alvo, grupo, estado: alvo ? 'caca' : 'calma', t: 0, tAt: r.entre(.5, 1.5), casa: { x, z }, ang: r() * U, lado: r() < .5 ? 1 : -1, visivel: true, voo: 0 }); c.ciente = () => c.estado !== 'calma';
    if (['mergulho', 'ladra'].includes(e.padrao)) { c.voo = e.altura || 5; c.estado = alvo ? 'caca' : 'calma'; } if (e.padrao === 'isca') { const l = new THREE.PointLight(0xffb347, 0, 1); c.lume = new THREE.Mesh(new THREE.BoxGeometry(.22, .3, .22), new THREE.MeshBasicMaterial({ color: 0xffc45a, toneMapped: false })); l.dispose?.(); cena.add(c.lume); }
    partida.atores.push(c); lista.push(c); return c;
  }
  /** Solta n criaturas em volta de pos. Devolve a lista. alvo: Combatente a caçar (padrão: o mais próximo). */
  function soltar(id, pos, n = 1, { alvo = null } = {}) {
    const e = ESPECIES[especie(id)], agua = e.padrao === 'polvo', g = {}, l = []; for (const c of lista.filter((c) => c.vivo && !c.fera)) if (vivas().length + n > MAX) sumir(c); n = Math.max(1, Math.min(n, MAX + 2 - vivas().length)); alvo ||= partida.perto(pos, 40, (a) => !a.ehCriatura).sort((a, b) => dist(a.pos, pos) - dist(b.pos, pos))[0] || null;
    for (let i = 0; i < n; i++) { const a = i / n * U; let p = { x: pos.x + Math.sin(a) * (n > 1 ? 1.6 : 0), z: pos.z + Math.cos(a) * (n > 1 ? 1.6 : 0) }; if (agua) p = acharAgua(pos, 24) || p; else if (!['mergulho', 'ladra'].includes(e.padrao)) p = seco(p.x, p.z); const c = criar(id, p.x, p.z, { alvo, grupo: g }); c.solta = true; l.push(c); fx.poeira(c.pos, 8); }
    if (l.length) jogo.audio.tocar('rosnado', { dist: G.distJ(l[0]), vol: 1.3 }); return l;
  }
  function acharAgua(p, R) { for (let k = 0; k < 40; k++) { const a = r() * U, d = r.entre(1, R), x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d; if (mundo.aguaEm(x, z) > FUNDO_NADO) return { x, z }; } return null; }
  function sumir(c) { c.fim = true; if (c.ponto) partida.interacoes?.remover(c.ponto); c.lume?.removeFromParent(); c.ator.dispose(); for (const l of [lista, partida.atores]) { const i = l.indexOf(c); if (i >= 0) l.splice(i, 1); } }
  /** Fauna em volta do jogador: presas de dia, mais feras à noite. */
  function fauna() {
    const j = partida.jogador, n = vivas(); for (const c of [...lista]) if (dist(c.pos, j.pos) > (c.vivo ? 105 : 60) && !(c.solta && c.t < 60 && c.vivo)) sumir(c); if (n.length >= 8 || partida.modulos.tributos?.comando?.banho) return; const feras = n.filter((c) => c.fera).length, quer = partida.noite ? .55 : .26;
    let id = feras < 4 && r.chance(quer) ? r.de(mundo.bioma.criaturas) : r.de(PRESAS[bioma] || PRESAS.floresta); if (r.chance(.035)) id = r.de(RARAS[bioma] || ['serpe']); if (partida.noite && partida.dia > 1 && r.chance(.05) && !n.some((c) => c.e.arquiteto)) id = 'candeeiro'; const e = ESPECIES[especie(id)]; if (e.noturna && !partida.noite) return;
    for (let k = 0; k < 12; k++) { const a = r() * U, d = r.entre(38, 62), x = j.pos.x + Math.sin(a) * d, z = j.pos.z + Math.cos(a) * d; if (Math.hypot(x, z) > mundo.raio - 8 || Math.hypot(x, z) < 30) continue; const fundo = mundo.aguaEm(x, z); if (e.padrao === 'polvo' ? fundo < FUNDO_NADO : fundo > .4) continue; const g = {}, q = e.grupo ? r.int(...e.grupo) : e.padrao === 'presa' && r.chance(.35) ? 2 : 1, s = e.padrao === 'polvo' ? { x, z } : seco(x, z); for (let i = 0; i < q && vivas().length < MAX; i++) criar(id, s.x + i * .9, s.z + (i % 2) * .9, { grupo: g }); return; }
  }
  // ---- toda caça tem fim: o relógio é do grupo, a distância é de cada um
  const limite = (c) => LIMITE[c.e.arquiteto ? 'arquiteto' : c.solta ? 'solta' : 'fauna'], descansa = (c) => jogo.tempo < (c.folga || 0), serve = (c, a) => !(c.ignora?.quem === a && jogo.tempo < c.ignora.ate);
  function iniciarCaca(c) { const g = c.grupo ||= {}; g.ini = g.toque = jogo.tempo; g.acabou = false; for (const x of lista) if (x.grupo === g) x.origem = dist(x.pos, x.casa) > limite(x).longe * .5 ? { x: x.pos.x, z: x.pos.z } : x.casa; }
  function mirarAlvo(c, n) { const g = c.grupo ||= {}, ja = g.ini !== undefined && !g.acabou && lista.some((x) => x.vivo && x.grupo === g && x.estado === 'caca' && x.alvo?.vivo); c.alvo = n; c.estado = 'caca'; if (!ja) iniciarCaca(c); return n; }
  function passou(c) { const g = c.grupo ||= {}, t = jogo.tempo, L = limite(c); if (g.ini === undefined) iniciarCaca(c); if (dist(c.pos, c.alvo.pos) < 3 && noAlcance(c, c.alvo)) g.toque = t; return g.acabou || t - g.toque > L.perto || t - g.ini > L.total || dist(c.pos, c.origem || c.casa) > L.longe; }
  /** Larga a caça (o grupo todo larga junto) e vai para casa. Quem os Arquitetos soltaram vira bicho comum. */
  function desistir(c) {
    (c.grupo ||= {}).acabou = true; c.ignora = { quem: c.alvo, ate: jogo.tempo + ESQUECE }; c.folga = jogo.tempo + DESCANSO; c.alvo = null; c.solta = false; c.t = 0; c.mira = c.arma2 = 0; c.tProg = 0; c.dProg = dist(c.pos, c.casa);
    c.estado = SEM_CHAO.has(c.e.padrao) ? 'calma' : 'volta'; if (partida.fogos.some((f) => f.calor > 0 && dist(f.pos, c.casa) < 8)) c.casa = { x: c.pos.x, z: c.pos.z };
  }
  function voltar(c, dt) {
    const d = dist(c.pos, c.casa); if (d < 4 || c.t > 35) { if (d > 14) c.casa = { x: c.pos.x, z: c.pos.z }; c.estado = 'calma'; return parar(c, dt); }
    if ((c.tProg += dt) > 3) { if (c.dProg - d < 1.5) c.lado *= -1; c.tProg = 0; c.dProg = d; } ir(c, rumo(c.pos, c.casa), c.e.vel * .7, dt);
  }
  /* bicho de chão não caça quem está no alto do farol */ const noAlcance = (c, a) => SEM_CHAO.has(c.e.padrao) || !mundo.farol?.onde(a.pos) || Math.abs(a.pos.y - c.pos.y) < 2.5;
  const alvoDe = (c, R) => descansa(c) ? null : partida.perto(c.pos, R, (a) => !a.ehCriatura && serve(c, a) && noAlcance(c, a) && !(a.escondido && dist(a.pos, c.pos) > 4)).sort((a, b) => dist(a.pos, c.pos) - dist(b.pos, c.pos))[0] || null;
  /** Anda no rumo dado desviando do que houver, sempre de frente. O desvio escolhido vale um instante, para o corpo não ficar trocando de lado; quem precisa dar meia-volta gira antes de andar. */
  function ir(c, ang, v, dt) { const p = c.pos; if (c.efeitos.lento > 0) v *= .5; if ((c.tDesvio = (c.tDesvio || 0) - dt) <= 0 || !livre(p, ang + (c.desvio || 0), .9)) { c.tDesvio = .3; c.desvio = 0; for (const s of [0, .5, -.5, 1, -1, 1.6, -1.6, 2.4]) if (livre(p, ang + s * c.lado, .9)) { c.desvio = s * c.lado; break; } }
    const a = ang + c.desvio; if (Math.cos(a - c.ator.rot) < 0) v *= .15; c.ator.mover(Math.sin(a), Math.cos(a), v, dt); }
  const parar = (c, dt) => c.ator.mover(0, 0, 0, dt);
  const golpe = (c, x) => G.iniciar(c, { alvo: c.alvo, cfg: { dano: c.e.dano, alcance: c.e.alcance, cone: 90, prep: .62, recup: .7, empurrao: 3, sangra: c.e.sangra || 0, veneno: c.e.veneno || 0, avanco: 3.5, ...x } });
  const P = {
    presa(c, dt) {
      const e = c.e; c.tOlho = (c.tOlho || 0) - dt; if (c.tOlho <= 0) { c.tOlho = .3; const v = partida.perto(c.pos, e.medo * 1.5, (a) => !a.ehCriatura || a.fera).sort((a, b) => dist(a.pos, c.pos) - dist(b.pos, c.pos))[0]; if (v) { const d = dist(v.pos, c.pos), k = e.medo * (v.agachado || v.escondido ? .42 : v.correndo ? 1.4 : .8) * (1 - .45 * nivel01(v.hab, 'furtividade')); if (d < k) { if (c.estado !== 'foge') jogo.audio.tocar('passo', { dist: G.distJ(c), vol: 2 }); c.estado = 'foge'; c.t = 0; c.alvo = v; } else if (d < k * 1.4 && c.estado === 'calma') { c.estado = 'atenta'; c.t = 0; c.alvo = v; } } }
      if (c.estado === 'foge') { const a = c.alvo ? rumo(c.alvo.pos, c.pos) : c.ang; ir(c, a + Math.sin(c.t * 2.6 + c.lado) * .55, e.vel, dt); if (e.voa) { c.voo = Math.min(5, c.voo + dt * 2.4); c.ator.laco('Fly', .1); } if (c.t > 6 || (c.alvo && dist(c.alvo.pos, c.pos) > e.medo * 2.6)) { c.estado = 'calma'; c.alvo = null; } }
      else { if (c.voo) c.voo = Math.max(0, c.voo - dt * 2); if (c.estado === 'atenta') { parar(c, dt); if (c.alvo) c.ator.rot = girarPara(c.ator.rot, rumo(c.pos, c.alvo.pos), 5, dt); if (c.t > 2.5) c.estado = 'calma'; } else passear(c, dt); }
    },
    // cerca o alvo, um de cada vez ataca; perde a coragem quando sobram poucos
    matilha(c, dt) {
      if (!cacar(c, dt, partida.noite ? 24 : 16)) return; const v = c.alvo, d = dist(c.pos, v.pos), irmaos = lista.filter((x) => x.vivo && x.grupo === c.grupo), i = irmaos.indexOf(c); if (c.vida < c.vidaMax * .3 && irmaos.length === 1 && !c.e.arquiteto) { c.estado = 'recua'; c.t = 0; return; }
      const atacando = irmaos.some((x) => x !== c && (x.golpe || x.saltando)); if (d > 7) return ir(c, rumo(c.pos, v.pos), c.e.vel, dt); c.tAt -= dt; if (c.uivo === undefined && d < 9) { c.uivo = 1; jogo.audio.tocar('rosnado', { dist: G.distJ(c) }); }
      const g = c.grupo || (c.grupo = {}); if (!g.vez?.vivo || g.vez.tAt > 0 || jogo.tempo > g.ate) { const p = irmaos.filter((x) => x.tAt <= 0); g.vez = p.length ? r.de(p) : null; g.ate = jogo.tempo + 3.5; }
      if (g.vez === c && !atacando) { if (d < 2.6) { if (golpe(c, { prep: .58, alcance: 1.75, avanco: 9 })) { c.tAt = r.entre(1.3, 2.4); c.lado *= -1; } } else ir(c, rumo(c.pos, v.pos), c.e.vel * .9, dt); return; }
      const a = i / irmaos.length * U + jogo.tempo * .35 * c.lado, R = c.e.furtiva ? 5 : 3.7, tx = v.pos.x + Math.sin(a) * R, tz = v.pos.z + Math.cos(a) * R, q = Math.hypot(tx - c.pos.x, tz - c.pos.z); if (q > .6) ir(c, Math.atan2(tx - c.pos.x, tz - c.pos.z), q > 2.5 ? c.e.vel * .75 : 2, dt); else { parar(c, dt); c.ator.rot = girarPara(c.ator.rot, rumo(c.pos, v.pos), 8, dt); }
    },
    // raspa o chão, marca o corredor e dispara em linha reta; se bater numa árvore, fica tonto
    investida(c, dt) {
      if (c.corre) { c.corre.t += dt; const f = c.ator.frente(), k = c.corre; if (!livre(c.pos, c.ator.rot, .7)) { c.corre = null; c.efeitos.atordoado = 2.4; c.ator.tocar('Hit'); fx.tremer(.25, c.pos); fx.poeira(c.pos, 14); jogo.audio.tocar('acerto', { dist: G.distJ(c), tom: .6 }); return; } c.ator.mover(f.x, f.z, 9.5, dt, { girar: false }); if ((c.poe = (c.poe || 0) + dt) > .1) { c.poe = 0; fx.poeira(c.pos, 3); } for (const v of partida.perto(c.pos, 1.25, (a) => a !== c && !a.ehCriatura)) if (!k.ja.has(v)) { if (v.invulneravel > 0) { G.acertar(c, v, 1, {}); continue; } k.ja.add(v); G.acertar(c, v, c.e.dano, { empurrao: 9, imparavel: !v.escudo, derruba: .7, forte: true }); } if (k.t > 1.15) { c.corre = null; c.tAt = r.entre(1.4, 2.6); } return; }
      if (c.mira) { c.mira -= dt; parar(c, dt); if (c.mira > .3) c.ator.rot = girarPara(c.ator.rot, rumo(c.pos, c.alvo.pos), 6, dt); if (c.mira <= 0) { c.mira = 0; c.corre = { t: 0, ja: new Set() }; } return; }
      if (!cacar(c, dt, c.solta ? 26 : c.e.territorio || 10)) return; const d = dist(c.pos, c.alvo.pos); c.tAt -= dt; if (d <= 8) c.ator.rot = girarPara(c.ator.rot, rumo(c.pos, c.alvo.pos), 5, dt); if (d < 2 && c.tAt < .6) { golpe(c, { prep: .6, alcance: 1.6, empurrao: 5, dano: c.e.dano * .6 }); c.tAt = 1.6; } else if (c.tAt <= 0 && d < 13) { c.mira = 1.05; fx.avisar(c, 1.05, { faixa: { comp: 10, larg: 1.5 } }); jogo.audio.tocar('rosnado', { dist: G.distJ(c), tom: 1.2 }); } else if (d > 8) ir(c, rumo(c.pos, c.alvo.pos), c.e.vel, dt); else parar(c, dt);
    },
    // espera no mato; chocalha, marca o alcance e salta
    bote(c, dt) {
      if (c.salto) { c.salto.t += dt; const f = c.salto; c.ator.mover(f.x, f.z, f.v, dt, { girar: false }); c.voo = Math.sin(Math.min(1, f.t / .34) * Math.PI) * .5; if (!f.ja && f.t > .12) for (const v of partida.perto(c.pos, 1.15, (a) => a !== c && !a.ehCriatura)) { f.ja = true; G.acertar(c, v, c.e.dano, { empurrao: 3, veneno: c.e.veneno, sangra: c.e.sangra }); break; } if (f.t > .34) { c.salto = null; c.voo = 0; c.tAt = r.entre(1.8, 3); c.efeitos.atordoado = .55; } return; }
      if (c.alvo && !c.alvo.vivo) { c.alvo = null; c.arma2 = 0; c.estado = 'calma'; } if (c.alvo && !c.arma2 && passou(c)) return desistir(c);
      const n = c.alvo ? null : alvoDe(c, c.e.tocaia ? 6 : 10), v = c.alvo || (n && mirarAlvo(c, n)); if (!v) return c.e.tocaia ? parar(c, dt) : passear(c, dt); const d = dist(c.pos, v.pos), L = c.e.bote; if (d > (c.solta ? 40 : 14) && !c.arma2) return desistir(c); c.estado = 'caca'; if (c.arma2) { c.arma2 -= dt; parar(c, dt); c.ator.laco('Coil'); if (c.arma2 > .16) c.ator.rot = girarPara(c.ator.rot, rumo(c.pos, v.pos), 7, dt); if (c.arma2 <= 0) { c.arma2 = 0; const f = c.ator.frente(); c.salto = { x: f.x, z: f.z, v: Math.min(L, d + .6) / .34, t: 0 }; c.ator.tocar('Attack', { vel: 2.4 }); jogo.audio.tocar('esquiva', { dist: G.distJ(c), tom: 1.4 }); } return; }
      c.tAt -= dt; if (d < L && c.tAt <= 0) { c.arma2 = .8; fx.avisar(c, .8, { faixa: { comp: L, larg: .8 } }); jogo.audio.chiado(5200, .75, { f2: 6800, q: 6, vol: .22 / (1 + (G.distJ(c) / 9) ** 2) }); } else if (d > L * .85) ir(c, rumo(c.pos, v.pos), c.e.vel, dt); else if (d < L * .5) ir(c, rumo(v.pos, c.pos), c.e.vel * .7, dt); else parar(c, dt);
    },
    // vem em zigue-zague, ronda de perto e se vira para fechar as pinças
    rasteiro(c, dt) { if (!cacar(c, dt, 9)) return; const v = c.alvo, d = dist(c.pos, v.pos), a = rumo(c.pos, v.pos); c.tAt -= dt; if (d > 2.4) return ir(c, a + Math.sin(jogo.tempo * 1.4 + c.lado) * .9, c.e.vel, dt); if (c.tAt <= 0) { if (golpe(c, { prep: .72, alcance: 1.8, cone: 100 })) c.tAt = r.entre(1.2, 2.2); } else ir(c, a + 1.57 * c.lado, 1.3, dt); },
    // plana em círculo, marca o chão e mergulha; errando, fica no chão um instante
    mergulho(c, dt) {
      const H = c.e.altura; if (c.alvo && !c.alvo.vivo) { c.alvo = null; c.estado = 'calma'; } if (c.alvo && !c.desce && !(c.pousa > 0) && passou(c)) desistir(c);
      const n = !c.alvo && (c.solta || partida.noite || r.chance(.004)) ? alvoDe(c, 30) : null, v = c.alvo || (n && mirarAlvo(c, n)); c.ator.laco(c.desce || c.pousa ? 'Glide' : 'Fly', .2);
      if (c.pousa > 0) { c.pousa -= dt; c.voo = Math.max(0, c.voo - dt * 14); parar(c, dt); if (c.pousa <= 0) c.tAt = r.entre(3, 5); return; }
      if (c.desce) { const k = c.desce; k.t += dt; if (k.t < k.av) { planar(c, k.p, 5, 4, dt); if (k.t < k.av - .4 && v) k.p = { x: v.pos.x, z: v.pos.z }, k.marca && (k.marca.circulo.pos = k.p); return; } const u = (k.t - k.av) / .42; if (!k.de) { k.de = { x: c.pos.x, z: c.pos.z }; jogo.audio.tocar('esquiva', { dist: G.distJ(c), tom: .7, vol: 1.6 }); } if (dist(k.de, k.p) > .5) c.ator.rot = girarPara(c.ator.rot, rumo(k.de, k.p), 18, dt); c.pos.x = k.de.x + (k.p.x - k.de.x) * u; c.pos.z = k.de.z + (k.p.z - k.de.z) * u; c.voo = H * (1 - u * u); c.pos.y = mundo.chaoEm(c.pos.x, c.pos.z); if (u >= 1) { c.voo = .1; c.desce = null; fx.poeira(c.pos, 12); fx.tremer(.16, c.pos); let n = 0; for (const x of partida.perto(c.pos, 1.7, (a) => a !== c && !a.ehCriatura)) n += G.acertar(c, x, c.e.dano, { empurrao: 6, sangra: .3, forte: true }) > 0 ? 1 : 0; if (!n) { c.pousa = 1.9; c.efeitos.atordoado = 1.2; } else c.tAt = r.entre(3, 5); } return; }
      c.voo = amortecer(c.voo, H, 1.2, dt); planar(c, v ? v.pos : c.casa, 8, c.e.vel * .6, dt); c.tAt -= dt; if (v && c.tAt <= 0 && dist(c.pos, v.pos) < 14) { const p = { x: v.pos.x, z: v.pos.z }; c.desce = { t: 0, av: 1.15, p, marca: fx.avisar(c, 1.55, { circulo: { pos: p, raio: 1.7 } }) }; jogo.audio.nota(1300, .5, { f2: 700, onda: 'sawtooth', vol: .1 }); } if (v && dist(c.pos, v.pos) > 45) desistir(c);
    },
    // ronda o jogador por um tempo, desce e leva um item; depois volta ao ninho e descansa. Derrubada, devolve
    ladra(c, dt) {
      const j = partida.jogador, inv = partida.modulos.inventario; c.ator.laco('Fly', .2); if (c.rouba) { c.rouba.t += dt; const d = dist(c.pos, j.pos); ir2(c, rumo(c.pos, j.pos), Math.min(c.e.vel, d / .12), dt); c.voo = amortecer(c.voo, 1.1, 2.4, dt); if (d < .9 && c.voo < 1.7) { c.rouba = null; if (j.golpe || j.bloqueando || j.invulneravel > 0) { fx.estilhacos({ ...c.pos, x: c.pos.x, y: c.pos.y + 1.4, z: c.pos.z }, '#2a2a33', 6); } else { const ops = (inv?.espacos || []).filter((e) => e && !inv.equipado?.(e) && ['fruta', 'baga', 'racao', 'carneCrua', 'carneAssada', 'peixe', 'atadura', 'raiz'].includes(e.id)); if (ops.length) { const e = r.de(ops); inv.remover(e.id, 1); c.leva = e.id; jogo.ui.aviso(`${c.nome} roubou da sua bolsa: ${item(e.id)}`, 'ruim'); jogo.audio.tocar('erro'); } else G.acertar(c, j, c.e.dano, {}); } c.estado = 'foge'; c.t = 0; } else if (c.rouba?.t > 5) { c.rouba = null; largaRonda(c); } return; }
      if (c.estado === 'foge') { ir2(c, rumo(j.pos, c.pos) + .3, c.e.vel, dt); c.voo = amortecer(c.voo, 7, .8, dt); if (c.t > 9) { c.estado = 'calma'; largaRonda(c); } return; } c.voo = amortecer(c.voo, 6, 1, dt); const d = dist(c.pos, j.pos); if (!c.segue && !descansa(c) && d < 34) { c.segue = jogo.tempo; c.tAt = 1; } if (c.segue && (d > 34 || jogo.tempo - c.segue > RONDA || dist(c.pos, c.casa) > RONDA_LONGE)) largaRonda(c);
      planar(c, c.segue ? j.pos : c.casa, 9, 4.5, dt); c.tAt -= dt; if (c.segue && c.tAt < -8 && d < 14 && !j.escondido && !partida.modulos.tributos?.comando?.banho) { c.rouba = { t: 0 }; c.tAt = 20; fx.sinal(c, '!', { dur: 1.5 }); jogo.audio.nota(900, .2, { f2: 640, onda: 'sawtooth', vol: .1 }); jogo.audio.nota(860, .2, { f2: 600, onda: 'sawtooth', vol: .1, em: .28 }); }
    },
    // só na água: espreita, emerge e agarra
    polvo(c, dt) {
      const p = c.pos, f = mundo.aguaEm(p.x, p.z), nivel = mundo.alturaEm(p.x, p.z) + f, v = presaDagua(c), sobe = c.golpe || c.tona > 0; c.tona = Math.max(0, (c.tona || 0) - dt); p.y = amortecer(p.y, sobe ? nivel - .35 : nivel - Math.min(f, 1.5), 4, dt); c.ator.congelado = true; c.ator.noChao = true;
      const nadar = (a, k) => { const x = p.x + Math.sin(a) * k * dt, z = p.z + Math.cos(a) * k * dt; if (mundo.aguaEm(x, z) > .9) { p.x = x; p.z = z; } c.ator.rot = girarPara(c.ator.rot, a, 5, dt); c.ator.laco(c.ator.tem('Swim') ? 'Swim' : 'Walk'); }; if (c.golpe) return; if (!v) { c.ang += Math.sin(jogo.tempo * .5) * dt; if (mundo.aguaEm(p.x + Math.sin(c.ang) * 2, p.z + Math.cos(c.ang) * 2) < .9) c.ang += 2 * dt * 3; return nadar(c.ang, .8); }
      const d = dist(p, v.pos); c.tAt -= dt; if (d > c.e.bote * .85) nadar(rumo(p, v.pos), c.e.vel); else { c.ator.rot = girarPara(c.ator.rot, rumo(p, v.pos), 6, dt); if (c.tAt <= 0) { c.tona = 2; fx.estilhacos({ x: p.x, y: nivel, z: p.z }, ['#bfe3ee', '#ffffff'], 16, { sobe: 4 }); jogo.audio.tocar('agua', { dist: G.distJ(c) }); golpe(c, { prep: .95, alcance: c.e.bote, cone: 70, avanco: 0, aoImpacto: (q, g) => { const n = G.contato(q, g); if (n && c.e.agarra && v.vivo && !(v.invulneravel > 0)) { v.preso = c.e.agarra; const a = rumo(v.pos, p); v.ator.empurrar(Math.sin(a) * 7, Math.cos(a) * 7); if (v.ehJogador) jogo.ui.aviso('A criatura prendeu você!', 'ruim', 1.5); } return n; } }); c.tAt = r.entre(2.4, 3.8); } }
    },
    // uma luz mansa no escuro, parecida com um presente; chegue perto e ela ergue a cabeça
    isca(c, dt) {
      const v = c.alvo?.vivo && c.estado === 'caca' ? c.alvo : alvoDe(c, c.solta ? 14 : 7.5); if (c.lume) { const o = c.pos, f = c.ator.frente(), k = c.estado === 'caca'; c.lume.position.set(o.x + f.x * .95, o.y + c.ator.altura + (k ? .1 : -.15 + Math.sin(jogo.tempo * 1.3) * .06), o.z + f.z * .95); c.lume.rotation.y = jogo.tempo; c.lume.material.color.set(k ? 0xff4a2c : 0xffc45a); c.lume.scale.setScalar(k ? 1.25 : 1); }
      if (c.estado !== 'caca') { parar(c, dt); if (v) { c.estado = 'caca'; c.alvo = v; c.t = 0; c.tAt = .4; jogo.audio.nota(220, 1.2, { f2: 880, onda: 'sawtooth', vol: .16 }); jogo.audio.tocar('rosnado', { tom: 1.8, dist: G.distJ(c) }); fx.tremer(.2, c.pos); if (v.ehJogador) jogo.ui.aviso('Não era um presente, era uma criatura! Fuja ou lute', 'ruim', 4); } return; } P.investida(c, dt); if (!c.alvo && c.estado === 'caca') c.estado = 'calma';
    },
    // pernas altas e foices: varre em círculo; o meio, entre as pernas, é o ponto cego do golpe reto
    giro(c, dt) { if (!cacar(c, dt, 22)) return; const v = c.alvo, d = dist(c.pos, v.pos); c.tAt -= dt; if (d > 2.5) return ir(c, rumo(c.pos, v.pos), c.e.vel, dt); c.ator.rot = girarPara(c.ator.rot, rumo(c.pos, v.pos), 4, dt); parar(c, dt); if (c.tAt <= 0) { const g = r.chance(.45) || partida.perto(c.pos, 3, (a) => !a.ehCriatura).length > 1; if (golpe(c, g ? { clipe: 'Giro', prep: 1.05, recup: 1.1, alcance: 2.9, cone: 360, dano: c.e.dano * 1.15, empurrao: 7, avanco: 0, forte: true } : { prep: .7, alcance: 2.5, cone: 55, avanco: 2 })) c.tAt = r.entre(1.3, 2.3); } },
  };
  const item = (id) => (partida.jogo, { fruta: 'uma fruta', baga: 'bagas', racao: 'uma ração', carneCrua: 'carne', carneAssada: 'carne assada', peixe: 'um peixe', atadura: 'uma atadura', raiz: 'uma raiz' }[id] || 'algo seu');
  function ir2(c, a, v, dt) { c.ator.rot = girarPara(c.ator.rot, a, 6, dt); c.pos.x += Math.sin(a) * v * dt; c.pos.z += Math.cos(a) * v * dt; c.pos.y = mundo.chaoEm(c.pos.x, c.pos.z); }
  function planar(c, p, R, v, dt) { const a = rumo(p, c.pos) + v / R * dt * c.lado, d = dist(p, c.pos), q = amortecer(d, R, 1, dt), k = Math.min(1, v * 2 * dt / Math.max(.01, Math.hypot(p.x + Math.sin(a) * q - c.pos.x, p.z + Math.cos(a) * q - c.pos.z))), nx = c.pos.x + (p.x + Math.sin(a) * q - c.pos.x) * k, nz = c.pos.z + (p.z + Math.cos(a) * q - c.pos.z) * k; c.ator.rot = girarPara(c.ator.rot, Math.atan2(nx - c.pos.x, nz - c.pos.z), 9, dt); c.pos.x = nx; c.pos.z = nz; c.pos.y = mundo.chaoEm(nx, nz); }
  function passear(c, dt) { c.tP = (c.tP || 0) - dt; if (c.tP <= 0) { c.tP = r.entre(2, 5); c.andando = r.chance(.55); c.ang = dist(c.pos, c.casa) > 14 ? rumo(c.pos, c.casa) : r() * U; } if (c.andando) ir(c, c.ang, 1.2, dt); else parar(c, dt); }
  /** Procura alvo; devolve true se há um a perseguir. */
  function cacar(c, dt, R) {
    if (c.estado === 'recua') { const de = c.alvo?.pos || c.medo; if (de) ir(c, rumo(de, c.pos), c.e.vel, dt); else parar(c, dt); if (c.t > 6) desistir(c); return false; } c.tV = (c.tV || 0) - dt; const fogo = partida.fogos.find((f) => f.calor > 0 && dist(f.pos, c.pos) < 6); if (fogo && !c.e.arquiteto) { c.alvo ||= alvoDe(c, 20); c.medo = fogo.pos; c.estado = 'recua'; c.t = 3; return false; }
    if (c.tV <= 0) { c.tV = .4; const n = alvoDe(c, c.alvo ? R * .5 : R); if (n && (!c.alvo?.vivo || dist(n.pos, c.pos) < dist(c.alvo.pos, c.pos) * .6)) { mirarAlvo(c, n); for (const x of lista) if (x.vivo && x.grupo === c.grupo && !x.alvo && x.estado !== 'volta') { x.alvo = n; x.estado = 'caca'; } } if (c.alvo && !c.alvo.vivo) { c.alvo = null; c.estado = 'calma'; } }
    if (c.alvo && (passou(c) || dist(c.alvo.pos, c.pos) > (c.solta ? 60 : R * 2.2))) { desistir(c); return false; }
    if (!c.alvo) { passear(c, dt); return false; } return true;
  }
  function largaRonda(c) { c.segue = 0; c.folga = jogo.tempo + RONDA_PAUSA; }
  /** Quem o polvo persegue: só gente na água, e também por tempo limitado. */
  function presaDagua(c) {
    if (c.alvo && !(c.alvo.vivo && dist(c.alvo.pos, c.pos) < 22)) { c.alvo = null; c.estado = 'calma'; } if (c.alvo && !c.golpe && passou(c)) desistir(c); if (c.alvo || descansa(c)) return c.alvo;
    const n = partida.perto(c.pos, 13, (a) => !a.ehCriatura && serve(c, a) && mundo.aguaEm(a.pos.x, a.pos.z) > .35)[0]; return n ? mirarAlvo(c, n) : null;
  }
  eventos.em('dano', ({ alvo: c, origem: o }) => { if (o.quem?.e && o.quem.grupo && !o.continuo) o.quem.grupo.toque = jogo.tempo; if (!c.e || !c.vivo || !o.quem || o.quem === c) return; if (c.e.padrao === 'presa') { c.estado = 'foge'; c.t = 0; c.alvo = o.quem; return; } if (c.e.padrao === 'ladra') { c.rouba = null; c.estado = 'foge'; c.t = 0; return; }
    if (o.continuo) return;   /* sangrar não reacende a briga; um novo golpe, sim */
    c.grupo ||= {}; c.alvo = o.quem; for (const x of lista) if (x.vivo && x.grupo === c.grupo && (x === c || !x.alvo)) { x.alvo ||= o.quem; x.estado = 'caca'; x.folga = 0; x.ignora = null; } iniciarCaca(c); });
  eventos.em('morte', ({ quem: c, por, origem }) => {
    if (!c.e) return; c.tMorte = 0; c.corre = c.salto = c.desce = null; c.lume?.removeFromParent(); const limpo = origem?.tipo === 'flecha' || origem?.surpresa, saque = c.e.solta.map((s) => ({ ...s, n: s.id === 'couro' || s.id === 'pena' ? Math.max(1, Math.round(s.n * (limpo ? 1.5 : 1))) : s.n })); if (c.leva) saque.push({ id: c.leva, n: 1 }); if (!saque.length || c.nadando) return;
    c.ponto = partida.interacoes?.add({ pos: c.pos, raio: 1.9, segurar: 1.5 * (1 - .4 * nivel01(partida.jogador.hab, 'forrageio')), texto: `Pegar carne e couro: ${c.nome.toLowerCase()} (segure)`, quando: () => !partida.ocupado && !c.colhido, acao: () => { c.colhido = true; const inv = partida.modulos.inventario; for (const s of saque) { if (inv?.dar) inv.dar(s.id, s.n); else inv?.soltar?.(c.pos, [s]); eventos.emitir('coletou', s); } jogo.audio.tocar('coletar'); if (limpo) jogo.ui.aviso('Boa caçada! Você aproveitou mais couro e penas', 'bom', 3); partida.barulho(c.pos, 5, partida.jogador); setTimeout(() => { if (!c.fim) sumir(c); }, 400); } });
  });
  return {
    lista, soltar, especies: ESPECIES, criar, get vivas() { return vivas(); },
    atualizar(dt0) {
      if (partida.fase !== 'jogo') return; const dt = dt0 * C.ritmo, j = partida.jogador; quadro++; tFauna -= dt0; if (tFauna <= 0) { tFauna = 3.2; fauna(); }
      for (let i = lista.length - 1; i >= 0; i--) {
        const c = lista[i], a = c.ator; if (!c) continue; const d = dist(c.pos, j.pos); if (!c.vivo) { c.tMorte += dt; if (c.voo > 0) { c.voo = Math.max(0, c.voo - dt * 9); } if (c.tMorte < 3) { a.atualizar(dt, jogo.camera); a.grupo.position.y = c.pos.y; elevar(c); } else if (c.tMorte > 90) sumir(c); continue; }
        const passo = d < 35 ? 1 : d < 60 ? 3 : 6; c.acum = (c.acum || 0) + C.tempoDe(c, dt); if ((quadro + i) % passo && !c.golpe) continue; const k = Math.min(.25, c.acum); c.acum = 0; c.t += k; baixar(c); if (c.preso > 0 || c.efeitos.atordoado > 0) { c.corre = null; if (!c.pousa && !(c.voo > 1)) a.mover(0, 0, 0, k); if (c.pousa > 0) P[c.e.padrao](c, k); } else if (c.golpe && c.e.padrao !== 'polvo') a.mover(0, 0, 0, k, { animar: false }); else if (c.estado === 'volta' && !c.corre && !c.salto) voltar(c, k); else P[c.e.padrao](c, k); if (c.fim) continue; const px = c.pos.x, pz = c.pos.z; a.atualizar(k, jogo.camera); a.velMundo = { x: (px - (c.px ?? px)) / Math.max(k, .001), z: (pz - (c.pz ?? pz)) / Math.max(k, .001) }; c.px = px; c.pz = pz; elevar(c); a.grupo.visible = d < 120;
      }
    },
    sair() { for (const c of [...lista]) sumir(c); },
  };
  // o corpo voa por cima da posição lógica: os filhos sobem, pos fica no chão
  function elevar(c) { const g = c.ator.grupo, h = c.voo / c.e.escala; if (h === c.hv) return; const k = h - (c.hv || 0); for (const f of g.children) if (!f.isSkinnedMesh) f.position.y += k; c.hv = h; }
  function baixar(c) { if (!c.hv) return; for (const f of c.ator.grupo.children) if (!f.isSkinnedMesh) f.position.y -= c.hv; c.hv = 0; }
}
