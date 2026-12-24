// terreno.js — malha do relevo em blocos com faces unidas, em pedaços com corte por visão; água e serras do fundo.
import * as THREE from 'three';
import { color, mix, darken } from 'guigo-voxel-engine';
import { N, H, PASSO, NIVEL_AGUA, FUNDO, RAIO, criarRuido } from './gerar.js';
const LADO = 57;
/** Material dos blocos: cor por vértice + variação por bloquinho (25 cm) calculada no shader. */
export function materialTerreno() {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMundoT; varying vec3 vNormT;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMundoT = position; vNormT = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vMundoT; varying vec3 vNormT;
float hT(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{ vec3 q = vMundoT - vNormT * .02; float longe = clamp(1. - length(vViewPosition) / 90., 0., 1.);
  float a = hT(floor(q * 4.) + 7.), b = hT(floor(q) + 91.);
  diffuseColor.rgb *= 1. + (a - .5) * .17 * longe + (b - .5) * .10;
  if (abs(vNormT.y) < .5) { float f = hT(vec3(floor(q.y * 2.5), 3., 5.)); diffuseColor.rgb *= .84 + f * .24; } }`);
  };
  return m;
}
export function criarTerreno(d) {
  const g = new THREE.Group(), mat = materialTerreno(), { alt, regiao, gelo, B, subs } = d, ru = criarRuido(77), L = N / LADO | 0, n = Math.ceil(N / LADO);
  // paleta de cores: índice → rgb linear
  const pal = [], idx = (c) => { pal.push(color(c)); return pal.length - 1; };
  const topo = subs.map((s) => s.topo.map(idx)), lado = subs.map((s) => s.lado.map(idx)), margem = B.margem.map(idx), geloC = ['A9D8EA', 'BDE3F0'].map(idx), praca = ['6F6E7E', '797889', '656474', '83818F'].map(idx), faixaP = ['4A4A60', '43425A'].map(idx), leito = B.margem.map((c) => idx(mix(darken(c, .55), B.corAgua, .35)));
  const cor = new Uint8Array(N * N);
  for (let k = 0; k < N * N; k++) {
    const i = k % N, j = k / N | 0, x = i + .5 - H, z = j + .5 - H, r = Math.hypot(x, z), h = alt[k] * PASSO, kr = Math.min(N - 1, Math.max(0, i + Math.round((ru.h(i, j + 900) - .5) * 5))) + N * Math.min(N - 1, Math.max(0, j + Math.round((ru.h(i + 900, j) - .5) * 5))), t = topo[regiao[kr]];
    const v = ru.fbm(x, z, 9) + (ru.h(i, j) - .5) * .22; let c = t[v < .4 ? 1 : v < .56 ? 0 : v < .68 ? 2 : 3];
    if (gelo[k]) c = geloC[v < .5 ? 0 : 1]; else if (h < NIVEL_AGUA) c = leito[v < .5 ? 0 : 1]; else if (h < .5 && r < RAIO + 20 && r > 30) c = margem[v < .5 ? 0 : 1];
    if (r < 32 + (ru.h(i, j) - .5) * 5) { const an = Math.floor(r / 2.2), f = ru.h(an, Math.floor((Math.atan2(z, x) + 3.15) * an / 1.5)); c = r < 28.6 || f > .5 ? (r > 19.6 && r < 21 || r > 11.6 && r < 12.8 ? faixaP[Math.floor(f * 1.99)] : praca[Math.floor(f * 3.99)]) : c; }
    cor[k] = c;
  }
  const A = (k, di, dj) => { const i = k % N + di, j = (k / N | 0) + dj; return i < 0 || j < 0 || i >= N || j >= N ? -99 : alt[j * N + i]; };
  for (let cj = 0; cj < n; cj++) for (let ci = 0; ci < n; ci++) {
    const i0 = ci * LADO, j0 = cj * LADO, i1 = Math.min(N, i0 + LADO), j1 = Math.min(N, j0 + LADO), P = [], NM = [], C = [], I = []; if (i0 >= N || j0 >= N) continue;
    const quad = (a, b, c, e, nx, ny, nz, rgb, ao) => {
      const v = P.length / 3; P.push(...a, ...b, ...c, ...e); for (let q = 0; q < 4; q++) { NM.push(nx * 127, ny * 127, nz * 127); const s = ao ? ao[q] : 1; C.push(rgb[0] * s * 65535, rgb[1] * s * 65535, rgb[2] * s * 65535); }
      if (ao && ao[0] + ao[2] < ao[1] + ao[3]) I.push(v + 1, v + 2, v + 3, v + 1, v + 3, v); else I.push(v, v + 1, v + 2, v, v + 2, v + 3);
    };
    // topos: une células iguais sem sombra de canto
    const feito = new Uint8Array(LADO * LADO), aoDe = (k) => {
      const h = alt[k], s = (a, b) => A(k, a, b) > h ? 1 : 0, l = s(-1, 0), r = s(1, 0), t = s(0, -1), b = s(0, 1), f = (p, q, c) => 1 - (p + q + (p && q ? 1 : c)) * .13;
      const q = [f(l, t, s(-1, -1)), f(l, b, s(-1, 1)), f(r, b, s(1, 1)), f(r, t, s(1, -1))]; return q[0] + q[1] + q[2] + q[3] > 3.999 ? null : q;
    };
    for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) {
      if (feito[(j - j0) * LADO + i - i0]) continue; const k = j * N + i, h = alt[k], c = cor[k]; if (Math.hypot(i + .5 - H, j + .5 - H) > H - 1) continue; const ao = aoDe(k); let w = 1, e = 1;
      if (!ao) {
        const igual = (q, ii, jj) => alt[q] === h && cor[q] === c && !feito[(jj - j0) * LADO + ii - i0] && !aoDe(q);
        while (i + w < i1 && igual(k + w, i + w, j)) w++;
        fora: while (j + e < j1) { for (let q = 0; q < w; q++) if (!igual(k + q + e * N, i + q, j + e)) break fora; e++; }
        for (let b = 0; b < e; b++) for (let a = 0; a < w; a++) feito[(j - j0 + b) * LADO + i - i0 + a] = 1;
      }
      const x = i - H, z = j - H, y = h * PASSO; quad([x, y, z], [x, y, z + e], [x + w, y, z + e], [x + w, y, z], 0, 1, 0, pal[c], ao);
    }
    // lados: une ao longo da fileira
    for (let d4 = 0; d4 < 4; d4++) {
      const dx = [1, -1, 0, 0][d4], dz = [0, 0, 1, -1][d4], emX = dz !== 0;
      for (let a = emX ? j0 : i0; a < (emX ? j1 : i1); a++) for (let b = emX ? i0 : j0; b < (emX ? i1 : j1);) {
        const kk = (q) => emX ? a * N + q : q * N + a, k = kk(b), h = alt[k], v = A(k, dx, dz), fim = emX ? i1 : j1; if (v >= h || v === -99 || Math.hypot(k % N + .5 - H, (k / N | 0) + .5 - H) > H - 1) { b++; continue; }
        const s = regiao[k]; let w = 1; while (b + w < fim && alt[kk(b + w)] === h && A(kk(b + w), dx, dz) === v && regiao[kk(b + w)] === s && cor[kk(b + w)] === cor[k]) w++;
        const alto = h - v > 2, rgb = alto ? pal[lado[s][(h * 7 + a * 3) % 3]] : darken(mix(pal[cor[k]], pal[lado[s][0]], .22), .93), y0 = v * PASSO, y1 = h * PASSO, p = b - H, q = p + w, e = a - H + (dx + dz > 0 ? 1 : 0), ao = alto ? [1, .7, .7, 1] : [1, .84, .84, 1];
        if (d4 === 0) quad([e, y1, q], [e, y0, q], [e, y0, p], [e, y1, p], 1, 0, 0, rgb, ao); else if (d4 === 1) quad([e, y1, p], [e, y0, p], [e, y0, q], [e, y1, q], -1, 0, 0, rgb, ao);
        else if (d4 === 2) quad([p, y1, e], [p, y0, e], [q, y0, e], [q, y1, e], 0, 0, 1, rgb, ao); else quad([q, y1, e], [q, y0, e], [p, y0, e], [p, y1, e], 0, 0, -1, rgb, ao);
        b += w;
      }
    }
    if (!I.length) continue; const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(NM), 3, true)); geo.setAttribute('color', new THREE.BufferAttribute(new Uint16Array(C.map((q) => Math.min(65535, Math.max(0, q)))), 3, true)); geo.setIndex(I); geo.computeBoundingSphere();
    const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; m.castShadow = true; m.matrixAutoUpdate = false; g.add(m);
  }
  return { grupo: g, material: mat, sair() { g.children.forEach((m) => m.geometry.dispose()); mat.dispose(); } };
}
/** Um plano só, no nível fixo; ondulação em blocos e espuma na beira vêm do shader. */
export function criarAgua(d) {
  const px = new Uint8Array(N * N); for (let k = 0; k < N * N; k++) px[k] = Math.min(255, Math.max(0, (NIVEL_AGUA - d.alt[k] * PASSO) * 200));
  const tex = new THREE.DataTexture(px, N, N, THREE.RedFormat); tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true;
  const mar = d.B.agua === 'mar', geo = new THREE.PlaneGeometry(mar ? 900 : N, mar ? 900 : N).rotateX(-Math.PI / 2), u = { tempo: { value: 0 }, fundo: { value: tex }, lado: { value: N } };
  const mat = new THREE.MeshLambertMaterial({ color: '#' + d.B.corAgua, transparent: true, opacity: 1, depthWrite: false });
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vA;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvA = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vA; uniform float tempo, lado; uniform sampler2D fundo;
float hA(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{ vec2 p = floor(vA.xz * 4.) / 4.; vec2 uv = (vA.xz + lado * .5) / lado; float dentro = step(abs(uv.x - .5), .499) * step(abs(uv.y - .5), .499), f = mix(1., texture2D(fundo, uv).r * 1.275, dentro);
  float o = sin(p.x * .9 + tempo * 1.1) + sin(p.y * 1.2 - tempo * .8 + p.x * .35) + sin((p.x + p.y) * .5 + tempo * .5);
  float br = step(.965, hA(floor(vA.xz * 2.) + floor(tempo * 1.2 + hA(floor(vA.xz * 2.)) * 9.))) * step(.9, o);
  diffuseColor.rgb *= .9 + o * .05; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.95), br * .4);
  float esp = 1. - smoothstep(.03, .15 + .05 * sin(tempo * 1.3 + p.x + p.y), f); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .93, .92), esp * .4);
  diffuseColor.a = mix(.5, .9, clamp(f * 1.1, 0., 1.)); }`);
  };
  const m = new THREE.Mesh(geo, mat); m.position.y = NIVEL_AGUA; m.receiveShadow = true; m.renderOrder = 1; u.lado.value = N;
  return { malha: m, atualizar(dt) { u.tempo.value += dt; }, sair() { geo.dispose(); mat.dispose(); tex.dispose(); } };
}
/** Serras quadradas além da borda, só silhueta. */
export function criarSerras(d) {
  const P = [], C = [], ru = criarRuido(d.alt[100] + 5), c = color(d.B.aneis), bloco = (x, z, l, h, t) => { for (const [a, b, e, f] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) { const p = [[x + a * l, h, z + b * l], [x + a * l, -4, z + b * l], [x + e * l, -4, z + f * l], [x + e * l, h, z + f * l]], s = t * (a === b ? .92 : 1.05); for (const q of [0, 2, 1, 0, 3, 2]) { P.push(...p[q]); C.push(c[0] * s, c[1] * s, c[2] * s); } } };
  const mar = d.B.agua === 'mar'; for (let v = 0; v < 2; v++) { const n = 64 + v * 14, R = (mar ? 300 : 235) + v * 75; for (let k = 0; k < n; k++) { const a = k / n * 6.2832, q = ru.fbm(Math.cos(a) * 60 + v * 99, Math.sin(a) * 60, 22), h = mar ? (q - .56) * 190 : 12 + q * (54 + v * 46); if (h > 2) bloco(Math.cos(a) * R, Math.sin(a) * R, R * .053, Math.round(h / 3) * 3, 1 - v * .12); } }
  const g = new THREE.BufferGeometry(); if (!mar) for (let k = 0; k < 72; k++) { const a = k / 72 * 6.2832, b = (k + 1) / 72 * 6.2832, y = 9; for (const [t, R] of [[a, 166], [b, 166], [b, 420], [a, 166], [b, 420], [a, 420]]) { P.push(Math.cos(t) * R, y, Math.sin(t) * R); C.push(c[0], c[1], c[2]); } }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); const mat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide }), m = new THREE.Mesh(g, mat); m.renderOrder = -1;
  // mat.color = cor da neblina; a serra some um pouco nela
  mat.onBeforeCompile = (q) => { q.fragmentShader = q.fragmentShader.replace('#include <color_fragment>', 'float luzS = dot(diffuse, vec3(.3, .5, .2)); diffuseColor.rgb = mix(vColor.rgb * (luzS * 1.5 + .03), diffuse, .58);'); };
  return { malha: m, mat, sair() { g.dispose(); mat.dispose(); } };
}
