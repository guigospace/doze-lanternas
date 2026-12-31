// Lumeral — caverna de fungo-luz.
import * as P from './comum.js';
import { color } from 'guigo-voxel-engine';
import { gerar, material, LEVE } from '../../../core/cenario.js';
const { sm, n2, PI } = P;
const LU = '58D6B0', RX = 'CBB9E8', RO = '4B3F72', AZ = '6AB8F0';
const r0 = (x, z) => Math.hypot(x, z) + (n2(x, z, 5, 6) - .5) * 5;
/** Peça do pacote repintada nas cores da caverna: pinta(r, g, b) recebe a cor de cada ponto e devolve a nova. Fica guardada. */
const TINTAS = new Map();
const tingida = (chave, id, op, f, pinta) => {
  const k = chave + id + JSON.stringify(op) + f; let g = TINTAS.get(k); if (g) return g;
  g = gerar(id, op, { f: LEVE && f < 2 ? 2 : f })[0].modelo.geo.clone(); const a = g.attributes.color.array; for (let i = 0; i < a.length; i += 3) { const c = pinta(a[i], a[i + 1], a[i + 2]); a[i] = c[0]; a[i + 1] = c[1]; a[i + 2] = c[2]; } 
    // o que ficou claro como luz (as pintas do chapéu) passa para o grupo que brilha
    const I = g.index.array, n0 = g.groups[0]?.materialIndex === 0 ? g.groups[0].count : 0, fosco = [], luz = []; for (let i = 0; i < I.length; i += 3) (i >= n0 || a[I[i] * 3 + 1] === 1 ? luz : fosco).push(I[i], I[i + 1], I[i + 2]);
    I.set(fosco); I.set(luz, fosco.length); g.clearGroups(); if (fosco.length) g.addGroup(0, fosco.length, 0); if (luz.length) g.addGroup(fosco.length, luz.length, 1);
  TINTAS.set(k, g); return g;
};
/** Troca a cor mantendo o claro e escuro do desenho original. */
const tom = (cor, base = .5) => { const t = color(cor); return (r, g, b) => { const q = Math.min(1.5, (r * .3 + g * .5 + b * .2) / base + .25); return [t[0] * q, t[1] * q, t[2] * q]; }; };
/** Cogumelo-luz: o chapéu azul do pacote ganha a cor pedida, as pintas ficam claras e o pé, lilás. */
const chapeu = (c) => { const t = color(c), pe = tom('B8A8D0'); return (r, g, b) => { if (r > .3 && b > .55 && b >= r) return [.8, 1, .92]; if (b > r * 1.25) { const q = .45 + b * .6; return [t[0] * q, t[1] * q, t[2] * q]; } return pe(r, g, b); }; };
const cogumelo = (o, x, y, z, h, c, rot = 0, { f = 1, n = 1, sem = 1 } = {}) => { const H = h > 3 ? 5 : h > 1 ? 2.5 : .3; o.geo(tingida(c, 'mushroom', { height: H, count: n, style: 'glowing', seed: sem }, f, chapeu(c)), x, y, z, rot, h / H); };
const fungo = (o, x, z, h, r, c, sem = 0) => o.em(x, z, sem, () => { cogumelo(o, 0, -.15, 0, h, c, 0, { n: h === 4.6 ? 1 : h > 3 ? 3 : 2, f: h > 3 ? 2 : 1, sem: 1 + Math.abs(Math.round(x)) % 2 }); o.colC(0, 0, .16 + h * .1); });
const PEDRA_R = () => material('reboco', '6A5F9A');
/** Altura do teto da caverna na célula de 2 m. */
const altTeto = (i, j) => (Math.hypot(i * 2 + 1, j * 2 + 5) < 8 ? 24 : 13 + Math.round(n2(i * 2, j * 2, 5, 9) * 5) / 2);
const mini = (o, x, y, z, c) => { for (let i = 0; i < 4; i++) { const a = i * 2, s = .5 + (i % 3) * .25; o.cx(x + Math.cos(a) * .22, y, z + Math.sin(a) * .22, .06, .2 * s, .06, 'B8A8D0'); o.cx(x + Math.cos(a) * .22, y + .2 * s, z + Math.sin(a) * .22, .2 * s, .1, .2 * s, c, { brilho: true }); } };
/** Teto da caverna em blocos de 2 m, só com as faces de baixo, aberto na claraboia por onde as lanternas sobem. */
const teto = (o) => o.viva(0, 0, 0, (p) => {
  const b = p._balde({ x: 0, z: 0 }, false), H = altTeto;
  const face = (pts, n, q) => { const i0 = b.P.length / 3, c = [.052 * q, .042 * q, .13 * q]; for (const v of pts) { b.P.push(...v); b.N.push(...n); b.C.push(...c); } b.I.push(i0, i0 + 1, i0 + 2, i0, i0 + 2, i0 + 3); };
  for (let i = -17; i < 17; i++) for (let j = -17; j < 17; j++) {
    const h = H(i, j), x = i * 2, z = j * 2; if (h < 20) face([[x, h, z], [x + 2, h, z], [x + 2, h, z + 2], [x, h, z + 2]], [0, -1, 0], .8 + P.hash(i, j) * .4);
    const e = Math.min(20, H(i + 1, j)), f = Math.min(20, H(i, j + 1)), g = Math.min(20, h);
    if (e !== g) { const a = Math.min(e, g), t = Math.max(e, g), s = e > g ? 1 : -1, v = [[x + 2, a, z + 2], [x + 2, a, z], [x + 2, t, z], [x + 2, t, z + 2]]; face(s > 0 ? v : v.reverse(), [s, 0, 0], 1.2); }
    if (f !== g) { const a = Math.min(f, g), t = Math.max(f, g), s = f > g ? 1 : -1, v = [[x, a, z + 2], [x + 2, a, z + 2], [x + 2, t, z + 2], [x, t, z + 2]]; face(s > 0 ? v : v.reverse(), [0, 0, s], 1.2); }
  }
}, () => {}, 0, { sombra: false });
export default {
  abertura: { titulo: 'Lumeral', texto: 'Hoje à noite, dois jovens daqui serão sorteados para a Vigília, um torneio mortal. Você tem três minutos para treinar.' },
  ceu: { cor: 0x9fd8e8, intensidade: 1.1, ceu: 0x7a78c0, chao: 0x3a5a62, ambiente: 2.1, direcao: [2, 14, 3], fundo: 0x1c1836, neblina: [16, 60] }, tarde: { cor: 0x8a78d8, fundo: 0x120f26, direcao: [2, 14, 3] },
  mundo: { altura: P.plano((x, z) => { const r = r0(x, z), rio = Math.abs(x - 9.4 - Math.sin(z * .28) * 2.2); return sm(r, 22, 28) * 15 + n2(x, z, 3) * (r > 21 ? 2 : .25) - (r < 23 && z > -7 ? (1 - sm(rio, .9, 1.9)) * .75 : 0); }, [[-1, -8, 7, 8], [4.4, 5, 1.1], [-8, 11.4, 1.2], [-13, 3, 1.1], [14, 8.6, 1], [-3.4, 21.3, 3, 4.2, .125], [-11.6, 13.4, 1, 5.4, .125], [-11.6, 20, 3.4, 3, .125], [-15.4, -11, 1.8, 1.8, .125], [-17, -2, 2.9], [10, 17.4, 2.9], [8.6, -9.8, 2.6]]), agua: -.28, fundo: .8 },
  terreno: { cor: (x, z, h) => n2(x, z, 2.4, 5) > .74 ? '3E8A84' : P.mix('51487A', '665C90', n2(x, z, 3)), lado: () => '453C68' }, agua: { cor: '3ACFC0', opacidade: .75, brilho: 'E0FFF8' },
  nascer: { x: 0, z: 16, rot: PI }, praca: { x: -1, z: -13.4, rot: 0 }, sino: { x: 4.6, z: -10.8, rot: -.4 }, palanque: '5A4E74',
  postos: [
    { hab: 'furtividade', x: -13, z: 3, rot: -PI / 2, nome: 'Poleiro dos morcegos', texto: 'Passar sem acordar os morcegos', fazer: (o) => { for (let i = 0; i < 4; i++) { o.cx(-1.8 + i * 1.2, 7.4, 3 + (i % 2), 1.3, 7, 1.3, '3E3560'); o.cx(-1.8 + i * 1.2, 5.6, 3 + (i % 2), .9, 2.4, .9, '453C68'); o.cx(-1.8 + i * 1.2, 4.6, 3 + (i % 2), .5, 1, .5, '3E3560'); for (const s of [-.2, .2]) { o.cx(-1.8 + i * 1.2 + s, 3.9, 3 + (i % 2), .26, .7, .2, '2A2440'); o.cx(-1.8 + i * 1.2 + s, 3.95, 2.9 + (i % 2), .1, .05, .04, 'F0A63A', { brilho: true }); } } } },
    { hab: 'laminas', x: 4.4, z: 5, rot: PI / 2, nome: 'Corte do caule', texto: 'Cortar o fungo sem machucar', fazer: (o) => { P.mesa(o, 0, 1.3, { w: 2.2, cor: '6A5E84' }); mini(o, -.6, .85, 1.3, LU); mini(o, 0, .85, 1.3, RX); o.cx(.6, .85, 1.3, .1, .05, .6, 'D9E0E6'); o.cx(.85, .85, 1.3, .1, .05, .5, 'D9E0E6'); } },
    { hab: 'medicina', x: -8, z: 11.4, rot: -PI / 2 - .3, nome: 'Bolsa de esporos', texto: 'Filtrar os esporos', fazer: (o) => { P.mesa(o, 0, 1.3, { w: 2.2, cor: '6A5E84' }); for (const [x, c] of [[-.7, LU], [-.2, AZ], [.3, RX], [.8, 'F0A6D0']]) { o.cx(x, .85, 1.3, .2, .3, .2, c, { brilho: true }); o.cx(x, 1.15, 1.3, .12, .08, .12, P.MADE); } } },
    { hab: 'armadilhas', x: 14, z: 8.6, rot: PI / 2, nome: 'Rede das mariposas', texto: 'Armar a rede no escuro', fazer: (o) => { for (const s of [-1, 1]) o.cx(s * 1.3, 0, 1.8, .1, 2.6, .1, P.MADE); for (let i = 0; i < 9; i++) { o.cx(-1.2 + i * .3, .4, 1.8, .03, 2.1, .03, 'CBB9E8'); if (i < 8) o.cx(0, .4 + i * .29, 1.8, 2.6, .03, .03, 'CBB9E8'); } for (const [x, y] of [[-.5, 1.4], [.6, 1.9], [.1, .9]]) o.cx(x, y, 1.74, .3, .16, .06, LU, { brilho: true }); o.col(0, 1.8, 2.7, .2); } },
  ],
  moradores: [
    { nome: 'Coletora Musga', x: 4.6, z: 8, rot: PI / 2, faz: 'PickUp', cada: 2.8, cfg: { hair: 'wavyBob' }, falas: ['Corta o fungo na diagonal, que ele cresce de novo. Se arrancar inteiro, a gente fica sem luz.', 'Não acende nada aqui, tá? A luz acorda os morcegos e estraga os fungos.'] },
    { nome: 'Escutador', x: -12, z: 6, rot: -PI / 2, faz: null, falas: ['Fala baixo, por favor. Tô ouvindo se os morcegos acordaram.', 'Pisa primeiro com a beirada do pé e depois apoia o resto. Assim quase não faz barulho.'] },
    { nome: 'Carregador de cestos', x: 0, z: 2, faz: 'anda', rota: [[0, 9], [-4, 3], [1, -3], [3, 1]], falas: ['Esse cesto cheio de fungo ilumina bem o caminho. Só pesa um bocado.', 'Eu nunca saí da caverna. Se sortearem você, depois me conta como é o céu?'] },
    { nome: 'Destiladora', x: -7, z: 14.6, rot: -2, faz: 'PickUp', cada: 3, falas: ['O pó azul tira a dor e o rosa faz acordar. Cuidado pra não trocar os dois.', 'Já viu os desenhos atrás da coluna gêmea? São muito antigos, de antes da capital.'] },
    { nome: 'Pescador cego', x: 5.9, z: 12.6, rot: 1.2, faz: 'Sit', cfg: { eyes: 'happy' }, falas: ['Eu não enxergo, mas aqui dentro ando melhor que todo mundo. É só prestar atenção nos sons.', 'Do outro lado do rio tem uma pedra oca. Bate nela, que tem coisa guardada dentro.'] },
    { nome: 'Tecelã de redes', x: 13.4, z: 12.6, rot: 1.4, faz: 'PickUp', cada: 2.4, falas: ['Arma a rede onde o bicho já costuma passar. Assim você não precisa ir atrás dele.', 'Minha neta escreveu o nome na lanterna ontem. A letra dela ainda é de criança.'] },
  ],
  bichos: [{ tipo: 'bird', preset: 'crow', cfg: { plumage: '3A3058', wingColor: '2A2244', belly: '5A4E84', size: 'small', tail: 'short', beak: 'short', crest: 'horns' }, voa: { r: 8, y: 7.4, vel: .8, osc: 1.4 } }, { tipo: 'bird', preset: 'crow', cfg: { plumage: '3A3058', wingColor: '2A2244', belly: '5A4E84', size: 'small', tail: 'short', beak: 'short', crest: 'horns' }, voa: { r: 11, y: 8.6, vel: -.65, osc: 1.4 } }],
  descobertas: [
    { x: -15.4, z: -11, texto: 'Tocar as pinturas', achado: 'Mãos pintadas na parede, de antes de existirem os distritos. São treze cores diferentes.', dica: 'Seus olhos levam alguns minutos para se acostumar ao escuro. Olhar para uma tocha estraga isso na hora.', hab: 'furtividade' },
    { x: 17, z: -1, texto: 'Bater na pedra oca', achado: 'Um lampião escondido, coisa proibida aqui. Nunca foi aceso e o óleo ainda está cheio.', dica: 'Cogumelo que brilha não serve de comida, mas ajuda a marcar o caminho de volta.', hab: 'armadilhas' },
  ],
  construir(o, { cena }) {
    for (const [x, z, h, r, c] of [[-6.4, 6.6, 3.6, 1.7, LU], [3, 11.6, 4.6, 2, RX], [-13.4, -5.4, 5, 2.2, LU], [16.4, 5, 4, 1.8, AZ], [-14.4, 13.6, 4.6, 2, AZ], [10, -13.6, 5, 2.2, LU], [-10, -16, 3.4, 1.6, RX], [15.4, 15, 3.2, 1.5, LU], [5.6, 17.6, 2.6, 1.2, LU], [14, -6, 2.8, 1.3, RX], [-18.6, 7.4, 3, 1.4, RX], [-6.8, 18.2, 2.2, 1, AZ]]) fungo(o, x, z, h, r, c, x);
    const livre = P.longe([...this.postos, ...this.moradores], 1.3); P.espalhar(66, (x, z) => livre(x, z) && r0(x, z) < 21 && !(Math.abs(x + 1) < 7 && z < 1 && z > -12) && Math.hypot(x, z - 16) > 2 && Math.abs(x + 11.6) > 1.2, (x, z, r, i) => cogumelo(o, x, Math.max(-.3, o.mundo.alturaEm(x, z)) - .02, z, .3 + r() * .4, [LU, RX, AZ, 'F0A6D0'][i % 4], r() * 6, { n: 5, sem: 1 + i % 2 }), { sem: 3 });
    P.relva(o, [['fern', { style: 'dark' }, 8, 1.1]], (x, z) => livre(x, z) && r0(x, z) < 20 && !(Math.abs(x + 1) < 7 && z < 1) && Math.abs(x + 11.6) > 1.2 && o.mundo.alturaEm(x, z) > -.2, { raio: 20, sem: 9 });
    // colunas: a estalagmite do chão encontra a estalactite do teto
    const coluna = (x, z, r, sem = 1) => { const op = { height: 6, width: 3, count: 4, stone: PEDRA_R(), seed: sem }; o.asset('stalagmites', op, { x, z, y: -.4, rot: x, esc: [r * .95, 1.45, r * 1.3], col: false, f: 2 }); o.asset('stalagmites', { ...op, hanging: true }, { x, z, y: 14.8, rot: x, esc: [r * .95, 1.45, r * 1.3], col: false, f: 2 }); o.colC(x, z, r * .95); };
    coluna(-12.6, -9.4, 1.4); coluna(-15.6, -8, 1, 2); coluna(11.4, -3.4, 1.3, 2); coluna(7.4, 21, 1.4); coluna(17.8, -10, 1.6, 2); coluna(-18, 12, 1.3);
    // cristais nas margens e ao pé das paredes
    for (const [x, z, h, c] of [[-19.4, -6.6, 3.2, 'purple'], [19.6, 2.8, 2.6, 'blue'], [18.6, 12.4, 3.4, 'purple'], [-9.4, -18.6, 2.6, 'green'], [13.8, -15.6, 3.4, 'blue'], [-16.8, 17, 3, 'blue'], [5.2, 20.6, 1.8, 'purple'], [12.6, 5.4, 1, 'green'], [7, 8, .9, 'blue'], [-20.6, 3.4, 2.4, 'green'], [2, 21.6, 2.2, 'blue']]) o.asset('crystal-cluster', { height: h, color: c, count: h > 2 ? 9 : 6, seed: 1 }, { x, z, y: o.mundo.alturaEm(x, z) - .08, rot: x, col: .2 + h * .17 });
    for (const [x, z, h] of [[-19.6, -1.6 + 2, 1.8], [16.6, -4.6, 2.4], [-9.6, 19.6, 1.8], [19.4, 8.8, 2.2], [-6.4, -19.6, 2.6], [6.8, -16.4, 2]]) o.asset('stalagmites', { height: 2.4, width: 2, stone: PEDRA_R(), seed: 2 }, { x, z, y: o.mundo.alturaEm(x, z) - .1, rot: x, esc: h / 2.4, col: .5 });
    // ramal da colheita: boca de mina, trilhos e vagonetes cheios de cristal
    o.em(-11.6, 20, PI, () => { o.geo(tingida('r', 'mine-entrance', { width: 7, height: 4, glow: true }, 1, (a, b, c) => (b > a * 1.15 && b > c * 1.1 ? tom('3E8A84')(a, b, c) : Math.max(a, b, c) - Math.min(a, b, c) < .08 ? tom('7468A8', .22)(a, b, c) : [a, b, c])), 0, -.15, 0); for (const s of [-1, 1]) o.col(s * 2.4, 0, 2.5, 5, { base: -2, topo: 4 }); o.col(0, -.6, 3, 4, { base: -2, topo: 4 }); });
    o.asset('rail-track', { length: 9, end: 'buffer' }, { x: -11.6, z: 12.9, rot: PI, col: [1.3, 9, .14] });
    for (const [z, ore, r] of [[10.4, 'crystal', PI], [13.2, 'empty', 0]]) o.asset('minecart', { ore }, { x: -11.6, z, y: o.mundo.alturaEm(-11.6, z) + .12, rot: r, col: [1, 1.5, 1.2] });
    o.asset('ore-pile', { ore: 'crystal', tool: 'shovel' }, { x: -14, z: 16.4, rot: .6, col: .8 }); o.asset('crate', { contents: 'potions', seed: 2 }, { x: -9.7, z: 8.6, rot: .3, esc: .8 });
    o.em(-15.9, -11.9, .5, () => { o.cx(0, 0, -.4, 2.6, 2.6, .6, '5A5084'); for (let i = 0; i < 7; i++) o.cx(-.9 + (i % 4) * .6, .7 + Math.floor(i / 4) * .8, -.06, .3, .34, .08, [LU, 'F0A63A', 'D8432B', RX][i % 4]); o.col(0, -.4, 2.6, .6); }); o.em(18, -1, 0, () => { o.cx(0, 0, 0, 1.4, 1.8, 1.6, '5A5084'); o.cx(-.7, .5, 0, .1, .7, .7, '2A2440'); P.lanternaFixa(o, -.72, .55, 0, '8A7A6A', .8); o.col(0, 0, 1.4, 1.6, { base: -1, topo: 1.8 }); });
    P.ponte(o, 6.4, 9.2 + 1, 13, 10.2, .35, { cor: '6A5E84' }); P.ponte(o, 6.2, -1.4, 12, -1, .35, { cor: '6A5E84' });
    // tocas: rocha escavada com porta de madeira e um cogumelo no alto fazendo de telhado
    const toca = (x, z, r, c) => o.em(x, z, r, () => {
      o.geo(tingida('r', 'cave-entrance', { width: 5.4, opening: 1.6, style: 'bare' }, 1, tom('7468A8', .22)), 0, -.1, 0); o.col(0, -.2, 4.6, 4, { base: -2, topo: 4 });
      o.cx(0, 0, 1.15, 1.9, 2.5, .2, '6A5E84'); o.cx(0, 0, 1.3, 1.1, 1.95, .1, P.MAD); for (const s of [-1, 1]) o.cx(s * .6, 0, 1.32, .14, 2.05, .16, P.MADE); o.cx(0, 1.95, 1.32, 1.34, .14, .16, P.MADE); for (const y of [.4, 1.4]) o.cx(0, y, 1.36, 1.06, .1, .04, P.FERRO); o.cx(.36, .95, 1.38, .1, .1, .06, 'C9A24A');
      cogumelo(o, .3, 2.9, -.4, 2.4, c, 1, { n: 1 }); for (const s of [-1, 1]) cogumelo(o, s * 1.5, 0, 2.5, .8, c, s, { n: 3 });
    });
    toca(-17, -2, PI / 2, LU); toca(-3.4, 21, PI, RX); toca(10, 17.4, PI + .5, AZ); toca(8.6, -9.8, -PI / 2 + .3, RX);
    // cestos, cordas e a claraboia por onde as lanternas sobem
    for (const [x, z] of [[3.6, 3], [-2.4, 11], [-6, 9.4], [12, 13.4]]) o.em(x, z, x, () => { o.asset('barrel', { contents: 'empty' }, { y: 0, esc: [.95, .62, .95], col: false, f: 2 }); cogumelo(o, 0, .42, 0, .5, x > 0 ? LU : RX, x, { n: 6 }); o.colC(0, 0, .4, { topo: .6 }); });
    P.espalhar(48, (x, z) => { const d = Math.hypot(x, z + 4); return d > 9.4 && d < 30; }, (x, z, r, i) => o.asset('stalagmites', { hanging: true, height: 3, width: 2.4, count: 5, stone: material('reboco', '453C68'), seed: 1 + i % 3 }, { x, z, y: altTeto(Math.floor(x / 2), Math.floor(z / 2)) + .3, rot: r() * 6, esc: .7 + r() * .8, col: false, f: 2 }), { sem: 8, raio: 25 });
    teto(o); o.luz(-6.4, 3, 7.6, 0x58d6b0, 26, 14); o.luz(3, 4, 10.6, 0xb8a0ff, 22, 14); o.luz(13, 3.2, 3, 0x6ab8f0, 22, 13); o.luz(-13, 3.4, -4, 0x58d6b0, 24, 14);
    // encostas da caverna: cogumelos gigantes e cristais subindo pelas paredes
    P.fundo(o, cena, (f, alt) => {
      const pe = (x, z) => Math.min(...[[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => alt(x + a, z + b))) - .3;   // encosta íngreme: assenta pelo lado de baixo
      const naParede = (g, r) => { let k = r; const x = (q) => Math.cos(g) * q, z = (q) => Math.sin(g) * q; while (k < 30 && o.mundo.f(x(k), z(k)) < 2.4) k += .5; return [x(k), z(k)]; };
      for (let i = 0; i < 13; i++) { const [x, z] = naParede(i * PI / 6.5 + .2, 19); if (Math.hypot(x + 11.6, z - 20) > 5.5) cogumelo(f, x, pe(x, z), z, 4 + (i * 7 % 5) * .5, [RX, AZ, LU][i % 3], i, { f: 2, n: 3 }); }
      for (let i = 0; i < 7; i++) { const [x, z] = naParede(i * PI / 3.5 + .5, 19); if (Math.hypot(x + 11.6, z - 20) > 4.5) f.asset('crystal-cluster', { height: 4, color: ['blue', 'green', 'purple'][i % 3], count: 9, seed: 1 }, { x, z, y: pe(x, z), rot: i }); }
    });
  },
  ar: (c) => [P.CLIMAS.polen(c, '8CF0D0')],
  arauto: 'Lumeral! Desculpem, falei alto demais. Me avisaram dos morcegos. Vou falar mais baixo.',
  adeus: { nome: 'Coletora Musga', cfg: { hair: 'wavyBob' }, falas: ['Lá fora vai ter muita luz e muito barulho. Se ficar demais, fecha os olhos um pouco e só escuta.', 'Leva uma coisa nossa. Esconde no bolso, que ninguém vai perceber.'], objeto: 'um fungo-luz seco que ainda acende se você soprar' },
};
