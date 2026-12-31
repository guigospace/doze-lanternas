// praca.js — Auréola ao nível do chão, com peças do world-creator nas cores da cidade: chafariz, casas elegantes com aro no telhado, canteiros, bancas, mirante, oficina, avenida e o ateliê.
import { darken, mix } from 'guigo-voxel-engine';
import { material } from '../../core/cenario.js';
import { Obra } from '../distrito/obra.js';
import { veludo, seda, listra, marmore, nobre, folhagem, metal, cortina } from './luxo.js';
const PI = Math.PI, OURO = 'D9A441', LUZ = 'FFC873', ROSA = 'F4A0C8', AGUA = '9FE8E0', PEDRA = 'CDBFE2', LILAS = 'B9A6DC';
/** Aro de luz deitado, com o friso dourado por baixo. r em metros. */
export const aroDeLuz = (o, x, y, z, r, cor = LUZ, tam = .1) => o.vox(`aro${r}${cor}`, (v) => { const R = Math.round(r / tam); for (let i = -R - 1; i <= R; i++) for (let j = -R - 1; j <= R; j++) { const d = Math.hypot(i + .5, j + .5); if (d > R || d <= R - 2.2) continue; const fora = d > R - 1.2; for (const y of [0, 1]) v.set(i, y, j, fora ? cor : 'C9A15A', fora); } }, { x, y, z, tam });
/** Canteiro redondo de mármore com aro aceso na borda, flores e uma planta no meio. */
function canteiro(o, x, z, r, planta) {
  o.em(x, z, 0, () => {
    o.vox('canteiro' + r, (v) => { const R = r * 10; v.cylinder(0, 0, 0, 5, R, (a, y, b) => (Math.hypot(a + .5, b + .5) < R - 2 ? '4A3040' : y === 0 ? darken(PEDRA, .7) : (Math.round(Math.atan2(b, a) * 4) & 1) ? PEDRA : mix(PEDRA, 'FFFFFF', .2))); for (let a = -R - 1; a <= R; a++) for (let b = -R - 1; b <= R; b++) { const d = Math.hypot(a + .5, b + .5); if (d <= R && d > R - 1.3) v.set(a, 4, b, LUZ, true); } });
    for (let i = 0; i < (r > .8 ? 4 : 3); i++) { const a = i / (r > .8 ? 4 : 3) * 2 * PI + x; o.asset('flowers', { kind: ['tulip', 'lavender', 'rose'][i % 3], count: 7, seed: 1 + i % 2 }, { x: Math.cos(a) * r * .55, z: Math.sin(a) * r * .55, y: .45, esc: .75, col: false }); }
    planta(); o.colC(0, 0, r, { base: 0, topo: 3 });
  }, 0);
}
const cerejeira = (o, y, h, sem, cor = 'E98BC0') => o.asset('tree', { species: 'cherry', height: h, leaves: folhagem(cor, 'FFE0F0'), seed: sem }, { y, col: false, f: 2, rot: sem * 2 });
const cipreste = (o, x, z, h, cor = '5A4A9A', y = 0) => o.asset('tree', { species: 'cypress', height: h, leaves: folhagem(cor), seed: 1 + (Math.abs(Math.round(x + z)) % 2) }, { x, y, z, col: false, f: 2 });
/** Casa elegante de frente para o centro da praça; o aro flutua no telhado, preso por hastes. */
function casa(o, g, { w = 6, d = 6, andares = 2, frente = 'eaves', loja = true, cor, teto, sem = 1, r = 15.9, aro = LUZ, solta = false }) {
  const a = g * PI / 180, R = r + d / 2; o.em(Math.cos(a) * R, Math.sin(a) * R, -a - PI / 2, () => {
    if (solta) o.asset('house', { style: 'elegant', width: w, depth: d, floors: andares, shape: 'box', roof: 'hip', door: 'closed', lit: 1, seed: sem, wallTexture: '#' + cor, roofTexture: material('telha', teto) }, { y: 0, col: false });   // janelas nos quatro lados: é vista por trás
    else o.asset('townhouse', { style: 'elegant', ground: loja ? 'shop' : 'home', front: frente, width: w, depth: d, floors: andares, door: 'closed', lit: 1, seed: sem, wallTexture: '#' + cor, roofTexture: material('telha', teto) }, { y: 0, col: false });
    const h = 3.4 + andares * 3.15 + (frente === 'eaves' ? .5 : 1.4); for (const s of [-1, 1]) o.cx(s * w * .22, h - 2, 0, .12, 3.05, .12, OURO); aroDeLuz(o, 0, h + 1, 0, Math.round(w * 3.2) / 10, aro);
  }, 0);
}
const leao = (o, x, z, rot, esc = 1) => { o.asset('statue', { style: 'lion', stone: metal('E0A840'), pedestal: .7 }, { x, z, y: 0, rot, esc, col: false }); o.colC(x, z, .8 * esc, { base: 0, topo: 2 }); };
const banco = (o, x, z, rot, w = 1.6) => { o.asset('bench', { style: 'stone', width: w }, { x, z, y: 0, rot, col: false }); o.col(x, z, w, .5, { base: 0, topo: .5, rot }); };
const estandarte = (o, x, z, rot, cor, h = 4) => { o.asset('banner', { emblem: 'sun', style: 'pole', color: veludo(cor), emblemColor: metal('FFD36A'), height: h }, { x, z, y: 0, rot, col: false }); o.colC(x, z, .16, { base: 0, topo: 3 }); };
const banca = (o, x, z, rot, bens, a, b = 'F4E4C4') => { o.asset('market-stall', { goods: bens, awning: listra(a, b, 4) }, { x, z, y: 0, rot, col: false, f: 2 }); o.em(x, z, rot, () => { o.col(0, .1, 2.7, 1.9, { base: 0, topo: 2 }); aroDeLuz(o, 0, 2.75, 0, .7, ROSA); o.cx(0, 2.3, 0, .06, .5, .06, OURO); }, 0); };
export function montarPraca(cena, mundo) {
  const o = new Obra(cena, mundo, { bloco: 0 }), C = new Obra(cena, mundo, { bloco: 0 });   // C: casas, que não fazem sombra (ficam no fundo, e a sombra cairia para fora da praça)
  // ---- chafariz: três bacias de mármore e os aros de luz em volta do mastro ----
  o.asset('fountain', { style: 'tiered', radius: 2.5, stone: marmore(LILAS, 'E8DFF4') }, { y: 0, col: false }); o.colC(0, 0, 2.6, { base: 0, topo: 1.6 });
  o.cx(0, 3.2, 0, .24, 2.6, .24, OURO); for (const [y, r, c] of [[3.95, 1.5, LUZ], [4.75, 1, ROSA], [5.45, .6, AGUA]]) { aroDeLuz(o, 0, y, 0, r, c); for (const k of [0, PI / 2]) o.cx(0, y + .02, 0, r * 2 - .3, .06, .06, OURO, { ry: k }); }
  o.vox('globo', (v) => v.ellipsoid(0, 4, 0, 4, 4, 4, 'FFF2C0', true), { y: 5.75 });
  // ---- casas em volta, sempre com a frente para o chafariz ----
  casa(C, 270, { w: 7, d: 6, andares: 2, frente: 'gable', cor: 'A85A96', teto: '6A3A8A', sem: 1, aro: ROSA });
  casa(C, 244.4, { andares: 3, frente: 'stepped', cor: '8E62B4', teto: 'C9963A', sem: 2 }); casa(C, 295.6, { andares: 3, frente: 'gable', cor: '6E62C0', teto: 'B8406E', sem: 3, aro: AGUA });
  casa(C, 220.4, { andares: 2, frente: 'eaves', cor: 'D89A68', teto: '5A4A9A', sem: 4, loja: false, aro: ROSA }); casa(C, 319.6, { andares: 2, frente: 'stepped', cor: 'B8587E', teto: '3F7F8A', sem: 5 });
  casa(C, 34, { andares: 2, frente: 'gable', cor: '7C6CC4', teto: 'B8406E', r: 16.6, solta: true, sem: 2, aro: AGUA }); casa(C, 146, { andares: 2, frente: 'eaves', cor: 'B8609A', teto: '5A4A9A', r: 16.6, solta: true, sem: 3 });
  // ---- canteiros com cerejeira, bancos, topiarias e bancas ----
  for (const [x, z, s] of [[9.6, -8.9, 1], [-9.6, -8.9, 2], [10.6, 9.4, 2], [-11.2, 9.8, 1]]) canteiro(o, x, z, 1.1, () => cerejeira(o, .45, 5, s));
  for (const g of [257.2, 282.8]) { const a = g * PI / 180; banco(o, Math.cos(a) * 13.9, Math.sin(a) * 13.9, -a - PI / 2); }
  for (const [g, r] of [[232.3, 14.2], [307.7, 14.2], [251, 14.4], [289, 14.4]]) { const a = g * PI / 180, x = Math.cos(a) * r, z = Math.sin(a) * r; canteiro(o, x, z, .6, () => o.asset('bush', { style: r > 14.3 ? 'topiary-cone' : 'topiary', size: 1 }, { y: .4, col: false })); }
  // ---- entrada da avenida, atrás das arquibancadas e frente do teatro ----
  for (const s of [-1, 1]) {
    leao(o, s * 8.6, 14.9, PI, .95); estandarte(o, s * 11, 17.2, PI, s > 0 ? 'C23A5E' : '6A3FA8', 4.2);
    for (let i = 0; i < 6; i++) cipreste(o, s * 12.6, 17.8 + i * 3.1, 5 + i % 2, i % 2 ? 'A8559A' : '5A4A9A'); o.asset('hedge', { length: 16, height: .9, style: 'clipped' }, { x: s * 12, z: 25.5, y: 0, rot: PI / 2, col: false, f: 2 });
    banca(o, s * 9.6, 36.6, -s * PI / 2, s > 0 ? 'cloth' : 'pottery', s > 0 ? '7B4FD0' : 'E9517A');
    o.asset('statue', { style: 'sage', stone: marmore('E8E0EC'), pedestal: 1.1 }, { x: s * 5.2, z: 40.3, y: 0, rot: PI, col: false }); o.colC(s * 5.2, 40.3, .8, { base: 0, topo: 3 });
    for (const x of [7.6, 11]) o.asset('broken-column', { whole: true, height: 7, radius: .45, stone: marmore('E8D9F0') }, { x: s * x, z: 41.2, y: 0, col: false }); o.col(s * 9.3, 41.3, 5, .9, { base: 0, topo: 7 }); o.cx(s * 9.3, 6.95, 41.2, 5, .5, 1.2, 'C9A15A'); o.asset('tapestry', { width: 2, height: 3.6, emblem: 'sun', cloth: '#A82F4E', trim: '#' + OURO }, { x: s * 9.3, z: 41.72, y: 2.6, rot: PI, col: false });
    o.asset('candle', { style: 'floor-stand' }, { x: s * 2.7, z: 41.2, y: 0, esc: 1.2, col: false }); o.colC(s * 2.7, 41.2, .25, { base: 0, topo: 1.8 });
  }
  o.asset('rug', { width: 2.4, depth: 7.6, style: 'bordered', color: '#C23A28', border: '#' + OURO }, { z: 37.5, y: 0, esc: [1, .3, 1], col: false });
  // ---- mirante: bancos, vasos e a esfera dourada com seus aros ----
  for (const x of [16.6, 22.2]) banco(o, x, 3.75, PI); banco(o, 16.6, -3.85, 0);
  for (const [x, z] of [[13.3, 3.8], [13.3, -3.9], [25.7, 3.8], [25.7, -3.8]]) canteiro(o, x, z, .5, () => o.asset('bush', { style: 'topiary', size: .9 }, { y: .4, col: false }));
  o.em(19.4, 1.2, 0, () => { o.vox('base-esfera', (v) => { v.cylinder(0, 0, 0, 2, 9, 'CDBFE2'); v.cylinder(0, 0, 2, 9, 5, 'B9A6DC'); v.cylinder(0, 0, 9, 10, 7, 'C9A15A'); }); o.asset('globe', { radius: .6, wood: metal(OURO) }, { y: .75, esc: .9, rot: .6, col: false }); aroDeLuz(o, 0, 2.95, 0, .6, LUZ); o.cx(0, 2.6, 0, .06, .4, .06, OURO); o.cx(0, 2.97, 0, 1, .06, .06, OURO); o.colC(0, 0, .95, { base: 0, topo: 2.4 }); }, 0);
  // ---- oficina dos Arquitetos: bancadas, mapas, estantes e o quadro de projetos no fundo ----
  const MD = nobre('7A5A44'), T = '2F6672';
  for (const z of [-2.4, 2.4]) { o.asset('workbench', { width: 1.8, wood: MD }, { x: -26, z, y: 0, rot: PI / 2, col: false }); o.col(-26.1, z, .9, 1.9, { base: 0, topo: 1.9 }); }
  o.asset('bookshelf', { width: 1.6, height: 2, wood: MD }, { x: -21.6, z: -3.35, y: 0, col: false }); o.col(-21.6, -3.4, 1.7, .5, { base: 0, topo: 2 }); o.asset('shelf', { content: 'tools', width: 1.4, wood: MD }, { x: -24, z: 3.35, y: 0, rot: PI, col: false }); o.col(-24, 3.4, 1.5, .6, { base: 0, topo: 1.8 });
  o.em(-17.4, 2.95, PI, () => { o.asset('table', { width: 1.9, depth: .8, style: 'noble', wood: MD }, { y: 0, col: false }); o.asset('table-setting', { width: 1.6, depth: .6, style: 'maps' }, { y: .75, col: false }); o.col(0, 0, 1.9, .8, { base: 0, topo: .9 }); }, 0); o.asset('globe', { wood: MD }, { x: -15.6, z: 3, y: 0, col: false }); o.colC(-15.6, 3, .35, { base: 0, topo: 1.2 });
  for (const [z, c] of [[-1.05, 'castle'], [1.05, 'landscape']]) o.asset('painting', { width: 1.6, height: 1.2, scene: c, frame: metal(OURO) }, { x: -26.52, z, y: 2.1, rot: PI / 2, col: false });
  o.asset('rug', { width: 4.4, depth: 4.4, style: 'round', color: veludo(T), border: veludo(OURO) }, { x: -23, z: 0, y: 0, esc: [1, .3, 1], col: false });
  for (const [id, p, x, z, e] of [['tree', { species: 'pine', height: 6 }, -22.3, -.5, .075], ['tree', { species: 'oak', height: 5 }, -23.5, .6, .07], ['rock', { style: 'spire', size: 4 }, -23.6, -.5, .11], ['house', { style: 'elegant', floors: 1, width: 5, depth: 5, shape: 'box', door: 'closed', lit: 1 }, -22.5, .55, .055]]) o.asset(id, p, { x, z, y: .9, esc: e, f: 2, col: false });   // miniaturas da maquete
  o.finalizar(); C.finalizar(false); return o;
}
/** Estúdio da estilista, fora do mapa: parede de seda, espelhos, tear, manequins e o tablado redondo. */
export function montarAtelie(cena, S) {
  const g = new Obra(cena, null, { bloco: 0, tam: .05 });
  g.em(S.x, S.z, 0, (o) => {
    o.vox('atelie-sala', (v) => {
      v.box(-150, -1, -36, 150, 0, 60, (x, y, z) => ((x >> 3) + (z >> 3)) % 2 ? '7A2F52' : '8A3A5E');
      v.box(-150, 0, -36, 150, 84, -34, (x, y) => (y < 16 ? (y === 15 || y === 0 ? 'C9A15A' : (x + 240) % 20 < 2 ? '5E2A4A' : '6E3355') : y > 79 ? 'C9A15A' : (x + 240) % 12 === (Math.floor(y / 6) % 2 ? 0 : 6) && y % 6 === 2 ? 'C98A6A' : (x + 240) % 12 < 6 ? '5A2850' : '4E2146'));
      v.cylinder(0, 0, 0, 3, 13, (x, y, z) => (Math.hypot(x, z) > 11.4 ? 'FFE08A' : 'F4E4C4'));
    }, { tam: .05, origem: 'none' });
    o.asset('rug', { width: 3.2, depth: 3.2, style: 'round', color: veludo('5A3A8A'), border: veludo(OURO) }, { y: 0, esc: [1, .3, 1], col: false });
    for (const s of [-1, 1]) { o.asset('mirror', { style: 'standing', frame: metal(OURO) }, { x: s * 1.05, z: -1.35, y: 0, esc: 1.25, rot: -s * .2, col: false }); cortina(o, s * 2.2, -1.7, 0, 'A83A6E', { larg: 1.7, y0: 0, y1: 2.8, aba: .38 }); }
    o.asset('dresser', { width: 1, height: .8, wood: nobre('7A4528') }, { x: 0, z: -1.45, y: 0, col: false }); o.asset('candle', { style: 'trio' }, { x: -.3, z: -1.45, y: .8, col: false }); o.asset('plant-pot', { plant: 'flowers', height: .5, pot: marmore('E8E0EC') }, { x: .25, z: -1.45, y: .8, col: false });
    o.asset('loom', { cloth: seda('E9517A', 'FFE08A') }, { x: -2.6, z: -.7, y: 0, rot: .5, col: false }); o.asset('wardrobe', { noble: true, height: 2.3, width: 1.3, wood: nobre('7A4528') }, { x: 3.6, z: -1.35, y: 0, col: false }); o.asset('armchair', { cloth: seda('2F8F88', 'F4E4C4') }, { x: 3.4, z: .2, y: 0, rot: -.9, col: false });
    for (const s of [-1, 1]) o.vox('arara' + s, (v) => {   // arara de roupas
      v.box(-12, 0, -1, -11, 40, 0, 'C9A15A'); v.box(11, 0, -1, 12, 40, 0, 'C9A15A'); v.box(-13, 40, -1, 13, 41, 0, 'FFE08A'); for (const x of [-12, 11]) v.box(x, 0, -5, x + 1, 1, 4, 'C9A15A');
      ['E9517A', '2FB7A8', 'F0A63A', '9FE8E0', 'D8432B', '7B4FD0'].forEach((c, i) => { const x = -10 + i * 3.4 | 0, b = 12 + (i * 5) % 8; v.box(x, b, -4, x + 2, 36, 3, (a, y, z) => (y === b ? 'FFE08A' : (z + y) % 7 === 0 ? darken(c, .8) : c)); v.box(x, 36, -2, x + 2, 39, 1, 'C9A15A'); });
    }, { x: s * 2.05, z: -.75, rot: -s * .35, tam: .05 });
    for (const x of [-1.5, 1.7]) o.asset('chandelier', { style: 'crystal', radius: .45, chain: .3 }, { x, z: -.7, y: 2.35, col: false });
  }, S.y);
  g.finalizar(); return g;
}
