// comum.js — o que todo cenário usa. Contrato de um cenário (export default):
// { abertura:{titulo,texto}, ceu:{…iluminar}, tarde:{cor,fundo,direcao} (fim do treino), mundo:{altura,agua,queda}, terreno:{cor,lado}, agua?:{cor,opacidade},
//   nascer:{x,z,rot}, praca:{x,z,rot,y?} (palanque olhando para +Z local; 12 m livres à frente), sino:{x,z,rot}, palanque?:cor,
//   postos:[{hab,x,z,rot,y?,nome,texto,fazer(o)}] (o jogador fica no ponto; a bancada é desenhada em +Z local), moradores, bichos, descobertas:[{x,z,y?,texto,achado,dica,hab?}],
//   construir(o, ctx), ar(cena)→[Particulas], arauto: 'fala', adeus:{nome,cfg,falas,objeto} }
export * from '../pecas.js';
export { CLIMAS, Particulas } from '../obra.js';
export { mix, darken, hash, noise } from 'guigo-voxel-engine';
import { noise } from 'guigo-voxel-engine';
export const sm = (v, a, b) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export const n2 = (x, z, e = 6, s = 1) => noise(x + 500, 0, z + 500, e, s);
export const borda = (x, z) => Math.max(Math.abs(x), Math.abs(z));
export const colina = (x, z, cx, cz, r, h) => h * (1 - sm(Math.hypot(x - cx, z - cz), 0, r));
export const PI = Math.PI;
/** Aplaina retângulos do terreno (praça, postos): lista de [x, z, meia largura, meio fundo?, altura?]. */
export const plano = (f, lista) => (x, z) => { for (const [a, b, w, d = w, h] of lista) if (Math.abs(x - a) < w && Math.abs(z - b) < d) return h ?? Math.round(f(a, b) * 8) / 8; return f(x, z); };
/** Espalha n pontos com semente fixa, chamando fn(x, z, r) onde aceita(x, z) for verdade. */
export function espalhar(n, aceita, fn, { raio = 22, sem = 1 } = {}) { let s = sem * 7919; const r = () => { s = (s * 16807 + 11) % 2147483647; return s / 2147483647; }; for (let i = 0, t = 0; i < n && t < n * 12; t++) { const x = (r() * 2 - 1) * raio, z = (r() * 2 - 1) * raio; if (aceita(x, z)) { fn(x, z, r, i); i++; } } }
export const longe = (pts, d) => (x, z) => pts.every((p) => Math.hypot(p.x - x, p.z - z) > d);
