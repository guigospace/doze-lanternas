// luxo.js — panos, mármores e madeiras nobres (texturas do world-creator nas cores do jogo) e a cortina: usados na capital, no trem e na Sala de Exibição.
import { defineTexture, hasTexture } from 'guigo-voxel-world-creator';
import { darken, mix } from 'guigo-voxel-engine';
import { Color } from 'three';
const hex = (c) => '#' + (Array.isArray(c) ? new Color(...c).getHexString() : String(c).replace('#', ''));
/** Registra a textura uma vez e devolve o nome dela. */
function trama(nome, pattern, colors, accent, options = {}) { const id = nome.toLowerCase(); if (!hasTexture(id)) defineTexture({ id, pattern, colors: colors.map(hex), accent: hex(accent), options }); return id; }
/** Pano liso, com um brilho miúdo. */
export const veludo = (c) => trama(`veludo_${c}`, 'speckle', [darken(c, .95), c, c, mix(c, 'FFFFFF', .05)], darken(c, .85));
/** Seda com desenho: losango (miúdo), damasco (grande) ou flor. */
export const seda = (c, fio = 'D9A441', { motif = 'diamond', gap = 1, forca = .34 } = {}) => trama(`seda_${c}_${fio}_${motif}${gap}_${forca * 100}`, 'wallpaper', [c, mix(c, fio, forca * .3)], mix(c, fio, forca), { motif, gap });
export const listra = (a, b, width = 3) => trama(`listra_${a}_${b}_${width}`, 'stripes', [a, b], b, { width });
/** Mármore com veios. */
export const marmore = (c, veio = null, size = 9) => trama(`marmore_${c}_${veio}_${size}`, 'veins', [darken(c, .95), c, mix(c, 'FFFFFF', .12)], veio ?? darken(c, .8), { size, width: .05 });
/** Madeira envernizada, de veio discreto. */
export const nobre = (c) => trama(`nobre_${c}`, 'fibers', [darken(c, .94), c, mix(c, 'FFFFFF', .04)], darken(c, .87), { length: 12, direction: 'u', accentChance: .05 });
/** Folhagem na cor pedida; `flor` salpica. */
export const folhagem = (c, flor = null) => trama(`folhagem_${c}_${flor}`, 'speckle', [darken(c, .82), c, mix(c, 'FFFFFF', .1)], flor ?? darken(c, .7), { accentChance: flor ? .1 : .04 });
/** Metal polido (dourado, latão). */
export const metal = (c) => trama(`metal_${c}`, 'speckle', [darken(c, .92), c, mix(c, 'FFFFFF', .14)], darken(c, .8));
/** Cortina de janela aberta para os lados, com sanefa e franja. Origem no meio do vão, parede em -Z; larg = de ponta a ponta. */
export function cortina(o, x, z, rot, cor, { larg = 1.9, y0 = .95, y1 = 2.5, fio = 'D9A441', aba = .32 } = {}) {
  o.vox(`cortina${cor}${larg}${y0}${y1}${fio}${aba}`, (v) => {
    const W = Math.round(larg * 10), A = Math.round(aba * 20), Y0 = Math.round(y0 * 20), Y1 = Math.round(y1 * 20), meio = Math.round(Y0 + (Y1 - Y0) * .36), claro = mix(cor, 'FFFFFF', .08), sombra = darken(cor, .72);
    for (const s of [-1, 1]) for (let y = Y0; y < Y1; y++) { const l = Math.round(A * (.52 + .48 * Math.min(1, Math.abs(y - meio) / 7))); for (let i = 0; i < l; i++) { const p = i % 3; v.box(s > 0 ? W - 1 - i : -W + i, y, p === 1 ? 1 : 0, s > 0 ? W - i : -W + i + 1, y + 1, 2 - (p === 2 ? 1 : 0), y === meio || y === Y0 ? fio : p === 2 ? sombra : p ? claro : cor); } }
    for (let i = -W; i < W; i++) { const k = Math.abs(((i + W) % 10) - 4.5) / 5, f = Math.round(3 + 3 * Math.sqrt(1 - k * k)); v.box(i, Y1 - f, 1, i + 1, Y1, 3, (a, y) => (y === Y1 - f ? fio : (i + W) % 10 === 0 ? sombra : y > Y1 - 3 ? claro : cor)); }
    v.box(-W - 1, Y1, 0, W + 1, Y1 + 1, 3, fio); for (const s of [-W - 2, W + 1]) v.box(s, Y1 - 1, 0, s + 1, Y1 + 2, 3, 'FFE08A');
  }, { x, z, rot, tam: .05, origem: 'none' });
}
