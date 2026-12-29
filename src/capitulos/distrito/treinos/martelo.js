// martelo.js — Ofício: pontos acendem na lâmina quente e o jogador bate neles antes que esfriem. Um comando só.
import * as THREE from 'three';
import { limitar, amortecer, mistura, suave } from '../../../core/util.js';
import { agarrar } from './lenha.js';
import './martelo.css';
const PI = Math.PI, N = 34, TOPO = .7, FUNDO = .8, FIM = 1.7;
/** Fases: [texto, quantos pontos por vez, golpes por ponto, rodadas, tempo de vida no nível fácil, quanto o nível alto tira]. */
const FASES = [['Bata onde brilha', 1, 1, 7, 1.9, .75], ['Em dupla: primeiro 1, depois 2', 2, 1, 5, 1.75, .6], ['Dois golpes em cada ponto', 1, 2, 5, 1.8, .6]];
const TOTAL = FASES.reduce((a, [, n, g, k]) => a + n * g * k, 0);

export const martelo = {
  titulo: 'Martele onde brilha', dur: 45, armas: null,
  regra: 'Clique nos pontos que acendem na lâmina antes que o anel feche.\nMais cedo e mais no centro vale mais. Metal frio amassa.',
  regraTq: 'Toque nos pontos que acendem na lâmina antes que o anel feche.\nMais cedo e mais no centro vale mais. Metal frio amassa.',
  regraGp: 'Mire com `L` ou `R` e bata com `Espaço` nos pontos que acendem, antes que o anel feche.\nMais cedo e mais no centro vale mais. Metal frio amassa.',
  montar(P) {
    const e = P.jogo.entrada, cam = P.jogo.camera, s = P.est; Object.assign(s, { pts: [], fase: 0, rodada: 0, soma: 0, certos: 0, erros: 0, frios: 0, perdidos: 0, seguidos: 0, pausa: .9, fim: 0, mx: innerWidth / 2, my: innerHeight / 2, total: TOTAL });
    // ——— oficina: bigorna larga sobre toras, forja acesa ao fundo, balde
    P.vox((v) => { for (const x of [-15, 15]) v.cylinder(x, 0, 0, 13, 8, (a, y, c) => (y > 11 ? 'C9A877' : (a * 3 + c) % 5 ? '6B4423' : '5A381C')); v.box(-20, 13, -6, 20, 18, 6, '3E434B'); v.box(-29, 18, -9, 29, 27, 9, (x, y, z) => (y > 25 ? ((x * 7 + z * 13) % 17 ? '8A919B' : 'A3AAB4') : y > 23 ? '6A717B' : '4F555E')); v.box(29, 21, -5, 37, 26, 5, '6A717B'); v.box(-37, 20, -7, -29, 27, 7, '6A717B'); }, { pos: [0, 0, FUNDO] });
    P.vox((v) => { v.box(-30, 0, -10, 30, 38, 10, (x, y, z) => ((x + Math.floor(y / 5) * 4 + 80) % 10 && y % 5 ? '7A4A3A' : '4A332C')); for (let x = -20; x < 20; x++) for (let y = 12; y < 29; y++) for (let z = -10; z < 0; z++) v.delete(x, y, z); v.box(-20, 12, -1, 20, 29, 0, 'B8401A', true); v.box(-20, 12, -9, 20, 17, -1, (x, y, z) => ['FF7A1E', 'FFC23A', 'D8341C'][(x * x + z * 3 + y * 5 + 99) % 3], true); v.box(-12, 38, -7, 12, 78, 8, (x, y) => ((x + Math.floor(y / 5) * 4 + 80) % 10 && y % 5 ? '6B4034' : '43302A')); }, { pos: [0, 0, 3.1] });
    P.vox((v) => { v.cylinder(0, 0, 0, 16, 9, (x, y) => (y === 3 || y === 12 ? '4F555E' : '8A5A30')); v.cylinder(0, 0, 15, 16, 8, '6FB3C4'); }, { pos: [1.35, 0, 1.5] });
    // ——— a lâmina: fatias que saem de barra bruta e viram espada
    const peca = P.grupo([0, TOPO, FUNDO]), fatias = []; for (let i = 0; i < N; i++) {
      const u = i / (N - 1), m = P.bloco(1, 1, 1, 'FF7A1E', { pai: peca }), f = P.bloco(1, 1, 1, 'FFB04A', { pai: peca, sombra: false });
      fatias.push({ u, m, f, p: 0, v: 0, d: 0, dv: 0, q: 0, bruto: Math.sin(i * 2.3) * .5 + Math.sin(i * 1.1 + 2) * .5, lado: i % 2 ? 1 : -1 });
    }
    const cabo = P.grupo([0, 0, 0], peca); P.vox((v) => { v.box(-3, -2, -9, 1, 3, 9, (x, y, z) => (Math.abs(z) > 6 ? 'F0A63A' : 'C98A2B')); v.box(1, -1, -2, 13, 2, 2, (x) => (x % 3 ? '7A2A1C' : '5A1E14')); v.box(13, -2, -3, 17, 3, 3, 'F0A63A'); }, { pai: cabo, origin: 'none' }); cabo.visible = false;
    let forma = 0, tempera = 0; const xDe = (u) => mistura(1.22, FIM, forma) * (.5 - u), QUENTE = new THREE.Color('#ff6a14'), VIVO = new THREE.Color('#ffe070'), ACO = new THREE.Color('#c3ccd6'), MARCA = new THREE.Color('#5a1c10'), cor = new THREE.Color();
    const molda = (dt) => {
      const alvo = s.certos / TOTAL; forma = amortecer(forma, alvo, 9, dt); const L = mistura(1.22, FIM, forma) / N;
      for (const g of fatias) {
        g.v = amortecer(g.v, limitar(g.p + alvo * .45, 0, 1), 16, dt); g.dv = amortecer(g.dv, g.d, 16, dt); g.q = Math.max(0, g.q - dt * 1.6);
        const ponta = g.u > .7 ? Math.pow(1 - (g.u - .7) / .3, .8) : 1, w = mistura(.13 + g.bruto * .022, mistura(.19, .165, g.u) * Math.max(.07, ponta), g.v) * (1 - g.dv * .28), h = mistura(.115 + g.bruto * .02, .045, g.v);
        const x = xDe(g.u), z = g.lado * g.dv * .022; g.m.scale.set(L * 1.01, h, w); g.m.position.set(x, h / 2, z); g.alto = h;
        const sulco = limitar((g.v - .45) * 2.4, 0, 1) * (g.u > .03 && g.u < .8 ? 1 : 0); g.f.visible = sulco > .05; g.f.scale.set(L * 1.01, .006, .045 * sulco); g.f.position.set(x, h + .002, z);
        let br = g.q; for (const p of s.pts) if (!p.morto && p.t > 0) br = Math.max(br, Math.exp(-(((p.u - g.u) / .05) ** 2)) * .9);
        cor.copy(QUENTE).lerp(VIVO, limitar(br, 0, 1)).lerp(MARCA, g.dv * .75); if (tempera) cor.lerp(ACO, tempera * (1 - g.dv * .6)); g.m.material.color.copy(cor); g.m.material.emissive.copy(cor).multiplyScalar(.6 * (1 - tempera));
        g.f.material.color.copy(cor).multiplyScalar(tempera ? .72 : 1.12); g.f.material.emissive.copy(cor).multiplyScalar(.75 * (1 - tempera));
      }
      cabo.visible = tempera > .05; cabo.position.set(xDe(0) + .02 + (1 - tempera) * .5, .025, 0);
    };
    const topo = (u) => fatias[Math.round(limitar(u, 0, 1) * (N - 1))];
    // ——— o martelo e quem bate
    const malho = P.grupo(); P.vox((v) => { v.box(-1, 5, 3, 1, 7, 25, (x, y, z) => (z > 17 ? '5A2A1C' : 'A8743E')); v.box(-3, 0, -3, 3, 12, 3, (x, y) => (y < 2 || y > 9 ? 'C3CCD6' : '7D8691')); }, { pai: malho, origin: 'none' });
    const m = { x: 0, corpo: 0, bate: 0, alvo: 0, y: .1, feito: true }, mao = new THREE.Vector3(); let golpe = null;
    P.por(0, 1.6, PI, 0); P.ator.congelado = true; const celular = () => e.tq, enquadra = () => P.camera(...(celular() ? [[0, 1.8, -.12], [0, .86, .92]] : [[0, 1.72, -.3], [0, .66, .86]])); enquadra();
    P.pose = () => {
      P.osso('Tronco', 14 + (m.bate > .08 ? 14 : 0), 0, 0); P.osso('Cabeca', -4, 0, 0); P.osso('BracoE', -34, 0, 22); P.osso('AntebracoE', -58, 0, 0); P.ator.grupo.updateMatrixWorld(true);
      malho.updateWorldMatrix(true, false); agarrar(P, 'D', mao.set(0, .15, .56).applyMatrix4(malho.matrixWorld));
    };
    const moveMalho = (dt) => {   // desce em 0,06 s, fica um instante, sobe
      const mira = xNaTela(s.mx); m.bate = Math.max(0, m.bate - dt); m.x = m.bate > 0 ? m.alvo : amortecer(m.x, limitar(mira, -.9, .9), 14, dt); m.corpo = amortecer(m.corpo, m.x * .92 - .2, 10, dt); const p = P.w(m.corpo, 0, 1.6); P.ator.pos.x = p.x; P.ator.pos.z = p.z;
      const k = m.bate > .18 ? 1 - (m.bate - .18) / .06 : m.bate > .12 ? 1 : suave(m.bate / .12), t = m.bate > 0 ? k : 0; malho.position.set(m.x + (1 - t) * .2, mistura(1.02, TOPO + m.y, t), mistura(1.12, FUNDO, t)); malho.rotation.x = (1 - t) * .8;
      if (golpe && m.bate <= .18) { const g = golpe; golpe = null; g(); }
    };
    // ——— camada da tela: pontos, mira e textos curtos
    const tela = P.el('mrt', '<div class="mrt-m"></div>'), mira = tela.firstChild, v3 = new THREE.Vector3(), R = () => Math.max(33, innerHeight * .062), por = (x, y, el) => { el.style.transform = `translate(${x}px,${y}px)`; };
    const projeta = (x, y, z) => { v3.copy(P.w(x, y, z)).project(cam); return [(v3.x + 1) / 2 * innerWidth, (1 - v3.y) / 2 * innerHeight]; };
    function xNaTela(px) { const [a] = projeta(.5, TOPO, FUNDO), [b] = projeta(-.5, TOPO, FUNDO); return .5 - (px - a) / (b - a); }
    const diz = (txt, x, y, boa = true) => { tela.querySelectorAll('.mrt-t').forEach((o) => o.remove()); const d = document.createElement('div'); d.className = 'mrt-t' + (boa ? '' : ' ma'); d.textContent = txt; d.style.left = x + 'px'; d.style.top = y - R() * 1.5 + 'px'; d.style.transform = 'translateX(-50%)'; tela.append(d); setTimeout(() => d.remove(), 720); };
    const batidas = [], ouvir = (ev) => { if (ev.pointerType === 'touch' && P.valendo && !P.jogo.pausado && !ev.target.closest?.('button, .tq-b, [data-toca], #mg-barra')) batidas.push([ev.clientX, ev.clientY]); };
    let solto = false; const andou = (ev) => { if (ev.pointerType === 'mouse' && !document.pointerLockElement) { s.mx = ev.clientX; s.my = ev.clientY; solto = true; } };
    addEventListener('pointerdown', ouvir, true); addEventListener('pointermove', andou, true); P.aoSair = () => { removeEventListener('pointerdown', ouvir, true); removeEventListener('pointermove', andou, true); };

    const amassa = (u) => { for (const g of fatias) g.d = Math.min(1, g.d + Math.exp(-(((g.u - u) / .035) ** 2)) * .8); };
    const apaga = (p) => { p.morto = true; p.el.remove(); };
    const desce = (x, y, fn) => { golpe?.(); m.alvo = x; m.y = y; m.bate = .24; golpe = fn; };
    const visados = () => s.pts.filter((p) => !p.morto && p.t > 0);
    function bater(x, y) {
      s.mx = x; s.my = y; const r = R(), perto = visados().map((p) => ({ p, d: Math.hypot(p.px - x, p.py - y) / r })).sort((a, b) => a.d - b.d)[0], bom = perto && perto.d < 1.12, xl = xNaTela(x);
      if (!bom) {
        s.erros++; s.frios++; s.seguidos = 0; const u = .5 - xl / mistura(1.22, FIM, forma), naLamina = u > -.02 && u < 1.02;
        desce(limitar(xl, -.95, .95), naLamina ? topo(u).alto : 0, () => { if (naLamina) amassa(u); P.som('bloqueio', { vol: .8, tom: .6 }); P.tremer(.03); }); diz(naLamina ? 'Metal frio' : 'Fora da lâmina', x, y, false); return;
      }
      const { p, d } = perto, antes = s.pts.find((q) => !q.morto && q.ordem < p.ordem); if (antes) { s.erros++; s.seguidos = 0; P.som('erro'); diz(`Primeiro o ${antes.ordem}`, x, y, false); return; }
      const resta = 1 - p.t / p.vida, centro = 1 - limitar((d - .4) / .7, 0, 1), cedo = limitar(resta / (.42 + P.dif * .16), 0, 1), q = .4 + .3 * centro + .3 * cedo; s.soma += q; s.certos++; s.seguidos++; p.golpes--;
      if (p.golpes > 0) { p.t = Math.max(0.001, Math.min(p.t, p.vida * .5)); p.rot(); p.pula = .18; } else apaga(p);
      const certo = s.certos; desce(xDe(p.u), topo(p.u).alto, () => {
        for (const g of fatias) { const k = Math.exp(-(((g.u - p.u) / .09) ** 2)); g.p = Math.min(1, g.p + k * .62); g.q = Math.max(g.q, k * 1.1); }
        P.som('martelo', { tom: .75 + certo * .022, vol: 1.1 }); P.som('acerto', { vol: .35, tom: 1.3 }); P.tremer(q > .9 ? .05 : .03); P.fagulhas([xDe(p.u), TOPO + .06, FUNDO], 'FFE070', q > .9 ? 16 : 9, 2.4); P.fagulhas([xDe(p.u), TOPO + .06, FUNDO], 'FF7A1E', 8, 1.6);
      }); diz(q > .92 ? 'Perfeito!' : q > .72 ? 'Bom!' : centro < .5 ? 'Na beirada' : 'Quase frio', x, y);
    }
    function acende() {
      const [, n, golpes, , v0, tira] = FASES[s.fase], vida = v0 - tira * P.dif; s.pts = s.pts.filter((p) => !p.morto); const us = [];
      for (let i = 0; i < n; i++) {
        let u = .5; for (let k = 0; k < 40; k++) { u = P.acaso(.07, .9); const falta = topo(u).p; if ([...us, s.ultimo ?? -1].every((x) => Math.abs(x - u) > (n > 1 ? .26 : .18)) && (k > 25 || falta < .5)) break; } us.push(u);
        const el = document.createElement('div'); el.className = 'mrt-p'; el.innerHTML = '<i></i><u></u><b></b>'; tela.insertBefore(el, mira);
        const p = { u, t: 0.001, vida: vida + i * .75, golpes, ordem: n > 1 ? i + 1 : 1, el, pula: 0, px: -999, py: 0 }; p.rot = () => { el.lastChild.textContent = n > 1 ? p.ordem : golpes > 1 ? '×' + p.golpes : ''; }; p.rot(); s.pts.push(p);
      }
      s.ultimo = us.at(-1); P.som('tique', { tom: .7, vol: 2 });
    }
    const pinta = (dt) => {
      cam.updateMatrixWorld(); const r = R(), vivos = visados(); for (const p of vivos) {
        const g = topo(p.u); [p.px, p.py] = projeta(xDe(p.u), TOPO + g.alto, FUNDO); const k = 1 - p.t / p.vida; p.pula = Math.max(0, p.pula - dt); p.el.style.setProperty('--r', r + 'px'); por(p.px, p.py, p.el); p.el.firstChild.style.transform = `translate(-50%,-50%) scale(${Math.min(1, p.t * 9) * (1 + p.pula)})`; p.el.children[1].style.transform = `translate(-50%,-50%) scale(${1 + k * 1.25})`;
        p.el.classList.toggle('espera', vivos.some((q) => q.ordem < p.ordem)); p.el.classList.toggle('acaba', k < .3); }
      mira.style.transform = `translate(${s.mx}px,${s.my}px)`;
    };
    const aponta = (dt) => {
      const a = e.gp ? e.alavanca : null; if (e.gp || document.pointerLockElement) { s.mx += P.mouse.dx; s.my += P.mouse.dy; } else if (!solto) { s.mx += P.mouse.dx; s.my += P.mouse.dy; }
      if (e.gp) { const v = innerHeight * 1.25; if (a) { s.mx += a.x * a.m * v * dt; s.my += a.y * a.m * v * dt; } const q = visados().filter((p) => p.px > 0).sort((b, c) => b.ordem - c.ordem)[0]; if (q) { const d = Math.hypot(q.px - s.mx, q.py - s.my), r = R(); if (d < r * 2.6 && d > 3) { const k = 1 - Math.exp(-(a ? 5 : 9) * dt); s.mx += (q.px - s.mx) * k; s.my += (q.py - s.my) * k; } } }
      s.mx = limitar(s.mx, 8, innerWidth - 8); s.my = limitar(s.my, 8, innerHeight - 8);
    };
    const comum = (dt) => { enquadra(); aponta(dt); molda(dt); pinta(dt); moveMalho(dt); if (Math.random() < dt * 5) P.fagulhas([P.acaso(-.4, .4), .5, 2.8], 'FF7A1E', 1, 1); }; molda(1);
    return {
      espera: comum,
      passo(dt) {
        for (const [x, y] of batidas.splice(0)) bater(x, y); if ((P.aperta('Mouse0') || P.aperta('Space')) && !e.tq && !s.fim) bater(s.mx, s.my);
        for (const p of visados()) { if (p.ordem === 1 || !s.pts.some((q) => !q.morto && q.ordem < p.ordem)) p.t += dt; else p.t += dt * .5; if (p.t >= p.vida) { s.perdidos++; s.erros++; s.seguidos = 0; diz('Esfriou', p.px, p.py, false); P.som('erro'); amassa(p.u); apaga(p); } }
        if (s.fim) { s.fim += dt; tempera = suave(limitar((s.fim - .5) / .7, 0, 1)); if (s.fim > .5 && !s.chiou) { s.chiou = true; P.som('agua'); P.som('fogo', { vol: .6 }); P.fagulhas([.3, TOPO + .1, FUNDO], 'E9F2F6', 14, 1.4); P.fagulhas([-.3, TOPO + .1, FUNDO], 'E9F2F6', 14, 1.4); } }
        else if (!visados().length && (s.pausa -= dt) <= 0) {
          const f = FASES[s.fase]; if (s.rodada === 0 && !s.avisou) { s.avisou = true; s.pausa = s.fase ? 1.25 : .7; P.fala(f[0], true, s.fase ? 1.5 : 1.1); if (s.fase) P.som('sino', { vol: .3, tom: 2 }); }
          else if (s.rodada < f[3]) { acende(); s.rodada++; s.pausa = .42 - P.dif * .14; } else { s.fase++; s.rodada = 0; s.avisou = false; s.pausa = 0; if (s.fase >= FASES.length) { s.fase = FASES.length - 1; s.fim = .001; } }
        }
        comum(dt); P.placar(`${s.certos}/${TOTAL}`); return s.fim > 2.3;
      },
      nota: () => s.soma / TOTAL - s.erros * .035,
    };
  },
};
