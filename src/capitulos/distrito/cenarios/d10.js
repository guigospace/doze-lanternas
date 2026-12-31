// Cavalgar — estepe com currais e cavalos.
import * as P from './comum.js';
import { defineModel, defineTexture, hasGenerator, BlueprintBuilder } from 'guigo-voxel-world-creator';
import { material } from '../../../core/cenario.js';
const { sm, n2, borda, PI } = P;
const T = 'A8743E', V = '4F7A5B', E = 'E8D9A8';
// ---- iurta própria de Cavalgar, feita com as ferramentas do pacote: feltro sobre treliça, faixa bordada, cordas, aro no topo e porta pintada para +Z ----
if (!hasGenerator('cavalgar-iurta')) {
  defineTexture({ id: 'cavalgar_faixa', pattern: 'image', colors: ['#E8D9A8', '#A8743E', '#B8432E'], options: { width: 8, pixels: ['1', '1', '1', '1', '1', '1', '1', '1', '0', '0', '2', '2', '0', '0', '1', '1', '0', '2', '2', '2', '2', '0', '0', '1', '0', '0', '2', '2', '0', '0', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1'].map(Number) } });
  defineModel({ id: 'cavalgar-iurta', name: 'Iurta', category: 'building', description: '', params: { raio: { type: 'number', default: 2.8, min: 1.5, max: 5, description: '' }, teto: { type: 'texture', default: 'canvas', description: '' }, pano: { type: 'texture', default: 'canvas', description: '' }, barra: { type: 'texture', default: 'cloth_red', description: '' } }, footprint: (p) => ({ width: p.raio * 2 + .6, depth: p.raio * 2 + .6, height: p.raio * .6 + 2.6 }),
    build(p) {
      const b = new BlueprintBuilder(.1, 'Iurta'), r = b.v(p.raio), h = 19, k = Math.round(r * .55);
      b.part('base').cylinder([0, 0, 0], 1, r + 1, 'old_planks'); b.part('parede').cylinder([0, 1, 0], h - 1, r, p.pano).cylinder([0, 3, 0], 1, r + 1, 'wicker').cylinder([0, 9, 0], 1, r + 1, 'wicker').cylinder([0, 13, 0], 5, r + 1, 'cavalgar_faixa');
      b.part('teto'); for (let i = 0; i <= k; i++) { const q = r + 2 - (r - 3) * (i / k) ** 1.25; b.cylinder([0, h + i, 0], 1, Math.round(q * 2) / 2, i < 2 || i === Math.round(k * .55) ? p.barra : p.teto); }
      b.part('aro').cylinder([0, h + k + 1, 0], 2, 5, 'dark_oak_beam').cylinder([0, h + k + 3, 0], 1, 3, p.barra);
      b.part('cordas'); for (let i = 0; i < 8; i++) { const a = (i + .5) * PI / 4, c = Math.cos(a), s = Math.sin(a); b.line([c * (r + 2), h, s * (r + 2)], [c * (r + 5), 0, s * (r + 5)], .5, .5, 'wicker'); }
      b.part('porta').box([-7, 0, r - 5], [7, 18, r + 3], 'dark_oak_planks').box([-5, 1, r + 2], [5, 16, r + 4], 'painted_boards_red').box([-1, 1, r + 3], [0, 16, r + 5], 'dark_oak_beam').box([-4, 8, r + 4], [-2, 10, r + 5], 'gold').box([1, 8, r + 4], [3, 10, r + 5], 'gold').box([-9, 17, r - 3], [9, 19, r + 5], 'dark_oak_beam');
      return b.done();
    } });
}
const iurta = (o, x, z, r, c, rot, op = {}) => o.asset('cavalgar-iurta', { raio: 2.8, teto: material('reboco', c), pano: material('reboco', E), barra: material('reboco', c === 'B8432E' ? T : 'B8432E') }, { x, z, rot, esc: r / 2.8, col: r + .1, ...op });
const curral = (o, x, z, w, d, vao, estilo = 'wood') => { const c = (a, b, e, f) => P.cerca(o, x + a * w / 2, z + b * d / 2, x + e * w / 2, z + f * d / 2, { estilo }), v = vao / w * 2; c(-1, -1, 1, -1); c(-1, -1, -1, 1); c(1, -1, 1, 1); c(-1, 1, -v, 1); c(v, 1, 1, 1); };
const ovelha = { build: 'heavy', body: 20, legs: 8, neck: 2, muzzle: 'short', earShape: 'droopy', mane: 'ruff', maneColor: 'F2EAD8', paws: 'hooves', fur: 'EFE6D2', belly: '4A403A', tail: 1, tailStyle: 'stub', horns: 'none' };
export default {
  abertura: { titulo: 'Cavalgar', texto: 'Hoje à noite, dois jovens daqui serão sorteados para a Vigília, um torneio mortal. Você tem três minutos para treinar.' },
  ceu: { cor: 0xffeecb, intensidade: 3, ceu: 0xc2dcf2, chao: 0xa09a5a, ambiente: 1.9, direcao: [9, 11, -5], fundo: 0xcfdde0, neblina: [48, 140] }, tarde: { cor: 0xff8a48, fundo: 0xe8a070, direcao: [14, 3.6, -5] },
  mundo: { altura: P.plano((x, z) => sm(borda(x, z), 17, 46) * n2(x, z, 15) * 9 + n2(x, z, 11, 3) * .4 + sm(Math.hypot(x + 60, z + 50), 40, 0) * 14, [[0, -7.6, 5.9, 8], [11, -3, 5.6, 5.6], [4.6, 9.6, 1.1], [-5.4, 13.6, 1.1], [15, 9, 1.1], [-9.6, 2, 1.1], [21.6, -4, 4.6, 6.6, .25], [-16.4, 5, 3.3], [17, 5.4, 3.1], [9.8, 17.4, 3.4], [-9.6, 18.4, 3.1], [16.4, -14.6, 3.9], [-11, -16.4, 3.4]]) },
  terreno: { cor: (x, z, h) => (Math.abs(x) < 6 && z < 1 && z > -11) || (Math.abs(x - 11) < 5.4 && Math.abs(z + 3) < 5.4) ? P.mix('B8965E', 'A8844E', n2(x, z, 2)) : P.mix('A9AE58', 'CFC67A', n2(x, z, 5) + (n2(x, z, 1.4, 2) > .66 ? .35 : 0)), lado: () => '9A7E4A' },
  nascer: { x: 0, z: 17, rot: PI }, praca: { x: 0, z: -14, rot: 0 }, sino: { x: 5.4, z: -11.4, rot: -.4 }, palanque: 'A9764E',
  postos: [
    { hab: 'hastes', x: -9.6, z: 2, rot: -PI / 2, nome: 'Argolas de lança', texto: 'Passar a lança na argola', fazer: (o) => { for (const [i, x] of [-1.4, 0, 1.4].entries()) { o.cx(x, 0, 3 + i, .14, 2.4, .14, P.MADE); o.cx(x + .3, 2.3, 3 + i, .7, .1, .1, P.MADE); o.viva(x + .6, 2.2, 3 + i, (p) => { p.cx(0, -.4, 0, .04, .4, .04, E); for (const [a, b, w, h] of [[0, -.46, .44, .08], [0, -.86, .44, .08], [-.2, -.82, .08, .4], [.2, -.82, .08, .4]]) p.cx(a, b, 0, w, h, .08, 'D8A83A'); }, (m, t) => { m.rotation.x = Math.sin(t * 1.4 + i) * .3; }); o.colC(x, 3 + i, .12); } for (let i = 0; i < 4; i++) P.corda(o, [-1.9 + i * .12, 0, .6], [-1.8 + i * .12, 2.7, 1], .05, P.MADC); } },
    { hab: 'forca', x: 4.6, z: 9.6, rot: PI / 2, nome: 'Pilha de fardos', texto: 'Rachar lenha para as tendas', fazer: (o) => { for (const [x, y, z] of [[-1, 0, 1.6], [0, 0, 1.6], [1, 0, 1.6], [-.5, .7, 1.6], [.5, .7, 1.6], [0, 1.4, 1.6]]) { o.cx(x, y, 1.6, .94, .68, .8, y ? 'D9C06A' : 'C9AE58'); o.cx(x, y + .02, 1.6, .08, .68, .84, P.MADE); } o.col(0, 1.6, 3, .9, { base: -1, topo: 2 }); P.cepo(o, 2.2, 1.3); } },
    { hab: 'pontaria', x: -5.4, z: 13.6, rot: -PI / 2 + .3, nome: 'Alvos de palha', texto: 'Atirar em movimento', fazer: (o) => { P.alvo(o, -1.6, 7, PI, { cor: V }); P.alvo(o, .4, 8.4, PI, { h: 1.6, cor: V }); P.alvo(o, 2.2, 7, PI, { cor: V }); P.cerca(o, -1.6, 1, 1.6, 1, { h: .7 }); } },
    { hab: 'forrageio', x: 15, z: 9, rot: PI / 2, nome: 'Moita das raízes', texto: 'Rastrear e desenterrar', fazer: (o) => { for (let i = 0; i < 9; i++) { const x = -1.6 + (i * .83) % 3.4, z = 1.3 + (i * .57) % 1.8; o.cx(x, 0, z, .5, .5 + (i % 3) * .16, .5, i % 2 ? '7E8A4A' : '8F9A56'); if (i % 3 === 0) o.cx(x, .6, z, .16, .14, .16, 'B8432E'); } for (const x of [-.8, .3]) { o.cx(x, -.02, .9, .4, .08, .3, '6A4A2E'); o.cx(x, .04, .9, .1, .16, .1, 'E8D0A0'); } } },
  ],
  moradores: [
    { nome: 'Domadora Estribo', x: 9.6, z: 3.8, rot: 2.8, faz: 'PickUp', cada: 3.4, cfg: { hair: 'twinBraids', headwear: 'hunterHat', headwearColor1: T }, falas: ['Não puxa a rédea com força. Fala baixinho com o cavalo que ele vai aonde você quer.', 'O baio não deixa ninguém chegar perto, só você. Vai lá fazer um carinho nele.'] },
    { nome: 'Lanceiro', x: -8, z: 5.4, rot: -PI / 2, faz: 'Attack', cada: 2.6, arma: 'spear', falas: ['Antes de estocar, firma bem o pé. Sem apoio, o golpe não tem força.', 'A lança é boa porque deixa o outro longe de você. Não deixa ele chegar perto.'] },
    { nome: 'Pastora', x: -12, z: -7, faz: 'anda', rota: [[-12, -6], [-15, -2], [-10, -3], [-13, -9]], arma: 'staff', falas: ['Eu conto as ovelhas antes de dormir. Hoje acho que nem isso vai adiantar.', 'Tem uma sela velha na pedra do marco, lá a oeste. O pessoal diz que dá azar mexer, mas eu não ligo.'] },
    { nome: 'Enfardador', x: 5, z: 13, rot: 2, faz: 'PickUp', cada: 2.2, falas: ['Pra levantar fardo, dobra o joelho e deixa as costas retas. Senão amanhã você não anda.', 'Tô adiantando o serviço. Depois do sorteio ninguém vai ter cabeça pra trabalhar.'] },
    { nome: 'Velho do fogo', x: -1.6, z: 6.6, rot: .8, faz: 'Sit', cfg: { accessories: ['beard'], hairColor: 'D2D2DA' }, falas: ['Senta aqui um pouco, tem chá quente. Dá tempo antes da cerimônia.', 'Meu irmão foi pra Vigília quando a gente era novo. Eu ainda acendo o fogo pra ele toda noite.'] },
    { nome: 'Rastreador', x: 14, z: 12.6, rot: 1.8, faz: 'PickUp', cada: 3, falas: ['Olha o capim: ele fica deitado pro lado que a pessoa foi. Dá pra seguir qualquer um assim.', 'Achei umas pegadas estranhas atrás da iurta grande. Segue elas, você leva jeito.'] },
  ],
  bichos: [{ tipo: 'quadruped', preset: 'horse', x: 10, z: -3, raio: 3 }, { tipo: 'quadruped', preset: 'horse', cfg: { fur: '5A4032', belly: '6A4E3C', maneColor: '2A1E1A' }, x: 13, z: -4.6, raio: 2.4 }, { tipo: 'quadruped', preset: 'horse', cfg: { fur: 'D8CDB8', belly: 'E8E0D0', maneColor: 'F4F0E8', coat: 'patches', coatColor: 'A5683A' }, x: 5.6, z: 5.6, rot: 1.2, colide: .7 }, { tipo: 'quadruped', preset: 'dog', cfg: ovelha, x: -14, z: -8, raio: 2.6 }, { tipo: 'quadruped', preset: 'dog', cfg: ovelha, x: -12, z: -4.6, raio: 2.6 }, { tipo: 'quadruped', preset: 'dog', cfg: { ...ovelha, fur: '6A5A50' }, x: -15, z: -4, raio: 2.4 }],
  descobertas: [
    { x: -19.4, z: 11.6, texto: 'Erguer a sela do marco', achado: 'Embaixo da sela há uma trança de crina com doze nós, um para cada pessoa que partiu e não voltou.', dica: 'Em campo aberto, evite correr: dá para ver você de muito longe.', hab: 'hastes' },
    { x: 19.6, z: -12.8, texto: 'Seguir as pegadas', achado: 'As pegadas levam a um esconderijo com água, carne seca e um bilhete: "Ainda não é hora de fugir".', dica: 'No fim da tarde, siga os animais: eles costumam ir até a água.', hab: 'forrageio' },
  ],
  construir(o, { cena }) {
    // currais: cavalos à direita, com a estrebaria encostada; ovelhas à esquerda, em cerca trançada
    curral(o, 11, -3, 11, 11, 1.1); curral(o, -13, -6, 9, 9, 1, 'wattle'); o.asset('fence-gate', { width: 2.2, open: true, lintel: true }, { x: 11, z: 2.5, col: false });
    o.asset('stable', { stalls: 3, depth: 5, style: 'log', door: 'closed', roofTexture: material('tabua', T), seed: 2 }, { x: 21.6, z: -4, rot: -PI / 2 });
    for (const [x, z, r] of [[15.4, -7.8, 0], [15.9, -3, -PI / 2], [-9.1, -7, -PI / 2]]) o.asset('feed-trough', {}, { x, z, rot: r, esc: 1.3, col: [1.5, .7, .9] });
    iurta(o, -16.4, 5, 2.8, V, PI / 2); iurta(o, 17, 5.4, 2.6, 'B8432E', -PI / 2); iurta(o, 9.8, 17.4, 2.8, T, PI + .3); iurta(o, -9.6, 18.4, 2.5, 'B8432E', PI - .4); iurta(o, 16.4, -14.6, 3.3, V, -.7); iurta(o, -11, -16.4, 2.8, T, .6);
    // roda do fogo: panela no tripé, troncos para sentar
    o.em(-.2, 8, 0, () => { o.asset('campfire', { lit: false, cooking: 'pot', radius: .8 }, { y: 0, col: false }); P.fogo(o, 0, .12, 0, { s: .8 }); o.colC(0, 0, .85, { topo: 2 }); }); for (const [x, z, r] of [[2, 8.6, -PI / 2 - .2], [-2.3, 9.2, PI / 2 + .5]]) o.asset('bench', { style: 'log' }, { x, z, rot: r });
    // marco de pedra com a sela esquecida
    o.asset('standing-stone', { height: 3, style: 'menhir', runes: 'none' }, { x: -20.3, z: 12.4, rot: .3, col: .7 }); o.em(-19.9, 13.4, .5, () => { o.cx(0, 0, 0, .5, .42, .7, P.MADE); o.cx(0, .42, 0, .56, .12, .8, '6A3A22'); o.cx(0, .54, .3, .44, .16, .14, '8A4A2C'); o.cx(0, .54, -.32, .3, .2, .12, '8A4A2C'); for (const s of [-1, 1]) { o.cx(s * .31, .12, 0, .08, .32, .4, '6A3A22'); o.cx(s * .33, .02, 0, .06, .1, .16, P.FERRO); } });
    // carroças, feno e a lida do couro e da carne
    o.asset('cart', { load: 'hay' }, { x: 9.8, z: 11.9, rot: PI / 2 + .15 }); o.asset('cart', { covered: true, load: 'cloth' }, { x: -20, z: -2.6, rot: .12 }); o.asset('haystack', { style: 'round' }, { x: -16.4, z: -9.2, rot: .4 }); o.asset('haystack', { size: 2.4 }, { x: 18.6, z: 1.2, esc: .8, col: .9 }); o.asset('haystack', { style: 'bales' }, { x: 15.2, z: 1.6, rot: PI });
    o.asset('hide-frame', { hide: material('pano', '9A6A42') }, { x: -13.4, z: 9, rot: PI / 2 + .5 }); o.asset('hide-frame', { hide: material('pano', 'C9A47A') }, { x: 13.8, z: 16.4, rot: PI + .4 }); o.asset('drying-rack', { hanging: 'meat' }, { x: 5.4, z: 19.6, rot: PI - .3 }); o.asset('drying-rack', { hanging: 'laundry' }, { x: -15.6, z: 15.6, rot: .9 });
    P.barril(o, 13.7, 3.6); P.saco(o, -13.6, 2.6); P.caixote(o, -13.4, 3.5, .7, 0, .3, 'cloth');
    // capim da estepe, moitas secas e flores do campo
    const longe = P.longe([...this.postos, { x: -.2, z: 8 }], 1.7), livre = (x, z) => longe(x, z) && !(Math.abs(x) < 6.6 && z < 1.4) && !(Math.abs(x - 11) < 5.6 && Math.abs(z + 3) < 5.6) && !(x > 17 && Math.abs(z + 4) < 6.6);
    P.relva(o, [['grass-tuft', { style: 'dry', height: .5 }, 90], ['grass-tuft', { style: 'wheat', height: .7 }, 36], ['flowers', { kind: 'poppy' }, 12], ['bush', { style: 'dry', size: 1 }, 7]], livre, { sem: 4, raio: 23 });
    for (let i = 0; i < 7; i++) o.em(18 + i * .5, -10.4 - i * .7, -.6, () => { for (const [a, b] of [[-.1, 0], [.1, .12]]) o.cx(a, 0, b, .1, .015, .16, '7A6238'); });   // pegadas
    for (const [x, z, e] of [[-6.6, -1.4, 1], [18.6, 13, 1.6], [-18.6, -14, 1.8], [2.8, 20, 1.2]]) P.pedra(o, x, z, e, Math.abs(z) | 0);
    P.arvore(o, -19.6, 18.6, { especie: 'acacia', h: 6, folha: '8E9A4A', f: 2, sem: 2, esc: .85 }); P.arvore(o, 20.4, 18.6, { especie: 'acacia', h: 6, folha: '8E9A4A', f: 2, sem: 2 });
    for (const [x, z, c] of [[-6.4, -3], [6.2, -8.8], [-6.4, -10], [2.6, 3.4]].map((a, i) => [...a, ['B8432E', V, E, T][i]])) { P.poste(o, x, z, { cor: 'FFC060' }); o.viva(x, 4.6, z, (p) => { for (let i = 0; i < 5; i++) p.cx(.22 + i * .4, -.5 + i * .05, 0, .42, .9 - i * .14, .04, i % 2 ? E : c); }, (m, t) => { m.rotation.y = Math.sin(t * 1.3 + z) * .3 + .3; m.scale.x = .94 + .06 * Math.sin(t * 5 + x); }); o.cx(x, 0, z, .1, 5, .1, P.MADE); }
    // estepe em volta: outro acampamento, manadas soltas e árvores esparsas
    P.fundo(o, cena, (f, alt) => {
      const em = (id, op, x, z, rot, mais = {}) => f.asset(id, op, { x, z, y: alt(x, z) - .12, rot, f: 2, ...mais });
      for (const [x, z, r, c] of [[-30, 27, 2.8, V], [-36, 21, 2.6, 'B8432E'], [33, 24, 2.8, T], [27, -30, 3, 'B8432E'], [-28, -27, 2.8, V], [6, 34, 2.8, 'B8432E']]) iurta(f, x, z, r, c, Math.atan2(-x, -z), { y: alt(x, z) - .3, f: 2 });
      for (const [x, z, r, k] of [[-29, 4, 1, 'horse'], [-32, 1, 2.4, 'horse'], [-27, -2, .2, 'horse'], [-33, 7, 4, 'horse'], [30, 9, 1.2, 'horse'], [33, 12, 3, 'horse'], [28, 14, 5, 'horse'], [10, 28, 2, 'sheep'], [12, 30, 3, 'sheep'], [14, 27, .4, 'sheep'], [-3, 29, 4, 'sheep'], [-6, 31, 1, 'sheep'], [-14, 30, 1, 'cow'], [-17, 33, 2.4, 'cow'], [6, -30, 1, 'horse'], [-9, -29, 2, 'horse'], [-6, -32, .3, 'horse']]) em('farm-animal', { kind: k, seed: 1 + Math.abs(x) % 3 }, x, z, r);
      for (const [x, z, h] of [[-26, 14, 6], [27, 3, 5], [38, 2, 7], [-40, -8, 7], [18, 30, 6], [-22, 38, 7], [14, -34, 6], [-18, -34, 6], [30, -12, 6]]) em('tree', { species: 'acacia', height: 6, leaves: material('folha', '8E9A4A'), seed: 1 }, x, z, x, { f: 4, esc: h / 6 });
      em('cart', { load: 'hay' }, -26, 21, 1); em('tent', { style: 'ridge', cloth: material('pano', E), trim: material('pano', V) }, 28, 20, -2); em('haystack', {}, 30, 0, 0); em('haystack', {}, 29.6, -8, 1); P.espalhar(150, (x, z) => P.borda(x, z) > 23, (x, z, r) => em('grass-tuft', { style: r() > .5 ? 'dry' : 'wheat', height: .7, seed: 1 }, x, z, r() * 6, { esc: 1.3 + r() }), { raio: 42, sem: 6 });
      for (const [x, z, e] of [[-25, -12, 2.4], [25, 23, 2], [-34, -16, 3], [8, -28, 2.6], [40, 12, 3]]) em('rock', { size: e, style: 'cluster' }, x, z, x);
    });
  },
  ar: (c) => [P.CLIMAS.poeira(c, 'E8DCA0'), P.CLIMAS.fumaca(c, [{ x: -.2, y: 2.2, z: 8 }], 'C9C4BC', 14)],
  arauto: 'Cavalgar! Um cavalo de vocês comeu a manga do meu casaco. Eu nem gostava dela mesmo.',
  adeus: { nome: 'Domadora Estribo', cfg: { hair: 'twinBraids', headwear: 'hunterHat', headwearColor1: T }, falas: ['O baio tá agitado desde que anoiteceu. Acho que ele percebeu que você vai embora.', 'Toma, leva uma coisa daqui. Eu cuido dele até você voltar.'], objeto: 'uma trança de crina do cavalo baio' },
};
