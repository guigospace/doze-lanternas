// Fiandar — a cidade pendurada dos tecelões.
import * as P from './comum.js';
const { sm, n2, PI } = P;
const VM = 'B8405E', AZ = '3E5C8A', CR = 'F2D8A7', MO = '4FA08A', cores = [VM, AZ, CR, MO];
const tear = (o, c1, c2) => { for (const s of [-1, 1]) { o.cx(s * 1.1, 0, 0, .14, 2.4, .14, P.MADE); o.cx(s * 1.1, 0, .5, .12, .9, .12, P.MADE); } o.cx(0, 2.3, 0, 2.4, .16, .2, P.MAD); o.cx(0, .8, .3, 2.4, .14, .2, P.MAD); for (let i = 0; i < 12; i++) o.cx(-.95 + i * .17, .9, .06, .05, 1.4, .03, 'F4E9D4'); for (let i = 0; i < 6; i++) o.cx(0, .92 + i * .11, .09, 1.96, .1, .05, i % 2 ? c1 : c2); o.col(0, .2, 2.4, .7, { base: 0, topo: 2.4 }); };
export default {
  abertura: { titulo: 'Fiandar', texto: 'Hoje à noite, dois jovens daqui serão sorteados para a Vigília, um torneio mortal. Você tem três minutos para treinar.' },
  ceu: { cor: 0xffe8c8, intensidade: 2.8, ceu: 0xd0dcf4, chao: 0xb08a7a, ambiente: 2, direcao: [8, 13, 7], fundo: 0xe8cdb4, neblina: [34, 105] }, tarde: { cor: 0xff8a60, fundo: 0xc87a80, direcao: [13, 5, 8] },
  mundo: { altura: (x, z) => { const p = Math.min(Math.hypot(x + 19, z - 20), Math.hypot(x - 20, z + 19), Math.hypot(x - 21, z - 3)); const r = Math.abs(x) - 27 - n2(3, z, 7) * 5; return r > 0 ? 6 + sm(r, 0, 20) * 9 + n2(x, z, 5) * 2 : p < 2.6 ? 1 : -32 + n2(x, z, 8) * 5; }, queda: 1.4 },
  terreno: { cor: (x, z, h) => h < -10 ? '7A5A5C' : P.mix('C88A6A', 'D8A47E', n2(x, z, 4)), lado: () => 'B0705A' },
  nascer: { x: 0, z: 15.4, rot: PI }, praca: { x: 0, z: -13, rot: 0, y: 0 }, sino: { x: 6, z: -9.6, rot: -.4 }, palanque: '9A6A50',
  postos: [
    { hab: 'agilidade', x: -13.6, z: 6, y: 1, rot: -PI / 2, nome: 'Traves do vão', texto: 'Cruzar as traves', fazer: (o) => { for (let i = 0; i < 4; i++) { o.cx((i % 2 ? .5 : -.5), -.12, 1.9 + i * 1.3, .3, .16, 1.5, i % 2 ? P.MAD : P.MADC); P.corda(o, [(i % 2 ? .5 : -.5), 0, 1.9 + i * 1.3], [0, 5, 1.9 + i * 1.3], .04, 'E8DCC0'); } } },
    { hab: 'oficio', x: 14, z: -6, y: .5, rot: PI / 2, nome: 'Tear maior', texto: 'Forjar a espada do tear', fazer: (o) => o.em(0, 1.4, PI, () => tear(o, VM, CR), 0) },
    { hab: 'laminas', x: 12.6, z: 10.4, y: 1.5, rot: PI / 2, nome: 'Mesa de corte', texto: 'Cortar o tecido', fazer: (o) => { P.mesa(o, 0, 1.3, { w: 2.4, d: 1 }); o.cx(-.3, .85, 1.3, 1.5, .05, .8, AZ); o.cx(.8, .85, 1.3, .3, .2, .8, VM); o.cx(-.2, .9, 1.3, .05, .03, .5, 'D9E0E6'); } },
    { hab: 'folego', x: -14, z: -9, y: .5, rot: -PI / 2, nome: 'Roda da roldana', texto: 'Içar o balaio', fazer: (o) => { for (const s of [-1, 1]) o.cx(s * .8, 0, 1.2, .16, 2, .16, P.MADE); o.viva(0, 1.4, 1.2, (p) => { for (let i = 0; i < 4; i++) p.cx(0, -.06, 0, .16, .12, 1.6, P.MADC, { rx: i * PI / 4 }); p.cx(0, -.18, 0, 1.6, .36, .36, P.MAD); }, (m, t) => { m.rotation.x = Math.sin(t * .4) * 2; }); P.corda(o, [0, 1.5, 1.4], [0, -8, 2.2], .06, 'E8DCC0'); o.cx(0, -8.6, 2.2, 1, .7, 1, 'C9A86A'); } },
  ],
  moradores: [
    { nome: 'Mestra do tear', x: 14.8, z: -2.7, rot: -PI / 2, faz: 'PickUp', cada: 1.8, falas: ['Quer me ajudar no tear? É só manter o ritmo. Se acelerar, o fio arrebenta.', 'Fui eu que costurei a roupa do apresentador. Ele pediu uma coisa discreta, acredita?'] },
    { nome: 'Corredora de cordas', x: -4, z: -2, faz: 'anda', rota: [[-5, -3], [5, -3], [4, -7], [-4, -7]], falas: ['Quando atravessar as traves, olha pra frente. Se olhar pra baixo, a perna trava.', 'Passei o dia levando recado de casa em casa. Tá todo mundo perguntando do sorteio.'] },
    { nome: 'Tintureiro', x: 3, z: 11.8, rot: 2.6, faz: 'PickUp', cada: 2.6, cfg: { gloves: 'long', gloveColor: VM }, falas: ['Esse vermelho leva nove dias pra ficar pronto. É pra bandeira da cerimônia.', 'Minha mão tá azul faz dez anos. Não sai nem com sabão, já desisti.'] },
    { nome: 'Cortadora', x: 12.4, z: 13, rot: PI / 2, faz: 'Attack', cada: 2.4, arma: 'dagger', falas: ['Corta sempre na direção do fio, que o tecido abre fácil. Atravessado, ele desfia todo.', 'Deixei um retalho na varanda da torre leste. Tem uma coisa costurada nele que você devia ver.'] },
    { nome: 'Içador', x: -13.6, z: -6, rot: -PI / 2, faz: 'PickUp', cada: 2.4, falas: ['Solta o ar na hora de puxar a corda. Assim você cansa menos.', 'Minha irmã tá na lista do sorteio pela primeira vez. Eu tô tremendo mais do que ela.'] },
    { nome: 'Vovó dos nós', x: -3.6, z: 12, rot: 1, faz: 'Sit', falas: ['Eu conheço sessenta tipos de nó. Se tivesse mais tempo, te ensinava todos.', 'Tem um carretel enorme atrás das casas do oeste. Alguém escondeu uma corda dentro dele.'] },
  ],
  bichos: [{ tipo: 'bird', preset: 'crow', cfg: { plumage: 'F2D8A7', wingColor: 'B8405E', belly: 'FFFFFF' }, voa: { r: 11, y: 6, vel: .5, osc: 3 } }, { tipo: 'bird', preset: 'crow', cfg: { plumage: '3E5C8A', wingColor: '2A3A5A', belly: 'F2D8A7' }, voa: { r: 15, y: 3, vel: -.4, osc: 3 } }],
  descobertas: [
    { x: 17.8, z: -15.4, y: .5, texto: 'Desdobrar o retalho', achado: 'Um pano feito com pedaços das bandeiras dos doze distritos. É proibido ter uma coisa dessas.', dica: 'Um pano molhado no rosto protege contra fumaça e areia.', hab: 'laminas' },
    { x: -18, z: 9.8, y: 1, texto: 'Abrir o carretel gigante', achado: 'O carretel é oco. Dentro há uma corda muito fina, que aguenta o peso de três pessoas.', dica: 'Se cair de um lugar alto, role no chão: machuca menos.', hab: 'agilidade' },
  ],
  construir(o) {
    const D = (x, z, w, d, y, cor = 'A97A54') => { P.deque(o, x, z, w, d, y, { cor }); o.em(x, z, 0, () => { for (const s of [-1, 1]) for (const b of [-1, 1]) { P.corda(o, [s * (w / 2 - .1), 0, b * (d / 2 - .1)], [s * (w / 2 + 8), 45, b * (d / 2 + 2.7)], .1, 'E8DCC0'); } o.cx(0, -.5, 0, w * .9, .3, .3, P.MADE); o.cx(0, -.5, d * .35, w * .9, .3, .3, P.MADE); o.cx(0, -.5, -d * .35, w * .9, .3, .3, P.MADE); }, y); };
    D(0, -7, 16, 15, 0); D(0, 14, 9, 8, .5); D(-14.4, 6, 5.4, 8, 1); D(15.4, -5, 6, 8, .5); D(13.6, 11.6, 6, 7, 1.5); D(-14.6, -8, 5.6, 7, .5); D(17.4, -15, 4, 4, .5);
    const pt = (a, b, c, d, y0, y1) => { const n = 7; (o.pontes ??= []).push({ a: [a, b], b: [c, d], y0, y1, larg: 1.8 }); for (let i = 0; i < n; i++) { const t = (i + .5) / n, y = y0 + (y1 - y0) * t - Math.sin(PI * t) * .1, X = a + (c - a) * t, Z = b + (d - b) * t, L = Math.hypot(c - a, d - b) / n; P.ponte(o, X - (c - a) / n / 2, Z - (d - b) / n / 2, X + (c - a) / n / 2, Z + (d - b) / n / 2, y, { cor: 'B58450', larg: 1.8, trecho: true }); } };
    pt(0, .4, 0, 10.1, 0, .5); pt(-7.9, -8, -11.9, -8, 0, .5); pt(7.9, -5, 12.5, -5, 0, .5); pt(-4.4, 14, -12, 9, .5, 1); pt(4.4, 13.4, 10.7, 12.4, .5, 1.5); pt(16.6, -1.1, 15.9, 8.3, .5, 1.5); pt(-14.4, 2.1, -14.6, -4.6, 1, .5); pt(16.6, -8.9, 17, -13.1, .5, .5);
    const penca = (x, z, y, r, c, w = 4.4) => o.em(x, z, r, () => { P.casa(o, { w, d: 3.6, h: 2.7, cor: 'F0DEC0', viga: P.MADE, corTeto: c, altoTeto: 1.8, base: P.MADE }); for (let i = 0; i < 3; i++) o.cx(-1.2 + i * 1.2, -2.4 - i % 2 * .6, 1.4, .8, 1.4 + i % 2 * .6, .06, cores[i]); for (const s of [-1, 1]) P.corda(o, [s * w / 2, 2.7, 0], [s * 4.8, 45, 0], .1, 'E8DCC0'); }, y);
    penca(-19, 5, 1, PI / 2, VM); penca(20.4, -4, .5, -PI / 2, AZ); penca(18.6, 12, 1.5, -PI / 2, MO); penca(-19.4, -8.4, .5, PI / 2, AZ); penca(0, 20, .5, PI, VM); penca(-10, -18, 0, .4, MO); penca(11, -17, 0, -.4, VM);
    // casas distantes penduradas
    for (const [x, z, y] of [[-24, -20, -4], [25, 20, 4], [-24, 22, 6], [8, 29, -6], [-9, -29, 5], [24, -27, -2]]) penca(x, z, y, x, cores[(x + 40) % 4]);
    // grandes panos
    for (const [x, z, y, h, c, r] of [[-9.4, -1, 9, 7, VM, .2], [9.6, 2.6, 8, 6, AZ, -.2], [-8, 9, 8, 5.4, CR, .5], [8.4, -12, 9, 7, MO, -.4]]) o.viva(x, y, z, (p) => { for (let i = 0; i < 8; i++) p.cx(0, -(i + 1) * h / 8, 0, 2 - (i === 7 ? .3 : 0), h / 8, .05, i % 3 === 2 ? CR === c ? VM : CR : c); p.cx(0, 0, 0, 2.3, .12, .12, P.MADE); }, (m, t) => { m.rotation.x = Math.sin(t * .8 + x) * .09; m.rotation.y = Math.sin(t * .5 + z) * .12; }, r);
    P.corda(o, [-26, 10, -1], [26, 9.6, 1], .12, 'E8DCC0'); P.corda(o, [-26, 9.6, 8], [26, 8.8, 3], .12, 'E8DCC0'); P.corda(o, [-26, 9.6, -13], [26, 9.4, -12], .12, 'E8DCC0');
    o.em(13.6, -2.4, PI / 2, () => tear(o, AZ, CR), .5); for (const [x, z, c] of [[2.5, 16.7, VM], [3.7, 16.2, AZ], [3.6, 17.4, CR]]) o.em(x, z, 0, () => { o.cx(0, 0, 0, .9, .6, .9, P.MAD); o.cx(0, .6, 0, .7, .06, .7, c); o.colC(0, 0, .5, { topo: .7 }); }, .5);
    o.em(18.2, -15.8, .4, () => { for (let i = 0; i < 4; i++) o.cx(i * .03, i * .07, 0, .6, .07, .46 - i * .04, [VM, CR, AZ, MO][i]); }, .5);   // retalho dobrado
    o.em(-17.4, 8.9 - .3, .3, () => { o.cx(0, 0, 0, .9, .14, .9, P.MADC); o.cx(0, .14, 0, .6, .7, .6, VM); o.cx(0, .84, 0, .9, .14, .9, P.MADC); o.colC(0, 0, .5); }, 1);
    for (const [x, z, y] of [[-7.4, -1, 0], [7.4, -1, 0], [-7.4, -13.6, 0], [7.4, -13.8, 0], [-3.8, 17, .5], [-12.1, 3.4, 1], [11.2, 14.4, 1.5]]) P.poste(o, x, z, { y, cor: 'FFC090' }); P.varal(o, [-7.4, 2.6, -1], [7.4, 2.6, -1], cores); o.luz(0, 3, 12, 0xffc080, 8, 10);
  },
  ar: (c) => [P.CLIMAS.polen(c, 'FFF0E0'), P.CLIMAS.nevoa(c, -9, 'F0D8C4')],
  arauto: 'Fiandar! Disseram para eu não olhar para baixo. Olhei. Então vou ficar bem aqui no meio.',
  adeus: { nome: 'Vovó dos nós', cfg: { hair: 'crownBraid', hairColor: 'E8E8EE' }, falas: ['Eu te ensinei a dar nó quando você mal alcançava a mesa. Lembra?', 'Escolhe uma coisa pra levar, vai. O trem não espera.'], objeto: 'um fio vermelho trançado para o pulso' },
};
