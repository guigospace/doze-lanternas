// telhados.js — casa própria do jogo, montada com o kit do world-creator: as paredes, portas e janelas vêm dele; o telhado é nosso.
import { buildingKit as K, defineModel, hasGenerator } from 'guigo-voxel-world-creator';
/** Altura do telhado (0–1) a cada distância do meio (0 = cumeeira, 1 = beiral). O número é a altura total em relação à meia largura. */
const PERFIS = {
  abobada: [.8, (t) => Math.sqrt(Math.max(0, 1 - t ** 2.4))],
  sino: [1.35, (t) => (t < .62 ? .3 + .7 * Math.sqrt(Math.max(0, 1 - (t / .62) ** 2.2)) : .3 * (1 - (t - .62) / .38) ** 1.6)],
  curvo: [1.05, (t) => (1 - t) ** 1.7 + .16 * Math.max(0, t - .72) / .28],
};
export const TELHADOS = [...Object.keys(PERFIS), 'mansarda'];
/** Casca do telhado ao longo de `eixo`, com beiral, e as duas empenas fechadas na textura da parede. */
function cobrir(k, m, tipo, eixo, tex) {
  const [alto, f] = PERFIS[tipo], r = m.rect, e = 4, s = k.style, [c0, c1, a0, a1] = eixo === 'z' ? [r.x0, r.x1, r.z0, r.z1] : [r.z0, r.z1, r.x0, r.x1], meio = (c0 + c1) / 2, larg = (c1 - c0) / 2 + e, h = Math.round(larg * alto), N = 40;
  const y = m.top - Math.floor(f(1 - e / larg) * h) + 2, linha = (rx, dy) => Array.from({ length: N + 1 }, (_, i) => { const u = i / N * 2 - 1; return [meio + u * rx, y + f(Math.abs(u)) * h - dy]; }), casca = (a, b) => [...linha(larg, 0), ...linha(larg - a, b).reverse()];
  k.b.part('roof').extrude(eixo, casca(3, 3), a0 - e, a1 + e, tex);
  k.b.part('roof-trim'); for (const [p, q] of [[a0 - e, a0 - e + 2], [a1 + e - 2, a1 + e]]) k.b.extrude(eixo, casca(4, 4), p, q, s.frame);
  const topo = Math.round(y + h), u = Math.round(meio); if (eixo === 'z') k.b.box([u - 1, topo - 1, a0 - e], [u + 1, topo + 1, a1 + e], s.frame); else k.b.box([a0 - e, topo - 1, u - 1], [a1 + e, topo + 1, u + 1], s.frame);
  const w = (c1 - c0) / 2, empena = [[c0, m.top], ...linha(larg, 2).filter(([v, q]) => Math.abs(v - meio) < w && q > m.top), [c1, m.top]];
  k.b.part('gables'); for (const p of [a0, a1 - 2]) k.b.extrude(eixo, empena, p, p + 2, s.wall);
  if (eixo === 'z' && h > 24) K.windowAt(k, k.facade(m, 'front'), w, m.top + 5, { width: 7, height: 8, shutters: null, box: false });
  m.roofTop = topo;
}
if (!hasGenerator('casa-doze')) {
  const num = (d, min, max) => ({ type: 'number', default: d, min, max, description: '' }), tex = (d) => ({ type: 'texture', default: d, description: '' });
  defineModel({ id: 'casa-doze', name: 'Casa', category: 'building', description: '', params: { width: num(5, 5, 12), depth: num(5, 5, 12), floors: { type: 'int', default: 1, min: 1, max: 3, description: '' }, style: K.styleParam('plaster'), telhado: { type: 'enum', default: 'abobada', options: TELHADOS, description: '' }, eixo: { type: 'enum', default: 'z', options: ['x', 'z'], description: '' }, lit: num(.6, 0, 1), wallTexture: tex('plaster_cream'), roofTexture: tex('red_roof_tiles') },
    footprint: (p) => ({ width: p.width + 1, depth: p.depth + 1.6, height: p.floors * 2.8 + p.width * .8 }),
    build(p, ctx) {
      const style = K.makeStyle(p.style, ctx.rng, K.textureOverrides({ wall: p.wallTexture, roof: p.roofTexture })), k = new K.BuildingKit({ name: 'Casa', rng: ctx.rng, style, condition: 'new', lit: p.lit }), m = k.mass({ width: K.even(p.width), depth: K.even(p.depth), floors: p.floors });
      K.foundation(k, m); K.walls(k, m); K.layoutRooms(k, m, { types: [['living']], split: false, stairs: false, door: { open: false, lantern: true } });
      if (p.telhado === 'mansarda') { const t = K.roof(k, m, { kind: 'gambrel', ridge: 'x', pitch: 1.15 }); K.dormers(k, m, t, 'front', 2); K.dormers(k, m, t, 'back', 2); } else cobrir(k, m, p.telhado, p.eixo, p.roofTexture);
      K.dress(k, m); K.windowsAround(k, m); return k.finish();
    } });
}
