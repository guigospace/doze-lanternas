// calor.js — quanto o corpo esquenta ou esfria. Perto de uma fogueira acesa ele sempre esquenta, em qualquer bioma, hora ou clima.
/** Força da melhor fogueira ao alcance: 0 = nenhuma, .4 na beira, 1 em cima dela. dist(pos) → metros. */
export function lareira(fogos, dist) {
  let k = 0; for (const f of fogos) if (f.calor > 0) { const d = dist(f.pos); if (d < f.raio) k = Math.max(k, 1 - d / f.raio * .6); } return k;
}
/** Sensação (°C) ao lado do fogo: nunca abaixo de um ambiente agradável. */
export const sensacaoCom = (s, k) => (k > 0 ? Math.max(s, 13 + 9 * k) : s);
/** Calor do corpo por segundo. s = sensação; k = lareira(); tempera = habilidade 0..1. */
export function ritmoDoCalor(s, k, tempera = 0) {
  if (k > 0) return 1 + 1.6 * k;
  return s < 13 ? -Math.min(.75, (13 - s) * .032) * (1 - tempera * .5) : s > 18 ? 2.2 : 1;
}
