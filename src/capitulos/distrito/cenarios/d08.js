// Fiandar — a cidade pendurada dos tecelões.
import './telhados.js';
import * as P from './comum.js';
import { material } from '../../../core/cenario.js';
const { sm, n2, PI } = P;
const VM = 'B8405E', AZ = '3E5C8A', CR = 'F2D8A7', MO = '4FA08A', cores = [VM, AZ, CR, MO];
const CORDA = 'E8DCC0', pano = (c) => material('pano', c);
/** Tear do pacote, esticado para o tamanho de um tear de pé. */
const tear = (o, c, e = 1.5) => { o.asset('loom', { cloth: pano(c) }, { y: 0, esc: [1.75 * e / 1.5, e, 1.2], col: false }); o.col(0, 0, 2.3 * e / 1.5, 1.1, { base: 0, topo: 2.4 }); };
/** Carretel de linha: discos de madeira e o fio enrolado em camadas. */
const carretel = (o, c, s = 1, col = true) => { for (let i = 0; i < 4; i++) for (const y of [0, .87]) o.cx(0, y * s + i * .003, 0, .96 * s, .13 * s, .4 * s, i % 2 ? P.MADC : 'A97A4A', { ry: i * PI / 4 }); for (let i = 0; i < 6; i++) o.cx(0, (.13 + i * .124) * s, 0, (.62 - (i % 2) * .05) * s, .124 * s, (.62 - (i % 2) * .05) * s, i % 2 ? P.darken(c, .82) : c); o.cx(0, 1 * s, 0, .2 * s, .05 * s, .2 * s, P.MADE); if (col) o.colC(0, 0, .5 * s, { base: -1, topo: 1 * s }); };
/** Rolo de tecido deitado. */
const rolo = (o, x, y, z, c, rot = 0, n = 1) => o.em(x, z, rot, () => { o.cx(0, 0, 0, n, .22, .2, c); o.cx(0, .03, 0, n + .01, .16, .26, P.darken(c, .9)); o.cx(0, .07, 0, n + .16, .08, .08, P.MADC); }, y);
/** Roupa e panos no varal, entre dois pontos do alto. */
const panos = (o, a, b, n, { alto = 1.3 } = {}) => { P.corda(o, a, b, .06, CORDA); const rot = Math.atan2(-(b[2] - a[2]), b[0] - a[0]), L = Math.hypot(b[0] - a[0], b[2] - a[2]); for (let i = 0; i < n; i++) { const t = (i + .5) / n, h = alto * (.7 + P.hash(i, 3, L) * .7), w = L / n * (.55 + P.hash(i, 5, L) * .3), c = cores[(i * 3 + n) % 4]; o.em(a[0] + (b[0] - a[0]) * t, a[2] + (b[2] - a[2]) * t, rot, () => { o.cx(0, -h, 0, w, h, .05, c); o.cx(0, -h * .8, 0, w + .01, h * .14, .07, c === CR ? VM : CR); o.cx(0, -.04, 0, w + .02, .1, .1, P.darken(c, .85)); }, a[1] + (b[1] - a[1]) * t); } };
/** Casa pendurada: berço de madeira em degraus por baixo, panos secando na borda e cordas até o alto do cânion. */
const penca = (o, x, z, y, rot, { cor = 'F0DEC0', teto = VM, w = 4.4, andares = 1, estilo = 'plaster', sem = 1, f = 2 }) => o.em(x, z, rot, () => {
  const d = 3.6; for (const [k, h] of [[1.1, .3], [.98, .4], [.74, .45], [.44, .45]]) { const Y = { 1.1: -.34, .98: -.72, .74: -1.15, .44: -1.6 }[k]; o.cx(0, Y, 0, w * k + .2, h, d * k + .2, k === .98 ? P.MADE : k === 1.1 ? P.MAD : '7A5236'); }
  if (f < 4) for (const s of [-1, 1]) { o.cx(s * w * .36, -.86, 0, .22, .2, d + .7, P.MADC); P.corda(o, [s * w / 2, -.2, d / 2], [s * w * .2, -1.5, 0], .1, CORDA); P.corda(o, [s * w / 2, -.2, -d / 2], [s * w * .2, -1.5, 0], .1, CORDA); }
  o.asset('casa-doze', { width: 5, depth: 5, floors: andares, telhado: ['abobada', 'mansarda', 'curvo'][sem % 3], style: estilo, lit: .6, wallTexture: material('reboco', cor), roofTexture: material('telha', teto), seed: sem }, { y: -.05, esc: [w / 5, 1, d / 5], col: false, f }); if (f < 4) o.col(0, 0, w + .3, d + .3, { base: -2, topo: 3 + 2.6 * andares });
  for (let i = 0; i < 3; i++) o.cx(-1.2 + i * 1.2, -2.1 - i % 2 * .6, d / 2 + .33, .8, 1.8 + i % 2 * .6, .06, cores[(i + sem) % 4]); for (const s of [-1, 1]) P.corda(o, [s * (w / 2 + .1), -.2, 0], [s * 4.8, 45, 0], .08, CORDA);
}, y);
/** O que fica longe vai numa malha à parte, sem sombra: enche o horizonte e pesa a metade. */
export default {
  abertura: { titulo: 'Fiandar', texto: 'Hoje à noite, dois jovens daqui serão sorteados para a Vigília, um torneio mortal. Você tem três minutos para treinar.' },
  ceu: { cor: 0xffe8c8, intensidade: 2.8, ceu: 0xd0dcf4, chao: 0xb08a7a, ambiente: 2, direcao: [8, 13, 7], fundo: 0xe8cdb4, neblina: [34, 105] }, tarde: { cor: 0xff8a60, fundo: 0xc87a80, direcao: [13, 5, 8] },
  mundo: { altura: (x, z) => { const p = Math.min(Math.hypot(x + 19, z - 20), Math.hypot(x - 20, z + 19), Math.hypot(x - 21, z - 3)); const r = Math.abs(x) - 27 - n2(3, z, 7) * 5; return r > 0 ? 6 + sm(r, 0, 20) * 9 + n2(x, z, 5) * 2 : p < 2.6 ? 1 : -32 + n2(x, z, 8) * 5; }, queda: 1.4 },
  terreno: { cor: (x, z, h) => h < -10 ? '7A5A5C' : P.mix('C88A6A', 'D8A47E', n2(x, z, 4)), lado: () => 'B0705A' },
  nascer: { x: 0, z: 15.4, rot: PI }, praca: { x: 0, z: -13, rot: 0, y: 0 }, sino: { x: 6, z: -9.6, rot: -.4 }, palanque: '9A6A50',
  postos: [
    { hab: 'agilidade', x: -13.6, z: 6, y: 1, rot: -PI / 2, nome: 'Traves do vão', texto: 'Cruzar as traves', fazer: (o) => { for (let i = 0; i < 4; i++) { o.cx((i % 2 ? .5 : -.5), -.12, 1.9 + i * 1.3, .3, .16, 1.5, i % 2 ? P.MAD : P.MADC); P.corda(o, [(i % 2 ? .5 : -.5), 0, 1.9 + i * 1.3], [0, 5, 1.9 + i * 1.3], .04, 'E8DCC0'); } } },
    { hab: 'oficio', x: 14, z: -6, y: .5, rot: PI / 2, nome: 'Tear maior', texto: 'Forjar a espada do tear', fazer: (o) => { o.em(0, 1.5, PI, () => tear(o, VM), 0); rolo(o, 1.75, 0, 1.2, AZ, .3); rolo(o, 1.8, .22, 1.2, CR, .2); } },
    { hab: 'laminas', x: 12.6, z: 10.4, y: 1.5, rot: PI / 2, nome: 'Mesa de corte', texto: 'Cortar o tecido', fazer: (o) => { P.mesa(o, 0, 1.3, { w: 2.4, d: 1 }); o.cx(-.3, .85, 1.3, 1.5, .05, .8, AZ); o.cx(.8, .85, 1.3, .3, .2, .8, VM); o.cx(-.2, .9, 1.3, .05, .03, .5, 'D9E0E6'); P.barril(o, -1.7, 1.3, 0, 'cloth'); } },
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
  construir(o, { cena }) {
    const D = (x, z, w, d, y, cor = 'A97A54') => { P.deque(o, x, z, w, d, y, { cor }); o.em(x, z, 0, () => { for (const s of [-1, 1]) for (const b of [-1, 1]) { P.corda(o, [s * (w / 2 - .1), 0, b * (d / 2 - .1)], [s * (w / 2 + 8), 45, b * (d / 2 + 2.7)], .07, CORDA); } o.cx(0, -.5, 0, w * .9, .3, .3, P.MADE); o.cx(0, -.5, d * .35, w * .9, .3, .3, P.MADE); o.cx(0, -.5, -d * .35, w * .9, .3, .3, P.MADE); }, y); };
    D(0, -7, 16, 15, 0); D(0, 14, 9, 8, .5); D(-14.4, 6, 5.4, 8, 1); D(15.4, -5, 6, 8, .5); D(13.6, 11.6, 6, 7, 1.5); D(-14.6, -8, 5.6, 7, .5); D(17.4, -15, 4, 4, .5);
    const pt = (a, b, c, d, y0, y1) => { const n = 7; (o.pontes ??= []).push({ a: [a, b], b: [c, d], y0, y1, larg: 1.8 }); for (let i = 0; i < n; i++) { const t = (i + .5) / n, y = y0 + (y1 - y0) * t - Math.sin(PI * t) * .1 - .03, X = a + (c - a) * t, Z = b + (d - b) * t, L = Math.hypot(c - a, d - b) / n; P.ponte(o, X - (c - a) / n / 2, Z - (d - b) / n / 2, X + (c - a) / n / 2, Z + (d - b) / n / 2, y, { cor: 'B58450', larg: 1.8, trecho: true }); } };
    pt(0, .4, 0, 10.1, 0, .5); pt(-7.9, -8, -11.9, -8, 0, .5); pt(7.9, -5, 12.5, -5, 0, .5); pt(-4.4, 14, -12, 9, .5, 1); pt(4.4, 13.4, 10.7, 12.4, .5, 1.5); pt(16.6, -1.1, 15.9, 8.3, .5, 1.5); pt(-14.4, 2.1, -14.6, -4.6, 1, .5); pt(16.6, -8.9, 17, -13.1, .5, .5);
    penca(o, -19, 5, 1, PI / 2, { teto: VM, sem: 1, f: 1 }); penca(o, 20.4, -4, .5, -PI / 2, { teto: AZ, estilo: 'timber', cor: 'EAD0BC', andares: 2, sem: 2 }); penca(o, 18.6, 12, 1.5, -PI / 2, { teto: MO, estilo: 'timber', sem: 3, f: 1 }); penca(o, -19.4, -8.4, .5, PI / 2, { teto: AZ, estilo: 'timber', andares: 2, cor: 'F2E2CC', sem: 4 }); penca(o, 0, 20, .5, PI, { teto: VM, cor: 'EAD0BC', sem: 3 }); penca(o, -10, -18, 0, .4, { teto: MO, estilo: 'timber', andares: 2, sem: 1 }); penca(o, 11, -17, 0, -.4, { teto: VM, sem: 4 });
    // ao longe: mais casas penduradas, passarelas e árvores na beira do cânion
    P.aoLonge(o, cena, (l) => {
      for (const [i, [x, z, y]] of [[-24, -20, -4], [25, 20, 4], [-24, 22, 6], [8, 29, -6], [-9, -29, 5], [24, -27, -2], [3, -36, -3], [-7, 35, 3], [17, 38, 8], [-20, -40, 9]].entries()) penca(l, x, z, y, Math.atan2(-x, -z), { teto: cores[[0, 1, 3][i % 3]], estilo: i % 2 ? 'timber' : 'plaster', andares: 1 + i % 2, sem: 1 + i % 2, f: 4 });
      for (const [a, b] of [[[-22, 22, 5.6], [-9, 34, 2.8]], [[22, 21, 3.8], [15, 36, 7.8]], [[-22, -22, -4.4], [-10, -28, 4.6]], [[22, -28, -2.4], [5, -36, -3.2]]]) { P.corda(l, [a[0], a[2], a[1]], [b[0], b[2], b[1]], .5, P.MAD); for (const s of [-.5, .5]) P.corda(l, [a[0], a[2] + 1.3, a[1] + s], [b[0], b[2] + 1.3, b[1] + s], .08, CORDA); }
      P.espalhar(34, (x, z) => o.mundo.f(x, z) > 7 && Math.abs(x) < 52, (x, z, r, i) => { const y = Math.round(o.mundo.f((Math.floor(x / 2) + .5) * 2, (Math.floor(z / 2) + .5) * 2) * 2) / 2 - .1; if (i % 3) l.asset('tree', { species: i % 2 ? 'acacia' : 'cypress', height: 6, seed: 1 + i % 2 }, { x, y, z, f: 4, rot: i, col: false }); else l.asset('rock', { size: 2.4, style: 'red', seed: 1 + i % 2 }, { x, y, z, rot: i, f: 2, col: false }); }, { raio: 52, sem: 3 });
    });
    // ilhotas de pedra com mato, à altura dos trapiches
    for (const [x, z, q] of [[-19, 20, 'acacia'], [20.4, -19, 'cypress'], [21.6, 3, 'cypress']]) { o.asset('tree', { species: q, height: 5, seed: 2 }, { x, z, f: 2, col: .3 }); for (let k = 0; k < 5; k++) { const a = k * 1.3 + x, X = x + Math.cos(a) * 1.5, Z = z + Math.sin(a) * 1.5; if (o.mundo.alturaEm(X, Z) > 0) o.asset(k % 2 ? 'grass-tuft' : 'flowers', k % 2 ? { style: 'dry' } : { kind: 'poppy' }, { x: X, z: Z, col: false }); } }
    // grandes panos
    for (const [x, z, y, h, c, r] of [[-9.4, -1, 9, 7, VM, .2], [9.6, 2.6, 8, 6, AZ, -.2], [-8, 9, 8, 5.4, CR, .5], [8.4, -12, 9, 7, MO, -.4]]) o.viva(x, y, z, (p) => { for (let i = 0; i < 8; i++) p.cx(0, -(i + 1) * h / 8, 0, 2 - (i === 7 ? .3 : 0), h / 8, .05, i % 3 === 2 ? CR === c ? VM : CR : c); p.cx(0, 0, 0, 2.3, .12, .12, P.MADE); }, (m, t) => { m.rotation.x = Math.sin(t * .8 + x) * .09; m.rotation.y = Math.sin(t * .5 + z) * .12; }, r);
    panos(o, [-27, 10, -1], [27, 9.6, 1], 22); panos(o, [-27, 9.6, 8], [27, 8.8, 3], 20, { alto: 1.6 }); panos(o, [-27, 11, -15], [27, 11, -14.6], 18, { alto: 1.8 }); panos(o, [-27, 12, 20], [27, 13, 17], 18, { alto: 1.8 });
    o.em(13.6, -2.4, PI / 2, () => tear(o, AZ, 1.35), .5); for (const [x, z, c] of [[2.4, 16.8, VM], [3.7, 16.1, AZ], [3.6, 17.4, MO]]) o.em(x, z, 0, () => { o.asset('cauldron', { radius: .45, liquid: pano(c), lit: false }, { y: 0, col: false }); o.colC(0, 0, .5, { base: -1, topo: .9 }); }, .5);   // tinas do tintureiro
    // tapetes, varais, caixas de pano, rolos e carretéis nos cantos
    const T = (x, z, y, w, d, style, c, b2, rot = 0) => o.asset('rug', { width: w, depth: d, style, color: '#' + c, border: '#' + b2 }, { x, y: y - .025, z, rot, col: false }), em = (y, fn) => o.em(0, 0, 0, fn, y);
    T(0, -5.6, 0, 2.6, 9, 'bordered', VM, CR); T(-2.4, 13.4, .5, 2, 3, 'medallion', AZ, CR); T(12.9, 13.2, 1.5, 2, 1.5, 'striped', MO, CR); T(-14.6, 8.4, 1, 2.6, 1.6, 'bordered', AZ, VM); T(-13.2, -6.2, .5, 1.8, 1.4, 'striped', VM, CR);
    em(0, () => { o.asset('drying-rack', { hanging: 'laundry', width: 2.4 }, { x: -7.2, y: 0, z: -4.4, rot: PI / 2, col: [2.4, .4, 1.7] }); P.caixote(o, 7.3, -11.8, .7, 0, .1, 'cloth'); P.caixote(o, -7.2, -11, .7, 0, .2, 'cloth'); P.barril(o, -7.2, -12, 0, 'cloth'); o.em(7.2, -8.8, 0, () => carretel(o, AZ, .9)); o.em(7.3, -7.8, .6, () => carretel(o, CR, .7)); });
    em(.5, () => { o.asset('drying-rack', { hanging: 'laundry', width: 2 }, { x: -2.4, y: 0, z: 17.4, col: [2, .4, 1.7] }); o.asset('chest', { content: 'clothes', open: true }, { x: 17.6, y: 0, z: -7.8, rot: -PI / 2, col: [.9, .6, .8] }); for (let i = 0; i < 4; i++) rolo(o, 17.7, (i > 2 ? .24 : 0), -1.9 + (i % 3) * .3 + (i > 2 ? .15 : 0), cores[i], 0, 1); P.caixote(o, -16.7, -10.9, .7, 0, .1, 'cloth'); P.caixote(o, -12.6, -5.2, .7, 0, .5, 'closed'); o.em(-12.5, -10.9, 0, () => carretel(o, MO, .9)); });
    em(1, () => { o.em(-16.6, 2.8, 0, () => carretel(o, AZ, .8)); o.asset('drying-rack', { hanging: 'laundry', width: 2 }, { x: -12.1, y: 0, z: 5.6, rot: PI / 2, col: [2, .4, 1.7] }); });
    em(1.5, () => { P.caixote(o, 11.2, 9, .7, 0, .1, 'cloth'); o.em(16, 14.4, 0, () => carretel(o, VM, .9)); for (let i = 0; i < 3; i++) rolo(o, 14.4 + i * .28, 0, 14.6, cores[i], PI / 2, .9); });
    for (const [x, z, y, c] of [[-7.6, -14, 0, VM], [7.6, -14.2, 0, AZ], [16.3, 10.3, 1.5, MO], [-16.8, 9.6, 1, VM]]) o.asset('banner', { color: pano(c), emblem: 'sun', emblemColor: pano(CR), style: 'pole', height: 3.6 }, { x, y, z, rot: x > 0 ? -PI / 4 : PI / 4, col: .15 });
    o.em(18.2, -15.8, .4, () => { for (let i = 0; i < 4; i++) o.cx(i * .03, i * .07, 0, .6, .07, .46 - i * .04, [VM, CR, AZ, MO][i]); }, .5);   // retalho dobrado
    o.em(-17.4, 8.6, .3, () => carretel(o, VM, 1.15), 1);
    for (const [x, z, y] of [[-7.4, -1, 0], [7.4, -1, 0], [-7.4, -12.9, 0], [7.4, -13, 0], [-3.8, 17, .5], [-12.1, 3.4, 1], [11.2, 14.4, 1.5]]) P.poste(o, x, z, { y, cor: 'FFC090' }); P.varal(o, [-7.4, 2.6, -1], [7.4, 2.6, -1], cores); o.luz(0, 3, 12, 0xffc080, 8, 10);
  },
  ar: (c) => [P.CLIMAS.polen(c, 'FFF0E0'), P.CLIMAS.nevoa(c, -9, 'F0D8C4')],
  arauto: 'Fiandar! Disseram para eu não olhar para baixo. Olhei. Então vou ficar bem aqui no meio.',
  adeus: { nome: 'Vovó dos nós', cfg: { hair: 'crownBraid', hairColor: 'E8E8EE' }, falas: ['Eu te ensinei a dar nó quando você mal alcançava a mesa. Lembra?', 'Escolhe uma coisa pra levar, vai. O trem não espera.'], objeto: 'um fio vermelho trançado para o pulso' },
};
