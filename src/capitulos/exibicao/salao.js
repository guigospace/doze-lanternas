// salao.js — a Sala de Exibição: piso, paredes, galeria dos Arquitetos, palco, estações de prática e as doze lanternas da nota.
import * as THREE from 'three';
import { Mundo } from '../../core/mundo.js';
import { iluminar } from '../../core/luz.js';
import { HABILIDADES } from '../../dados/habilidades.js';
import { DISTRITOS } from '../../dados/distritos.js';
import { Obra } from '../distrito/obra.js';
import * as P from '../distrito/pecas.js';
import { veludo, seda, nobre, metal, marmore } from '../capital/luxo.js';
import { tablado, ALTO, LUZ, RAIO } from '../../ringue/cenario.js';
const PI = Math.PI, LATAO = 'C98A3A', OURO = 'F0A63A', PETRO = '3A6E7C', PETRO2 = '47808E', VERM = '9A2A2C', MAD = '8A5E38', MADE = '5F3F26';
export const PALCO = { x: 0, z: -4, y: .4, rot: PI, w: 10, d: 12 }, TAPETE = { x: 5, z: 9.6 }, SAIDA = { x: 0, z: 13.2 }, GALERIA = { y: 4.2, z: -12.15, pe: 4.78 };
/** Sala do ringue, atrás da parede do fundo: centro do tablado, vão da porta e painel onde se escolhe a luta. */
export const RINGUE = { x: 11.5, z: 26.5, porta: 6.5, painel: { x: 8.5, z: 16.5 } };
const noPalco = (x, z) => Math.abs(x - PALCO.x) < PALCO.w / 2 && Math.abs(z - PALCO.z) < PALCO.d / 2;
/** Onde fica cada uma das oito estações (as costas de quem pratica ficam para o meio do salão). */
const VAGAS = [-1, 1].flatMap((s) => [-8, -2.6, 2.8, 8.2].map((z) => ({ x: s * 12.5, y: 0, z, rot: s * PI / 2 })));

