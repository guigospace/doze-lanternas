// figuras.js — Benvinda Arremate, o traje de gala do tributo e os clipes de palco.
import { registerClips, unregisterClips, DEFAULT_CONFIG } from 'guigo-voxel-character-creator';
import { Voxels, mesh, PIXEL } from 'guigo-voxel-engine';
import { configDeGala } from '../capital/trajes.js';

/** Leiloeira da Casa dos Lances: petróleo e latão, gola de etiquetas, sineta de balcão na cabeça e um martelinho. */
export const BENVINDA = { ...DEFAULT_CONFIG, name: 'Benvinda Arremate', height: 'tall', width: 'narrow', breasts: true, bust: 'small', skin: '8D5A3E', hair: 'wavyBob', hairColor: '3B3B4A', eyes: 'almond', eyeColor: 'B58A2A', brows: 'arched', mouth: 'small', blush: false,
  top: 'waistcoat', topColor1: '1F6F6A', topColor2: 'E0A458', bottom: 'tieredSkirt', bottomColor1: '1F6F6A', bottomColor2: 'E0A458', shoes: 'heels', shoeColor: '3A2A22', gloves: 'long', gloveColor: 'F4E4C4', headwear: 'none', glasses: 'monocle', glassesColor: 'E0A458', earrings: 'drop', earringsColor: 'E0A458', accessories: [], rightWeapon: null, leftWeapon: null };

export function enfeitarBenvinda(ator) {
  const tr = ator.grupo.getObjectByName('Tronco'), ca = ator.grupo.getObjectByName('Cabeca'), mao = ator.grupo.getObjectByName('ArmaD'), feitos = [];
  const por = (osso, v, y, z = 0) => { if (!osso) return null; const m = mesh(v, { size: PIXEL, origin: 'none' }); m.position.set(0, y, z); osso.add(m); feitos.push(m.geometry); return m; };
  const g = new Voxels();   // gola: etiquetas de lote em leque
  for (let i = 0; i < 15; i++) { const a = -Math.PI * .08 + (i / 14) * Math.PI * 1.16, cx = Math.cos(a), sy = Math.sin(a); for (let d = 5; d < 13; d++) for (let l = -1; l <= 1; l++) if (d < 12 || !l) g.set(Math.round(cx * d - sy * l), Math.round(sy * d * .8 + cx * l), i % 2, d === 10 && !l ? 'A8282C' : i % 2 ? 'F4E4C4' : 'E2CB9D'); }
  por(tr, g, ator.p.measurements.torso * PIXEL, -.1);
  const s = new Voxels();   // sineta de balcão
  s.cylinder(0, 0, 0, 1, 5, '6B4423'); for (let y = 0; y < 4; y++) s.cylinder(0, 0, 1 + y, 2 + y, 4.4 - y * y * .22, y ? 'E0A458' : 'C9A227'); s.box(0, 5, 0, 1, 7, 1, 'F6E3B4');
  por(ca, s, .4);
  const m = new Voxels(); m.box(0, 0, -6, 1, 1, 7, '8B5A2B'); m.box(-1, -3, 6, 2, 4, 9, 'E0A458'); por(mao, m, 0);
  return { sair() { for (const x of feitos) x.dispose(); } };
}

/** O traje de gala montado no ateliê (cap. 3); sem visita ao ateliê, o padrão do distrito. */
export const configDoPalco = (estado) => ({ ...configDeGala(estado), rightWeapon: null, leftWeapon: null });

