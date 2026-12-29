// farois.js — o farol de cada distrito, no material do lugar. Fica atrás do palanque; só acende quando um Iluminado volta.
import { farol, MADE, FERRO, PEDRA } from './pecas.js';
const F = {
  1: { cor: 'BFE6E2', faixa: '4FB3BF', base: 'D8A86A', topo: 'A9783E' }, 2: { cor: '6E7681', faixa: 'E07A3A', base: '4A4F58', topo: '3C4048' }, 3: { cor: 'B9B7B0', faixa: '6E7F9E', base: '7A7A7E', topo: '5A4A3E' },
  4: { cor: 'F5EBD3', faixa: 'F0866A', base: 'A9A49A', topo: '2E8C9A' }, 5: { cor: 'D9C9A3', faixa: 'B08D3C', base: '5B4A78', topo: '8A6A2A' }, 6: { cor: '8A7A54', faixa: '5B6B3A', base: '4E4636', topo: '3E3A2A' },
  7: { cor: 'F3EFD9', faixa: '7FA65A', base: 'B5613C', topo: 'D77FA1' }, 8: { cor: 'F2D8A7', faixa: 'B8405E', base: '9A6A50', topo: '3E5C8A' }, 9: { cor: 'FBEBB8', faixa: 'D9A83A', base: '9A8458', topo: '6A8C3C' },
  10: { cor: 'E8D9A8', faixa: 'A8743E', base: '8A7A60', topo: '4F7A5B' }, 11: { cor: 'DDF0F8', faixa: '8FB8D4', base: 'B8D0DE', topo: '35506B' }, 12: { cor: 'B4A4E0', faixa: '7A68B8', base: '5A4E88', topo: '4A3F78', luz: '8AF0D0' },
};
const LUGAR = { 1: [4, -4.2], 5: [-5, -4], 6: [0, -4.8] };   // atrás do palanque, onde não há casa
/** Desenha o farol na Obra. pr = praça { x, z, rot, y }. Devolve { x, y, z } da luz no mundo. */
export function farolDoDistrito(o, mundo, d, pr, aceso = false) {
  const c = Math.cos(pr.rot), s = Math.sin(pr.rot), [lx, lz] = LUGAR[d.id] ?? [0, -4.4], X = pr.x + lx * c + lz * s, Z = pr.z - lx * s + lz * c, h = mundo.alturaEm(X, Z), vao = h < pr.y - 3, y = vao ? pr.y : h; let alto = 0;
  o.em(X, Z, pr.rot, () => {
    if (vao) { for (const a of [-1, 1]) for (const b of [-1, 1]) o.cx(a * 1.5, -30, b * 1.5, .4, 29.75, .4, MADE); o.cx(0, -.3, 0, 4.4, .3, 4.4, PEDRA); }
    alto = farol(o, { h: 10, r: 1.45, ...F[d.id], aceso });
  }, y);
  return { x: X, y: y + alto, z: Z };
}
