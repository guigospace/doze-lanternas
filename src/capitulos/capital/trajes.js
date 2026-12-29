// trajes.js — trajes de gala: cada distrito tem um motivo do próprio ofício, montado de três jeitos na cabeça e três nas costas.
// Uso em outros capítulos: import { configDeGala } from '../capital/trajes.js'; new Jogador(jogo, { config: configDeGala(jogo.estado) }).
import { registerPart } from 'guigo-voxel-character-creator';
import { mix, darken } from 'guigo-voxel-engine';
import { distrito } from '../../dados/distritos.js';
const R = Math.round;
/** m(V, x, y, z, h, lado, [a, b, c]) desenha o motivo com h voxels de altura; lado −1..1 inclina para fora. */
const MOTIVOS = {
  1: { nome: 'lascas de vidro', m(V, x, y, z, h, l, [a, b, c]) { for (let i = -2; i <= 2; i++) V.line(x + i, y, z, x + i * 2 + l * h * .35, y + h * (1 - Math.abs(i) * .17), z - 1, 1, .4, (_, j) => mix(a, j > y + h * .6 ? c : b, .75), i % 2 === 0); } },
  2: { nome: 'costelas de navio', m(V, x, y, z, h, l, [a, b, c]) { const s = l || 1; for (const k of l ? [s] : [-1, 1]) for (let i = 0; i < 2; i++) V.curve([[x + k * i * 3, y, z], [x + k * (h * .42 + i), y + h * .45, z - i], [x + k * (h * .1 + i * 2), y + h, z - 1]], 1.3, .8, (q, j) => (j % 4 === 0 ? c : i ? b : a)); } },
  3: { nome: 'leque de penas', m(V, x, y, z, h, l, [a, b, c]) { for (let i = -3; i <= 3; i++) { const t = i * .27 + l * .5, k = h * (1 - Math.abs(i) * .05); V.line(x, y, z, x + Math.sin(t) * k, y + Math.cos(t) * k, z - 1, .7, 1.3, (q, j) => (Math.floor(Math.hypot(q - x, j - y)) % 5 < 2 ? b : i % 2 ? a : c)); } } },
  4: { nome: 'galhos de coral', m(V, x, y, z, h, l, [a, b, c]) { const g = (q, w, t, k, n) => { const X = q + Math.sin(t) * k, Y = w + Math.cos(t) * k; V.line(q, w, z, X, Y, z - 1, 1, .7, n % 2 ? b : mix(b, a, .4)); if (n > 0) { g(X, Y, t - .5, k * .62, n - 1); g(X, Y, t + .5, k * .62, n - 1); } else V.box(R(X), R(Y), z - 1, R(X) + 1, R(Y) + 1, z + 1, c, true); }; g(x, y, l * .45, h * .45, 2); } },
  5: { nome: 'rodas dentadas', m(V, x, y, z, h, l, [a, b, c]) { const q = h * .42, X = x + l * 2, Y = y + q + 1; for (let i = -20; i <= 20; i++) for (let j = -20; j <= 20; j++) { const d = Math.hypot(i, j), t = Math.atan2(j, i), dente = Math.sin(t * 9) > 0; if (d < q + (dente ? 1 : -.6) && (d > q * .62 || Math.abs(i) < .8 || Math.abs(j) < .8 || d < 1.7)) V.set(R(X + i), R(Y + j), z, d > q * .62 ? a : c); } V.line(X, Y, z + 1, X + q * .5, Y + q * .5, z + 1, .5, .5, 'FFE08A', true); V.line(X, Y, z + 1, X - q * .2, Y + q * .4, z + 1, .5, .5, b, true); } },
  6: { nome: 'taboas do brejo', m(V, x, y, z, h, l, [a, b, c]) { for (let i = -2; i <= 2; i++) { const k = h * (1 - Math.abs(i) * .12), X = x + i * 1.6 + l * k * .4; V.line(x + i, y, z, X, y + k, z - 1, .6, .5, a); if (i % 2 === 0) V.box(R(X) - 1, R(y + k * .62), z - 2, R(X) + 1, R(y + k * .95), z, '6B4024'); else V.line(x + i, y + 2, z, X + i * 2, y + k * .7, z - 2, .7, .4, c); } V.set(R(x + l * h * .4), R(y + h) + 1, z - 1, 'D6FF9A', true); } },
  7: { nome: 'flor de botica', m(V, x, y, z, h, l, [a, b, c]) { const X = x + l * h * .3, Y = y + h * .55, q = h * .3; V.line(x, y, z, X, Y, z, .8, .8, a); for (let i = 0; i < 7; i++) { const t = i / 7 * 6.283; V.ellipsoid(X + Math.cos(t) * q, Y + Math.sin(t) * q, z, q * .52, q * .52, 1.2, i % 2 ? b : mix(b, c, .45)); } V.ellipsoid(X, Y, z + 1, q * .42, q * .42, 1.4, 'FFE08A', true); V.ellipsoid(x - l * 2, y + 2, z, 2, 1.4, 1, a); } },
  8: { nome: 'carretéis e fios', m(V, x, y, z, h, l, [a, b, c]) { const X = x + l * 3; V.cylinder(X, z, y, y + R(h * .6), 2.4, (q, j) => (j % 2 ? a : mix(a, b, .5))); V.cylinder(X, z, y + R(h * .6), y + R(h * .6) + 1, 3.6, c); V.cylinder(X, z, y, y + 1, 3.6, c); for (let i = -1; i <= 1; i++) V.curve([[X, y + h * .6, z], [X + i * 4 + l * 4, y + h, z - 2], [X + i * 7 + l * 5, y + h * .45, z - 2]], .5, .5, i ? b : 'FFE08A', !i); } },
  9: { nome: 'espigas e favo', m(V, x, y, z, h, l, [a, b, c]) { for (let i = -2; i <= 2; i++) { const t = i * .2 + l * .4, k = h * (1 - Math.abs(i) * .08), X = x + Math.sin(t) * k, Y = y + Math.cos(t) * k; V.line(x + i, y, z, X, Y, z - 1, .5, .5, b); for (let j = 0; j < 4; j++) { const f = .66 + j * .1; V.box(R(x + i + (X - x - i) * f) - 1, R(y + (Y - y) * f), z - 2, R(x + i + (X - x - i) * f) + 1, R(y + (Y - y) * f) + 1, z + 1, j % 2 ? a : c); } } V.box(x - 1, y, z, x + 2, y + 3, z + 2, 'FFC23A', true); } },
  10: { nome: 'crina trançada', m(V, x, y, z, h, l, [a, b, c]) { for (let i = 0; i < 9; i++) { const zz = z + 5 - i * 1.7, k = h * Math.sin((i + 2) / 11 * Math.PI); V.line(x, y - (i > 5 ? i - 5 : 0), zz, x + l * k * .5, y + k, zz - 2, 1.1, .7, (q, j) => (j < y + 3 ? c : i % 2 ? a : darken(a, .7))); } V.box(x - 2, y, z + 5, x + 2, y + 2, z + 7, b); } },
  11: { nome: 'agulhas de gelo', m(V, x, y, z, h, l, [a, b, c]) { for (let i = -2; i <= 2; i++) { const k = h * (i ? 1 - Math.abs(i) * .24 : 1), X = x + i * 2.2; V.line(X, y, z, X + l * k * .5 + i * .5, y + k, z - 1, 1.6, .3, (q, j) => (j > y + k * .7 ? 'FFFFFF' : i % 2 ? a : c), i === 0); } } },
  12: { nome: 'fungos-luz', m(V, x, y, z, h, l, [a, b, c]) { for (const [i, k] of [[0, 1], [-4, .62], [4, .5]]) { const X = R(x + i + l * h * k * .3), Y = R(y + h * k * .75), q = 2 + h * k * .2; V.line(x + i, y, z, X, Y, z, .8, .7, c); V.ellipsoid(X, Y, z, q, q * .6, q, (_, j) => (j >= Y ? b : a), true); } } },
};
const faixa = (V, a, b, alt = 2) => { for (let x = -9; x < 9; x++) for (let z = -8; z < 9; z++) if (x === -9 || x === 8 || z === -8 || z === 8) for (let y = 0; y < alt; y++) V.set(x, 14 + y, z, (x + z + y) % 4 === 0 ? b : a); };
export const PECAS = {
  cabeca: {
    carisma: { nome: 'Coroa aberta', texto: 'Um enfeite grande, no alto da cabeça. Todo mundo vai ver de longe.', custo: 3 },
    intimidacao: { nome: 'Fronte armada', texto: 'Duas pontas para os lados e uma faixa na testa. Dá um ar de perigo.', custo: 2 },
    astucia: { nome: 'Peça torta', texto: 'Um enfeite pequeno, só de um lado. Deixa as pessoas curiosas.', custo: 1 },
  },
  costas: {
    carisma: { nome: 'Cauda de cortejo', texto: 'Uma capa até o chão, com as cores do seu distrito.', custo: 3 },
    intimidacao: { nome: 'Hastes', texto: 'Quatro varas abertas nas costas. Você parece maior.', custo: 2 },
    astucia: { nome: 'Meia-capa', texto: 'Uma capa curta, com pontos de luz por dentro. Aparece quando você se vira.', custo: 1 },
  },
  tom: {
    carisma: { nome: 'Festa', texto: 'Roupa de cores vivas e corte largo.', custo: 2 }, intimidacao: { nome: 'Forja', texto: 'Roupa escura, com placas de metal.', custo: 2 }, astucia: { nome: 'Penumbra', texto: 'Roupa quase preta, com um detalhe colorido.', custo: 1 },
  },
};
export const VERBA = 6;
export const motivoDe = (d) => MOTIVOS[d.id].nome;
/** Tira o que passar do espaço do encaixe (min inclusivo, max exclusivo). */
const aparar = (V, a, b) => { for (const { x, y, z } of [...V.cells.values()]) if (x < a[0] || y < a[1] || z < a[2] || x >= b[0] || y >= b[1] || z >= b[2]) V.delete(x, y, z); };
const feitos = new Set();
function registrar(d) {
  if (feitos.has(d.id)) return; feitos.add(d.id); const M = MOTIVOS[d.id].m, C = d.cores, P = `gala${d.id}-`;
  const cab = {
    carisma: (V) => { faixa(V, C[0], C[2]); M(V, 0, 16, -3, 17, 0, C); M(V, -8, 15, -4, 9, -.6, C); M(V, 8, 15, -4, 9, .6, C); },
    intimidacao: (V) => { faixa(V, '2A2C38', C[0], 3); M(V, -8, 16, -2, 11, -1, C); M(V, 8, 16, -2, 11, 1, C); },
    astucia: (V) => { faixa(V, C[1], C[0], 1); M(V, 7, 14, 1, 10, .5, C); },
  };
  const limpo = (f) => (c) => { f({ __proto__: c.voxels, set: (x, y, z, k, g) => c.voxels.set(R(x), R(y), R(z), k, g), cells: c.voxels.cells, box: (...a) => { a[0] = R(a[0]); a[1] = R(a[1]); a[2] = R(a[2]); a[3] = R(a[3]); a[4] = R(a[4]); a[5] = R(a[5]); c.voxels.box(...a); }, line: (...a) => c.voxels.line(...a), curve: (...a) => c.voxels.curve(...a), ellipsoid: (...a) => c.voxels.ellipsoid(...a), cylinder: (...a) => c.voxels.cylinder(...a) }); aparar(c.voxels, [-20, -6, -22], [20, 36, 16]); };
  for (const [k, f] of Object.entries(cab)) registerPart('headwear', { id: P + k, name: PECAS.cabeca[k].nome, draw: limpo(f) });
  registerPart('cape', { id: P + 'cauda', name: 'Cauda de cortejo', draw({ voxels: V, m, torso: { tx0, tx1, tL } }) { const n = tL + m.leg - 2; for (let y = -n; y <= 1; y++) { const e = R(-y / n * 3); V.box(tx0 - e, y, -1 - (e > 1 ? 1 : 0), tx1 + e, y + 1, 0 - (e > 1 ? 1 : 0), (x) => { const f = Math.floor((-y + Math.abs(x + .5) * .8) / 5) % 4; return y === -n ? 'FFE08A' : f === 0 ? C[1] : f === 2 ? C[2] : darken(C[0], .9); }, false); } V.box(tx0 - 1, 0, -2, tx1 + 1, 3, 1, C[2]); } });
  registerPart('cape', { id: P + 'meia', name: 'Meia-capa', draw({ voxels: V, torso: { tx1, tL } }) { const n = tL + 4; V.box(-2, -n, -1, tx1 + 2, 1, 0, (x, y) => (y === -n ? C[0] : '1E2130')); for (let y = -n + 2; y < 0; y += 3) for (let x = -1; x < tx1 + 1; x += 2) V.set(x + ((-y) % 2), y, 0, mix(C[0], 'FFFFFF', .35), true); V.box(-2, 0, -2, tx1 + 2, 2, 1, C[1]); } });
  registerPart('wings', { id: P + 'hastes', name: 'Hastes', draw({ voxels: V, side }) { for (const [t, k] of [[.45, 17], [1.15, 19]]) { const x = side * Math.sin(t) * k, y = Math.cos(t) * k - 2; V.line(side, 0, -1, x, y, -2, .9, .7, (q, j) => ((R(q + j) % 5 + 5) % 5 === 0 ? C[2] : '3A3D4C')); V.ellipsoid(x, y, -2, 1.7, 1.7, 1.5, C[0], true); V.line(x * .55, y * .55, -2, x, y, -2, .6, .6, C[0]); } aparar(V, [-24, -18, -6], [24, 18, 6]); } });
}
const COSTAS = { carisma: 'cauda', intimidacao: 'hastes', astucia: 'meia' };
/** Valores de roupa (criador) para as escolhas { cabeca, costas, tom }, cada uma carisma | intimidacao | astucia. */
export function roupaDeGala(d, e) {
  registrar(d); const [a, b, c] = d.cores, esc = darkHex(b, .45);
  const base = {
    carisma: { top: 'royalCoat', topColor1: a, topColor2: c, bottom: 'stripedPants', bottomColor1: b, bottomColor2: c, shoes: 'cuffedBoots', shoeColor: c, gloves: 'leather', gloveColor: c },
    intimidacao: { top: 'armor', topColor1: '3A3D4C', topColor2: a, bottom: 'leatherPants', bottomColor1: '1E2130', bottomColor2: a, shoes: 'greaves', shoeColor: '4A4E60', gloves: 'spikedGauntlets', gloveColor: '4A4E60' },
    astucia: { top: 'ninja', topColor1: esc, topColor2: a, bottom: 'hakama', bottomColor1: '1A1D2B', bottomColor2: a, shoes: 'boots', shoeColor: '14161F', gloves: 'bracers', gloveColor: a },
  }[e.tom];
  return { ...base, headwear: `gala${d.id}-${e.cabeca}`, headwearColor1: a, headwearColor2: c, accessories: [`gala${d.id}-${COSTAS[e.costas]}`], rightWeapon: null, leftWeapon: null };
}
function darkHex(h, f) { return [0, 2, 4].map((i) => R(parseInt(h.slice(i, i + 2), 16) * f).toString(16).padStart(2, '0')).join('').toUpperCase(); }
export const TRAJE_PADRAO = { cabeca: 'carisma', costas: 'astucia', tom: 'carisma' };
/** Configuração completa do tributo do jogador já vestido (estado.traje guarda as escolhas do ateliê). */
export const configDeGala = (estado) => ({ ...estado.tributo.config, ...roupaDeGala(distrito(estado.tributo.distrito), estado.traje || TRAJE_PADRAO) });
