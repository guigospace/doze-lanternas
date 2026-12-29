// Capítulo 04 — a Sala de Exibição: praticar o que o distrito não ensina, fazer alianças, mostrar uma habilidade aos Arquitetos e combinar o fim.
import * as THREE from 'three';
import './exibicao.css';
import { Jogador, Interacoes } from '../../core/jogador.js';
import { laco } from '../../core/minijogos/laco.js';
import { distrito } from '../../dados/distritos.js';
import { HABILIDADES, IDS_HABILIDADES, ganhoDaAtividade, treinar as somar } from '../../dados/habilidades.js';
import { ACORDOS, MAX_ALIADOS, aliancasDe, ehAliado, recusou, contrariados, mudarForca, formarGrupos, notaDosArquitetos } from '../../dados/aliancas.js';
import { ESTILOS, estiloDe } from '../../dados/estilos.js';
import { quemEstudou } from '../../dados/estudo.js';
import { falar } from '../../dados/falas.js';
import { dist2D, sorteador, suave } from '../../core/util.js';
import { Ator } from '../../core/ator.js';
import { Cena, limparCena, cidadao, semSombra } from '../capital/comum.js';
import { treinar } from '../distrito/treinos/index.js';
import { montarSalao, Estilhacos, PALCO, TAPETE, SAIDA, GALERIA, RINGUE } from './salao.js';
import { Sessao } from '../../ringue/sessao.js';
import { povoar, darGestos, Arquitetos, Apresentacoes, CHEFE, nomeDaHab } from './gente.js';
import { conversar, lanternas, SAIU } from './conversa.js';
import { jeito } from './assuntos.js';
const PRATICAS = 3, ANTES_DA_VEZ = 4;   // quantos rivais se apresentam antes de chamarem o jogador

