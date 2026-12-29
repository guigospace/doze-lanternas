// Capítulo 03 — Auréola: ateliê, praça, desfile e a porta do teatro.
import * as THREE from 'three';
import { iluminar } from '../../core/luz.js';
import { Ator } from '../../core/ator.js';
import { Jogador, Interacoes } from '../../core/jogador.js';
import { parceiro } from '../../core/estado.js';
import { distrito } from '../../dados/distritos.js';
import { sorteador, dist2D } from '../../core/util.js';
import { falar, variar } from '../../dados/falas.js';
import { ATELIE } from './textos.js';
import { Voxels, mesh } from 'guigo-voxel-engine';
import { Cena, Plateia, Baloes, cidadao, darPoses, detalhe, semSombra, estrelas, empurrar, limparCena } from './comum.js';
import { montarCidade, LUGAR } from './cidade.js';
import { PECAS, VERBA, TRAJE_PADRAO, motivoDe, roupaDeGala, configDeGala } from './trajes.js';
import { desfilar } from './desfile.js';
import * as gente from './encontros.js';
import './capital.css';

export default async function (jogo, params = {}) {
  const e = jogo.estado, d = distrito(e.tributo.distrito), par = parceiro(e), r = sorteador(e.semente + 'capital'), cena = new THREE.Scene();
  const luz = iluminar(cena, { cor: 0xb9b0ff, intensidade: 1.5, ceu: 0x9a86d8, chao: 0x6a4058, ambiente: 1.5, direcao: [-6, 12, 5], area: 20, fundo: 0x2a2150, neblina: [45, 150] });
  const cid = montarCidade(cena), { mundo } = cid; estrelas(cena, 380, 320); const baloes = new Baloes(cena, 46, { raio: 60, y0: 9, y1: 44, vel: .35, escala: 1.6 });
  const plateia = new Plateia(cena, cid.arq, 'arq'), luzFlash = new THREE.PointLight(0xffffff, 0, 14, 1.4); cena.add(luzFlash);
  // ateliê: um estúdio fora do mapa
  const S = new THREE.Vector3(0, -40, -70), av = new Voxels(); av.box(-50, -1, -34, 50, 0, 50, (x, y, z) => ((x >> 3) + (z >> 3)) % 2 ? '7A2F52' : '8A3A5E'); av.box(-50, 0, -36, 50, 56, -34, (x, y) => (x % 10 === 0 ? 'C9A15A' : y % 14 === 13 ? '5E2A4A' : '4A2140')); av.cylinder(0, 0, 0, 3, 13, (x, y, z) => (Math.hypot(x, z) > 11.4 ? 'FFE08A' : 'F4E4C4')); for (const s of [-1, 1]) { av.box(s * 30 - 7, 0, -33, s * 30 + 7, 38, -31, 'C9A15A'); av.box(s * 30 - 6, 1, -31, s * 30 + 6, 37, -30, '9FD0DC'); av.box(s * 44 - 1, 0, -10, s * 44 + 1, 40, -8, '3A3166'); for (let i = 0; i < 5; i++) av.box(s * 44 - 8 + i * 3, 14, -10, s * 44 - 6 + i * 3, 36, -7, ['E9517A', '2FB7A8', 'F0A63A', '9FE8E0', 'D8432B'][i]); av.ellipsoid(s * 18, 50, -20, 4, 4, 4, 'FFF0C8', true); }
  const atelieM = mesh(av, { size: .05, origin: 'none' }); atelieM.position.copy(S); cena.add(atelieM); const la = new THREE.PointLight(0xffe0c0, 16, 9, 1.4); la.position.set(S.x + 1, S.y + 2.6, S.z + 2.2); cena.add(la);

  const jogador = new Jogador(jogo, { mundo, cena, x: 0, z: -10, rot: 0, config: { ...e.tributo.config, ...roupaDeGala(d, e.traje || TRAJE_PADRAO) }, camera: { distancia: 4.2, maxDist: 6 } }), inter = new Interacoes(jogo), corte = new Cena(jogo, jogador); darPoses(jogador.ator);
  const atores = [], por = (cfg, x, z, rot, perto = 24) => { const a = new Ator({ ...cfg, rightWeapon: null, leftWeapon: null }, { mundo, cena, x, z, rot, lod: true }); a.perto = perto; atores.push(a); return a; };
  const topo = e.elenco.filter((t) => !t.ehJogador && t !== par).sort((a, b) => b.nota - a.nota)[0], gala = (f, t) => ({ ...f.config, ...roupaDeGala(distrito(f.distrito), t) });
  const A = {
    patro: por({ ...cidadao('opala'), breasts: true, headwear: 'aur-leque', headwearColor1: '9FE8E0', headwearColor2: 'E9517A', hair: 'crownBraid', top: 'corset', topColor1: '2FB7A8', topColor2: 'F4E4C4', bottom: 'tieredSkirt', bottomColor1: '2FB7A8', bottomColor2: 'F0A63A', hairColor: 'E8E8EE' }, -6.6, 3.4, 1.2),
    rep: por({ ...cidadao('fagulha'), headwear: 'aur-halo', headwearColor1: 'FF8A3A', headwearColor2: 'D8432B', top: 'longCoat', topColor1: 'D8432B', topColor2: 'F0A63A', bottom: 'stripedPants', glasses: 'round', hairColor: 'D63A2F' }, 5.2, 11, Math.PI),
    rival: por(gala(topo, { cabeca: 'intimidacao', costas: 'intimidacao', tom: 'intimidacao' }), 24.6, 1, Math.PI / 2),
    nino: por({ ...cidadao('nino'), headwear: 'none', hair: 'slickedBack', hairColor: '5A3A22', top: 'waistcoat', topColor1: '35606E', topColor2: 'C9A15A', bottom: 'dressPants', bottomColor1: '24404A', shoes: 'dressShoes', glasses: 'halfMoon', accessories: [], width: 'narrow' }, -21, 1, Math.PI / 2),
    par: por(gala(par, r.de([{ cabeca: 'carisma', costas: 'astucia', tom: 'carisma' }, { cabeca: 'astucia', costas: 'carisma', tom: 'astucia' }])), 7.2, -5.4, -.9),
  };
  // passantes: vão e voltam por rotas curtas
  const rotas = [[-3, -7, 5, -8], [9, 4, 10, -3], [-10, -4, -4, -9], [-4, 8, -9, 9], [4, 6, -3, 5.5], [3.6, 14, 3.4, 34], [-3.6, 36, -3.2, 15], [15, -2.6, 22, -2.8], [-13, 2, -18, -2.6]];
  const passantes = rotas.map(([x, z, x2, z2], i) => { const a = semSombra(por(cidadao(i), x, z, 0, 20)); a.rota = [[x2, z2], [x, z]]; a.espera = r.entre(0, 4); return a; });
  const passear = (a, dt) => { if (a.falando || a.destino) return; a.espera -= dt; if (a.espera > 0) return; const [x, z] = a.rota[0]; a.rota.reverse(); a.irAte(x, z, 1.15).then(() => { a.espera = r.entre(1.5, 5); }); a.limite = 22; };

  const feito = {}, uma = (id, a, texto, fn, op = {}) => inter.add({ pos: a.pos, raio: 2.1, texto, quando: () => !feito[id], acao: async () => { a.olharPara(jogador.pos); const x = await fn(); if (x !== false) feito[id] = true; objetivo(); }, ...op });
  uma('patro', A.patro, 'Falar com a patrocinadora', () => gente.patrocinadora({ jogo, ator: A.patro }));
  uma('rep', A.rep, 'Dar entrevista ao vivo', () => gente.reporter({ jogo, ator: A.rep }));
  uma('rival', A.rival, `Falar com ${topo.nome}`, () => gente.rival({ jogo, ator: A.rival, ficha: topo, jogador, corte }));
  uma('nino', A.nino, 'Ver a maquete', () => gente.aprendiz({ jogo, ator: A.nino }));
  uma('par', A.par, `Falar com ${par.nome}`, () => gente.conterraneo({ jogo, ator: A.par, ficha: par }));
  // quem já conversou ainda tem o que dizer; e a gente da rua também fala com você
  const FICA = { patro: ['Madame Tarsila Opala', 'patrocinadora'], rep: ['Fagulha Dinis', 'reporter'], rival: [topo.nome, 'rival'], nino: ['Nino Compasso', 'aprendiz'], par: [par.nome, 'conterraneo'] };
  for (const [id, [nome, c]] of Object.entries(FICA)) inter.add({ pos: A[id].pos, raio: 2.1, texto: `Falar com ${nome}`, quando: () => feito[id], acao: async () => { A[id].olharPara(jogador.pos); await jogo.ui.dialogo(nome, falar(jogo, `capital.${c}`), { ator: A[id] }); } });
  for (const a of passantes) inter.add({ pos: a.pos, raio: 1.5, texto: 'Falar com alguém da capital', quando: () => a.grupo.visible && !Object.values(A).some((x) => dist2D(x.pos, jogador.pos) < 2.3), acao: async () => {
    a.falando = true; a.destino?.ok(false); a.destino = null; a.olharPara(jogador.pos); try { await jogo.ui.dialogo('Alguém da capital', falar(jogo, 'capital.publico'), { ator: a }); } finally { a.falando = false; a.espera = 1.5; }
  } });
  const rodarDesfile = async () => {
    for (const a of passantes) a.grupo.visible = false; const s = await desfilar({ jogo, jogador, corte, plateia, luzFlash }); for (const a of passantes) a.grupo.visible = true;
    const t = s.carisma + s.intimidacao + s.astucia; for (const k of Object.keys(s)) if (s[k] > .05) empurrar(jogo, k, Math.min(.16, s[k] * .03)); jogo.ui.aviso(t > 7 ? 'O público adorou o seu desfile!' : t > 3.5 ? 'Bom desfile. Suas fotos vão sair nos jornais.' : 'O desfile foi fraco. O público quase não reparou em você.', t > 3.5 ? 'bom' : '', 6);
  };
  inter.add({ pos: { x: 0, y: 0, z: 16.2 }, raio: 1.9, texto: 'Subir na passarela', quando: () => !feito.desfile, acao: async () => { feito.desfile = true; await rodarDesfile(); objetivo(); } });
  inter.add({ pos: { x: 0, y: 0, z: 40.8 }, raio: 2.4, texto: 'Entrar no teatro', acao: async () => {
    const v = await jogo.ui.dialogo('Porta do teatro', feito.desfile ? 'Sua entrevista vai ser aqui, ao vivo para o país inteiro. Depois de entrar, não dá para voltar à praça. Quer entrar agora?' : 'Sua entrevista vai ser aqui. Você ainda não desfilou, e depois de entrar não dá para voltar à praça. Quer entrar mesmo assim?', { escolhas: [{ texto: 'Entrar para a entrevista.', valor: 1 }, { texto: 'Ficar mais um pouco na praça.', valor: 0 }] }); if (!v) return;
    await corte.rodar(async (c) => { const a = jogador.ator; a.pos.set(0, 0, 37.5); a.rot = 0; jogo.audio.tocar('sino'); const w = a.irAte(0, 41.2, 1.5); c.legenda('Chegou a hora da entrevista.', 3.2); await c.camera({ pos: [2.2, 1.7, 33.5], alvo: [0, 2.4, 41] }, { pos: [.6, 1.4, 35.6], alvo: [0, 3.4, 42] }, 3.2); }); jogo.irPara('entrevista');
  } });
  const objetivo = () => { const n = ['patro', 'rep', 'rival', 'nino', 'par'].filter((k) => feito[k]).length; jogo.ui.objetivo(feito.desfile ? 'Vá ao teatro' : 'Desfile na passarela', `${feito.desfile ? 'Fica no fim da avenida.' : 'Fica na avenida, antes do teatro.'} Se quiser, converse com as pessoas da praça: ${n} de 5.`); };

  /** Ateliê: três peças, seis fios de ouro. */
  const atelie = () => new Promise((ok) => {
    const esc = { ...(e.traje || { cabeca: 'astucia', costas: 'astucia', tom: 'astucia' }) }, custo = (x) => Object.entries(x).reduce((s, [k, v]) => s + PECAS[k][v].custo, 0), T = { cabeca: 'Cabeça', costas: 'Costas', tom: 'Tom' }, N = { carisma: 'Carisma', intimidacao: 'Intimidação', astucia: 'Astúcia' };
    const p = jogo.ui.painel('', { classe: '', estilo: '' }); p.el.id = 'atelie'; const a = jogador.ator;
    const pintar = () => { const c = custo(esc); p.el.innerHTML = `<h2>Ateliê Agulha Cega</h2><p>Monte o traje do desfile, com ${jogo.ui.escapar(motivoDe(d))} para lembrar o seu distrito. Cada peça gasta fios de ouro e aumenta o atributo indicado. Você tem seis fios.</p><div class="verba">Fios de ouro: ${Array.from({ length: VERBA }, (_, i) => `<i class="${i < VERBA - c ? 'on' : ''}"></i>`).join('')} sobram ${VERBA - c}</div>${Object.entries(PECAS).map(([k, l]) => `<div><h3>${T[k]}</h3><div class="tres">${Object.entries(l).map(([s, q]) => `<button data-k="${k}" data-s="${s}" aria-pressed="${esc[k] === s}" ${custo({ ...esc, [k]: s }) > VERBA ? 'disabled' : ''}><b>${q.nome}</b>${q.texto}<em>${N[s]}, ${q.custo} ${q.custo > 1 ? 'fios' : 'fio'}</em></button>`).join('')}</div></div>`).join('')}<button class="botao brasa" data-ok="1">Vestir e ir para a praça</button>`; };
    const vestir = () => { a.vestir(roupaDeGala(d, esc)); darPoses(a); }; vestir(); pintar();
    p.el.onclick = (ev) => { const b = ev.target.closest('button'); if (!b || b.disabled) return; if (b.dataset.ok) { e.traje = esc; p.fechar(); ok(esc); return; } esc[b.dataset.k] = b.dataset.s; vestir(); pintar(); jogo.audio.tocar('interagir'); a.tocar({ carisma: 'PoseAberta', intimidacao: 'PoseDura', astucia: 'PoseMeia' }[b.dataset.s], { manter: true }); clearTimeout(a._tp); a._tp = setTimeout(() => a.soltar(), 1500); };
  });
  let estudio = false; if (import.meta.env?.DEV) window.__cap = { atores, jogador, inter, A, corte, feito, plateia, desfile: rodarDesfile };
  return {
    cena,
    async iniciar() {
      if (params.so) return params.so({ desfile: async () => { for (const a of passantes) a.grupo.visible = false; return desfilar({ jogo, jogador, corte, plateia, luzFlash }); } });   // página de minigames
      jogo.audio.musica('capital'); const a = jogador.ator, p0 = a.pos.clone(); corte.comecar(); corte.el?.remove(); a.congelado = true; a.pos.set(S.x, S.y + .15, S.z); a.rot = .3; estudio = true;
      await jogo.ui.capitulo('Capítulo 03', 'Auréola', 'A capital quer conhecer os tributos.', 4); jogo.ui.faixas(false);
      if (!jogo.estado.traje) await jogo.ui.dialogo('Agulha Cega, do ateliê', variar(jogo, 'atelie', ATELIE));
      const novo = !e.traje, esc = await atelie(); if (novo) for (const [k, s] of Object.entries(esc)) empurrar(jogo, s, .015 + PECAS[k][s].custo * .02);
      estudio = false; a.soltar(); a.congelado = false; a.pos.copy(p0); a.pos.y = 0; a.rot = 0; corte.comecar(); a.irAte(0, -6.5, 1.3); jogo.audio.tocar('multidao');
      corte.legenda('Auréola, a capital. Hoje a cidade inteira saiu para ver os tributos.', 4.5); await corte.camera({ pos: [15, 15, -14], alvo: [0, 5, 14] }, { pos: [4, 3, -11], alvo: [0, 1.6, -4] }, 5.5);
      corte.acabar(); jogador.cam.giro = 0; objetivo();
    },
    atualizar(dt) {
      corte.atualizar(dt); jogador.atualizar(dt); for (const a of passantes) passear(a, dt); for (const a of atores) { a.atualizar(dt); detalhe(a, jogo.camera, a.perto, a.longe); if (a.destino && a.limite && (a.limite -= dt) < 0) { a.destino.ok(false); a.destino = null; } }
      inter.atualizar(dt, jogador.pos); corte.extra?.atualizar(dt); cid.girar(dt); baloes.atualizar(dt); plateia.atualizar(dt); luz.seguir(jogador.pos);
      if (estudio) { jogador.ator.rot = .25 + Math.sin(jogo.tempo * .5) * .75; jogo.camera.position.set(S.x + 1.05, S.y + 1.45, S.z + 3.3); jogo.camera.lookAt(S.x + 1.05, S.y + 1.12, S.z); }
    },
    sair() { jogador.dispose(); for (const a of atores) a.dispose(); limparCena(cena); },
  };
}
export { configDeGala };
