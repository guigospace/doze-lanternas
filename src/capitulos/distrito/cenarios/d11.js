// Gélida — serrarias de gelo na geleira.
import * as P from './comum.js';
import { defineTexture, hasTexture } from 'guigo-voxel-world-creator';
import { material } from '../../../core/cenario.js';
const { sm, n2, borda, PI } = P;
const G1 = '8FB8D4', G2 = '35506B', N = 'F2F7FA';
const bloco = (o, x, y, z, w = 1, h = .8, d = .8, r = 0) => { o.cx(x, y, z, w, h, d, P.mix(G1, 'C9E4F2', P.hash(x * 9 | 0, y * 9 | 0, z * 9 | 0)), { ry: r }); o.cx(x, y + h, z, w * .94, .05, d * .94, N, { ry: r }); };
// telhado sob a neve: branco, só com a sombra das telhas
if (!hasTexture('gelida_telhado')) defineTexture({ id: 'gelida_telhado', pattern: 'shingles', colors: ['#EAF1F6', '#F6FAFC', '#FFFFFF', '#C4D6E4'], accent: '#8FA9BF', options: { width: 6, height: 4 } });
const NEVADO = 'gelida_telhado', pinho = (o, x, z, h, sem = 1, op = {}) => { o.asset('tree', { species: 'pine', height: 8, snow: true, leaves: material('folha', '3A5A5A'), seed: sem }, { x, z, esc: h / 8, col: .4, ...op }); };
export default {
  abertura: { titulo: 'Gélida', texto: 'Hoje à noite, dois jovens daqui serão sorteados para a Vigília, um torneio mortal. Você tem três minutos para treinar.' },
  ceu: { cor: 0xeaf4ff, intensidade: 2.3, ceu: 0xb8d4ec, chao: 0x7a94ac, ambiente: 2, direcao: [-9, 8, 6], fundo: 0xb4ccde, neblina: [24, 85] }, tarde: { cor: 0xffa8a0, fundo: 0x8a9ac4, direcao: [-13, 3.4, 7] },
  mundo: { altura: P.plano((x, z) => { const poco = Math.hypot(x - 12, z - 7); if (poco < 4.2) return -.5 - sm(-poco, -4.2, -2) * 2; return sm(borda(x, z), 20.5, 24) * (5 + Math.floor(n2(x, z, 5) * 5) * 1.6) + sm(borda(x, z), 26, 50) * 10 + n2(x, z, 6) * .3; }, [[14.4, 2.4, .9], [0, -7.5, 7.4, 8], [-4.6, 7, 1.1], [9.4, 12.4, 1.1], [-12, -1.4, 1.1], [-16.4, 12.2, 1.5], [-17.6, -6, 1.5]]), agua: -.35, fundo: .5 },
  terreno: { cor: (x, z, h) => h < -.2 ? '4A7A98' : Math.hypot(x - 12, z - 7) < 5.6 ? 'C4DCEA' : h > 3 ? P.mix(N, 'DCE8F2', n2(x, z, 3)) : P.mix('E4EEF5', 'F6FAFC', n2(x, z, 4)), lado: () => '86B4D2' }, agua: { cor: '2A5A78', opacidade: .85, brilho: 'DDF2FF' },
  nascer: { x: 0, z: 17, rot: PI }, praca: { x: 0, z: -14, rot: 0 }, sino: { x: 5.4, z: -11.4, rot: -.4 }, palanque: '6A6A70',
  postos: [
    { hab: 'tempera', x: 9.4, z: 12.4, rot: 2.6, nome: 'Tina de degelo', texto: 'Levar sopa ao vigia da serra', fazer: (o) => { o.cx(0, 0, 1.4, 1.6, .7, 1.2, P.MAD); o.cx(0, .6, 1.4, 1.4, .06, 1, '5AA0C0'); for (const x of [-.4, .3]) o.cx(x, .64, 1.4 + x * .4, .3, .1, .24, 'DDF2FF'); o.cx(0, .2, 1.4, 1.66, .08, 1.26, P.FERRO); o.col(0, 1.4, 1.6, 1.2, { base: -1, topo: .8 }); o.cx(1.4, 0, 1.3, .1, 1.7, .1, P.MADE); o.cx(1.4, 1.2, 1.4, .5, .5, .1, 'B8432E'); } },
    { hab: 'forca', x: -4.6, z: 7, rot: -PI / 2, nome: 'Trenó de lenha', texto: 'Rachar a lenha do trenó', fazer: (o) => { for (const s of [-1, 1]) o.cx(s * .6, 0, 2, .12, .16, 2.6, P.MADE); o.cx(0, .16, 2, 1.5, .1, 2.2, P.MAD); for (let i = 0; i < 9; i++) { const a = i % 4, b = i >> 2; o.cx(-.48 + a * .32 + (b % 2) * .1, .26 + b * .3, 2, .3, .3, 1.7, ['6B4423', '7A5026', '5E4630'][i % 3]); o.cx(-.48 + a * .32 + (b % 2) * .1, .3 + b * .3, 2, .2, .2, 1.74, 'E2CB9D'); } P.corda(o, [-.5, .3, .8], [0, .05, .3], .06, 'C9A86A'); o.col(0, 2, 1.6, 2.6, { base: -1, topo: 1.4 }); } },
    { hab: 'folego', x: 14.4, z: 2.4, rot: -.4, nome: 'Buraco no gelo', texto: 'Mergulhar sob o gelo', fazer: (o) => { o.cx(-1.2, 0, .4, .12, 1.6, .12, P.MADE); o.cx(-1.2, 1.5, .5, .4, .3, .04, 'B8432E'); P.corda(o, [-1.2, .5, .4], [0, -.4, 2.4], .05, 'E8DCC0'); o.cx(1.2, 0, .6, .6, .4, .5, P.MAD); } },
    { hab: 'laminas', x: -12, z: -1.4, rot: -PI / 2, nome: 'Talha de gelo', texto: 'Talhar o bloco de gelo', fazer: (o) => { P.mesa(o, 0, 1.4, { w: 2, d: 1, h: .7 }); bloco(o, -.3, .7, 1.4, .8, .9, .6); o.cx(.7, .7, 1.4, .1, .05, .6, 'D9E0E6'); o.cx(.5, .7, 1.4, .1, .05, .5, P.FERRO); } },
  ],
  moradores: [
    { nome: 'Serrador', x: -11, z: 5, rot: -PI / 2, faz: 'PickUp', cada: 1.8, falas: ['Se ouvir o gelo estalar, para e volta devagar pelo mesmo caminho. Nunca corre.', 'Tá vendo esse bloco? Vai pra capital, pra gelar bebida de festa. A gente quase congela por isso.'] },
    { nome: 'Baleeira', x: 6.4, z: 6, rot: 1.4, faz: 'Attack', cada: 3.4, arma: 'spear', falas: ['A gente só leva a baleia que já chega morta na praia. Dá pra alimentar a vila inteira.', 'Passa atrás das costelas de baleia, lá no fundo. O vento faz um som bonito nelas.'] },
    { nome: 'Puxador de trenó', x: 0, z: 3, faz: 'anda', rota: [[0, 9], [3, 0], [-4, 1], [-3, 10]], falas: ['No frio, o pior é suar, porque depois o suor congela. Anda num ritmo que você aguente.', 'Põe o gorro, vai. A gente perde muito calor pela cabeça.'] },
    { nome: 'Cozinheira', x: 3.6, z: 10.4, rot: -2.2, faz: 'PickUp', cada: 2.6, cfg: { headwear: 'chefHat', headwearColor1: 'F4E4C4' }, falas: ['Fiz sopa pra todo mundo que vai pro sorteio. Toma enquanto tá quente.', 'Se for passar frio, come coisa gordurosa. Ajuda o corpo a se esquentar.'] },
    { nome: 'Talhadora', x: -12, z: -4.4, rot: -PI / 2, faz: 'Attack', cada: 2.4, arma: 'dagger', falas: ['Procura o veio do gelo e bate de leve ali. Ele racha sozinho, nem precisa de força.', 'Fiz uma estátua do meu irmão, que foi pra Vigília. Todo inverno eu faço de novo.'] },
    { nome: 'Velho Degelo', x: -3.4, z: 13.4, rot: 1.2, faz: 'Sit', falas: ['Quando o frio apertar, não fica parado. Mexe os dedos, anda, conversa com alguém.', 'Tem um bilhete preso no gelo, lá na parede oeste. Raspa a geada que dá pra ler.'] },
  ],
  bichos: [{ tipo: 'quadruped', preset: 'wolf', cfg: { fur: 'D8DEE6', belly: 'F6FAFC', maneColor: 'FFFFFF' }, x: -7, z: 12, raio: 2.4, escala: .85 }, { tipo: 'quadruped', preset: 'wolf', cfg: { fur: '8A94A0', belly: 'E8ECF0' }, x: -8, z: 14, raio: 2.4, escala: .85 }],
  descobertas: [
    { x: 17, z: -14.4, texto: 'Ouvir o vento nas costelas', achado: 'Alguém fez furos nos ossos. Quando o vento passa, o esqueleto toca como uma flauta.', dica: 'Para se abrigar na neve, cave um buraco pequeno e feche a entrada. Quanto menor, mais quente.', hab: 'tempera' },
    { x: -19.8, z: 10, texto: 'Raspar a geada', achado: 'Dentro do gelo, um bilhete ainda legível: "Cheguei até aqui. Dá para ir mais longe".', dica: 'Roupa molhada é muito perigosa no frio. Seque a sua antes de dormir.', hab: 'folego' },
  ],
  construir(o, { cena }) {
    // serraria: serra gigante que sobe e desce
    o.em(-15.6, 4.6, PI / 2, () => { o.asset('open-shed', { width: 6.6, depth: 5, walls: 'back', roof: NEVADO, wood: 'dark_oak_planks' }, { y: 0, esc: [1, 1.7, 1] }); bloco(o, 0, .5, 0, 3.4, 2, 2); o.cx(0, 0, 0, 4.4, .5, 1.4, P.MAD); o.cx(0, .5, 0, .08, 2.06, 2.04, '4A7A98'); o.viva(0, 3, 0, (p) => { p.cx(0, -1.6, 0, .06, 2.4, .6, 'C9D3DA'); for (let i = 0; i < 9; i++) p.cx(0, -1.6 + i * .27, .34, .06, .14, .14, 'AEB9C2'); p.cx(0, .8, 0, 1.4, .16, .3, P.MADE); p.cx(0, -1.8, 0, 1.4, .16, .3, P.MADE); }, (m, t) => { m.position.y = m.position.y * 0 + Math.sin(t * 3) * .45; }); o.col(0, 0, 4.4, 2.1, { base: -1, topo: 2.6 }); });
    // ossada: arcos de costelas brancas
    o.em(15.6, -11, .5, () => { for (let i = 0; i < 7; i++) { const s = 1 - Math.abs(i - 2.5) * .12, z = -4.6 + i * 1.5; for (const q of [-1, 1]) for (let k = 0; k < 7; k++) { const a = .15 + k / 6 * 1.35; o.cx(q * Math.cos(a) * 2.5 * s, k ? Math.sin(a) * 4 * s - .3 : -.5, z, .34, k ? .8 * s : .8 * s + Math.sin(a) * 4 * s + .2, k % 2 ? .3 : .26, k % 2 ? 'EDE6D6' : 'DDD4C0', { rz: q * (a - .2) * .9 }); } o.cx(0, 3.7 * s, z, .6, .5, .9, 'E4DBC8'); for (const q of [-1, 1]) o.colC(q * 2.4 * s, z, .3); } o.cx(0, 0, 6.8, 2, 1.4, 2, 'EDE6D6', { col: true }); o.cx(0, .3, 8.4, 1.2, .8, 1.8, 'DDD4C0', { col: true }); for (const s of [-1, 1]) o.cx(s * .95, .8, 6.9, .2, .4, .5, '4A443C'); });
    // casas nórdicas: tábua pintada e tronco, telhado debaixo da neve, uma maior que a outra
    const cabana = (x, z, r, op, w = 4.8) => o.em(x, z, r, () => P.casa(o, { w, d: 4.4, h: 2.6, estilo: 'nordic', telha: NEVADO, base: 'E4EEF5', acesa: .9, ...op }));
    cabana(8, -5, -PI / 2, { parede: material('tabua', '8A3F36'), andares: 2, sem: 3 }); cabana(6.6, 18, PI + .3, { parede: material('tabua', '4F6E8C'), sem: 4 }); cabana(-9, 18.6, PI - .3, { estilo: 'log', parede: 'log_wall', sem: 4 }); cabana(-8.6, -8.4, PI / 2, { tipo: 'cottage', mais: { style: 'nordic' }, sem: 4 }, 4.4); cabana(18.4, 14.4, -PI / 2 - .4, { parede: material('tabua', 'B08A4A'), sem: 3 });
    // pátio da serraria: toras, tábuas, bancada com serra e o guindaste dos blocos
    o.asset('saw-table', {}, { x: -11.4, z: 9.4, rot: .35 }); o.asset('log-pile', { length: 4 }, { x: -13.6, z: 15, rot: PI / 2 + .2 }); o.asset('log-pile', { length: 3, planks: true }, { x: -15.2, z: 8.9, rot: .1, esc: .8 }); o.asset('woodpile', { roof: true, width: 2.2 }, { x: 8.2, z: -1.5, f: 2 }); o.asset('woodpile', { width: 2 }, { x: -5, z: -10.6, rot: PI / 2, f: 2 });
    o.asset('treadwheel-crane', { height: 5, load: 'none' }, { x: -19.4, z: -8.8, rot: PI / 2 - .3 });
    // beira do poço: varal de peixe, barco no seco, barris
    o.asset('drying-rack', { hanging: 'fish' }, { x: 6.2, z: 9.2, rot: PI / 2 - .4 }); o.asset('boat', { style: 'rowboat' }, { x: 18.4, z: 8, rot: .25, col: [1.7, 3.4, .9] }); P.barril(o, 17, 4.6, 0, 'fish'); P.barril(o, 17.7, 5, 0, 'closed'); P.caixote(o, 5, 13.2, .7, 0, .3, 'fish');
    // cristais de gelo ao pé da geleira
    for (const [x, z, h, r] of [[20.6, -3, 5, .9], [19.6, .6, 2.6, .6], [-20.6, -.6, 4.4, .9], [-10.6, -20.6, 5.5, 1], [12.4, 21, 4, .8], [-20.8, 15.2, 3.4, .7], [21, 20.6, 6, 1.1], [7.6, -19.6, 3, .7], [-21, -17, 6, 1.1], [20.8, -19, 5, 1]]) o.asset('ice-spikes', { height: h, count: h > 4 ? 8 : 5, seed: 1 + Math.round(h) % 2 }, { x, z, y: o.mundo.alturaEm(x, z) - .1, rot: x, col: r, f: h > 3.2 ? 2 : 1 });
    for (const [x, z, y, r] of [[-17, 12, 0, .2], [-15.8, 12.4, 0, .1], [-16.4, 12.2, .85, .4], [-17, -6, 0, 0], [-18.2, -6.2, 0, .1], [-17.6, -6, .85, .2], [-8, 1.4, 0, .5], [10, -9.6, 0, .3], [8.4, 1.4, 0, .4]]) o.em(x, z, 0, () => { bloco(o, 0, y, 0, 1.1, .8, .9, r); o.col(0, 0, 1.1, .9, { base: y - .5, topo: y + .85, rot: r }); });
    o.em(-20.4, 10, PI / 2, () => { bloco(o, 0, -.1, 0, 1, 1.1, .7); o.cx(0, .4, .34, .34, .26, .04, P.PAPEL); });   // bilhete preso no gelo
    for (const [x, z, h, f] of [[-19, -13.4, 7, 2], [-14, -17, 9, 2], [9.6, -17, 8, 1], [19, 20, 7, 2], [-18.8, 18.6, 8, 2], [2.4, 21.2, 6, 2], [-4.4, 20.8, 7, 2], [-15.8, -13, 5, 2]]) pinho(o, x, z, h, 1 + h % 2, { f });
    const livre = P.longe([...this.postos, { x: 2.4, z: 11.8 }], 1.7); P.relva(o, [['bush', { style: 'snowy', size: 1 }, 12], ['rock', { style: 'snowy', size: .8 }, 12], ['grass-tuft', { style: 'snowy' }, 46]], (x, z) => livre(x, z) && !(Math.abs(x) < 7 && z < 1.4) && Math.hypot(x - 12, z - 7) > 6 && P.borda(x, z) < 20.5 && (Math.abs(x) > 6 || z > 15 || x < -4), { sem: 5, raio: 20.5 });
    o.em(2.4, 11.8, 0, () => { o.asset('campfire', { lit: false, cooking: 'pot', radius: .8 }, { y: 0, col: false }); P.fogo(o, 0, .12, 0, { s: .8, forca: 24 }); o.colC(0, 0, .85, { topo: 2 }); }); o.asset('bench', { style: 'log' }, { x: 1, z: 13.8, rot: PI - .4 });
    for (const [x, z] of [[-6, -2], [6, -1], [-6, -9], [4, 6.6]]) P.poste(o, x, z, { cor: 'FFB050' }); P.varal(o, [-6, 2.6, -2], [6, 2.6, -1], ['B8432E', N, G1, G2]); o.em(-10.4, -1, 0, () => o.luz(0, 2, 0, 0x9fd8ff, 5, 8));
    for (let i = 0; i < 10; i++) { const a = i * PI / 5 + .3; o.em(12 + Math.cos(a) * 4.7, 7 + Math.sin(a) * 4.7, 0, () => bloco(o, 0, -.05, 0, .6, .25 + (i % 3) * .1, .4, a)); }
    // geleira em volta: pinheiros nas encostas, lanças de gelo e uma cabana de vigia no alto
    P.fundo(o, cena, (f, alt) => {
      const em = (id, op, x, z, rot, mais = {}) => f.asset(id, op, { x, z, y: alt(x, z) - .3, rot, f: 2, ...mais });
      for (const [x, z, h] of [[-26, -19, 9], [-31, -10, 10], [-29, 3, 8], [-33, 12, 10], [-27, 22, 9], [-14, 28, 9], [-3, 31, 10], [9, 28, 9], [20, 30, 10], [29, 20, 9], [32, 8, 10], [28, -5, 9], [31, -17, 10], [22, -28, 9], [8, -30, 10], [-6, -28, 9], [-18, -30, 10], [38, -2, 10], [-40, -3, 10], [2, -38, 10]]) em('tree', { species: 'pine', height: 9, snow: true, leaves: material('folha', '3A5A5A'), seed: 1 + h % 2 }, x, z, x, { f: 4, esc: h / 9 });
      for (const [x, z, h] of [[-25, 9, 7], [26, 13, 8], [27, -11, 9], [-27, -5, 9], [14, -26, 8], [-11, -26, 7], [15, 26, 8], [-22, 27, 9], [36, 14, 10], [-36, -16, 10], [-1, 26, 6]]) em('ice-spikes', { height: h, count: 9, seed: 1 }, x, z, x);
    });
  },
  ar: (c) => [P.CLIMAS.neve(c)],
  arauto: 'Gélida! Eu não sinto mais as orelhas. Alguém pode me dizer se elas ainda estão aqui?',
  adeus: { nome: 'Velho Degelo', cfg: { accessories: ['beard'], hairColor: 'E8E8EE', hair: 'long' }, falas: ['Não chora agora, que a lágrima congela. Depois, no trem, pode chorar à vontade.', 'Escolhe uma coisa pra levar. Pra você lembrar que tem gente te esperando aqui.'], objeto: 'um osso de baleia entalhado, gasto de tanto andar no bolso' },
};
