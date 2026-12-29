// pecas.js — peças comuns dos doze cenários. Todas recebem a Obra `o` e desenham na origem local (use o.em para posicionar).
import { mix, darken, hash } from 'guigo-voxel-engine';
export const MAD = '8A5E38', MADE = '5F3F26', MADC = 'B58450', FERRO = '6E7681', PEDRA = '8C8A88', PAPEL = 'F4E4C4';
const esc = darken;
/** Altura do chão para peça solta na raiz da obra (dentro de um o.em a base já é local). */
const pe = (o, x, z) => (o.pilha.length || !o.mundo ? 0 : o.mundo.alturaEm(x, z));

/** Parede de tábuas ou blocos: faixas horizontais com tons alternados. */
export function parede(o, x, y, z, w, h, d, cor, { faixa = .4 } = {}) {
  for (let i = 0, n = Math.max(1, Math.round(h / faixa)); i < n; i++) o.cx(x, y + i * h / n, z, w + (i % 2 ? 0 : .03), h / n, d + (i % 2 ? 0 : .03), i % 2 ? cor : esc(cor, .9));
}
/** Telhado de duas águas em degraus (cumeeira no eixo X). */
export function telhado(o, y, w, d, cor, { alto = 1.6, beiral = .35, passo = .2 } = {}) {
  const n = Math.round(alto / passo); for (let i = 0; i < n; i++) o.cx(0, y + i * passo, 0, w + beiral * 2, passo, Math.max(.24, (d + beiral * 2) * (1 - i / n)), i % 2 ? cor : esc(cor, .86));
}
/** Cúpula em degraus. */
export function cupula(o, x, y, z, r, cor, { passo = .25, alto = 1 } = {}) {
  for (let h = 0; h < r * alto; h += passo) { const q = Math.sqrt(Math.max(0, 1 - (h / (r * alto)) ** 2)) * r; o.cx(x, y + h, z, q * 2, passo, q * 1.42, cor); o.cx(x, y + h, z, q * 1.42, passo - .012, q * 2, esc(cor, .95)); }
}
/** Casa com porta (+Z), janelas acesas e telhado: 'duas' | 'plano' | 'cupula' | 'palha' | 'nenhum'. */
export function casa(o, { w = 5, d = 4.4, h = 2.8, cor = 'D9C49A', viga = MADE, teto = 'duas', corTeto = '8C4B3A', altoTeto = 1.7, janela = 'FFD27A', porta = MADE, chamine = false, pilares = true, base = PEDRA, frente = true } = {}) {
  o.cx(0, -1.2, 0, w + .3, 1.4, d + .3, base); parede(o, 0, .2, 0, w, h - .2, d, cor);
  if (pilares) for (const sx of [-1, 1]) for (const sz of [-1, 1]) o.cx(sx * w / 2, .2, sz * d / 2, .24, h - .2, .24, viga);
  o.cx(0, h - .2, 0, w + .14, .22, d + .14, viga);
  if (frente) {
    o.cx(0, .2, d / 2, 1.1, 2, .14, viga); o.cx(0, .2, d / 2 + .05, .86, 1.85, .12, porta); o.cx(.28, 1.05, d / 2 + .13, .08, .08, .08, 'E0B050'); o.cx(0, -1.2, d / 2 + .4, 1.4, 1.39, .7, base); o.col(0, d / 2 + .4, 1.4, .7, { base: -1.2, topo: .19 });
    if (o.mundo) { const p = o.ponto(0, 0, d / 2 + 1.2), c = o.ponto(0, 0, 0), falta = c.y - o.mundo.alturaEm(p.x, p.z); if (falta < 1.6) for (let i = 1; .19 - i * .25 > .1 - falta; i++) { o.cx(0, -2, d / 2 + .75 + (i - .5) * .36, 1.4, 2.19 - i * .25, .36, esc(base, i % 2 ? .92 : 1)); o.col(0, d / 2 + .75 + (i - .5) * .36, 1.4, .36, { base: -2, topo: .19 - i * .25 }); } }   // degraus até o chão
    for (const s of w > 3.6 ? [-1, 1] : []) janelaEm(o, s * w * .32, 1.15, d / 2, 0, janela, viga);
  }
  for (const s of [-1, 1]) o.em(s * w / 2, 0, s * Math.PI / 2, () => janelaEm(o, 0, 1.15, 0, 0, janela, viga), 0);
  if (teto === 'duas' || teto === 'palha') { telhado(o, h, w, d, corTeto, { alto: altoTeto, beiral: teto === 'palha' ? .6 : .35, passo: teto === 'palha' ? .28 : .2 }); }
  if (teto === 'plano') { o.cx(0, h, 0, w + .2, .2, d + .2, corTeto); for (const s of [-1, 1]) { o.cx(s * (w / 2), h + .2, 0, .2, .4, d + .2, cor); o.cx(0, h + .2, s * d / 2, w + .2, .4, .2, cor); } }
  if (teto === 'cupula') { o.cx(0, h, 0, w + .2, .2, d + .2, viga); cupula(o, 0, h + .2, 0, Math.min(w, d) * .42, corTeto); o.cx(0, h + .2 + Math.min(w, d) * .42, 0, .16, .6, .16, viga); }
  if (chamine) { o.cx(w * .28, h, -d * .2, .6, altoTeto + .7, .6, PEDRA); o.cx(w * .28, h + altoTeto + .7, -d * .2, .74, .18, .74, esc(PEDRA, .7)); }
  o.col(0, 0, w + .3, d + .3, { base: -2, topo: h + (teto === 'nenhum' ? 0 : altoTeto) }); return o;
}
export function janelaEm(o, x, y, z, rot, luz = 'FFD27A', viga = MADE) { o.cx(x, y, z, .92, .92, .1, viga); o.cx(x, y + .1, z + .02, .72, .72, .1, luz, { brilho: true }); o.cx(x, y + .1, z + .05, .07, .72, .1, viga); o.cx(x, y + .42, z + .05, .72, .07, .1, viga); o.cx(x, y - .1, z + .1, 1.04, .1, .24, viga); }
export function caixote(o, x, z, s = .6, y = 0, rot = 0) { y += pe(o, x, z); o.nucleo('caixote', {}, x, y, z, rot, s / .6, 2); o.col(x, z, s, s, { base: y, topo: y + s, rot }); }
export function barril(o, x, z, y = 0) { y += pe(o, x, z); o.nucleo('barril', {}, x, y, z, hash(x, z) * 6, 1, 2); o.colC(x, z, .3, { base: y, topo: y + .7 }); }
export function pedra(o, x, z, esc2 = 1, sem = 1, y = -.1) { const b = pe(o, x, z); o.nucleo('pedra', { semente: sem, tamanho: 9 }, x, b + y, z, sem, esc2, 2); o.colC(x, z, .42 * esc2, { base: b - 2, topo: b + .55 * esc2 }); }
/** Árvore; `corFolha` troca a copa por blocos próprios (pinheiro, florida…). */
export function arvore(o, x, z, { sem = 1, esc: e = 1 } = {}) { o.nucleo('arvore', { semente: sem }, x, pe(o, x, z), z, sem, e, 3); o.colC(x, z, .3 * e); }
export function pinheiro(o, x, z, { h = 5, cor = '3C5F4A', neve = false, tronco = MADE } = {}) {
  const b = pe(o, x, z), n = 5; o.cx(x, b - .4, z, .3, h * .9 + .4, .3, tronco); for (let i = 0; i < n; i++) { const r = (1 - i / n) * h * .24 + .2, y = b + h * (.22 + i * .15); o.cx(x, y, z, r * 2, h * .11, r * 1.5, i % 2 ? cor : esc(cor, .88)); o.cx(x, y, z, r * 1.5, h * .11 - .012, r * 2, cor); if (neve) o.cx(x, y + h * .11, z, r * 1.5, .1, r * 1.4, 'F2F7FA'); } o.cx(x, b + h * .9, z, .2, .6, .2, neve ? 'F2F7FA' : cor); o.colC(x, z, .3);
}
export function copa(o, x, z, { h = 2.4, r = 1.3, cor = 'D77FA1', tronco = MAD } = {}) {
  const b = pe(o, x, z); o.cx(x, b - .4, z, .24, h + .4, .24, tronco); for (let i = 0; i < 7; i++) { const a = i * 2.4, q = i ? r * .55 : 0, s = r * (1.25 - i * .07); o.cx(x + Math.cos(a) * q, b + h - .3 + (i % 3) * .42, z + Math.sin(a) * q, s, s * .75, s, mix(cor, i % 2 ? 'FFFFFF' : '2A3020', .12)); } o.colC(x, z, .22);
}
export function palmeira(o, x, z, { h = 4, rot = 0, cor = '4E8A4A' } = {}) {
  o.em(x, z, rot, () => { for (let i = 0; i < 8; i++) o.cx(i * i * .014, i * h / 8 - (i ? 0 : .4), 0, .3 - i * .012, h / 8 + (i ? 0 : .4), .3 - i * .012, i % 2 ? MAD : MADC); const tx = .7; for (let a = 0; a < 7; a++) { const A = a / 7 * Math.PI * 2; for (let k = 0; k < 4; k++) { const dy = -(2 * k + 1) * .055, r = (k + .5) * .42, y = h + .16 - (k * k + (k + 1) ** 2) / 2 * .055; o.cx(tx + Math.cos(A) * r, y - .05, Math.sin(A) * r, Math.hypot(.42, dy) + .07, .1, .32 - k * .03, k % 2 ? cor : esc(cor, .85), { ry: -A, rz: Math.atan2(dy, .42) }); } } o.cx(tx, h - .15, .15, .28, .28, .28, '7A4A28'); }); o.colC(x, z, .22);
}
/** Poste com lanterna de papel acesa. */
export function poste(o, x, z, { h = 2.6, cor = 'F6B24A', mad = MADE, luz = false, y = null } = {}) {
  o.em(x, z, 0, () => { o.cx(0, 0, 0, .16, h, .16, mad); o.cx(.28, h - .1, 0, .7, .1, .1, mad); lanternaFixa(o, .55, h - .75, 0, cor); o.colC(0, 0, .12, { base: -1, topo: h }); if (luz) o.luz(.55, h - .6, 0, 0xffa040, 12, 9); }, y);
}
export function lanternaFixa(o, x, y, z, cor = 'F6B24A', s = 1) { o.cx(x, y, z, .2 * s, .06 * s, .2 * s, MADE); for (let i = 0; i < 4; i++) o.cx(x, y + (.06 + i * .11) * s, z, (i % 3 ? .36 : .28) * s, .11 * s, (i % 3 ? .36 : .28) * s, i % 2 ? cor : darken(cor, .8), { brilho: true }); o.cx(x, y + .5 * s, z, .2 * s, .06 * s, .2 * s, MADE); }
/** Cordão com bandeirolas entre dois pontos (coordenadas da praça). Vai para o.festa, recolhida antes da cerimônia. */
export function varal(o, a, b, cores, { n = 9, cai = .6, tam = .26, lanternas = false } = {}) {
  o = o.festa ?? o; let ant = a; for (let i = 1; i <= n; i++) { const t = i / n, p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(Math.PI * t) * cai, a[2] + (b[2] - a[2]) * t]; corda(o, ant, p, .035, '4A3A2A'); const m = [(ant[0] + p[0]) / 2, (ant[1] + p[1]) / 2, (ant[2] + p[2]) / 2], ry = Math.atan2(-(b[2] - a[2]), b[0] - a[0]); if (lanternas) { if (i % 2) lanternaFixa(o, m[0], m[1] - .5, m[2], cores[i % cores.length], .8); } else { o.cx(m[0], m[1] - tam, m[2], tam, tam, .03, cores[i % cores.length], { ry }); o.cx(m[0], m[1] - tam * 1.5, m[2], tam * .5, tam * .5, .03, cores[i % cores.length], { ry }); } ant = p; }
}
/** Haste/corda entre dois pontos. */
export function corda(o, a, b, g = .06, cor = MADE) { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], n = Math.hypot(dx, dy, dz), p = Math.hypot(dx, dz); o.em((a[0] + b[0]) / 2, (a[2] + b[2]) / 2, Math.atan2(dx, dz), () => o.cx(0, (a[1] + b[1]) / 2 - g / 2, 0, g, g, n + g * .5, cor, { rx: -Math.atan2(dy, p) }), 0); }
/** Ponte de tábuas entre dois pontos (x, z), com guarda-corpo de corda; `y` absoluto do piso. */
export function ponte(o, x0, z0, x1, z1, y, { larg = 1.6, cor = MAD, guarda = true, cai = 0, trecho = false } = {}) {
  if (!trecho) (o.pontes ??= []).push({ a: [x0, z0], b: [x1, z1], y0: y, y1: y, larg });   // conferidas em testes/pontes.test.mjs
  const n = Math.hypot(x1 - x0, z1 - z0), rot = Math.atan2(x1 - x0, z1 - z0), k = Math.ceil(n / .42);
  o.em((x0 + x1) / 2, (z0 + z1) / 2, rot, () => {
    for (let i = 0; i < k; i++) { const z = -n / 2 + (i + .5) * n / k, yy = -Math.sin(Math.PI * (i + .5) / k) * cai; o.cx(0, yy - .153, z, larg, .14, n / k * .86, mix(cor, hash(i, 3, x0) > .5 ? MADE : MADC, .3)); o.col(0, z, larg, n / k + .06, { base: yy - .3, topo: yy }); }
    if (guarda) for (const s of [-1, 1]) { const X = s * (larg / 2 - .05), m = Math.max(2, Math.round(n / 1.8)); for (let i = 0; i <= m; i++) { const z = -n / 2 + i * n / m, yy = -Math.sin(Math.PI * i / m) * cai; o.cx(X, yy - .14, z, .1, 1.14, .1, MADE); if (i) { const z0b = -n / 2 + (i - 1) * n / m, y0 = -Math.sin(Math.PI * (i - 1) / m) * cai; corda(o, [X, y0 + .95, z0b], [X, yy + .95, z], .05, 'C9A86A'); corda(o, [X, y0 + .5, z0b], [X, yy + .5, z], .04, 'C9A86A'); } o.col(X, z, .12, n / m, { base: yy, topo: yy + 1 }); } }
  }, y);
}
/** Plataforma de tábuas (piso em y absoluto), com estacas até `pe`. */
export function deque(o, x, z, w, d, y, { cor = MAD, pe = null, rot = 0, grossura = .2 } = {}) {
  o.em(x, z, rot, () => { const k = Math.ceil(d / .5); for (let i = 0; i < k; i++) o.cx(0, -grossura, -d / 2 + (i + .5) * d / k, w, grossura, d / k * .94, mix(cor, hash(i, 7, x + z) > .5 ? MADE : MADC, .28)); o.col(0, 0, w, d, { base: -grossura - .1, topo: 0 }); if (pe !== null) for (const sx of [-1, 1]) for (const sz of [-1, 1]) o.cx(sx * (w / 2 - .2), pe - y, sz * (d / 2 - .2), .28, y - pe - grossura, .28, MADE); }, y);
}
/** Escada de n degraus subindo em +Z a partir da origem local. */
export function escada(o, n, { larg = 1.6, alt = .25, prof = .4, cor = PEDRA } = {}) { for (let i = 0; i < n; i++) o.cx(0, 0, (i + .5) * prof, larg, (i + 1) * alt, prof, i % 2 ? cor : esc(cor, .92), { col: true }); }
export function banca(o, { w = 2.4, cores = ['B8405E', 'F2D8A7'], itens = [], h = 2.2 } = {}) {
  o.cx(0, 0, 0, w, .9, .9, MAD); o.cx(0, .9, 0, w + .16, .08, 1.06, MADC); for (const s of [-1, 1]) for (const z of [-.5, .5]) o.cx(s * (w / 2), 0, z, .1, h, .1, MADE);
  const n = Math.round(w / .4); for (let i = 0; i <= n; i++) { o.cx(-w / 2 + i * w / n, h, .1, w / n, .1, 1.7, cores[i % cores.length], { rx: .16 }); o.cx(-w / 2 + i * w / n, h - .28, .92, w / n, .24, .06, cores[i % cores.length]); }
  itens.forEach((c, i) => o.cx(-w / 2 + .3 + i * (w - .6) / Math.max(1, itens.length - 1), .98, (i % 2) * .3 - .15, .26, .22 + (i % 3) * .08, .26, c)); o.col(0, 0, w + .1, 1, { base: -1, topo: 1.1 });
}
export function mesa(o, x, z, { w = 1.6, d = .8, h = .85, rot = 0, cor = MAD } = {}) { o.em(x, z, rot, () => { o.cx(0, h - .1, 0, w, .1, d, cor); for (const a of [-1, 1]) for (const b of [-1, 1]) o.cx(a * (w / 2 - .1), 0, b * (d / 2 - .1), .1, h - .1, .1, MADE); o.col(0, 0, w, d, { base: -1, topo: h }); }); }
export function cerca(o, x0, z0, x1, z1, { h = 1, cor = MAD, vao = 1.8, col = true } = {}) { const n = Math.hypot(x1 - x0, z1 - z0), k = Math.max(1, Math.round(n / vao)); o.em((x0 + x1) / 2, (z0 + z1) / 2, Math.atan2(-(z1 - z0), x1 - x0), () => { for (let i = 0; i <= k; i++) o.cx(-n / 2 + i * n / k, -.3, 0, .16, h + .36, .16, esc(cor, .8)); for (const y of [.4, .8]) o.cx(0, y * h, 0, n, .12, .08, cor); if (col) o.col(0, 0, n, .16, { base: -1, topo: h }); }); }
/** Cepo com uma tora em pé, o machado encostado e lenha rachada ao lado. */
export function cepo(o, x, z) {
  o.em(x, z, 0, () => { o.cx(0, 0, 0, .6, .4, .5, MADE); o.cx(0, .4, 0, .52, .03, .42, 'BD935E'); o.cx(0, .43, 0, .3, .4, .28, '6B4423'); o.cx(0, .83, 0, .24, .02, .22, 'E2CB9D'); o.cx(.42, 0, -.1, .06, .95, .06, 'A8743E', { rz: .16 }); o.cx(.36, .8, -.1, .3, .16, .07, '9AA4B0', { rz: .16 }); for (let i = 0; i < 3; i++) o.cx(-.55 - (i % 2) * .2, i > 1 ? .16 : 0, .1, .18, .16, .5, i % 2 ? 'C6A169' : 'DDBD88'); }, null);
}
export function saco(o, x, z, y = 0, cor = 'CDB98A') { y += pe(o, x, z); o.cx(x, y, z, .5, .4, .42, cor); o.cx(x, y + .4, z, .38, .14, .32, esc(cor, .92)); o.cx(x, y + .54, z, .14, .1, .14, MADE); o.colC(x, z, .26, { base: y, topo: y + .5 }); }
export function vaso(o, x, z, { cor = 'B5613C', planta = '5F8F3E', flor = null, y = 0 } = {}) { y += pe(o, x, z); o.cx(x, y, z, .34, .3, .34, cor); o.cx(x, y + .3, z, .42, .08, .42, esc(cor, .85)); for (let i = 0; i < 5; i++) { const a = i * 1.3; o.cx(x + Math.cos(a) * .12, y + .38, z + Math.sin(a) * .12, .1, .2 + (i % 3) * .12, .1, mix(planta, 'C8E08A', i * .1)); if (flor) o.cx(x + Math.cos(a) * .12, y + .58 + (i % 3) * .12, z + Math.sin(a) * .12, .14, .12, .14, flor); } }
/** Fogo animado (só visual). */
export function fogo(o, x, y, z, { s = 1, cores = ['FFF2A6', 'FFC23A', 'FF7A1E'], luz = true, corLuz = 0xff8a30, forca = 16 } = {}) {
  for (let i = 0; i < 3; i++) o.viva(x + (i - 1) * .14 * s, y, z + (i % 2) * .1 * s, (p) => { p.cx(0, 0, 0, .3 * s, .3 * s, .3 * s, cores[2], { brilho: true }); p.cx(0, .2 * s, 0, .22 * s, .34 * s, .22 * s, cores[1], { brilho: true }); p.cx(0, .4 * s, 0, .12 * s, .34 * s, .12 * s, cores[0], { brilho: true }); }, (m, t) => { m.scale.y = .75 + .35 * Math.abs(Math.sin(t * (6 + i) + i * 2)); m.rotation.y = Math.sin(t * 3 + i) * .4; }, 0, { sombra: false });
  if (luz) o.luz(x, y + .8 * s, z, corLuz, forca, 11);
}
export function alvo(o, x, z, rot = 0, { h = 1.3, r = .55, cor = 'C8432B' } = {}) { o.em(x, z, rot, () => { for (const s of [-1, 1]) o.cx(s * .4, 0, -.12, .1, h + .4, .1, MADE, { rz: s * -.1 }); for (let i = 0; i < 4; i++) { const q = r * (1 - i * .25); o.cx(0, h - q, i * .03, q * 2, q * 2, .1, i % 2 ? PAPEL : cor); } o.col(0, 0, 1, .3, { base: -1, topo: h + r }); }); }
export function boneco(o, x, z, rot = 0, { cor = 'CDB073' } = {}) { o.em(x, z, rot, () => { o.cx(0, 0, 0, .14, 1.1, .14, MADE); o.cx(0, .8, 0, .5, .7, .32, cor); o.cx(0, 1.5, 0, .32, .32, .32, esc(cor, 1.08)); o.cx(0, 1.25, 0, 1.3, .12, .12, MADE); for (const y of [.95, 1.25]) o.cx(0, y, 0, .53, .07, .35, 'A8432E'); o.colC(0, 0, .3, { base: -1, topo: 1.9 }); }); }
/** Palanque da Cerimônia: existe durante o dia (em montagem) e recebe o arauto à noite. Frente = +Z. Sino à direita. */
export function palanque(o, cores, { cor = MAD, w = 7, h = .9 } = {}) {
  const [a, b, c] = cores; o.cx(0, 0, 0, w, h - .14, 3.2, esc(cor, .75)); for (let i = 0; i < 7; i++) o.cx(0, h - .14, -1.37 + i * .457, w + .16, .14, .43, i % 2 ? cor : MADC); o.col(0, 0, w + .1, 3.2, { base: -1, topo: h });
  o.em(-w / 2 + 1, 1.6, 0, () => { for (let i = 0; i < 3; i++) o.cx(0, 0, .2 + i * .36, 1.4, h - .24 * (i + 1), .36, cor, { col: true }); }, 0);
  for (let i = 0; i < 14; i++) o.cx(-w / 2 + (i + .5) * w / 14, .12, 1.63, w / 14, h - .3, .05, [a, c][i % 2]);
  for (const s of [-1, 1]) { o.cx(s * (w / 2 - .2), h, -1.3, .22, 4, .22, MADE); o.cx(s * (w / 2 - .2), h + 4, -1.3, .34, .2, .34, c); o.colC(s * (w / 2 - .2), -1.3, .15, { base: h - .1, topo: h + 4 }); }
  o.cx(0, h + 3.6, -1.3, w, .18, .18, MADE); for (let i = 0; i < 10; i++) o.cx(-w / 2 + .55 + i * (w - 1.1) / 9, h + 3.6 - 1 - (i % 2) * .3, -1.28, (w - 1.1) / 9, 1 + (i % 2) * .3, .06, [b, a, c][i % 3]);
  for (const x of [-2, -.7, .7, 2]) lanternaFixa(o, x * w / 7, h + 1.9, -1.1, '6B5B52', 1.1);   // apagadas de dia: acendem na cena
}
/** Altura do assento da cadeira: quem senta fica com pos.y = CADEIRA. */
export const CADEIRA = .42;
/** Cadeira com assento, pernas e encosto. Fica no mesmo ponto e com o mesmo giro de quem senta (olha para +Z). */
export function cadeira(o, x, z, rot = 0, { cor = '8A5A34', h = CADEIRA, y = 0 } = {}) {
  o.em(x, z, rot, () => { const e = darken(cor, .78); o.cx(0, h - .07, -.06, .5, .07, .52, cor); for (const s of [-1, 1]) { o.cx(s * .2, 0, .15, .07, h - .07, .07, e); o.cx(s * .2, 0, -.33, .07, h + .56, .07, e); } o.cx(0, h + .14, -.33, .34, .09, .05, cor); o.cx(0, h + .36, -.33, .34, .16, .05, cor); }, y);
}
/** Farol do Vigilante: torre redonda com faixas, varanda e lanterna no topo. Base em (0,0), cerca de `h` m de altura. aceso = luz ligada. Olha para +Z (porta). */
export function farol(o, { h = 9, r = 1.5, cor = 'E9E4D4', faixa = 'C8432B', base = PEDRA, topo = FERRO, luz = 'FFD27A', aceso = false, luzCena = true } = {}) {
  const disco = (y, q, alt, c, op) => { for (let i = 0; i < 4; i++) o.cx(0, y, 0, q * 2, alt, q * .83, c, { ry: i * Math.PI / 4, ...op }); }, corpo = h * .74, n = Math.max(6, Math.round(corpo / .55)), a = corpo / n;
  disco(0, r * 1.35, .5, base); o.colC(0, 0, r * 1.25, { base: -1, topo: h });
  for (let i = 0; i < n; i++) disco(.5 + i * a, r * (1 - .36 * i / n), a, Math.floor(i / 2) % 2 ? faixa : cor);
  o.cx(0, .5, r * .93, .8, 1.5, .24, MADE); o.cx(0, 2, r * .9, 1, .14, .34, base);
  for (let i = 1; i < 3; i++) o.cx(0, .5 + corpo * (.2 + i * .24), r * (1 - .36 * (.2 + i * .24)) * .97, .34, .5, .16, aceso ? luz : '3A3A48', { brilho: aceso });
  const y = .5 + corpo, q = r * .64; disco(y, q * 1.5, .16, topo);
  for (let i = 0; i < 8; i++) { const g = i * Math.PI / 4; o.cx(Math.cos(g) * q * 1.36, y + .16, Math.sin(g) * q * 1.36, .07, .5, .07, topo); } disco(y + .62, q * 1.42, .06, topo);
  disco(y + .16, q * .62, h * .12, aceso ? luz : '4A4A5C', { brilho: aceso }); for (let i = 0; i < 4; i++) { const g = i * Math.PI / 2 + .78; o.cx(Math.cos(g) * q * .82, y + .16, Math.sin(g) * q * .82, .1, h * .12, .1, topo); }
  for (let i = 0; i < 4; i++) disco(y + .16 + h * .12 + i * .2, q * (1.1 - i * .27), .2, faixa); if (aceso && luzCena) o.luz(0, y + 1, r + 1, 0xffc873, 30, 18);
  return y + .16 + h * .06;   // altura da luz
}
export function sino(o, cor = 'C9A24A') {
  for (const s of [-1, 1]) o.cx(s * .6, 0, 0, .18, 2.4, .18, MADE); o.cx(0, 2.4, 0, 1.6, .18, .3, MADE); o.cx(0, 0, 0, 1.6, .12, .7, PEDRA); o.colC(-.6, 0, .14); o.colC(.6, 0, .14);
  return o.viva(0, 2.36, 0, (p) => { p.cx(0, -.2, 0, .1, .2, .1, MADE); p.cx(0, -.42, 0, .34, .24, .34, cor); p.cx(0, -.78, 0, .5, .38, .5, cor); p.cx(0, -.9, 0, .66, .14, .66, darken(cor, .8)); p.cx(0, -1.02, 0, .14, .16, .14, FERRO); p.cx(0, -1.5, 0, .05, .5, .05, 'E8DCC0'); }, (m, t, dt) => { const u = m.userData; u.f = (u.f || 0) * Math.exp(-1.1 * dt); m.rotation.x = Math.sin(t * 6) * u.f + Math.sin(t * .8) * .02; });
}
