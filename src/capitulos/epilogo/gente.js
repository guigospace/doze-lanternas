// gente.js — a família do parceiro, os guardas, o prefeito e as lanternas de mão do epílogo.
import * as THREE from 'three';
import { Voxels, mesh } from 'guigo-voxel-engine';
import { figura } from '../distrito/gente.js';
import { limitar } from '../../core/util.js';
/** Mãe, caçula e avô puxam a pele e o cabelo de quem morreu. */
export function familia(d, p) {
  const c = p.config, igual = { skin: c.skin, eyeColor: c.eyeColor, brows: c.brows };
  return { mae: figura(d, 'mae' + p.id, { ...igual, breasts: true, bust: 'small', hair: 'crownBraid', hairColor: c.hairColor, height: 'medium', headwear: 'none', bottom: 'panelSkirt' }), avo: figura(d, 'avo' + p.id, { ...igual, breasts: false, hair: 'short', hairColor: 'D8D4CE', headwear: 'none', accessories: ['beard'], height: 'medium', width: 'medium' }), cacula: figura(d, 'cacula' + p.id, { ...igual, breasts: false, hair: 'bowlCut', hairColor: c.hairColor, headwear: 'none', accessories: [], height: 'short', width: 'narrow' }) };
}
export const GUARDA = (d, i) => figura(d, 'guarda' + i, { breasts: false, height: 'tall', width: 'wide', top: 'armor', topColor1: '3A3166', topColor2: 'D9A441', bottom: 'armor', bottomColor1: '2A2448', bottomColor2: 'D9A441', shoes: 'greaves', shoeColor: '2A2422', accessories: [], gloves: 'leather', gloveColor: '2A2422', headwear: 'helmet', headwearColor1: '3A3166', headwearColor2: 'D9A441' });
export const PREFEITO = (d) => figura(d, 'prefeito', { breasts: false, height: 'medium', width: 'wide', hair: 'slickedBack', hairColor: 'C9C4BC', headwear: 'none', top: 'royalCoat', topColor1: d.cores[0], topColor2: 'D9A441', bottom: 'dressPants', bottomColor1: '2A2430', shoes: 'cuffedBoots', accessories: ['pleatedCape'], accessoryColor: d.cores[1] });
/** Lanterna de mão, apagada; acender(k) mistura para a acesa. */
export function lanternaDeMao(tam = .03) {
  const faz = (cor, aro, b) => { const v = new Voxels(); v.box(-3, 0, -3, 3, 1, 3, '3A2A22'); for (let y = 1; y < 11; y++) { const r = [4, 5, 6, 6, 6, 6, 6, 5, 5, 4][y - 1]; v.box(-r, y, -r, r, y + 1, r, y % 3 ? cor : aro, b); } v.box(-2, 11, -2, 2, 12, 2, '3A2A22'); v.box(0, 12, 0, 1, 15, 1, '3A2A22'); const m = mesh(v, { size: tam }); m.castShadow = false; return m; };
  const g = new THREE.Group(), a = faz('5A5868', '45434F', false), b = faz('F6B24A', 'D9924A', true), l = new THREE.PointLight(0xffa850, 0, 7, 1.5); l.position.y = .3; b.visible = false; g.add(a, b, l); g.acender = (k) => { b.visible = k > .5; a.visible = !b.visible; l.intensity = k * 9; }; return g;
}
/** Segurar E até encher a barra. */
export function segurarE(jogo, corte, titulo, texto, dur, passo) {
  return new Promise((ok) => {
    const ui = jogo.ui.el('div', { id: 'nome23', html: `<b></b><span>${texto}</span><div class="barra" style="width:300px;max-width:70vw;margin:12px auto"><i style="width:0"></i></div>` }), i = ui.querySelector('i'); ui.querySelector('b').textContent = titulo; let k = 0;
    corte.extra = { atualizar(dt) { k = corte.pulou ? 1 : limitar(k + (jogo.entrada.segurando('KeyE', true) ? dt / dur : -dt / dur * .6), 0, 1); i.style.width = k * 100 + '%'; passo(k); if (k >= 1) { corte.extra = null; ui.remove(); ok(); } } };
  });
}
