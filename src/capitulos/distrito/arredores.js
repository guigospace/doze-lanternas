// arredores.js — o que há além do distrito: relevo até o horizonte, mata ou casario distante e o céu. Só cenário: sem colisão nem sombra.
import * as THREE from 'three';
import { color, hash, mix, materials } from 'guigo-voxel-engine';
import { ceuAberto } from '../../core/ceu-aberto.js';
import { novo, malhaDe, noise } from './obra.js';
import { LEVE } from '../../core/cenario.js';
const sm = (v, a, b) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, borda = (x, z) => Math.max(Math.abs(x), Math.abs(z)), n2 = (x, z, e, s) => noise(x + 900, 0, z + 900, e, s);
const FIM = 444, MEIO = 204;
/**
 * Por distrito. alto: cor do céu no alto; nuvens: 0–1; tipo: colinas | serra | mesa | ilhas; h: altura do relevo distante (m); neblina: [perto, longe];
 * verde: [forma, copa, copa 2, quantos]; onde(x, z): onde o relevo sobe; pico: [altura, cor] do topo das serras.
 */
const LUGARES = {
  1: { alto: 0x5a9ccc, nuvens: .16, tipo: 'mesa', h: 46, neblina: [60, 430], verde: ['palmeira', '5E8F4A', '6F9A4E', 70], pico: [30, 'C8803F'] },
  2: { alto: 0x64798c, nuvens: .55, tipo: 'serra', h: 62, neblina: [45, 360], verde: ['pinheiro', '3F4C40', '4C5646', 260], onde: (x, z) => (x < 0 ? 1 : sm(borda(x, z), 230, 330)) },
  3: { alto: 0x3f7cc4, nuvens: .34, tipo: 'serra', h: 120, neblina: [70, 440], verde: ['pinheiro', '3E6450', '4C745A', 320], pico: [24, 'F2F5FA'] },
  4: { alto: 0x2f8fd0, nuvens: .32, tipo: 'ilhas', h: 54, neblina: [70, 440], verde: ['palmeira', '4E9A54', '66AC5C', 120] },
  5: { alto: 0x7d74b4, nuvens: .42, tipo: 'colinas', h: 46, neblina: [45, 340], verde: ['casa', 'D3C3BC', '5E4A72', 420] },
  6: { alto: 0x7f9484, nuvens: .5, tipo: 'colinas', h: 14, neblina: [12, 118], verde: ['redonda', '4E5E38', '5C6A3E', 420] },
  7: { alto: 0x5fa6d6, nuvens: .36, tipo: 'colinas', h: 52, neblina: [60, 420], verde: ['redonda', '5E9A4C', 'D79AB4', 380] },
  8: { alto: 0x6f9ed2, nuvens: .28, tipo: 'mesa', h: 44, neblina: [60, 400], verde: ['redonda', '7C9A54', '8FA45C', 150], pico: [44, 'E0B08A'] },
  9: { alto: 0x5f9fd4, nuvens: .34, tipo: 'colinas', h: 40, neblina: [60, 420], verde: ['redonda', '6E9444', '86A44C', 260] },
  10: { alto: 0x5a9ad2, nuvens: .38, tipo: 'serra', h: 58, neblina: [70, 440], verde: ['acacia', '7F8F42', '8F9A48', 130] },
  11: { alto: 0x6d9fd0, nuvens: .42, tipo: 'serra', h: 104, neblina: [40, 380], verde: ['pinheiro', '4E7468', 'E4EEF5', 340], pico: [0, 'F4F8FC'] },
};
/** Altura do relevo que se soma ao terreno do distrito, em função da distância. */
function relevo(L, de) {
  return (x, z) => {
    const d = borda(x, z), s = L.onde?.(x, z) ?? 1; if (d < de || s <= 0) return 0; const q = n2(x, z, 62, 11) * .68 + n2(x, z, 23, 12) * .32;
    if (L.tipo === 'ilhas') return Math.max(0, q - .52) / .3 * L.h * sm(d, de + 20, de + 130);
    const sobe = sm(d, de - 4, de + 170) * s; if (L.tipo === 'mesa') return (sm(q, .5, .56) * .6 + sm(q, .62, .66) * .4) * L.h * sobe + q * 6 * sobe;
    if (L.tipo === 'serra') return (1 - Math.abs(q - .5) * 3.4 > 0 ? (1 - Math.abs(q - .5) * 3.4) * .75 + q * .25 : q * .25) * L.h * sobe * (.55 + .45 * sm(d, de + 60, de + 240));
    return q * L.h * sobe;
  };
}
/** Árvore, casa… em poucas caixas: [x, y, z, largura, altura, fundo, cor]. */
const FORMAS = {
  pinheiro: (a, b) => [[0, 0, 0, .7, 1.6, .7, '4E3A2A'], [0, 1.4, 0, 4.2, 1.7, 4.2, a], [0, 3.1, 0, 3.2, 1.7, 3.2, b], [0, 4.8, 0, 2.2, 1.7, 2.2, a], [0, 6.5, 0, 1.1, 1.6, 1.1, b]],
  redonda: (a, b) => { const c = mix(a, 'FFFFFF', .12), d = mix(a, '1E2A1E', .22); return [[0, 0, 0, .7, 2.8, .7, '5F3F26'], [0, 2.2, 0, 3.2, .8, 3, d], [0, 2.8, 0, 4.6, 1.2, 3.4, a], [0, 2.8, 0, 3.4, 1.2, 4.6, d], [0, 4, 0, 3.8, 1, 3.4, c], [.2, 4.9, -.1, 2.4, .9, 2.2, a], [-1.7, 3.4, 1.2, 1.6, 1.5, 1.6, b], [1.7, 3.8, 1, 1.5, 1.3, 1.5, b], [1.1, 3, -1.6, 1.7, 1.5, 1.5, a]]; },
  palmeira: (a, b) => [[0, 0, 0, .5, 3, .5, '9A6E42'], [.3, 2.9, 0, .5, 3, .5, '8A6038'], [.3, 5.8, 0, 5, .4, 1, a], [.3, 5.7, 0, 1, .4, 5, b], [.3, 6.1, 0, 2, .5, 2, a], [2.6, 5.1, 0, 1, .8, .8, b], [-2, 5.1, 0, 1, .8, .8, a]],
  acacia: (a, b) => [[0, 0, 0, .6, 3.2, .6, '6A4A2E'], [.7, 2.8, 0, .5, 1.4, .5, '6A4A2E'], [0, 4, 0, 6.4, .9, 5.4, a], [.6, 4.9, .2, 4, .7, 3.4, b]],
  casa: (a, b) => [[0, 0, 0, 7, 7, 6, a], [0, 7, 0, 7.8, 1.2, 5, b], [0, 8.2, 0, 7.8, 1.2, 3.2, b], [0, 9.4, 0, 7.8, 1, 1.4, b], [2.2, 8, .6, .9, 3, .9, '6E5550'], [-1.8, 4, 3, 1, 1.3, .1, 'FFE0A0'], [1.6, 4, 3, 1, 1.3, .1, '7E8AA8'], [-1.8, 1.4, 3, 1, 1.3, .1, '7E8AA8'], [1.6, 1, 3, 1.2, 2.2, .1, '4A2F2A']],
};
function forma(l) {
  const b = novo(); for (const [x, y, z, w, h, d, cor] of l) { const c = color(cor), H = [w / 2, h / 2, d / 2], o = [x, y + h / 2, z];
    for (const [ax, s] of [[0, 1], [0, -1], [1, 1], [2, 1], [2, -1]]) { const u = (ax + 1) % 3, v = (ax + 2) % 3, i = b.P.length / 3, n = [0, 0, 0]; n[ax] = s; for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const k = [...o]; k[ax] += s * H[ax]; k[u] += p * H[u]; k[v] += q * H[v]; b.P.push(...k); b.N.push(...n); b.C.push(c[0], c[1], c[2]); } if (s > 0) b.I.push(i, i + 1, i + 2, i, i + 2, i + 3); else b.I.push(i, i + 2, i + 1, i, i + 3, i + 2); } }
  return malhaDe([b, novo()], .1, false).geometry;
}
/**
 * Relevo distante. f(x, z): altura do terreno do distrito; cor/lado como em terreno(); agua: nível ou null; de: onde começa (m a partir do centro).
 * Devolve um grupo em quatro partes, para a que ficar atrás da câmera não ser desenhada.
 */
