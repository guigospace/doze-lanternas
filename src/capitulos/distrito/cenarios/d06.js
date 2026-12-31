// Brumal — palafitas no pântano.
import * as P from './comum.js';
import { material } from '../../../core/cenario.js';
const { sm, n2, borda, PI } = P;
const V = '5B6B3A', R = '8A6A9A', C = 'C9C58E', Y = .7;
const salgueiro = (o, x, z, h, sem = 1, f = 2) => { o.asset('tree', { species: 'willow', height: h, leaves: material('folha', sem % 2 ? '66783F' : '596C3C'), seed: 1 + sem % 2 }, { x, z, y: o.mundo.alturaEm(x, z) - .1, rot: sem * 1.3, f, col: false }); if (f < 4) o.colC(x, z, .5); };
const junco = (o, x, y, z, h, sem = 1, seco = false) => o.asset('reeds', { height: h, dry: seco, seed: 1 + sem % 3 }, { x, y, z, rot: sem * 1.9, col: false });
/** Palafita: plataforma sobre estacas travadas e casa de tábua ou barro com teto de palha. */
const pala = (o, x, z, rot, { tipo = 'house', estilo = 'log', cor = '7A6A4E', teto = '7A7048', w = 4.6, sem = 1, f = 1 }) => o.em(x, z, rot, () => {
  const W = w + 1.1; P.deque(o, 0, 0, W, 5, -.03, { cor: '6A5A44', grossura: .3 });
  for (const a of [-1, 0, 1]) for (const b of [-1, 1]) o.cx(a * (W / 2 - .2), -3, b * 2.2, .26, 2.7, .26, '4E4438'); for (const b of [-1, 1]) for (const a of [-1, 1]) P.corda(o, [a * (W / 2 - .2), -.35, b * 2.2], [0, -1.5, b * 2.2], .14, '4E4438');
  o.asset(tipo, { width: tipo === 'house' ? 5 : 6, depth: 5, door: 'closed', lit: .7, seed: sem, style: estilo, roofTexture: material('palha', teto), ...(tipo === 'house' ? { floors: 1, shape: 'box', roof: 'gable', wallTexture: material(estilo === 'timber' ? 'reboco' : 'tora', cor) } : {}) }, { y: -.28, esc: [w / (tipo === 'house' ? 5 : 6), .95, .76], col: false, f });
  o.col(0, 0, w + .2, 4, { base: -2, topo: 5 });
}, Y);
/** O que fica longe vai numa malha à parte, sem sombra: enche o horizonte e pesa a metade. */
const covo = (o, x, y, z, r = 0) => o.em(x, z, r, () => { for (let i = 0; i < 6; i++) { const e = .5 - Math.abs(i - 2) * .06; o.cx(0, .25 - e / 2, -.6 + i * .24, e, e, .07, 'A98A52'); } for (const [a, b] of [[-.2, 0], [.2, 0], [0, .2], [0, -.2]]) o.cx(a, .22 + b, 0, .05, .05, 1.4, 'C9A86A'); }, y);
export default {
  abertura: { titulo: 'Brumal', texto: 'Hoje à noite, dois jovens daqui serão sorteados para a Vigília, um torneio mortal. Você tem três minutos para treinar.' },
  ceu: { cor: 0xe8ecc0, intensidade: 1.7, ceu: 0xb4c0a4, chao: 0x4a5238, ambiente: 2.1, direcao: [-6, 12, 5], fundo: 0x98a48c, neblina: [12, 52] }, tarde: { cor: 0xd89a8a, fundo: 0x7a6a7c, direcao: [-12, 5, 6] },
  mundo: { altura: (x, z) => { const h = n2(x, z, 7, 2); return h > .56 ? sm(h, .56, .7) * .5 - .1 : -.4 - sm(-h, -.4, -.2) * .7 + sm(borda(x, z), 24, 40) * 2; }, agua: 0, fundo: .75 },
  terreno: { cor: (x, z, h) => h > .3 ? P.mix('65763E', '86904E', n2(x, z, 2)) : h > .05 ? P.mix('5E6A3C', '7A7A46', n2(x, z, 1.5)) : P.mix('4E4A34', '5E5A3C', n2(x, z, 3)), lado: () => '4A4230' }, agua: { cor: '55603C', opacidade: .8, brilho: 'B9C08E' },
  nascer: { x: 0, z: 14, rot: PI }, praca: { x: 0, z: -13, rot: 0, y: Y }, sino: { x: 5.6, z: -9.6, rot: -.4 }, palanque: '6A5A44',
  postos: [
    { hab: 'armadilhas', x: -14, z: 3, y: Y, rot: -PI / 2, nome: 'Bancada dos laços', texto: 'Armar o laço de enguia', fazer: (o) => { P.mesa(o, 0, 1.3, { w: 2.2, cor: '6A5A44' }); covo(o, -.5, .85, 1.3, 1.2); for (let i = 0; i < 3; i++) o.cx(.4 + i * .28, .85, 1.3, .2, .05, .2, 'C9A86A'); covo(o, 1.7, 0, 1.4, .4); } },
    { hab: 'furtividade', x: 14, z: -5, y: Y, rot: PI / 2, nome: 'Passagem dos juncos', texto: 'Atravessar sem espantar a garça', fazer: (o) => { for (let i = 0; i < 13; i++) junco(o, -2.6 + (i * .73) % 5.2, -1.4, 2.75 + (i * .47) % 2, 2.6 + (i % 3) * .3, i, i % 4 === 3); } },
    { hab: 'forrageio', x: 12.4, z: 10, rot: PI / 2, y: Y, nome: 'Lodo dos bulbos', texto: 'Separar os bulbos comestíveis', fazer: (o) => { P.mesa(o, 0, 1.3, { w: 2, cor: '6A5A44' }); for (const [x, c] of [[-.7, R], [-.3, 'C9C58E'], [.1, 'B8623A'], [.5, '8FA05A'], [.85, R]]) o.cx(x, .85, 1.3 + (x > 0 ? .1 : -.1), .22, .18, .22, c); P.saco(o, 1.5, 1.2, 0, 'A89A6A'); P.barril(o, -1.6, 1.5, 0, 'vegetables'); } },
    { hab: 'folego', x: -11, z: 13.4, y: Y, rot: -PI / 2, nome: 'Poço das enguias', texto: 'Mergulhar no poço', fazer: (o) => { o.cx(-1.2, 0, 1, .12, 2.6, .12, P.MADE); o.cx(-.8, 2.5, 1.2, 1.1, .1, .1, P.MADE); P.corda(o, [-.4, 2.5, 1.2], [-.3, -.8, 2], .04, 'C9A86A'); for (const x of [0, .5, 1]) o.cx(x, 1.2, .9, .07, .7, .05, '4A4A52'); o.cx(.5, 1.9, .9, 1.5, .08, .08, P.MADE); o.cx(1.2, 0, .9, .1, 1.95, .1, P.MADE); } },
  ],
  moradores: [
    { nome: 'Curtidora', x: -13, z: 6, y: Y, rot: -PI / 2, faz: 'PickUp', cada: 2.8, falas: ['Desculpa o cheiro, é o couro curtindo. Depois de uns anos a gente nem sente mais.', 'Esse couro de enguia é bem resistente. Se for pra arena, procura uma roupa assim.'] },
    { nome: 'Velho dos covos', x: 3.4, z: 8.6, rot: 2, faz: 'Sit', falas: ['Olha onde pisa. Se a água estiver borbulhando, a lama ali é funda.', 'Tem um barco virado no lado sul, com um caderno embaixo. Era de um amigo meu. Pode ler.'] },
    { nome: 'Caçadora de enguia', x: 13.4, z: -8, rot: 1.8, faz: 'Attack', cada: 3, arma: 'spear', falas: ['Não vai longe com essa névoa. Todo ano alguém se perde a cem metros de casa.', 'Pra não fazer barulho, pisa devagar e só troca de pé quando estiver firme.'] },
    { nome: 'Remador', x: -4, z: -4, y: Y, faz: 'anda', rota: [[-5, -3], [4, -2.6], [3, -7], [-4, -6]], falas: ['Trouxe gente de três vilas pra cerimônia hoje. Ninguém falou nada o caminho todo.', 'O apresentador da capital escorregou no trapiche. Eu ajudei, mas esperei um pouquinho.'] },
    { nome: 'Benzedeira', x: 11, z: 13, rot: -2.6, faz: 'PickUp', cada: 4, cfg: { headwear: 'hood', headwearColor1: R }, falas: ['Bulbo roxo escuro é remédio. Se for roxo claro, nem encosta, que é veneno.', 'Pendurei um amuleto na árvore torta do oeste, pra proteger vocês hoje. Passa lá.'] },
    { nome: 'Menino do sapo', x: -2, z: 11, rot: 1, faz: 'Sit', cfg: { height: 'short' }, falas: ['Esse é o meu sapo, o Prefeito. Pode fazer carinho, ele não morde.', 'Eu perguntei pro Prefeito e ele acha que não vão sortear você. Eu também acho.'] },
  ],
  bichos: [{ tipo: 'bird', preset: 'duck', x: 4, z: 4, raio: 0, y: -.12 }, { tipo: 'bird', preset: 'crow', cfg: { plumage: 'D9DCD0', belly: 'EFEFE4', wingColor: '9AA0A0', legs: 20, neck: 4, beak: 'long' }, x: 18.6, z: -4, y: -.3, rot: -1.5 }, { tipo: 'serpent', preset: 'viper', x: -9, z: -11, raio: 1.6, vel: .4, escala: .7 }],
  descobertas: [
    { x: -4.9, z: 15.9, texto: 'Virar o barco emborcado', achado: 'Um caderno com os lugares onde pessoas se perderam na névoa. O mapa mostra também um atalho.', dica: 'Pegadas na lama duram meio dia. Use-as para saber quem passou e para onde foi.', hab: 'armadilhas' },
    { x: -19.4, z: -4.6, texto: 'Tocar o amuleto', achado: 'Ossos de sapo, um botão e uma fita roxa. Alguém fez o amuleto para proteger você.', dica: 'Procure rastros de bicho perto da água. Se nenhum animal bebe ali, ela pode estar envenenada.', hab: 'forrageio' },
  ],
  construir(o, { cena }) {
    const D = (x, z, w, d) => P.deque(o, x, z, w, d, Y, { cor: '7A6A4E', pe: -1.8 }), pt = (a, b, c, d) => P.ponte(o, a, b, c, d, Y, { cor: '7A6A4E', larg: 1.7 });
    D(0, -8, 15, 14); D(0, 12.6, 8, 7); D(-14, 4, 5, 8); D(14, -5.6, 5, 7); D(12.4, 11, 5.4, 7); D(-11.4, 13.6, 4.6, 4.6);
    pt(0, -1, 0, 9.1); pt(-6.8, -4, -13.4, .5); pt(7.4, -5, 11.6, -5); pt(4, 12, 9.8, 12); pt(-4, 13.4, -9.2, 13.4); pt(-13, 7.7, -11.2, 11.6); pt(12.6, -2.4, 12, 7.8);
    o.em(2.8, 15.4, 0, () => P.escada(o, 0), 0); for (const [x, z, r] of [[0, 16.1, 0], [-16.5, 3, -PI / 2], [-6.6, -15, PI]]) o.em(x, z, r, () => { for (let i = 0; i < 4; i++) { o.cx(0, .35 - i * .25, .2 + i * .34, 1.6, .14, .34, '6A5A44'); o.col(0, .2 + i * .34, 1.6, .4, { base: -2, topo: .49 - i * .25 }); } }, 0);
    pala(o, -19, 6, PI / 2, { sem: 1 }); pala(o, 19.4, -9.6, -PI / 2, { tipo: 'cottage', w: 4.4, teto: '6A6A48', sem: 1, f: 2 }); pala(o, 17.6, 14, -PI / 2 - .3, { estilo: 'timber', w: 4.4, cor: '8A7690', sem: 2, f: 2 }); pala(o, -1.6, 21.2, PI, { teto: '6A6A48', cor: '6E6450', sem: 3, f: 2 }); pala(o, -10.4, -15.4, .6, { tipo: 'cottage', w: 4.2, estilo: 'timber', sem: 2, f: 2 }); pala(o, -15.6, 18, PI / 2 + .7, { estilo: 'timber', w: 4, cor: 'A59A78', teto: '6A6A48', sem: 1, f: 2 });
    for (const [i, [x, z, h]] of [[7.6, 3.4, 6], [18.8, 4, 7], [-7.2, 7, 6], [12, -17.4, 8], [-20.4, 12.8, 6], [8, 19, 7], [-17.4, -15.4, 7]].entries()) salgueiro(o, x, z, h, i, i ? 3 : 2);
    P.arvore(o, -20.2, -6.2, { especie: 'dead', h: 6, sem: 4 }); o.em(-19.5, -4.9, 0, () => { P.corda(o, [-.3, 3.6, -.8], [0, 3.4, 0], .14, '4E4438'); P.corda(o, [0, 3.4, 0], [0, 1.7, 0], .04, 'C9A86A'); o.cx(0, 1.4, 0, .3, .3, .08, R); o.cx(0, 1.1, 0, .06, .3, .06, 'F2E6C8'); }, 0);   // a árvore torta do amuleto
    o.em(-5.8, 16.7, .5, () => { o.asset('boat', { upturned: true, length: 3, paint: material('tabua', '6A5A44') }, { y: -.05, col: [1.3, 2.9, .7] }); });
    // barcos amarrados, redes, peixe secando e couro no bastidor
    for (const [x, z, r, q] of [[6, 1.4, .3, 'rowboat'], [9.6, -9, .06, 'fishing'], [-8.8, 9.8, 1.9, 'canoe'], [18, -.6, 2.6, 'canoe']]) o.em(x, z, r, () => o.asset('boat', { style: q, length: q === 'fishing' ? 3.8 : 3.4, paint: material('tabua', q === 'fishing' ? '7E6E86' : '6A7A4A') }, { y: 0, col: [1.5, 3.2, .85] }), -.22);
    // juncos nas margens, longe das pontes e dos trapiches; vitórias-régias na água funda
    const seco = (x, z, m = .8) => { for (const a of [-m, 0, m]) for (const b of [-m, 0, m]) if (o.mundo.chaoEm(x + a, z + b, 9) > .55) return false; return true; }, h = (x, z) => o.mundo.alturaEm(x, z);
    P.espalhar(74, (x, z) => h(x, z) < 0 && h(x, z) > -.8 && seco(x, z), (x, z, r, i) => junco(o, x, h(x, z) - .1, z, 1.3 + (i % 3) * .35, i, i % 6 === 5), { sem: 6 });
    P.espalhar(26, (x, z) => h(x, z) < -.4 && seco(x, z, 1.1), (x, z, r, i) => o.asset('lily-pads', { size: 1.8, count: 6, seed: 1 + i % 3 }, { x, y: -.01, z, rot: i, col: false }), { sem: 9 });
    P.relva(o, [['grass-tuft', { height: .6, style: 'dark' }, 50], ['grass-tuft', { height: .45, style: 'green' }, 36], ['fern', { size: .9, style: 'dark' }, 16], ['mushroom', { height: .3, style: 'brown' }, 8], ['flowers', { kind: 'bluebell', size: .8 }, 12]], (x, z) => h(x, z) > .05 && seco(x, z, .5), { raio: 23.5, sem: 4 });
    o.asset('fallen-log', { length: 3.4, diameter: .6, hollow: true }, { x: 6.6, z: 9.6, rot: .7, col: false }); o.asset('stump', { diameter: .8 }, { x: -9.4, z: 4.2, col: false });
    o.em(0, 0, 0, () => { o.asset('drying-rack', { hanging: 'fish', width: 2.2 }, { x: -6.9, y: 0, z: -9.4, rot: PI / 2, col: [2.2, .5, 1.7] }); o.asset('drying-rack', { hanging: 'net', width: 2.4 }, { x: 15.9, y: 0, z: -8, rot: PI / 2, col: [2.4, .5, 1.7] }); o.asset('hide-frame', { hide: material('pano', '8A6A50') }, { x: -15.6, y: 0, z: 7.4, rot: PI * .75, col: [1.5, .3, 1.5] }); o.asset('drying-rack', { hanging: 'herbs', width: 1.6 }, { x: 14.6, y: 0, z: 12.9, rot: -PI / 2, col: [1.6, .5, 1.7] }); for (const [x, z, q] of [[6.9, -7.4, 'fish'], [-6.9, -7.6, 'closed'], [-3.5, 9.7, 'water'], [-12.1, 1, 'closed']]) P.barril(o, x, z, 0, q); P.caixote(o, 6.8, -10.6, .7, 0, .2, 'fish'); P.caixote(o, 3.4, 13.6, .7, 0, .4); }, Y);
    // brejo a perder de vista
    P.aoLonge(o, cena, (l) => { P.espalhar(22, (x, z) => { const b = borda(x, z); return b > 25 && b < 44; }, (x, z, r, i) => i % 5 === 4 ? l.asset('tree', { species: 'dead', height: 6 }, { x, z, f: 3, col: false }) : salgueiro(l, x, z, 7 + i % 2, i, 4), { raio: 44, sem: 5 }); for (const [x, z, a] of [[-29, -4, PI / 2], [28, 5, -PI / 2], [8, -28, 0], [-20, -27, .5]]) pala(l, x, z, a, { tipo: 'cottage', estilo: 'log', w: 5, f: 4 }); P.espalhar(34, (x, z) => { const b = borda(x, z); return b > 23.5 && b < 32; }, (x, z, r, i) => junco(l, x, h(x, z) - .1, z, 1.8, i), { raio: 32, sem: 8 }); });
    for (const [x, z] of [[-7, -1.5], [7, -3], [-7, -13.6], [7, -13.6], [3.6, 9.6], [-12, 7], [16, -2.6], [10.2, 8]]) P.poste(o, x, z, { cor: 'CFE07A', mad: '4E4438', y: Y }); covo(o, -5, Y, -13, .5); covo(o, 6.3, Y, -12, 1.4);
    o.luz(0, 3, 12, 0xd0e080, 8, 12);
  },
  ar: (c) => [P.CLIMAS.nevoa(c, .3, 'C9CFC0'), P.CLIMAS.polen(c, 'D8F08A')],
  arauto: 'Brumal! Se alguém achar um sapato azul no trapiche, é meu. Escorreguei na chegada.',
  adeus: { nome: 'Velho dos covos', cfg: { accessories: ['beard'], hairColor: 'B8B8C4', hair: 'long' }, falas: ['Eu já tô velho pra despedida. Então escuta: come direito, dorme quando der e não confia fácil.', 'Pega uma coisa minha pra levar. Anda, antes que eu comece a chorar.'], objeto: 'um laço de tripa de enguia, já bem usado' },
};
