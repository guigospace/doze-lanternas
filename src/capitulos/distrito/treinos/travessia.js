// travessia.js — Têmpera: correr pelo deserto e depois pela neve, abrigando-se do sol forte e das rajadas.
import * as THREE from 'three';
import { limitar, amortecer, mistura, suave, sorteador } from '../../../core/util.js';
import { Mundo } from '../../../core/mundo.js';
import { Obra, noise, hash } from '../obra.js';
import { pinheiro, saco, vaso } from '../pecas.js';
import './travessia.css';
// Aqui u é a direita da tela (u = −x local) e z é para a frente.
const BASE = -60, FIM = 176, PASSO0 = 81, PASSO1 = 93, MEIO = 87, LB = 44, AMP = 14, VEL = 6.9, COR = (c) => new THREE.Color('#' + c);
const SOMBRA = [.22, -.95], VENTO = [.3, -1];   // para onde cai a sombra (por metro de altura) e para onde o vento sopra
/** Contorno convexo de uma lista de pontos [x, z]. */
function contorno(pts) {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), v = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), meia = (l) => { const h = []; for (const q of l) { while (h.length > 1 && v(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop(); h.push(q); } h.pop(); return h; };
  return [...meia(p), ...meia(p.reverse())];
}
/** O ponto está no contorno (anti-horário), com `folga` metros a mais? */
const dentro = (c, x, z, folga = 0) => c.every((a, i) => { const b = c[(i + 1) % c.length], n = Math.hypot(b[0] - a[0], b[1] - a[1]); return ((b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0])) / n >= -folga; });

