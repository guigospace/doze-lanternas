// Brumal — palafitas no pântano.
import * as P from './comum.js';
const { sm, n2, borda, PI } = P;
const V = '5B6B3A', R = '8A6A9A', C = 'C9C58E', Y = .7;
const salgueiro = (o, x, z, h, s = 1) => o.em(x, z, x, () => { o.cx(0, -1, 0, .7 * s, h + 1, .7 * s, '4E4438'); for (let i = 0; i < 5; i++) { const a = i * 1.26; P.corda(o, [0, .8, 0], [Math.cos(a) * 1.4 * s, -.6, Math.sin(a) * 1.4 * s], .26, '4E4438'); o.cx(Math.cos(a) * 1.1 * s, h - .3 + (i % 2) * .5, Math.sin(a) * 1.1 * s, 2 * s, 1.1, 2 * s, i % 2 ? '5F7040' : '4F6238'); for (let k = 0; k < 4; k++) { const b = a + k * .3 - .45, q = 1.9 * s; o.cx(Math.cos(b) * q, h - 1.4 - (k % 3) * .5, Math.sin(b) * q, .12, 1.6 + (k % 3) * .5, .12, '7A8A50'); } } o.colC(0, 0, .5 * s); });
const covo = (o, x, y, z, r = 0) => o.em(x, z, r, () => { for (let i = 0; i < 6; i++) { const e = .5 - Math.abs(i - 2) * .06; o.cx(0, .25 - e / 2, -.6 + i * .24, e, e, .07, 'A98A52'); } for (const [a, b] of [[-.2, 0], [.2, 0], [0, .2], [0, -.2]]) o.cx(a, .22 + b, 0, .05, .05, 1.4, 'C9A86A'); }, y);
export default {
  abertura: { titulo: 'Brumal', texto: 'Hoje à noite, dois jovens daqui serão sorteados para a Vigília, um torneio mortal. Você tem três minutos para treinar.' },
  ceu: { cor: 0xe8ecc0, intensidade: 1.7, ceu: 0xb4c0a4, chao: 0x4a5238, ambiente: 2.1, direcao: [-6, 12, 5], fundo: 0x98a48c, neblina: [12, 52] }, tarde: { cor: 0xd89a8a, fundo: 0x7a6a7c, direcao: [-12, 5, 6] },
  mundo: { altura: (x, z) => { const h = n2(x, z, 7, 2); return h > .56 ? sm(h, .56, .7) * .5 - .1 : -.4 - sm(-h, -.4, -.2) * .7 + sm(borda(x, z), 24, 40) * 2; }, agua: 0, fundo: .75 },
  terreno: { cor: (x, z, h) => h > .05 ? P.mix('6A7A42', '86904E', n2(x, z, 2)) : P.mix('4E4A34', '5E5A3C', n2(x, z, 3)), lado: () => '4A4230' }, agua: { cor: '55603C', opacidade: .8, brilho: 'B9C08E' },
  nascer: { x: 0, z: 14, rot: PI }, praca: { x: 0, z: -13, rot: 0, y: Y }, sino: { x: 5.6, z: -9.6, rot: -.4 }, palanque: '6A5A44',
  postos: [
    { hab: 'armadilhas', x: -14, z: 3, y: Y, rot: -PI / 2, nome: 'Bancada dos laços', texto: 'Armar o laço de enguia', fazer: (o) => { P.mesa(o, 0, 1.3, { w: 2.2, cor: '6A5A44' }); covo(o, -.5, .85, 1.3, 1.2); for (let i = 0; i < 3; i++) o.cx(.4 + i * .28, .85, 1.3, .2, .05, .2, 'C9A86A'); covo(o, 1.7, 0, 1.4, .4); } },
    { hab: 'furtividade', x: 14, z: -5, y: Y, rot: PI / 2, nome: 'Passagem dos juncos', texto: 'Atravessar sem espantar a garça', fazer: (o) => { for (let i = 0; i < 22; i++) { const x = -2.4 + (i * .73) % 4.8, z = 2.2 + (i * .47) % 2.4; o.cx(x, -1.4, z, .08, 2.6 + (i % 4) * .3, .08, i % 2 ? '7A8A50' : '8F9A5E'); if (i % 3 === 0) o.cx(x, 1.1 + (i % 4) * .3, z, .16, .4, .16, '6B4A30'); } } },
    { hab: 'forrageio', x: 12.4, z: 10, rot: PI / 2, y: Y, nome: 'Lodo dos bulbos', texto: 'Separar os bulbos comestíveis', fazer: (o) => { P.mesa(o, 0, 1.3, { w: 2, cor: '6A5A44' }); for (const [x, c] of [[-.7, R], [-.3, 'C9C58E'], [.1, 'B8623A'], [.5, '8FA05A'], [.85, R]]) o.cx(x, .85, 1.3 + (x > 0 ? .1 : -.1), .22, .18, .22, c); P.saco(o, 1.5, 1.2, 0, 'A89A6A'); } },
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
  construir(o) {
    const D = (x, z, w, d) => P.deque(o, x, z, w, d, Y, { cor: '7A6A4E', pe: -1.8 }), pt = (a, b, c, d) => P.ponte(o, a, b, c, d, Y, { cor: '7A6A4E', larg: 1.7 });
    D(0, -8, 15, 14); D(0, 12.6, 8, 7); D(-14, 4, 5, 8); D(14, -5.6, 5, 7); D(12.4, 11, 5.4, 7); D(-11.4, 13.6, 4.6, 4.6);
    pt(0, -1, 0, 9.1); pt(-6.8, -4, -13.4, .5); pt(7.4, -5, 11.6, -5); pt(4, 12, 9.8, 12); pt(-4, 13.4, -9.2, 13.4); pt(-13, 7.7, -11.2, 11.6); pt(12.6, -2.4, 12, 7.8);
    o.em(2.8, 15.4, 0, () => P.escada(o, 0), 0); for (const [x, z, r] of [[0, 16.1, 0], [-16.5, 3, -PI / 2], [-6.6, -15, PI]]) o.em(x, z, r, () => { for (let i = 0; i < 4; i++) { o.cx(0, .35 - i * .25, .2 + i * .34, 1.6, .14, .34, '6A5A44'); o.col(0, .2 + i * .34, 1.6, .4, { base: -2, topo: .49 - i * .25 }); } }, 0);
    const pala = (x, z, r, w, c, cor = '8A7A5A') => o.em(x, z, r, () => { for (const a of [-1, 1]) for (const b of [-1, 1]) o.cx(a * w / 2.2, -2.4, b * 1.8, .26, 2.6, .26, '4E4438'); o.cx(0, -.15, 0, w + .8, .2, 5, '6A5A44'); P.casa(o, { w, d: 3.8, h: 2.6, cor, viga: '4E4438', teto: 'palha', corTeto: c, altoTeto: 2.3, janela: 'D8E08A', base: '4E4438' }); }, Y);
    pala(-19, 6, PI / 2, 4.6, '7A7048'); pala(19.4, -9.6, -PI / 2, 4.4, '6A6A48'); pala(17.4, 14, -PI / 2 - .3, 4.4, '7A7048', '7E6E86'); pala(-1.6, 18.8 + 2.4, PI, 4.6, '6A6A48'); pala(-10.4, -15.4, .6, 4.2, '7A7048', '7E6E86'); pala(-15.6, 18, PI / 2 + .7, 4, '6A6A48');
    for (const [x, z, h, s] of [[-19.6, -6, 5.4, 1.2], [7.8, 3.4, 5, 1], [18.6, 4, 5.6, 1.2], [-7.2, 7.2, 4.6, .9], [11.5, -17, 6, 1.3], [-20, 13, 5, 1], [7.4, 19, 5, 1], [-17, -16, 6, 1.2]]) salgueiro(o, x, z, h, s); o.em(-19.6, -4.9, 0, () => { P.corda(o, [0, 5.4, 0], [0, 1.7, 0], .04, 'C9A86A'); o.cx(0, 1.4, 0, .3, .3, .08, R); }, 0);
    o.em(-5.8, 16.7, .5, () => { for (let i = 0; i < 4; i++) o.cx(0, i * .16, 0, 1.3 - i * .3, .16, 3 - i * .3, i % 2 ? '6A5A44' : '7A6A4E'); o.col(0, 0, 1.3, 3, { base: -1, topo: .6 }); });
    P.espalhar(120, (x, z) => o.mundo.alturaEm(x, z) < 0 && o.mundo.alturaEm(x, z) > -.8 && o.mundo.chaoEm(x, z) < .1, (x, z, r) => { const h = .7 + r() * 1.1; o.cx(x, -.5, z, .07, h + .5, .07, '7A8A50'); o.cx(x + .14, -.5, z + .1, .07, h * .8 + .5, .07, '8F9A5E'); if (r() > .5) o.cx(x, h - .1, z, .13, .34, .13, '6B4A30'); }, { sem: 6 });
    P.espalhar(40, (x, z) => o.mundo.alturaEm(x, z) < -.4 && o.mundo.chaoEm(x, z) < 0, (x, z, r) => { o.cx(x, .0, z, .5, .04, .4, '6F8A48'); if (r() > .6) { o.cx(x, .04, z, .18, .14, .18, 'D8B8E0'); } }, { sem: 9 });
    for (const [x, z] of [[-7, -1.5], [7, -3], [-7, -13.6], [7, -13.6], [3.6, 9.6], [-12, 7], [16, -2.6], [10.2, 8]]) P.poste(o, x, z, { cor: 'CFE07A', mad: '4E4438', y: Y }); covo(o, -5, Y, -13, .5); covo(o, 6.3, Y, -12, 1.4); o.em(6, 1.6, .3, () => { o.cx(0, 0, 0, 1.2, .2, 3.4, '4E4438'); for (const s of [-1, 1]) o.cx(s * .6, .1, 0, .12, .4, 3.4, '6A5A44'); o.col(0, 0, 1.3, 3.4, { base: -1, topo: .5 }); }, -.05);
    o.luz(0, 3, 12, 0xd0e080, 8, 12);
  },
  ar: (c) => [P.CLIMAS.nevoa(c, .3, 'C9CFC0'), P.CLIMAS.polen(c, 'D8F08A')],
  arauto: 'Brumal! Se alguém achar um sapato azul no trapiche, é meu. Escorreguei na chegada.',
  adeus: { nome: 'Velho dos covos', cfg: { accessories: ['beard'], hairColor: 'B8B8C4', hair: 'long' }, falas: ['Eu já tô velho pra despedida. Então escuta: come direito, dorme quando der e não confia fácil.', 'Pega uma coisa minha pra levar. Anda, antes que eu comece a chorar.'], objeto: 'um laço de tripa de enguia, já bem usado' },
};
