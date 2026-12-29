// casa.js — a casa da família do parceiro, longe da festa. Neutro: conversa na porta. Aliança: a porta está aberta e há lugar na mesa.
import * as THREE from 'three';
import { iluminar } from '../../core/luz.js';
import { Mundo } from '../../core/mundo.js';
import { Ator } from '../../core/ator.js';
import { Jogador, Interacoes } from '../../core/jogador.js';
import { genero } from '../../core/estado.js';
import { hash } from 'guigo-voxel-engine';
import { mix } from 'guigo-voxel-engine';
import { Obra } from '../distrito/obra.js';
import * as P from '../distrito/pecas.js';
import { familia, lanternaDeMao, segurarE } from './gente.js';
export const CHAO = { deserto: 'D8B27A', porto: '6A6A70', montanha: '7E8A72', ilhas: 'E8D09A', cidade: '8A7A80', pantano: '5B6B3A', jardim: '7FA65A', cidadealta: '9A6A50', terracos: '8FA04A', estepe: 'B0A062', gelo: 'E4EEF4', caverna: '4B4468' };
/** Cadeiras da mesa de jantar: [x, z, giro] da mãe, da caçula e do jogador. */
const LUGARES = [[-1.5, 0, Math.PI / 2], [1.5, 0, -Math.PI / 2], [0, -.95, 0]];
export async function casa(ctx) {
  const { jogo, d, t, P: par, dest, corte, fora } = ctx, aliado = dest.tipo === 'aliado', cena = new THREE.Scene(), mundo = new Mundo({ limites: { minX: -6.5, maxX: 6.5, minZ: 1, maxZ: 13 } }), fam = familia(d, par), atores = [];
  const luz = iluminar(cena, { cor: 0xffa070, intensidade: 1.5, ceu: 0x7a78b0, chao: 0x5a4438, ambiente: 1.25, direcao: [-9, 6, 5], area: 16, fundo: 0x4a4470, neblina: [18, 62] }), ob = new Obra(cena, mundo), base = CHAO[d.bioma];
  for (let x = -24; x < 24; x += 1.5) for (let z = -27; z < 21; z += 1.5) { const trilha = Math.abs(x + .75 - Math.sin(z * .3) * .5) < 1.1 && z > 2; ob.cx(x + .75, -.3 - hash(x, 3, z, 1) * .05, z + .75, 1.5, .3, 1.5, mix(trilha ? mix(base, 'C9B48A', .5) : base, '2A2430', .08 + hash(x, 1, z, 2) * .14)); }
  P.casa(ob, { w: 5.4, d: 4.4, h: 2.8, cor: mix(d.cores[2], 'A08A70', .35), corTeto: mix(d.cores[0], '4A3A34', .45), janela: '3C3A50', chamine: true });
  const frente = 2.2, cores = d.cores; for (const s of [-1, 1]) { P.cerca(ob, s * 6.4, 5, s * 1.7, 5, {}); P.poste(ob, s * 1.7, 8.6, { cor: 'F6B24A' }); } P.vaso(ob, -2.3, 3, {}); P.barril(ob, -3.3, 3); P.saco(ob, -3.9, 3.4);
  for (const [x, z, k] of [[-9, -4, 1], [9.5, -6, 2], [-12, 6, 3], [12, 5, 4], [-6, -10, 5], [7, -13, 6]]) { if (['deserto', 'gelo', 'caverna', 'porto', 'cidade', 'cidadealta'].includes(d.bioma)) { if (['cidade', 'cidadealta', 'porto'].includes(d.bioma)) ob.em(x * 1.2, z * 1.2, k, () => P.casa(ob, { w: 5, d: 4, cor: mix(cores[k % 3], '3A3040', .4), janela: k % 2 ? 'FFC873' : '3C3A50' })); else P.pedra(ob, x, z, 2 + k % 3, k); } else if (d.bioma === 'ilhas') P.palmeira(ob, x, z, { h: 4, rot: k }); else P.arvore(ob, x, z, { sem: k, esc: 1.1 }); }
  ob.em(-15, -22, 0, () => P.farol(ob, { h: 10, faixa: cores[0], aceso: true, luzCena: false }));
  // sala de jantar, fora da vista
  const SX = 60; ob.em(SX, 0, 0, () => { ob.cx(0, -.2, 0, 7, .2, 5.6, '7A5A40'); for (let i = 0; i < 9; i++) ob.cx(-3.1 + i * .78, 0, 0, .04, .012, 5.6, '5A4030'); P.parede(ob, 0, 0, -2.8, 7, 3, .2, 'C9B08A'); for (const s of [-1, 1]) P.parede(ob, s * 3.5, 0, 0, .2, 3, 5.6, 'BBA27E'); ob.cx(0, 3, -.6, 7.2, .16, 4.6, '5A4030'); P.janelaEm(ob, -1.9, 1.2, -2.68, 0, '6A78B8'); ob.cx(1.8, .9, -2.6, 1.5, .1, .4, P.MAD); for (let i = 0; i < 4; i++) ob.cx(1.3 + i * .34, 1, -2.6, .2, .24 + (i % 2) * .1, .2, cores[i % 3]); P.mesa(ob, 0, 0, { w: 2.5, d: 1.3, h: .78, cor: '9A6E44' });
    for (const [x, z] of [[-.8, 0], [.8, 0], [0, -.4], [0, .42]]) { ob.cx(x, .78, z, .34, .04, .34, 'F4EAD6'); ob.cx(x, .82, z, .2, .06, .2, 'B5613C'); } ob.cx(-.42, .78, -.1, .26, .16, .26, '6E7681'); for (const l of LUGARES) P.cadeira(ob, ...l); }, 0);
  ob.finalizar();
  // porta de verdade, janela que acende
  const novo = (fn) => { const o = new Obra(cena, null, { bloco: 0 }); fn(o); o.finalizar(false); return o; }; const vao = novo((o) => o.cx(0, .2, frente + .12, .88, 1.86, .06, aliado ? 'FFCB80' : '2A2030', { brilho: aliado })), acesas = novo((o) => { for (const s of [-1, 1]) P.janelaEm(o, s * 5.4 * .32, 1.15, frente + .04, 0, 'FFD27A'); }); for (const m of acesas.malhas) m.visible = aliado;
  const folha = new Obra(null, null, { bloco: 0 }); folha.cx(.43, 0, 0, .86, 1.85, .08, P.MADE); folha.cx(.72, .85, .06, .08, .08, .08, 'E0B050'); const porta = new THREE.Group(); porta.add(folha.unica()); porta.position.set(-.43, .2, frente + .18); cena.add(porta); porta.rotation.y = aliado ? -1.9 : 0;
  const lp = new THREE.PointLight(0xffb060, aliado ? 14 : 5, 9, 1.5); lp.position.set(0, 1.8, frente + 1); const lm = new THREE.PointLight(0xffb870, 0, 11, 1.3); lm.position.set(SX, 2.4, 1.2); for (const z of [8.6]) for (const s of [-1, 1]) { const l = new THREE.PointLight(0xffa040, 9, 8, 1.6); l.position.set(s * 1.5, 2.6, z); cena.add(l); } cena.add(lp, lm);
  const jogador = new Jogador(jogo, { mundo, cena, x: 0, z: 12, rot: Math.PI }), j = jogador.ator, inter = new Interacoes(jogo); corte.jogador = jogador; const lan = lanternaDeMao(), mao = j.grupo.getObjectByName('AntebracoD') ?? j.grupo; mao.add(lan); lan.position.set(0, mao === j.grupo ? .8 : -.62, .05); lan.scale.setScalar(.85);
  const por = (cfg, x, z, rot) => { const a = new Ator(cfg, { mundo: null, cena, x, z, rot, lod: false }); a.congelado = true; atores.push(a); return a; }, mae = por(fam.mae, 0, frente + .75, 0), cacula = por(fam.cacula, .75, frente + .8, -.2); mae.pos.y = cacula.pos.y = 0; mae.grupo.visible = aliado; cacula.grupo.visible = aliado; mae.p.setExpression?.(aliado ? 'happy' : 'sad'); if (aliado) cacula.p.setExpression?.('neutral');
  let livre = false, fim; const pronto = new Promise((ok) => { fim = ok; });
  inter.add({ pos: new THREE.Vector3(0, 0, frente + 1.3), raio: 1.9, texto: aliado ? 'Entregar a lanterna' : 'Bater na porta', segurar: 1, quando: () => livre, acao: () => { livre = false; (aliado ? jantar() : naPorta()).then(fim); } });
  const frenteAFrente = () => { j.pos.set(-.1, 0, frente + 2.2); j.vel.set(0, 0, 0); j.rot = Math.PI; };
  const girarPorta = (de, para, dur) => corte.animar(dur, (k) => { porta.rotation.y = de + (para - de) * k; });
  async function naPorta() {
    corte.comecar(); frenteAFrente(); for (const i of [0, 1, 2]) setTimeout(() => !fora() && jogo.audio.tocar('martelo', { vol: .6 }), i * 260); jogo.camera.position.set(2.6, 1.7, frente + 3.6); await corte.camera({ pos: [2.7, 1.7, frente + 3.7], alvo: [-.1, 1.15, frente + .9] }, { pos: [2.3, 1.6, frente + 3.2], alvo: [-.1, 1.15, frente + .9] }, 1.6); mae.grupo.visible = true; mae.pos.z = frente + .5; await girarPorta(0, -1.7, 1); if (fora()) return;
    await corte.falar('Mãe', 'Eu sei quem você é. Pode falar daí mesmo.', { ator: mae }); if (fora()) return; await corte.falar(t.nome, `Eu trouxe a lanterna de ${par.nome}. Achei que devia ficar com vocês.`, { ator: j }); if (fora()) return;
    corte.camera({ pos: [-1.5, 1.65, frente + 2.9], alvo: [.1, 1.25, frente + .5] }, { pos: [-1.1, 1.6, frente + 2.4], alvo: [.05, 1.3, frente + .5] }, 9); await corte.falar('Mãe', 'Vocês chegaram a conversar lá dentro?', { ator: mae }); if (fora()) return; await corte.falar(t.nome, 'Pouco. Eu devia ter procurado mais.', { ator: j }); if (fora()) return;
    await corte.falar('Mãe', ['Devia. Mas pelo menos você veio.', `A capital só mandou uma carta. Não tive o direito nem de ${genero(par, 'enterrá-lo', 'enterrá-la')}.`], { ator: mae, expressao: 'sad' }); if (fora()) return;
    corte.camera({ pos: [2.3, 1.6, frente + 3.2], alvo: [0, 1.1, frente + 1] }, { pos: [2.4, 1.7, frente + 3.6], alvo: [0, 1.1, frente + 1] }, 4); j.tocar('PickUp'); mae.tocar('PickUp'); await corte.esperar(1); lan.removeFromParent(); const mm = mae.grupo.getObjectByName('AntebracoD') ?? mae.grupo; mm.add(lan); lan.position.set(0, -.62, .05); await corte.esperar(1.2); mae.grupo.visible = false; await girarPorta(-1.7, 0, 1.8); jogo.audio.tocar('martelo', { vol: .4 }); await corte.esperar(1.4); if (fora()) return;
    for (const m of acesas.malhas) m.visible = true; jogo.audio.nota(520, 1.4, { onda: 'triangle', vol: .12 }); await corte.animar(1.5, (k) => { lp.intensity = 5 + 9 * k; }); await corte.camera({ pos: [2.4, 1.7, frente + 3.6], alvo: [0, 1.1, frente + 1] }, { pos: [3.6, 3.4, frente + 9], alvo: [0, 1.6, 0] }, 5.5); corte.pulou = false; corte.acabar();
  }
  async function jantar() {
    corte.comecar(); frenteAFrente(); jogo.audio.musica('vila'); corte.camera({ pos: [2.6, 1.6, frente + 3.4], alvo: [0, 1.15, frente + 1.1] }, { pos: [2.1, 1.55, frente + 3], alvo: [0, 1.15, frente + 1.1] }, 6); await corte.falar('Mãe', 'Entra. A gente estava esperando você.', { ator: mae, expressao: 'happy' }); if (fora()) return; await corte.falar(t.nome, 'Eu prometi que ia trazer isto para casa.', { ator: j }); if (fora()) return;
    await jogo.ui.cortina(true, .5); if (fora()) return; const pulou = corte.pulou; j.congelado = true; mundo.limites = null; [mae, cacula, j].forEach((a, i) => { const [x, z, rot] = LUGARES[i]; a.pos.set(SX + x, P.CADEIRA, z); a.rot = rot; a.soltar(); a.tocar('Cadeira', { manter: true, vel: 9 }); }); lan.removeFromParent(); lan.position.set(SX + .42, .78, -.05); lan.scale.setScalar(.62); cena.add(lan); lm.intensity = 7; luz.sol.intensity = .5; cena.fog = null;
    jogo.camera.position.set(SX + .7, 1.8, 3.6); jogo.camera.lookAt(SX, 1, -.3); jogo.ui.cortina(false, .5); corte.camera({ pos: [SX + .8, 1.9, 3.7], alvo: [SX, 1, -.4] }, { pos: [SX + .3, 1.65, 3], alvo: [SX, 1, -.4] }, 14);
    await corte.falar('Caçula', 'É verdade que vocês dividiam a comida?', { ator: cacula }); if (fora()) return; await corte.falar(t.nome, `É. E ${par.nome} sempre ficava com o pedaço maior.`, { ator: j, expressao: 'happy' }); if (fora()) return;
    await corte.falar('Mãe', [`Isso é bem a cara de ${par.nome}.`, 'Esse lugar agora é seu, hoje e quando você quiser.'], { ator: mae, expressao: 'happy' }); if (fora()) return; jogo.ui.legenda(null);
    await segurarE(jogo, corte, `Acenda a lanterna de ${par.nome}`, 'Segure <span class="tecla">E</span> até a barra encher', 2, (k) => { lan.acender(k); lm.intensity = 7 + k * 9; }); if (fora()) return; jogo.audio.nota(520, 1.6, { onda: 'triangle', vol: .14 }); mae.p.setExpression?.('happy'); cacula.p.setExpression?.('happy');
    await corte.camera({ pos: [SX + .3, 1.65, 3], alvo: [SX, 1, -.4] }, { pos: [SX - .3, 2, 4.3], alvo: [SX, 1.1, -.4] }, 5.5); corte.pulou = false; corte.acabar();
  }
  return {
    cena, get livre() { return livre; }, inter, jogador,
    async rodar() { jogo.audio.musica('luto'); jogador.controle = true; jogador.cam.giro = Math.PI; livre = true; jogo.ui.objetivo('Vá até a porta', `A casa da família de ${par.nome}`); await pronto; },
    atualizar(dt) { jogador.atualizar(dt); for (const a of atores) a.atualizar(dt, null); if (livre) inter.atualizar(dt, jogador.pos); ob.atualizar(dt); luz.seguir(j.pos); },
    sair() { jogador.dispose(); for (const a of atores) a.dispose(); ob.dispose(); vao.dispose(); acesas.dispose(); },
  };
}
