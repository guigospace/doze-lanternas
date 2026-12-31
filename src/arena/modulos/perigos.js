// perigos.js — os Arquitetos: um diretor que mede o tédio e escolhe o perigo; armadilhas da arena e do jogador; a muralha do fim.
import * as THREE from 'three';
import { limitar } from '../../core/util.js';
import { item } from '../../dados/itens.js';
import { PERIGOS } from '../vida/tiposPerigo.js';
import { objeto } from '../vida/objetos.js';
import { Cubos, Contorno, d2, hab, astucia, minijogo, trabalho, frenteDe, sumir, fatorVel } from '../vida/comum.js';
const POR_BIOMA = { floresta: ['incendio', 'enxurrada', 'raios', 'criaturas', 'esporos'], gelo: ['nevasca', 'terremoto', 'estilhacos', 'criaturas'], deserto: ['areia', 'terremoto', 'estilhacos', 'criaturas', 'incendio'], pantano: ['esporos', 'enxurrada', 'raios', 'criaturas'], ilhas: ['enxurrada', 'raios', 'terremoto', 'criaturas'], ruinas: ['terremoto', 'estilhacos', 'incendio', 'esporos', 'criaturas'] };
const SINONIMO = { fogo: 'incendio', gas: 'esporos', raio: 'raios', fendas: 'terremoto', soltura: 'criaturas', feras: 'criaturas', inundacao: 'enxurrada', vidro: 'estilhacos', nevoaToxica: 'esporos', quedaArvores: 'terremoto', matilha: 'criaturas', geloFino: 'terremoto', avalanche: 'enxurrada', tempestadeAreia: 'areia', areiaMovedica: 'terremoto', calorao: 'incendio', enxame: 'criaturas', sanguessugas: 'criaturas', gasInflamavel: 'incendio', enchente: 'enxurrada', mareAlta: 'enxurrada', tempestade: 'raios', erupcao: 'estilhacos', tentaculos: 'criaturas', desabamento: 'estilhacos', minas: 'terremoto' };
export async function instalar(partida) {
  const { jogo, mundo, eventos, cena } = partida, r = partida.r, j = () => partida.jogador, ast = astucia(partida);
  const cubos = new Cubos(cena, 700, { brilho: true }), fumo = new Cubos(cena, 420, { opacidade: .45 }), contornos = [new Contorno(partida, 0xd8432b), new Contorno(partida, 0xf0a63a)], ativos = [], armadilhas = [];
  let tedio = 0, folga = 45, ultimo = null, muralha = null;
  const lista = () => { const l = (mundo.bioma?.perigos || []).map((x) => SINONIMO[x] || x).filter((x) => PERIGOS[x]), b = POR_BIOMA[mundo.bioma?.id] || Object.keys(PERIGOS); return [...new Set([...l, ...b])]; };
  const ferir = (alvo, q, x = {}) => { if (alvo.ehJogador) q *= 1 - .4 * ast; return alvo.receberDano(q, { tipo: 'perigo', ...x }); };
  /** Dispara um perigo. pos {x,z}. Devolve o perigo em curso. */
  function disparar(id, pos = j().pos, op = {}) {
    id = SINONIMO[id] || id; const def = PERIGOS[id]; if (!def || partida.terminada) return null; const a = r() * 6.283;
    const g = { id, nome: def.nome, dica: def.dica, pos: { x: pos.x, y: mundo.alturaEm(pos.x, pos.z), z: pos.z }, raio: def.raio, dura: def.dura, fase: 'aviso', t: 0, tAviso: def.aviso * (1 + .8 * ast) * (op.aviso ?? 1), def, fraco: 1 - .4 * ast, vento: op.vento || { x: Math.sin(a), z: Math.cos(a) } };
    Object.assign(g, { partida, cubos, fumo, r, ferir, alvos: (R = g.raio, c = g.pos) => partida.atores.filter((x) => x.vivo && !x.imuneAPerigo && Math.hypot(x.pos.x - c.x, x.pos.z - c.z) <= R) });
    g.impl = def.criar(g); ativos.push(g); ultimo = id; if (ast >= .25) { g.cont = contornos.find((c) => !c.m.visible); g.cont?.mostrar(g.pos, g.raio); }
    eventos.emitir('perigo', { id, pos: g.pos, raio: g.raio, fase: 'aviso', nome: g.nome, dica: g.dica }); if (d2(g.pos, j().pos) < g.raio + 25) jogo.audio.tocar('alarme'); return g;
  }
  function encerrar(g) { g.impl.fim?.(); g.cont?.esconder(); ativos.splice(ativos.indexOf(g), 1); eventos.emitir('perigo', { id: g.id, pos: g.pos, raio: g.raio, fase: 'fim', nome: g.nome }); tedio = 0; folga = 38 + r() * 30; }
  /** Diretor: quem está parado, longe e sem lutar vira alvo; o perigo nasce atrás dele, empurrando para a Coroa. */
  function diretor(dt) {
    const p = j(), vivos = partida.tributosVivos.length, perto = partida.perto(p.pos, 26, (c) => c !== p && !c.aliado).length, co = mundo.coroa || { x: 0, z: 0 }, longe = limitar(d2(p.pos, co) / (mundo.raio || 150), 0, 1);
    folga -= dt; if (partida.ocupado && partida.modulos.sobrevivencia?.dormindo) return; tedio += dt * (perto ? .6 : 1) * (.75 + longe * .7) * (partida.dia > 1 ? 1.25 : 1); if (folga > 0 || ativos.length || muralha) return;
    const limiar = 60 + vivos * 1.7 - Math.min(30, partida.dia * 6); if (tedio < limiar) return;
    const l = lista().filter((x) => x !== ultimo), id = r.de(l), dx = p.pos.x - co.x, dz = p.pos.z - co.z, n = Math.hypot(dx, dz) || 1, R = PERIGOS[id].raio;
    if (r.chance(.24) && vivos > 6) { const o = r.de(partida.tributosVivos.filter((c) => !c.ehJogador)); if (o) return disparar(id, o.pos); }
    const k = Math.min(R * .45, 11); disparar(id, { x: p.pos.x + dx / n * k, z: p.pos.z + dz / n * k }, { vento: { x: -dx / n, z: -dz / n } });
  }
  // ---- muralha do fim ----
  function iniciarMuralha(dur = 150) {
    if (muralha) return muralha; const co = mundo.coroa || { x: 0, z: 0, raio: 12 }, R0 = (mundo.raio || 150) + 4; const geo = new THREE.CylinderGeometry(1, 1, 34, 72, 1, true), mat = new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, uniforms: { t: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u; uniform float t; void main(){float c=floor(u.x*160.),l=floor(u.y*40.-t*3.); float h=fract(sin(c*12.98+l*78.2)*43758.5); float a=(1.-u.y)*(.28+.5*step(.72,h)); vec3 k=mix(vec3(.94,.65,.23),vec3(.85,.26,.17),h); gl_FragColor=vec4(k,a);}' });
    const m = new THREE.Mesh(geo, mat); m.position.set(co.x, (mundo.alturaEm(co.x, co.z) || 0) + 12, co.z); m.frustumCulled = false; cena.add(m); muralha = api.muralha = { m, raio: R0, R0, fim: Math.max(15, (co.raio || 12) + 5), t: 0, dur, pos: co }; partida.muralha = muralha; jogo.audio.tocar('alarme'); jogo.ui.legenda('Uma muralha de luz está fechando a arena e queima quem ficar para trás. Corra para a Coroa, no centro.', 7); eventos.emitir('perigo', { id: 'muralha', pos: { x: co.x, y: 0, z: co.z }, raio: R0, fase: 'aviso', nome: 'Muralha de luz', dica: 'Corra para a Coroa, no centro da arena.' }); return muralha;
  }
  let ard = 0; function andarMuralha(dt) {
    const w = muralha; w.t += dt; const k = limitar((w.t - 8) / w.dur, 0, 1); w.raio = w.R0 + (w.fim - w.R0) * k; w.m.scale.set(w.raio, 1, w.raio); w.m.material.uniforms.t.value += dt; ard -= dt;
    for (const a of partida.atores) { if (!a.vivo) continue; const x = a.pos.x - w.pos.x, z = a.pos.z - w.pos.z, d = Math.hypot(x, z); if (d > w.raio - .3) { ferir(a, 9 * dt, { continuo: true, texto: 'na muralha de luz' });   /* vale para todos: quem fica do lado de fora morre */
      a.ator.vel.x -= x / d * 26 * dt; a.ator.vel.z -= z / d * 26 * dt; if (a.ehJogador && ard <= 0) { ard = .7; jogo.audio.tocar('dor'); a.controle?.cam?.tremer(.12); } } }
  }
  // ---- armadilhas ----
  function armar(tipo, pos, dono = null, q = .6) { const m = objeto(tipo), p = { x: pos.x, y: mundo.chaoEm(pos.x, pos.z, (pos.y ?? mundo.alturaEm(pos.x, pos.z)) + .2), z: pos.z }; m.position.set(p.x, p.y + .02, p.z); m.rotation.y = r() * 6; cena.add(m); const t = { tipo, pos: p, dono, q, malha: m, vista: dono === j(), espera: 1.2 }; armadilhas.push(t); m.visible = t.vista;
    t.ponto = partida.interacoes.add({ pos: p, raio: 1.9, quando: () => t.vista && !partida.ocupado && partida.fase === 'jogo', texto: () => `${t.dono === j() ? 'Recolher' : 'Desarmar'} ${item(tipo).nome.toLowerCase()}`, acao: async () => { if (t.dono !== j()) { const x = await trabalho(partida, 'Desarmando', 2.4, 'armadilhas', { base: .42 }); if (x.cancelado || !armadilhas.includes(t)) return; if (x.qualidade < .35) return pegar(t, j()); eventos.emitir('desarmou', { tipo }); } tirar(t); partida.modulos.inventario?.dar(tipo, 1, { q: t.q }); jogo.audio.tocar('coletar'); } });
    eventos.emitir('armou', { tipo, pos: p, dono }); return t; }
  const tirar = (t) => { const i = armadilhas.indexOf(t); if (i < 0) return; armadilhas.splice(i, 1); partida.interacoes.remover(t.ponto); sumir(t.malha); };
  function pegar(t, a) {
    const d = item(t.tipo), k = .6 + t.q * .8; tirar(t); jogo.audio.tocar(t.tipo === 'laco' ? 'bloqueio' : 'acerto', { dist: d2(t.pos, j().pos) }); partida.barulho(t.pos, 26, a); eventos.emitir('armadilha', { tipo: t.tipo, vitima: a, dono: t.dono });
    ferir(a, d.dano * k, { quem: t.dono || undefined, texto: t.tipo === 'laco' ? 'numa armadilha de laço' : 'numa armadilha de estrepe' }); if (d.sangra) a.efeitos.sangrando = Math.max(a.efeitos.sangrando, 6); if (d.prende) { a.preso = Math.max(a.preso, d.prende * k); if (a.ehJogador) soltarSe(a); }
    if (a.ehJogador) jogo.ui.aviso(t.tipo === 'laco' ? 'Você caiu num laço! Solte o pé' : 'Você pisou num estrepe e está sangrando', 'ruim'); else if (t.dono === j()) jogo.ui.aviso(`${a.nome} caiu na sua armadilha`, 'bom');
  }
  async function soltarSe(a) { fatorVel(partida, 'laco', 0); const solta = eventos.em('dano', () => {}); const { qualidade } = await minijogo(partida, 'sequencia', { titulo: 'Solte o pé do laço', teclas: 4, dif: .4, andarCancela: false }); solta(); if (qualidade > .3) a.preso = 0; fatorVel(partida, 'laco', 1); }
  async function armarJogador(tipo) {
    const inv = partida.modulos.inventario; tipo ??= ['estrepe', 'laco'].find((x) => inv?.contar(x)); if (!tipo || !inv?.contar(tipo)) return jogo.ui.aviso('Você não tem armadilhas na bolsa', 'ruim', 2); const p = frenteDe(partida, 1.3); if (mundo.aguaEm(p.x, p.z) > .1) return jogo.ui.aviso('Não dá para armar na água', 'ruim', 2);
    const { qualidade: q, cancelado } = await trabalho(partida, `Armando: ${item(tipo).nome}`, 2.6, 'armadilhas', { segura: false }); if (cancelado || !inv.contar(tipo)) return; inv.remover(tipo, 1); if (q < .2) { jogo.ui.aviso('A armadilha disparou na sua mão e quebrou', 'ruim'); ferir(j(), 6, { texto: 'na própria armadilha' }); return; }
    armar(tipo, p, j(), Math.min(1, q * .8 + hab(partida, 'armadilhas') * .3)); jogo.ui.aviso(q > .8 ? 'Armadilha pronta e bem escondida' : 'Armadilha pronta', 'bom', 2);
  }
  const co = mundo.coroa || { x: 0, z: 0, raio: 12 }; for (let i = 0; i < 20; i++) { const p = mundo.pontoLivre?.(r, { min: (co.raio || 12) + 14, max: (mundo.raio || 60) * .9 }); if (p) armar(r.chance(.55) ? 'laco' : 'estrepe', p, null, .4 + r() * .3); }
  let tv = 0; function verArmadilhas(dt) {
    if ((tv -= dt) > 0) return; tv = .1; const p = j(), ver = 2.6 + hab(partida, 'armadilhas') * 8 + (p.agachado ? 1.6 : p.correndo ? 0 : 1.2);
    for (const t of [...armadilhas]) { t.espera -= .1; const dj = d2(t.pos, p.pos); if (!t.vista && dj < ver * (1 - .4 * (t.oculta || 0))) { t.vista = true; t.malha.visible = true; if (hab(partida, 'armadilhas') > .2) { jogo.audio.tocar('tique'); jogo.ui.aviso(`Cuidado, armadilha no chão: ${item(t.tipo).nome.toLowerCase()}`, 'ruim', 2); } } if (t.espera > 0) continue;
      for (const a of partida.atores) if (a.vivo && a !== t.dono && !a.voa && !(t.dono?.bando && a.bando === t.dono.bando) && !(t.dono && a.aliado && t.dono === p) && !(t.dono?.aliado && (a.aliado || a.ehJogador)) && a.ator.noChao && Math.abs(a.pos.y - t.pos.y) < 1 && d2(a.pos, t.pos) < (t.tipo === 'laco' ? .42 : .5) && !(t.dono === null && !a.ehJogador && r.chance(.8))) { pegar(t, a); break; } }
  }
  for (const ev of ['dano', 'morte', 'alianca']) eventos.em(ev, (e) => { if (ev !== 'dano' || (!e.origem?.continuo && (e.alvo.ehJogador || e.origem?.quem === j()))) tedio = Math.max(0, tedio - (ev === 'morte' ? 10 : 5)); });
  const api = {
    disparar, armar, armarJogador, iniciarMuralha, ativos, armadilhas, lista, get tedio() { return tedio; }, set tedio(v) { tedio = v; folga = Math.min(folga, 0); }, catalogo: PERIGOS, muralha: null,
    tempExtra: (p) => ativos.reduce((s, g) => s + (g.fase === 'ativo' && g.def.temp && d2(g.pos, p) < g.raio ? g.def.temp * g.fraco : 0), 0),
    /** Está em área de perigo? Para a IA dos rivais: devolve o perigo mais próximo que cobre pos. */
    emPerigo: (pos, folgaR = 0) => ativos.find((g) => d2(g.pos, pos) < g.raio + folgaR) || (muralha && d2(muralha.pos, pos) > muralha.raio - 4 ? { id: 'muralha', pos: muralha.pos, raio: muralha.raio, dentro: true } : null),
    atualizar(dt) {
      if (!j()) return; cubos.atualizar(dt); fumo.atualizar(dt); if (partida.fase !== 'jogo') return; diretor(dt); verArmadilhas(dt); if (muralha) andarMuralha(dt);
      const e = jogo.entrada; if (j().vivo && !partida.ocupado && e.pressionou('KeyX')) { e.consumir('KeyX'); armarJogador(); }
      for (const g of [...ativos]) { g.t += dt; try { if (g.fase === 'aviso') { g.impl.aviso?.(Math.min(1, g.t / g.tAviso), dt); if (g.t >= g.tAviso) { g.fase = 'ativo'; g.t = 0; g.impl.inicio?.(); eventos.emitir('perigo', { id: g.id, pos: g.pos, raio: g.raio, fase: 'ativo', nome: g.nome, dica: g.dica }); } } else if (g.impl.ativo(g.t, dt) === false || g.t >= g.dura) encerrar(g); } catch (x) { console.error('perigo', g.id, x); encerrar(g); } }
    },
    sair() { for (const g of [...ativos]) g.impl.fim?.(); ativos.length = 0; cubos.dispose(); fumo.dispose(); contornos.forEach((c) => c.dispose()); if (muralha) { muralha.m.removeFromParent(); muralha.m.geometry.dispose(); muralha.m.material.dispose(); } },
  };
  return api;
}
