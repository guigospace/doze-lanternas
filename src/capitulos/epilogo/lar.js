// lar.js — a casa do jogador anos depois: quintal, varal, bancada e mesa, com o jeito e o clima do distrito. E quem mora nela.
import { mix } from 'guigo-voxel-engine';
import { material } from '../../core/cenario.js';
import { sorteador } from '../../core/util.js';
import { figura } from '../distrito/gente.js';
import * as P from '../distrito/pecas.js';
import { AGUA, jeito, miudezas, moradia, terreno, verde, vizinhanca } from './moradia.js';
const ELES = ['Tomé', 'Bento', 'Caio', 'Davi', 'Otto', 'Raul', 'Ivo', 'Joca', 'Teo'], ELAS = ['Lia', 'Iza', 'Nina', 'Rute', 'Cora', 'Dora', 'Lena', 'Alma', 'Bia'];
/** Quem casou com o jogador e os dois filhos, sempre iguais para a mesma semente. Se a aliança com o parceiro durou, o nome dele fica no filho mais velho. */
export function parentes(ctx) {
  if (ctx.lar) return ctx.lar; const { e, t, d, P: par, dest } = ctx, r = sorteador(`${e.semente}lar${d.id}`), usados = new Set([...e.elenco.map((x) => x.nome), t.nome]), c = t.config;
  const nome = (ela) => { const n = r.de((ela ? ELAS : ELES).filter((x) => !usados.has(x))); usados.add(n); return n; }, homenagem = dest.tipo === 'aliado';
  const fc = r.chance(.5), f1 = homenagem ? !!par.config.breasts : r.chance(.5), f2 = r.chance(.5), cab = (ela) => r.de(ela ? ['ponytailLayered', 'twinBraids', 'wavyBob', 'spaceBuns'] : ['bowlCut', 'undercut', 'short', 'spiky']);
  const conj = { nome: nome(fc), ela: fc, cfg: figura(d, 'conj' + e.semente, { breasts: fc, bust: 'small', headwear: 'none', hair: fc ? r.de(['messyBun', 'longLayered', 'wavyBob']) : r.de(['slickedBack', 'short']), hairColor: r.de(['2B1E1A', '5A3A22', 'C9A15A', 'B5482A']), height: 'medium', width: 'medium', expression: 'neutral', facePaint: 'none', glasses: 'none' }) };
  const cria = (ela, k, extra) => figura(d, `cria${k}${e.semente}`, { breasts: false, hair: cab(ela), width: 'narrow', brows: c.brows, eyeColor: c.eyeColor, expression: 'neutral', facePaint: 'none', glasses: 'none', scar: 'none', headwear: 'none', accessories: [], bottom: 'patchedPants', ...extra });
  return ctx.lar = { conj, homenagem,
    velho: { nome: homenagem ? par.nome : nome(f1), ela: f1, escala: .97, cfg: cria(f1, 1, { skin: c.skin, hairColor: c.hairColor, height: 'medium' }) },
    novo: { nome: nome(f2), ela: f2, escala: .86, cfg: cria(f2, 2, { skin: mix(c.skin, conj.cfg.skin, .5), hairColor: conj.cfg.hairColor, height: 'short', topColor1: d.cores[2] }) },
    /** O jogador perto dos quarenta: mechas grisalhas, barba (se for homem) e roupa comum do distrito. */
    eu: { ...figura(d, 'eu' + e.semente), ...c, hairColor: mix(c.hairColor, 'A09890', .25), streakColor: 'D2D2DA', accessories: c.breasts ? [] : ['beard'], headwear: 'none', gloves: 'none', rightWeapon: null, leftWeapon: null } };
}
/** Cadeiras em volta da mesa: [x, z, giro] de quem casou com o jogador, do mais velho, do jogador e do mais novo. */
export const LUGARES = [[-1.5, 0, Math.PI / 2], [.5, -.92, 0], [-.5, -.92, 0], [1.5, 0, -Math.PI / 2]];
export const MESA = [3.4, 6], BANCADA = [-3.6, 5.6];
/** onde o mais novo se esconde: [x, z, giro, pista] */
export const TOCAS = [[-5.3, 8.55, 0, 'Uma risada vem do varal'], [-3.5, -1.6, -1.9, 'Uma risada vem de trás da casa'], [6.3, 2.2, .6, 'Uma risada vem das caixas']];
/** Casa e quintal na obra `ob` (frente para +Z). */
export function lar(ob, d, { noite = false, longe = true } = {}) {
  const cor = d.cores, j = jeito(d), agua = AGUA.includes(d.bioma), [mx, mz] = MESA; terreno(ob, d, { mar: agua }); moradia(ob, d, { acesa: noite ? 1 : .3 });
  // cerca com portão aberto; atrás da casa ela fecha o terreno (onde há água, dá para ver a margem)
  const op = { estilo: j.cerca }; for (const s of [-1, 1]) { P.cerca(ob, s * 8.4, 12.6, s * 1.6, 12.6, op); P.cerca(ob, s * 8.4, -4.5, s * 8.4, 12.6, op); P.poste(ob, s * 2.5, 3.2, { cor: 'F6B24A' }); } if (!agua) P.cerca(ob, -8.4, -4.5, 8.4, -4.5, op);
  P.vaso(ob, -1.5, 3, { flor: cor[1] }); P.vaso(ob, 1.5, 3, { flor: cor[0] }); P.barril(ob, -3.45, .3, 0, 'water'); P.barril(ob, -3.45, -.55);
  // horta à esquerda, poço e lenha à direita, árvore de sombra no fundo
  if (j.horta === 'fungo') { for (let i = 0; i < 10; i++) ob.asset('mushroom', { height: .45 + (i % 3) * .15, count: 5, style: i % 3 ? 'glowing' : 'brown', seed: 1 + i % 2 }, { x: -7.5 + (i % 2) * 1.1, z: -.1 + (i >> 1) * .95, rot: i, col: false }); ob.cx(-6.95, 0, 1.8, 2.4, .06, 4.9, '3A2E3E'); } else if (j.horta) ob.asset('crop-field', { width: 2.4, depth: 4.8, crop: j.horta }, { x: -6.95, z: 1.8, col: false }); else ob.asset('drying-rack', { hanging: 'fish', width: 3 }, { x: -7.1, z: 1.6, rot: Math.PI / 2, col: [3, .8, 1.7] });
  ob.asset('well', { ...(d.bioma === 'gelo' ? { roofTexture: material('reboco', 'EAF1F6') } : {}) }, { x: 6.5, z: -1.7, rot: -.4, col: 1.05 }); ob.asset('woodpile', { width: 1.8 }, { x: 4.3, z: -3.9, col: false }); ob.col(4.3, -3.9, 1.8, .8, { base: -1, topo: 1.1 }); verde(ob, d, -6.9, -2.9, { k: 1 });
  // o canto do ofício, com o que os pais faziam antes, e o brinquedo das crianças
  ob.em(7.2, 8.9, 0, () => j.oficio(ob)); ob.col(7.2, 8.9, 1.5, 3.9, { base: -1, topo: 1.6 }); ob.asset('rocking-horse', {}, { x: -7.2, z: 11.4, rot: 2.2, col: .35 });
  P.caixote(ob, 5.6, 3.1, .8); P.caixote(ob, 6.5, 3.2, .8, 0, .2, 'vegetables'); P.caixote(ob, 5.75, 3.1, .65, .8, .1);
  // varal na frente, bancada das lanternas e a mesa do almoço
  for (const x of [-7, -3.7]) { ob.cx(x, 0, 9, .14, 2, .14, P.MADE, { col: true }); ob.cx(x, 1.86, 9, .1, .1, .5, P.MADE); } P.corda(ob, [-7, 1.9, 9], [-3.7, 1.9, 9], .04, 'E8DCC0'); for (const [x, w, h, k] of [[-6.45, .6, .9, 0], [-5.55, 1, 1.35, 2], [-4.4, .8, 1.2, 1]]) { const c = mix(cor[k], 'F4EAD6', .25); ob.cx(x, 1.9 - h, 9, w, h, .06, c); ob.cx(x, 1.9 - h, 9, w + .01, .1, .07, mix(c, '3A3040', .25)); for (const s of [-1, 1]) ob.cx(x + s * w * .36, 1.86, 9, .05, .12, .1, P.MADC); }
  P.mesa(ob, ...BANCADA, { w: 1.7, d: .8, h: .82 }); ob.em(...BANCADA, 0, () => { ob.cx(-.64, .82, .12, .16, .18, .16, cor[0]); ob.cx(-.42, .82, -.12, .16, .14, .16, 'B5613C'); ob.cx(-.02, .82, .1, .4, .03, .3, 'F4E4C4'); ob.asset('candle', { style: 'candlestick' }, { x: -.7, y: .82, z: -.2, esc: .8, col: false }); });
  P.mesa(ob, mx, mz, { w: 2.5, d: 1.2, h: .78 }); ob.em(mx, mz, 0, () => { for (const [x, z] of [[-.85, 0], [.85, 0], [-.45, -.36], [.45, -.36]]) prato(ob, x, z); ob.cx(0, .78, .2, .5, .14, .28, 'C98A4A'); ob.cx(0, .92, .2, .4, .04, .2, 'E0A860'); ob.cx(1.05, .78, .4, .16, .28, .16, '7FB0C0'); ob.cx(-1, .78, .38, .3, .06, .3, P.MADC); for (const [x, z, c] of [[-1.06, .34, 'C8432B'], [-.94, .42, 'D9A83A'], [-1, .3, '7E9A42']]) ob.cx(x, .84, z, .11, .1, .11, c); for (const l of LUGARES) P.cadeira(ob, ...l); });
  vizinhanca(ob, d, [[-14, -6, 1], [14, -7, 3], [-13.2, 3.5, 2], [13.2, 4, 4], [-8, -13, 6], [8.5, -13.5, 2], [-15, 13, 5], [16, 14, 7], [-20, -15, 4], [21, -16, 5], [-22, 4, 6], [22, 5, 8]].filter(([, z]) => longe || z > 0), { acesa: noite ? 1 : .25 });
  for (const [x, z, k] of [[-11.5, -9, 2], [11.6, -2.4, 3], [-11.4, 9.5, 4], [12, 10.5, 5]]) if ((longe || z > -8) && !(agua && z < -7)) verde(ob, d, x, z, { k, f: 2, col: false });
  miudezas(ob, d, (x, z) => { const X = Math.abs(x); if (X > 9 || z > 13.3 || z < -5) return X < 20 && z > (longe ? -20 : -10) && Math.hypot(X - 14, z + 6) > 5; return X < 8 && z < 12 && !(X < 3.6 && z < 3.4) && !(x < -5.4 && z < 4.6) && !(X < 5.7 && z > 4 && z < 7.6) && !(x > 5 && (z < 4 || z > 6.8)) && !(x < -3 && z > 8.6 && z < 9.4); });
  if (longe) ob.em(-15, -21, 0, () => P.farol(ob, { h: 10, faixa: cor[0], cor: cor[2], aceso: false, luzCena: false }), agua ? -.4 : 0);
}
/** Prato servido, com a altura da mesa de 0,78 m. */
export function prato(ob, x, z, y = .78) { ob.cx(x, y, z, .34, .03, .34, 'F4EAD6'); ob.cx(x, y + .03, z, .28, .02, .28, 'E2D2B4'); ob.cx(x - .04, y + .05, z, .14, .06, .16, 'B5613C'); ob.cx(x + .08, y + .05, z + .03, .08, .05, .1, '7E9A42'); }
