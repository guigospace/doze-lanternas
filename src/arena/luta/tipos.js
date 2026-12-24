// tipos.js — esqueleto próprio de artrópodes (caranguejo, escorpião) e do Gadanho, criatura dos Arquitetos. Tudo desenhado em voxels aqui.
import { registerCreatureType, creatureType } from 'guigo-voxel-creature-creator';
import { darken, mix, hash } from 'guigo-voxel-engine';
const TAU = Math.PI * 2, sm = (u) => { u = Math.min(1, Math.max(0, u)); return u * u * (3 - 2 * u); };
export function registrarTipos() {
  let ja = false; try { ja = !!creatureType('artropode'); } catch { /* ainda não existe */ } if (ja) return;
  registerCreatureType('artropode', {
    id: 'artropode', name: 'Artrópode',
    fields: {
      largura: { type: 'number', label: 'Largura', group: 'body', default: 10, min: 6, max: 18 }, fundo: { type: 'number', label: 'Comprimento', group: 'body', default: 8, min: 6, max: 20 }, perna: { type: 'number', label: 'Pernas', group: 'body', default: 8, min: 5, max: 34 }, pares: { type: 'number', label: 'Pares', group: 'body', default: 3, min: 2, max: 4 },
      pinca: { type: 'number', label: 'Pinças', group: 'body', default: 5, min: 0, max: 14 }, cauda: { type: 'number', label: 'Cauda', group: 'body', default: 0, min: 0, max: 7 }, foice: { type: 'boolean', label: 'Foices', group: 'body', default: false }, olho: { type: 'boolean', label: 'Olho único', group: 'body', default: false },
      casca: { type: 'color', label: 'Casca', group: 'body', default: 'C8553D' }, barriga: { type: 'color', label: 'Barriga', group: 'body', default: 'E8B98A' }, brilho: { type: 'color', label: 'Olhos', group: 'body', default: '1B1B22' },
    },
    groups: { body: 'Corpo' }, palettes: {},
    measure: (cfg) => ({ H: Math.round(cfg.perna * .62), W: cfg.largura >> 1, D: cfg.fundo >> 1, up: Math.max(3, Math.round(cfg.perna * .5)) }),
    bones: [
      { name: 'Corpo', pivot: ({ m }) => [0, m.H, 0], draw: (v, { cfg, m }) => {
        const { W, D } = m, C = cfg.casca, cor = (x, y, z) => hash(x, y, z, 7) > .86 ? darken(C, .16) : y > 2 && (x + z) % 5 === 0 ? mix(C, cfg.barriga, .28) : C;
        v.box(-W, 0, -D, W, 3, D, cor); v.box(-W + 1, 3, -D + 1, W - 1, 5, D - 1, cor); v.box(-W + 1, -1, -D + 1, W - 1, 0, D - 1, cfg.barriga);
        if (cfg.olho) { v.box(-3, 5, -2, 3, 9, 3, darken(C, .1)); v.box(-2, 6, 3, 2, 8, 4, cfg.brilho, true); } else { v.box(-3, 5, D - 2, -1, 7, D, cfg.brilho); v.box(1, 5, D - 2, 3, 7, D, cfg.brilho); }
      } },
      ...[[-1, 'D'], [1, 'E']].flatMap(([s, n]) => [
        ...[0, 1, 2, 3].flatMap((k) => [
          { name: `Coxa${n}${k + 1}`, parent: 'Corpo', when: ({ cfg }) => cfg.pares > k, pivot: ({ cfg, m }) => [s * m.W, 1, Math.round(-m.D + 1 + (cfg.fundo - 3) * (k + .5) / cfg.pares)], draw: (v, { cfg, m }) => { for (let i = 0; i < m.up; i++) v.box(s > 0 ? i : -i - 1, Math.round(i * .55), 0, s > 0 ? i + 1 : -i, Math.round(i * .55) + 2, 2, darken(cfg.casca, .12)); } },
          { name: `Pe${n}${k + 1}`, parent: `Coxa${n}${k + 1}`, when: ({ cfg }) => cfg.pares > k, pivot: ({ m }) => [s * m.up, Math.round(m.up * .55), 0], draw: (v, { cfg, m }) => { const lo = m.H + 1 + Math.round(m.up * .55); v.box(-1, -lo, 0, 1, 1, 2, (x, y) => y < -lo + 2 ? darken(cfg.casca, .45) : darken(cfg.casca, .22)); } },
        ]),
        { name: `Braco${n}`, parent: 'Corpo', when: ({ cfg }) => cfg.pinca > 0, pivot: ({ m }) => [s * (m.W - 1), 1, m.D], draw: (v, { cfg }) => { const P = cfg.pinca, C = cfg.casca; v.box(-1, 0, 0, 1, 2, P, darken(C, .1)); if (cfg.foice) { for (let i = 0; i < P + 5; i++) v.box(0, Math.round(-i * .7) + 2, P + i, 1, Math.round(-i * .7) + 5 - (i > P ? 1 : 0), P + i + 1, i > 2 ? 'DDE3EA' : 'AEB3B9'); } else { v.box(-2, -1, P, 2, 3, P + 3, C); v.box(-2, -1, P + 3, -1, 3, P + 6, C); v.box(1, -1, P + 3, 2, 3, P + 6, C); } } },
      ]),
      { chain: 'Cauda', parent: 'Corpo', when: ({ cfg }) => cfg.cauda > 0, count: ({ cfg }) => cfg.cauda, pivot: ({ m }) => [0, 2, -m.D], step: [0, 0, -3], draw: (v, { cfg, i, last }) => { if (last) { v.box(-1, 0, -3, 1, 2, 0, cfg.barriga); v.box(0, 0, -5, 1, 1, -3, '2A2422'); } else v.box(-1, 0, -3, 1, 2, 0, i % 2 ? cfg.casca : darken(cfg.casca, .15)); } },
    ],
    sockets: [{ name: 'costas', type: 'back', bone: 'Corpo', position: [0, 5, 0] }],
    clips: [{ name: 'base', create: ({ clip, cfg }) => {
      const pose = (t, amp, o = {}) => { const p = {}; for (const [s, n] of [[-1, 'D'], [1, 'E']]) for (let k = 0; k < cfg.pares; k++) { const f = TAU * t + ((k + (s > 0 ? 1 : 0)) % 2) * Math.PI; p[`Coxa${n}${k + 1}`] = [0, s * amp * Math.sin(f), s * amp * .55 * Math.max(0, Math.cos(f)) + s * (o.abre || 0)]; p[`Pe${n}${k + 1}`] = [0, 0, -s * (o.abre || 0) * 1.1]; } for (const [s, n] of [[-1, 'D'], [1, 'E']]) if (cfg.pinca) p[`Braco${n}`] = [(o.braco || 0) + 4 * Math.sin(TAU * t + s), -s * (8 + (o.fecha || 0)), 0]; for (let k = 0; k < cfg.cauda; k++) p[`Cauda${k + 1}`] = [(k ? 34 : 38) + (o.cauda || 0) + 2 * Math.sin(TAU * t - k * .6), 0, 0]; p.Corpo = [o.incl || 0, o.gira || 0, 0]; return p; };
      const laco = (n, d, amp, bob, o) => clip(n, d, Array.from({ length: 17 }, (_, i) => ({ t: i / 16 * d, y: bob * Math.abs(Math.sin(i / 16 * TAU)), p: pose(i / 16, amp, o) }))), ALT = cfg.perna * .025;
      const ataque = clip('Attack', 1.1, Array.from({ length: 23 }, (_, i) => { const t = i / 20, arma = sm(t / .4), bate = sm((t - .42) / .12), volta = sm((t - .68) / .4), a = arma * (1 - bate), b = bate * (1 - volta); return { t, y: ALT * .1 * a - ALT * .08 * b, z: .06 * b, p: pose(0, 0, { braco: -58 * a + 26 * b, fecha: -28 * a + 22 * b, cauda: 12 * a - 20 * b * (cfg.cauda ? 1 : 0), incl: -10 * a + 13 * b }) }; }), false); ataque.userData.impact = .52;
      const giro = clip('Giro', 1.7, Array.from({ length: 35 }, (_, i) => { const t = i / 20, arma = sm(t / .6), g = sm((t - .6) / .75); return { t, y: -ALT * .12 * arma * (1 - g), p: pose(0, 0, { gira: -50 * arma + 410 * g, braco: -8 * arma * (1 - g), fecha: -42 * arma * (1 - sm((t - 1.4) / .3)) }) }; }), false); giro.userData.impact = .85;
      return { Idle: laco('Idle', 2.4, 0, .008, {}), Walk: laco('Walk', .9, 17, .015, {}), Run: laco('Run', .46, 26, .03, { incl: 5 }), Attack: ataque, Giro: giro,
        Hit: clip('Hit', .45, [{ t: 0, p: pose(0, 0) }, { t: .1, z: -.05, p: pose(0, 0, { incl: -15, abre: 8 }) }, { t: .45, p: pose(0, 0) }], false), Death: clip('Death', 1.4, [{ t: 0, p: pose(0, 0) }, { t: .3, y: ALT * .1, p: pose(0, 0, { incl: -16 }) }, { t: .9, y: -ALT * .5, p: pose(0, 0, { abre: 42, braco: 30, cauda: -40, incl: 6 }) }, { t: 1.4, y: -ALT * .52, p: pose(0, 0, { abre: 46, braco: 34, cauda: -44, incl: 4 }) }], false) };
    } }],
  });
}
