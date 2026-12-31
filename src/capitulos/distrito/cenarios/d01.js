// Vidrália — fornos de vidro no deserto.
import * as P from './comum.js';
import { defineModel, defineTexture, hasGenerator, getGenerator, BlueprintBuilder } from 'guigo-voxel-world-creator';
import { material } from '../../../core/cenario.js';
const { sm, n2, borda, PI } = P;
const vidro = ['4FB3BF', '7FD6D0', 'E07A5A', 'F2C14E', '9AD0E8'];
const garrafa = (o, x, y, z, c, s = 1) => { o.cx(x, y, z, .2 * s, .3 * s, .2 * s, c); o.cx(x, y + .3 * s, z, .1 * s, .16 * s, .1 * s, P.mix(c, 'FFFFFF', .3)); };
const estilhaco = (o, x, z, h, c, rx, rz) => { o.cx(x, -.4, z, .55, h, .34, c, { rx, rz, ry: h }); o.cx(x, h * .3, z + .02, .2, h * .5, .4, P.mix(c, 'FFFFFF', .55), { rx, rz, ry: h, brilho: true }); };
// ---- construções próprias de Vidrália, feitas com as ferramentas do pacote ----
if (!hasGenerator('vidralia-forno')) {
  defineTexture({ id: 'vidralia_mosaico', pattern: 'mosaic', colors: ['#4FB3BF', '#E07A5A', '#F2C14E', '#F2D49A'], accent: '#C9A06A', options: { tile: 2, panel: 10, motif: 'star' } });
  const num = (d, min, max) => ({ type: 'number', default: d, min, max, description: '' }), cor = (d) => ({ type: 'texture', default: d, description: '' });
  // forno-garrafa: base larga de tijolo, gargalo de chaminé, cintas de ferro e boca acesa para +Z
  defineModel({ id: 'vidralia-forno', name: 'Forno', category: 'building', description: '', params: { raio: num(3, 1, 5), altura: num(8, 3, 12) }, footprint: (p) => ({ width: p.raio * 2 + 1, depth: p.raio * 2 + 1, height: p.altura }),
    build(p) {
      const b = new BlueprintBuilder(.125, 'Forno'), r = b.v(p.raio), h = b.v(p.altura), raio = (t) => Math.round(r * (t < .3 ? 1 - t * .12 : t < .78 ? .964 - .64 * sm(t, .3, .78) : .324) * 2) / 2;
      b.part('base').cylinder([0, 0, 0], 4, r + 2, 'sandstone'); b.part('corpo'); const tom = ['#B8683E', '#C4744A', '#A95C36', '#8E4E32'].map((c) => [c, []]);   // fiadas de tijolo que acompanham a curva
      for (let y = 4; y < h; y++) { const q = raio(y / h), R = Math.ceil(q), fiada = y >> 2, n = Math.max(6, Math.round(q * .8)); for (let x = -R; x <= R; x++) for (let z = -R; z <= R; z++) { const d = Math.hypot(x, z); if (d > q || d < q - 4) continue; const k = (Math.atan2(z, x) / (2 * PI) + .5) * n + (fiada % 2) / 2; tom[y % 4 === 3 ? 3 : (Math.floor(k) % n * 7 + fiada * 5) % 3][1].push([x, y, z]); } }
      for (const [c, l] of tom) b.cells(l, c);
      b.part('cintas'); for (const t of [.26, .47, .66]) b.cylinder([0, Math.round(h * t), 0], 1, raio(t) + 1, 'rusty_iron'); b.cylinder([0, h - 3, 0], 3, raio(1) + 2, '#A95C36').cylinder([0, h - 1, 0], 2, raio(1) - 2, 'dark_stone');
      b.part('boca').box([-9, 0, r - 7], [9, 17, r + 4], 'sandstone').box([-7, 17, r - 7], [7, 20, r + 4], 'sandstone').box([-10, 0, r + 3], [10, 3, r + 7], 'sandstone').carve([-6, 4, r - 2], [6, 13, r + 4]).carve([-4, 13, r - 2], [4, 15, r + 4]).box([-6, 4, r - 3], [6, 15, r - 2], 'fire', { glow: true }).box([-5, 4, r - 2], [5, 6, r], 'ember', { glow: true });
      b.part('visores'); for (const a of [-1.15, 1.15, 2.4, -2.4]) { const q = raio(.2), x = Math.round(Math.sin(a) * q), z = Math.round(Math.cos(a) * q), y = Math.round(h * .17); b.box([x - 3, y - 1, z - 3], [x + 3, y + 6, z + 3], 'sandstone'); const X = Math.round(Math.sin(a) * 2.5), Z = Math.round(Math.cos(a) * 2.5); b.box([x + X - 2, y, z + Z - 2], [x + X + 2, y + 4, z + Z + 2], 'ember', { glow: true }); }
      return b.done();
    } });
  // casa de adobe do pacote, sem a chaminé e o toldo do terraço; com cúpula de vidro em losangos quando pedido
  defineModel({ id: 'vidralia-casa', name: 'Casa', category: 'building', description: '', params: { width: num(5, 5, 14), depth: num(5, 5, 12), andares: num(1, 1, 3), lit: num(.6, 0, 1), door: { type: 'enum', default: 'closed', options: ['open', 'closed'], description: '' }, cupula: { type: 'boolean', default: true, description: '' }, parede: cor('plaster_cream') }, footprint: (p) => ({ width: p.width, depth: p.depth + 2, height: p.andares * 2.8 + 3 }),
    build(p, ctx) {
      const c = getGenerator('house').build({ width: p.width, depth: p.depth, floors: p.andares, style: 'adobe', roof: 'flat', shape: 'box', condition: 'new', door: p.door, lit: p.lit, wallTexture: p.parede, roofTexture: material('reboco', 'D2A066') }, ctx); if (!p.cupula) return c;
      const teto = c.parts.find((q) => q.name === 'roof').ops[0].to[1], b = new BlueprintBuilder(c.voxelSize, 'Cupula'), r = Math.round(Math.min(p.width, p.depth) * 3.5);
      b.part('tambor').cylinder([0, teto - 1, 0], 7, r + 1, p.parede).cylinder([0, teto + 5, 0], 2, r + 2, 'copper'); b.part('cupula').ellipsoid([0, teto + 6, 0], [r, r * .92, r], '#4FB3BF').box([-r - 1, teto + 7, -r - 1], [0, teto + 40, 0], '#66C6CC', { mode: 'paint' }).box([1, teto + 7, 1], [r + 2, teto + 40, r + 2], '#66C6CC', { mode: 'paint' }).box([-1, teto + 7, -r - 1], [2, teto + 40, r + 2], 'copper', { mode: 'paint' }).box([-r - 1, teto + 7, -1], [r + 2, teto + 40, 2], 'copper', { mode: 'paint' }).box([-r - 1, teto + 6 + (r >> 1), -r - 1], [r + 2, teto + 7 + (r >> 1), r + 2], 'copper', { mode: 'paint' }).cylinder([0, teto + 5 + Math.round(r * .92), 0], 2, 3, 'copper').ellipsoid([0, teto + 9 + Math.round(r * .92), 0], [2, 2, 2], 'copper');
      return { ...c, parts: [...c.parts.filter((q) => !['chimney', 'details'].includes(q.name)), ...b.done().parts] };
    } });
  // monte de areia peneirada com a pá, e base de mosaico do marco da praça
  defineModel({ id: 'vidralia-areia', name: 'Areia', category: 'prop', description: '', params: { cor: cor('sand') }, footprint: () => ({ width: 2.6, depth: 2.4, height: 1.2 }),
    build(p) { return new BlueprintBuilder(.1, 'Areia').part('monte').ellipsoid([0, -1, 0], [12, 10, 11], p.cor, { noise: .35, noiseSeed: 4 }).ellipsoid([7, -1, 4], [8, 5, 7], p.cor, { noise: .3, noiseSeed: 8 }).carve([-20, -12, -20], [20, 0, 20]).part('pa').line([-2, 6, 3], [-7, 18, 7], .6, .6, 'oak_beam').box([-9, 18, 6], [-5, 19, 9], 'oak_beam').done(); } });
  defineModel({ id: 'vidralia-marco', name: 'Marco', category: 'prop', description: '', params: {}, footprint: () => ({ width: 3.2, depth: 3.2, height: .6 }),
    build() { return new BlueprintBuilder(.1, 'Marco').part('base').cylinder([0, 0, 0], 3, 17, 'sandstone').cylinder([0, 3, 0], 1, 16, 'vidralia_mosaico').cylinder([0, 4, 0], 1, 8, 'copper').done(); } });
}
const forno = (o, x, z, r, h, rot) => o.em(x, z, rot, () => { o.asset('vidralia-forno', { raio: r, altura: h }, { y: -.1, col: false }); o.col(0, 0, r * 2, r * 1.42); o.col(0, 0, r * 1.42, r * 2); o.luz(0, 1.2, r + 1, 0xff8a30, 26, 13); });
const casa = (o, x, z, rot, { w = 5, d = 4.4, cupula = true, cor = 'EBCB98', andares = 1, sem = 1, f = 1 } = {}) => o.em(x, z, rot, () => P.casa(o, { w, d, h: 2.9, teto: 'plano', base: 'B98A54', tipo: 'vidralia-casa', sem, f, andares, mais: { cupula, andares, parede: material('reboco', cor) } }));
/** Construção além da borda: assentada na duna, com alicerce que cobre o desnível. */
const longe = (o, x, z, rot, w, d, fn) => { const y = Math.max(...[[0, 0], [w / 2, d / 2], [-w / 2, d / 2], [w / 2, -d / 2], [-w / 2, -d / 2]].map(([a, b]) => o.mundo.f(x + a, z + b))) - .2; o.em(x, z, rot, () => { o.cx(0, -9, 0, w + .6, 8.94, d + .6, 'C89A5E'); fn(); }, y); };
export default {
  abertura: { titulo: 'Vidrália', texto: 'Hoje à noite, dois jovens daqui serão sorteados para a Vigília, um torneio mortal. Você tem três minutos para treinar.' },
  ceu: { cor: 0xffe2ab, intensidade: 3.1, ceu: 0xcfe6f2, chao: 0xc98f4e, ambiente: 1.9, direcao: [9, 12, 5], fundo: 0xf0cf98, neblina: [38, 105] }, tarde: { cor: 0xff9a4e, fundo: 0xe08a5c, direcao: [14, 4, 5] },
  mundo: { altura: P.plano((x, z) => sm(borda(x, z), 16, 30) * (3 + 4 * n2(x, z, 11)) + (borda(x, z) > 14 ? n2(x, z, 5, 3) * .8 : n2(x, z, 7) * .25), [[0, -7.5, 7.5, 8.3], [9, 13, 1.2]]) },
  terreno: { cor: (x, z, h) => Math.abs(x) < 6.5 && z < 0 && z > -13 ? (Math.floor(x) + Math.floor(z) & 1 ? 'D9B27C' : 'CFA56C') : P.mix('E0B070', 'F2D49A', n2(x, z, 4, 2) * .7 + (Math.sin(z * 1.4 + n2(x, z, 9) * 9) > .7 ? .25 : 0)), lado: () => 'D3A05E' },
  nascer: { x: 0, z: 16, rot: PI }, praca: { x: 0, z: -14, rot: 0 }, sino: { x: 5.4, z: -11.4, rot: -.4 },
  postos: [
    { hab: 'laminas', x: -6.5, z: 6, rot: -PI / 2, nome: 'Bancada de aparo', texto: 'Aparar lâminas de vidro', fazer: (o) => { P.mesa(o, 0, 1.3, { w: 2.4, d: 1 }); for (let i = 0; i < 6; i++) o.cx(-1 + i * .4, .85, 1.3, .1, .05, .6, vidro[i % 5], { ry: i * .3 }); for (let i = 0; i < 4; i++) o.cx(-1 + i * .66, -.15, 2.3, .5, 1.65 + (i % 2) * .4, .08, vidro[i], { rx: -.1 }); o.col(0, 2.3, 2.6, .24, { base: -1, topo: 1.6 }); } },
    { hab: 'tempera', x: -10.4, z: -3.5, rot: -PI / 2, nome: 'Boca do forno', texto: 'Levar a encomenda até a serra', fazer: (o) => { o.cx(-1.1, 0, .9, .1, 1.7, .1, P.FERRO); for (let i = 0; i < 3; i++) P.corda(o, [-1.3 + i * .16, 0, 1.1], [-1.2 + i * .1, 2, .8], .05, 'B9C1CA'); P.barril(o, 1.5, .8); } },
    { hab: 'oficio', x: 7.5, z: 4, rot: PI / 2, nome: 'Cadeira de sopro', texto: 'Bater a lâmina da espada', fazer: (o) => { P.mesa(o, 0, 1.4, { w: 2, d: .9, cor: P.MADE }); P.corda(o, [-.9, 1, 1.4], [.8, 1.15, 1.2], .06, 'B9C1CA'); o.cx(.95, 1, 1.2, .36, .36, .36, 'FFB04A', { brilho: true }); garrafa(o, -.4, .85, 1.6, vidro[0]); garrafa(o, 0, .85, 1.65, vidro[2]); P.fogo(o, 1.8, .1, 1.6, { s: .8, luz: false }); o.cx(1.8, 0, 1.6, .8, .2, .8, P.PEDRA); } },
    { hab: 'pontaria', x: 9, z: 13, rot: PI / 2, nome: 'Varal de garrafas', texto: 'Acertar as garrafas', fazer: (o) => { for (const s of [-1, 1]) o.cx(s * 2, 0, 7, .16, 2.6, .16, P.MADE); o.cx(0, 2.6, 7, 4.3, .14, .14, P.MADE); for (let i = 0; i < 6; i++) { const y = 1.1 + (i % 3) * .35; P.corda(o, [-1.6 + i * .64, 2.6, 7], [-1.6 + i * .64, y + .45, 7], .03, 'E8DCC0'); garrafa(o, -1.6 + i * .64, y, 7, vidro[i % 5]); } o.col(0, 7, 4.3, .2, { topo: 2.6 }); } },
  ],
  moradores: [
    { nome: 'Mestre Cadinho', x: -11, z: -6.4, rot: -PI / 2, faz: 'PickUp', cada: 3, falas: ['Vem, chega perto do forno. Se cair o seu nome hoje, você vai agradecer por ter se acostumado com o calor.', 'Meu avô enterrou um molde antigo na duna do leste, atrás das palmeiras. Se achar, pode ficar.'] },
    { nome: 'Aparadora', x: -8.6, z: 8.4, rot: -PI / 2, faz: 'Attack', cada: 2.6, arma: 'dagger', falas: ['Cuidado com a borda, que esse vidro corta até sem apertar. Quer treinar um pouco na bancada?', 'Segura a faca firme, mas sem apertar demais. Se a mão cansa, você erra o corte.'] },
    { nome: 'Vendedora de contas', x: 12, z: -3.7, rot: 0, faz: null, falas: ['Fiz uma pulseira pra cada um que vai pro sorteio hoje. Escolhe uma cor, é de graça.', 'A capital compra quase tudo o que a gente faz aqui. Pena que paga tão pouco.'] },
    { nome: 'Carregador de areia', x: 2, z: 9, faz: 'anda', rota: [[3, 10], [12, 9], [4, 2], [-3, 10]], falas: ['Já carreguei trinta sacos de areia hoje. É melhor do que ficar pensando no sorteio.', 'Se o sol apertar, anda pela sombra dos fornos. E bebe água antes da cerimônia.'] },
    { nome: 'Menina dos cacos', x: -2.4, z: 3, rot: .6, faz: 'Sit', cfg: { height: 'short' }, falas: ['Eu junto os cacos por cor. Minha mãe deixa, mas só se eu usar luva.', 'Outro dia eu subi no forno velho e vi uns riscos na parede de trás. Vai lá ver!'] },
    { nome: 'Vigia do lampião', x: 4, z: -8.5, faz: 'anda', rota: [[4, -8], [-4, -8], [-4, -3], [4, -3]], falas: ['Tô arrumando as lanternas pra cerimônia. Minha filha já tem idade pra ir pro sorteio, então nem dormi direito.', 'Quando terminar de treinar, pode tocar o sino ali. Aí a gente começa a cerimônia.'] },
    { nome: 'Sopradora', x: 11.4, z: 5.8, rot: -2.2, faz: 'PickUp', cada: 3.4, falas: ['Pra soprar vidro, a gente solta o ar bem devagar. Ajuda quando bate o nervoso também.', 'Tá com medo do sorteio? Eu também ficava. Respira fundo e solta o ar aos poucos.'] },
  ],
  bichos: [{ tipo: 'quadruped', preset: 'fox', cfg: { fur: 'E0B070', earShape: 'long' }, x: 15, z: 3, raio: 3, escala: .7 }],
  descobertas: [
    { x: 18.4, z: -8, texto: 'Desenterrar o molde', achado: 'Um molde de barro para fazer lâminas curvas. A borda ainda está afiada.', dica: 'Na arena, procure sucata e vidro quebrado: também servem para cortar.', hab: 'laminas' },
    { x: -18.6, z: -10.5, texto: 'Olhar atrás do forno velho', achado: 'Na parede há um risco para cada Vigília, com o nome de quem foi. O último risco ainda está sem nome.', dica: 'Pedra que tomou sol guarda calor: durma perto de uma para passar menos frio.', hab: 'tempera' },
  ],
  construir(o) {
    forno(o, -14.6, -3.5, 3, 8.6, PI / 2); forno(o, -15.4, -10.8, 2.3, 6.8, PI / 2 - .4);
    casa(o, 13, -7.5, 0, { sem: 2 }); casa(o, 14.5, 1, -PI / 2, { w: 4.8, cupula: false, cor: 'E3B98A', sem: 4 }); casa(o, -13, 14.5, PI / 2 + .4, { cor: 'F0D8AC', sem: 1 }); casa(o, 15, 18.4, PI, { cupula: false, andares: 2, cor: 'E8C48E', sem: 4, f: 2 }); casa(o, -5, 20, PI, { w: 4.6, cor: 'E6BF94', sem: 5, f: 2 });
    o.em(0, 7, 0, () => { o.asset('vidralia-marco', {}, { y: 0, col: false }); o.cx(0, -.6, 0, 2.4, .6, 2.4, 'B98A54'); o.col(0, 0, 3, 3, { base: -1, topo: .4 }); estilhaco(o, 0, 0, 5, vidro[0], .06, .05); estilhaco(o, .7, .3, 3.4, vidro[1], .1, -.2); estilhaco(o, -.7, .1, 3.8, vidro[2], -.08, .2); estilhaco(o, .1, -.7, 2.8, vidro[3], -.25, 0); estilhaco(o, -.2, .8, 2.2, vidro[4], .28, .1); o.colC(0, 0, 1.1); });
    o.em(12, -2.2, 0, () => P.banca(o, { cores: ['4FB3BF', 'F6E3B4'], bens: 'potions' })); o.em(-6, 13, PI / 2, () => P.banca(o, { cores: ['E0A458', 'F6E3B4'], bens: 'pottery' }));
    for (const [x, z, h] of [[17, -9.5, 4], [19, -6.4, 3.4], [-19, 6, 4.4], [9, 19, 3.6], [-9, 17.4, 3.8]]) P.arvore(o, x, z, { especie: 'palm', h: h + 1, sem: Math.abs(x | 0), f: 2 });
    // pátio dos fornos: lenha, areia peneirada, frascos prontos para a viagem
    const solta = (id, par, x, z, rot, col, op) => { o.asset(id, par, { x, z, rot, col: false, ...op }); if (col) o.em(x, z, rot, () => o.col(0, 0, col[0], col[1], { base: -1, topo: col[2] })); };
    solta('woodpile', { width: 2 }, -13.2, .7, PI / 2 + .1, [2.2, 1, 1]); solta('vidralia-areia', { cor: material('reboco', 'F2D9A4') }, -17.6, 1.4, .4, [2.2, 2, .9]); solta('vidralia-areia', { cor: material('reboco', 'EBC78C') }, 10.6, 7.6, 2.6, [2, 1.8, .9], { esc: .8 });
    solta('cart', { load: 'potions' }, -9.4, -11.6, .5, [1.7, 2.6, 1.3]); solta('shelf', { content: 'potions', width: 1.8 }, 11.8, 2.6, -PI / 2, [1.8, .5, 1.8]); solta('shelf', { content: 'pottery', width: 1.6 }, 11.7, -.4, -PI / 2, [1.6, .5, 1.8]);
    solta('rock-pool', { size: 4 }, -16.2, 6.4, 0, null); o.colC(-16.2, 6.4, 1.8, { base: -1, topo: 1 }); for (const [x, z] of [[-18.2, 7.6], [-14.6, 8.2], [-17.6, 4.6]]) o.asset('reeds', { height: 1.3, seed: 1 }, { x, z, rot: x, col: false });
    P.caixote(o, -8.6, -9.4, .75, 0, .3, 'potions'); P.caixote(o, 10, -1.2, .7, 0, .2, 'potions'); P.barril(o, -11.6, -8.6, 0, 'water'); P.caixote(o, 16.8, 15.2, .8, 0, .1, 'pottery');
    for (const [x, z] of [[-9, 9.6], [-9.6, 10.4], [9.8, 6.4], [4.4, 14]]) P.saco(o, x, z, 0, 'E8CC90', x < -9.2); for (const [x, z, p] of [[10.4, -5, 'cactus'], [15.6, -4.8, 'palm'], [-10.4, 12, 'cactus']]) P.vaso(o, x, z, { planta: p, cor: 'E07A5A' });
    // vegetação seca e pedras, fora dos caminhos
    for (const [x, z, h, e] of [[19.6, 5, 3, 'saguaro'], [-21, 18.4, 3.4, 'saguaro'], [20, -14.5, 2.6, 'saguaro'], [-20.4, -5.4, 1, 'prickly-pear'], [19, 9.4, .9, 'prickly-pear'], [-9.6, -18.6, 1.1, 'prickly-pear'], [11.4, -17.6, .9, 'prickly-pear'], [5.4, 20.6, 1, 'prickly-pear']]) { o.asset('cactus', { style: e, height: h }, { x, z, rot: x, col: false }); o.colC(x, z, h > 2 ? .35 : .55, { base: -1, topo: 6 }); }
    for (const [x, z, e, q] of [[-20.6, 1.6, 1.5, 'sandstone'], [20.2, 1.8, 1.9, 'sandstone'], [-12.4, -17.4, 1.7, 'sandstone'], [14, -14.6, 1.4, 'cluster'], [-17, 19.6, 1.8, 'sandstone']]) P.pedra(o, x, z, e, Math.abs(x) | 0, -.15, q);
    const livre = (x, z) => borda(x, z) < 25 && Math.hypot(x, z - 7) > 3.4 && !(Math.abs(x) < 8.4 && z < 1) && !(Math.abs(x) < 4 && z > 0) && !(x > 8 && z > 11 && z < 15) && Math.hypot(x + 14.8, z + 7) > 7.4 && this.postos.every((p) => Math.hypot(x - p.x, z - p.z) > 1.8);
    P.relva(o, [['grass-tuft', { style: 'dry', height: .4 }, 48], ['grass-tuft', { style: 'wheat', height: .55 }, 26], ['bush', { style: 'dry', size: .7 }, 4], ['rock', { style: 'sandstone', size: .3 }, 26]], livre, { sem: 3 });
    // além da borda: o bairro dos fornos sobre as dunas, um arco de arenito e morros vermelhos
    for (const [x, z, r, w, op] of [[-31, -19, .9, 7, { andares: 2, sem: 2 }], [-33, 3, 1.4, 6, { cor: 'E3B98A', sem: 1 }], [-28.5, 21, 2.2, 6, { cupula: false, andares: 2, sem: 4 }], [30, -16, -.8, 7, { andares: 2, sem: 2 }], [32, 9, -1.6, 6, { cor: 'E3B98A', sem: 2 }], [-13, -31, .3, 6, { cupula: false, sem: 4 }]]) longe(o, x, z, r, w, w - 1, () => casa(o, 0, 0, 0, { w, d: w - 1, f: 2, ...op }));
    for (const [x, z, r, h] of [[-35, -9, 3, 9.5], [-26.5, -27, 2.4, 7.5], [27, 25, 2.4, 7.5]]) longe(o, x, z, Math.atan2(-x, -z), 6, 6, () => o.asset('vidralia-forno', { raio: r, altura: h }, { y: -.1, col: false, f: 2 }));
    for (const [x, z, id, par, e] of [[15, -34, 'rock', { style: 'arch', size: 9, stone: 'sand_rock' }, 1.3], [-46, -34, 'rock', { style: 'red', size: 9 }, 1.8], [47, -30, 'rock', { style: 'red', size: 9, seed: 2 }, 2], [44, 26, 'rock', { style: 'sandstone', size: 9 }, 1.6], [-44, 34, 'rock', { style: 'red', size: 9, seed: 3 }, 1.7]]) o.asset(id, par, { x, z, y: o.mundo.f(x, z) - .8, rot: x > 0 ? .3 : 1, esc: e, col: false, f: 2 });
    for (const [x, z, h] of [[26, -8, 5], [28.5, -5.5, 4], [-27, 12, 5], [-25.4, 9, 4], [25, 15.5, 5], [-20, 28, 4], [4, -29, 5], [-22, -23, 4]]) o.asset('tree', { species: 'palm', height: h, seed: 1 + h % 2 }, { x, z, y: o.mundo.f(x, z) - .3, rot: x, col: false, f: 2 });
    for (const [x, z] of [[25, 2], [-26, -13], [22, 24], [-24, 26], [24, -22], [-8, 27]]) o.asset('cactus', { height: 3.4, seed: 2 }, { x, z, y: o.mundo.f(x, z) - .3, rot: z, col: false, f: 2 });
    o.em(18.7, -8.2, .5, () => { o.cx(0, -.2, 0, 1.3, .34, 1, 'E8CC90'); o.cx(0, .1, 0, .8, .14, .4, 'B5613C', { rz: .12 }); o.cx(0, .2, 0, .6, .08, .16, '7A3E28', { rz: .12 }); });   // molde meio enterrado
    o.em(-17.9, -10.9, PI / 2 + PI, () => { o.cx(0, -.2, 0, 1.6, 1.7, .2, '8A4A30'); for (let i = 0; i < 9; i++) o.cx(-.6 + (i % 5) * .3, .3 + Math.floor(i / 5) * .55, .1, .05, .36, .03, 'F0D0A8'); });   // riscos da parede de trás
    for (const s of [-1, 1]) { P.poste(o, s * 7.4, -8, { cor: 'FFC870' }); P.poste(o, s * 7.4, -1, { cor: 'FFC870' }); } P.varal(o, [-7.4, 2.6, -1], [7.4, 2.6, -1], ['4FB3BF', 'F2C14E', 'E07A5A']); P.varal(o, [-7.4, 2.6, -8], [7.4, 2.6, -8], ['F2C14E', '4FB3BF']);
  },
  ar: (c) => [P.CLIMAS.poeira(c), P.CLIMAS.brasas(c, [{ x: -11, y: 1.4, z: -3.5 }, { x: -14.6, y: 8.4, z: -3.5 }])],
  arauto: 'Que cidade linda, Vidrália! Só não encostei em nada, porque vi o preço das taças.',
  adeus: { nome: 'Mestre Cadinho', cfg: { hair: 'bald', accessories: ['beard'], hairColor: 'E8E8EE' }, falas: ['Eu queria dizer que vai dar tudo certo, mas não sei. Só sei que você aprende rápido.', 'Leva alguma coisa daqui, pra lembrar da gente.'], objeto: 'uma lasca azul do primeiro forno, presa num cordão' },
};
