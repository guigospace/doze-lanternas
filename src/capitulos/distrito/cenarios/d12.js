// Lumeral — caverna de fungo-luz.
import * as P from './comum.js';
const { sm, n2, PI } = P;
const LU = '58D6B0', RX = 'CBB9E8', RO = '4B3F72', AZ = '6AB8F0';
const r0 = (x, z) => Math.hypot(x, z) + (n2(x, z, 5, 6) - .5) * 5;
const fungo = (o, x, z, h, r, c, sem = 0) => o.em(x, z, sem, () => { const n = Math.ceil(h / .5); for (let i = 0; i < n; i++) o.cx(Math.sin(i * .5 + sem) * .1, i * h / n - (i ? 0 : .3), 0, .3 * r + .12 - i * .02, h / n + (i ? 0 : .3), .3 * r + .12 - i * .02, i % 2 ? 'B8A8D0' : 'A898C4'); for (const [k, q] of [[0, 1], [1, .82], [2, .5]]) { o.cx(0, h + k * .22 * r, 0, r * 2 * q, .22 * r, r * 1.4 * q, P.mix(c, RO, .35 - k * .1), { brilho: true }); o.cx(0, h + k * .22 * r, 0, r * 1.4 * q, .22 * r - .012, r * 2 * q, P.mix(c, RO, .4 - k * .1), { brilho: true }); } for (let i = 0; i < 6; i++) { const a = i * 1.05; o.cx(Math.cos(a) * r * .62, h - .1, Math.sin(a) * r * .62, .16, .1, .16, c, { brilho: true }); o.cx(Math.cos(a) * r * .5, h + .46 * r, Math.sin(a) * r * .5, .2 * r, .06, .2 * r, 'E8FFF6', { brilho: true }); } if (h > .6) o.colC(0, 0, .2 + r * .16); });
const mini = (o, x, y, z, c) => { for (let i = 0; i < 4; i++) { const a = i * 2, s = .5 + (i % 3) * .25; o.cx(x + Math.cos(a) * .22, y, z + Math.sin(a) * .22, .06, .2 * s, .06, 'B8A8D0'); o.cx(x + Math.cos(a) * .22, y + .2 * s, z + Math.sin(a) * .22, .2 * s, .1, .2 * s, c, { brilho: true }); } };
/** Teto da caverna em blocos de 2 m, só com as faces de baixo, aberto na claraboia por onde as lanternas sobem. */
const teto = (o) => o.viva(0, 0, 0, (p) => {
  const b = p._balde({ x: 0, z: 0 }, false), H = (i, j) => (Math.hypot(i * 2 + 1, j * 2 + 5) < 8 ? 24 : 13 + Math.round(n2(i * 2, j * 2, 5, 9) * 5) / 2);
  const face = (pts, n, q) => { const i0 = b.P.length / 3, c = [.052 * q, .042 * q, .13 * q]; for (const v of pts) { b.P.push(...v); b.N.push(...n); b.C.push(...c); } b.I.push(i0, i0 + 1, i0 + 2, i0, i0 + 2, i0 + 3); };
  for (let i = -17; i < 17; i++) for (let j = -17; j < 17; j++) {
    const h = H(i, j), x = i * 2, z = j * 2; if (h < 20) face([[x, h, z], [x + 2, h, z], [x + 2, h, z + 2], [x, h, z + 2]], [0, -1, 0], .8 + P.hash(i, j) * .4);
    const e = Math.min(20, H(i + 1, j)), f = Math.min(20, H(i, j + 1)), g = Math.min(20, h);
    if (e !== g) { const a = Math.min(e, g), t = Math.max(e, g), s = e > g ? 1 : -1, v = [[x + 2, a, z + 2], [x + 2, a, z], [x + 2, t, z], [x + 2, t, z + 2]]; face(s > 0 ? v : v.reverse(), [s, 0, 0], 1.2); }
    if (f !== g) { const a = Math.min(f, g), t = Math.max(f, g), s = f > g ? 1 : -1, v = [[x, a, z + 2], [x + 2, a, z + 2], [x + 2, t, z + 2], [x, t, z + 2]]; face(s > 0 ? v : v.reverse(), [0, 0, s], 1.2); }
  }
}, () => {}, 0, { sombra: false });
export default {
  abertura: { titulo: 'Lumeral', texto: 'Hoje à noite, dois jovens daqui serão sorteados para a Vigília, um torneio mortal. Você tem três minutos para treinar.' },
  ceu: { cor: 0x9fd8e8, intensidade: 1.1, ceu: 0x7a78c0, chao: 0x3a5a62, ambiente: 2.1, direcao: [2, 14, 3], fundo: 0x1c1836, neblina: [16, 60] }, tarde: { cor: 0x8a78d8, fundo: 0x120f26, direcao: [2, 14, 3] },
  mundo: { altura: P.plano((x, z) => { const r = r0(x, z), rio = Math.abs(x - 9.4 - Math.sin(z * .28) * 2.2); return sm(r, 22, 28) * 15 + n2(x, z, 3) * (r > 21 ? 2 : .25) - (r < 23 && z > -7 ? (1 - sm(rio, .9, 1.9)) * .75 : 0); }, [[-1, -8, 7, 8], [4.4, 5, 1.1], [-8, 11.4, 1.2], [-13, 3, 1.1], [14, 8.6, 1], [-3.4, 21.3, 3, 4.2, .125]]), agua: -.28, fundo: .8 },
  terreno: { cor: (x, z, h) => n2(x, z, 2.4, 5) > .74 ? '3E8A84' : P.mix('51487A', '665C90', n2(x, z, 3)), lado: () => '453C68' }, agua: { cor: '3ACFC0', opacidade: .75, brilho: 'E0FFF8' },
  nascer: { x: 0, z: 16, rot: PI }, praca: { x: -1, z: -13.4, rot: 0 }, sino: { x: 4.6, z: -10.8, rot: -.4 }, palanque: '5A4E74',
  postos: [
    { hab: 'furtividade', x: -13, z: 3, rot: -PI / 2, nome: 'Poleiro dos morcegos', texto: 'Passar sem acordar os morcegos', fazer: (o) => { for (let i = 0; i < 4; i++) { o.cx(-1.8 + i * 1.2, 7.4, 3 + (i % 2), 1.3, 7, 1.3, '3E3560'); o.cx(-1.8 + i * 1.2, 5.6, 3 + (i % 2), .9, 2.4, .9, '453C68'); o.cx(-1.8 + i * 1.2, 4.6, 3 + (i % 2), .5, 1, .5, '3E3560'); for (const s of [-.2, .2]) { o.cx(-1.8 + i * 1.2 + s, 3.9, 3 + (i % 2), .26, .7, .2, '2A2440'); o.cx(-1.8 + i * 1.2 + s, 3.95, 2.9 + (i % 2), .1, .05, .04, 'F0A63A', { brilho: true }); } } } },
    { hab: 'laminas', x: 4.4, z: 5, rot: PI / 2, nome: 'Corte do caule', texto: 'Cortar o fungo sem machucar', fazer: (o) => { P.mesa(o, 0, 1.3, { w: 2.2, cor: '6A5E84' }); mini(o, -.6, .85, 1.3, LU); mini(o, 0, .85, 1.3, RX); o.cx(.6, .85, 1.3, .1, .05, .6, 'D9E0E6'); o.cx(.85, .85, 1.3, .1, .05, .5, 'D9E0E6'); } },
    { hab: 'medicina', x: -8, z: 11.4, rot: -PI / 2 - .3, nome: 'Bolsa de esporos', texto: 'Filtrar os esporos', fazer: (o) => { P.mesa(o, 0, 1.3, { w: 2.2, cor: '6A5E84' }); for (const [x, c] of [[-.7, LU], [-.2, AZ], [.3, RX], [.8, 'F0A6D0']]) { o.cx(x, .85, 1.3, .2, .3, .2, c, { brilho: true }); o.cx(x, 1.15, 1.3, .12, .08, .12, P.MADE); } } },
    { hab: 'armadilhas', x: 14, z: 8.6, rot: PI / 2, nome: 'Rede das mariposas', texto: 'Armar a rede no escuro', fazer: (o) => { for (const s of [-1, 1]) o.cx(s * 1.3, 0, 1.8, .1, 2.6, .1, P.MADE); for (let i = 0; i < 9; i++) { o.cx(-1.2 + i * .3, .4, 1.8, .03, 2.1, .03, 'CBB9E8'); if (i < 8) o.cx(0, .4 + i * .29, 1.8, 2.6, .03, .03, 'CBB9E8'); } for (const [x, y] of [[-.5, 1.4], [.6, 1.9], [.1, .9]]) o.cx(x, y, 1.74, .3, .16, .06, LU, { brilho: true }); o.col(0, 1.8, 2.7, .2); } },
  ],
  moradores: [
    { nome: 'Coletora Musga', x: 4.6, z: 8, rot: PI / 2, faz: 'PickUp', cada: 2.8, cfg: { hair: 'wavyBob' }, falas: ['Corta o fungo na diagonal, que ele cresce de novo. Se arrancar inteiro, a gente fica sem luz.', 'Não acende nada aqui, tá? A luz acorda os morcegos e estraga os fungos.'] },
    { nome: 'Escutador', x: -12, z: 6, rot: -PI / 2, faz: null, falas: ['Fala baixo, por favor. Tô ouvindo se os morcegos acordaram.', 'Pisa primeiro com a beirada do pé e depois apoia o resto. Assim quase não faz barulho.'] },
    { nome: 'Carregador de cestos', x: 0, z: 2, faz: 'anda', rota: [[0, 9], [-4, 3], [1, -3], [3, 1]], falas: ['Esse cesto cheio de fungo ilumina bem o caminho. Só pesa um bocado.', 'Eu nunca saí da caverna. Se sortearem você, depois me conta como é o céu?'] },
    { nome: 'Destiladora', x: -7, z: 14.6, rot: -2, faz: 'PickUp', cada: 3, falas: ['O pó azul tira a dor e o rosa faz acordar. Cuidado pra não trocar os dois.', 'Já viu os desenhos atrás da coluna gêmea? São muito antigos, de antes da capital.'] },
    { nome: 'Pescador cego', x: 5.9, z: 12.6, rot: 1.2, faz: 'Sit', cfg: { eyes: 'happy' }, falas: ['Eu não enxergo, mas aqui dentro ando melhor que todo mundo. É só prestar atenção nos sons.', 'Do outro lado do rio tem uma pedra oca. Bate nela, que tem coisa guardada dentro.'] },
    { nome: 'Tecelã de redes', x: 13.4, z: 12.6, rot: 1.4, faz: 'PickUp', cada: 2.4, falas: ['Arma a rede onde o bicho já costuma passar. Assim você não precisa ir atrás dele.', 'Minha neta escreveu o nome na lanterna ontem. A letra dela ainda é de criança.'] },
  ],
  bichos: [{ tipo: 'bird', preset: 'crow', cfg: { plumage: '3A3058', wingColor: '2A2244', belly: '5A4E84', size: 'small', tail: 'short', beak: 'short', crest: 'horns' }, voa: { r: 8, y: 7.4, vel: .8, osc: 1.4 } }, { tipo: 'bird', preset: 'crow', cfg: { plumage: '3A3058', wingColor: '2A2244', belly: '5A4E84', size: 'small', tail: 'short', beak: 'short', crest: 'horns' }, voa: { r: 11, y: 8.6, vel: -.65, osc: 1.4 } }],
  descobertas: [
    { x: -15.4, z: -11, texto: 'Tocar as pinturas', achado: 'Mãos pintadas na parede, de antes de existirem os distritos. São treze cores diferentes.', dica: 'Seus olhos levam alguns minutos para se acostumar ao escuro. Olhar para uma tocha estraga isso na hora.', hab: 'furtividade' },
    { x: 17, z: -1, texto: 'Bater na pedra oca', achado: 'Um lampião escondido, coisa proibida aqui. Nunca foi aceso e o óleo ainda está cheio.', dica: 'Cogumelo que brilha não serve de comida, mas ajuda a marcar o caminho de volta.', hab: 'armadilhas' },
  ],
  construir(o, { cena }) {
    for (const [x, z, h, r, c] of [[-6.4, 6.6, 3.6, 1.7, LU], [3, 11.6, 4.6, 2, RX], [-16, -3, 5.4, 2.4, LU], [16.4, 5, 4, 1.8, AZ], [-14.4, 13.6, 4.6, 2, AZ], [10, -13.6, 5, 2.2, LU], [-10, -16, 3.4, 1.6, RX], [15.4, 15, 3.2, 1.5, LU], [5.6, 17.6, 2.6, 1.2, LU], [14, -6, 2.8, 1.3, RX], [-18.6, 7.4, 3, 1.4, RX], [-6.8, 18.2, 2.2, 1, AZ]]) fungo(o, x, z, h, r, c, x);
    const livre = P.longe(this.postos, 1.5); P.espalhar(75, (x, z) => livre(x, z) && r0(x, z) < 21 && !(Math.abs(x + 1) < 7 && z < 1 && z > -12) && Math.hypot(x, z - 16) > 2, (x, z, r) => mini(o, x, Math.max(-.3, o.mundo.alturaEm(x, z)), z, [LU, RX, AZ, 'F0A6D0'][Math.floor(r() * 4)]), { sem: 3 });
    const coluna = (x, z, r, h = 13) => { for (let i = 0; i < 9; i++) { const q = r * (.55 + .5 * Math.abs(i - 4) / 4); o.cx(x + Math.sin(i) * .1, i * h / 9 - .4, z, q * 2, h / 9, q * 1.5, i % 2 ? '51487A' : '5A5084'); o.cx(x, i * h / 9 - .4, z, q * 1.5, h / 9 - .012, q * 2, i % 2 ? '5A5084' : '51487A'); } o.col(x, z, r * 2.1, r * 1.57); o.col(x, z, r * 1.57, r * 2.1); };
    coluna(-12.6, -9.4, 1.4); coluna(-15.2, -8.6, 1); coluna(11.4, 1.6 - 5, 1.3); coluna(7.4, 21, 1.4); coluna(17.8, -10, 1.6); coluna(-18, 12, 1.3);
    o.em(-15.9, -11.9, .5, () => { o.cx(0, 0, -.4, 2.6, 2.6, .6, '5A5084'); for (let i = 0; i < 7; i++) o.cx(-.9 + (i % 4) * .6, .7 + Math.floor(i / 4) * .8, -.06, .3, .34, .08, [LU, 'F0A63A', 'D8432B', RX][i % 4]); o.col(0, -.4, 2.6, .6); }); o.em(18, -1, 0, () => { o.cx(0, 0, 0, 1.4, 1.8, 1.6, '5A5084'); o.cx(-.7, .5, 0, .1, .7, .7, '2A2440'); P.lanternaFixa(o, -.72, .55, 0, '8A7A6A', .8); o.col(0, 0, 1.4, 1.6, { base: -1, topo: 1.8 }); });
    P.ponte(o, 6.4, 9.2 + 1, 13, 10.2, .35, { cor: '6A5E84' }); P.ponte(o, 6.2, -1.4, 12, -1, .35, { cor: '6A5E84' });
    const toca = (x, z, r, c) => o.em(x, z, r, () => { for (const [w, d] of [[4.6, 3.27], [3.27, 4.6]]) { o.cx(0, -1.2, 0, w - .05, 1.2, d - .05, '4B4270'); o.col(0, 0, w, d); } P.cupula(o, 0, 0, 0, 2.3, '5E5488', { alto: 1.2 }); o.cx(0, 0, 2, 1.1, 1.9, .7, P.MADE); o.cx(0, .1, 2.2, .8, 1.6, .4, '2A2440'); for (const s of [-1, 1]) o.cx(s * 1.25, 1.1, 1.75, .5, .5, .5, c, { brilho: true }); fungo(o, .9, -.6, 2.4, .7, c, 1); });
    toca(-17, 0 - 2, PI / 2, LU); toca(-3.4, 21, PI, RX); toca(10, 17.4, PI + .5, AZ); toca(8.6, -9.4 - .4, -PI / 2 + .3, RX);
    // cestos, cordas e a claraboia por onde as lanternas sobem
    for (const [x, z] of [[3.6, 3], [-2.4, 11], [-6, 9.4], [12, 13.4]]) o.em(x, z, x, () => { o.cx(0, 0, 0, .7, .5, .7, '8A7AA8'); o.cx(0, .5, 0, .6, .1, .6, LU, { brilho: true }); o.colC(0, 0, .4, { topo: .6 }); });
    P.espalhar(46, (x, z) => { const d = Math.hypot(x, z + 4); return d > 7 && d < 26; }, (x, z, r) => { const h = 1.5 + r() * 3.4; for (let i = 0; i < 4; i++) o.cx(x, 14.6 - (i + 1) * h / 4 - (i ? 1 : 0), z, (1.5 - i * .34), h / 4 + (i ? .02 : 1), (1.5 - i * .34) * .9, i % 2 ? '453C68' : '3E3560'); }, { sem: 8, raio: 25 });
    teto(o); o.luz(-6.4, 3, 7.6, 0x58d6b0, 26, 14); o.luz(3, 4, 10.6, 0xb8a0ff, 22, 14); o.luz(13, 3.2, 3, 0x6ab8f0, 22, 13); o.luz(-14, 4, -3, 0x58d6b0, 24, 14);
  },
  ar: (c) => [P.CLIMAS.polen(c, '8CF0D0')],
  arauto: 'Lumeral! Desculpem, falei alto demais. Me avisaram dos morcegos. Vou falar mais baixo.',
  adeus: { nome: 'Coletora Musga', cfg: { hair: 'wavyBob' }, falas: ['Lá fora vai ter muita luz e muito barulho. Se ficar demais, fecha os olhos um pouco e só escuta.', 'Leva uma coisa nossa. Esconde no bolso, que ninguém vai perceber.'], objeto: 'um fungo-luz seco que ainda acende se você soprar' },
};