/** O que há em cada estação, na frente (+Z) de quem pratica. */
const F = { col: false }, NOZ = () => nobre('7A4E30'), alvoDe = (o, x, z, e = .85, sem = 1) => o.asset('target', { style: 'archery', arrows: sem + 1, seed: sem }, { ...F, x, z, rot: PI, esc: e }), palha = (o, x, z, rot = PI) => o.asset('target', { style: 'dummy' }, { ...F, x, z, rot }), armas = (o, x, z, tipo, w = 2, rot = PI) => o.asset('weapon-rack', { width: w, weapons: tipo, wood: NOZ() }, { ...F, x, z, rot });
/** [o que se faz, desenho, caixas sólidas além da do meio: [x, z, largura, fundo, altura]] */
const MESAS = {
  laminas: ['Cortar varas', (o) => { palha(o, -.85, 2.3); armas(o, .2, 4.4, 'swords', 2.4); o.cx(.9, 0, 2.3, 1.3, .3, .5, MADE); o.cx(.9, .3, 2.3, 1.34, .05, .54, LATAO); for (let i = 0; i < 4; i++) { const h = [1.5, 1.1, 1.65, .8][i]; o.cx(.42 + i * .32, .35, 2.3, .1, h, .1, i % 2 ? '9BB05A' : '86A04C'); for (let k = 1; k * .4 < h; k++) o.cx(.42 + i * .32, .3 + k * .4, 2.3, .13, .04, .13, '6E8A3C'); } }, [[.2, 4.4, 2.5, .5, 1.6]]],
  hastes: ['Acertar argolas', (o) => { armas(o, 0, 4.4, 'spears', 2.6); for (const x of [-1, 1]) { o.cx(x, 0, 2.2, .14, 2.2, .14, MADE); o.cx(x, 0, 2.2, .4, .12, .7, MADE); o.cx(x, 2.2, 2.2, .2, .12, .2, OURO); } o.cx(0, 2.1, 2.2, 2.3, .12, .16, MAD); for (const x of [-.6, 0, .6]) { o.cx(x, 1.55, 2.2, .03, .55, .03, 'E2CB9D'); for (const [a, b, w, h] of [[0, 1.16, .34, .06], [0, 1.5, .34, .06], [-.17, 1.18, .06, .36], [.17, 1.18, .06, .36]]) o.cx(x + a, b, 2.2, w, h, .06, OURO); } }, [[0, 4.4, 2.7, .5, 1.6]]],
  pontaria: ['Atirar com arco', (o) => { alvoDe(o, -1.25, 2.9, .8, 1); alvoDe(o, 0, 3.3, .95, 2); alvoDe(o, 1.25, 2.9, .8, 3); for (const x of [-1.3, 1.3]) o.asset('hay-bale', { stack: 2 }, { ...F, x, z: 4.4 }); }, [[0, 3.4, 3.6, 1, 1.5], [0, 4.4, 3.6, .7, 1]]],
  forca: ['Rachar lenha', (o) => { o.asset('stump', { diameter: .6, height: .42, axe: true }, { ...F, x: 0, z: 1.9 }); for (const [x, z, ry] of [[-.7, 1.7, .5], [.65, 2.2, -.4], [.5, 1.5, 1.2]]) o.cx(x, 0, z, .5, .16, .18, 'E2CB9D', { ry }); o.asset('woodpile', { width: 2.6, roof: true }, { ...F, x: 0, z: 4, rot: PI }); o.asset('stump', { diameter: .5, height: .4 }, { ...F, x: -1.3, z: 2.5 }); }, [[0, 4, 2.8, 1, 1.6]]],
  agilidade: ['Desviar de obstáculos', (o) => { for (const [z, h, c] of [[1.7, .4, 'D8432B'], [2.6, 1.3, OURO]]) { for (const s of [-1, 1]) { o.cx(s, 0, z, .1, h + .1, .1, MADE); o.cx(s, 0, z, .3, .08, .5, MADE); } for (let i = 0; i < 8; i++) o.cx(-.88 + i * .25, h - .12, z, .25, .2, .08, i % 2 ? 'F4E4C4' : c); } for (const [x, z] of [[-1.3, 3.7], [0, 4.3], [1.3, 3.7]]) P.barril(o, x, z); }, [[0, 4, 3.4, .9, .9]]],
  furtividade: ['Passar sem fazer barulho', (o) => { for (let i = 0; i < 5; i++) o.cx(0, 0, 1.1 + i * .36, 1.5, .04, .34, i % 2 ? '8A8F96' : '4C8A3A'); o.cx(0, 0, 3.1, .5, .12, .5, '5E636B'); o.cx(0, .12, 3.1, .12, 1.4, .12, 'B08D3C'); o.cx(0, 1.5, 3.1, .5, .5, .5, 'B08D3C'); o.cx(0, 1.63, 2.83, .22, .22, .06, '58D6B0', { brilho: true }); for (const [x, z, s] of [[-1.4, 1.8, 1], [1.45, 2.3, 1.1], [-1.3, 3.4, 1.2]]) o.asset('bush', { size: s, style: 'round' }, { ...F, x, z, esc: .8 }); for (const [x, z] of [[1.3, 3.4], [-1.45, 2.6]]) o.asset('fern', { size: .8 }, { ...F, x, z }); }, [[-1.4, 2.6, 1, 2.4, 1], [1.4, 2.7, .9, 1.6, 1]]],
  folego: ['Mergulhar no tanque', (o) => { o.asset('bathtub', { style: 'copper', width: 2.4 }, { ...F, z: 2.4, rot: PI, esc: [1.12, 1.6, 1.9] }); for (const s of [-1, 1]) o.cx(s * 1.1, 0, 1.55, .5, .35, .3, MADE); o.asset('wash-stand', { wood: NOZ() }, { ...F, x: -1.3, z: 4.4, rot: PI }); o.asset('shelf', { width: 1.2, height: 1.2, content: 'pottery', wood: NOZ() }, { ...F, x: .9, z: 4.5, rot: PI }); }, [[0, 4.4, 3.4, .6, 1.2]]],
  tempera: ['Aguentar frio e calor', (o) => { o.asset('ice-spikes', { height: 1.6, count: 9 }, { ...F, x: -.95, z: 2.3, esc: .5 }); o.asset('campfire', { lit: false, radius: .6 }, { ...F, x: .85, z: 2.1 }); P.fogo(o, .85, .16, 2.1, { s: 1, luz: false }); o.asset('bench-seat', { width: 1.4, wood: NOZ() }, { ...F, z: 4.2 }); o.asset('sack', { count: 2, cloth: veludo('E2CB9D') }, { ...F, x: 1.4, z: 4.2 }); }, [[.2, 4.2, 3, .5, .5]]],
  forrageio: ['Separar plantas', (o) => { P.mesa(o, 0, 1.9, { w: 2.2 }); for (let i = 0; i < 5; i++) { const x = -.85 + i * .42; if (i % 2) o.asset('mushroom', { style: i > 2 ? 'brown' : 'red', height: .3, count: 3 }, { ...F, x, z: 1.9, y: .85, esc: .6 }); else o.asset(i === 2 ? 'flowers' : 'fern', i === 2 ? { kind: 'daisy', count: 5 } : { size: .4 }, { ...F, x, z: 1.9, y: .84, esc: i === 2 ? .35 : .8 }); } for (const [x, c] of [[-1.2, 'vegetables'], [-.2, 'apples']]) P.caixote(o, x, 3.7, .75, 0, .1, c); P.vaso(o, 1.5, 2.3, { flor: 'D77FA1' }); o.asset('plant-pot', { plant: 'bush', height: 1.1, pot: metal(LATAO) }, { ...F, x: 1.1, z: 3.8 }); }, [[-.1, 3.8, 3.2, .9, .9]]],
  medicina: ['Preparar remédios', (o) => { P.mesa(o, 0, 1.9, { w: 2.2 }); o.cx(0, .85, 1.85, .22, .08, .22, '5E636B'); o.cx(0, .93, 1.85, .34, .22, .34, '7D8691'); o.cx(.05, 1.1, 1.85, .07, .3, .07, 'C7CDD4', { rz: -.4 }); for (const [x, c, h] of [[-.9, 'F0A63A', .26], [-.55, '4F9A3C', .2], [.5, 'A871E0', .22], [.85, 'D8342C', .18]]) { o.cx(x, .85, 1.9, .22, h, .22, c); o.cx(x, .85 + h, 1.9, .16, .05, .16, 'F4E4C4'); } o.cx(-.3, .85, 1.7, .22, .02, .3, 'F4E4C4'); o.asset('shelf', { width: 1.8, height: 1.9, content: 'potions', wood: NOZ() }, { ...F, x: -.5, z: 4.3, rot: PI }); o.asset('drying-rack', { hanging: 'herbs', width: 1.3 }, { ...F, x: 1.3, z: 4.2, rot: PI, esc: .85 }); }, [[.2, 4.3, 3.4, .6, 1.8]]],
  armadilhas: ['Armar laços', (o) => { P.mesa(o, -.5, 2.1, { w: 1.5 }); o.cx(-.8, .85, 2.1, .4, .06, .3, '6E7681'); o.cx(-.2, .85, 2.1, .3, .16, .3, 'E2CB9D'); o.asset('trap', { style: 'snare' }, { ...F, x: 1, z: 2.3 }); o.asset('trap', { style: 'bear', size: .8 }, { ...F, x: .9, z: 3.8 }); o.asset('drying-rack', { hanging: 'net', width: 1.6 }, { ...F, x: -.7, z: 4.1, rot: PI }); }, [[-.7, 4.1, 1.8, .7, 1.6]]],
  oficio: ['Trabalhar na forja', (o) => { o.asset('forge', { height: 2.7, stone: 'dark_stone_bricks' }, { ...F, x: .5, z: 3.5, rot: PI }); o.asset('anvil', { hot: true }, { ...F, x: -.4, z: 1.9, rot: PI }); o.asset('workbench', { width: 1.4, wood: NOZ() }, { ...F, x: -1.3, z: 4.2, rot: PI }); P.barril(o, 1.4, 2.2, 0, 'water'); }, [[.5, 3.6, 2.1, 1.3, 2.4], [-1.3, 4.2, 1.5, .9, 1.8]]],
};

