// tributos.js — os 23 rivais: corrida à Coroa, IA perto do jogador, simulação barata longe dele e o ritmo dramático da edição.
import { temClipes } from '../../core/rosto.js';
import { ITENS } from '../../dados/itens.js';
import { uniformeArena } from '../../dados/tributos.js';
import { limitar } from '../../core/util.js';
import { nivel01 } from '../../dados/habilidades.js';
import { Navegador } from '../luta/navegar.js';
import { Cerebro } from '../luta/cerebro.js';
import { Aliancas } from '../luta/alianca.js';
import { beiras } from '../luta/necessidades.js';
import { FUNDO_NADO, dist, rumo } from '../luta/golpes.js';
const LONGE = 70;
// quantos deveriam estar vivos, por horas de jogo desde o começo (1 h ≈ 17,5 s)
const CURVA = [[0, 24], [1.5, 22], [4.5, 17.5], [12, 15.5], [24, 12.5], [36, 9], [48, 6.2], [58, 4], [66, 2.5], [74, 1]];
export async function instalar(partida) {
  const { jogo, mundo, eventos, r } = partida, combate = partida.modulos.combate, nav = new Navegador(mundo), rivais = [], margens = beiras(mundo, nav); let horas = 0, tComeco = 0, comecou = false, quadro = 0;
  const K = {
    nav, fervor: 1, banho: false, rivais, metaBanho: r.int(5, 8),
    lider: (c) => c.bando ? rivais.find((x) => x.vivo && x.bando === c.bando) : null,
    ponto(p, a, b) { if (mundo.pontoLivre) { const q = mundo.pontoLivre(r, { min: 20, max: nav.R - 12 }); if (q && dist(q, p) >= a) return nav.secoPerto(q.x, q.z); } const g = r() * 6.283, d = r.entre(a, b), R = nav.R - 12; let x = p.x + Math.sin(g) * d, z = p.z + Math.cos(g) * d; const n = Math.hypot(x, z); if (n > R) { x *= R / n; z *= R / n; } return nav.secoPerto(x, z); },
    /** Para onde vai quem patrulha: ao acaso, ou atrás de alguém quando a edição esfria. */
    destinoDe(c) { const f = K.fervor, vivos = partida.tributosVivos, caça = c.ia.p.agressividade * .5 + (f - 1) * .9 + (vivos.length <= 3 ? 1.5 : vivos.length <= 5 ? .5 : 0) - c.ia.p.cautela * .15; if (r.chance(limitar(caça, 0, .95))) { const a = vivos.filter((x) => x !== c && c.ia.hostil(x)).sort((x, y) => dist(x.pos, c.pos) - dist(y.pos, c.pos)).slice(0, 4), v = a.length && r.de(a); if (v) { const e = vivos.length <= 3 ? 3 : f > 1.5 ? 6 : 18; return nav.secoPerto(v.pos.x + r.entre(-e, e), v.pos.z + r.entre(-e, e)); } } return K.ponto(c.pos, 18, 55); },
    recanto(c) { const l = (mundo.esconderijos || []).map((e) => e.pos || e).filter((e) => dist(e, c.pos) < 45 && !rivais.some((x) => x !== c && x.vivo && dist(x.ia.destino || x.pos, e) < 12)); const e = l.length ? r.de(l) : K.ponto(c.pos, 6, 20); return nav.secoPerto(e.x, e.z); },
    esconderijo(c) { const l = (mundo.esconderijos || []).map((e) => e.pos || e).filter((e) => dist(e, c.pos) < 35); return l.length ? nav.secoPerto(r.de(l).x, r.de(l).z) : null; },
    /** Beira d'água mais próxima, de preferência longe de `v`. null = arena sem água (bebe neve derretida ali mesmo). */
    agua(c, v = null) { let m = null, md = 1e9; for (const p of margens) { const d = dist(p, c.pos) - (v ? Math.min(20, dist(p, v.pos)) * .6 : 0); if (d < md) { md = d; m = p; } } return m && { x: m.x, z: m.z }; },
    /** No máximo dois (um, se você intimida) atacam o jogador ao mesmo tempo. */
    podeAtacar(c, v) { if (!v.ehJogador) return true; const n = rivais.filter((x) => x !== c && x.vivo && x.ia.alvo === v && (x.golpe || x.ia.tMira > 0)).length; return n < (partida.entrevista.intimidacao > .6 ? 1 : 2); },
    visivel: (c) => { const j = partida.jogador, d = dist(c.pos, j.pos); return d < 90 && Math.abs(Math.atan2(Math.sin(rumo(j.pos, c.pos) - j.controle.cam.giro), Math.cos(rumo(j.pos, c.pos) - j.controle.cam.giro))) < 1; },
  };
  K.alianca = new Aliancas(partida, K); const elenco = jogo.estado.elenco.filter((t) => !t.ehJogador), ordem = r.embaralhar(elenco.map((_, i) => i + 1));
  for (let i = 0; i < elenco.length; i++) {
    const p = mundo.pedestais[ordem[i] % mundo.pedestais.length], c = combate.criarCombatente(elenco[i], { x: p.x, z: p.z, rot: p.rot }); c.ator.pos.y = mundo.chaoEm(p.x, p.z); c.itens = []; c.visivel = true; new Cerebro(partida, c, K);
    /* mesma regra de queda do jogador: quem cai do farol se machuca (no resto da arena os rivais seguem sem dano de queda) */ c.ator.aoPousar = (v) => { if (v > 10.5 && !c.nadando && c.vivo && !c.distante && mundo.farol?.raio(c.pos) < 9) { combate.fx.poeira(c.pos, 10); c.receberDano((v - 10.5) * 8 * (1 - nivel01(c.hab, 'agilidade') * .5), { tipo: 'queda' }); c.efeitos.lento = Math.max(c.efeitos.lento, 1.5); } };
    K.alianca.pontos(c); rivais.push(c); if (i % 6 === 5) await null;
  }
  // Prepara, ainda no carregamento, as animações das armas que cada silhueta deve pegar primeiro: feitas na hora, travavam o jogo a cada baú aberto.
  const inicio = performance.now(), fila = []; for (const id of ['faca', 'lanca', 'espada', 'bastao', 'arco', 'machado', 'besta', 'espadao']) for (const c of [partida.jogador, ...rivais]) if (c?.ator?.p.updateConfig && (c.ehJogador || c.ia.preferidas(1).includes(id) || c.ia.preferidas(2).includes(id) || c.ia.preferidas(3).includes(id))) fila.push([c, ITENS[id].modelo]);
  const mexidos = new Set(); let feitos = 0; for (const [c, m] of fila) { if (performance.now() - inicio > 5000) break; if (temClipes({ ...c.ator.p.config, rightWeapon: m, leftWeapon: null })) continue; c.ator.vestir({ rightWeapon: m, leftWeapon: null }); mexidos.add(c); if (++feitos % 4 === 0) await new Promise((ok) => setTimeout(ok)); }
  if (import.meta.env?.DEV) window.__carga = [Math.round(performance.now() - inicio), feitos];
  for (const c of mexidos) combate.equipar(c, c.arma);
  // bando dos caçadores e pares do mesmo distrito que confiam um no outro
  const fortes = rivais.filter((c) => c.ia.p.agressividade >= .7 && c.distrito !== partida.jogador.distrito).sort((a, b) => b.ficha.nota - a.ficha.nota).slice(0, 3); if (fortes.length === 3) fortes.forEach((c) => { c.bando = 'cacadores'; });
  for (const c of rivais) if (!c.bando && c.ia.p.lealdade >= .5 && c.distrito !== partida.jogador.distrito) { const o = rivais.find((x) => x !== c && !x.bando && x.distrito === c.distrito && x.ia.p.lealdade >= .4); if (o) c.bando = o.bando = 'd' + c.distrito; }
  const parceiro = rivais.find((c) => c.distrito === partida.jogador.distrito);
  eventos.em('barulho', (b) => { for (const c of rivais) if (c.vivo && dist(c.pos, b.pos) < b.raio) c.ia.ouvir(b); });
  eventos.em('dano', ({ alvo, q, origem }) => { if (alvo.ia && alvo.vivo) { alvo.ia.ferido(q, origem); if (origem.quem?.ehJogador && q > 28 && !alvo.aliado && alvo.vivo && r.chance(partida.entrevista.intimidacao * .4)) alvo.ia.fugir(origem.quem); } });
  eventos.em('aparou', ({ quem, de }) => { if (quem.ehJogador && de.ia && r.chance(partida.entrevista.intimidacao * .35)) de.ia.fugir(quem); });
  eventos.em('morte', ({ quem, por }) => { if (quem.ia) { quem.ia.fogo?.apagar(); quem.ia.fogo = null; quem.tMorte = 0; if (quem.ia.flechas > 0) quem.itens.push({ id: 'flecha', n: Math.min(12, quem.ia.flechas) }); quem.bando = null; } if (por?.ia) { por.ia.sup = Math.min(100, por.ia.sup + 30); por.curar(12); } const n = partida.tributosVivos.length; if (n <= 7) for (const c of rivais) if (c.bando) { c.bando = null; } });
  eventos.em('perigo', ({ id, pos, raio, fase }) => { if (fase === 'fim' || !pos) return; for (const c of rivais) if (c.vivo && dist(c.pos, pos) < (raio || 8) + 5 && c.ia.estado !== 'espera') { c.ia.muda('fugir', { alvo: null }); c.ia.destino = c.ia.longeDe(pos, (raio || 8) + 25); } });
  function comecar() {
    comecou = true; K.banho = true; tComeco = jogo.tempo;
    for (const c of rivais) { const p = c.ia.p, vai = p.agressividade * .8 + (c.ficha.nota || 5) * .04 - p.cautela * .55 + r.entre(-.15, .35); c.ia.atraso = r.entre(.05, .6); if (vai > .28) c.ia.muda('coroa'); else c.ia.muda('dispersar', { destino: K.ponto({ x: 0, z: 0 }, 55, 120) }); }
  }
  function fimDoBanho() { K.banho = false; const paz = jogo.tempo + 22; for (const c of rivais) if (c.vivo && !c.aliado) { c.ia.paz = paz; if (['lutar', 'coroa', 'patrulhar', 'investigar'].includes(c.ia.estado) && !(c.ia.alvo?.ehJogador && c.ia.p.agressividade > .7)) c.ia.muda('dispersar', { destino: K.ponto(c.pos, 45, 110) }); } }
  function esperado() { for (let i = 1; i < CURVA.length; i++) if (horas < CURVA[i][0]) { const [a, x] = CURVA[i - 1], [b, y] = CURVA[i]; return x + (y - x) * (horas - a) / (b - a); } return 1; }
  // ---- longe do jogador: anda em linha pela malha e resolve brigas por sorteio pesado
  function longe(c, dt) {
    const ia = c.ia; c.golpe && combate.golpes.cancelar(c); ia.t += dt; ia.corpo.passar(dt); if (c.duelo) return; const p = partida;
    if (['patrulhar', 'procurar'].includes(ia.estado) && ia.corpo.precisa) ia.corpo.cuidar(); if (ia.estado === 'cuidar') return ia.corpo.agir(dt, (d, v, tol) => nav.andar(c, d, Math.min(v, 2.6) * ia.corpo.ritmo, dt, { tol: Math.max(2, tol), simples: true }));
    if (c.vida < c.vidaMax * .8) c.curar(.3 * dt); if (ia.estado === 'lutar' || ia.estado === 'hesitar' || ia.estado === 'tensao' || ia.estado === 'emboscar' && ia.t > 30) ia.muda('patrulhar'); if (ia.estado === 'coroa') { if (ia.t > 7 && !ia.vezes) { ia.caixa = mundo.caixas.filter((x) => !x.vazia && !x.alto && dist(x.pos || x, mundo.coroa) < 24).sort((a, b) => dist(a.pos || a, c.pos) - dist(b.pos || b, c.pos))[0]; if (ia.caixa) ia.pegarCaixa(); ia.vezes = 1; } if (ia.t > 30 + c.vida * .2) ia.muda('dispersar', { destino: K.ponto(c.pos, 40, 100) }); else if (!ia.destino) ia.destino = nav.secoPerto(mundo.coroa.x + r.entre(-12, 12), mundo.coroa.z + r.entre(-12, 12)); }
    if (p.noite && ia.estado === 'patrulhar' && ia.noiteDe !== p.dia && p.hora > 12) { ia.noiteDe = p.dia; if (!(ia.p.agressividade > .7 && r.chance(.45))) ia.muda('descansar', { destino: K.recanto(c) }); }
    if (ia.estado === 'descansar') { if (!p.noite && ia.t > 14) ia.muda('patrulhar'); else if (ia.acampou || !ia.destino) { ia.fogo?.atualizar(dt); c.curar(.5 * dt); return; } } if (ia.sup < 25 && ia.estado === 'patrulhar') { ia.sup = 80; ia.destino = ia.fonte(); }
    const l = K.lider(c); if (l && l !== c && ia.estado === 'patrulhar' && dist(l.pos, c.pos) > 5) ia.destino = { x: l.pos.x, z: l.pos.z }; if (!ia.destino) { if (ia.estado === 'emboscar' || ia.estado === 'procurar') { ia.muda('patrulhar'); } ia.destino = K.destinoDe(c); }
    if (nav.andar(c, ia.destino, (['fugir', 'dispersar', 'coroa'].includes(ia.estado) ? 4.4 : K.fervor > 1.35 ? 3.3 : 2.1) * ia.corpo.ritmo, dt, { tol: 2.5, simples: true })) { if (ia.estado === 'descansar') { ia.acampou = false; ia.agir(.01); ia.destino && (ia.acampou = ia.acampou || false); } else if (ia.estado !== 'descansar') { ia.destino = null; if (!['patrulhar', 'coroa'].includes(ia.estado)) ia.muda('patrulhar'); } }
  }
  function encontros() {
    const l = rivais.filter((c) => c.vivo && c.distante && !c.duelo && !c.aliado); for (let i = 0; i < l.length; i++) for (let k = i + 1; k < l.length; k++) { const a = l[i], b = l[k]; if (a.duelo || b.duelo || !a.ia.hostil(b) || a.ia.paz > jogo.tempo || b.ia.paz > jogo.tempo || dist(a.pos, b.pos) > 15) continue;
      const q = limitar((Math.max(a.ia.vontade(b), b.ia.vontade(a)) + .3) * .5 * K.fervor, .02, .9) * (K.banho && a.ia.estado === 'coroa' && b.ia.estado === 'coroa' ? (a.ia.t > 9 ? .5 : 0) : 1); if (r.chance(q)) { a.duelo = { com: b, t: 0 }; b.duelo = { com: a, t: 0 }; } else if (!K.banho) { const p = jogo.tempo + 14; a.ia.paz = b.ia.paz = p; b.ia.destino = null; a.ia.destino = a.ia.longeDe(b.pos, 30); } }
  }
  /** Um segundo de briga à distância: os dois se ferem; quem cai a pouca vida tenta escapar. */
  function duelos() {
    for (const a of rivais) { const u = a.duelo; if (!u) continue; const b = u.com; if (!a.vivo || !b.vivo || dist(a.pos, b.pos) > 26 || !a.distante) { a.duelo = null; if (b.duelo?.com === a) b.duelo = null; continue; }
      u.t++; partida.barulho(a.pos, 24, a); if (r.chance(.62)) { const q = a.dadosArma.dano * r.entre(.35, .85) * a.ia.poder, dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z, n = Math.hypot(dx, dz) || 1; b.receberDano(q, { quem: a, tipo: 'golpe', dir: { x: dx / n, z: dz / n }, distante: true }); b.efeitos.atordoado = 0; }
      if (b.vivo && b.vida < b.vidaMax * .3 && r.chance(limitar(.4 - (K.fervor - 1) * .4, .03, .7))) { a.duelo = b.duelo = null; b.ia.muda('fugir', { alvo: a }); b.ia.destino = b.ia.longeDe(a.pos, 45); a.ia.muda('patrulhar'); b.ia.paz = a.ia.paz = jogo.tempo + 25; } else if (b.vivo && a.vida > a.vidaMax * .5 === false && K.fervor < .6 && r.chance(.3)) { a.duelo = b.duelo = null; a.ia.paz = b.ia.paz = jogo.tempo + 30; }
    }
  }
  let t1 = 0; const saudou = { p: false };
  return {
    rivais, comando: K, aliar: (c) => K.alianca.aliar(c), romper: (c, m = 'acordo') => K.alianca.romper(c, m), get aliados() { return K.alianca.aliados; }, get fervor() { return K.fervor; }, estadoDe: (c) => c.ia?.estado,
    atualizar(dt0) {
      const dt = dt0 * combate.ritmo, j = partida.jogador, luta = partida.fase === 'jogo'; quadro++; nav.cota = 2; if (luta && !comecou) comecar(); if (luta) horas += dt * 24 / 420;
      if (luta) { const n = partida.tributosVivos.length; K.fervor = limitar(1 + (n - esperado()) * .24, .12, 2.4); if (K.banho && (24 - n >= K.metaBanho || jogo.tempo - tComeco > 95)) fimDoBanho(); t1 += dt; if (t1 >= 1) { t1 -= 1; encontros(); duelos(); if (!K.banho && parceiro?.vivo && !parceiro.aliado && !parceiro.ia.negou && jogo.estado.lacos.parceiro >= .5 && n > 6) buscarJogador(); } }
      for (let i = 0; i < rivais.length; i++) {
        const c = rivais[i], a = c.ator, d = dist(c.pos, j.pos); if (!c.vivo) { if (c.tMorte < 3) { c.tMorte += dt; a.atualizar(dt, jogo.camera); } else if ((quadro + i) % 20 === 0) { a.grupo.visible = d < 90; a.p.lod?.update(jogo.camera); } continue; }
        const lon = d > LONGE + (c.distante ? -6 : 0) && luta && !(c.ia.alvo?.ehJogador) && !c.aliado; if (lon !== !!c.distante) { c.distante = lon; if (!lon) { c.duelo = null; a.vel.set(0, 0, 0); c.pos.y = mundo.chaoEm(c.pos.x, c.pos.z, c.pos.y + 1); a.noChao = true; } c.nav = null; }
        if (lon) { c.acum = (c.acum || 0) + dt; if ((quadro + i * 3) % 12 === 0) { longe(c, c.acum); a.grupo.visible = d < 150; a.grupo.rotation.y = a.rot; if (a.grupo.visible) { a.laco(c.duelo ? 'Idle' : 'Walk'); a.mixer.update(c.acum); a.p.lod?.update(jogo.camera); } c.acum = 0; } continue; }
        a.grupo.visible = true; if (luta) { c.ia.tPensa -= dt; if (c.ia.atraso > 0) c.ia.atraso -= dt; else { if (c.ia.tPensa <= 0) { const p = d < 30 ? .2 : .45; c.ia.tPensa = p; c.ia.pensar(p); } if (c.vivo) c.ia.agir(combate.tempoDe(c, dt)); } } else a.rot += Math.sin(jogo.tempo * .6 + i) * .0015;
        const passo = d < 25 ? 1 : d < 45 ? 2 : 3; c.acum = (c.acum || 0) + combate.tempoDe(c, dt); const x = c.pos.x, z = c.pos.z; if (c.golpe || c.esquivando > 0 || (quadro + i) % passo === 0) { a.atualizar(c.acum, jogo.camera); c.acum = 0; } afogar(c, dt);
        a.velMundo = { x: (c.px !== undefined ? (x - c.px) / Math.max(dt, .001) : 0), z: (c.pz !== undefined ? (z - c.pz) / Math.max(dt, .001) : 0) }; c.px = x; c.pz = z;
      }
      function buscarJogador() { const ia = parceiro.ia, d = dist(parceiro.pos, j.pos); if (['lutar', 'fugir', 'tensao', 'descansar', 'dispersar'].includes(ia.estado) && d > 14) { if (ia.estado !== 'descansar' && ia.estado !== 'dispersar') return; } if (d > 13) { if (ia.estado !== 'patrulhar') ia.muda('patrulhar'); ia.pausa = 0; ia.destino = { x: j.pos.x + r.entre(-4, 4), z: j.pos.z + r.entre(-4, 4) }; if (d < 45) ia.fx.sinal(parceiro, '◆', { tipo: 'amigo', texto: parceiro.nome, dur: 1.2 }); if (d < 40 && !saudou.p) { saudou.p = true; jogo.ui.aviso(`${parceiro.nome} procura você`, 'bom', 6); } } else if (ia.estado !== 'tensao' && !j.golpe && ia.estado !== 'lutar') { ia.tensao = 0; ia.susp = 1; ia.visto.set(j, jogo.tempo); ia.fx.sinal(parceiro, '◆', { tipo: 'amigo', texto: 'Sou eu! Abaixa a arma.', dur: 2.5 }); ia.muda('tensao', { alvo: j }); } }
    },
    sair() { for (const c of rivais) { c.ia.fogo?.apagar(); c.ator.dispose(); } },
  };
  function afogar(c, dt) { const p = c.pos, f = mundo.aguaEm(p.x, p.z), n = mundo.alturaEm(p.x, p.z) + f; c.nadando = f > FUNDO_NADO && p.y < n - .7; if (c.nadando) { p.y = Math.max(p.y, n - .92); c.ator.vel.y = 0; c.ator.noChao = true; c.ator.laco('Nadar'); c.folego = Math.max(0, c.folego - 4 * dt); if (c.folego <= 0 && r.chance(dt * .25)) c.receberDano(3, { tipo: 'queda' }); } }
}