export const travessia = {
  titulo: 'A travessia', dur: 72, armas: null,
  regra: 'Corra com `WASD` até a bandeira, sem deixar o corpo esquentar nem esfriar demais.\nQuando vier o aviso, vá para a sombra ou para trás de uma pedra.',
  regraGp: 'Corra com a alavanca até a bandeira, sem deixar o corpo esquentar nem esfriar demais.\nQuando vier o aviso, vá para a sombra ou para trás de uma pedra.',
  regraTq: 'Corra com a alavanca até a bandeira, sem deixar o corpo esquentar nem esfriar demais.\nQuando vier o aviso, vá para a sombra ou para trás de uma pedra.', tq: { andar: true },
  montar(P) {
    const s = P.est, a = P.ator, som = P.jogo.audio, r = sorteador(1 + Math.floor(Math.random() * 1e6)), lixo = [], guarda = (x) => (lixo.push(x), x), lado = () => (r() < .5 ? -1 : 1);
    const bifs = [{ z: 26, m: lado() }, { z: 118, m: lado() }];
    Object.assign(s, { u: 0, z: 0, T: 0, melhor: 0, desmaios: 0, apaga: 0, abrigos: [], fontes: [], bifs, FIM, ev: { fase: 'calma', t: 4.6, tipo: 'sol' }, abrigado: false, fonte: null, volta: { u: 0, z: 0 }, chegou: 0, sobra: 0 }); a.congelado = true;
    const campo = P.grupo([0, BASE, 0]), mundo = new Mundo(); let o = new Obra(campo, mundo, { bloco: 30 });

    // ---------- o percurso: um caminho reto e, em cada metade, um desvio longo ----------
    const bifEm = (z) => bifs.find((b) => z > b.z && z < b.z + LB), desvio = (z) => { const b = bifEm(z); return b ? suave(limitar(Math.min(z - b.z, b.z + LB - z) / 18, 0, 1)) * AMP * b.m : 0; };
    const larg = (z) => { const i = (desvio(z + .3) - desvio(z - .3)) / .6; return 3.9 * Math.sqrt(1 + i * i * .8); };
    const reto = (z) => 5 - 1.4 * limitar(Math.abs(desvio(z)) / AMP, 0, 1) - (z > PASSO0 && z < PASSO1 ? .8 : 0);
    const fora = (u, z) => { const d = desvio(z), k = Math.abs(u) - reto(z); return d ? Math.min(k, Math.abs(u - d) - larg(z)) : k; };
    const naIlha = (u, z) => { const d = desvio(z); return d !== 0 && u * d > 0 && Math.abs(u) < Math.abs(d); };
    const frio = (z) => suave(limitar((z - PASSO0) / (PASSO1 - PASSO0), 0, 1));
    const altura = (u, z) => { const d = fora(u, z); if (d <= .2) return 0; const n = noise(u, 3, z, 5, 7), e = Math.max(0, d - .2 + (noise(u, 9, z, 4, 3) - .6) * 2.4); return Math.round(Math.min(e * .72, (naIlha(u, z) ? 1.4 : 1.9 + limitar((d - 9) * .22, 0, 3)) + n * 1.1) * 2) / 2 + .35; };

    // ---------- chão em degraus ----------
    const matChao = guarda(new THREE.MeshLambertMaterial({ vertexColors: true })), AREIA = ['E3BE82', 'DDB676', 'E8C78E', 'D8AF6E'].map(COR), NEVE = ['DCE7F0', 'D2E0EC', 'E4EDF4', 'CBDAE8'].map(COR), TRILHA = [COR('BC8C4E'), COR('86A2C0')], PAREDE = [COR('CB9A5E'), COR('B4C6D8')], c = new THREE.Color();
    for (let z0 = -14; z0 < FIM + 40; z0 += 38) {
      const p = [], n = [], cc = [], idx = [], quad = (v, nx, ny, nz, k) => { const i = p.length / 3; for (const q of v) { p.push(...q); n.push(nx, ny, nz); cc.push(k.r, k.g, k.b); } idx.push(i, i + 1, i + 2, i, i + 2, i + 3); };
      for (let z = z0; z < Math.min(z0 + 38, FIM + 40); z++) for (let u = -44; u < 44; u++) {
        const uc = u + .5, zc = z + .5, h = altura(uc, zc), g = hash(u, 1, z, 5) * .7 + noise(u, 0, z, 3, 2) * .3 < frio(zc) * 1.02 ? 1 : 0, d = desvio(zc), i = (desvio(zc + .3) - desvio(zc - .3)) / .6, x0 = -u - 1, x1 = -u;
        const tr = !h && (Math.abs(uc) < 1.15 || (d && Math.abs(uc - d) < 1.15 * Math.sqrt(1 + i * i))); c.copy((g ? NEVE : AREIA)[Math.floor(hash(u, 2, z, 9) * 4)]); if (tr) c.lerp(TRILHA[g], .6 + hash(u, 4, z, 1) * .3); if (h) c.multiplyScalar(.93 + Math.min(.1, h * .03));
        quad([[x0, h, z + 1], [x1, h, z + 1], [x1, h, z], [x0, h, z]], 0, 1, 0, c);
        for (const [du, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const h2 = altura(uc + du, zc + dz); if (h2 >= h) continue; c.copy(PAREDE[g]).multiplyScalar(.95 + hash(u, 5, z, du + 2) * .1); if (dz) { const zz = dz > 0 ? z + 1 : z, [e, f] = dz > 0 ? [x0, x1] : [x1, x0]; quad([[e, h2, zz], [f, h2, zz], [f, h, zz], [e, h, zz]], 0, 0, dz, c); } else { const xx = du > 0 ? x0 : x1, [e, f] = du > 0 ? [z, z + 1] : [z + 1, z]; quad([[xx, h2, e], [xx, h2, f], [xx, h, f], [xx, h, e]], -du, 0, 0, c); } }
      }
      const g = guarda(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3)); g.setIndex(idx); const m = new THREE.Mesh(g, matChao); m.receiveShadow = true; campo.add(m);
    }

    // ---------- abrigos: a parte protegida sai da própria forma da peça ----------
    const zonas = [[], []];   // [sol, vento]: contornos desenhados no chão
    /** Abrigo em (u, z). caixas: [du, dz, largura, fundo, y0, y1, marca?]. */
    const abrigo = (tipo, u, z, caixas) => {
      const v = tipo === 'vento', x = -u, zs = caixas.map(([du, dz, w, d, y0, y1, marca = true]) => { const pts = []; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const px = x - du + i * w / 2, pz = z + dz + j * d / 2; if (v) pts.push([px, pz], [px - VENTO[0] * 2.7, pz + VENTO[1] * 2.7]); else for (const y of [y0, y1]) pts.push([px - SOMBRA[0] * y, pz + SOMBRA[1] * y]); } const k = contorno(pts); if (marca) zonas[+v].push(k); return k; });
      const k = caixas[0], alvo = v ? [u + VENTO[0] * 1.4, z - k[3] / 2 - 1.05] : [u + SOMBRA[0] * (k[4] + k[5]) / 2, z + SOMBRA[1] * (k[4] ? (k[4] + k[5]) / 2 : k[5] * .55) - (k[4] ? 0 : k[3] / 2)];
      s.abrigos.push({ tipo, u, z, zs, alvo: { u: alvo[0], z: alvo[1] }, vao: k[4] > 0 });
    };
    const camadas = (u, z, w, h, d, cores, neve) => { const n = Math.round(h / .42), k = h / n; for (let i = 0; i < n; i++) { const e = 1 - i * .05 + (r() - .5) * .1, x = -u + (r() - .5) * .16; o.cx(x, i * k - (i ? 0 : .3), z + (r() - .5) * .08, w * e, k + (i ? 0 : .3), d * e, cores[Math.floor(r() * cores.length)]); if (r() < .5) o.cx(x + (r() - .5) * w * .7, i * k, z - d * e / 2, .3 + r() * .5, k * .7, .16, cores[i % cores.length]); } if (neve) { o.cx(-u, h - .02, z, w * .84, .2, d * .84, 'F4F8FC'); o.cx(-u + .2, h + .16, z, w * .5, .14, d * .55, 'FFFFFF'); } o.col(-u, z, w, d); };
    const pecas = {
      rocha(u, z, w = 3.4) { const h = 2.3; camadas(u, z, w, h, 1.3, ['A65B35', 'B96E40', 'C98350', '9A5230']); for (const l of [-1, 1]) o.cx(-u + l * w * .56, -.1, z + .3, .7, .6 + r() * .5, .8, 'B0683C'); abrigo('sol', u, z, [[0, 0, w, 1.3, 0, h]]); },
      toldo(u, z) { const w = 4.6, d = 2.8, h = 2.7; for (const i of [-1, 1]) for (const j of [-1, 1]) { o.cx(-u + i * (w / 2 - .12), -.2, z + j * (d / 2 - .12), .15, h + .2, .15, '7A5026'); o.colC(-u + i * (w / 2 - .12), z + j * (d / 2 - .12), .08); } for (let i = 0; i < 10; i++) { const k = i % 2 ? 'F4E4C4' : 'C8432B', x = -u - w / 2 + (i + .5) * w / 10; o.cx(x, h, z, w / 10, .1, d, k); o.cx(x, h - .3 + (i % 2) * .08, z - d / 2, w / 10, .32 - (i % 2) * .08, .06, k); } saco(o, -u + 1.7, z + .8); saco(o, -u + 1.2, z + 1, 0, 'B98549'); vaso(o, -u - 1.8, z + .9); abrigo('sol', u, z, [[0, 0, w, d, h, h + .1]]); },
      arco(u, z) { for (const l of [-1, 1]) camadas(u + l * 2.6, z, 1.3, 2.8, 1.3, ['B96E40', 'A65B35', 'C98350']); o.cx(-u, 2.75, z, 7, .5, 1.5, 'BE7444'); o.cx(-u + .2, 3.2, z, 5.6, .42, 1.3, 'CC8855'); abrigo('sol', u, z, [[0, 0, 7, 1.5, 2.75, 3.4], [-2.6, 0, 1.25, 1.3, 0, 2.8, false], [2.6, 0, 1.25, 1.3, 0, 2.8, false]]); },
      pedra(u, z, w = 3.2) { camadas(u, z, w, 2, 1.3, ['6F7B88', '7E8A97', '8C98A5', '647080'], true); abrigo('vento', u, z, [[0, 0, w, 1.3, 0, 2]]); },
      muro(u, z) { const w = 4.4; for (let i = 0; i < 4; i++) for (let j = 0; j < 7; j++) { if (i === 3 && (j < 2 || j === 5)) continue; const x = -u - w / 2 + (j + .5) * w / 7; o.cx(x, i * .5 - (i ? 0 : .2), z + (r() - .5) * .06, w / 7 - .03, .48 + (i ? 0 : .2), .7, ['7D7F86', '8F9299', '6D7078'][(i + j * 2) % 3]); if (i === 3 || (i === 2 && (j < 2 || j === 5))) o.cx(x, i * .5 + .47, z, w / 7, .16, .78, 'F4F8FC'); } o.col(-u, z, w, .75); abrigo('vento', u, z, [[0, 0, w, .75, 0, 1.8]]); },
      gelo(u, z) { const w = 3; for (const [x, l, h, k] of [[-1, 1, 1.7, '8CC4E0'], [-.2, 1.1, 2.4, 'A9D8EC'], [.75, 1.2, 1.9, '7FB8DA']]) { o.cx(-u + x, -.2, z, l, h + .2, 1.1, k); o.cx(-u + x + .1, h - .01, z, l * .6, .35, .6, 'C9EAF6'); } o.col(-u, z, w, 1.1); abrigo('vento', u, z, [[0, 0, w, 1.1, 0, 2.2]]); },
    };
    const poca = (u, z) => {
      s.fontes.push({ tipo: 'agua', u, z, r: 2.1 }); const f = r() * 6, raio = (g) => 1.95 + Math.sin(g * 3 + f) * .22;
      for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) { const x = i * .42, y = j * .42, n = Math.hypot(x, y), R = raio(Math.atan2(y, x)); if (n < R) o.cx(-u + x, .0, z + y, .42, .06, .42, n > R - .45 ? '8FDDE0' : r() < .16 ? 'C6F3F0' : ['3FB0C8', '4ABBD0', '36A2BE'][Math.floor(r() * 3)], { brilho: true }); else if (n < R + .4) o.cx(-u + x, 0, z + y, .4, .1 + r() * .12, .4, ['C49A5C', 'B78B50'][Math.floor(r() * 2)]); }
      for (let i = 0; i < 9; i++) { const g = i * .7 + f, R = 2.25 + r() * .3; for (let k = 0; k < 3; k++) o.cx(-u + Math.cos(g) * R + (k - 1) * .11, 0, z + Math.sin(g) * R, .08, .3 + r() * .5, .08, ['4E8A4A', '67A646', '3E7D33'][k]); }
    };
    const chamas = [], brasa = (u, z, grande = false) => {
      s.fontes.push({ tipo: 'fogo', u, z, r: 2.7 }); const e = grande ? 1.5 : 1;
      if (grande) { for (let i = 0; i < 6; i++) { const g = i / 6 * Math.PI; o.cx(-u, .05 + (i % 3) * .1, z, 1.9, .2, .22, i % 2 ? '7A5026' : '5F3F26', { ry: g }); } for (let i = 0; i < 10; i++) { const g = i / 10 * Math.PI * 2; o.cx(-u + Math.cos(g) * 1.15, 0, z + Math.sin(g) * 1.15, .38, .3, .38, i % 2 ? '6D7078' : '8F9299'); } }
      else { for (let i = 0; i < 3; i++) { const g = i / 3 * Math.PI * 2; o.cx(-u + Math.cos(g) * .4, 0, z + Math.sin(g) * .4, .1, .75, .1, '3E434B'); } o.cx(-u, .6, z, 1.1, .14, 1.1, '4B5058'); for (const [x, y, w, d] of [[0, .52, 1.1, .12], [0, -.52, 1.1, .12], [.52, 0, .12, 1.1], [-.52, 0, .12, 1.1]]) o.cx(-u + x, .7, z + y, w, .24, d, '5E636B'); o.cx(-u, .72, z, .9, .1, .9, 'FF7A1E', { brilho: true }); }
      o.colC(-u, z, grande ? 1.2 : .6); for (let i = 0; i < 9; i++) chamas.push({ x: -u + (r() - .5) * .5 * e, z: z + (r() - .5) * .5 * e, y: grande ? .3 : .75, e, f: i / 9 });
      for (let i = 0; i < 26; i++) { const g = i / 26 * Math.PI * 2; o.cx(-u + Math.cos(g) * 2.7, .01, z + Math.sin(g) * 2.7, .3, .04, .3, 'FFA94A', { brilho: true, ry: -g }); }
    };
    // cada abrigo é uma malha à parte: fica transparente quando a pessoa passa por trás dele
    for (const k of Object.keys(pecas)) { const f = pecas[k]; pecas[k] = (...q) => { const geral = o; o = new Obra(campo, mundo, { bloco: 0 }); f(...q); o.finalizar(); s.abrigos.at(-1).malha = o.malhas[0]; lixo.push(o); o = geral; }; }
    const v = () => (r() - .5) * 1.2, [b1, b2] = bifs, l1 = (z) => desvio(b1.z + z), l2 = (z) => desvio(b2.z + z);
    pecas.rocha(-2.2 * b1.m + v(), 11); pecas.toldo(2 * b1.m + v() * .4, 20); poca(-2.6 * b1.m, 26.5);
    pecas.rocha(-.6 + v(), b1.z + 25, 2.8);                                                                                     // curto: uma sombra só, no meio
    pecas.toldo(l1(10), b1.z + 11); pecas.rocha(l1(22) - b1.m, b1.z + 24); poca(l1(28) + b1.m * 1.4, b1.z + 28); pecas.toldo(l1(34), b1.z + 36);   // longo: água e sombra
    pecas.arco(0, 77);
    pecas.pedra(-1.8 * b2.m + v(), 105); pecas.muro(1.4 * b2.m + v(), 114.5); brasa(-3 * b2.m, 118.5);
    pecas.gelo(-.4 + v(), b2.z + 25);
    pecas.pedra(l2(10), b2.z + 12); pecas.muro(l2(23) - b2.m * .6, b2.z + 25.5); brasa(l2(28) + b2.m * 1.8, b2.z + 28.5); pecas.pedra(l2(35), b2.z + 37);
    pecas.gelo(-1.6 + v(), 167.5); brasa(0, FIM, true);
    // passagem: dois paredões que mudam de rocha vermelha para rocha com neve
    for (const l of [-1, 1]) for (let i = 0; i < 6; i++) { const z = PASSO0 + 1 + i * 2.2, k = i / 5; camadas(l * (6 + r() * .5), z, 3.2, 3.2 + r() * 1.4, 2.4, k < .5 ? ['A65B35', 'B96E40'] : ['7E8A97', '6F7B88'], k > .35); }
    // bandeirolas da trilha e bandeira final
    const flamula = (u, z, k) => { o.cx(-u, -.2, z, .09, 1.7, .09, '6B4423'); o.cx(-u - .3, 1.1, z, .55, .34, .05, k); o.cx(-u - .62, 1.18, z, .16, .18, .05, k); };
    for (let z = 5; z < FIM - 6; z += 12) { const k = z < MEIO ? 'D8432B' : 'F0A63A'; flamula(1.6, z, k); if (Math.abs(desvio(z)) > 8) flamula(desvio(z) + 1.8, z, k); }
    o.cx(1.9, -.2, FIM + 1.6, .2, 6, .2, '6B4423'); for (let i = 0; i < 8; i++) o.cx(1.9 - .25 - i * .3, 4 + Math.sin(i * .9) * .1, FIM + 1.6, .31, 1.5, .07, i % 4 < 2 ? 'D8432B' : 'F0A63A');
    // placas nas bifurcações
    const placa = (b, itens) => { const u = b.m * 5.5, z = b.z + 14; o.cx(-u, -.2, z + .12, .22, 5.1, .2, '5F3F26'); itens.forEach(([txt, sub, seta], i) => {
      const cv = document.createElement('canvas'); cv.width = 512; cv.height = 176; const g = cv.getContext('2d'); g.fillStyle = i ? '#2f6f62' : '#a8432e'; g.fillRect(0, 0, 512, 176); g.strokeStyle = '#f4e4c4'; g.lineWidth = 10; g.strokeRect(8, 8, 496, 160); g.fillStyle = '#fff6e0'; g.textAlign = 'center'; g.font = '900 84px sans-serif'; g.fillText(`${seta} ${txt}`, 256, 92); g.font = '700 42px sans-serif'; g.fillText(sub, 256, 146);
      const t = guarda(new THREE.CanvasTexture(cv)); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(guarda(new THREE.PlaneGeometry(4.6, 1.58)), guarda(new THREE.MeshBasicMaterial({ map: t }))); m.position.set(-u, 4.2 - i * 1.7, z); m.rotation.y = Math.PI; campo.add(m); }); };
    placa(b1, [['CURTO', 'pouca sombra', '↑'], ['LONGO', 'água e sombra', b1.m > 0 ? '→' : '←']]); placa(b2, [['CURTO', 'pouco abrigo', '↑'], ['LONGO', 'fogo e pedras', b2.m > 0 ? '→' : '←']]);
    // enfeites fora do caminho; nada alto onde taparia a trilha
    for (let i = 0; i < 230; i++) {
      const z = -8 + r() * (FIM + 40), u = (r() - .5) * 74, d = fora(u, z); if (d < 1.6) continue; const h = altura(Math.floor(u) + .5, Math.floor(z) + .5) - .1; let livre = true; for (let k = 1; k < 11; k += 2) if (fora(u, z + k) < 1) livre = false;
      if (frio(z) > .5) { if (livre && d > 2.5) pinheiro({ __proto__: o, pilha: [1], cx: (x, y, ...q) => o.cx(x, y + h, ...q), colC() {} }, -u, z, { h: 3 + r() * 2.4, neve: true, cor: '3F6A5C' }); else o.cx(-u, h, z, .5 + r() * .6, .3 + r() * .5, .5 + r() * .4, r() < .4 ? 'A9D8EC' : '7E8A97'); }
      else if (r() < .5 && livre) { const q = 1.3 + r() * 1.2, k = r() < .5 ? '5F8F4E' : '4E7D48'; o.cx(-u, h, z, .42, q, .42, k); for (const l of [-1, 1]) { const y = q * (.35 + r() * .25); o.cx(-u + l * .4, h + y, z, .45, .26, .26, k); o.cx(-u + l * .52, h + y, z, .26, .6, .26, k); } o.cx(-u, h + q, z, .2, .14, .2, 'E0607A'); }
      else if (r() < .5) o.cx(-u, h, z, .6 + r() * .8, .3 + r() * .5, .5 + r() * .5, 'B96E40'); else for (let k = 0; k < 5; k++) o.cx(-u + (r() - .5) * .5, h, z + (r() - .5) * .5, .06, .35 + r() * .3, .06, '9A7B45', { rz: (r() - .5) * .8 });
    }
    // montanhas ao longe
    for (let i = 0; i < 34; i++) { const z = 2 + i * 6.6, l = i % 2 ? 1 : -1, w = 9 + r() * 8, u = l * (40 + r() * 10), f = z > MEIO, H = 7 + r() * 8; for (let k = 0; k < 5; k++) o.cx(-u, k * H / 5, z, w * (1 - k * (f ? .18 : .07)), H / 5, w * (1 - k * (f ? .18 : .07)), f ? (k > 2 ? 'EEF4F9' : ['7E8A97', '8C98A5'][k % 2]) : ['A65B35', 'C07A48', 'B0683C'][k % 3]); }
    for (let i = 0; i < 9; i++) { const u = -36 + i * 9, H = 10 + r() * 9; for (let k = 0; k < 5; k++) o.cx(-u, k * H / 5, FIM + 34, 11 * (1 - k * .19), H / 5, 8 * (1 - k * .19), k > 2 ? 'EEF4F9' : ['7E8A97', '8C98A5'][k % 2]); }
    o.finalizar(); const opaco = o.malhas[0].material, vidro = [opaco].flat().map((m) => { const c = guarda(m.clone()); c.transparent = true; c.opacity = .3; c.depthWrite = false; return c; });

    // ---------- marcas de proteção no chão ----------
    const marcas = zonas.map((l, v) => {
      const p = [], q = []; for (const k of l) { const mx = k.reduce((t, x) => t + x[0], 0) / k.length, mz = k.reduce((t, x) => t + x[1], 0) / k.length, dn = k.map(([x, z]) => { const n = Math.hypot(x - mx, z - mz); return [x - (x - mx) / n * .2, z - (z - mz) / n * .2]; });
        k.forEach((A, i) => { const j = (i + 1) % k.length, B = k[j]; p.push(mx, .03, mz, B[0], .03, B[1], A[0], .03, A[1]); q.push(A[0], .045, A[1], dn[i][0], .045, dn[i][1], B[0], .045, B[1], B[0], .045, B[1], dn[i][0], .045, dn[i][1], dn[j][0], .045, dn[j][1]); }); }
      return [[p, v ? '2C5C8C' : '3A2450', v ? .42 : .3], [q, 'EFFFF6', .5]].map(([pos, cor, op]) => { const g = guarda(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); const m = new THREE.Mesh(g, guarda(new THREE.MeshBasicMaterial({ color: COR(cor), transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide }))); campo.add(m); return m; });
    }), CLARA = COR('EFFFF6'), VERDE = COR('4DFFB4');

    // ---------- luz, céu e neblina (os da cena voltam ao sair) ----------
    const cena = P.cena, cam = P.jogo.camera, antes = { fog: cena.fog, bg: cena.background }, apagadas = []; cena.traverse((l) => { if (l.isLight && l.visible) { l.visible = false; apagadas.push(l); } });
    const sol = new THREE.DirectionalLight(0xffe2b0, 3), contra = new THREE.DirectionalLight(0xffffff, 1.6), hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 2), lume = new THREE.PointLight(0xff8a30, 0, 10, 1.6), toque = globalThis.matchMedia?.('(pointer: coarse)').matches; sol.castShadow = true; sol.shadow.mapSize.setScalar(toque ? 1024 : 2048); sol.shadow.bias = -.0006; sol.shadow.normalBias = .03; Object.assign(sol.shadow.camera, { left: -24, right: 24, top: 26, bottom: -20, near: 1, far: 70 }); campo.add(sol, sol.target, contra, contra.target, hemi, lume);
    const ceu = cena.background = new THREE.Color(), fog = cena.fog = new THREE.Fog(0xffffff, 40, 110), QUENTE = { ceu: COR('F3CF93'), forte: COR('FFF0B4'), hc: COR('FFE9C4'), hg: COR('C98F58'), sol: COR('FFE0A6') }, GELADO = { ceu: COR('B9CEE2'), forte: COR('D9E4EE'), hc: COR('CFE2F6'), hg: COR('8FA4BC'), sol: COR('E6EEF8') };
    const veu = P.el('trv-veu', ''), clarao = P.el('trv-sol', ''), preto = P.el('trv-preto', ''), dica = P.el('trv-dica', '');
    const ex = P.extra('<div class="trv-l"><b data-e></b><div class="trv-m" role="img" aria-label="Temperatura do corpo"><i class="f"></i><i class="q"></i><u></u><span class="f">❄️ Frio</span><span class="q">Calor ☀️</span></div><b data-r></b></div>'), hud = ex.closest('.tr'), eEst = ex.querySelector('[data-e]'), eRel = ex.querySelector('[data-r]'), med = ex.querySelector('.trv-m'), iF = med.querySelector('i.f'), iQ = med.querySelector('i.q'); hud.classList.add('trv');

    // ---------- fogo e partículas: uma chamada de desenho cada ----------
    const cubo = guarda(new THREE.BoxGeometry(1, 1, 1)), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), E = new THREE.Vector3(), nada = new THREE.Matrix4().makeScale(0, 0, 0);
    const fogo = guarda(new THREE.InstancedMesh(cubo, guarda(new THREE.MeshBasicMaterial()), chamas.length)); fogo.frustumCulled = false; chamas.forEach((_, i) => fogo.setColorAt(i, COR(['FF7A1E', 'FFC23A', 'FFF2A6'][i % 3]))); campo.add(fogo);
    const NP = toque ? 170 : 300, po = guarda(new THREE.InstancedMesh(cubo, guarda(new THREE.MeshBasicMaterial({ transparent: true, opacity: .9 })), NP)); po.frustumCulled = false; campo.add(po); const flocos = Array.from({ length: NP }, () => ({ x: P.acaso(-17, 17), y: P.acaso(0, 8), z: P.acaso(-8, 28), v: P.acaso(.7, 1.3), f: P.acaso(0, 6) })), giroV = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(-VENTO[0], -.06, VENTO[1]).normalize());
    P.aoSair = () => { cena.fog = antes.fog; cena.background = antes.bg; for (const l of apagadas) l.visible = true; sol.shadow.map?.dispose(); o.dispose(); for (const x of lixo) x.dispose(); };

    // ---------- estado do quadro ----------
    const anel = new THREE.Mesh(guarda(new THREE.RingGeometry(.42, .54, 28).rotateX(-Math.PI / 2)), guarda(new THREE.MeshBasicMaterial({ color: COR('FFF6DC'), transparent: true, opacity: .75, depthWrite: false, depthTest: false }))); anel.renderOrder = 5; campo.add(anel);   // onde a pessoa está
    /** Na tela de toque o medidor fica em cima: a vista sobe para a trilha aparecer abaixo dele. */
    const lente = () => { const tq = P.jogo.entrada.tq; return [[-s.u * .97, BASE + 7.7, s.z - 7.6], [-s.u * .97, BASE + (tq ? 2.3 : .8), s.z + (tq ? 6 : 5)]]; };
    let T = 0, forca = 0, aviso = 0, passo = 0, dicaT = 0, vx = 0, vz = 0, agacha = 0, curva = 0, chiado = 0, nEv = { sol: 0, vento: 0 }; const ditas = new Set(), pos = { x: 0, y: 0, z: 0 };
    const diz = (chave, txt, dur = 4) => { if (ditas.has(chave)) return; ditas.add(chave); dica.textContent = txt; dicaT = dur; };
    P.pose = () => { if (s.apaga > 0) return; if (agacha > .02) { P.descer(.2 * agacha); P.osso('PernaD', -55 * agacha, 0, 0, agacha); P.osso('PernaE', -30 * agacha, 0, 0, agacha); P.osso('Tronco', 26 * agacha, 0, 0, agacha); } if (curva > .02) { P.osso('Tronco', 24 * curva, 0, 0, curva * .8); P.osso('BracoD', -125 * curva, 0, 20, curva); P.osso('AntebracoD', -60 * curva, 0, 0, curva); } };
    const veste = (dt) => {
      T += dt; const f = frio(s.z), ev = s.ev, quer = ev.fase === 'forte' && s.apaga <= 0 ? 1 : 0, eSol = ev.tipo === 'sol'; forca = amortecer(forca, quer, quer ? 7 : 3, dt); aviso = amortecer(aviso, ev.fase === 'aviso' ? 1 : 0, 6, dt); const fs = eSol ? forca : 0, fv = eSol ? 0 : forca, as = eSol ? aviso * (.5 + .5 * Math.sin(T * 12)) : 0;
      ceu.lerpColors(QUENTE.ceu, GELADO.ceu, f).lerp(QUENTE.forte, fs * .8 + as * .3).lerp(GELADO.forte, fv); fog.color.copy(ceu); fog.near = mistura(46, 26, f) - fv * 14; fog.far = mistura(125, 82, f) - fv * 34;
      sol.color.lerpColors(QUENTE.sol, GELADO.sol, f); sol.intensity = mistura(2.7, 1.5, f) + fs * 2.6 + as * .9 - fv * .8; hemi.color.lerpColors(QUENTE.hc, GELADO.hc, f); hemi.groundColor.lerpColors(QUENTE.hg, GELADO.hg, f); hemi.intensity = mistura(1.75, 1.7, f) - fv * .25; contra.intensity = mistura(1.7, 1.1, f);
      anel.position.set(-s.u, .06, s.z); const cx = Math.round(-s.u), cz = Math.round(s.z) + 7; sol.target.position.set(cx, 0, cz); sol.position.set(cx + SOMBRA[0] * 34, 34, cz - SOMBRA[1] * 34); contra.target.position.set(cx, 0, cz); contra.position.set(cx + 6, 12, cz - 20);
      marcas.forEach(([fundo, borda], v) => { const k = v ? !eSol : eSol, p = k ? Math.max(aviso, forca) : 0; borda.material.color.lerpColors(CLARA, VERDE, p); borda.material.opacity = .45 + p * (.4 + .15 * Math.sin(T * 10)); fundo.material.opacity = (v ? .34 : .26) + p * .16; });
      let perto = null, dp = 1e9; for (const q of s.fontes) if (q.tipo === 'fogo') { const d = Math.hypot(q.u - s.u, q.z - s.z - 2); if (d < dp) { dp = d; perto = q; } } if (perto) { lume.position.set(-perto.u, 1.5, perto.z); lume.intensity = f * (13 + Math.sin(T * 11) * 2 + Math.sin(T * 7.3) * 2); }
      chamas.forEach((q, i) => { const k = (T * 1.1 + q.f) % 1, t = (1 - k) * .42 * q.e; M.makeRotationY(T * 2 + i).scale(E.set(t, t * 1.3, t)).setPosition(q.x * 1 + Math.sin(T * 5 + i) * .05, q.y + k * 1.15 * q.e, q.z); fogo.setMatrixAt(i, M); }); fogo.instanceMatrix.needsUpdate = true;
      // no calor, poeira que sobe; no frio, neve que cai e, na rajada, voa na direção do vento e não entra atrás das pedras
      po.material.color.lerpColors(COR0, COR1, f); const vz2 = s.abrigos.filter((q) => q.tipo === 'vento' && Math.abs(q.z - s.z - 8) < 22);
      flocos.forEach((p, i) => {
        const w = fv * 24; p.x += (-VENTO[0] * w + Math.sin(T + p.f) * .4) * dt; p.z += (VENTO[1] * w - f * .5) * dt * p.v; p.y += (f > .5 ? -(1.3 + fv) * p.v : .35 + fs * 3) * dt;
        const rx = -s.u; if (p.y < 0) p.y += 8; if (p.y > 8) p.y -= 8; if (p.x < rx - 17) p.x += 34; if (p.x > rx + 17) p.x -= 34; if (p.z < s.z - 8) p.z += 36; if (p.z > s.z + 28) p.z -= 36;
        if (f < .5 && i % 3 && fs < .3) return po.setMatrixAt(i, nada); if (fv > .3 && p.y < 2.2 && vz2.some((q) => q.zs.some((k) => dentro(k, p.x, p.z)))) return po.setMatrixAt(i, nada);
        if (Math.hypot(p.x - rx, p.y - 7.7, p.z - s.z + 7.6) < 6) return po.setMatrixAt(i, nada); const t = f > .5 ? .07 : .05; po.setMatrixAt(i, M.compose(V.set(p.x, p.y, p.z), fv > .1 ? giroV : Q, E.set(t, t, t + fv * 1.5 * p.v)));
      }); po.instanceMatrix.needsUpdate = true;
      const lim = Math.abs(s.T); iQ.style.transform = `scaleX(${limitar(s.T, 0, 1)})`; iF.style.transform = `scaleX(${limitar(-s.T, 0, 1)})`; med.classList.toggle('perigo', lim > .72); veu.style.setProperty('--c', s.T > 0 ? '#e8381f' : '#2c86ea'); veu.style.opacity = limitar((lim - .4) / .6, 0, 1) * (.8 + (lim > .72 ? Math.sin(T * 9) * .2 : 0)); clarao.style.opacity = fs * .3 + as * .1;
      preto.style.opacity = s.apaga > 0 ? limitar(Math.min((2 - s.apaga) / .7 - .4, s.apaga / .4), 0, 1) : 0; if (dicaT > 0 && (dicaT -= dt) <= 0) dica.textContent = '';
      for (const q of s.abrigos) { const tapa = Math.abs(q.u - s.u) < 3.6 && s.z > q.z + (q.vao ? -1.4 : .3) && s.z < q.z + 4.6; if (tapa !== q.tapa) { q.tapa = tapa; q.malha.material = tapa ? vidro : opaco; } } P.camera(...lente(), 9, dt);
    };
    const COR0 = COR('FFE9BC'), COR1 = COR('FFFFFF'), poe = (rot) => { P.por(-s.u, s.z, 0, BASE); if (rot !== undefined) a.rot = P.raiz.rotation.y + rot; };
    const comeca = () => { const ev = s.ev; dica.textContent = ''; ev.fase = 'aviso'; ev.t = nEv[ev.tipo]++ ? 1.6 - P.dif * .15 : 2.6; if (ev.tipo === 'sol') { P.fala('Sol forte chegando!', false, ev.t); diz('sol', 'Corra para a sombra marcada no chão.', 4.5); for (let i = 0; i < 3; i++) som.nota(620 + i * 160, .3, { f2: 900 + i * 160, onda: 'triangle', vol: .22, em: i * .32 }); } else { P.fala('Rajada chegando!', false, ev.t); diz('vento', 'Fique atrás de uma pedra, na parte marcada.', 4.5); for (let i = 0; i < 3; i++) som.nota(300 - i * 30, .34, { f2: 210, onda: 'triangle', vol: .26, em: i * .32 }); som.chiado(260, ev.t + .3, { f2: 700, q: 2, vol: .3, ataque: ev.t * .8 }); } };
    const forte = () => { const ev = s.ev; ev.fase = 'forte'; ev.t = ev.dur = 2.3 + P.dif * .5; if (ev.tipo === 'sol') { som.chiado(3200, ev.t, { f2: 5200, q: .7, vol: .13, ataque: .25 }); som.nota(1250, ev.t, { f2: 1500, vol: .035, ataque: .4 }); } else { som.chiado(520, ev.t + .3, { f2: 820, q: 1.6, vol: .5, ataque: .15 }); som.chiado(1500, ev.t, { f2: 1000, q: 3, vol: .16, ataque: .3 }); } };
    const calma = () => { s.ev.fase = 'calma'; s.ev.t = P.acaso(4.6, 5.6) - P.dif * .5; };
    const desmaia = () => { s.desmaios++; s.apaga = 2; vx = vz = 0; P.erro(s.T > 0 ? 'Calor demais!' : 'Frio demais!'); P.som('dor'); a.tocar('Death', { manter: true, vel: 1.4 }); };

    return {
      espera(dt) { poe(0); veste(dt); eEst.textContent = 'No sol'; eRel.textContent = '☀️ —'; P.placar(`${FIM} m`); },
      passo(dt, t) {
        const ev = s.ev; if (t < .1) diz('trilha', 'Siga a trilha até a bandeira.', 3.5);
        if (s.chegou) { s.chegou += dt; a.laco('Idle'); veste(dt); return s.chegou > 1.1; }
        if (s.apaga > 0) { const x = s.apaga; s.apaga -= dt; if (x > .55 && s.apaga <= .55) { s.u = s.volta.u; s.z = s.volta.z; s.T = s.z < MEIO ? .1 : -.1; a.soltar(); a.laco('Idle', 0); calma(); ev.t = 3; ev.tipo = s.z < MEIO ? 'sol' : 'vento'; poe(0); P.camera(...lente()); diz('volta', 'Você voltou ao último lugar seguro.', 3); } veste(dt); return; }
        // relógio do sol e do vento; na passagem entre as metades há trégua
        const tregua = s.z > PASSO0 && s.z < PASSO1; if (tregua) { if (ev.fase !== 'calma') calma(); ev.t = Math.max(ev.t, 2.6); ev.tipo = s.z < MEIO ? 'sol' : 'vento'; } else ev.tipo = s.z < MEIO ? 'sol' : 'vento';
        if ((ev.t -= dt) <= 0) { if (ev.fase === 'calma') comeca(); else if (ev.fase === 'aviso') forte(); else { calma(); if (s.abrigado) P.fala('Agora, corra!', true, .8); } }
        // onde estou
        const quente = s.z < MEIO, tipo = quente ? 'sol' : 'vento', ab = s.abrigos.find((q) => q.tipo === tipo && Math.abs(q.z - s.z) < 8 && q.zs.some((k) => dentro(k, -s.u, s.z, .2))); s.abrigado = !!ab; const fonte = s.fontes.find((q) => Math.hypot(q.u - s.u, q.z - s.z) < q.r) || null;
        if (fonte && fonte !== s.fonte) { if (fonte.tipo === 'agua') { P.som('agua'); P.fagulhas([-s.u, BASE + .3, s.z], 'BFF2F4', 12, 1.8); } else P.som('fogo', { vol: .6 }); } s.fonte = fonte;
        s.quieto = ab ? (s.quieto || 0) + dt : 0; if (fonte || tregua || s.quieto > .3) s.volta = { u: s.u, z: s.z };
        // temperatura: positiva é calor, negativa é frio
        const sinal = quente ? 1 : -1, exposto = ev.fase === 'forte' && !ab && !tregua; let d = (.08 + P.dif * .022) * (ab ? .5 : 1) * sinal;   // o abrigo só segura o sol forte e a rajada: o corpo continua esquentando ou esfriando, mais devagar
        if (exposto) d = (.44 + P.dif * .12) * sinal * (fonte ? .6 : 1); else if (fonte) d = -1.4 * sinal;
        if (tregua) s.T = amortecer(s.T, 0, 1.6, dt); else s.T = d * sinal < 0 && s.T * sinal > 0 ? sinal * Math.max(0, s.T * sinal + d * sinal * dt) : d * sinal < 0 ? s.T : s.T + d * dt;
        if (Math.abs(s.T) >= 1) { s.T = Math.sign(s.T); desmaia(); veste(dt); return; }
        if (exposto && (chiado -= dt) <= 0) { chiado = .5; P.som('dor', { vol: .35 }); P.tremer(.05); P.fala(quente ? 'Para a sombra!' : 'Atrás da pedra!', false, .5); }
        // correr
        const k = P.jogo.entrada.direcao(true), f = P.jogo.entrada.forca, vel = VEL * f * (exposto ? (quente ? .85 : .6) : 1) * (fonte?.tipo === 'agua' ? .8 : 1) * (Math.abs(s.T) > .75 ? .8 : 1); vx = amortecer(vx, -k.x * vel, 12, dt); vz = amortecer(vz, k.y * vel, 12, dt); const v = Math.hypot(vx, vz);
        pos.x = -s.u + vx * dt; pos.z = limitar(s.z + vz * dt, -4, FIM + 3); mundo.resolver(pos, .32, 1.6); let u = -pos.x; if (fora(u, pos.z) > 0) { const D = desvio(pos.z), q = reto(pos.z), L = larg(pos.z); u = D && Math.abs(u - D) - L < Math.abs(u) - q ? limitar(u, D - L, D + L) : limitar(u, -q, q); }
        s.u = u; s.z = pos.z; s.melhor = Math.max(s.melhor, limitar(s.z / (FIM - 2.4), 0, 1)); a.laco(v > 3.4 ? (a.tem('Correr') ? 'Correr' : 'Run') : v > .3 ? 'Walk' : 'Idle', .14, v > 3.4 ? limitar(v / 5, .7, 1.4) : 1); if (v > .4) { const alvo = Math.atan2(vx, vz), g = a.rot - P.raiz.rotation.y, df = Math.atan2(Math.sin(alvo - g), Math.cos(alvo - g)); poe(g + df * Math.min(1, dt * 12)); } else poe();
        if ((passo += v * dt) > 1.5) { passo = 0; P.som(fonte?.tipo === 'agua' ? 'agua' : 'passo', { vol: fonte?.tipo === 'agua' ? .25 : .8, tom: quente ? 1 : 1.5 }); }
        agacha = amortecer(agacha, ab && v < .5 && ev.fase !== 'calma' ? 1 : 0, 9, dt); curva = amortecer(curva, exposto ? 1 : 0, 9, dt);
        // o que falta aprender aparece na hora em que serve
        const pf = s.fontes.find((q) => q.z > s.z - 1 && q.z - s.z < 9 && Math.abs(q.u - s.u) < 8); if (pf && ev.fase === 'calma' && s.T * sinal > .22) diz(pf.tipo, pf.tipo === 'agua' ? 'Entre na água para se refrescar. Só ela baixa o calor.' : 'Chegue perto do fogo. Só ele tira o frio.', 3.5);
        if (ab && ev.fase === 'forte') diz('abrigo' + tipo, quente ? 'A sombra segura o sol, mas o calor continua subindo.' : 'A pedra segura o vento, mas o frio continua subindo.', 3.5);
        bifs.forEach((b, i) => { if (ev.fase === 'calma' && s.z > b.z - 5 && s.z < b.z + 9) diz('bif' + i, `Curto em frente, ou longo e protegido à ${b.m > 0 ? 'direita' : 'esquerda'}?`, 3); }); if (s.z > PASSO0 + 2) diz('troca', 'O calor ficou para trás. Agora vem o frio!', 3.5);
        const txt = tregua ? 'Seguro' : fonte ? (quente ? 'Na água' : 'No fogo') : ab ? (quente ? 'Na sombra' : 'Abrigado') : quente ? 'No sol' : 'No vento'; if (eEst.textContent !== txt) eEst.textContent = txt; eEst.className = exposto ? 'mau' : tregua || ab || fonte ? 'bom' : '';
        const ic = ev.tipo === 'sol' ? '☀️' : '💨', rel = tregua ? 'Trégua' : ev.fase === 'calma' ? `${ic} em ${Math.ceil(ev.t)} s` : ev.fase === 'aviso' ? `${ic} já vem!` : `${ic} ${Math.ceil(ev.t)} s`; if (eRel.textContent !== rel) eRel.textContent = rel; eRel.className = ev.fase === 'forte' ? 'mau' : ev.fase === 'aviso' ? 'avisa' : '';
        P.placar(`Faltam ${Math.max(0, Math.ceil(FIM - 2.4 - s.z))} m`); s.sobra = Math.max(0, P.dur - t);
        if (s.z >= FIM - 2.6) { s.melhor = 1; s.chegou = .01; vx = vz = 0; dica.textContent = ''; P.acerto('Você chegou!', [-s.u, BASE + 1.4, s.z], 1.2); a.tocar(a.tem('Cheer') ? 'Cheer' : 'PickUp'); }
        veste(dt);
      },
      nota: () => (s.chegou ? .8 + .2 * limitar(s.sobra / 12, 0, 1) : s.melhor * .6) - s.desmaios * .2,
    };
  },
};
