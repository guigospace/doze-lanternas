// Capítulo 02 — o trem noturno: parceiro, mentores, arquivo dos rivais e a conversa com o mentor.
import * as THREE from 'three';
import { iluminar } from '../../core/luz.js';
import { Mundo } from '../../core/mundo.js';
import { Ator } from '../../core/ator.js';
import { Jogador, Interacoes } from '../../core/jogador.js';
import { parceiro } from '../../core/estado.js';
import { distrito } from '../../dados/distritos.js';
import { habilidadesDoDistrito, HABILIDADES, treinar } from '../../dados/habilidades.js';
import { roupaDoDistrito } from '../../dados/guardaroupa.js';
import { sorteador, limitar } from '../../core/util.js';
import { randomNpc } from 'guigo-voxel-character-creator';
import { Cena, lacar, anotar, estrelas, limparCena } from '../capital/comum.js';
import { montarTrem, Paisagem, falaDaJanela, FIM, PASSO } from './vagoes.js';
import { abrirDossie, soltarRetratos } from './dossie.js';
import { AFINIDADE, MENTOR, ARQUIVISTA, doTrem } from './falas.js';
import { falar } from '../../dados/falas.js';
import './trem.css';

export default async function (jogo) {
  const e = jogo.estado, d = distrito(e.tributo.distrito), par = parceiro(e), r = sorteador(e.semente + 'trem'), cena = new THREE.Scene();
  const luz = iluminar(cena, { cor: 0xa9c0ff, intensidade: 1.3, ceu: 0x8f9ad0, chao: 0x5a4036, ambiente: 1.15, direcao: [10, 9, -4], area: 14, fundo: 0x18203f, neblina: [55, 118] });
  const mundo = new Mundo({ limites: { minX: -2.08, maxX: 2.08, minZ: .15, maxZ: FIM - .2 } }), trem = montarTrem(cena, mundo), pais = new Paisagem(cena, d.bioma, e.semente); estrelas(cena, 420, 300);
  const lua = new THREE.Mesh(new THREE.BoxGeometry(13, 13, 2), new THREE.MeshBasicMaterial({ color: 0xf6ecd2, fog: false })); lua.position.set(170, 110, 60); lua.lookAt(0, 0, 20); cena.add(lua);
  const jogador = new Jogador(jogo, { mundo, cena, x: .2, z: 5.6, rot: 0, camera: { distancia: 2.7, altura: 1.5, ombro: .4, maxDist: 3.6, limites: { minX: -1.95, maxX: 1.95, minY: .5, maxY: 2.75, minZ: .35, maxZ: FIM - .35 } } });
  const inter = new Interacoes(jogo), corte = new Cena(jogo, jogador);
  // ---- gente ----
  const atores = [], por = (cfg, x, z, rot, y = null, senta = false) => { const a = new Ator({ ...cfg, rightWeapon: null, leftWeapon: null }, { mundo, cena, x, z, rot }); if (senta) { a.congelado = true; a.pos.set(x, y, z); a.tocar('Cadeira', { manter: true, vel: 4 }); } atores.push(a); return a; };
  const cfgM = { ...randomNpc('human', e.semente + 'mentor' + d.id, { role: 'merchant' }), ...roupaDoDistrito(d, r), top: 'longCoat', headwear: 'none', hairColor: r.de(['B8B8C4', '9A9AA6', 'D2D2DA', '3B3B4A']), scar: 'cheek', topColor2: 'D9A441' };
  const cfgP = { ...randomNpc('human', 'perpetua', { role: 'merchant' }), hair: 'messyBun', hairColor: 'E8E8EE', skin: '8D5A3E', breasts: true, height: 'short', width: 'medium', top: 'robeBrooch', topColor1: '2D4F59', topColor2: 'C9A15A', bottom: 'panelSkirt', bottomColor1: '24404A', bottomColor2: 'C9A15A', headwear: 'none', glasses: 'monocle', glassesColor: 'D9A441', accessories: [] };
  const cfgC = { ...randomNpc('human', 'cozinha', { role: 'peasant' }), top: 'tabard', topColor1: 'F4E4C4', topColor2: 'B5382A', bottom: 'pants', bottomColor1: '2A2A34', headwear: 'chefHat', headwearColor1: 'F4E4C4', headwearColor2: 'B5382A', accessories: [] };
  const aPar = por(par.config, 1.62, 9.1, -Math.PI / 2, .45, true), aMen = por(cfgM, -.62, PASSO + 4.6, Math.PI / 2), aPer = por(cfgP, .75, PASSO * 2 + 7.1, -Math.PI * .75), aCoz = por(cfgC, 1.5, PASSO + 10.35, -Math.PI / 2);
  aCoz.congelado = true; aCoz.pos.set(1.5, 0, PASSO + 10.35);   /* atrás do balcão, no chão */
  const falouCom = {}, mentor = d.mentor, nomePar = par.nome;
  const olhar = (a, senta = false) => { if (!senta) a.olharPara(jogador.pos); };

  // ---- parceiro ----
  const F = doTrem(e.semente, par.personalidade), TEMAS = F.parceiro.temas; let tema = 0, contou = false; const af = AFINIDADE[par.personalidade] || AFINIDADE.leal;
  const reagir = async (tom) => {
    const s = af[tom] ?? 0; lacar(jogo, 'parceiro', s > 0 ? .15 : s < 0 ? -.06 : .05, nomePar);
    await jogo.ui.dialogo(nomePar, falar(jogo, s > 0 ? `trem.reacao.bom.${par.personalidade}` : s < 0 ? `trem.reacao.mau.${par.personalidade}` : 'trem.reacao.meio', {}, 'Entendi.'), { ator: aPar, expressao: s > 0 ? 'happy' : s < 0 ? 'angry' : 'neutral' });
  };
  const conversarParceiro = async () => {
    if (!falouCom.par) { falouCom.par = true; await jogo.ui.dialogo(nomePar, F.parceiro.abre, { ator: aPar }); }
    const op = []; if (tema < TEMAS.length) op.push({ texto: tema ? 'Continuar conversando.' : 'Quero conversar.', valor: 'tema' });
    const novos = e.elenco.filter((t) => t.estudado && !t.ehJogador && t !== par); if (novos.length && !contou) op.push({ texto: `Contar o que descobri sobre ${novos.at(-1).nome}.`, valor: 'contar' });
    op.push({ texto: tema < TEMAS.length ? 'Agora não.' : 'Depois a gente se fala.', valor: 'sair' });
    if (op.length === 1) { await jogo.ui.dialogo(nomePar, falar(jogo, 'trem.parceiro'), { ator: aPar }); return; }
    const q = await jogo.ui.dialogo(nomePar, tema === 0 ? F.parceiro.puxa : falar(jogo, tema < TEMAS.length ? 'trem.parceiro.convite' : 'trem.parceiro'), { escolhas: op, ator: aPar });
    if (q === 'contar') { contou = true; lacar(jogo, 'parceiro', par.personalidade === 'oportunista' ? .1 : .16, nomePar); await jogo.ui.dialogo(nomePar, falar(jogo, 'trem.parceiro.contou', {}, 'Sério? Valeu por me contar.'), { ator: aPar, expressao: 'happy' }); }
    if (q === 'tema') {
      const t = TEMAS[tema++], x = await jogo.ui.dialogo(nomePar, t.fala, { escolhas: t.op.map((o) => ({ texto: o.texto, valor: o.tom })), ator: aPar }); await reagir(x);
      if (tema === TEMAS.length) { const l = e.lacos.parceiro; await jogo.ui.dialogo(nomePar, l >= .5 ? F.parceiro.pacto : l >= .25 ? F.parceiro.morno : F.parceiro.frio, { ator: aPar }); if (l >= .5) anotar(jogo, `${nomePar} aceitou conversar antes de lutar. Na arena, dá para propor uma aliança.`); }
    }
  };
  inter.add({ pos: { x: 1.1, y: 0, z: 9.1 }, raio: 1.5, texto: () => `Falar com ${nomePar}`, acao: conversarParceiro });

  // ---- mentor e bandeja ----
  const ouvidos = [];
  const conversarMentor = async () => {
    olhar(aMen);
    if (!falouCom.men) {
      falouCom.men = true; await jogo.ui.dialogo(mentor.nome, MENTOR.abre(mentor, d, F.mentor.abre), { ator: aMen });
      const v = await jogo.ui.dialogo(mentor.nome, F.mentor.pergunta.fala, { escolhas: F.mentor.pergunta.op, ator: aMen }), o = F.mentor.pergunta.op.find((x) => x.valor === v); lacar(jogo, 'mentor', o.q, mentor.nome); await jogo.ui.dialogo(mentor.nome, o.r, { ator: aMen }); if (o.dica) anotar(jogo, o.dica);
    }
    if (ouvidos.length >= 2) { await jogo.ui.dialogo(mentor.nome, falar(jogo, 'trem.mentor', {}, F.mentor.fim), { ator: aMen }); return; }
    while (ouvidos.length < 2) {
      const op = F.mentor.assuntos.filter((x) => !ouvidos.includes(x.id)).map((x) => ({ texto: x.texto, valor: x.id })), v = await jogo.ui.dialogo(mentor.nome, MENTOR.convite(2 - ouvidos.length, F.mentor.convite), { escolhas: [...op, { texto: 'Depois a gente continua.', valor: '' }], ator: aMen }); if (!v) return;
      const x = F.mentor.assuntos.find((q) => q.id === v), a = e.tributo.habilidades[x.hab]; ouvidos.push(v); await jogo.ui.dialogo(mentor.nome, x.r, { ator: aMen }); lacar(jogo, 'mentor', .1, mentor.nome); anotar(jogo, x.dica);
      treinar(e.tributo.habilidades, x.hab, .2); jogo.ui.aviso(`${HABILIDADES[x.hab].nome} ${a.toFixed(1)} → ${e.tributo.habilidades[x.hab].toFixed(1)}`, 'bom');
    }
    await jogo.ui.dialogo(mentor.nome, F.mentor.fim, { ator: aMen });
  };
  inter.add({ pos: aMen.pos, texto: `Falar com ${mentor.nome}, seu mentor`, acao: conversarMentor });

  // ---- arquivo ----
  const palco = { x: -1.1, z: PASSO * 2 + 8.3 }, ctx = { jogo, cena, mundo, jogador, palco, corte };
  const conversarArquivo = async () => {
    olhar(aPer); if (falouCom.per) { await jogo.ui.dialogo(ARQUIVISTA.nome, falar(jogo, 'trem.arquivista', {}, ARQUIVISTA.volta), { ator: aPer }); return; }
    falouCom.per = true; await jogo.ui.dialogo(ARQUIVISTA.nome, F.arquivista.abre, { ator: aPer }); const v = await jogo.ui.dialogo(ARQUIVISTA.nome, F.arquivista.antes, { escolhas: F.arquivista.op, ator: aPer }), o = F.arquivista.op.find((x) => x.valor === v);
    await jogo.ui.dialogo(ARQUIVISTA.nome, o.r, { ator: aPer }); if (o.q) lacar(jogo, 'mentor', o.q, 'Perpétua');
  };
  inter.add({ pos: aPer.pos, raio: 1.5, texto: `Falar com ${ARQUIVISTA.nome}`, acao: conversarArquivo });
  inter.add({ pos: { x: .55, y: 0, z: PASSO * 2 + 8.6 }, raio: 1.3, texto: 'Ver os outros tributos', acao: async () => { if (!falouCom.per) await conversarArquivo(); await abrirDossie(ctx); falouCom.arq = true; } });

  // ---- pequenas coisas ----
  let comeu = false;
  inter.add({ pos: { x: .75, y: 0, z: PASSO + 9.4 }, raio: 1.3, texto: 'Pedir algo no balcão', quando: () => !comeu, acao: async () => {
    comeu = true; aCoz.olharPara(jogador.pos); const v = await jogo.ui.dialogo('Bento, da cozinha', F.bento.abre, { escolhas: [{ texto: 'Quero a sopa.', valor: 's' }, { texto: 'Quero o bolo.', valor: 'b' }, { texto: 'O que você recomenda?', valor: 'v' }], ator: aCoz });
    jogo.audio.tocar('comer'); if (v === 's') { treinar(e.tributo.habilidades, 'tempera', .2); await jogo.ui.dialogo('Bento, da cozinha', F.bento.sopa, { ator: aCoz }); jogo.ui.aviso('Têmpera +0,2', 'bom'); }
    else if (v === 'b') await jogo.ui.dialogo('Bento, da cozinha', F.bento.bolo, { ator: aCoz });
    else { await jogo.ui.dialogo('Bento, da cozinha', F.bento.dica.r, { ator: aCoz, expressao: 'happy' }); treinar(e.tributo.habilidades, 'forrageio', .2); anotar(jogo, F.bento.dica.dica); }
  } });
  inter.add({ pos: { x: .75, y: 0, z: PASSO + 9.4 }, raio: 1.3, texto: 'Falar com Bento, da cozinha', quando: () => comeu, acao: async () => { aCoz.olharPara(jogador.pos); await jogo.ui.dialogo('Bento, da cozinha', falar(jogo, 'trem.cozinha'), { ator: aCoz }); } });
  for (const [z, x] of [[5.1, 1.2], [PASSO + 6.4, 1.3], [PASSO * 2 + 11.8, -1.1]]) inter.add({ pos: { x, y: 0, z }, raio: .9, texto: 'Olhar pela janela', acao: () => { jogo.ui.legenda(falaDaJanela(pais.aqui), 5); } });

  // ---- desembarque ----
  const passou = () => [falouCom.par, falouCom.men, falouCom.arq].filter(Boolean).length;
  const desembarcar = async () => {
    const f = [!falouCom.par && nomePar, !falouCom.men && mentor.nome, !falouCom.arq && 'o arquivo'].filter(Boolean);
    const v = await jogo.ui.dialogo('Porta de desembarque', f.length ? `Você ainda não viu: ${f.join(', ')}. Depois de descer, não dá para voltar. Quer descer mesmo assim?` : 'O trem está chegando a Auréola, a capital. Quer descer?', { escolhas: [{ texto: 'Descer em Auréola.', valor: 1 }, { texto: 'Ficar mais um pouco.', valor: 0 }] }); if (!v) return;
    pais.chegando = true; pais.trocarTudo('aureola'); jogo.audio.tocar('apito');
    await corte.rodar(async (c) => {
      const ez = FIM + 14, v0 = pais.vel; jogo.audio.musica('capital');
      c.legenda('De manhã, o trem chega a Auréola, a capital.', 4); await c.camera({ pos: [15, 5.5, ez + 12], alvo: [0, 2, FIM] }, { pos: [11, 3, ez - 4], alvo: [0, 2, FIM - 8] }, 4.6);
      c.legenda('Tem gente na plataforma esperando para ver os tributos.', 3.6); await c.animar(3.8, (k) => { pais.vel = v0 * (1 - k * .85); jogo.camera.position.set(9 - k * 2, 2.6, ez - 6 - k * 8); jogo.camera.lookAt(0, 2, FIM - 14); }); jogo.audio.tocar('multidao');
    }); jogo.irPara('capital');
  };
  inter.add({ pos: { x: 0, y: 0, z: FIM - .6 }, raio: 1.5, texto: 'Desembarcar', acao: desembarcar });

  let vagao = -1, tRod = 0; const NOMES = ['Vagão-leito', 'Vagão-restaurante', 'Vagão-arquivo'];
  const objetivo = () => jogo.ui.objetivo(NOMES[vagao], passou() < 3 ? [`Converse com ${nomePar}, que também foi sorteado.`, `Fale com ${mentor.nome}, seu mentor, na mesa.`, 'Use o projetor para conhecer os outros tributos.'][vagao] : 'Quando quiser descer, vá até a porta no fim do trem.');
  if (import.meta.env?.DEV) window.__trem = { jogador, inter, trem, pais, corte, desembarcar, conversarMentor, conversarParceiro, conversarArquivo, abrir: () => abrirDossie(ctx), falouCom };
  return {
    cena,
    async iniciar() {
      jogo.audio.musica('trem'); corte.comecar(); jogo.camera.position.set(16, 6, FIM + 22);
      await jogo.ui.capitulo('Capítulo 02', 'O Rasante', 'Uma noite de viagem até a capital.', 4);
      await (async (c) => {
        jogo.audio.tocar('apito'); c.legenda(`O trem sai de ${d.nome} levando você para a capital.`, 4); await c.camera({ pos: [13, 5.5, FIM + 20], alvo: [0, 2, FIM - 4] }, { pos: [7, 2.4, 14], alvo: [0, 1.6, 25] }, 5.4);
        c.legenda('Lá dentro é mais luxuoso do que qualquer lugar que você já viu.', 3.6); await c.camera({ pos: [.9, 2.3, 11.6], alvo: [0, 1, 4] }, { pos: [-.5, 1.75, 8.6], alvo: [.2, 1.1, 5] }, 3.8);
      })(corte);
      corte.acabar(); jogador.cam.giro = 0; vagao = -1;
    },
    atualizar(dt) {
      pais.atualizar(dt); corte.atualizar(dt); jogador.atualizar(dt); for (const a of atores) a.atualizar(dt); inter.atualizar(dt, jogador.pos); corte.extra?.atualizar(dt);
      const t = jogo.tempo, b = Math.sin(t * .9) * .05 + Math.sin(t * 2.3) * .02; if (!corte.extra) trem.balancar(b); if (!jogador.semCamera) { jogo.camera.rotateZ(b * .09); jogo.camera.position.y += Math.sin(t * 9) * .0025; }
      luz.seguir({ x: 0, y: 0, z: limitar(jogador.pos.z, 6, FIM - 6) }); trem.luzes.forEach((l, i) => { l.intensity = 9 + Math.sin(t * 7 + i * 2) * .25; });
      tRod += dt * pais.vel; if (tRod > 21) { tRod = 0; jogo.audio.chiado(140, .09, { f2: 70, vol: .12 }); jogo.audio.chiado(140, .09, { f2: 70, vol: .1, em: .13 }); }
      if (!corte.ativa) { const v = limitar(Math.floor((jogador.pos.z + .5) / PASSO), 0, 2); if (v !== vagao) { vagao = v; objetivo(); } }
    },
    sair() { jogador.dispose(); for (const a of atores) a.dispose(); limparCena(cena); soltarRetratos(); },
  };
}
