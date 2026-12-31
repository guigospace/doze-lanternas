// moradia.js — como se mora em cada distrito no epílogo: a casa, o terreno, a cerca, a horta, o canto do ofício e a vizinhança, montados com o guigo-voxel-world-creator.
import { mix, hash, noise, mesh } from 'guigo-voxel-engine';
import { material, voxels } from '../../core/cenario.js';
import * as P from '../distrito/pecas.js';
import { arredores } from '../distrito/arredores.js';
export const CHAO = { deserto: 'D8B27A', porto: '6A6A70', montanha: '7E8A72', ilhas: 'E8D09A', cidade: '8A7A80', pantano: '5B6B3A', jardim: '7FA65A', cidadealta: '9A6A50', terracos: '8FA04A', estepe: 'B0A062', gelo: 'E4EEF4', caverna: '4B4468' };
export const AGUA = ['ilhas', 'porto', 'pantano'];
const M = material, casa = (style, parede, teto, mais) => ({ style, roof: teto ? 'gable' : 'flat', parede, teto, ...mais }), tufo = (style, n, height = .4) => ['grass-tuft', { style, height }, n], flor = (kind, n) => ['flowers', { kind, count: 6 }, n];
/**
 * Cada bioma: casa (paredes e telhado), cerca, árvores (espécie, altura), verde miúdo, horta, ofício (na origem, num canto de 1,7 × 3,8 m) e o que se vê em volta.
 * vizinha: uma ou duas construções que se repetem ao longe; fundo: [gerador, parâmetros] que alternam com as árvores.
 */