export class MundoSalao extends Mundo {
  constructor() { super({ limites: { minX: -18.9, maxX: 22.7, minZ: -10.8, maxZ: 37.8 } }); }
  alturaEm(x, z) { return noPalco(x, z) ? PALCO.y : z > 15 && Math.hypot(x - RINGUE.x, z - RINGUE.z) < RAIO + .75 ? ALTO : 0; }
}

/** habs: as oito habilidades que não são do distrito do jogador. */
export function montarSalao(cena, habs) {
  const mundo = new MundoSalao(), livre = new MundoSalao();   // `livre` não tem colisores: é o chão de quem anda em cena marcada
  const luz = iluminar(cena, { cor: 0xffe8c4, intensidade: 1.9, ceu: 0xd8d2f0, chao: 0x7a5a48, ambiente: 1.75, direcao: [4, 14, 7], area: 21, fundo: 0x12182a, neblina: null }); luz.seguir({ x: 0, y: 0, z: 1 });
  const casca = new Obra(cena, mundo, { bloco: 0 }), o = new Obra(cena, mundo);   // casca: não faz sombra (senão escurece tudo)
  // ---- piso, paredes e teto ----
  for (let i = -20; i < 20; i++) for (let j = -12; j < 15; j++) if (!noPalco(i + .5, j + .5)) casca.cx(i + .5, -.2, j + .5, 1, .2, 1, (i + j) & 1 ? 'A87C54' : ((i >> 1) + (j >> 1)) & 1 ? '97694A' : '9F734E');
  for (const s of [-1, 1]) { casca.cx(s * 19.5, 0, 1.5, 1, 9.5, 27, PETRO); casca.cx(s * 18.95, 0, 1.5, .12, .5, 27, LATAO); casca.cx(s * 18.95, 5.7, 1.5, .14, .22, 27, LATAO); }
  casca.cx(-7.55, 0, 14.5, 24.9, 9.5, 1, PETRO); casca.cx(14.05, 0, 14.5, 11.9, 9.5, 1, PETRO); casca.cx(RINGUE.porta, 3.4, 14.5, 3.2, 6.1, 1, PETRO); casca.cx(-11.2, 0, 13.95, 16.4, .5, .12, LATAO); casca.cx(3.95, 0, 13.95, 1.9, .5, .12, LATAO); casca.cx(13.75, 0, 13.95, 11.3, .5, .12, LATAO); casca.cx(0, 0, -15.6, 40, 9.5, 1, PETRO); for (const s of [-1, 1]) { casca.cx(s * 14.7, 0, -11.5, 10, 9.5, .9, PETRO); casca.cx(s * 14.7, 0, -11, 9.4, .5, .12, LATAO); casca.cx(s * 14.7, 5.7, -11, 9.4, .22, .14, LATAO); }
  casca.cx(0, 9.5, 0, 40, .4, 32, '2C3A5C'); for (let i = 0; i < 7; i++) casca.cx(-18 + i * 6, 9, 1, .5, .5, 30, MADE); for (const z of [-7, 2, 11]) casca.cx(0, 8.75, z, 39, .3, .4, MADE);
  for (const s of [-1, 1]) for (const z of [-10.4, -5.3, .1, 5.5, 11]) { casca.cx(s * 18.8, 0, z, .5, 9, .7, PETRO2); casca.cx(s * 18.7, 0, z, .7, .7, .9, LATAO); casca.cx(s * 18.7, 7.6, z, .7, .3, .9, LATAO); }
  // ---- doze estandartes, um por distrito ----
  DISTRITOS.forEach((d, i) => {
    const s = i < 6 ? -1 : 1, k = i % 6, [x, z, rot] = k < 4 ? [s * 18.85, [-8, -2.6, 2.8, 8.2][k], -s * PI / 2] : [s * (k === 4 ? 13 : 16.4), -10.92, 0];
    casca.em(x, z, rot, () => { casca.cx(0, 5.5, .08, 1.9, .1, .1, LATAO); for (const q of [-1, 1]) casca.cx(q * .95, 5.44, .08, .16, .22, .16, OURO); casca.asset('tapestry', { width: 1.5, height: 2.7, emblem: 'sun', cloth: seda(d.cores[0], d.cores[1], { forca: .22 }), trim: metal(d.cores[1]) }, { z: .1, y: 2.78, col: false }); casca.cx(0, 3.25, .17, 1.38, .16, .03, d.cores[2]); }, 0);
  });
  // ---- galeria dos Arquitetos ----
  const gz = -11.35; o.cx(0, 0, gz - 1.9, 19.4, GALERIA.y, 4.4, '6B2226'); o.cx(0, 0, gz + .34, 19.5, .5, .12, LATAO); o.cx(0, GALERIA.y - .26, gz + .36, 19.6, .26, .2, LATAO); o.col(0, gz - 1.9, 19.4, 4.4, { base: 0, topo: 9 });
  for (let i = 0; i < 9; i++) o.cx(-9.2 + i * 2.3, .5, gz + .36, .26, GALERIA.y - .76, .14, i % 2 ? PETRO2 : MADE);
  o.cx(0, GALERIA.y, gz + .1, 19.4, .85, .3, MADE); o.cx(0, GALERIA.y + .85, gz + .06, 19.6, .1, .5, LATAO); for (let i = 0; i < 13; i++) o.cx(-9 + i * 1.5, GALERIA.y + .12, gz + .28, .9, .56, .06, i % 2 ? VERM : '7A1F24');
  for (let i = 0; i < 24; i++) casca.cx(-9.2 + i * .8, GALERIA.y, -14.6 + (i % 2) * .08, .8, 5, .14, i % 2 ? '8A1C22' : '5E1218'); casca.cx(0, 8.6, -14.4, 19.4, .6, .3, LATAO);
  for (const s of [-1, 1]) { o.cx(s * 9.5, 0, gz + .1, .7, 9, .7, PETRO2); o.cx(s * 9.5, 0, gz + .1, .9, .6, .9, LATAO); P.lanternaFixa(o, s * 9.5, 3, gz + .65, 'F6B24A', 1.5); }
  o.cx(0, GALERIA.y, -12.6, 18.6, GALERIA.pe - GALERIA.y, 2.2, MADE);   // degrau onde os Arquitetos ficam
  // o olho do Vigilante, acima da galeria
  o.cx(0, 7, -14.3, 1.9, 1.1, .2, LATAO); o.cx(0, 7.15, -14.16, 1.5, .8, .1, 'F4E4C4'); o.cx(0, 7.25, -14.08, .6, .6, .1, '3D8F7C'); o.cx(0, 7.4, -14, .3, .3, .1, '12172B');
  for (const x of [-4.4, -2.2, 0, 2.2, 4.4]) o.asset('chair', { style: 'noble', wood: NOZ(), cloth: seda(VERM) }, { x, z: -13.2, y: GALERIA.pe, esc: x ? 1.25 : 1.5, col: false });   // cadeiras dos Arquitetos
  for (const s of [-1, 1]) { o.asset('plant-pot', { plant: 'palm', height: 1.8, pot: metal(LATAO) }, { x: s * 7.6, z: -12.6, y: GALERIA.pe, col: false }); o.asset('armor-stand', { metal: metal('C08A4A'), plume: veludo('9A6A34'), shield: false }, { x: s * 8.7, z: -10.55, y: 0, col: false, esc: 1.1 }); o.colC(s * 8.7, -10.55, .4, { base: 0, topo: 2 }); }
  // ---- molduras nas paredes, lustres e passadeira da porta até o palco ----
  const moldura = (x, z, rot, w) => casca.em(x, z, rot, () => { for (const [y0, y1] of [[.8, 2.5], [6.2, 8.4]]) { for (const y of [y0, y1]) casca.cx(0, y, .03, w, .07, .06, LATAO); for (const s of [-1, 1]) casca.cx(s * (w / 2 - .035), y0, .03, .07, y1 - y0, .055, LATAO); casca.cx(0, y0 + .2, .012, w - .4, y1 - y0 - .33, .024, PETRO2); } }, 0);
  for (const s of [-1, 1]) for (const z of [-7.85, -2.6, 2.8, 8.25]) moldura(s * 19, z, -s * PI / 2, 3.9); for (const [x, w] of [[-16.6, 3.4], [-12.2, 3.4], [-7.6, 3.4], [-4, 1.7], [10.2, 2.6], [13.8, 3], [17.2, 2.6]]) moldura(x, 14, PI, w);
  for (const [x, z, q] of [[0, -4, 1.5], [-12.6, 0, 1.1], [12.6, 0, 1.1]]) casca.asset('chandelier', { style: 'crystal', radius: q, chain: 1.5 }, { x, z, y: 7, col: false });
  o.asset('rug', { width: 2.8, depth: 10.6, style: 'medallion', color: seda(VERM, OURO, { forca: .2, gap: 3 }), border: veludo(OURO) }, { z: 7.75, y: 0, esc: [1, .3, 1], col: false });
  // ---- palco ----
  const p = PALCO; for (let i = 0; i < 10; i++) for (let j = 0; j < 12; j++) { const x = p.x - 4.5 + i, z = p.z - 5.5 + j, r = Math.hypot(x, z - p.z); o.cx(x, 0, z, 1, p.y, 1, r < 1.2 ? OURO : r < 2.4 ? VERM : (i + j) & 1 ? '4A3346' : '553C50'); }
  for (const s of [-1, 1]) { o.cx(s * 5.06, 0, p.z, .12, p.y + .02, 12.24, LATAO); o.cx(0, 0, p.z + s * 6.06, 10.24, p.y + .02, .12, LATAO); }
  // cordão de isolamento, só durante a apresentação de outro tributo
  const cordao = new THREE.Group(), oc = new Obra(cordao, null, { bloco: 0 }), pts = [[-5.4, -8], [-5.4, -4], [-5.4, 0], [-5.4, 2.4], [-1.8, 2.4], [1.8, 2.4], [5.4, 2.4], [5.4, 0], [5.4, -4], [5.4, -8]]; for (const [x, z] of pts) { oc.cx(x, 0, z, .3, .06, .3, LATAO); oc.cx(x, .06, z, .08, .9, .08, LATAO); oc.cx(x, .96, z, .14, .1, .14, OURO); }
  for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]]; for (let k = 0; k < 6; k++) { const t = (k + .5) / 6, dx = b[0] - a[0], dz = b[1] - a[1]; oc.cx(a[0] + dx * t, .84 - Math.sin(t * PI) * .22, a[1] + dz * t, Math.abs(dx) / 6 + .06, .07, Math.abs(dz) / 6 + .06, VERM); } } oc.finalizar(); cena.add(cordao); let cols = null;
  const isolar = (sim) => { cordao.visible = sim; if (sim && !cols) { cols = [mundo.caixa(0, p.z, 10.8, 12.8)]; cols[0].vazaCamera = true; } else if (!sim && cols) { cols.forEach((c) => mundo.remover(c)); cols = null; } }; isolar(false);
  // ---- estações ----
  const estacoes = habs.map((hab, i) => {
    const v = VAGAS[i], g = new THREE.Group(), q = new Obra(g, null, { bloco: 0 }); cena.add(g); q.em(v.x, v.z, v.rot, () => MESAS[hab][1](q), 0); q.finalizar();
    o.em(v.x, v.z, v.rot, () => { o.cx(0, 0, 2, 4.2, .03, 5.6, '3E5A5E'); for (const s of [-1, 1]) o.cx(s * 2.1, 0, 2, .12, .05, 5.6, LATAO); for (const s of [-1, 1]) o.cx(0, 0, 2 + s * 2.8, 4.3, .05, .12, LATAO); }, 0);
    const pos = new THREE.Vector3(v.x, 0, v.z), s = placa(hab); s.position.set(v.x, 2.75, v.z); cena.add(s);
    const f = new THREE.Vector3(Math.sin(v.rot), 0, Math.cos(v.rot)), caixa = () => [[0, 2.2, 2.6, 1.5, 1.4], ...(MESAS[hab][2] || [])].map(([x, z, w, d, topo]) => mundo.caixa(v.x + f.x * z + f.z * x, v.z + f.z * z - f.x * x, d, w, { topo }));
    return { ...v, hab, texto: MESAS[hab][0], pos, g, o: q, s, col: caixa(), abrir(sim) { g.visible = s.visible = !sim; if (sim) { for (const c of this.col || []) mundo.remover(c); this.col = null; } else this.col ??= caixa(); } };
  });
  for (const s of [-1, 1]) for (const z of [-5.3, .1, 5.5]) { o.cx(s * 16.4, 0, z, 4.6, .8, .16, MADE); o.cx(s * 16.4, .8, z, 4.7, .1, .24, LATAO); o.col(s * 16.4, z, 4.7, .24, { base: 0, topo: 1 }); }
  // ---- mesa de comida, almofadas, tatame, tapete da aliança e saída ----
  P.mesa(o, -12, 12.4, { w: 4, d: 1.1 }); o.col(-12, 12.4, 4, 1.1, { base: 0, topo: .9 }); o.cx(-12, .85, 12.4, 3.9, .03, .5, VERM);
  for (const x of [-13, -11]) o.asset('table-setting', { width: 1.7, depth: .9, style: 'feast', seed: x === -13 ? 1 : 2 }, { x, z: 12.4, y: .88, col: false }); o.asset('candle', { style: 'trio' }, { x: -12, z: 12.6, y: .88, col: false });
  o.asset('pantry-shelf', { width: 2, wood: NOZ() }, { x: -15.6, z: 13.55, y: 0, rot: PI, col: false }); o.col(-15.6, 13.6, 2.1, .6, { base: 0, topo: 1.9 }); o.asset('barrel-rack', { columns: 2, rows: 1, wood: NOZ() }, { x: -18, z: 11.9, y: 0, rot: PI / 2, col: false }); o.col(-18.1, 11.9, 1.2, 1.7, { base: 0, topo: 1 });
  for (const [x, c] of [[-6.3, VERM], [-5, PETRO2]]) { o.cx(x, 0, 13, .9, .07, .9, c); o.cx(x, .07, 13, .7, .02, .7, OURO); }   // almofadas
  o.cx(12, 0, 12, 4.6, .04, 2.8, '3D6E62'); for (const s of [-1, 1]) o.cx(12, 0, 12 + s * 1.4, 4.7, .06, .14, LATAO); palha(o, 17.6, 11.9, -PI / 2); o.colC(17.6, 11.9, .4, { base: 0, topo: 1.9 }); armas(o, 12, 13.68, 'mixed', 3); o.col(12, 13.7, 3.1, .5, { base: 0, topo: 1.7 });
  for (const [r, c, y] of [[1.7, VERM, .02], [1.45, OURO, .03], [1.3, '7A1F24', .04]]) for (let i = 0; i < 4; i++) o.cx(TAPETE.x, 0, TAPETE.z, r * 2, y + i * .001, r * .83, c, { ry: i * PI / 4 }); P.lanternaFixa(o, TAPETE.x, .04, TAPETE.z, 'FFC766', 1.3);
  o.cx(0, 0, 13.95, 3.6, 4, .3, LATAO); for (const s of [-1, 1]) { o.cx(s * .8, 0, 13.78, 1.5, 3.6, .1, '7A8A94'); for (const y of [.5, 1.7, 2.9]) o.cx(s * .8, y, 13.72, 1.2, .1, .05, '4A5A64'); } o.cx(0, 3.65, 13.75, .8, .2, .06, OURO, { brilho: true });
  for (const [x, z] of [[-17.9, 13.4], [4.3, 13.3], [-3.1, 13.3], [8.7, 13.3], [18.2, 13.3]]) { o.asset('plant-pot', { plant: x < 0 || x > 9 ? 'palm' : 'flowers', height: 1.5, pot: metal(LATAO) }, { x, z, y: 0, col: false }); o.colC(x, z, .25, { base: 0, topo: 1.4 }); }
  for (const [x, z] of [[-9, 6], [9, 6], [-9, -6], [9, -6], [0, 9]]) { casca.cx(x, 6.6, z, .05, 2.2, .05, '2A2018'); P.lanternaFixa(casca, x, 5.9, z, 'FFD27A', 2); }
  const paredes = salaDoRingue(casca, o, mundo), letreiro = placaDaPorta(); cena.add(letreiro);
  casca.finalizar(false); o.finalizar();
  for (const [x, y, z, c, f, d] of [[-9, 5.2, 4, 0xffc58a, 26, 16], [9, 5.2, 4, 0xffc58a, 26, 16], [0, 6.4, -8.6, 0xffe0b0, 34, 13]]) { const l = new THREE.PointLight(c, f, d, 1.5); l.position.set(x, y, z); cena.add(l); }
  // ---- doze lanternas na frente da galeria: acendem conforme a nota ----
  const lan = new THREE.InstancedMesh(new THREE.BoxGeometry(.5, .6, .34), new THREE.MeshBasicMaterial({ toneMapped: false }), 12), fer = new Obra(cena, null, { bloco: 0 }), M = new THREE.Matrix4(), C = new THREE.Color(); cena.add(lan);
  for (let i = 0; i < 12; i++) { const x = -7.15 + i * 1.3, y = 3.05, z = gz + .72; lan.setMatrixAt(i, M.makeTranslation(x, y, z)); fer.cx(x, y - .4, z, .56, .1, .4, MADE); fer.cx(x, y + .3, z, .56, .1, .4, MADE); fer.cx(x, y + .4, z, .05, .5, .05, '2A2018'); for (const s of [-1, 1]) fer.cx(x + s * .13, y - .3, z, .03, .6, .38, MADE); } fer.finalizar();
  const lampadas = { n: 0, pintar(n) { this.n = n; for (let i = 0; i < 12; i++) lan.setColorAt(i, C.set(i < n ? 0xffc04a : 0x4b3c3a)); lan.instanceColor.needsUpdate = true; } }; lampadas.pintar(0);
  return { mundo, livre, luz, estacoes, lampadas, isolar, paredes, obra: o, atualizar(dt) { for (const e of estacoes) e.o.atualizar(dt); }, sair() { letreiro.material.map.dispose(); letreiro.material.dispose(); casca.dispose(); o.dispose(); fer.dispose(); oc.dispose(); for (const e of estacoes) { e.o.dispose(); e.s.material.map.dispose(); e.s.material.dispose(); } lan.geometry.dispose(); lan.dispose(); } };
}