const F = 'entrevista/palco';
export function registrarClipes() {
  registerClips((x) => {
    const g = (n, dur, chaves, laco = false) => x.clip(n, dur, chaves, laco), volta = (t) => ({ t, p: {} });
    return {
      EntAbre: g('EntAbre', 2.2, [volta(0), { t: .4, ease: 'out', p: { BracoD: [-24, 0, -62], AntebracoD: [-34, 0, 0], BracoE: [-24, 0, 62], AntebracoE: [-34, 0, 0], Cabeca: [-5, 0, 0], Tronco: [-4, 0, 0] } }, { t: 1.6, p: { BracoD: [-20, 0, -68], AntebracoD: [-28, 0, 0], BracoE: [-20, 0, 68], AntebracoE: [-28, 0, 0], Cabeca: [-3, 6, 0], Tronco: [-3, 0, 0] } }, volta(2.2)]),
      EntIndica: g('EntIndica', 1.8, [volta(0), { t: .35, ease: 'out', p: { BracoE: [-62, 0, 34], AntebracoE: [-18, 0, 0], Cabeca: [0, 14, 4], Tronco: [2, 10, 0] } }, { t: 1.3, p: { BracoE: [-66, 0, 30], AntebracoE: [-10, 0, 0], Cabeca: [2, 16, 4], Tronco: [3, 10, 0] } }, volta(1.8)]),
      EntMartelo: g('EntMartelo', 1, [volta(0), { t: .38, ease: 'out', p: { BracoD: [-135, 0, -14], AntebracoD: [-40, 0, 0], Tronco: [-6, 0, 0] } }, { t: .52, ease: 'in', p: { BracoD: [-42, 0, -6], AntebracoD: [-22, 0, 0], Tronco: [12, 0, 0], Cabeca: [-4, 0, 0] } }, { t: .7, p: { BracoD: [-46, 0, -6], AntebracoD: [-24, 0, 0], Tronco: [10, 0, 0] } }, volta(1)]),
      EntAceno: g('EntAceno', 2.2, [volta(0), { t: .35, ease: 'out', p: { BracoD: [-20, 0, -138], AntebracoD: [-22, 0, 0], Cabeca: [0, 0, -5] } }, { t: .7, p: { BracoD: [-20, 0, -118], AntebracoD: [-40, 0, 0], Cabeca: [0, 0, 4] } }, { t: 1.05, p: { BracoD: [-20, 0, -140], AntebracoD: [-20, 0, 0], Cabeca: [0, 0, -4] } }, { t: 1.4, p: { BracoD: [-20, 0, -118], AntebracoD: [-40, 0, 0], Cabeca: [0, 0, 4] } }, volta(2.2)]),
      EntFirme: g('EntFirme', 1.2, [volta(0), { t: .6, ease: 'out', p: { Tronco: [5, 0, 0], Cabeca: [8, 0, 0], BracoD: [-6, 0, -20], BracoE: [-6, 0, 20], AntebracoD: [-26, 0, 0], AntebracoE: [-26, 0, 0] } }, { t: 1.2, p: { Tronco: [5, 0, 0], Cabeca: [9, 0, 0], BracoD: [-6, 0, -20], BracoE: [-6, 0, 20], AntebracoD: [-26, 0, 0], AntebracoE: [-26, 0, 0] } }]),
      EntPensa: g('EntPensa', 1.2, [volta(0), { t: .6, ease: 'out', p: { BracoD: [-44, 0, 10], AntebracoD: [-92, 0, 0], Cabeca: [6, -14, 7], Tronco: [2, -6, 0] } }, { t: 1.2, p: { BracoD: [-44, 0, 10], AntebracoD: [-94, 0, 0], Cabeca: [5, -18, 8], Tronco: [2, -7, 0] } }]),
      EntOusa: g('EntOusa', 1.2, [volta(0), { t: .45, ease: 'out', p: { BracoD: [-84, 0, -8], AntebracoD: [-4, 0, 0], Tronco: [6, 8, 0], Cabeca: [-4, 0, 0], PernaD: [-12, 0, 0], PernaE: [10, 0, 0] } }, { t: 1.2, p: { BracoD: [-86, 0, -8], AntebracoD: [-2, 0, 0], Tronco: [7, 8, 0], Cabeca: [-5, 0, 0], PernaD: [-12, 0, 0], PernaE: [10, 0, 0] } }]),
    };
  }, { name: F, priority: 5 });
  return () => unregisterClips(F);
}