const JEITO = {
  deserto: { casa: casa('adobe', ['reboco', 'E8C894'], null), vizinha: [casa('adobe', ['reboco', 'DDB684'], null), casa('adobe', ['reboco', 'EBD3A8'], null, { floors: 2 })], cerca: 'wattle', arvore: ['palm', 5], fundo: [['cactus', { height: 3.4 }], ['rock', { size: 3, style: 'sandstone' }]], verde: [tufo('dry', 40), ['cactus', { style: 'barrel', height: .5 }, 5]], horta: 'pumpkin',
    oficio(o) { o.asset('shelf', { content: 'pottery', height: 1.6 }, { x: .3, z: -1, rot: -Math.PI / 2, col: false }); o.asset('barrel', { contents: 'pottery' }, { z: .4, col: false }); o.asset('crate', { contents: 'pottery', size: .8 }, { z: 1.4, x: .1, rot: .2, col: false }); } },
  porto: { casa: casa('brick', ['tijolo', 'A06A58'], ['telha', '4A525C']), vizinha: [casa('brick', ['tijolo', '8E6256'], ['telha', '5A3A30'], { floors: 2 }), casa('brick', ['tijolo', 'A98A78'], ['telha', '4A525C'])], cerca: 'iron', arvore: ['autumn', 5], fundo: [['log-pile', { planks: true }], ['crate', { size: 1.4 }]], verde: [tufo('dark', 26, .3)], horta: 'cabbage',
    oficio(o) { o.asset('anvil', {}, { z: -1.2, rot: -1.2, col: false }); o.asset('boat', { style: 'rowboat', length: 2.6, upturned: true }, { z: .7, col: false }); } },
  montanha: { casa: casa('stone', null, ['telha', 'C8553D']), vizinha: [casa('stone', null, ['telha', 'A8432E']), casa('timber', ['reboco', 'B8AE9C'], ['telha', '6E7F9E'])], cerca: 'log', arvore: ['pine', 6], fundo: [['tree', { species: 'pine', height: 8 }], ['rock', { size: 3.2, style: 'mossy' }]], verde: [tufo('green', 60), flor('bluebell', 10)], horta: 'cabbage',
    oficio(o) { o.asset('target', { style: 'archery', arrows: 4 }, { z: -.9, rot: -.5, col: false }); o.asset('woodpile', { width: 1.7, roof: true }, { x: .3, z: 1, rot: -Math.PI / 2, col: false }); } },
  ilhas: { casa: casa('plaster', ['reboco', 'F0E2C0'], ['palha', 'C9A45A']), vizinha: [casa('plaster', ['reboco', '9CCAC8'], ['palha', 'C9A45A']), casa('plaster', ['reboco', 'F0BCA4'], ['palha', 'B8924A'])], cerca: 'wood', arvore: ['palm', 6], fundo: [['tree', { species: 'palm', height: 5 }], ['tree', { species: 'palm', height: 7 }]], verde: [tufo('dry', 34), flor('mixed', 6), ['coral', { height: .5 }, 5]], horta: 'cabbage',
    oficio(o) { o.asset('boat', { style: 'rowboat', length: 3.4, paint: M('tabua', '2E8C9A'), upturned: true }, { z: .2, col: false }); } },
  cidade: { casa: casa('elegant', ['reboco', 'D9C9A3'], ['telha', '5B4A78']), vizinha: [casa('timber', ['reboco', 'CDBB92'], ['telha', '493A63'], { floors: 2 }), casa('elegant', ['reboco', 'B9A6B8'], ['telha', '5B4A78'], { floors: 2 })], cerca: 'iron', arvore: ['oak', 5], fundo: [['tree', { species: 'cypress', height: 7 }], ['lamp-post', { style: 'iron', height: 3.4 }]], verde: [tufo('green', 22, .3)], horta: 'carrot',
    oficio(o) { o.asset('workbench', { width: 1.5 }, { x: .2, z: -.8, rot: -Math.PI / 2, col: false }); o.asset('clock', {}, { x: .3, z: 1, rot: -Math.PI / 2, col: false }); } },
  pantano: { casa: casa('log', null, ['palha', '7A7440']), vizinha: [casa('log', null, ['palha', '7A6246']), casa('timber', ['reboco', 'A09A70'], ['palha', '6A6A3C'])], cerca: 'wattle', arvore: ['willow', 6], fundo: [['tree', { species: 'willow', height: 7 }], ['reeds', { height: 2, width: 1.6 }]], verde: [tufo('dark', 70, .5), ['fern', { size: .8 }, 14], ['reeds', { height: 1.2 }, 12]], horta: 'cabbage',
    oficio(o) { o.asset('drying-rack', { hanging: 'fish', width: 2.6 }, { x: 0, z: -.4, rot: -Math.PI / 2, col: false }); o.asset('barrel', { contents: 'fish' }, { x: .2, z: 1.5, col: false }); } },
  jardim: { casa: casa('timber', ['reboco', 'F3EFD9'], ['telha', 'B8606E']), vizinha: [casa('timber', ['reboco', 'F0DCE0'], ['telha', '7E9A62']), casa('plaster', ['reboco', 'F3EFD9'], ['telha', 'A8605A'])], cerca: 'picket', arvore: ['cherry', 5], fundo: [['tree', { species: 'cherry', height: 6 }], ['hedge', { style: 'flowering', length: 4 }]], verde: [tufo('lush', 60), flor('mixed', 20), flor('lavender', 14), ['bush', { style: 'flowering', size: .9 }, 5]], horta: 'carrot',
    oficio(o) { o.asset('drying-rack', { hanging: 'herbs', width: 2 }, { z: -.7, rot: -Math.PI / 2, col: false }); o.asset('beehive', {}, { x: .1, z: 1.3, rot: -1, col: false }); } },
  cidadealta: { casa: casa('timber', ['reboco', 'F0DEC0'], ['telha', 'B8405E']), vizinha: [casa('timber', ['reboco', 'F2D8A7'], ['telha', '3E5C8A'], { floors: 3 }), casa('plaster', ['reboco', 'E8C8B0'], ['telha', 'B8405E'], { floors: 2 })], cerca: 'picket', arvore: ['autumn', 5], fundo: [['tree', { species: 'cypress', height: 7 }], ['lamp-post', { style: 'wood', height: 3 }]], verde: [tufo('dry', 30), flor('poppy', 10)], horta: 'carrot',
    oficio(o) { o.asset('loom', { cloth: M('pano', 'B8405E') }, { z: -.8, rot: -Math.PI / 2, col: false }); o.asset('barrel', { contents: 'cloth' }, { z: .6, col: false }); o.asset('crate', { contents: 'cloth', size: .8 }, { x: .1, z: 1.5, rot: .2, col: false }); } },
  terracos: { casa: casa('plaster', ['reboco', 'F0E0BC'], ['palha', 'D9A83A']), vizinha: [casa('timber', ['reboco', 'F0E0BC'], ['palha', 'C99A3A']), casa('stone', null, ['palha', 'B9863A'])], cerca: 'wood', arvore: ['oak', 6], fundo: [['crop-field', { width: 7, depth: 6, crop: 'wheat' }], ['haystack', { size: 2.6 }]], verde: [tufo('wheat', 50, .5), tufo('green', 30), flor('sunflower', 6)], horta: 'wheat',
    oficio(o) { for (const [z, k] of [[-1.3, 1], [-.4, 2]]) o.asset('beehive', { seed: k }, { x: .2, z, rot: -Math.PI / 2, col: false }); o.asset('sack', { count: 3 }, { z: .7, col: false }); o.asset('barrel', { contents: 'grain' }, { x: .1, z: 1.6, col: false }); } },
  estepe: { casa: casa('timber', ['reboco', 'E8D9A8'], ['tabua', '7E5636']), vizinha: [casa('timber', ['reboco', 'DCC890'], ['tabua', '8A5A34']), ['tent', { style: 'bell', width: 5, cloth: ['pano', 'E8D9A8'], trim: ['pano', '4F7A5B'] }]], cerca: 'log', arvore: ['acacia', 5], fundo: [['tree', { species: 'acacia', height: 6 }], ['haystack', { style: 'round', size: 2 }]], verde: [tufo('dry', 90, .55), tufo('wheat', 20, .5)], horta: 'corn',
    oficio(o) { o.asset('hay-bale', { stack: 3 }, { x: .1, z: -1, rot: Math.PI / 2, col: false }); o.asset('feed-trough', { width: 1.6 }, { z: 1, rot: -Math.PI / 2, col: false }); } },
  gelo: { casa: casa('log', null, ['reboco', 'EAF1F6']), vizinha: [casa('nordic', null, ['reboco', 'E4EDF4']), casa('log', null, ['reboco', 'EAF1F6'])], cerca: 'log', neve: true, arvore: ['pine', 6], fundo: [['tree', { species: 'pine', height: 7, snow: true }], ['ice-spikes', { height: 2.6 }]], verde: [tufo('snowy', 30), ['rock', { size: .7, style: 'snowy' }, 8]], horta: null,
    oficio(o) { o.asset('woodpile', { width: 2, roof: true }, { x: .2, z: -.8, rot: -Math.PI / 2, col: false }); for (const [x, y, z] of [[0, 0, .85], [.05, 0, 1.6], [0, .56, 1.2]]) o.cx(x, y, z, .8, .56, .7, y ? 'CFE6F4' : 'A8D0E8'); } },
  caverna: { casa: casa('stone', ['tijolo', '5E5480'], ['telha', '6A5C98']), vizinha: [casa('stone', ['tijolo', '54497A'], ['telha', '4B7F80']), casa('stone', ['tijolo', '5E5480'], ['telha', '6A5C98'])], cerca: 'stone', arvore: null, fundo: [['mushroom', { height: 5, count: 4, style: 'glowing' }], ['rock', { size: 4, style: 'spire', stone: ['tijolo', '4B4170'] }]], verde: [['mushroom', { height: .4, count: 6, style: 'glowing' }, 18], ['rock', { size: .6, style: 'dark' }, 12]], horta: 'fungo',
    oficio(o) { o.asset('minecart', { ore: 'crystal' }, { z: -1, col: false }); o.asset('mushroom', { height: .9, count: 4, style: 'glowing', seed: 2 }, { z: .5, col: false }); o.asset('crystal-cluster', { height: .8, count: 5, color: 'green' }, { z: 1.5, col: false }); } },
};
export const jeito = (d) => JEITO[d.bioma];
const cor = (v) => (Array.isArray(v) ? M(...v) : v), PAREDE = 2.2;
const ficha = (c, sem, lit) => ({ width: 5.4, depth: 5, floors: c.floors ?? 1, shape: 'box', roof: c.roof, style: c.style, ...(c.parede ? { wallTexture: cor(c.parede) } : {}), ...(c.teto ? { roofTexture: cor(c.teto) } : {}), door: 'closed', lit, seed: sem });
/** Medidas da frente: parede em z = frente, vão da porta de `larg` × `alto` a `piso` do chão (a folha do pacote fica no fundo do vão, em z = fundo). */
export const PORTA = { frente: PAREDE, fundo: PAREDE - .1, piso: .2, larg: 1.2, alto: 2.1 };
/** A casa da cena, com a frente em z = 2,2 e o degrau até 2,8. acesa: 0 a 1, janelas com luz. */
export function moradia(ob, d, { acesa = .7, sem = 1 } = {}) { ob.asset('house', ficha(jeito(d).casa, sem, acesa && d.bioma === 'caverna' ? 1 : acesa), { y: 0, z: PAREDE - 1.9, col: false }); ob.col(0, -.3, 5.6, 5.2, { base: -2, topo: 6 }); return ob; }
/** Só as janelas da mesma casa, todas com luz: um tico maiores, cobrem as apagadas quando aparecem. */
export function janelasAcesas(d, { sem = 1 } = {}) { const q = voxels('house', ficha(jeito(d).casa, sem, 1), { so: ['windows'] }), m = mesh(q.v, { size: q.s, origin: 'none' }); m.scale.setScalar(1.003); m.position.set(0, 0, PAREDE - 1.9); m.castShadow = false; return m; }
/** Árvore do lugar; na caverna, cogumelo gigante. */
export function verde(ob, d, x, z, { k = 1, f = 1, col = true, alto = null } = {}) {
  const j = jeito(d); if (!j.arvore) { ob.asset('mushroom', { height: (alto ?? 4) - 1, count: 3, style: 'glowing', seed: 1 + k % 2 }, { x, z, rot: k, f, col: col ? .5 : false }); return; }
  ob.asset('tree', { species: j.arvore[0], height: alto ?? j.arvore[1] + k % 2, snow: !!j.neve, seed: 1 + k % 2 }, { x, z, rot: k * 1.7, f, col: col ? .3 : false });
}
/** Terreno em volta da casa, com a trilha até a porta e, nos distritos de água, a margem atrás. sombra: quanto a cor puxa para a noite. */
export function terreno(ob, d, { mar = false, sombra = .04 } = {}) {
  const base = CHAO[d.bioma], nev = d.bioma === 'gelo', trilha = mix(base, 'C9B48A', nev ? .2 : .5), longe = mix(base, '2A2430', sombra + .04), beira = (x) => -8 - Math.sin(x * .4) * 1.2;
  const lote = (x, z, t) => { const m = mar && z < beira(x), r = Math.abs(x - Math.sin(z * .3) * .5) < 1.15 && z > 2, n = noise(x + 90, 0, z + 90, 5, 2); ob.cx(x, (m ? -.6 : -.3) - hash(Math.round(x * 4), 3, Math.round(z * 4), 1) * .025, z, t, .3, t, m ? mix('3F7F96', '2C5C78', hash(x, 1, z, 2) * .6) : mix(mix(r ? trilha : base, 'FFF4D8', n * .1), '2A2430', sombra + n * .06 + hash(x, 1, z, 2) * .06)); };
  for (let x = -27; x < 27; x += 1.5) for (let z = -24; z < 24; z += 1.5) { if (Math.abs(x + .75) < 9 && z >= -4.6 && z < 13.4) { for (const a of [.375, 1.125]) for (const b of [.375, 1.125]) lote(x + a, z + b, .75); } else lote(x + .75, z + .75, 1.5); }
  // até o horizonte
  if (mar) { ob.cx(0, -.9, -256, 900, .5, 464, '2C5C78'); ob.cx(0, -.86, 40, 240, .5, 112, longe); for (const s of [-1, 1]) ob.cx(s * 73.5, -.86, -16, 93, .5, 16, longe); } else ob.cx(0, -.86, 0, 240, .5, 240, longe);
}
/** Serras, mata e céu em volta da casa. op: neblina e ceu de arredores(). */
export function horizonte(cena, d, luz, op = {}) {
  const base = CHAO[d.bioma], mar = AGUA.includes(d.bioma);
  return arredores(cena, d, luz, { f: mar ? (x, z) => (z < -24 ? -8 : -.5) : () => -.5, cor: (x, z) => mix(base, '2A2430', .06 + noise(x + 90, 0, z + 90, 14, 2) * .1), lado: () => mix(base, '2A2430', .3), agua: mar ? -1.2 : null, onde: mar ? (x, z) => (z > -30 ? 1 : Math.max(0, Math.min(1, (Math.max(Math.abs(x), -z) - 190) / 90))) : null, de: 60, dentro: 44, ...op });
}
/** Vizinhança: casas, árvores e o que o distrito tem de seu, fora do quintal. postos: [x, z, k]; os de k ímpar são casas. */
export function vizinhanca(ob, d, postos, { acesa = .4, lado = 1, sem = 0 } = {}) {
  const j = jeito(d), luz = d.bioma === 'caverna' ? 1 : acesa; for (const [x, z, k] of postos) {
    if (AGUA.includes(d.bioma) && z < -7) continue;
    if (k % 2) { const v = j.vizinha[(k >> 1) % j.vizinha.length], giro = Math.atan2(-x, 4 - z); if (Array.isArray(v)) ob.asset(v[0], Object.fromEntries(Object.entries(v[1]).map(([a, b]) => [a, cor(b)])), { x: x * lado, z, rot: giro * lado, col: false, f: 2 }); else ob.asset('house', ficha(v, 1 + (sem + k) % 3, luz), { x: x * lado, z, rot: giro * lado, col: false, f: 2, oco: true }); }   /* oco: sem isso a redução escurece porta e vidro */
    else { const [id, p] = j.fundo[(k >> 1) % j.fundo.length]; ob.asset(id, { ...Object.fromEntries(Object.entries(p).map(([a, b]) => [a, cor(b)])), seed: 1 + (k >> 2) % 2 }, { x: x * lado, z, rot: k * 1.3, col: false, f: id === 'crop-field' ? 1 : 2 }); }
  }
}
/** Capim, flor e pedra miúda, sem invadir trilha nem lugar de gente. livre(x, z) diz onde pode. */
export function miudezas(ob, d, livre, sem = 1) { const mar = AGUA.includes(d.bioma); P.relva(ob, jeito(d).verde, (x, z) => (!mar || z > -6) && !(Math.abs(x) < 1.7 && z > 2) && livre(x, z), { raio: 21, sem }); }
