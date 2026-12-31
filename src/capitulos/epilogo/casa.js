// casa.js — a casa da família do parceiro, longe da festa. Neutro: conversa na porta. Aliança: a porta está aberta e há lugar na mesa.
import * as THREE from 'three';
import { iluminar } from '../../core/luz.js';
import { Mundo } from '../../core/mundo.js';
import { Ator } from '../../core/ator.js';
import { Jogador, Interacoes } from '../../core/jogador.js';
import { genero } from '../../core/estado.js';
import { material } from '../../core/cenario.js';
import { Obra } from '../distrito/obra.js';
import * as P from '../distrito/pecas.js';
import { familia, lanternaDeMao, segurarE } from './gente.js';
import { AGUA, PORTA, horizonte, janelasAcesas, jeito, miudezas, moradia, terreno, verde, vizinhanca } from './moradia.js';
import { prato } from './lar.js';
/** Cadeiras da mesa de jantar: [x, z, giro] da mãe, da caçula e do jogador. */
const LUGARES = [[-1.5, 0, Math.PI / 2], [1.5, 0, -Math.PI / 2], [0, -.95, 0]];
/** A sala da família: fogão, lareira, a mesa posta para quatro (o quarto prato é do lugar vazio) e, no canto, a cama arrumada de quem não voltou. Aberta para +Z; piso em y = 0. */
function sala(o, d, cores) {
  const j = jeito(d), c = (v) => ({ y: 0, col: false, ...v }), parede = j.casa.style === 'log' || j.casa.style === 'nordic' ? material('tabua', 'A9805A') : material('reboco', 'E6D2AC');
  o.asset('room-shell', { width: 7.2, depth: 5.4, height: 2.9, open: 'front', walls: parede }, { y: -.2, z: 0, col: false, oco: true }); for (let i = 0; i < 4; i++) o.cx(-2.7 + i * 1.8, 2.72, 0, .2, .22, 5.4, P.MADE); o.cx(0, 2.94, -.1, 7.6, .12, 5.6, '5A4030');
  o.asset('rug', { width: 3.4, depth: 2.2, color: material('pano', cores[0]), border: material('pano', cores[1]) }, c({ y: -.035 }));
  o.asset('fireplace', { width: 1.6, height: 2.7, pot: true, ...(j.casa.style === 'adobe' ? { stone: material('reboco', 'D8B486') } : {}) }, c({ x: 1.75, z: -2.28 })); o.asset('kitchen-cabinet', { width: 1.1 }, c({ x: 3.25, z: -1.4, rot: -Math.PI / 2 }));
  o.asset('bed', { quilt: material('pano', cores[1]) }, c({ x: -3, z: -1.6 })); o.asset('painting', { scene: 'portrait', width: .6, height: .7 }, c({ x: -2.95, y: 1.45, z: -2.62 })); o.asset('dresser', { width: .8 }, c({ x: -1.85, z: -2.4 })); o.asset('plant-pot', { plant: 'flowers', height: .5 }, c({ x: -1.95, y: .85, z: -2.4 }));
  P.janelaEm(o, -.35, 1.2, -2.64, 0, '6A78B8'); o.asset('bookshelf', { width: .9, height: 1.7 }, c({ x: -3.35, z: 1.1, rot: Math.PI / 2 })); P.mesa(o, 0, 0, { w: 2.5, d: 1.3, h: .78 });
  for (const [x, z] of [[-.85, 0], [.85, 0], [0, -.42], [0, .44]]) prato(o, x, z); o.asset('table-setting', { width: .5, depth: .3, style: 'tea' }, c({ x: -.4, y: .78, z: -.02 })); for (const l of LUGARES) P.cadeira(o, ...l); P.cadeira(o, 0, 1.02, Math.PI);
}
export async function casa(ctx) {
  const { jogo, d, t, P: par, dest, corte, fora } = ctx, aliado = dest.tipo === 'aliado', cena = new THREE.Scene(), mundo = new Mundo({ limites: { minX: -6.5, maxX: 6.5, minZ: 1, maxZ: 13 } }), fam = familia(d, par), atores = [];
  const luz = iluminar(cena, { cor: 0xffa070, intensidade: 1.5, ceu: 0x7a78b0, chao: 0x5a4438, ambiente: 1.25, direcao: [-9, 6, 5], area: 16, fundo: 0x4a4470, neblina: [18, 62] }), ob = new Obra(cena, mundo);
  const longe = horizonte(cena, d, luz, { neblina: [18, 260], ceu: { alto: 0x34346e } }); terreno(ob, d, { mar: AGUA.includes(d.bioma), sombra: .1 }); moradia(ob, d, { acesa: 0, sem: 3 });
  const frente = PORTA.frente, cores = d.cores, jeitao = jeito(d); for (const s of [-1, 1]) { P.cerca(ob, s * 6.9, 5, s * 1.7, 5, { estilo: jeitao.cerca }); P.cerca(ob, s * 6.9, -4, s * 6.9, 5, { estilo: jeitao.cerca }); P.poste(ob, s * 1.7, 8.6, { cor: 'F6B24A' }); }
  P.vaso(ob, -2.3, 3.2, { flor: cores[1] }); P.barril(ob, -3.4, 3.1); P.saco(ob, -4.1, 3.5); ob.asset('woodpile', { width: 1.8 }, { x: 5.4, z: 3.4, rot: -.1, col: [1.8, .9, 1.1] }); ob.asset('bench', { width: 1.5 }, { x: 2.3, z: 3, col: [1.5, .5, .5] }); ob.em(-5.9, .4, 0, () => jeitao.oficio(ob));
  verde(ob, d, -9, -4, { k: 1, f: 2 }); verde(ob, d, 9.6, 9, { k: 2, f: 2 }); verde(ob, d, -10.4, 11, { k: 3, f: 2 }); verde(ob, d, 6.2, -7.4, { k: 4, f: 2 });
  vizinhanca(ob, d, [[-12.5, 4.5, 1], [13, 1.5, 3], [-13, -9, 2], [13, -9, 4], [-7, -13, 6], [9, -16, 5], [18, 10, 2], [-19, 11, 4], [-22, -4, 7], [22, -5, 6]], { acesa: .5, lado: -1, sem: 1 });
  miudezas(ob, d, (x, z) => { const X = Math.abs(x); return !(X < 7.2 && z > -4.5 && z < 5.4 && (X < 4.8 && z < 4)) && !(Math.abs(X - 13) < 4 && z > -2 && z < 8) && !(x < -4.8 && x > -7 && z > -2 && z < 3) && !(X < 2.2 && z > 0); }, 2);
  ob.em(-15, -22, 0, () => P.farol(ob, { h: 10, faixa: cores[0], aceso: true, luzCena: false }));
  // sala de jantar, fora da vista
  const SX = 60; ob.em(SX, 0, 0, () => sala(ob, d, cores), 0);
  ob.finalizar();
  // porta de verdade, janela que acende
  const novo = (fn) => { const o = new Obra(cena, null, { bloco: 0 }); fn(o); o.finalizar(false); return o; }, { larg, alto, piso, fundo } = PORTA, vao = novo((o) => o.cx(0, piso, fundo + .05, larg - .02, alto - .01, .11, aliado ? 'FFCB80' : '2A2030', { brilho: aliado })), acesas = janelasAcesas(d, { sem: 3 }); acesas.visible = aliado; cena.add(acesas);
  const folha = new Obra(null, null, { bloco: 0 }), L = larg - .04; folha.cx(L / 2, 0, 0, L, alto - .04, .07, P.MADE); for (let i = 0; i < 4; i++) folha.cx(L * (i + .5) / 4, .02, 0, L / 4 - .03, alto - .08, .09, i % 2 ? P.MAD : '7E5232'); for (const y of [.35, 1.55]) folha.cx(L / 2, y, 0, L - .02, .09, .11, '4A4450'); folha.cx(L - .13, 1, 0, .08, .1, .17, 'E0B050'); const porta = new THREE.Group(); porta.add(folha.unica()); porta.position.set(-L / 2, piso + .01, frente + .06); cena.add(porta); porta.rotation.y = aliado ? -1.9 : 0;
  const lp = new THREE.PointLight(0xffb060, aliado ? 14 : 5, 9, 1.5); lp.position.set(0, 1.8, frente + 1); const lm = new THREE.PointLight(0xffb870, 0, 11, 1.3); lm.position.set(SX, 2.4, 1.2); for (const z of [8.6]) for (const s of [-1, 1]) { const l = new THREE.PointLight(0xffa040, 9, 8, 1.6); l.position.set(s * 1.5, 2.6, z); cena.add(l); } cena.add(lp, lm);
  const jogador = new Jogador(jogo, { mundo, cena, x: 0, z: 12, rot: Math.PI }), j = jogador.ator, inter = new Interacoes(jogo); corte.jogador = jogador; const lan = lanternaDeMao(), mao = j.grupo.getObjectByName('AntebracoD') ?? j.grupo; mao.add(lan); lan.position.set(0, mao === j.grupo ? .8 : -.62, .05); lan.scale.setScalar(.85);
  const por = (cfg, x, z, rot) => { const a = new Ator(cfg, { mundo: null, cena, x, z, rot, lod: false }); a.congelado = true; atores.push(a); return a; }, mae = por(fam.mae, 0, frente + .75, 0), cacula = por(fam.cacula, .75, frente + .8, -.2); mae.pos.y = cacula.pos.y = 0; mae.grupo.visible = aliado; cacula.grupo.visible = aliado; mae.p.setExpression?.(aliado ? 'happy' : 'sad'); if (aliado) cacula.p.setExpression?.('neutral');
  let livre = false, fim; const pronto = new Promise((ok) => { fim = ok; });
  inter.add({ pos: new THREE.Vector3(0, 0, frente + 1.3), raio: 1.9, texto: aliado ? 'Entregar a lanterna' : 'Bater na porta', segurar: 1, quando: () => livre, acao: () => { livre = false; (aliado ? jantar() : naPorta()).then(fim); } });
  const frenteAFrente = () => { j.pos.set(-.1, 0, frente + 2.2); j.vel.set(0, 0, 0); j.rot = Math.PI; };
  const girarPorta = (de, para, dur) => corte.animar(dur, (k) => { porta.rotation.y = de + (para - de) * k; });
  async function naPorta() {
    corte.comecar(); frenteAFrente(); for (const i of [0, 1, 2]) setTimeout(() => !fora() && jogo.audio.tocar('martelo', { vol: .6 }), i * 260); jogo.camera.position.set(2.6, 1.7, frente + 3.6); await corte.camera({ pos: [2.7, 1.7, frente + 3.7], alvo: [-.1, 1.15, frente + .9] }, { pos: [2.3, 1.6, frente + 3.2], alvo: [-.1, 1.15, frente + .9] }, 1.6); mae.grupo.visible = true; mae.pos.set(0, .1, frente + .5); await girarPorta(0, -2.1, 1); if (fora()) return;
    await corte.falar('Mãe', 'Eu sei quem você é. Pode falar daí mesmo.', { ator: mae }); if (fora()) return; await corte.falar(t.nome, `Eu trouxe a lanterna de ${par.nome}. Achei que devia ficar com vocês.`, { ator: j }); if (fora()) return;
    corte.camera({ pos: [-1.5, 1.65, frente + 2.9], alvo: [.1, 1.25, frente + .5] }, { pos: [-1.1, 1.6, frente + 2.4], alvo: [.05, 1.3, frente + .5] }, 9); await corte.falar('Mãe', 'Vocês chegaram a conversar lá dentro?', { ator: mae }); if (fora()) return; await corte.falar(t.nome, 'Pouco. Eu devia ter procurado mais.', { ator: j }); if (fora()) return;
    await corte.falar('Mãe', ['Devia. Mas pelo menos você veio.', `A capital só mandou uma carta. Não tive o direito nem de ${genero(par, 'enterrá-lo', 'enterrá-la')}.`], { ator: mae, expressao: 'sad' }); if (fora()) return;
    corte.camera({ pos: [2.3, 1.6, frente + 3.2], alvo: [0, 1.1, frente + 1] }, { pos: [2.4, 1.7, frente + 3.6], alvo: [0, 1.1, frente + 1] }, 4); j.tocar('PickUp'); mae.tocar('PickUp'); await corte.esperar(1); lan.removeFromParent(); const mm = mae.grupo.getObjectByName('AntebracoD') ?? mae.grupo; mm.add(lan); lan.position.set(0, -.62, .05); await corte.esperar(1.2); mae.grupo.visible = false; await girarPorta(-2.1, 0, 1.8); jogo.audio.tocar('martelo', { vol: .4 }); await corte.esperar(1.4); if (fora()) return;
    acesas.visible = true; jogo.audio.nota(520, 1.4, { onda: 'triangle', vol: .12 }); await corte.animar(1.5, (k) => { lp.intensity = 5 + 9 * k; }); await corte.camera({ pos: [2.4, 1.7, frente + 3.6], alvo: [0, 1.1, frente + 1] }, { pos: [3.6, 3.4, frente + 9], alvo: [0, 1.6, 0] }, 5.5); corte.pulou = false; corte.acabar();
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
    sair() { jogador.dispose(); for (const a of atores) a.dispose(); ob.dispose(); longe?.dispose(); vao.dispose(); acesas.geometry.dispose(); },
  };
}
