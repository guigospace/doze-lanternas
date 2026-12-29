// lar.js — a casa do jogador anos depois: quintal, varal, bancada e mesa, com o jeito e o clima do distrito. E quem mora nela.
import { mix, hash } from 'guigo-voxel-engine';
import { sorteador } from '../../core/util.js';
import { figura } from '../distrito/gente.js';
import * as P from '../distrito/pecas.js';
import { CHAO } from './casa.js';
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
  const base = CHAO[d.bioma], cor = d.cores, agua = ['ilhas', 'porto', 'pantano'].includes(d.bioma), urbano = ['cidade', 'cidadealta', 'porto'].includes(d.bioma), W = '3F7F96', nev = d.bioma === 'gelo';
  for (let x = -27; x < 27; x += 1.5) for (let z = -24; z < 24; z += 1.5) { const X = x + .75, Z = z + .75, mar = agua && Z < -8 - Math.sin(X * .4) * 1.2, trilha = Math.abs(X - Math.sin(Z * .3) * .5) < 1.1 && Z > 2; ob.cx(X, (mar ? -.6 : -.3) - hash(x, 3, z, 1) * .05, Z, 1.5, .3, 1.5, mar ? mix(W, '2C5C78', hash(x, 1, z, 2) * .6) : mix(trilha ? mix(base, 'C9B48A', nev ? .2 : .5) : base, '2A2430', .04 + hash(x, 1, z, 2) * .1)); }
  ob.em(0, 0, 0, () => P.casa(ob, { w: 5.4, d: 4.4, h: 2.8, cor: mix(cor[2], 'A08A70', .25), corTeto: nev ? 'E8EEF4' : mix(cor[0], '4A3A34', .3), janela: 'FFD27A', chamine: true })); ob.col?.(0, 0, 5.6, 4.6, { base: -1, topo: 5 });
  P.cerca(ob, -8.4, 12.6, -1.6, 12.6, {}); P.cerca(ob, 1.6, 12.6, 8.4, 12.6, {}); for (const s of [-1, 1]) { P.cerca(ob, s * 8.4, -4.5, s * 8.4, 12.6, {}); P.poste(ob, s * 2.5, 3.1, { cor: 'F6B24A' }); }
  P.vaso(ob, -1.5, 2.9, { flor: cor[1] }); P.vaso(ob, 1.5, 2.9, { flor: cor[0] }); P.barril(ob, -3.4, .2); P.barril(ob, -3.4, -.6);
  // caixas do lado direito, varal na frente e bancada das lanternas
  P.caixote(ob, 5.6, 3.1, .8); P.caixote(ob, 6.5, 3.2, .8, 0, .2); P.caixote(ob, 6, 3.15, .7, .8, .1);
  for (const x of [-7, -3.7]) ob.cx(x, 0, 9, .14, 2, .14, P.MADE, { col: true }); P.corda(ob, [-7, 1.9, 9], [-3.7, 1.9, 9], .04, 'E8DCC0'); for (const [x, w, h, k] of [[-6.45, .6, .9, 0], [-5.55, 1, 1.35, 2], [-4.4, .8, 1.2, 1]]) ob.cx(x, 1.88 - h, 9, w, h, .06, mix(cor[k], 'F4EAD6', .25));
  P.mesa(ob, ...BANCADA, { w: 1.7, d: .8, h: .82, cor: '9A6E44' }); ob.em(...BANCADA, 0, () => { ob.cx(-.6, .82, .1, .16, .18, .16, cor[0]); ob.cx(-.38, .82, -.1, .16, .14, .16, 'B5613C'); ob.cx(-.02, .82, .1, .4, .03, .3, 'F4E4C4'); });
  const [mx, mz] = MESA; P.mesa(ob, mx, mz, { w: 2.5, d: 1.2, h: .78, cor: '9A6E44' }); ob.em(mx, mz, 0, () => { for (const [x, z] of [[-.85, 0], [.85, 0], [-.45, -.36], [.45, -.36]]) { ob.cx(x, .78, z, .32, .04, .32, 'F4EAD6'); ob.cx(x, .82, z, .19, .06, .19, 'B5613C'); } ob.cx(0, .78, .2, .5, .14, .28, 'C98A4A'); ob.cx(0, .92, .2, .4, .04, .2, 'E0A860'); ob.cx(1.05, .78, .4, .16, .28, .16, '7FB0C0'); for (const l of LUGARES) P.cadeira(ob, ...l); });
  for (const [x, z, k] of [[-12, -5, 1], [12, -6, 2], [-13.5, 6, 3], [13, 6, 4], [-8, -13, 5], [8, -14, 6], [-12, 14, 7], [12.5, 15, 8]]) {
    if (agua && z < -7) continue; if (d.bioma === 'ilhas') P.palmeira(ob, x, z, { h: 4, rot: k }); else if (urbano) ob.em(x * 1.15, z * 1.15, k, () => P.casa(ob, { w: 5, d: 4, cor: mix(cor[k % 3], '3A3040', .25), janela: k % 2 || noite ? 'FFC873' : '3C3A50' })); else if (nev || d.bioma === 'montanha') P.pinheiro(ob, x, z, { h: 4.5 + k % 3, neve: nev }); else if (['deserto', 'caverna'].includes(d.bioma)) P.pedra(ob, x, z, 2 + k % 3, k); else P.arvore(ob, x, z, { sem: k, esc: 1.1 }); }
  if (longe) ob.em(-15, -21, 0, () => P.farol(ob, { h: 10, faixa: cor[0], cor: cor[2], aceso: false, luzCena: false }), agua ? -.4 : 0);
}