/** A sala do ringue: piso, paredes, tablado e o painel. Devolve os colisores das paredes novas (a câmera só esbarra neles perto do ringue). */
function salaDoRingue(casca, o, mundo) {
  const R = RINGUE, AZUL = '4A7093', AZUL2 = '5B86AB', p = R.porta, cor = (i, j) => ((i + j) & 1 ? '56688E' : '60739A');
  for (let i = 0; i < 23; i++) for (let j = 15; j < 38; j++) if (Math.hypot(i + .5 - R.x, j + .5 - R.z) > RAIO - .6) casca.cx(i + .5, -.2, j + .5, 1, .2, 1, cor(i, j));
  casca.cx(-.5, 0, 26.5, 1, 7.5, 23, AZUL); casca.cx(23.5, 0, 26.5, 1, 7.5, 23, AZUL); casca.cx(11.5, 0, 38.5, 25, 7.5, 1, AZUL); casca.cx(11.5, 7.5, 26.6, 25, .4, 24, '8FA3C4');
  casca.cx(p / 2 - .8, 0, 15.06, p - 1.6, 7.5, .12, AZUL); casca.cx((p + 1.6 + 23) / 2, 0, 15.06, 21.4 - p, 7.5, .12, AZUL); casca.cx(p, 3.4, 15.06, 3.2, 4.1, .12, AZUL);
  for (const [x, z, w, d] of [[.06, 26.5, .12, 23], [22.94, 26.5, .12, 23], [11.5, 37.94, 23, .12]]) { casca.cx(x, 0, z, w, .5, d, LATAO); casca.cx(x, 5.4, z, w, .1, d, LUZ, { brilho: true }); }
  for (const z of [18, 23.7, 29.3, 35]) for (const x of [.2, 22.8]) { casca.cx(x, 0, z, .4, 7.5, .7, AZUL2); casca.cx(x, 0, z, .6, .7, .9, LATAO); } for (const x of [5.8, 11.5, 17.2]) { casca.cx(x, 0, 37.8, .7, 7.5, .4, AZUL2); casca.cx(x, 0, 37.8, .9, .7, .6, LATAO); }
  // anel de projetores no teto
  for (let i = 0; i < 24; i++) { const a = i / 24 * 2 * PI; casca.cx(R.x + Math.sin(a) * 6.4, 7.1, R.z + Math.cos(a) * 6.4, 1.72, .22, .3, MADE, { ry: a }); casca.cx(R.x + Math.sin(a) * 6.4, 7.02, R.z + Math.cos(a) * 6.4, 1.2, .08, .14, LUZ, { ry: a, brilho: true }); }
  // moldura da porta, dos dois lados
  for (const s of [-1, 1]) { o.cx(p + s * 1.66, 0, 14.5, .3, 3.5, 1.36, LATAO); o.cx(p + s * 1.49, .3, 13.8, .06, 2.9, .06, LUZ, { brilho: true }); } o.cx(p, 3.4, 14.5, 3.62, .3, 1.36, LATAO);
  o.em(R.x, R.z, 0, () => tablado(o), 0);
  // suportes com armas de treino e o painel de escolha
  for (const [x, rot] of [[.62, PI / 2], [22.38, -PI / 2]]) o.em(x, 26.5, rot, () => { armas(o, 0, 0, 'mixed', 3, 0); o.cx(0, 0, 0, 3.3, .1, .56, LATAO); o.col(0, 0, 3.4, .6, { base: 0, topo: 1.6 }); }, 0);
  for (const [x, z, rot] of [[1.5, 36.4, PI * .75], [21.5, 36.4, -PI * .75], [21.5, 16.6, -PI / 4]]) { o.asset('armor-stand', { metal: metal('8FA9C8'), plume: veludo('7088AC'), shield: false }, { x, z, rot, y: 0, esc: 1.15, col: false }); o.colC(x, z, .42, { base: 0, topo: 2 }); }
  for (const [x, z] of [[3, 37], [20, 37]]) { o.asset('bench-seat', { width: 1.8, wood: NOZ() }, { x, z: z + .3, y: 0, col: false }); o.col(x, z + .3, 1.8, .4, { base: 0, topo: .45 }); } palha(o, 1.7, 16.8, PI / 4); o.colC(1.7, 16.8, .45, { base: 0, topo: 1.9 });
  for (const [x, z, rot] of [[8.6, 37.82, PI], [14.4, 37.82, PI], [.12, 21, PI / 2], [.12, 32, PI / 2], [22.88, 21, -PI / 2], [22.88, 32, -PI / 2]]) casca.asset('tapestry', { width: 1.4, height: 2.6, emblem: 'sun', cloth: seda('1E3A66', LUZ, { forca: .25 }), trim: metal('9FD8E8') }, { x, z, rot, y: 2.4, col: false });
  const q = R.painel; o.em(q.x, q.z, PI - .35, () => { o.cx(0, 0, 0, .9, .16, .7, LATAO); o.cx(0, .16, 0, .5, .8, .36, MADE); o.cx(0, .94, 0, 1.1, .12, .7, AZUL2, { rx: .35 }); o.cx(0, 1.05, .02, .9, .03, .5, LUZ, { rx: .35, brilho: true }); o.col(0, 0, .9, .6, { base: 0, topo: 1.2 }); }, 0);
  return [mundo.caixa(-7.55, 14.3, 24.9, 1.4), mundo.caixa(15.55, 14.3, 14.9, 1.4), mundo.caixa(p, 14.3, 3.2, 1.4, { base: 3.4, topo: 9.5 }), mundo.caixa(20.9, 1.3, 4, 25), mundo.caixa(-10, 26.5, 20.2, 23)];
}
function placaDaPorta() {
  const c = document.createElement('canvas'), g = c.getContext('2d'), t = new THREE.CanvasTexture(c); c.width = 512; c.height = 112; t.colorSpace = THREE.SRGBColorSpace;
  const pinta = () => { g.fillStyle = '#12172b'; g.fillRect(0, 0, 512, 112); g.strokeStyle = '#58d0e8'; g.lineWidth = 8; g.strokeRect(6, 6, 500, 100); g.font = "700 62px 'Grenze Gotisch', serif"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#c9f6ff'; g.fillText('Ringue de treino', 256, 54); t.needsUpdate = true; }; pinta(); document.fonts?.load("700 62px 'Grenze Gotisch'").then(pinta, () => {});
  const m = new THREE.Mesh(new THREE.PlaneGeometry(3.2, .7), new THREE.MeshBasicMaterial({ map: t, toneMapped: false })); m.position.set(RINGUE.porta, 4.2, 13.93); m.rotation.y = PI; return m;
}

/** Placa de papel com o ícone da habilidade. */
function placa(id) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#f4e4c4'; g.beginPath(); g.moveTo(64, 122); g.lineTo(44, 96); g.lineTo(14, 96); g.lineTo(14, 10); g.lineTo(114, 10); g.lineTo(114, 96); g.lineTo(84, 96); g.fill();
  g.strokeStyle = '#3d8f7c'; g.lineWidth = 5; g.strokeRect(20, 16, 88, 74); g.font = '52px "Lanternas Icones", serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#2a2018'; g.fillText(HABILIDADES[id].icone, 64, 56);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, fog: false, toneMapped: false })); s.scale.setScalar(.8); return s;
}

