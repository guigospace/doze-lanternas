// tributos.js — os 23 rivais: corrida à Coroa, IA perto do jogador, simulação barata longe dele e o ritmo dramático da edição.
import { temClipes } from '../../core/rosto.js';
import { ITENS } from '../../dados/itens.js';
import { uniformeArena } from '../../dados/tributos.js';
import { limitar } from '../../core/util.js';
import { propensao } from '../../dados/aliancas.js';
import { nivel01 } from '../../dados/habilidades.js';
import { Navegador } from '../luta/navegar.js';
import { prepararClipes } from '../luta/clipes.js';
import { Cerebro } from '../luta/cerebro.js';
import { Aliancas } from '../luta/alianca.js';
import { Grupos } from '../luta/grupos.js';
import { Estilos } from '../luta/estilos.js';
import { Jeitos } from '../luta/jeitos.js';
import { Estudo } from '../luta/estudo.js';
import { distribuirEstilos } from '../../dados/estilos.js';
import { beiras } from '../luta/necessidades.js';
import { FUNDO_NADO, dist, rumo } from '../luta/golpes.js';
const LONGE = 70, EM_USO = ['Idle', 'Walk', 'Run', 'Attack', 'Block', 'Aim', 'Hit', 'Roll', 'Death'];   // o pacote só cria cada animação no primeiro uso: aqui, já no carregamento
// quantos deveriam estar vivos, por horas de jogo desde o começo (1 h ≈ 17,5 s)
const CURVA = [[0, 24], [1.5, 22], [4.5, 17.5], [12, 15.5], [24, 12.5], [36, 9], [48, 6.2], [58, 4], [66, 2.5], [74, 1]];
export async function instalar(partida) {
  const { jogo, mundo, eventos, r } = partida, combate = partida.modulos.combate, nav = new Navegador(mundo), rivais = [], margens = beiras(mundo, nav); let horas = 0, tComeco = 0, comecou = false, quadro = 0, avisouFim = false;
  const K = {
    nav, fervor: 1, banho: false, rivais, metaBanho: r.int(5, 8),
    cacada: false, lider: (c) => K.grupos.lider(c),
    ponto(p, a, b) { if (mundo.pontoLivre) { const q = mundo.pontoLivre(r, { min: 20, max: nav.R - 12 }); if (q && dist(q, p) >= a) return nav.secoPerto(q.x, q.z); } const g = r() * 6.283, d = r.entre(a, b), R = nav.R - 12; let x = p.x + Math.sin(g) * d, z = p.z + Math.cos(g) * d; const n = Math.hypot(x, z); if (n > R) { x *= R / n; z *= R / n; } return nav.secoPerto(x, z); },
    /** Para onde vai quem patrulha: ao acaso, ou atrás de alguém quando a edição esfria. */
    beira: (p) => margens.some((m) => Math.abs(m.x - p.x) < 5 && Math.abs(m.z - p.z) < 5), armadilhasDe: (c) => (partida.modulos.perigos?.armadilhas || []).filter((t) => t.dono === c).length,
    destinoDe(c) { if (c.daCoroa && !partida.muralha) return K.grupos.rumoDaCoroa(c); if (c.ia.estilo === 'carismatico' && !c.bando && !partida.muralha && r.chance(.75)) { const o = Estilos.quemChamar(c.ia, K, jogo.estado, 110); if (o) return nav.secoPerto(o.pos.x + r.entre(-3, 3), o.pos.z + r.entre(-3, 3)); } const od = c.ia.odio, eu = partida.jogador; if (od?.vivo && !partida.muralha && r.chance(.65)) return nav.secoPerto(od.pos.x + r.entre(-8, 8), od.pos.z + r.entre(-8, 8)); /* quem estudou você sabe onde procurar: um por vez */ if (c.ficha.estudouVoce && !partida.muralha && !partida.noite && jogo.tempo > (K.tOlheiro || 0) && c.ia.hostil(eu) && c.vida > c.vidaMax * .6 && c.arma !== 'punhos' && c.ia.vontade(eu) > 0 && r.chance(.3)) { K.tOlheiro = jogo.tempo + 50; return nav.secoPerto(eu.pos.x + r.entre(-16, 16), eu.pos.z + r.entre(-16, 16)); } const f = K.fervor + (K.cacada ? 1 : 0), vivos = partida.tributosVivos, caça = c.ia.p.agressividade * .5 + (f - 1) * .9 + (vivos.length <= 3 ? 1.5 : vivos.length <= 5 ? .5 : 0) - c.ia.p.cautela * .15; if (c.ia.furia || r.chance(limitar(caça, 0, .95))) { const a = vivos.filter((x) => x !== c && c.ia.hostil(x)).sort((x, y) => dist(x.pos, c.pos) - dist(y.pos, c.pos)).slice(0, 4), v = a.length && r.de(a); if (v) { const e = vivos.length <= 3 ? 3 : f > 1.5 ? 6 : 18; return nav.secoPerto(v.pos.x + r.entre(-e, e), v.pos.z + r.entre(-e, e)); } } const w = partida.muralha; if (w) { const g = r() * 6.283, k = r.entre(5, Math.min(26, w.raio - 9)); return nav.secoPerto(w.pos.x + Math.sin(g) * k, w.pos.z + Math.cos(g) * k); }   /* arena fechando: todo mundo vai para a Coroa */ return K.ponto(c.pos, 18, 55); },
    recanto(c) { const l = (mundo.esconderijos || []).map((e) => e.pos || e).filter((e) => dist(e, c.pos) < 45 && !rivais.some((x) => x !== c && x.vivo && dist(x.ia.destino || x.pos, e) < 12)); const e = l.length ? r.de(l) : K.ponto(c.pos, 6, 20); return nav.secoPerto(e.x, e.z); },
    esconderijo(c) { const l = (mundo.esconderijos || []).map((e) => e.pos || e).filter((e) => dist(e, c.pos) < 35); return l.length ? nav.secoPerto(r.de(l).x, r.de(l).z) : null; },
    /** Beira d'água mais próxima, de preferência longe de `v`. null = arena sem água (bebe neve derretida ali mesmo). */
    agua(c, v = null) { let m = null, md = 1e9; for (const p of margens) { const d = dist(p, c.pos) - (v ? Math.min(20, dist(p, v.pos)) * .6 : 0); if (d < md) { md = d; m = p; } } return m && { x: m.x, z: m.z }; },
    /** No máximo dois (um, se você intimida) atacam o jogador ao mesmo tempo. */
    podeAtacar(c, v) { if (!v.ehJogador) return true; const n = rivais.filter((x) => x !== c && x.vivo && x.ia.alvo === v && (x.golpe || x.ia.tMira > 0)).length; return n < (partida.entrevista.intimidacao > .6 || K.estudo.tem('lutador', 12) ? 1 : 2); },
    visivel: (c) => { const j = partida.jogador, d = dist(c.pos, j.pos); return d < 90 && Math.abs(Math.atan2(Math.sin(rumo(j.pos, c.pos) - j.controle.cam.giro), Math.cos(rumo(j.pos, c.pos) - j.controle.cam.giro))) < 1; },
  };
  K.alianca = new Aliancas(partida, K); K.grupos = new Grupos(partida, K); distribuirEstilos(jogo.estado.elenco); K.estudo = new Estudo(partida, K); const elenco = jogo.estado.elenco.filter((t) => !t.ehJogador), ordem = r.embaralhar(elenco.map((_, i) => i + 1));
  for (let i = 0; i < elenco.length; i++) {
    const p = mundo.pedestais[ordem[i] % mundo.pedestais.length], c = combate.criarCombatente(elenco[i], { x: p.x, z: p.z, rot: p.rot }); c.ator.pos.y = mundo.chaoEm(p.x, p.z); c.itens = []; c.visivel = true; new Cerebro(partida, c, K);
    /* mesma regra de queda do jogador: quem cai do farol se machuca (no resto da arena os rivais seguem sem dano de queda) */ c.ator.aoPousar = (v) => { if (v > 10.5 && !c.nadando && c.vivo && !c.distante && mundo.farol?.raio(c.pos) < 9) { combate.fx.poeira(c.pos, 10); c.receberDano((v - 10.5) * 8 * (1 - nivel01(c.hab, 'agilidade') * .5), { tipo: 'queda' }); c.efeitos.lento = Math.max(c.efeitos.lento, 1.5); } };
    K.alianca.entrar(c); rivais.push(c); if (i % 6 === 5) await null;
  }
  // Prepara, ainda no carregamento, as animações das armas de cada silhueta: feitas na hora, travavam o jogo a cada baú aberto. Em rodízio: tudo do jogador e dos aliados, depois a 1ª preferida de cada rival, a 2ª…
  // Duas armas corpo a corpo por rival são garantidas; o resto entra enquanto couber no tempo. No jogo, ninguém empunha o que não ficou pronto (Cerebro.parecida).
  const inicio = performance.now(), fila = [], ARMAS = ['faca', 'lanca', 'espada', 'bastao', 'arco', 'machado', 'besta', 'espadao'], poe = (c, id, escudo = false, certo = true) => fila.push({ c, certo, v: { rightWeapon: ITENS[id].modelo, leftWeapon: escudo ? 'shield' : null } });
  for (const c of [partida.jogador, ...rivais.filter((x) => x.aliado)]) { for (const id of ARMAS) poe(c, id); if (c.ehJogador) for (const id of ['punhos', 'faca', 'espada']) poe(c, id, true); }
  const listas = rivais.filter((c) => !c.aliado).map((c) => { const l = c.ia.cobicadas, perto = c.ia.estilo === 'camper' ? ['arco', l.find((id) => !ITENS[id].distancia)] : l.filter((id) => !ITENS[id].distancia).slice(0, 2), q = l.map((id) => [id, false, perto.includes(id)]); if (l.includes('espada')) q.push(['espada', true, false]); return { c, q }; });
  for (const certo of [true, false]) for (let k = 0; k < 9; k++) for (const { c, q } of listas) if (q[k] && q[k][2] === certo) poe(c, q[k][0], q[k][1], certo);
  const mexidos = new Set(); let feitos = 0; for (const { c, certo, v } of fila) { if (!certo && performance.now() - inicio > 5000) break; if (temClipes({ ...c.ator.p.config, ...v })) continue; c.ator.vestir(v); prepararClipes(c.ator); c.ator.p.prepareClips?.(EM_USO.filter((n) => c.ator.p.hasClip(n))); mexidos.add(c); if (++feitos % 4 === 0) await new Promise((ok) => setTimeout(ok)); }
  if (import.meta.env?.DEV) window.__carga = [Math.round(performance.now() - inicio), feitos];
  for (const c of mexidos) combate.equipar(c, c.arma);
  eventos.em('barulho', (b) => { for (const c of rivais) if (c.vivo && dist(c.pos, b.pos) < b.raio) c.ia.ouvir(b); });
  eventos.em('dano', ({ alvo, q, origem }) => { if (alvo.ia && alvo.vivo) { alvo.ia.ferido(q, origem); if (origem.quem?.ehJogador && q > 28 && !alvo.aliado && alvo.vivo && r.chance(partida.entrevista.intimidacao * .4)) alvo.ia.fugir(origem.quem); } });
  eventos.em('aparou', ({ quem, de }) => { if (quem.ehJogador && de.ia && r.chance(partida.entrevista.intimidacao * .35)) de.ia.fugir(quem); });
  eventos.em('morte', ({ quem, por }) => { if (quem.ia) { quem.ia.fogo?.apagar(); quem.ia.fogo = null; quem.tMorte = 0; if (quem.ia.flechas > 0) quem.itens.push({ id: 'flecha', n: Math.min(12, quem.ia.flechas) }); } if (por?.ia) { por.ia.sup = Math.min(100, por.ia.sup + 30); if (quem.ehCriatura) por.curar(12); else vencer(por, quem); } if (!quem.ehCriatura) Jeitos.luto(rivais, quem, por); if (!quem.ehCriatura) K.grupos.morte(quem); quem.bando = null; });
  eventos.em('perigo', ({ id, pos, raio, fase }) => { if (fase === 'fim' || !pos) return; for (const c of rivais) if (c.vivo && dist(c.pos, pos) < (raio || 8) + 5 && c.ia.estado !== 'espera') { c.ia.muda('fugir', { alvo: null }); c.ia.destino = c.ia.longeDe(pos, (raio || 8) + 25); } });
  /** Quem mata fica mais forte: recupera vida e fica com a melhor arma, as flechas e os curativos do morto. */
  function vencer(c, morto) {
    c.abates = (c.abates || 0) + 1; c.curar(c.vidaMax * .35); if (c.aliado) return; const ia = c.ia, m = morto.ia, arma = morto.arma; ia.ataduras = Math.min(4, (ia.ataduras || 0) + 1 + (m?.ataduras || 0)); if (m?.flechas && ia.temArco) ia.flechas += m.flechas;
    if (arma !== 'punhos' && ITENS[arma] && ia.pronta(arma) && (ia.estilo === 'camper' ? ITENS[arma].distancia && !ia.temArco : ia.valor(arma) > ia.valor(c.arma) * 1.05 && !ia.temTiro)) { if (ITENS[arma].distancia) { ia.armar(arma); if (m) ia.flechas += m.flechas; } else ia.empunhar(arma); morto.levaram = arma; if (dist(c.pos, partida.jogador.pos) < 30) jogo.ui.aviso(`${c.nome} pegou a arma de ${morto.nome}`, 'ruim', 4); }
  }
  function comecar() {
    comecou = true; K.banho = true; tComeco = jogo.tempo;
    for (const c of rivais) { const p = c.ia.p, vai = (c.aliado ? -.4 : 0) + p.agressividade * .8 + ({ camper: .05, sobrevivente: -.25, furtivo: -.1, cacador: -.22 }[c.ia.estilo] || 0) + (c.ficha.nota || 5) * .04 - p.cautela * .55 + r.entre(-.15, .35); c.ia.atraso = r.entre(.05, .6); if (vai > .28) c.ia.muda('coroa'); else c.ia.muda('dispersar', { destino: K.ponto({ x: 0, z: 0 }, 55, 120) }); }
    escolherEscaladores();
  }
  function fimDoBanho() { K.banho = false; const paz = jogo.tempo + 22; for (const c of rivais) if (c.vivo && !c.ia.junto) { c.ia.paz = paz; if (['lutar', 'coroa', 'patrulhar', 'investigar'].includes(c.ia.estado) && !(c.ia.alvo?.ehJogador && c.ia.p.agressividade > .7)) c.ia.muda('dispersar', { destino: K.ponto(c.pos, 45, 110) }); } }
  function esperado() { for (let i = 1; i < CURVA.length; i++) if (horas < CURVA[i][0]) { const [a, x] = CURVA[i - 1], [b, y] = CURVA[i]; return x + (y - x) * (horas - a) / (b - a); } return 1; }
  // ---- longe do jogador: anda em linha pela malha e resolve brigas por sorteio pesado
  function longe(c, dt) {
    const ia = c.ia; c.golpe && combate.golpes.cancelar(c); ia.t += dt; ia.corpo.passar(dt); Estilos.passar(ia, dt); if (c.duelo) return; const p = partida;
    if (p.muralha) { if (ia.naMuralha() && ia.estado !== 'escapar') ia.muda('escapar', { destino: ia.paraDentro() }); else if (!['patrulhar', 'escapar', 'buscar'].includes(ia.estado)) { ia.sobe = false; ia.muda('patrulhar'); } if (ia.destino) ia.destino = ia.dentroDaMuralha(ia.destino); }
    if (['patrulhar', 'procurar'].includes(ia.estado) && ia.corpo.precisa) ia.corpo.cuidar(); if (ia.estado === 'cuidar') return ia.corpo.agir(dt, (d, v, tol) => nav.andar(c, d, Math.min(v, 2.6) * ia.corpo.ritmo, dt, { tol: Math.max(2, tol), simples: true }));
    if (c.vida < c.vidaMax * .8) c.curar(.3 * dt); if (['lutar', 'hesitar', 'acenar', 'render', 'aliado', 'virar', 'final', 'vigiar', 'roubar'].includes(ia.estado) || ia.estado === 'emboscar' && ia.t > (ia.estilo === 'furtivo' ? 65 : 30)) ia.muda('patrulhar'); if (ia.estado === 'buscar') { if (!c.aliado) ia.muda('patrulhar'); else return void nav.andar(c, partida.jogador.pos, 3.6 * ia.corpo.ritmo, dt, { tol: 4, simples: true }); }
    if (ia.estado === 'saquear') { const x = ia.bau; if (!x || x.vazia || ia.t > 130) { if (x && !x.vazia) (ia.semCaminho ||= new Set()).add(x); ia.muda('patrulhar'); } else if (ia.abre > 0) { ia.abre -= dt; if (ia.abre <= 0) { ia.caixa = x; ia.pegarCaixa(true); ia.bau = null; ia.muda('patrulhar'); } } else if (nav.andar(c, x.pos, (ia.estilo === 'sobrevivente' ? 3.3 : 2.6) * ia.corpo.ritmo, dt, { tol: 2.5, simples: true }) || dist(c.pos, x.pos) < 2.6) ia.abre = 1.6; return; }
    if (ia.estado === 'patrulhar' && !ia.destino && !p.noite && !p.muralha && (Jeitos.folga(ia) || ia.querBau() || Estilos.folga(ia))) return;
    if (ia.estado === 'coroa') { if (ia.sobe) return subir(c, dt); if (ia.t > 7 && !ia.vezes) { if (ia.escolherCaixa()) ia.pegarCaixa(); ia.vezes = 1; } if (ia.t > 30 + c.vida * .2) ia.muda('dispersar', { destino: K.ponto(c.pos, 40, 100) }); else if (!ia.destino) ia.destino = nav.secoPerto(mundo.coroa.x + r.entre(-12, 12), mundo.coroa.z + r.entre(-12, 12)); }
    if (p.noite && !p.muralha && ia.estado === 'patrulhar' && ia.noiteDe !== p.dia && p.hora > 12) { ia.noiteDe = p.dia; if (!(ia.p.agressividade > .7 && r.chance(.45))) ia.muda('descansar', { destino: K.recanto(c) }); }
    if (ia.estado === 'descansar') { if (!p.noite && ia.t > 14) ia.muda('patrulhar'); else if (ia.acampou || !ia.destino) { ia.fogo?.atualizar(dt); c.curar(.5 * dt); return; } } if (ia.sup < 25 && !p.muralha && ia.estado === 'patrulhar') ia.muda('procurar', { destino: ia.fonte() }); if (ia.estado === 'emboscar' && ia.pronto && ia.estilo === 'furtivo') return;
    const l = K.lider(c); if (l && l !== c && ia.estado === 'patrulhar' && dist(l.pos, c.pos) > 5) ia.destino = { x: l.pos.x, z: l.pos.z }; if (!ia.destino) { if (ia.estado === 'emboscar' || ia.estado === 'procurar') { ia.muda('patrulhar'); } ia.destino = K.destinoDe(c); }
    if (nav.andar(c, ia.destino, (['fugir', 'dispersar', 'coroa', 'escapar'].includes(ia.estado) ? 4.4 : c.daCoroa ? 3.2 : K.fervor > 1.35 ? 3.3 : 2.1) * ia.corpo.ritmo, dt, { tol: 2.5, simples: true })) { if (ia.estado === 'descansar') { ia.acampou = false; ia.agir(.01); ia.destino && (ia.acampou = ia.acampou || false); } else if (ia.estado === 'emboscar' && ia.estilo === 'furtivo') { ia.pronto = true; ia.t = 0; } else { const fez = ia.estado; if (fez === 'procurar') Estilos.colher(ia); if (fez === 'armar') Estilos.armar(ia); ia.destino = null; if (!['patrulhar', 'coroa'].includes(ia.estado)) ia.muda('patrulhar'); if (fez === 'procurar' || fez === 'armar') Estilos.segue(ia); } }
  }
  /** Longe do jogador também se sobe de verdade ao farol: escada, baú raro e descida, no mesmo ritmo. */
  function subir(c, dt) {
    const ia = c.ia; if (ia.abre > 0) { ia.abre -= dt; if (ia.abre <= 0) ia.pegarCaixa(); return; }
    if (ia.vezes > 1 || jogo.tempo > ia.sobeAte || !ia.escolherCaixa() || !ia.sobe) { ia.sobe = false; if (ia.caixa?.dono === c) ia.caixa.dono = null; ia.caixa = null; ia.muda('dispersar', { destino: K.ponto(c.pos, 45, 110) }); return; }
    const chegou = () => Math.abs(c.pos.y - ia.caixa.pos.y) < 1 && dist(c.pos, ia.caixa.pos) < 2; if (chegou() || nav.andar(c, ia.caixa.pos, 4.6 * ia.corpo.ritmo, dt, { tol: 1.7, simples: true }) || chegou()) ia.abre = 1.6;   /* o passo largo da simulação pode parar em cima da tampa */
  }
  /** Os mais corajosos vão direto aos baús raros do topo. Um baú para cada um, no máximo. */
  function escolherEscaladores() { const l = rivais.filter((c) => c.vivo && !c.aliado).sort((a, b) => a.ia.subida - b.ia.subida), n = r.int(3, 4); for (const c of l.slice(0, n)) c.ia.irAoTopo(); }
  /** Depois do banho, de vez em quando alguém volta para buscar o que ficou lá em cima. */
  function voltarAoFarol() { if (K.banho || partida.tributosVivos.length <= 5 || !mundo.caixas.some((x) => x.alto && !x.vazia)) return; const c = rivais.filter((x) => x.vivo && !x.aliado && !x.duelo && x.ia.estado === 'patrulhar' && x.ia.p.agressividade > .3 && !x.ia.corpo.precisa && K.lider(x) === (x.bando ? x : null) && dist(x.pos, mundo.coroa) < 95).sort((a, b) => a.ia.subida - b.ia.subida)[0]; if (c && r.chance(.75)) c.ia.irAoTopo(); }
  function encontros() {
    const l = rivais.filter((c) => c.vivo && c.distante && !c.duelo && !c.ia.junto); for (let i = 0; i < l.length; i++) for (let k = i + 1; k < l.length; k++) { const a = l[i], b = l[k]; if (a.duelo || b.duelo || (a.ia.sobe && !a.ia.vezes) || (b.ia.sobe && !b.ia.vezes) || !a.ia.hostil(b) || a.ia.paz > jogo.tempo || b.ia.paz > jogo.tempo || dist(a.pos, b.pos) > 15 || nav.escada?.separados(a.pos, b.pos)) continue;
      const q = limitar((Math.max(a.ia.vontade(b), b.ia.vontade(a)) + .3) * .5 * K.fervor, .02, .9) * (K.banho && a.ia.estado === 'coroa' && b.ia.estado === 'coroa' ? (a.ia.t > 9 ? .5 : 0) : 1); if (r.chance(q)) { for (const [x, y] of [[a, b], [b, a]]) if (x.ia.estilo === 'furtivo' && x.ia.estado === 'emboscar' && y.vivo) y.receberDano(x.dadosArma.dano * 1.5 * x.ia.poder, { quem: x, tipo: 'golpe', distante: true }); if (!a.vivo || !b.vivo) continue; a.duelo = { com: b, t: 0 }; b.duelo = { com: a, t: 0 }; } else if (!K.banho && partida.tributosVivos.length > 7 && r.chance((propensao(a.ficha) + propensao(b.ficha)) * .22) && K.grupos.nascer(a, b)) { a.ia.paz = b.ia.paz = jogo.tempo + 20; } else if (!K.banho) { const p = jogo.tempo + 14; a.ia.paz = b.ia.paz = p; b.ia.destino = null; a.ia.destino = a.ia.longeDe(b.pos, 30); } }
  }
  /** Um segundo de briga à distância: os dois se ferem; quem cai a pouca vida tenta escapar. */
  function duelos() {
    for (const a of rivais) { const u = a.duelo; if (!u) continue; const b = u.com; if (!a.vivo || !b.vivo || dist(a.pos, b.pos) > 26 || !a.distante) { a.duelo = null; if (b.duelo?.com === a) b.duelo = null; continue; }
      u.t++; partida.barulho(a.pos, 24, a); if (r.chance(.62)) { const ajuda = a.bando ? rivais.filter((x) => x !== a && x.vivo && x.bando === a.bando && dist(x.pos, a.pos) < 16).length : 0, foge = b.ia.estilo === 'lutador' ? .75 : 1, q = a.dadosArma.dano * r.entre(.35, .85) * a.ia.poder * (b.aliado ? .5 : 1) * (1 + ajuda * .45) * (a.ia.estilo === 'lutador' ? 1.12 : a.ia.estilo === 'incendiario' ? 1.15 : 1) * (a.furioso ? 1.3 : 1) * foge, dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z, n = Math.hypot(dx, dz) || 1; b.receberDano(q, { quem: a, tipo: 'golpe', dir: { x: dx / n, z: dz / n }, distante: true }); b.efeitos.atordoado = 0; }
      if (b.vivo && b.vida < b.vidaMax * .3 && b.ia.odio !== a && !b.ia.furia && r.chance(limitar(.4 - (K.fervor - 1) * .4, .03, .7))) { a.duelo = b.duelo = null; b.ia.muda('fugir', { alvo: a }); b.ia.destino = b.ia.longeDe(a.pos, 45); a.ia.muda('patrulhar'); b.ia.paz = a.ia.paz = jogo.tempo + 25; } else if (b.vivo && a.vida > a.vidaMax * .5 === false && K.fervor < .6 && r.chance(.3)) { a.duelo = b.duelo = null; a.ia.paz = b.ia.paz = jogo.tempo + 30; }
    }
  }
  K.grupos.ligar(rivais); let t1 = 0, tTopo = 0;
  return {
    rivais, comando: K, estudo: K.estudo, aliar: (c) => K.alianca.aliar(c), romper: (c, m = 'acordo') => K.alianca.romper(c, m), get aliados() { return K.alianca.aliados; }, get fervor() { return K.fervor; }, estadoDe: (c) => c.ia?.estado,
    atualizar(dt0) {
      const dt = dt0 * combate.ritmo, j = partida.jogador, luta = partida.fase === 'jogo'; quadro++; nav.cota = 2; if (luta && !comecou) comecar(); if (luta) horas += dt * 24 / 420;
      if (luta) { const n = partida.tributosVivos.length; K.fervor = limitar(1 + (n - esperado()) * .24, .12, 2.4); const w = partida.muralha; if (w) { K.fervor = Math.max(K.fervor, 1.2 + limitar(1 - (w.raio - w.fim) / 60, 0, 1) * 1.1); if (w.raio < w.fim + 25) for (const c of rivais) if (c.vivo && !K.alianca.tregua && !c.aliado) c.ia.paz = c.ia.largou = 0; }   /* sem espaço, ninguém mais evita briga */ if (K.banho && (24 - n >= K.metaBanho || jogo.tempo - tComeco > 95)) fimDoBanho(); t1 += dt; if (t1 >= 1) { t1 -= 1; encontros(); duelos(); K.grupos.segundo(); if (++tTopo % 50 === 0) voltarAoFarol(); if (!avisouFim && !partida.terminada && rivais.some((c) => c.vivo && c.ia.furia)) { avisouFim = true; jogo.ui.legenda('Arquitetos: “Restam poucos, e não há mais para onde fugir.” Todos vão atacar.', 6); jogo.audio.tocar('alarme', { vol: .7 }); } } K.alianca.atualizar(dt); K.estudo.atualizar(dt); }
      for (let i = 0; i < rivais.length; i++) {
        const c = rivais[i], a = c.ator, d = dist(c.pos, j.pos); if (!c.vivo) { if (c.tMorte < 3) { c.tMorte += dt; a.atualizar(dt, jogo.camera); } else if ((quadro + i) % 20 === 0) { a.grupo.visible = d < 90; a.p.lod?.update(jogo.camera); } continue; }
        const lon = d > LONGE + (c.distante ? -6 : 0) && luta && !(c.ia.alvo?.ehJogador) && !c.ia.junto && !K.alianca.tregua; if (lon !== !!c.distante) { c.distante = lon; if (c.escala) partida.escalada.soltar(c, null, true); if (!lon) { c.duelo = null; a.vel.set(0, 0, 0); c.pos.y = mundo.chaoEm(c.pos.x, c.pos.z, c.pos.y + 1); a.noChao = true; } c.nav = null; }
        if (lon) { c.acum = (c.acum || 0) + dt; if ((quadro + i * 3) % 12 === 0) { longe(c, c.acum); a.grupo.visible = d < 150; a.grupo.rotation.y = a.rot; if (a.grupo.visible) { a.laco(c.duelo ? 'Idle' : 'Walk'); a.mixer.update(c.acum); a.p.lod?.update(jogo.camera); } c.acum = 0; } continue; }
        a.grupo.visible = true; if (luta) { c.ia.tPensa -= dt; if (c.ia.atraso > 0) c.ia.atraso -= dt; else { if (c.ia.tPensa <= 0) { const p = d < 30 ? .2 : .45; c.ia.tPensa = p; c.ia.pensar(p); } if (c.vivo) c.ia.agir(combate.tempoDe(c, dt)); } } else a.rot += Math.sin(jogo.tempo * .6 + i) * .0015;
        const passo = d < 25 ? 1 : d < 45 ? 2 : 3; c.acum = (c.acum || 0) + combate.tempoDe(c, dt); const x = c.pos.x, z = c.pos.z; if (c.golpe || c.esquivando > 0 || (quadro + i) % passo === 0) { a.atualizar(c.acum, jogo.camera); c.acum = 0; } afogar(c, dt);
        a.velMundo = { x: (c.px !== undefined ? (x - c.px) / Math.max(dt, .001) : 0), z: (c.pz !== undefined ? (z - c.pz) / Math.max(dt, .001) : 0) }; c.px = x; c.pz = z;
      }
    },
    sair() { K.alianca.sair(); K.estudo.sair(); for (const c of rivais) { c.ia.fogo?.apagar(); c.ator.dispose(); } },
  };
  function afogar(c, dt) { if (c.escala) return; const p = c.pos, f = mundo.aguaEm(p.x, p.z), n = mundo.alturaEm(p.x, p.z) + f; c.nadando = f > FUNDO_NADO && p.y < n - .7; if (c.nadando) { p.y = Math.max(p.y, n - .92); c.ator.vel.y = 0; c.ator.noChao = true; c.ator.laco('Nadar'); c.folego = Math.max(0, c.folego - 4 * dt); if (c.folego <= 0 && r.chance(dt * .25)) c.receberDano(3, { tipo: 'queda' }); } }
}