export default async function (jogo, par = {}) {
  const e = jogo.estado, eu = e.tributo, d = distrito(eu.distrito), al = aliancasDe(e), ui = jogo.ui, au = jogo.audio, en = jogo.entrada, h = ui.escapar, r = sorteador(e.semente + 'exibicao');
  const cena = new THREE.Scene(), daqui = [d.primaria, ...d.secundarias], salao = montarSalao(cena, IDS_HABILIDADES.filter((i) => !daqui.includes(i))), { mundo } = salao, estilhacos = new Estilhacos(cena);
  const jogador = new Jogador(jogo, { mundo, cena, x: 0, z: 10.6, rot: Math.PI, camera: { distancia: 4.2, maxDist: 6, limites: { minX: -18.6, maxX: 18.6, minZ: -10.6, maxZ: 13.5, minY: .3, maxY: 8.4 } } }), inter = new Interacoes(jogo), corte = new Cena(jogo, jogador), ator = darGestos(jogador.ator);
  mundo.circulo(2.35, 13.1, .3, { topo: 1.9 }); const pessoas = povoar(e, { mundo, livre: salao.livre, cena }), arq = new Arquitetos(mundo, cena), sinal = new AbortController(), memos = new Map(), vistos = new Set(), feitas = new Set(),
    guarda = semSombra(new Ator({ ...cidadao('guarda-porta'), breasts: false, height: 'tall', width: 'wide', headwear: 'none', accessories: [], top: 'armor', topColor1: '3A3166', topColor2: 'D9A441', bottom: 'armor', bottomColor1: '2A2448', bottomColor2: 'D9A441', shoes: 'greaves', shoeColor: '2A2422', rightWeapon: 'spear' }, { mundo: salao.livre, cena, x: 2.35, z: 13.1, rot: Math.PI, lod: true }));
  let fase = 'abertura', vez = 0, raia = null, olhar = null, chamado = false, apresentou = !!par.jaFoi, ocupado = false, tVe = 0, bonusNota = 0, texto = '';
  const vivo = () => fase !== 'fora', seguir = async (p) => { const x = await p; if (!vivo()) throw SAIU; return x; }, dados = (t) => ({ nome: t.nome, jogador: eu.nome, distrito: distrito(t.distrito).nome });
  const ap = new Apresentacoes({ jogo, cena, pessoas, salao, estilhacos, arquitetos: arq, aoTerminar(p) { ui.aviso(`${p.t.nome}, de ${distrito(p.t.distrito).nome}, mostrou ${nomeDaHab(p.t)}. Nota ${p.t.nota}.`, '', 5); if (!apresentou && !chamado && ap.feitas.length >= ANTES_DA_VEZ) chamado = 'logo'; objetivo(); } });
  jogador.controle = false; jogador.semCamera = true;

  function objetivo() {
    if (ocupado) return;
    const sub = [apresentou ? 'A saída fica no fundo da sala.' : chamado === true ? 'O palco fica no meio da sala.' : 'O palco fica no meio da sala. Não precisa esperar a sua vez.', `Opcional: praticar (${feitas.size} de ${PRATICAS}), fazer aliados (${al.jogador.membros.length} de ${MAX_ALIADOS}) e lutar no ringue.`].join(' ');
    const tit = apresentou ? 'Siga para a arena quando quiser' : chamado === true ? 'É a sua vez! Suba ao palco' : 'Apresente-se quando quiser'; if (texto === tit + sub) return; texto = tit + sub; ui.objetivo(tit, sub);
  }
  /** Só uma cena por vez; some com o objetivo e devolve tudo no fim. */
  async function cenaDe(fn) { if (ocupado) return; ocupado = true; ui.dica(null); document.getElementById('ex-ganho')?.remove(); ui.objetivo(null); texto = ''; try { return await fn(); } catch (x) { if (x !== SAIU) throw x; } finally { ocupado = false; if (vivo()) { olhar = null; jogador.semCamera = false; jogador.controle = true; objetivo(); } } }
  const mirar = (p, a, vel = 5) => { jogador.semCamera = true; olhar = { p: new THREE.Vector3(...p), a: new THREE.Vector3(...a), vel }; };

  // ---- práticas ----
  /** Quem está dentro da raia de treino some enquanto ela é usada. */
  const naRaia = (p, x) => { const dx = x.x - p.x, dz = x.z - p.z, s = Math.sin(p.rot), c = Math.cos(p.rot), f = dx * s + dz * c, l = dx * c - dz * s; return Math.abs(l) < 3.2 && f > -6.6 && f < 7; };
  const treinarEm = async (hab, posto) => { raia = posto; try { return await treinar(jogo, hab, { nivel: eu.habilidades[hab], distrito: d, cena, jogador, posto, sinal: sinal.signal }); } finally { raia = null; for (const p of pessoas) p.a.grupo.visible = true; } };
  const praticar = (p) => cenaDe(async () => {
    p.abrir(true); let x = null; try { x = await treinarEm(p.hab, p); } catch (erro) { console.error('prática', p.hab, erro); ui.aviso('A prática foi interrompida.', 'ruim'); } finally { p.abrir(false); } if (!vivo() || !x || x.cancelado) return;
    const antes = eu.habilidades[p.hab], q = ganhoDaAtividade(x.nota), novo = somar(eu.habilidades, p.hab, q), H = HABILIDADES[p.hab]; feitas.add(p.hab); if (feitas.size >= PRATICAS) for (const k of estacoes) k.s.visible = false; p.s.visible = false;
    const c = ui.el('div', { id: 'ex-ganho', class: 'folha', html: `<h2>${H.icone} ${H.nome} +${(novo - antes).toFixed(1).replace('.', ',')}</h2><p>${x.nota > .85 ? 'Excelente!' : x.nota > .55 ? 'Bom trabalho.' : x.nota > .25 ? 'Dá para melhorar.' : 'Não foi muito bem, mas você aprendeu alguma coisa.'} ${feitas.size < PRATICAS ? `Você ainda pode praticar ${PRATICAS - feitas.size === 1 ? 'mais uma vez' : 'mais duas vezes'}.` : 'Essa foi a sua última prática.'}</p><div class="barra"><i style="width:${antes * 10}%"></i><i class="novo" style="width:${(novo - antes) * 10}%"></i></div>` }); au.tocar('sucesso'); setTimeout(() => c.remove(), 3800);
  });
  const { estacoes } = salao; for (const p of estacoes) inter.add({ pos: p.pos, raio: 1.7, texto: () => `${p.texto} (${HABILIDADES[p.hab].nome}, nível ${Math.floor(eu.habilidades[p.hab])})`, quando: () => fase === 'livre' && !ocupado && feitas.size < PRATICAS && !feitas.has(p.hab), acao: () => praticar(p) });

  // ---- conversas ----
  /** Câmera de lado, no lado mais livre de gente. */
  function dupla(a, b) {
    const mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2, dx = b.x - a.x, dz = b.z - a.z, n = Math.hypot(dx, dz) || 1; let m = null, mv = 1e9;
    for (const s of [-1, 1]) for (const g of [0, .5, -.5]) { const px = -dz / n * s, pz = dx / n * s, x = mx + (px * Math.cos(g) + dx / n * Math.sin(g)) * 3, z = mz + (pz * Math.cos(g) + dz / n * Math.sin(g)) * 3; let v = Math.abs(g) * .4 + (Math.abs(x) > 18.3 || z > 13.3 || z < -10.5 ? 9 : 0); for (const p of pessoas) if (p.a.pos !== b) for (const k of [.35, .7, 1]) if (Math.hypot(p.pos.x - (mx + (x - mx) * k), p.pos.z - (mz + (z - mz) * k)) < .75) v += 2; for (const c of mundo.perto(x, z, .5)) if (c.topo > 1.2 && mundo.dentro(c, x, z, .3)) v += 3; if (v < mv) { mv = v; m = [x, z]; } }
    const y = Math.max(a.y, b.y); mirar([m[0], y + 1.55, m[1]], [mx, y + (innerHeight < 540 ? -.05 : .1), mz]); tampa = [m, [mx, mz]];
  }
  let tampa = null;   // esconde quem ficar entre a câmera e a conversa
  const falarCom = (p) => cenaDe(async () => {
    const t = p.t, b = p.a.pos; jogador.controle = false; ator.laco('Idle'); p.falando = true; p.guardarArma(); if (p.l.faz === 'Sit') p.a.soltar();
    try {
      const n = dist2D(ator.pos, b) || 1, ux = (ator.pos.x - b.x) / n, uz = (ator.pos.z - b.z) / n, x0 = ator.pos.x, z0 = ator.pos.z, x1 = b.x + ux * 1.05, z1 = b.z + uz * 1.05; p.alvo = Math.atan2(ux, uz); jogador.segue = false; ator.olharPara(b); jogador.cam.giro = ator.rot; dupla({ x: x1, y: b.y, z: z1 }, b);
      jogo.animar(.4, (k) => { ator.pos.x = x0 + (x1 - x0) * k; ator.pos.z = z0 + (z1 - z0) * k; });
      if (ehAliado(e, t.id)) return void await seguir(ui.dialogo(t.nome, falar(jogo, 'exibicao.aliado', dados(t), 'A gente se encontra lá dentro. Fica perto de mim.'), { ator: p.a, expressao: 'happy' }));
      if (recusou(e, t.id)) return void await seguir(ui.dialogo(t.nome, 'Eu já respondi. Boa sorte lá dentro.', { ator: p.a, expressao: 'bored' }));
      if (al.jogador.membros.length >= MAX_ALIADOS) return void await seguir(ui.dialogo(t.nome, `Você já tem ${MAX_ALIADOS} aliados. Aliança grande demais sempre dá briga.`, { ator: p.a, expressao: 'neutral' }));
      if (!memos.has(t.id)) memos.set(t.id, {}); const x = await conversar({ jogo, pessoa: p, eu: ator, memo: memos.get(t.id), viu: vistos.has(t.id), bonusNota, vivo });
      if (x === 'aliado') { const bravos = pessoas.filter((q) => contrariados(e, t.id).includes(q.t.id) && !recusou(e, q.t.id)); if (bravos.length) setTimeout(() => { if (!vivo()) return; for (const q of bravos) if (!q.ocupada && !q.falando) q.a.tocar('ExiNao'); ui.aviso('Alguém na sala não gostou dessa aliança.', 'ruim', 5); }, 2500); ui.aviso(`${t.nome} agora faz parte da sua aliança.${t.estudado ? ` ${ESTILOS[estiloDe(t)].ajuda}` : ''}`, 'bom', 6); irAoTapete(p); if (al.jogador.membros.length === 1) ui.aviso('Seus aliados esperam no tapete, perto da saída.', '', 6); }
    } finally { p.falando = false; if (vivo() && !p.aliada) p.pegarArma(); tampa = null; if (vivo()) for (const q of pessoas) q.a.grupo.visible = true; if (vivo() && p.l.faz === 'Sit' && !p.ocupada) p.sentar(); }
  });
  const lugarNoTapete = (i) => { const a = Math.PI + (i - 1) * .95; return [TAPETE.x + Math.sin(a) * 1.15, TAPETE.z + Math.cos(a) * 1.15, a + Math.PI]; };
  function irAoTapete(p) { p.aliada = true; const i = al.jogador.membros.indexOf(p.t.id); p.falando = false; p.mudar(...lugarNoTapete(i)); }
  for (const p of pessoas) inter.add({ pos: p.pos, raio: 1.9, texto: () => (ehAliado(e, p.t.id) ? `Falar com ${p.t.nome}` : `Conversar com ${p.t.nome} (distrito ${p.t.distrito})`), quando: () => fase === 'livre' && !ocupado && !p.ocupada, acao: () => falarCom(p) });

  // ---- a apresentação do jogador ----
  function escolherHab(repete) {
    return new Promise((ok) => {
      const l = IDS_HABILIDADES.slice().sort((a, b) => eu.habilidades[b] - eu.habilidades[a]), p = ui.painel(`<h2>${repete ? 'Quer tentar de novo?' : 'O que você vai mostrar?'}</h2><p>Os Arquitetos dão uma nota de 1 a 12. Ela depende do seu nível e de como você se sai agora.</p><div class="habs">${l.map((k, i) => `<button data-h="${k}" class="${i ? '' : 'brasa'}"><span>${HABILIDADES[k].icone}</span><b>${HABILIDADES[k].nome}</b><small>nível ${Math.floor(eu.habilidades[k])}</small></button>`).join('')}</div><button class="botao" data-h="">Voltar depois</button>`);
      p.el.id = 'ex-habs'; p.el.querySelector('.habs button').focus({ preventScroll: true }); const sair = (v) => { p.fechar(); ok(v); }; ui.pendentes.add(() => ok(null));
      p.el.onclick = (ev) => { const b = ev.target.closest('[data-h]'); if (b) { au.tocar('clique'); sair(b.dataset.h || null); } };
    });
  }
  const exibir = () => cenaDe(async () => {
    if (ap.ocupado) return;
    jogador.controle = false; let nota = 0, hab = null, x = null; const volta = ator.pos.clone();
    for (let i = 0; ; i++) {
      ator.pos.set(PALCO.x, PALCO.y, PALCO.z); ator.rot = PALCO.rot; jogador.cam.giro = PALCO.rot; mirar([2.6, 2.3, 1.2], [0, 1.9, -7]); hab = await seguir(escolherHab(i > 0)); if (!hab) { ator.pos.copy(volta); return; }
      olhar = null; x = await treinarEm(hab, PALCO); if (!vivo()) return; if (x && !x.cancelado) break;
    }
    ator.pos.set(PALCO.x, PALCO.y, PALCO.z); ator.rot = PALCO.rot; nota = notaDosArquitetos(x.nota, eu.habilidades[hab]); eu.nota = nota; e.exibicao = { habilidade: hab, nota }; apresentou = true; chamado = false; bonusNota = Math.round((nota - 6) * 1.5) / 100;
    en.bloquear('cena', true); ui.faixas(true);
    try {
      jogo.camera.position.set(1.6, 3.4, -5.4); mirar([.9, 4.6, -7.4], [0, 5.3, GALERIA.z], 1.4); ui.legenda('Os Arquitetos conversam baixinho entre si…'); await seguir(jogo.esperar(2.2)); ui.legenda(null); arq.reagir(nota); if (nota >= 9) au.tocar('multidao', { vol: .6 });
      const tipo = nota >= 9 ? 'bom' : nota >= 5 ? 'medio' : 'ruim'; await seguir(ui.dialogo(CHEFE, falar(jogo, `exibicao.organizador.${tipo}`, dados(eu), { bom: 'Muito bem! Faz tempo que eu não via uma apresentação assim.', medio: 'Foi bom. Ainda falta alguma coisa, mas foi bom.', ruim: 'Já acabou? Bem, obrigada por tentar.' }[tipo]), { ator: arq.chefe, expressao: nota >= 9 ? 'happy' : nota >= 5 ? 'neutral' : 'bored' }));
      jogo.camera.position.set(-2.4, 1.9, -1.4); mirar([0, 2.1, -1.2], [0, 2.75, -10.6], 1.6); salao.lampadas.pintar(0); const el = ui.el('div', { id: 'ex-nota', html: '<small>Sua nota</small><b>0</b>' }), b = el.querySelector('b'); let n = 0; await seguir(jogo.esperar(.6));
      await seguir(laco(jogo, (_, s) => { const k = Math.min(nota, Math.floor(s / .26) + 1); if (k !== n) { n = k; salao.lampadas.pintar(n); b.textContent = n; au.nota(262 * 2 ** (n * 2 / 12), .5, { onda: 'triangle', vol: .2 }); } return s > nota * .26 + 1.5 || undefined; }));
      el.classList.add('fim'); au.tocar(nota >= 5 ? 'sucesso' : 'erro'); if (nota >= 9) { ator.tocar('ExiFesta'); for (const c of [0xf0a63a, 0xd8432b, 0x4fc2a0]) estilhacos.soltar(0, 2.4, PALCO.z, c, 24, 3.4); } await seguir(jogo.esperar(1.4)); el.remove();
    } finally { ui.faixas(false); ui.legenda(null); en.liberar('cena'); }
    await seguir(placar()); salao.lampadas.pintar(0); ator.pos.set(0, 0, 3.6); ator.rot = 0; jogador.cam.giro = 0; jogador.cam.inclina = .22; jogador.cam.pronta = false; ap.t = 5;
    ui.aviso(nota >= 8 ? 'Nota alta: agora os outros tributos ouvem você com mais atenção.' : nota <= 4 ? 'Nota baixa: agora fica um pouco mais difícil conseguir aliados.' : 'Pronto! Se quiser, ainda dá para praticar e conversar antes de sair.', nota >= 5 ? 'bom' : '', 7);
  });
  /** As melhores notas, com o jogador e os aliados sempre à vista. */
  function placar() {
    const l = e.elenco.slice().sort((a, b) => b.nota - a.nota || (a.ehJogador ? -1 : b.ehJogador ? 1 : 0)), pos = (t) => l.indexOf(t) + 1, nosso = (t) => t.ehJogador || ehAliado(e, t.id), cabe = innerHeight < 385 ? 7 : innerHeight < 540 ? 8 : 10; let topo = 6; const lista = () => l.filter((t, i) => i < topo || nosso(t)); while (lista().length > cabe) topo--; const ve = lista();
    return new Promise((ok) => {
      const p = ui.painel(`<h2>Notas dos Arquitetos</h2><ol>${ve.map((t) => `<li class="${t.ehJogador ? 'eu' : ehAliado(e, t.id) ? 'aliado' : ''}"><span>${pos(t)}º</span><b>${h(t.nome)}</b><small>${h(distrito(t.distrito).nome)}${ehAliado(e, t.id) ? ', aliança' : ''}</small>${lanternas(t.nota, 12)}<em>${t.nota}</em></li>`).join('')}</ol><button class="botao brasa">Continuar</button>`); p.el.id = 'ex-placar'; ui.pendentes.add(() => ok());
      const b = p.el.querySelector('button'); b.focus({ preventScroll: true }); b.onclick = () => { au.tocar('clique'); p.fechar(); ok(); };
    });
  }
  inter.add({ pos: { x: PALCO.x, y: 0, z: 2.6 }, raio: 2.3, texto: () => (ap.ocupado ? 'Pedir para ser o próximo' : 'Subir ao palco e se apresentar'), quando: () => fase === 'livre' && !ocupado && !apresentou && !(ap.ocupado && chamado), acao: () => { if (!ap.ocupado) return exibir(); chamado = 'logo'; au.tocar('bom'); ui.aviso(`Combinado. Assim que ${ap.atual.t.nome} terminar, o palco é seu`, 'bom', 5); } });

  // ---- o ringue: treino de combate, quantas vezes quiser ----
  let sessao = null; const lugar = { cena, centro: RINGUE, camera: { minX: .7 - RINGUE.x, maxX: 22.3 - RINGUE.x, minZ: 15.4 - RINGUE.z, maxZ: 37.6 - RINGUE.z, minY: .15, maxY: 6.6 } };
  /** O salão para enquanto se luta e volta igual: nem a vez dos outros, nem as práticas mudam. */
  const lutar = () => cenaDe(async () => {
    const s = sessao = new Sessao(jogo, lugar, { aoEntrar() { ator.grupo.visible = false; for (const p of pessoas) p.a.grupo.visible = false; au.musica('arena'); } });
    try { await s.rodar(); } finally { const lutou = !!s.ringue; s.dispose(); sessao = null; if (vivo() && lutou) { for (const p of pessoas) p.a.grupo.visible = true; ator.grupo.visible = true; ator.soltar(); jogador.cam.pronta = false; en.usarPonteiro(true); au.musica('capital'); } }
  });
  inter.add({ pos: { ...RINGUE.painel, y: 0 }, raio: 2.1, texto: 'Treinar combate', quando: () => fase === 'livre' && !ocupado, acao: lutar });
  const LS = jogador.cam.limites, SALAO = { ...LS }; let noAnexo = null;
  /** No salão a câmera desliza junto às paredes; passando pela porta do ringue, esbarra nelas. */
  function zona(dt) {
    const p = jogador.pos, n = p.z > 13.3; if (n !== noAnexo) { noAnexo = n; if (n) Object.assign(LS, { maxX: 22.3, maxZ: 37.5, maxY: 7 }); else Object.assign(LS, { ...SALAO, maxZ: Math.max(SALAO.maxZ, jogo.camera.position.z) }); }
    if (!n && LS.maxZ > SALAO.maxZ) LS.maxZ = Math.max(SALAO.maxZ, LS.maxZ - Math.max(.5, LS.maxZ - SALAO.maxZ) * 4 * dt); const vaza = !n && LS.maxZ <= SALAO.maxZ; if (vaza !== salao.paredes[0].vazaCamera) for (const c of salao.paredes) c.vazaCamera = vaza;
    salao.luz.seguir(p.z > 15 ? { x: RINGUE.x, y: 0, z: RINGUE.z } : { x: 0, y: 0, z: 1 });
  }

  // ---- a reunião e a saída ----
  async function reuniao(aliados) {
    await seguir(ui.cortina(true)); ui.faixas(true); jogador.controle = false; aliados.forEach((p, i) => { p.parar(); const [x, z, rot] = lugarNoTapete(aliados.length === 1 ? 1 : i); p.pos.set(x, 0, z); p.rot = p.a.rot = rot; p.a.soltar(); }); ator.pos.set(TAPETE.x, 0, TAPETE.z + 1.2); ator.rot = Math.PI;
    tampa = null; for (const p of pessoas) p.a.grupo.visible = aliados.includes(p) || dist2D(p.pos, TAPETE) > 3.4; fixos = true; jogo.camera.position.set(TAPETE.x + 3, 2.3, TAPETE.z + 2.6); mirar([TAPETE.x + 2.3, 1.9, TAPETE.z + 2.7], [TAPETE.x - .1, .85, TAPETE.z - .3], 1); await seguir(ui.cortina(false));
    ui.legenda('Antes de sair, sua aliança se reúne para decidir uma coisa difícil: e se no fim só sobrarem vocês?'); await seguir(ui.esperarToque(5)); ui.legenda(null);
    for (const p of aliados) { const j = jeito(p.t); mirar([TAPETE.x + (p.pos.x - TAPETE.x) * .2 + .7, 1.6, TAPETE.z + 1.1], [p.pos.x, innerHeight < 540 ? .95 : 1.1, p.pos.z], 4); ator.grupo.visible = false; p.a.tocar('ExiPensa'); await seguir(ui.dialogo(p.t.nome, j.porque, { ator: p.a, expressao: j.opina === 'batalha' ? 'angry' : 'neutral' })); }
    ator.grupo.visible = true; mirar([TAPETE.x + 2.3, 1.9, TAPETE.z + 2.7], [TAPETE.x - .1, innerHeight < 540 ? -.1 : .1, TAPETE.z - .3], 3);
    const votos = (k) => aliados.filter((p) => jeito(p.t).opina === k), acordo = await seguir(new Promise((ok) => {
      const p = ui.painel(`<h2>A palavra final é sua</h2><p>Quem concorda com você confia mais na aliança. Quem não concorda confia um pouco menos.</p><div class="dois">${Object.entries(ACORDOS).map(([k, a]) => `<button data-k="${k}"><b>${a.nome}</b><span>${a.texto}</span><small>${votos(k).length ? `Votos: ${votos(k).map((q) => h(q.t.nome)).join(', ')}` : 'Nenhum voto'}</small></button>`).join('')}</div>`, { classe: 'folha', estilo: 'left:50%;bottom:5%;transform:translateX(-50%);z-index:40' }); p.el.id = 'ex-acordo'; ui.pendentes.add(() => ok(null)); p.el.querySelector('button').focus({ preventScroll: true });
      p.el.onclick = (ev) => { const b = ev.target.closest('[data-k]'); if (b) { au.tocar('clique'); p.fechar(); ok(b.dataset.k); } };
    }));
    al.jogador.acordo = acordo; for (const p of aliados) { const sim = jeito(p.t).opina === acordo; mudarForca(e, p.t.id, sim ? 8 : -6); p.a.tocar(sim ? 'ExiSim' : 'ExiNao'); ui.aviso(sim ? `${p.t.nome} gostou da decisão.` : `${p.t.nome} queria outra coisa, mas aceitou.`, sim ? 'bom' : '', 5); } await seguir(jogo.esperar(1.6));
    for (const a of [ator, ...aliados.map((p) => p.a)]) a.tocar('ExiAperto', { manter: true }); au.tocar('bom'); mirar([TAPETE.x + 1.5, 2.3, TAPETE.z + 1.7], [TAPETE.x, .9, TAPETE.z], 2); ui.legenda(`Combinado: ${acordo === 'batalha' ? 'se só sobrarem vocês, a luta começa na hora.' : 'se só sobrarem vocês, cada um foge para um canto antes da luta.'}`); await seguir(ui.esperarToque(3.6)); ui.legenda(null);
  }
  let fixos = false;
  const sair = () => cenaDe(async () => {
    if (!apresentou) return void await seguir(ui.dialogo('Guarda da porta', 'Ninguém sai antes de se apresentar. Fale com os Arquitetos no palco.', { ator: guarda }));
    const n = al.jogador.membros.length, x = await seguir(ui.dialogo('Guarda da porta', `O elevador vai direto para a arena.${n ? '' : ' Você está sem aliados.'}${feitas.size < PRATICAS ? ` Você ainda pode praticar ${PRATICAS - feitas.size === 1 ? 'uma vez' : `${PRATICAS - feitas.size} vezes`}.` : ''} Quer ir agora?`, { escolhas: [{ texto: 'Ir para a arena.', valor: 1 }, { texto: 'Ficar mais um pouco.', valor: 0 }], ator: guarda })); if (!x) return;
    await terminar();
  });
  async function terminar() { fase = 'saida'; const aliados = pessoas.filter((p) => ehAliado(e, p.t.id)); if (aliados.length) { en.bloquear('cena', true); await reuniao(aliados); } formarGrupos(e); jogo.irPara('arena'); }
  inter.add({ pos: { x: SAIDA.x, y: 0, z: SAIDA.z }, raio: 1.8, texto: () => (apresentou ? 'Ir para a arena' : 'Elevador da arena'), quando: () => fase === 'livre' && !ocupado, acao: sair });

  async function chamar() { chamado = true; au.tocar('sino'); ui.legenda(`${CHEFE}: “${eu.nome}, de ${d.nome}. É a sua vez. Pode subir ao palco.”`, 6); objetivo(); }
  jogador.cam.giro = Math.PI; if (window) window.__e = { jogador, pessoas, estacoes, ap, salao, inter, memos, vistos, feitas, arq, al, praticar, falarCom, exibir, sair, terminar, placar, reuniao, lutar, get sessao() { return sessao; }, get fase() { return fase; }, get ocupado() { return ocupado; }, get apresentou() { return apresentou; }, set apresentou(v) { apresentou = v; }, get chamado() { return chamado; }, get bonusNota() { return bonusNota; } };
  const mira = new THREE.Vector3(), q0 = new THREE.Quaternion(), M = new THREE.Matrix4();
  return {
    cena,
    async iniciar() {
      au.musica('capital');
      if (!par.livre) {
        corte.comecar(); jogo.camera.position.set(0, 3, 12); jogo.camera.lookAt(0, 3, -10); await ui.capitulo('Capítulo 04', 'Sala de Exibição', 'Amanhã começa a Vigília. Hoje, os tributos mostram aos Arquitetos o que sabem fazer.', 5); if (!vivo()) return;
        corte.legenda('Os Arquitetos assistem de cima e dão uma nota de 1 a 12 para cada tributo.', 4.4); await corte.camera({ pos: [0, 2.6, 9], alvo: [0, 3.6, -11] }, { pos: [0, 4.4, 0], alvo: [0, 5, -12.7] }, 4.6); if (!vivo()) return;
        corte.legenda('Se quiser, pratique nas estações dos lados até três habilidades que o seu distrito não ensina.', 4.6); await corte.camera({ pos: [-4, 3.6, 6], alvo: [-14, 1, -3] }, { pos: [-5, 3.2, 1], alvo: [-14, 1, -5] }, 4.8); if (!vivo()) return;
        corte.legenda('Também dá para fazer amigos. Um aliado não ataca você e luta ao seu lado na arena.', 4.6); await corte.camera({ pos: [1, 2.4, 11.4], alvo: [-3.4, 1, 6.3] }, { pos: [-1, 1.9, 9], alvo: [-3.4, 1.1, 6.3] }, 4.8); if (!vivo()) return; corte.acabar();
      }
      jogador.controle = true; jogador.semCamera = false; jogador.cam.pronta = false; fase = 'livre'; objetivo(); const n = quemEstudou(e).length; if (e.elenco.some((t) => t.estudado)) ui.aviso('A luz sobre a cabeça mostra quem você já estudou.', '', 6); setTimeout(() => vivo() && ui.aviso(`${n} tributos estudaram você${n > 5 ? ' por causa do seu carisma' : ''}. Na arena, vão achar você com mais facilidade.`, '', 7), 7000);
    },
    atualizar(dt) {
      if (sessao?.ringue) return sessao.atualizar(dt); zona(dt);
      vez++; corte.atualizar(dt); salao.atualizar(dt); estilhacos.atualizar(dt); jogador.atualizar(dt); guarda.atualizar(dt, jogo.camera); arq.atualizar(dt, jogo.camera, ap.atual ? ap.atual.pos : jogador.pos);
      ap.atualizar(dt, fase === 'livre' && !chamado && !(ocupado && raia === PALCO) && !fixos, jogador.pos);
      for (const p of pessoas) { p.atualizar(dt, jogo.camera, vez); if (raia) p.a.grupo.visible = !naRaia(raia, p.pos); else if (tampa && !p.falando) { const [c, m] = tampa; let v = true; for (const k of [0, .3, .6, 1]) if (Math.hypot(p.pos.x - (m[0] + (c[0] - m[0]) * k), p.pos.z - (m[1] + (c[1] - m[1]) * k)) < .7 + k * .9) v = false; p.a.grupo.visible = v; } }
      if (olhar) { const c = jogo.camera, k = 1 - Math.exp(-olhar.vel * dt); c.position.lerp(olhar.p, k); mira.copy(olhar.a); M.lookAt(c.position, mira, c.up); q0.setFromRotationMatrix(M); c.quaternion.slerp(q0, Math.min(1, k * 1.6)); }
      if (fase !== 'livre') return; if (!ocupado) inter.atualizar(dt, jogador.pos);
      if (chamado === 'logo' && !ap.ocupado && !ocupado) chamar();
      // assistir a uma apresentação de perto rende uma dica para a conversa
      const p = ap.atual; if (p && ap.fase === 'mostra' && !ocupado && dist2D(jogador.pos, PALCO) < 11.5 && !vistos.has(p.t.id)) { if ((tVe += dt) > 3) { tVe = 0; vistos.add(p.t.id); ui.aviso(`Você reparou em ${p.t.nome}: ${jeito(p.t).dica}. Isso ajuda na conversa.`, 'bom', 6); } } else if (!p) tVe = 0;
    },
    sair() { fase = 'fora'; sessao?.dispose(); sinal.abort(); au.musica(null); jogador.dispose(); guarda.dispose(); for (const p of pessoas) p.dispose(); arq.dispose(); ap.dispose(); estilhacos.dispose(); salao.sair(); limparCena(cena); },
  };
}