/** Cubinhos que voam nas apresentações. */
export class Estilhacos {
  constructor(cena, n = 140) { this.im = new THREE.InstancedMesh(new THREE.BoxGeometry(.07, .07, .07), new THREE.MeshBasicMaterial({ toneMapped: false }), n); this.im.frustumCulled = false; this.l = Array.from({ length: n }, () => ({ v: 0, p: new THREE.Vector3(), d: new THREE.Vector3() })); this.i = 0; this.m = new THREE.Matrix4(); this.c = new THREE.Color(); this.l.forEach((_, i) => this.im.setColorAt(i, this.c)); cena.add(this.im); this.vivo = true; this.atualizar(0); }
  soltar(x, y, z, cor = 0xf0a63a, q = 14, vel = 2.4) { for (let k = 0; k < q; k++) { const i = this.i = (this.i + 1) % this.l.length, o = this.l[i]; o.p.set(x, y, z); o.d.set(Math.random() - .5, Math.random() * .8, Math.random() - .5).multiplyScalar(vel * 1.6); o.v = 1; this.im.setColorAt(i, this.c.set(cor)); } this.im.instanceColor.needsUpdate = true; this.vivo = true; }
  atualizar(dt) { if (!this.vivo) return; this.vivo = false; this.l.forEach((o, i) => { if (o.v > 0) { this.vivo = true; o.v -= dt * 1.3; o.d.y -= 6 * dt; o.p.addScaledVector(o.d, dt); if (o.p.y < .05) { o.p.y = .05; o.d.y *= -.3; } } const e = Math.max(.0001, o.v); this.im.setMatrixAt(i, this.m.makeScale(e, e, e).setPosition(o.p)); }); this.im.instanceMatrix.needsUpdate = true; }
  dispose() { this.im.geometry.dispose(); this.im.material.dispose(); this.im.dispose(); }
}
