// Cerealto — terraços de grão, mel e cogumelo.
import * as P from './comum.js';
import { material } from '../../../core/cenario.js';
const { sm, n2, PI } = P;
const O = 'D9A83A', G = '6A8C3C', K = 'FBEBB8';
const degrau = (x, z) => { const a = Math.abs(x); if (a < 10) return 0; const rampa = Math.abs(z - 5) < 1.6; const v = (a - 10) / 4; return (rampa ? Math.min(v, 3) : Math.min(Math.floor(v) + 1, 3)) * 1; };
/** Vale em volta: os terraços continuam até uma chapada (altura em múltiplos de 0,5 m, para casar com o terreno distante). */
const vale = (x, z) => { const a = Math.abs(x); return degrau(x, z) + (a > 23 ? Math.min(6, Math.floor((a - 22) / 4) + 1) * 1.5 - .5 : 0) + (z < -20 ? Math.min(6, Math.floor((-z - 20) / 4) + 1) * 1 : 0); };
/** Lavoura do pacote com o canto em (x0, z0); fileiras no eixo Z. */
const roca = (o, x0, z0, x1, z1, cultura = 'wheat', f = 1, y = null) => o.asset('crop-field', { width: Math.round((x1 - x0) * 2) / 2, depth: Math.round((z1 - z0) * 2) / 2, crop: cultura, seed: 1 }, { x: (x0 + x1) / 2, z: (z0 + z1) / 2, y, col: false, f });
/** Retalho da lavoura distante: a cultura de cada talhão, igual no chão e nas plantas. */
const talhao = (x, z) => ['wheat', 'corn', 'wheat', 'cabbage', 'sunflower', 'wheat', 'fallow'][Math.floor(P.hash(Math.floor((Math.abs(x) + 2) / 4), x > 0 ? 1 : 2, Math.floor(z / 12)) * 7)];
const CHAO = { wheat: O, corn: '7E9A42', cabbage: '6F9A4A', sunflower: 'C9A83E', fallow: '9A7548' };
const cogu = (o, x, y, z, s, c) => { o.cx(x, y, z, .12 * s, .22 * s, .12 * s, 'F3EBD8'); o.cx(x, y + .2 * s, z, .36 * s, .1 * s, .36 * s, c); o.cx(x, y + .3 * s, z, .22 * s, .06 * s, .22 * s, c); };
export default {
  abertura: { titulo: 'Cerealto', texto: 'Hoje à noite, dois jovens daqui serão sorteados para a Vigília, um torneio mortal. Você tem três minutos para treinar.' },
  ceu: { cor: 0xffeab0, intensidade: 3, ceu: 0xcfe4f0, chao: 0x9a8a4a, ambiente: 1.9, direcao: [-9, 12, 6], fundo: 0xdce4d0, neblina: [40, 115] }, tarde: { cor: 0xffa04a, fundo: 0xf0b070, direcao: [-14, 4, 6] },
  mundo: { altura: P.plano(vale, [[30, 5, 6, 7, 4], [-30, 5, 6, 7, 4]]), queda: 3.4 },
  terreno: { cor: (x, z, h) => {
    const a = Math.abs(x), b = P.borda(x, z); if (a > 24 && a < 36 && Math.abs(z - 5) < 7) return Math.abs(z - 5) < 2 ? 'C9AC74' : '86A24C';
    if (b > 23) { const m = ((z % 12) + 12) % 12; if (a < 10 && z > 0) return a < 2 ? 'C4A66E' : P.mix('7E9C46', '98B058', n2(x, z, 3)); return m < 2 || b > 46 ? P.mix(G, '8CAA50', n2(x, z, 4)) : P.mix(CHAO[talhao(x, z)], G, .12 + n2(x, z, 3) * .2); }
    return (a > 10 && Math.abs(z - 5) < 1.6) || (a < 1.7 && z > -1) || (a < 7.4 && z < 0 && z > -12) ? P.mix('CDB078', 'BC9C64', n2(x, z, 2)) : P.mix('7E9C46', '98B058', n2(x, z, 3)); }, lado: (x, z) => (P.borda(x, z) < 23 ? 'A08A64' : '9A7A50') },
  nascer: { x: 0, z: 18, rot: PI }, praca: { x: 0, z: -14, rot: 0 }, sino: { x: 5.6, z: -11.4, rot: -.4 }, palanque: 'B08A54',
  postos: [
    { hab: 'forrageio', x: -12.6, z: 9.4, rot: -PI / 2, nome: 'Toras de cogumelo', texto: 'Separar os cogumelos', fazer: (o) => { for (const z of [1.3, 2.1]) { P.corda(o, [-1.8, .3 + (z - 1.3) * .5, z], [1.8, .3 + (z - 1.3) * .5, z], .42, P.MADE); for (let i = 0; i < 7; i++) cogu(o, -1.5 + i * .5, .5 + (z - 1.3) * .5, z, .8 + (i % 3) * .3, ['C8623A', 'E8D8B0', '9A6A9A'][i % 3]); } o.col(0, 1.7, 3.8, 1.2, { base: -1, topo: 1 }); } },
    { hab: 'medicina', x: 11.4, z: 9.8, rot: PI / 2, nome: 'Casa do mel', texto: 'Dosar o própolis', fazer: (o) => { P.mesa(o, 0, 1.3, { w: 2.2 }); for (let i = 0; i < 4; i++) { o.cx(-.8 + i * .4, .85, 1.3, .26, .34, .26, 'E8A030'); o.cx(-.8 + i * .4, 1.19, 1.3, .2, .06, .2, K); } o.cx(.9, .85, 1.3, .3, .1, .3, 'F3EFD9'); } },
    { hab: 'forca', x: -6.6, z: 1, rot: -PI / 2, nome: 'Mó de pedra', texto: 'Rachar lenha para o forno de pão', fazer: (o) => { o.cx(0, 0, 2, 2, .5, 1.4, P.PEDRA); o.cx(0, 0, 2, 1.4, .5, 2, P.PEDRA); o.viva(0, .52, 2, (p) => { p.cx(0, 0, 0, 1.6, .4, 1.1, 'A9A6A0'); p.cx(0, 0, 0, 1.1, .4, 1.6, 'A9A6A0'); p.cx(0, .4, 0, .16, .3, .16, P.MADE); p.cx(.7, .5, 0, 2, .12, .12, P.MAD); }, (m, t) => { m.rotation.y = t * .15; }); o.colC(0, 2, 1, { base: -1, topo: 1 }); P.cepo(o, -1.6, 1.2); P.saco(o, -1.6, 2.2); } },
    { hab: 'folego', x: 7.4, z: 3.6, rot: PI / 2, nome: 'Poço dos baldes', texto: 'Levar água sem derramar', fazer: (o) => { o.asset('well', { roofTexture: material('telha', 'B5613C') }, { y: 0, z: 1.95, col: .95 }); for (const x of [-1.6, 1.6]) { o.cx(x, 0, 1, .4, .4, .4, P.MAD); o.cx(x, .36, 1, .32, .05, .32, '5AA0B8'); } } },
  ],
  moradores: [
    { nome: 'Moleira Farelo', x: -8.4, z: -3.4, rot: -1, faz: 'PickUp', cada: 3, falas: ['Hoje o moinho para mais cedo por causa da cerimônia. Se quiser treinar força, vem empurrar a mó.', 'Tem semente antiga escondida no espantalho do oeste. Pode mexer, ele não reclama.'] },
    { nome: 'Ceifeiro', x: 12, z: -2.6, rot: PI / 2, faz: 'Attack', cada: 2.2, arma: 'axe2H', falas: ['Corta o trigo mais em cima e deixa a raiz, que aí ele nasce de novo.', 'São vinte terraços pra subir todo dia. Se um dia precisar correr, suas pernas vão agradecer.'] },
    { nome: 'Cogumeleira', x: -12.8, z: 13, rot: -PI / 2, faz: 'PickUp', cada: 2.6, falas: ['Cogumelo muito colorido quase sempre é venenoso. Na dúvida, não come.', 'Raspa o pé do cogumelo com a unha. Se ficar azul, joga fora.'] },
    { nome: 'Apicultor', x: 13, z: 13.4, rot: PI / 2, faz: 'PickUp', cada: 3.4, cfg: { headwear: 'strawHat', headwearColor1: K }, falas: ['Mel não estraga nunca. Tenho um pote do meu bisavô que ainda dá pra comer.', 'Lá no alto, atrás da última colmeia, tem uma coisa que alguém esqueceu. Vai ver.'] },
    { nome: 'Carregadora', x: 0, z: 6, faz: 'anda', rota: [[0, 12], [0, 4], [-4, -4], [5, -3], [2, 5]], falas: ['Dois baldes cheios e trinta degraus. O segredo é não ter pressa, senão derrama tudo.', 'Se sortearem você, a gente cuida da sua família. Ninguém vai passar fome, tá?'] },
    { nome: 'Vovô Broa', x: 4.4, z: 12.6, rot: -2.4, faz: 'Sit', cfg: { headwear: 'chefHat', headwearColor1: 'F4E4C4', hair: 'bald', accessories: ['beard'], hairColor: 'E8E8EE' }, falas: ['Já comeu hoje? Pega um pão. Ninguém devia ir pra esse sorteio com fome.', 'Eu já vi quarenta e um sorteios. A gente nunca se acostuma.'] },
  ],
  bichos: [{ tipo: 'bird', preset: 'hen', x: 4, z: 8, raio: 2.4 }, { tipo: 'bird', preset: 'hen', cfg: { plumage: 'B5613C', belly: 'D9A87A' }, x: 5, z: 9, raio: 2.4 }, { tipo: 'quadruped', preset: 'dog', cfg: { fur: 'D9B06A' }, x: -4, z: 12, raio: 3 }],
  descobertas: [
    { x: -20.6, z: -8.4, texto: 'Revirar o espantalho', achado: 'No forro do casaco há sementes embrulhadas numa página de contas. Alguém devia muito dinheiro à capital.', dica: 'Cozinhe as raízes grossas antes de comer. Cruas, elas fazem mal.', hab: 'forrageio' },
    { x: 20.8, z: 16.4, texto: 'Olhar atrás da colmeia', achado: 'Um favo seco com um anel de palha dentro. Alguém ia fazer um pedido de casamento.', dica: 'Passe mel em ferimentos limpos: ajuda a evitar infecção.', hab: 'medicina' },
  ],
  construir(o, { cena }) {
    // terraços: uma cultura por degrau
    const C = [['wheat', 'corn', 'wheat'], ['sunflower', 'wheat', 'pumpkin']];
    for (const s of [-1, 1]) for (const [k, z0, z1] of [[0, -12, -4], [1, -12, -4], [2, -12, -4], [1, -3.6, 2.4], [2, -3.6, 2.4], [1, 12.6, 19.6], [2, 12.6, 19.6]]) { const a = 10.6 + k * 4, c = z0 === -12 ? 'wheat' : C[s > 0 ? (z0 > 0 ? 0 : 1) : (z0 > 0 ? 1 : 0)][k]; roca(o, s > 0 ? a : -a - 3, z0, s > 0 ? a + 3 : -a, z1, c); }
    roca(o, -7, 14, -3, 19, 'pumpkin'); P.cerca(o, -2.6, 13.8, -2.6, 19.2, { h: .7, estilo: 'wattle', vao: 2.7 });
    o.asset('windmill', { height: 9, look: 'plaster', door: 'closed', gallery: true, seed: 2 }, { x: -7.7, z: -8, rot: .7, esc: .82, col: 2.1, f: 2 });
    // casas: palha, enxaimel e pedra
    const casa = (x, z, r, op) => o.em(x, z, r, () => P.casa(o, { w: 4.8, d: 4.2, h: 2.7, cor: 'F0E0BC', teto: 'palha', base: 'B49A66', ...op }));
    casa(8.2, -4.4, -PI / 2, { estilo: 'timber', andares: 2, corTeto: 'B5613C', teto: 'duas', sem: 2 }); casa(7.6, 9.4, -PI / 2 + .2, { tipo: 'cottage', corTeto: 'D2A23E', mais: { style: 'stone' }, sem: 1 }); casa(-6.6, 8.6, PI / 2, { tipo: 'cottage', corTeto: 'C98E3A', mais: { style: 'timber' }, sem: 3 }); casa(6.4, 19, PI, { estilo: 'plaster', cor: 'EBCF92', corTeto: 'C98E3A', sem: 4, f: 2 });
    // apiário no terraço do leste
    for (const [x, z, r, t] of [[16.6, 8.2, -PI / 2, 'box'], [16.6, 11, -PI / 2, 'skep'], [20.6, 17.6, PI, 'skep'], [19.6, 10, -PI / 2, 'box'], [19.6, 8.2, -PI / 2, 'skep']]) o.asset('beehive', { style: t, seed: 1 }, { x, z, rot: r, esc: 1.3, col: .5 });
    o.asset('scarecrow', { shirt: material('pano', '4A5A78') }, { x: -20.6, z: -9.7, rot: PI * .1, col: .3 }); o.asset('scarecrow', { shirt: material('pano', 'B5613C') }, { x: 16, z: -7, rot: .3, col: .3 });
    // quintal: pão, galinheiro, carroça de feno, fardos
    o.em(5, 15.4, -PI / 2, () => P.banca(o, { cores: ['D9A83A'], bens: 'bread' })); o.asset('chicken-coop', { paint: material('tabua', 'B5613C'), roof: material('palha', 'C98E3A') }, { x: 8.3, z: 13.8, rot: -PI / 2 });
    o.asset('cart', { load: 'hay' }, { x: -7.4, z: 12.3, rot: PI / 2 }); o.asset('haystack', { size: 2.2 }, { x: -4, z: 12.5, esc: .7, col: .7 }); o.asset('haystack', { style: 'bales' }, { x: 8.4, z: .4, rot: -PI / 2 + .2 }); o.asset('haystack', { style: 'round' }, { x: 12.2, z: 1.2, rot: .5 });
    o.asset('fallen-log', { length: 2.2, diameter: .5 }, { x: -12.4, z: 11.4, rot: .3 }); for (const [x, z, e] of [[-13.2, 12, 1.5], [-11.4, 11.8, 1.1], [-13.4, 7.6, 1.2]]) o.asset('mushroom', { style: x < -13 ? 'brown' : 'red', height: .35 }, { x, z, rot: x, esc: e, col: false });
    for (const [x, z] of [[-3.6, 9.4], [6, -7.4]]) { P.saco(o, x, z, 0, 'D8C79A', true); o.asset('sack', { count: 3, cloth: material('pano', 'CDB98A') }, { x: x + .9 * (x < 0 ? -1 : 1), z: z + .5, rot: x, col: .5 }); }
    for (const [x, z, h] of [[-9, 15.4, 5.6], [9.1, 16.6, 5.6]]) P.arvore(o, x, z, { h, folha: '7E9C46', sem: 1, f: 2 }); P.barril(o, 5.4, 11.6); for (const [x, z] of [[-6.4, -2.6], [6.4, -1], [-2.4, 4.6], [2.4, 14]]) P.poste(o, x, z, { cor: 'FFD070' }); P.varal(o, [-6.4, 2.6, -2.6], [6.4, 2.6, -1], [O, K, G, 'B5613C'], { n: 11 });
    // chão vestido: flores perto das colmeias e das casas, capim no resto
    const livre = P.longe(this.postos, 1.6), verde = (x, z) => livre(x, z) && Math.abs(x) > 2.1 && !(Math.abs(x) < 7.8 && z < .4 && z > -12.4) && !(Math.abs(z - 5) < 2 && Math.abs(x) > 9.6) && !(Math.abs(x) > 10 && (z < 2.8 || z > 12.2)) && !(x < -2.6 && x > -7.4 && z > 13.6 && z < 19.4);
    P.relva(o, [['flowers', { kind: 'lavender', count: 7 }, 10], ['flowers', { kind: 'daisy' }, 6]], (x, z) => verde(x, z) && x > 14.4 && z > 7, { sem: 5 }); P.relva(o, [['grass-tuft', {}, 60], ['grass-tuft', { style: 'wheat', height: .6 }, 24], ['flowers', { kind: 'poppy' }, 9], ['flowers', { kind: 'mixed' }, 7]], verde, { raio: 22, sem: 2 });
    o.luz(8.2, 2, -4, 0xffc070, 8, 9); o.luz(5, 2, 15.4, 0xffc070, 6, 7);
    // em volta: celeiro no fim da rampa do leste, moinho no do oeste, padaria ao sul e o vale plantado
    P.fundo(o, cena, (f, alt) => {
      const em = (id, op, x, z, rot, mais = {}) => f.asset(id, op, { x, z, y: alt(x, z), rot, f: 2, ...mais });
      em('barn', { width: 8, depth: 9, look: 'red', door: 'closed', roofTexture: material('telha', '8C5A3A') }, 30.5, 5, -PI / 2, { f: 3 }); em('silo', { roof: material('palha', 'C98E3A') }, 29, -.2, 0); em('silo', { roof: material('palha', 'C98E3A') }, 29, 10.4, 0); em('cart', { load: 'grain' }, 25.6, 9.4, .4);
      em('windmill', { height: 10, look: 'stone', door: 'closed', gallery: false }, -30, 5, PI / 2, { f: 3 }); em('haystack', {}, -26, 9.6, 0); em('haystack', {}, -26.4, .4, 1);
      em('bakery', { floors: 1, door: 'closed', roofTexture: material('telha', 'B5613C') }, -6.5, 28.5, PI, { f: 3 }); em('silo', { roof: material('palha', 'C98E3A') }, 6, 27, 0); em('haystack', {}, 9, 28.6, 2); em('cart', { load: 'grain' }, 3.6, 26.4, 2.6); em('windmill', { height: 10, look: 'stone', door: 'closed', gallery: false }, 27, -41, -.5, { f: 3 });
      for (const s of [-1, 1]) for (const [a, w] of [[22.4, 3], [26.4, 3], [30.4, 3]]) for (let z = -36; z < 36; z += 12) { const c = talhao(s * (a + 1.6), z + 6); if (c === 'fallow' || (z + 12 > -2 && z < 12 && a < 37)) continue; const x = s * (a + 1.8), n = z === -24 ? 4 : 0; if (n || z === -36) for (const q of [2, 6]) f.asset('crop-field', { width: w, depth: 3.5, crop: c }, { x, z: z + 2 + q, y: alt(x, z + 2 + q), f: 2 }); else f.asset('crop-field', { width: w, depth: 9.5, crop: c }, { x, z: z + 7, y: alt(x, z + 7), f: 2 }); }
      for (const [k, z] of [-22, -26, -30, -34].entries()) for (const x of [-15.5, -6, 6, 15.5]) { const c = ['wheat', 'corn', 'sunflower', 'wheat', 'cabbage'][(k * 2 + Math.round(x + 20)) % 5]; if (k || Math.abs(x) > 9) f.asset('crop-field', { width: 8, depth: 3, crop: c }, { x, z, y: alt(x, z), f: 2 }); }
      for (const [x, z, h] of [[-14, -38, 7], [13, -38, 7], [-25, -44, 7], [45, -14, 7], [-46, 20, 7], [44, 26, 7], [14, 33, 7], [-15, 31, 7], [-1, -45, 7]]) em('tree', { species: 'oak', height: h, leaves: material('folha', '7E9C46'), seed: 1 }, x, z, x, { f: 4 });
    });
  },
  ar: (c) => [P.CLIMAS.polen(c, 'FFE9A0')],
  arauto: 'Cerealto! Me deram um pão quentinho na chegada. Já quero saber se posso levar mais um.',
  adeus: { nome: 'Vovô Broa', cfg: { headwear: 'chefHat', headwearColor1: 'F4E4C4', hair: 'bald', accessories: ['beard'], hairColor: 'E8E8EE' }, falas: ['Assei pão desde cedo, pra não ficar pensando no sorteio. Não adiantou muito.', 'Leva um pouquinho de casa com você. Só deixam levar uma coisa.'], objeto: 'um punhado de sementes costurado num paninho' },
};
