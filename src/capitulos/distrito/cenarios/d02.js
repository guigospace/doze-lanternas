// Ferrobravo — estaleiro com um casco em construção.
import * as P from './comum.js';
const { sm, n2, PI } = P;
const A = '5A6672', F = '8C4B3A', L = 'E07A3A';
export default {
  abertura: { titulo: 'Ferrobravo', texto: 'Hoje à noite, dois jovens daqui serão sorteados para a Vigília, um torneio mortal. Aproveite três minutos para treinar.' },
  ceu: { cor: 0xffd9b0, intensidade: 2.3, ceu: 0xb9c6d2, chao: 0x5a4a44, ambiente: 2, direcao: [-8, 12, 7], fundo: 0xa9aeb2, neblina: [30, 95] }, tarde: { cor: 0xff7a3a, fundo: 0x9a6a5a, direcao: [-14, 4, 6] },
  mundo: { altura: (x, z) => x > 18 ? -3 : (z > 19 && x > 2 ? -3 : 0) + sm(-x, 23, 40) * 9 + sm(-z, 23, 40) * 6 + (x < 17 && Math.abs(x) > 23 ? n2(x, z, 6) * 2 : 0), agua: -.8 },
  terreno: { cor: (x, z, h) => h < -1 ? '39454A' : n2(x, z, 3, 5) > .68 ? '6A5A52' : (Math.floor(x / 2) + Math.floor(z / 2)) % 2 ? '7E7A78' : '757170', lado: () => '5A5450' }, agua: { cor: '3E5A66', opacidade: .9, brilho: 'C9D6DA' },
  nascer: { x: -4, z: 17, rot: PI }, praca: { x: -5, z: -15, rot: 0 }, sino: { x: .6, z: -12.6, rot: -.4 }, palanque: '7A5A48',
  postos: [
    { hab: 'forca', x: -9, z: 5, rot: -PI / 2, nome: 'Bigorna grande', texto: 'Rachar lenha para a fornalha', fazer: (o) => { o.cx(0, 0, 1.4, .8, .5, .8, P.MADE); o.cx(0, .5, 1.4, .5, .2, .4, '4A525C'); o.cx(0, .7, 1.4, 1.1, .24, .46, '59626D'); o.cx(.1, .94, 1.4, .6, .07, .3, 'FF9A4A', { brilho: true }); o.colC(0, 1.4, .5, { topo: .9 }); P.cepo(o, 1.5, 1.5); P.corda(o, [-1.1, 0, 1.2], [-.9, 1.4, 1.6], .08, P.MADC); o.cx(-.9, 1.3, 1.6, .3, .3, .46, '4A525C'); } },
    { hab: 'oficio', x: 7.4, z: 2, rot: PI / 2, nome: 'Costura do casco', texto: 'Forjar a espada da proa', fazer: (o) => { P.caixote(o, -1.4, .9, .7); for (let i = 0; i < 5; i++) o.cx(-1.6 + i * .1, .7, .8 + (i % 2) * .1, .06, .08, .06, L); o.cx(1.3, 0, .9, .6, .5, .6, '4A525C'); o.cx(1.3, .5, .9, .5, .06, .5, 'FF9A4A', { brilho: true }); } },
    { hab: 'tempera', x: -13.2, z: -2.5, rot: -PI / 2, nome: 'Fornalha aberta', texto: 'Levar um recado até a serra', fazer: (o) => { o.cx(1.5, 0, .9, 1, .4, 1, '2E2A2A'); for (let i = 0; i < 6; i++) o.cx(1.2 + (i % 3) * .28, .36, .7 + (i % 2) * .3, .26, .22, .26, '23201F'); P.corda(o, [-1.2, 0, .8], [-1.1, 1.5, 1.2], .07, P.MADC); } },
    { hab: 'hastes', x: 12, z: 15.5, rot: PI / 2, nome: 'Varas de gancho', texto: 'Fisgar as cargas', fazer: (o) => { for (let i = 0; i < 4; i++) { P.corda(o, [-1.5 + i * .16, 0, .5], [-1.4 + i * .16, 2.6, .9], .06, P.MADC); o.cx(-1.4 + i * .16, 2.5, .95, .06, .1, .3, P.FERRO); } } },
  ],
  moradores: [
    { nome: 'Malhadora', x: -11, z: 8, rot: -PI / 2, faz: 'Attack', cada: 1.9, arma: 'axe2H', som: 'martelo', falas: ['Quer aprender a malhar? Mantém o ritmo e deixa o peso do martelo fazer o trabalho.', 'Tô descontando a raiva na chapa hoje. Odeio dia de sorteio.'] },
    { nome: 'Rebitador', x: 8, z: -2.6, rot: PI / 2, faz: 'PickUp', cada: 2, som: 'martelo', falas: ['Esse casco leva quatro mil rebites, e quase todos são meus. Meu ombro que o diga.', 'Tem gente que esconde coisa debaixo da proa do navio. Se quiser olhar, eu não vi nada.'] },
    { nome: 'Foguista', x: -13.4, z: .4, rot: -PI / 2, faz: 'PickUp', cada: 2.8, falas: ['Dobra o joelho quando levantar a pá, senão acaba com as costas. Vale pra qualquer peso.', 'Fica um pouco aqui perto da fornalha. Quem aguenta esse calor aguenta muita coisa.'] },
    { nome: 'Capataz do cais', x: 4, z: 10, faz: 'anda', rota: [[4, 12], [12, 12], [3, 7], [-3, 9]], falas: ['Dei folga pro pessoal mais cedo por causa da cerimônia. Ninguém consegue trabalhar direito hoje.', 'Meu sobrinho foi sorteado faz seis anos. Então treina, por favor. Usa esse tempo.'] },
    { nome: 'Pescadora de sucata', x: 16.4, z: 17.4, rot: PI / 2, faz: 'Sit', falas: ['Quase não tem mais peixe nesse porto. Eu vivo de vender o parafuso que vem na rede.', 'Tem uma chapa velha no canto das caixas, perto da grua, com umas coisas escritas. Já viu?'] },
    { nome: 'Aprendiz', x: -3, z: 2, faz: 'anda', rota: [[-3, 3], [3, -2], [-8, -1]], cfg: { height: 'short' }, falas: ['Hoje eu carreguei a corrente sozinho! Tá, metade dela. Mas metade já pesa muito.', 'Se sortearem você, você volta, né? Promete?'] },
    { nome: 'Soldador', x: 8.2, z: 6.8, rot: PI / 2, faz: 'PickUp', cada: 2.4, falas: ['Uma solda malfeita solta no mar, e aí morre gente. Por isso eu confiro tudo duas vezes.', 'Não olha direto pra solda, que machuca a vista. Olha pra peça do lado.'] },
  ],
  bichos: [{ tipo: 'quadruped', preset: 'dog', cfg: { fur: '4A4240', belly: '8A7A70' }, x: -6, z: 11, raio: 4, escala: .9 }, { tipo: 'bird', preset: 'duck', cfg: { plumage: 'E8E8E8', wingColor: 'A9AEB2' }, voa: { r: 13, y: 9, vel: .3, cx: 12 } }],
  descobertas: [
    { x: 13, z: -10.8, texto: 'Vasculhar sob a proa', achado: 'Uma caixinha de rebites gravados à mão, cada um com o apelido de alguém que trabalhou no navio.', dica: 'Contra quem usa armadura ou escudo, prefira armas pesadas, como machado e malho.', hab: 'forca' },
    { x: 18.2 - .9, z: -20, texto: 'Ler a chapa enferrujada', achado: 'O registro de um navio que fugiu daqui há vinte anos. No destino, escreveram só "longe".', dica: 'Procure sucata perto de ruínas. É mais seguro do que disputar as caixas da Coroa, no centro da arena.', hab: 'oficio' },
  ],
  construir(o) {
    // casco: cavernas de aço, chapas até a metade, andaimes
    o.em(13, 0, 0, () => {
      for (let i = 0; i <= 14; i++) { const z = -9 + i * 1.28, b = 3.1 * Math.sqrt(Math.max(.02, 1 - (Math.abs(z) / 10.4) ** 2.6)); o.cx(0, .8, z, b * 1.2, .3, .24, F); for (const s of [-1, 1]) for (let k = 0; k < 6; k++) { const w = b * (.6 + .4 * Math.sin((k + 1) / 6 * PI / 2)); o.cx(s * w, 1 + k * .85, z, .22, .87, .22, k % 2 ? F : '7A4030'); } }
      for (let i = 0; i < 14; i++) for (let k = 0; k < (i < 5 ? 5 : i < 9 ? 3 : 1); k++) for (const s of [-1, 1]) { const z = -8.4 + i * 1.28, b = 3.15 * Math.sqrt(Math.max(.02, 1 - (Math.abs(z) / 10.4) ** 2.6)), w = b * (.6 + .4 * Math.sin((k + 1) / 6 * PI / 2)); o.cx(s * w, 1 + k * .85, z, .1, .84, 1.3, (i + k) % 3 ? A : '66727E'); o.cx(s * (w + .06), 1.1 + k * .85, z, .04, .06, 1.2, '3E4750'); }
      o.cx(0, .5, 0, .5, .4, 19.4, '4A3630'); for (let z = -8; z <= 8; z += 4) o.cx(0, 0, z, 2.6, .55, .5, P.MADE); o.cx(0, .8, -9.8, .3, 6, .3, F); o.cx(0, .8, 9.6, .3, 5.2, .3, F);
      o.col(0, 0, 4.6, 18.6, { topo: 6 });
      for (let z = -6; z <= 6; z += 4) { for (const x of [-4.2, -3.4]) o.cx(x, 0, z, .12, 4.6, .12, P.MADC); } for (const y of [2.4, 4.4]) o.cx(-3.8, y, 0, 1, .1, 13, P.MAD);
    });
    // fundição
    o.em(-18, -2.5, PI / 2, () => { P.casa(o, { w: 9, d: 5, h: 4.2, cor: F, viga: '3A3432', corTeto: '4A525C', altoTeto: 1.6, frente: false, janela: 'FF9A4A' }); o.cx(0, 0, 2.6, 2.4, 2.6, .5, '4A3A36'); o.cx(0, .4, 2.75, 1.7, 1.6, .3, 'FF8A30', { brilho: true }); o.cx(0, .4, 2.8, 1, .9, .3, 'FFE08A', { brilho: true }); o.col(0, 2.7, 2.4, .5); for (const s of [-1, 1]) { o.cx(s * 3, 4, -1, 1.1, 6, 1.1, '6A3A2E'); o.cx(s * 3, 10, -1, 1.3, .4, 1.3, '3A2A26'); } o.luz(0, 1.6, 4, 0xff7a28, 30, 14); });
    // grua que gira
    o.em(5, 16, 0, () => { o.cx(0, 0, 0, 1.6, .6, 1.6, A); for (const [x, z] of [[-.5, -.5], [.5, -.5], [-.5, .5], [.5, .5]]) o.cx(x, .6, z, .16, 7, .16, L); for (let i = 0; i < 7; i++) o.cx(0, 1 + i, 0, 1.1, .1, 1.1, 'B85E2A'); o.colC(0, 0, .9); o.viva(0, 7.6, 0, (p) => { p.cx(0, 0, 0, 1.4, 1, 1.4, A); p.cx(0, .5, 2.42, .4, .4, 9.5, L); p.cx(0, .4, -1.8, .9, .9, 1, '3E4750'); p.cx(0, -3, 6.6, .05, 3.6, .05, '2A2A2A'); p.cx(0, -3.7, 6.6, 1.4, .7, .5, 'A9713E'); }, (m, t) => { m.rotation.y = Math.sin(t * .22) * 1.1 + .4; }); });
    o.em(-13, 14, PI / 2 + .3, () => P.casa(o, { w: 5.4, h: 3, cor: 'A98A78', corTeto: '4A525C', viga: '4A3630', chamine: true })); o.em(-19, 9, PI / 2, () => P.casa(o, { w: 4.6, h: 3, cor: '9A7A6A', corTeto: '5A3A30', chamine: true })); o.em(-16, -15, .5, () => P.casa(o, { w: 5, h: 3.2, cor: 'A98A78', corTeto: '4A525C' }));
    for (const [x, z, s, y] of [[9, 18.1, .9, 0], [10, 17.7, .7, 0], [9.1, 18, .6, .9], [-6, 8.6, .7, 0], [15.4, -18, .9, 0], [16.4, -17.4, .7, 0], [2.6, -18, .8, 0]]) P.caixote(o, x, z, s, y, x); for (const [x, z] of [[-12, 4], [6, -12], [6.6, -12.5], [-1, 19]]) P.barril(o, x, z);
    for (let i = 0; i < 5; i++) o.cx(5.4, .12 * i, -15 + (i % 2) * .2, 1.4, .12, 3, i % 2 ? A : '66727E'); o.col(5.4, -15, 1.4, 3, { base: 0, topo: .6 });
    for (const lado of [[-17, -13, -9, -5, -1, 3, 8, 13.4], [17.6, 21.6]]) lado.forEach((z, i) => { o.cx(17.6, 0, z, .4, .5, .4, '3A3432'); o.colC(17.6, z, .22, { base: -1, topo: .5 }); if (i) P.corda(o, [17.6, .4, lado[i - 1]], [17.6, .4, z], .08, '3E4750'); });   // vão livre na entrada do cais
    P.deque(o, 20, 15.5, 5, 3, .04, { pe: -3, cor: P.MADE }); o.em(0, 0, 0, () => { for (const [x, z] of [[21.5, 14.6], [21, 16.3]]) P.caixote(o, x, z, .6); }, .04);
    o.em(13, -10.9, .3, () => { o.cx(0, 0, 0, .5, .26, .34, P.MADE); o.cx(0, .26, 0, .54, .06, .38, 'C98E52'); }); o.em(17.1, -20.8, -.1, () => { o.cx(0, -.1, 0, 1.3, 1.3, .08, '9A5A3A', { rx: -.12 }); for (let i = 0; i < 4; i++) o.cx(-.1 + (i % 2) * .1, .3 + i * .2, .05 - i * .02, .8 - (i % 2) * .2, .06, .06, 'D9C9B0'); });
    for (const [x, z] of [[-11.5, -8], [2.4, -8], [-10.6, 1.8], [2.4, -1.5]]) P.poste(o, x, z, { mad: '3E4750', cor: 'FFB060' });
  },
  ar: (c) => [P.CLIMAS.fumaca(c, [{ x: -19, y: 10.4, z: -5.5 }, { x: -19, y: 10.4, z: .5 }], '8A8480'), P.CLIMAS.brasas(c, [{ x: -14.8, y: 1.6, z: -2.5 }, { x: 9.6, y: 2, z: 6.8 }])],
  arauto: 'Ferrobravo, que recepção calorosa! E que barulho. Ainda estou com o martelo no ouvido.',
  adeus: { nome: 'Capataz do cais', cfg: { width: 'wide', accessories: ['beard'] }, falas: ['Já vi muita gente forte passar por esse cais, e você não fica atrás. Eu falo sério.', 'Pega uma coisa daqui pra levar com você.'], objeto: 'um rebite de cobre com o seu apelido gravado' },
};
