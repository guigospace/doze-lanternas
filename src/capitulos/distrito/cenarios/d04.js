// Marabrava — ilhas de coral e plataformas de mergulho.
import * as P from './comum.js';
const { sm, n2, PI } = P;
const ilha = (x, z, cx, cz, rx, rz, h) => h * 1.6 * (1 - sm(Math.hypot((x - cx) / rx, (z - cz) / rz), .55, 1.25));
const coral = (o, x, y, z, c, s = 1) => { o.cx(x, y, z, .24 * s, .9 * s, .24 * s, c); for (let i = 0; i < 4; i++) { const a = i * 1.7; o.cx(x + Math.cos(a) * .3 * s, y + (.3 + i * .16) * s, z + Math.sin(a) * .3 * s, .18 * s, .6 * s, .18 * s, P.mix(c, 'FFFFFF', i * .1)); o.cx(x + Math.cos(a) * .18 * s, y + (.3 + i * .16) * s, z + Math.sin(a) * .18 * s, .3 * s, .14 * s, .2 * s, c, { ry: -a }); } };
const barco = (o, c) => { o.cx(0, 0, 0, 1.3, .2, 3.2, P.MADE); for (const s of [-1, 1]) { o.cx(s * .68, .12, 0, .14, .5, 3.3, c); o.cx(s * .35, .12, 1.8, .14, .56, .9, c, { ry: -s * .75 }); } o.cx(0, .12, -1.62, 1.3, .5, .14, c); o.cx(0, .42, -.4, 1.2, .08, .4, P.MADC); };
export default {
  abertura: { titulo: 'Marabrava', texto: 'Hoje à noite, dois jovens daqui serão sorteados para a Vigília, um torneio mortal. Você tem três minutos para treinar.' },
  ceu: { cor: 0xfff4da, intensidade: 3, ceu: 0xb8ecf5, chao: 0x7fb8a8, ambiente: 2, direcao: [-7, 13, 8], fundo: 0xa9dde6, neblina: [42, 120] }, tarde: { cor: 0xff9070, fundo: 0xf0a08a, direcao: [-14, 4, 8] },
  mundo: { altura: P.plano((x, z) => { const h = Math.max(ilha(x, z, 0, -3, 14, 13.5, .7), ilha(x, z, -16.5, 8, 5.5, 5, .75), ilha(x, z, 5, 17, 6.5, 4.6, .7)); return Math.min(1, h) + (h > .06 ? 0 : -1) - 1.6 * sm(Math.hypot(x, z + 3), 14, 21) * (h > .06 ? 0 : 1) + n2(x, z, 4) * .2 + (P.borda(x, z) > 34 && n2(x, z, 9, 7) > .7 ? 9 * n2(x, z, 7) : 0); }, [[0, -7, 6.4, 7], [-16.5, 7, 1.1], [7.4, 15, 1.1], [-7.4, -1.6, 1]]), agua: -.05 },
  terreno: { cor: (x, z, h) => h < -.2 ? P.mix('C9D9B0', n2(x, z, 2) > .6 ? 'F0866A' : '4FA8A0', n2(x, z, 3, 3) * .8) : h > 3 ? '5F9A6A' : h > .85 && n2(x, z, 4) > .55 ? '9FBF72' : P.mix('F5E4BC', 'E8CF98', n2(x, z, 3)), lado: (x, z, h) => h > 1.5 ? '8A8478' : 'D9C08A' }, agua: { cor: '3FB0B8', opacidade: .62 },
  nascer: { x: 4, z: 16, rot: PI }, praca: { x: 0, z: -12, rot: 0 }, sino: { x: 5.4, z: -9.6, rot: -.4 }, palanque: 'B58A5E',
  postos: [
    { hab: 'folego', x: 17.6, z: -6, y: 1.2, rot: PI / 2, nome: 'Prancha funda', texto: 'Descer num só fôlego', fazer: (o) => { o.cx(0, .01, 1.4, .8, .1, 2.4, P.MADC); o.cx(-1.4, 0, .2, .5, .4, .5, 'A9A49A'); P.corda(o, [-1.4, .4, .2], [-.6, .05, .5], .06, 'E8DCC0'); o.cx(1.3, 0, 0, .1, 1.6, .1, P.MADE); o.cx(1.3, 1.3, .2, .5, .3, .04, 'F0866A'); } },
    { hab: 'hastes', x: -16.5, z: 7, rot: -PI / 2, nome: 'Raso dos arpões', texto: 'Arpoar no raso', fazer: (o) => { for (let i = 0; i < 4; i++) { P.corda(o, [-1.5 + i * .2, 0, .6], [-1.4 + i * .2, 2.1, .9], .05, P.MADC); o.cx(-1.4 + i * .2, 2.05, .9, .08, .26, .08, 'B9C1CA'); } for (const x of [-.4, .6, 1.4]) { o.cx(x, -.1, 2.4 + x * .4, .5, .16, .2, 'F0866A'); o.cx(x - .32, -.06, 2.4 + x * .4, .16, .1, .3, 'F0866A'); } } },
    { hab: 'agilidade', x: 7.4, z: 15, rot: PI / 2 + .5, nome: 'Fila de boias', texto: 'Saltar de boia em boia', fazer: (o) => { const y = -.2 - o.ponto(0, 0, 0).y; for (let i = 0; i < 6; i++) { o.cx(Math.sin(i * 1.7) * .8, y, 3.2 + i * 1.1, .8, .3, .8, i % 2 ? 'F0866A' : 'F5EBD3'); o.cx(Math.sin(i * 1.7) * .8, y + .3, 3.2 + i * 1.1, .3, .16, .3, P.MADE); } } },
    { hab: 'medicina', x: -7.4, z: -1.6, rot: -PI / 2, nome: 'Cozinha de unguentos', texto: 'Preparar o unguento', fazer: (o) => { P.mesa(o, 0, 1.3, { w: 2.2 }); for (const [x, c] of [[-.8, 'F0866A'], [-.4, '4FA8A0'], [.1, 'F5EBD3'], [.7, 'E8CF98']]) { o.cx(x, .85, 1.3, .24, .2, .24, 'D9C9A8'); o.cx(x, 1.03, 1.3, .18, .06, .18, c); } o.cx(0, 0, 2.4, .1, 2, .1, P.MADE); for (let i = 0; i < 5; i++) o.cx(-.8 + i * .4, 1.4, 2.4, .1, .5, .1, ['4E8A4A', '6FA85A'][i % 2]); o.cx(0, 1.9, 2.4, 2.1, .06, .06, P.MADE); } },
  ],
  moradores: [
    { nome: 'Mergulhadora Nereida', x: 16.2, z: -8, y: 1.2, rot: 2, faz: 'PickUp', cada: 4, cfg: { hair: 'longLayered', hairColor: '2B1E1A' }, falas: ['Eu mergulho pra ter um pouco de silêncio. Hoje, então, desci umas dez vezes.', 'Se a corrente puxar, não briga com ela. Guarda o fôlego e vai saindo de lado.'] },
    { nome: 'Redeiro', x: 4.6, z: 2, rot: 2.4, faz: 'Sit', falas: ['Tô remendando rede pra ocupar a cabeça. Meus dois filhos vão pro sorteio hoje.', 'Tem um baú afundado no raso, perto da pedra do oeste. Já levaram quase tudo, mas dá uma olhada.'] },
    { nome: 'Abridora de ostras', x: -5.4, z: 2.6, rot: -PI / 2, faz: 'Attack', cada: 2.4, arma: 'dagger', falas: ['Abro umas cem ostras pra achar uma pérola. E ela ainda vai direto pra capital.', 'Pega uma ostra, come alguma coisa. Você não pode ir pra cerimônia de barriga vazia.'] },
    { nome: 'Menino do coral', x: 1, z: 6, faz: 'anda', cfg: { height: 'short' }, rota: [[2, 6], [-4, 4], [5, 0], [0, 3]], falas: ['Eu prendi o ar por dois minutos! Tá, talvez eu tenha contado rápido.', 'Semana que vem tem a festa da maré. Você vai estar aqui, né?'] },
    { nome: 'Arpoador', x: -18, z: 10, rot: -1.2, faz: 'Attack', cada: 3, arma: 'spear', falas: ['A água engana a vista: o peixe tá sempre mais fundo do que parece. Mira embaixo dele.', 'Espera ele chegar perto e acerta de primeira. Se errar, ele foge.'] },
    { nome: 'Barqueira', x: 5.4, z: 18.2, rot: .6, faz: 'PickUp', cada: 3.6, falas: ['Batizei meu barco de Volto Já, pra minha mãe não se preocupar. Ela se preocupa mesmo assim.', 'O trem da capital já chegou do outro lado da baía. Vi quando vinha remando.'] },
    { nome: 'Defumador', x: 8, z: -3, rot: PI / 2, faz: 'PickUp', cada: 3, falas: ['Peixe bem defumado dura o inverno inteiro. Se um dia faltar comida, lembra de usar fumaça.', 'Se sortearem você, passa aqui antes do trem. Eu separo um peixe pra viagem.'] },
  ],
  bichos: [{ tipo: 'bird', preset: 'duck', cfg: { plumage: 'FFFFFF', wingColor: 'C9D6DA' }, voa: { r: 10, y: 8, vel: .4, cx: 6, cz: 4 } }, { tipo: 'octopus', preset: 'common', x: 11.6, z: 5, y: -.9, escala: .8 }, { tipo: 'bird', preset: 'hen', cfg: { plumage: 'C8623A' }, x: -3, z: -2, raio: 3 }],
  descobertas: [
    { x: -19.8, z: 5, texto: 'Abrir o baú no raso', achado: 'Está vazio, a não ser por uma concha com um nome escrito dentro. Não é de ninguém daqui.', dica: 'Prefira água corrente: água parada costuma fazer mal.', hab: 'folego' },
    { x: -10.5, z: -11.1, texto: 'Afastar as folhas', achado: 'Um pequeno altar com quarenta e uma pérolas, uma para cada Vigília. A última ainda está úmida.', dica: 'Alga fervida ajuda a fechar cortes. O gosto é horrível.', hab: 'medicina' },
  ],
  construir(o) {
    P.ponte(o, 11, -4.4, 15.4, -6, 1.2, { cai: 0 }); P.deque(o, 9.8, -4, 2.6, 2.4, 1.1, { pe: -2 }); P.deque(o, 17, -7, 5, 5, 1.2, { pe: -4, cor: 'B58A5E' }); o.em(17, -9, 0, () => { for (const s of [-1, 1]) o.cx(s * 1.4, 0, 0, .16, 4, .16, P.MADE); o.cx(0, 3.4, .5, 3.4, .12, 1.8, 'F0866A', { rx: .2 }); o.cx(0, 3.86, 0, 3, .14, .12, P.MADE); o.cx(0, 4, 0, .5, .5, .06, 'F5EBD3'); }, 1.2);
    P.ponte(o, -8.6, 4.4, -13, 7, .75, { cai: 0 }); P.ponte(o, 2, 7.4, 4, 13.6, .75, { cai: 0 });
    const palha = (x, z, r, w = 4.6, y) => o.em(x, z, r, () => { o.cx(0, .3, 0, w + .6, .2, 4.6, P.MADC); for (const a of [-1, 1]) for (const b of [-1, 1]) o.cx(a * (w / 2 + .18), -1, b * 2.16, .24, 3.7, .24, P.MADE); P.casa(o, { w, d: 3.8, h: 2.7, cor: 'E8D4A4', viga: 'A9713E', teto: 'palha', corTeto: 'C9A45A', altoTeto: 2.2, base: P.MADE, janela: 'FFE0A0' }); }, y);
    palha(-9.4, -7, PI / 2 + .3); palha(10, -9, -PI / 2 + .4); palha(.7, 19.8, PI, 4); palha(9.6, 1.4, -PI / 2);
    for (const [x, z, h] of [[-6, -13, 4.2], [8, -13, 3.8], [-10.6, 1, 4.6], [7, 6, 3.6], [-18.4, 11, 4], [7, 19, 4], [-14.4, 10, 3.2]]) P.palmeira(o, x, z, { h, rot: z });
    for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 13.5 + (i % 7) * 1.1, x = Math.cos(a) * r, z = Math.sin(a) * r - 1; if (o.mundo.alturaEm(x, z) < -.7) o.em(x, z, i, () => coral(o, 0, 0, 0, ['F0866A', 'E8608A', 'F2C14E', '8A6AC0'][i % 4], .7 + (i % 3) * .25)); }
    for (const [x, z, r, c] of [[-4, 12, .4, '2E8C9A'], [13.6, 17.6, 2, 'F0866A'], [-12, -3, 1.3, 'F2C14E']]) o.viva(x, -.2, z, (p) => barco(p, c), (m, t) => { m.position.y = Math.sin(t + x) * .06; m.rotation.z = Math.sin(t * .8 + z) * .05; }, r);
    o.em(-6.6, 3.6, PI / 2, () => P.mesa(o, 0, 0, { w: 1.8 })); for (let i = 0; i < 9; i++) o.cx(-6.4 - (i % 3) * .3, 1 - .15, 4.6 + (i % 2) * .2, .2, .1, .16, 'E9E4D4');
    o.em(5.6, 1, .6, () => { for (const s of [-1, 1]) o.cx(s * 1.6, 0, 0, .12, 2, .12, P.MADE); for (let i = 0; i < 8; i++) for (let k = 0; k < 5; k++) if ((i + k) % 2) o.cx(-1.4 + i * .4, .5 + k * .3, 0, .4, .04, .04, 'E8DCC0'); else o.cx(-1.4 + i * .4, .5 + k * .3, 0, .04, .3, .04, 'E8DCC0'); });
    for (const [x, z] of [[-6, -6.4], [6, -6.4], [-6, .4], [6, -.6]]) P.poste(o, x, z, { cor: 'F0866A', mad: P.MADC }); const V = (x, z) => [x, o.mundo.alturaEm(x, z) + 2.55, z]; P.varal(o, V(-6, -6.4), V(6, -6.4), ['F0866A', 'F5EBD3', '2E8C9A']); P.varal(o, V(-6, .4), V(6, -.6), ['2E8C9A', 'F5EBD3', 'F0866A']);
    o.em(-20, 5.4, .5, () => { o.cx(0, -.1, 0, .9, .5, .6, P.MADE); o.cx(0, .4, -.24, .9, .5, .12, P.MAD, { rx: -.25 }); for (const s of [-1, 1]) o.cx(s * .3, -.1, 0, .08, .52, .64, 'C9A24A'); });   // baú no raso
    o.em(-11.1, -11.5, .6, () => { o.cx(0, -.2, 0, .8, .6, .6, 'A9A49A'); for (let i = 0; i < 5; i++) o.cx(-.28 + i * .14, .4, .1, .08, .08, .08, 'F4F0EA'); for (let i = 0; i < 7; i++) o.cx(Math.cos(i * .9) * .5, .1 + (i % 3) * .16, Math.sin(i * .9) * .4, .5, .06, .22, i % 2 ? '4E8A4A' : '6FA85A', { ry: i, rz: .5 }); });   // altar sob as folhas
    P.pedra(o, -20.6, 4, 1.6, 3, -.4); P.pedra(o, -12.2, -10.4, 1.4, 5); P.barril(o, 7, -5); P.barril(o, 7.6, -4.5);
  },
  ar: (c) => [P.CLIMAS.polen(c, 'FFFFFF')],
  arauto: 'Marabrava! Vim de barco e passei mal a viagem inteira. Mas o mar de vocês é lindo.',
  adeus: { nome: 'Mergulhadora Nereida', cfg: { hair: 'longLayered', hairColor: '2B1E1A' }, falas: ['Se bater o desespero, faz como no mergulho: para um instante e pensa no próximo passo.', 'Leva uma coisa daqui. Assim você tem um pedaço de casa por perto.'], objeto: 'uma pérola torta, que ninguém quis comprar' },
};
