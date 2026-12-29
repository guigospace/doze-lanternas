// Alto Mirante — falcoaria à beira do penhasco.
import * as P from './comum.js';
const { sm, n2, PI } = P;
const beira = (z) => 13.5 + (n2(9, z, 5) - .5) * 4;
const alto = (x, z) => { const t = z > 2 && z < 9 ? sm(-x, 6, 13) : sm(-x, 9.2, 9.8); return t * 3.5; };
const poleiro = (o, x, z, c = 'C8553D') => o.em(x, z, 0, () => { o.cx(0, 0, 0, .12, 1.5, .12, P.MADE); o.cx(0, 1.5, 0, .8, .1, .1, P.MADC); o.cx(0, 1.2, .07, .3, .3, .04, c); o.colC(0, 0, .14, { base: -1, topo: 1.6 }); });
export default {
  abertura: { titulo: 'Alto Mirante', texto: 'Hoje à noite, dois jovens daqui serão sorteados para a Vigília, um torneio mortal. Você tem três minutos para treinar.' },
  ceu: { cor: 0xfff2dc, intensidade: 2.7, ceu: 0xbcd6f2, chao: 0x5c6272, ambiente: 2, direcao: [10, 13, 2], fundo: 0xb4cbe0, neblina: [40, 120] }, tarde: { cor: 0xffa070, fundo: 0xc98f9a, direcao: [15, 4, 1] },
  mundo: { altura: (x, z) => x > beira(z) ? -26 - n2(x, z, 9) * 8 : alto(x, z) + sm(-x, 23, 36) * 16 + sm(-z, 23, 36) * 14 + (x < -23 || z < -23 ? n2(x, z, 5) * 5 : 0) },
  terreno: { cor: (x, z, h) => h > 13 ? 'F2F5FA' : h < -10 ? '8494A8' : n2(x, z, 4, 4) > .52 ? P.mix('7F9A6A', 'A8B884', n2(x, z, 2)) : P.mix('8A92A0', 'A4AAB4', n2(x, z, 3, 8)), lado: () => '737C90' },
  nascer: { x: 2, z: 17, rot: PI }, praca: { x: 2, z: -15, rot: 0 }, sino: { x: 7.6, z: -12.6, rot: -.4 }, palanque: '7A6A5E',
  postos: [
    { hab: 'pontaria', x: 10.2, z: 3, rot: PI / 2, nome: 'Linha do abismo', texto: 'Atirar por cima do vazio', fazer: (o) => { P.cerca(o, -2, 1.1, 2, 1.1, { h: .8 }); o.cx(-1.6, 0, .4, .4, .9, .4, P.MADE); for (let i = 0; i < 5; i++) P.corda(o, [-1.7 + i * .05, .6, .4], [-1.8 + i * .1, 1.4, .4], .03, 'E9E4D4'); } },
    { hab: 'agilidade', x: -3.4, z: 12.5, rot: -PI / 2, nome: 'Estacas de salto', texto: 'Correr sobre as estacas', fazer: (o) => { for (let i = 0; i < 7; i++) { const x = Math.sin(i * 1.9) * 1.1, z = 1.4 + i * .8, h = .5 + (i % 3) * .35; o.cx(x, -.2, z, .4, h + .2, .4, i % 2 ? P.MAD : P.MADC); o.colC(x, z, .22, { base: 0, topo: h }); } } },
    { hab: 'furtividade', x: -14, z: -10, rot: -PI / 2, nome: 'Esconderijo dos ninhos', texto: 'Chegar ao ninho sem ruído', fazer: (o) => { for (let i = 0; i < 9; i++) o.cx(-1.6 + i * .4, 0, 1.2 + (i % 2) * .15, .36, .9 + (i % 3) * .2, .2, i % 2 ? '7F8F5A' : '66784A'); o.cx(0, 0, 3.4, 1.4, 1, 1.4, '7E879A', { col: true }); for (let i = 0; i < 10; i++) { const a = i * .63; o.cx(Math.cos(a) * .5, 1, 3.4 + Math.sin(a) * .5, .3, .2, .16, P.MADC, { ry: -a }); } for (const x of [-.14, .14]) o.cx(x, 1.04, 3.4, .2, .24, .2, 'E9E4D4'); } },
    { hab: 'folego', x: 9, z: -6, rot: PI / 2, nome: 'Trompa das aves', texto: 'Soprar a trompa que chama as aves', fazer: (o) => { o.cx(0, 0, .9, .16, 1.2, .16, P.MADE); for (let i = 0; i < 7; i++) o.cx(0, 1.15 + i * .05, .5 + i * .32, .14 + i * .1, .14 + i * .1, .34, i % 2 ? 'C8A46A' : 'B08A50'); o.colC(0, .9, .2); } },
  ],
  moradores: [
    { nome: 'Falcoeira Rêmige', x: -12.4, z: -1, rot: 1.2, faz: 'PickUp', cada: 4, cfg: { hair: 'twinBraids', gloves: 'leather' }, falas: ['Essa aqui sempre volta pro meu braço. Tomara que todo mundo volte pra casa hoje também.', 'Tem um ninho abandonado na quina norte do terraço. Dá uma olhada, acho que deixaram uma coisa lá.'] },
    { nome: 'Vigia', x: 11, z: 9.6, rot: PI / 2, faz: null, arma: 'spear', falas: ['Tá vendo o trem lá longe? É da capital. Veio buscar os dois que forem sorteados.', 'Se você for pra arena, sobe num lugar alto e olha em volta antes de decidir pra onde ir.'] },
    { nome: 'Empenador', x: 5, z: 8.6, rot: 0, faz: 'PickUp', cada: 2.6, falas: ['Tô fazendo flecha desde cedo. Pena torta desvia o tiro, então eu refaço quantas vezes precisar.', 'Pode atirar à vontade. Flecha que cai no abismo ninguém vai buscar, e eu tenho mais.'] },
    { nome: 'Pastor das cabras', x: -4, z: 2, faz: 'anda', rota: [[-4, 3], [5, 1], [3, 7], [-3, 8]], falas: ['Vai pular nas estacas? Olha pra próxima, não pra baixo. É assim que as cabras fazem.', 'À tarde o vento fica forte aqui em cima. Anda longe da beirada, tá?'] },
    { nome: 'Velha do farol', x: -14, z: 4.4, rot: 1.6, faz: 'Sit', falas: ['Eu acendo esse farol faz cinquenta anos. Hoje vou deixar aceso a noite toda, por vocês.', 'Guardei um mapa dos ventos atrás da casa do farol. Se achar, pode levar. Eu já sei de cor.'] },
    { nome: 'Arqueiro', x: 10, z: -1, rot: PI / 2, faz: 'Attack', cada: 3.2, arma: 'bow', som: 'arco', falas: ['Se o alvo tá andando, mira um pouco na frente dele. Senão a flecha chega atrasada.', 'Solta o ar devagar e atira no final. A mão treme bem menos.'] },
  ],
  bichos: [{ tipo: 'bird', preset: 'eagle', voa: { r: 9, y: 7, vel: .45, cx: 17, cz: 0, osc: 2 } }, { tipo: 'bird', preset: 'eagle', cfg: { plumage: '8A6A4A' }, voa: { r: 13, y: 11, vel: -.3, cx: 10, cz: -6 } }, { tipo: 'bird', preset: 'eagle', x: -11, z: -1.6, y: 5, rot: 1 }, { tipo: 'quadruped', preset: 'deer', cfg: { fur: 'E9E4D4', horns: 'horns', body: 20, legs: 12 }, x: 1, z: 4, raio: 4, escala: .8 }],
  descobertas: [
    { x: -18, z: -19, texto: 'Olhar o ninho vazio', achado: 'Dentro há uma flecha sem ponta e um bilhete: "Errei de propósito".', dica: 'Se aves levantarem voo de repente, pode ter alguém escondido por perto.', hab: 'furtividade' },
    { x: -20.4, z: 9.6, texto: 'Abrir o mapa dos ventos', achado: 'Um mapa dos ventos da serra, corrigido por três gerações da mesma família.', dica: 'O vento leva seu cheiro e seu som. Aproxime-se com ele soprando no seu rosto.', hab: 'pontaria' },
  ],
  construir(o) {
    o.em(22, 3, 0, () => { o.cx(0, -9, 0, 3.4, 36, 3.4, '7E879A'); o.cx(0, 27, 0, 3, .4, 3, '7F9A6A'); }, -27); o.em(20.8, 3, -PI / 2, () => P.alvo(o, 0, 0, 0, { r: .8, h: 1.5 }), .4); o.em(20, -13, 0, () => { o.cx(0, -6, 0, 4, 36, 4, '737C90'); o.cx(0, 30, 0, 3.6, .4, 3.6, 'F2F5FA'); }, -30);
    o.em(-17, 6, PI / 2, () => { for (let i = 0; i < 8; i++) o.cx(0, i, 0, 3.6 - i * .16, 1, 3.6 - i * .16, i % 2 ? 'B4B8C2' : 'A2A8B4'); o.cx(0, 0, 1.75, 1, 2, .3, P.MADE); o.cx(0, 8, 0, 3.6, .3, 3.6, P.MADE); for (const a of [-1, 1]) for (const b of [-1, 1]) o.cx(a * 1.3, 8.3, b * 1.3, .2, 1.8, .2, P.MADE); o.cx(0, 8.4, 0, 1, 1, 1, 'FFC86A', { brilho: true }); P.telhado(o, 10.1, 3, 3, 'C8553D', { alto: 1.2 }); o.col(0, 0, 3.6, 3.6); o.luz(0, 9, 2, 0xffb060, 10, 12); });
    // falcoaria
    o.em(-13.6, -4.2, PI / 2, () => { P.casa(o, { w: 5.6, d: 4, h: 3, cor: 'B8AE9C', viga: '5A4636', corTeto: 'C8553D', altoTeto: 2 }); }); for (const [x, z] of [[-11, -1.6], [-11, -6.8], [-12.6, 1]]) poleiro(o, x, z);
    for (const [x, z, r, c] of [[-4.6, -7, PI / 2, '6E7F9E'], [7, 16, -PI / 2 - .3, 'C8553D'], [-5, 18.6, PI, '6E7F9E'], [-15.6, 15, PI / 2, '6E7F9E']]) o.em(x, z, r, () => P.casa(o, { w: 4.6, d: 4, h: 2.8, cor: 'A9A49A', viga: '5A4636', corTeto: c, altoTeto: 2.2, chamine: true }));
    o.em(5, 9.8, 0, () => { P.mesa(o, 0, 0, { w: 2 }); for (let i = 0; i < 6; i++) o.cx(-.8 + i * .3, .85, 0, .04, .04, .7, 'E9E4D4'); });
    for (const [x, z] of [[-8, -14], [-7, -18], [-18, -6], [-20, 1], [-9, 20], [-19, 20], [9.4, 20.8], [-17.4, -14.5]]) P.pinheiro(o, x, z, { h: 4.5 + (x * z % 3 + 3) % 3, cor: '4A6A54', neve: x < -12 }); for (const [x, z, e] of [[9, 12, 1.3], [6.6, -20, 1.6], [-7.6, 9.8, 1.1], [11, -10, 1.2]]) P.pedra(o, x, z, e, Math.abs(x) | 0);
    for (let z = -20; z < 20; z += 3) if (Math.abs(z - 3) > 3 && Math.abs(z + 6) > 2.4) { const x = Math.min(P.sm(0, 0, 1) + 12, 11.4); o.cx(x, -.2, z, .16, 1.2, .16, P.MADE); o.cx(x, .7, z + .1, .3, .3, .05, 'C8553D'); o.colC(x, z, .1, { base: -1, topo: 1 }); }
    P.varal(o, [-3, 4.4, -10], [11.6, 3.6, -7.6], ['C8553D', 'E9E4D4', '6E7F9E'], { n: 13 }); P.varal(o, [-3, 4.4, -4], [-15.4, 9, 6], ['C8553D', 'E9E4D4', '6E7F9E'], { n: 13, cai: 1.4 }); o.cx(-3, 0, -10, .14, 4.5, .14, P.MADE); o.cx(-3, 0, -4, .14, 4.5, .14, P.MADE);
    o.em(-18.4, -19.6, .4, () => { o.cx(0, -.3, 0, 1, .8, 1, '7E879A'); for (let i = 0; i < 9; i++) { const a = i * .7; o.cx(Math.cos(a) * .36, .5, Math.sin(a) * .36, .3, .18, .13, i % 2 ? P.MADC : P.MADE, { ry: -a - PI / 2 }); } });   // ninho vazio
    o.em(-20.8, 9.6, PI / 2, () => { o.cx(0, 0, 0, .9, .4, .5, P.MADE); o.cx(0, .4, 0, .94, .08, .54, P.MADC); o.cx(0, .48, 0, .7, .1, .1, P.PAPEL); o.col(0, 0, .9, .5, { base: -1, topo: .5 }); });   // mapa dos ventos enrolado
    for (const [x, z] of [[-2, -1.5], [8, .5], [4, 13]]) P.poste(o, x, z, { cor: 'FFC870' });
  },
  ar: (c) => [P.CLIMAS.polen(c, 'E9E4D4')],
  arauto: 'Alto Mirante! São oitocentos degraus até aqui, e eu contei todos. A vista compensa.',
  adeus: { nome: 'Falcoeira Rêmige', cfg: { hair: 'twinBraids', gloves: 'leather' }, falas: ['Eu vi você crescer correndo nesse terraço. Não sei nem o que dizer.', 'Leva uma coisa daqui com você. Pode escolher.'], objeto: 'uma pena de falcão, a mais comprida da asa' },
};
