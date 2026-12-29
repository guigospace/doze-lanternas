// Toda peça citada no guarda-roupa existe no criador de personagens; a roupa é sempre a mesma para a mesma semente.
import test from 'node:test'; import assert from 'node:assert/strict';
import { OPTIONS } from 'guigo-voxel-character-creator';
import { DISTRITOS } from '../src/dados/distritos.js';
import { sorteador } from '../src/core/util.js';
import { cabeloDeGente, CABELOS_CAPITAL, MODA, roupaDoDistrito, uniformeArena, VITRINE } from '../src/dados/guardaroupa.js';
import { gerarElenco } from '../src/dados/tributos.js';
const ids = (l) => new Set(l.map((o) => o[0])), tem = { top: ids(OPTIONS.tops), bottom: ids(OPTIONS.bottoms), shoes: ids(OPTIONS.shoes), gloves: ids(OPTIONS.gloves), headwear: ids(OPTIONS.headwear), accessories: ids(OPTIONS.accessories), hair: ids(OPTIONS.hair) };
const vale = (c) => { for (const k of ['top', 'bottom', 'shoes', 'gloves', 'headwear']) assert.ok(tem[k].has(c[k]), `${k}: ${c[k]}`); for (const a of c.accessories) assert.ok(tem.accessories.has(a), a); };
test('roupas dos distritos e uniforme só usam peças que existem', () => { for (const d of DISTRITOS) { vale(uniformeArena(d)); for (let i = 0; i < 80; i++) vale(roupaDoDistrito(d, sorteador('g' + i), { ela: i % 2 === 0, morador: i % 3 === 0 })); } });
test('cabelos sorteados e da capital existem', () => { const r = sorteador('c'); for (let i = 0; i < 400; i++) { const h = cabeloDeGente(r, i % 2 === 0); assert.ok(tem.hair.has(h), h); } for (const h of CABELOS_CAPITAL) assert.ok(tem.hair.has(h), h); });
test('vitrine do criador e moda da capital existem', () => { for (const [k, l] of Object.entries(VITRINE)) for (const x of l) assert.ok(x === 'none' || tem[k].has(x), `${k}: ${x}`); for (const [k, c] of [['cima', 'top'], ['baixo', 'bottom'], ['pe', 'shoes'], ['chapeu', 'headwear'], ['capa', 'accessories']]) for (const x of MODA[k]) assert.ok(tem[c].has(x), `${k}: ${x}`); });
test('mesma semente, mesmo elenco; e bastante variedade de cabelo', () => { const a = gerarElenco('v'), b = gerarElenco('v'); assert.deepEqual(a.map((t) => t.config), b.map((t) => t.config)); assert.ok(new Set(a.map((t) => t.config.hair)).size >= 9); });
