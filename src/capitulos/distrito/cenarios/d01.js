// Vidrália — fornos de vidro no deserto.
import * as P from './comum.js';
const { sm, n2, borda, PI } = P;
const vidro = ['4FB3BF', '7FD6D0', 'E07A5A', 'F2C14E', '9AD0E8'];
const garrafa = (o, x, y, z, c, s = 1) => { o.cx(x, y, z, .2 * s, .3 * s, .2 * s, c); o.cx(x, y + .3 * s, z, .1 * s, .16 * s, .1 * s, P.mix(c, 'FFFFFF', .3)); };
const estilhaco = (o, x, z, h, c, rx, rz) => { o.cx(x, -.4, z, .55, h, .34, c, { rx, rz, ry: h }); o.cx(x, h * .3, z + .02, .2, h * .5, .4, P.mix(c, 'FFFFFF', .55), { rx, rz, ry: h, brilho: true }); };
export default {
  abertura: { titulo: 'Vidrália', texto: 'Hoje à noite, dois jovens daqui serão sorteados para a Vigília, um torneio mortal. Você tem três minutos para treinar.' },
  ceu: { cor: 0xffe2ab, intensidade: 3.1, ceu: 0xcfe6f2, chao: 0xc98f4e, ambiente: 1.9, direcao: [9, 12, 5], fundo: 0xf0cf98, neblina: [38, 105] }, tarde: { cor: 0xff9a4e, fundo: 0xe08a5c, direcao: [14, 4, 5] },
  mundo: { altura: P.plano((x, z) => sm(borda(x, z), 16, 30) * (3 + 4 * n2(x, z, 11)) + (borda(x, z) > 14 ? n2(x, z, 5, 3) * .8 : n2(x, z, 7) * .25), [[0, -7.5, 7.5, 8.3], [9, 13, 1.2]]) },
  terreno: { cor: (x, z, h) => Math.abs(x) < 6.5 && z < 0 && z > -13 ? (Math.floor(x) + Math.floor(z) & 1 ? 'D9B27C' : 'CFA56C') : P.mix('E0B070', 'F2D49A', n2(x, z, 4, 2) * .7 + (Math.sin(z * 1.4 + n2(x, z, 9) * 9) > .7 ? .25 : 0)), lado: () => 'C08848' },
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
    const forno = (x, z, r, rot) => o.em(x, z, rot, () => { P.cupula(o, 0, 0, 0, r, 'B8683E', { alto: 1.15 }); for (let i = 0; i < 3; i++) o.cx(0, .2 + i, 0, r * 2.06 - i * i * .16, .16, r * 1.5, '7A3E28'); o.cx(0, r * 1.1, 0, .9, 2.4, .9, '8A4A30'); o.cx(0, r * 1.1 + 2.4, 0, 1.1, .25, 1.1, '5A3020'); o.cx(0, .3, r - .15, 1.6, 1.6, .5, '7A3E28'); o.cx(0, .5, r + .02, 1.1, 1.1, .3, 'FFB84A', { brilho: true }); o.cx(0, .5, r + .05, .7, .6, .3, 'FFF0B0', { brilho: true }); o.col(0, 0, r * 2, r * 1.42); o.col(0, 0, r * 1.42, r * 2); o.luz(0, 1.2, r + 1, 0xff8a30, 26, 13); });
    forno(-14.6, -3.5, 3, PI / 2); forno(-15.4, -10.8, 2.3, PI / 2 - .4);
    for (const [x, z, r, t, w] of [[13, -7.5, 0, 'cupula', 5], [14.5, 1, -PI / 2, 'plano', 4.6], [-13, 14.5, PI / 2 + .4, 'cupula', 4.4], [15, 18.4, PI, 'plano', 5], [-5, 20, PI, 'cupula', 4.4]]) o.em(x, z, r, () => P.casa(o, { w, d: 4.2, h: 2.8, cor: 'E8C894', viga: 'A06A3C', teto: t, corTeto: t === 'cupula' ? '4FB3BF' : 'C98E52', janela: '9FE4DC', base: 'B98A54' }));
    o.em(0, 7, 0, () => { o.cx(0, -.3, 0, 3, .7, 3, 'B98A54', { col: true }); estilhaco(o, 0, 0, 5, vidro[0], .06, .05); estilhaco(o, .7, .3, 3.4, vidro[1], .1, -.2); estilhaco(o, -.7, .1, 3.8, vidro[2], -.08, .2); estilhaco(o, .1, -.7, 2.8, vidro[3], -.25, 0); estilhaco(o, -.2, .8, 2.2, vidro[4], .28, .1); o.colC(0, 0, 1.1); });
    o.em(12, -2.2, 0, () => P.banca(o, { cores: ['4FB3BF', 'F6E3B4'], itens: vidro })); o.em(-6, 13, PI / 2, () => P.banca(o, { cores: ['E0A458', 'F6E3B4'], itens: ['C98E52', '4FB3BF', 'B5613C'] }));
    for (const [x, z, h] of [[17, -9.5, 4], [19, -6.4, 3.4], [-19, 6, 4.4], [9, 19, 3.6], [-9, 17.4, 3.8]]) P.palmeira(o, x, z, { h, rot: x });
    for (const [x, z] of [[-9, 9.6], [-9.6, 10.4], [9.8, 6.8], [4.4, 14]]) P.saco(o, x, z, 0, 'E8CC90'); for (const [x, z] of [[10.4, -5], [15.6, -4.8], [-10.4, 12]]) P.vaso(o, x, z, { planta: '7A9A5A', flor: 'E07A5A' });
    o.em(18.7, -8.2, .5, () => { o.cx(0, -.2, 0, 1.3, .34, 1, 'E8CC90'); o.cx(0, .1, 0, .8, .14, .4, 'B5613C', { rz: .12 }); o.cx(0, .2, 0, .6, .08, .16, '7A3E28', { rz: .12 }); });   // molde meio enterrado
    o.em(-17.9, -10.9, PI / 2 + PI, () => { o.cx(0, -.2, 0, 1.6, 1.7, .2, '8A4A30'); for (let i = 0; i < 9; i++) o.cx(-.6 + (i % 5) * .3, .3 + Math.floor(i / 5) * .55, .1, .05, .36, .03, 'F0D0A8'); });   // riscos da parede de trás
    for (const s of [-1, 1]) { P.poste(o, s * 7.4, -8, { cor: 'FFC870' }); P.poste(o, s * 7.4, -1, { cor: 'FFC870' }); } P.varal(o, [-7.4, 2.6, -1], [7.4, 2.6, -1], ['4FB3BF', 'F2C14E', 'E07A5A']); P.varal(o, [-7.4, 2.6, -8], [7.4, 2.6, -8], ['F2C14E', '4FB3BF']);
  },
  ar: (c) => [P.CLIMAS.poeira(c), P.CLIMAS.brasas(c, [{ x: -11, y: 1.4, z: -3.5 }, { x: -14.6, y: 5.8, z: -3.5 }])],
  arauto: 'Que cidade linda, Vidrália! Só não encostei em nada, porque vi o preço das taças.',
  adeus: { nome: 'Mestre Cadinho', cfg: { hair: 'bald', accessories: ['beard'], hairColor: 'E8E8EE' }, falas: ['Eu queria dizer que vai dar tudo certo, mas não sei. Só sei que você aprende rápido.', 'Leva alguma coisa daqui, pra lembrar da gente.'], objeto: 'uma lasca azul do primeiro forno, presa num cordão' },
};