function paisagem(grupo, L, { f, cor, lado, agua = null, de = 80, verde = 1, dentro = 62 }) {
  const R = relevo(L, de), H = (x, z) => Math.round((f(x, z) + R(x, z)) * 2) / 2, partes = Array.from({ length: 4 }, novo), pe = (agua ?? -1e3) - 3, sobe = R;
  /** Centro da célula que cobre o ponto: 6 m perto, 12 m longe. */
  const cel = (x, z) => { const c = borda(x, z) < MEIO ? 6 : 12; return [(Math.floor(x / c) + .5) * c, (Math.floor(z / c) + .5) * c]; }, alt = (x, z) => H(...cel(x, z));
  const quad = (b, p, n, k) => { const i = b.P.length / 3; for (const q of p) { b.P.push(q[0], q[1], q[2]); b.N.push(n[0], n[1], n[2]); b.C.push(k[0], k[1], k[2]); } b.I.push(i, i + 1, i + 2, i, i + 2, i + 3); };
  for (const [c, a0, a1] of [[6, Math.floor(de / 6) * 6, MEIO], [12, MEIO, FIM]]) for (let x = -a1; x < a1; x += c) for (let z = -a1; z < a1; z += c) {
    const cx = x + c / 2, cz = z + c / 2, d = borda(cx, cz); if (d < a0) continue; const h = H(cx, cz); if (h < pe) { if (agua !== null) continue; } const b = partes[(cx > 0 ? 1 : 0) + (cz > 0 ? 2 : 0)], x1 = x + c, z1 = z + c, r = sobe(cx, cz);
    let k = cor(cx, cz, h - r * .8); if (L.pico && r > L.pico[0] + (hash(cx, cz) - .5) * 9) k = L.pico[1]; quad(b, [[x, h, z1], [x1, h, z1], [x1, h, z], [x, h, z]], [0, 1, 0], color(k));
    for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const X = cx + i * c * .75, Z = cz + j * c * .75, borda0 = borda(X, Z) < a0 && c === 6; let h2 = borda0 ? h - 9 : alt(X, Z); if (h2 >= h) continue; if (agua !== null) h2 = Math.max(h2, pe); const l = color(lado(cx, cz, h));
      for (let y1 = h; y1 > h2 + .01;) { const y0 = Math.max(h2, y1 - 6), q = 1 - .16 * hash(Math.round(y1), cx, cz, 3), t = [l[0] * q, l[1] * q, l[2] * q];
        if (i === 1) quad(b, [[x1, y0, z1], [x1, y0, z], [x1, y1, z], [x1, y1, z1]], [1, 0, 0], t); else if (i) quad(b, [[x, y0, z], [x, y0, z1], [x, y1, z1], [x, y1, z]], [-1, 0, 0], t); else if (j === 1) quad(b, [[x, y0, z1], [x1, y0, z1], [x1, y1, z1], [x, y1, z1]], [0, 0, 1], t); else quad(b, [[x1, y0, z], [x, y0, z], [x, y1, z], [x1, y1, z]], [0, 0, -1], t); y1 = y0; }
    }
  }
  for (const b of partes) if (b.P.length) grupo.add(malhaDe([b, novo()], .125, false));
  // mata ou casario
  const [tipo, a, b, n] = L.verde, total = Math.round(n * verde * (LEVE ? .5 : 1)), casa = tipo === 'casa', M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), g = forma(FORMAS[tipo](a, b)), tom = new THREE.Color(), im = new THREE.InstancedMesh(g, materials(.1)[0], total); let k = 0, s = 977; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const chao = (x, z) => (borda(x, z) < Math.floor(de / 6) * 6 ? Math.round(f((Math.floor(x / 2) + .5) * 2, (Math.floor(z / 2) + .5) * 2) * 2) / 2 : alt(x, z));
  for (let t = 0; t < total * 14 && k < total; t++) {
    const raio = dentro + r() ** 1.5 * (260 - dentro), an = r() * 6.2832, q = 1 / Math.max(Math.abs(Math.cos(an)), Math.abs(Math.sin(an))); let x = Math.cos(an) * q * raio, z = Math.sin(an) * q * raio; if (casa) { x = Math.round(x / 9) * 9; z = Math.round(z / 11) * 11; if (hash(x, z, 9) > .75) continue; }
    const y = chao(x, z); if ((agua !== null && y < agua + .4) || n2(x, z, 30, 21) < (casa ? .3 : .42)) continue; if (Math.max(Math.abs(chao(x + 3, z) - y), Math.abs(chao(x, z + 3) - y)) > (casa ? 3 : 5) || (L.pico?.[0] && sobe(x, z) > L.pico[0])) continue;
    const e = casa ? .9 + r() * .5 : .8 + r() * .9; M.compose(new THREE.Vector3(x, y - (casa ? 1 : .3), z), Q.setFromAxisAngle(Y, casa ? Math.round(r() * 4) * 1.5708 : r() * 6.28), new THREE.Vector3(e, e * (.85 + r() * .4), e)); im.setMatrixAt(k, M); im.setColorAt(k, tom.setScalar(.82 + r() * .3)); k++;
  }
  im.count = k; im.computeBoundingSphere(); im.castShadow = false; im.receiveShadow = false; grupo.add(im); grupo.userData.mato = im;
}
/** Liga céu e arredores à cena do distrito `d`. op: { f, cor, lado, agua, de, dentro, verde, onde, neblina, ceu }. Na caverna não há o que ligar. */
export function arredores(cena, d, luz, op) {
  if (!LUGARES[d.id]) return null; const L = { ...LUGARES[d.id], ...(op.onde ? { onde: op.onde } : {}), ...(op.neblina ? { neblina: op.neblina } : {}) }, g = new THREE.Group(); g.name = 'arredores'; paisagem(g, L, op); g.add(ceuAberto(cena, { alto: L.alto, luz, nuvens: L.nuvens, ...op.ceu }));
  if (cena.fog) { cena.fog.near = L.neblina[0]; cena.fog.far = L.neblina[1]; } cena.add(g); cena.userData.arredores = g;
  return { g, dispose() { cena.remove(g); g.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); if (o.name === 'ceu') o.material.dispose(); if (o.isInstancedMesh) o.dispose(); } }); } };
}
/** Esconde o que há em volta enquanto um minijogo usa o próprio lugar; devolve a função que mostra de novo. */
export const semArredores = (cena) => { const g = cena.userData.arredores; if (!g) return () => {}; const v = g.visible; g.visible = false; return () => { g.visible = v; }; };
