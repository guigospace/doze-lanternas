// saberes.js — têmpera (entre brasa e gelo), forrageio (regras da colheita), medicina (ordem e sutura), armadilhas (tensão e gatilho), ofício (forja).
import * as THREE from 'three';
import { limitar, amortecer } from '../../../core/util.js';
const PI = Math.PI;

export const tempera = {
  titulo: 'Entre a brasa e o gelo', dur: 27, armas: null,
  regra: 'Mantenha o marcador na faixa verde: o mouse (ou `A` `D`) leva para o gelo, à esquerda, ou para a brasa, à direita.\nO calor demora a mudar, então corrija cedo. Quando aparecer AGORA, aperte `Espaço` na hora.',
  regraTq: 'Mantenha o marcador na faixa verde: arraste para a esquerda (gelo) ou para a direita (brasa).\nO calor demora a mudar, então corrija cedo. Quando aparecer AGORA, toque em Agora na hora.', tq: { olhar: true, botoes: [['Space', 'Agora', 'g']] },
  regraGp: "Mantenha o marcador na faixa verde: `WASD` leva para o gelo, à esquerda, ou para a brasa, à direita.\nO calor demora a mudar, então corrija cedo. Quando aparecer AGORA, aperte `Espaço` na hora.",
  montar(P) {
    P.por(0, .2, PI); P.camera([0, 1.75, -3], [0, .85, .4]); const s = P.est; Object.assign(s, { corpo: 0, lado: 0, bom: 0, tot: 0, raj: 0, ruim: 0, arr: null, arrOk: 0, arrN: 0 });
    // esquerda da tela (+x) = gelo; direita (−x) = brasa. corpo −1 gelado … +1 queimando
    P.vox((v) => { v.box(-12, 0, -10, 12, 34, 10, (x, y, z) => ((x + y * 2 + z) % 9 ? (y > 28 ? 'F2F7FA' : 'A9CDE2') : '8FB8D4')); }, { pos: [1.15, 0, .3] });
    P.vox((v) => { v.cylinder(0, 0, 0, 12, 9, '5E636B'); v.cylinder(0, 0, 12, 20, 14, (x, y) => (y === 19 ? '7D8691' : '4A4F57')); for (let i = 0; i < 60; i++) v.box(((i * 7) % 20) - 10, 19, ((i * 11) % 18) - 9, ((i * 7) % 20) - 7, 21 + (i % 3), ((i * 11) % 18) - 6, ['FF7A1E', 'FFC23A', 'D8341C'][i % 3], true); }, { pos: [-1.15, 0, .3] });
    P.vox((v) => v.box(-12, 0, -8, 12, 3, 8, 'B8405E'), { pos: [0, 0, .2] });
    const ex = P.extra('<div class="med" style="background:linear-gradient(90deg,#8fb8d4,#24304a 35%,#24304a 65%,#d8432b)"><div class="z"></div><div class="a"></div><label>Corpo</label></div><div class="linha"><span class="arr">Respire</span></div>'), z = ex.querySelector('.z'), ag = ex.querySelector('.a'), ar = ex.querySelector('.arr'); let pr = 1, pa = 3.5, T = 0, sopro = 0;
    P.pose = () => { const tr = Math.abs(s.corpo) > s.larg ? Math.sin(T * 60) * 3 : 0; P.descer(.42); P.osso('PernaD', -88, 0, -16); P.osso('PernaE', -88, 0, 16); P.osso('Tronco', 6 + tr, 0, s.lado * 24); P.osso('BracoD', -20 - Math.max(0, -s.lado) * 20, 0, -28 - Math.max(0, -s.lado) * 40); P.osso('BracoE', -20 - Math.max(0, s.lado) * 20, 0, 28 + Math.max(0, s.lado) * 40); P.osso('AntebracoD', -20, 0, 0); P.osso('AntebracoE', -20, 0, 0); };
    s.larg = .34 - P.dif * .13; s.zona = 0;
    return {
      passo(dt, t) {
        T += dt; const k = (P.segura('KeyD') ? 1 : 0) - (P.segura('KeyA') ? 1 : 0); s.lado = limitar(s.lado + P.mouse.dx * .0045 + k * 2.4 * dt, -1, 1); if (!k) s.lado *= Math.exp(-.25 * dt);
        if ((pr -= dt) <= 0) { pr = P.acaso(2, 3.3) - P.dif * .5; s.alvoRaj = (s.alvoRaj > 0 ? -1 : 1) * P.acaso(.5, .85) * (1 + P.dif * .25); P.som(s.alvoRaj < 0 ? 'vento' : 'fogo', { vol: .9 }); P.fala(s.alvoRaj < 0 ? 'Vento gelado' : 'Bafo da brasa', null, .7); }
        s.raj = amortecer(s.raj, s.alvoRaj || 0, 2, dt); s.corpo = limitar(s.corpo + (s.lado * 1.25 + s.raj) * dt, -1, 1); s.zona = Math.sin(t * .5) * .3;
        if ((sopro -= dt) <= 0) { sopro = .1; const l = s.raj < 0 ? 1 : -1; P.fagulhas([l * 1, P.acaso(.8, 1.4), .2], l > 0 ? 'F2F7FA' : 'FF7A1E', 1, 1.3); }
        const dentro = Math.abs(s.corpo - s.zona) < s.larg; s.tot += dt; if (dentro) s.bom += dt; else if (!s.fora) P.som('dor', { vol: .4 }); s.fora = !dentro;
        if ((pa -= dt) <= 0 && !s.arr) { s.arr = { t: 0, em: .95 - P.dif * .25 }; s.arrN++; P.som('tique', { tom: .5, vol: 2 }); }
        if (s.arr) { s.arr.t += dt; const d = s.arr.t - s.arr.em, j = .17 - P.dif * .04; ar.textContent = d < -j ? 'Arrepio…' : 'AGORA'; ar.className = 'arr ' + (d < -j ? '' : 'boa'); const ap = P.aperta('Space');
          if (ap || d > j) { const ok = ap && Math.abs(d) <= j; if (ok) { s.arrOk++; P.acerto('Firme!', [0, 1, 0]); } else { P.erro('Tremeu'); s.corpo = limitar(s.corpo + (Math.random() < .5 ? -.5 : .5), -1, 1); } s.arr = null; pa = P.acaso(2.6, 4); ar.textContent = 'Respire'; ar.className = 'arr'; } } else P.aperta('Space');
        z.style.left = (50 + (s.zona - s.larg) * 50) + '%'; z.style.width = s.larg * 100 + '%'; ag.style.left = 50 + s.corpo * 50 + '%'; ag.style.background = dentro ? '' : 'var(--brasa)'; P.placar(`${Math.round(s.bom / s.tot * 100)}%`);
      },
      nota: () => { const b = s.bom / Math.max(1, s.tot); return limitar((b - .2) / .65, 0, 1) * .7 + (s.arrN ? s.arrOk / s.arrN : 0) * .3; },
    };
  },
};

const CORES = { ambar: ['âmbar', 'F0A63A', 'FFD98A'], roxo: ['roxo', '7A4FA0', 'CBB9E8'], branco: ['pálido', 'E9E4D4', 'BDB49A'] }, FORMAS = { cone: 'pontudo', chato: 'chato', bola: 'redondo' };
export const forrageio = {
  titulo: 'A banca de cogumelos', dur: 35, armas: null,
  regra: 'Colha só os cogumelos que a regra da rodada pede e evite os que ela proíbe. A regra muda a cada rodada.\n`A` `D` escolhem e `E` colhe, mas colher um venenoso tira ponto e deixa você sem agir por um instante.',
  regraTq: 'Colha só os cogumelos que a regra da rodada pede e evite os que ela proíbe. A regra muda a cada rodada.\n◀ e ▶ escolhem e Colher colhe, mas colher um venenoso tira ponto e deixa você sem agir por um instante.', tq: { botoes: [['KeyA', '◀', 'e'], ['KeyD', '▶', 'e'], ['KeyE', 'Colher', 'g']] },
  montar(P) {
    P.por(0, 1.85, PI); P.camera([0, 1.95, -.95], [0, .82, 1.3]); const s = P.est; Object.assign(s, { itens: [], sel: 2, bons: 0, certos: 0, maus: 0, rodada: 0, tonto: 0, espera: 0 }); const RODADAS = 5;
    P.vox((v) => { v.box(-60, 26, 0, 60, 30, 26, (x, y, z) => (Math.floor(z / 6) % 2 ? 'A8743E' : 'B98549')); for (const x of [-58, 54]) v.box(x, 0, 2, x + 4, 26, 24, '7A5026'); for (let x = -58; x < 58; x++) for (let z = 2; z < 24; z++) if ((x * 7 + z * 5 + 700) % 4) v.box(x, 30, z, x + 1, 31, z + 1, (x + z) & 1 ? '4C7A35' : '5F8F3E'); }, { pos: [0, 0, 1.15] });
    const seta = P.bloco(.4, .02, .4, 'F0A63A', { luz: true, pos: [0, .785, 1.1] }), ex = P.extra('<div class="linha"></div>'), li = ex.firstChild;
    const cog = (a, x) => P.vox((v) => { const [, c, c2] = CORES[a.cor], p = (q, y, z) => (a.pintas && (q * 3 + z * 5 + y * 2 + 300) % 9 < 2 ? 'FFFFFF' : (y & 3) ? c : c2); v.cylinder(0, 0, 0, 9, 2.4, 'F0E4C8'); if (a.anel) v.cylinder(0, 0, 5, 7, 4.4, 'B8405E'); if (a.forma === 'cone') for (let y = 0; y < 11; y++) v.cylinder(0, 0, 9 + y, 10 + y, 6.6 - y * .55, p); else if (a.forma === 'chato') v.cylinder(0, 0, 9, 12, 8.4, p); else v.ellipsoid(0, 12, 0, 6.8, 5.5, 6.8, p); }, { pos: [x, .77, 1.12] });
    const nova = () => {
      s.itens.forEach((i) => i.m && P.tirar(i.m)); const cor = P.de(Object.keys(CORES)), forma = P.de(Object.keys(FORMAS)), tipo = s.rodada === 0 ? 0 : P.de(P.dif > .3 ? [1, 2, 3, 4] : [0, 1, 2]);
      const R = [
        { b: [`chapéu ${CORES[cor][0]}`], m: [], f: (a) => a.cor === cor }, { b: [`chapéu ${FORMAS[forma]}`], m: ['com pintas'], f: (a) => a.forma === forma && !a.pintas }, { b: [`chapéu ${CORES[cor][0]}`], m: ['anel no talo'], f: (a) => a.cor === cor && !a.anel },
        { b: ['com pintas'], m: [`chapéu ${FORMAS[forma]}`, 'anel no talo'], f: (a) => a.pintas && a.forma !== forma && !a.anel }, { b: ['com anel no talo'], m: [`chapéu ${CORES[cor][0]}`, 'com pintas'], f: (a) => a.anel && a.cor !== cor && !a.pintas }][tipo];
      const sorteia = () => ({ cor: P.de(Object.keys(CORES)), forma: P.de(Object.keys(FORMAS)), pintas: Math.random() < .45, anel: Math.random() < .45 }), quer = P.de([2, 2, 3]); let it;
      const B = [], M = []; while (B.length < quer || M.length < 5 - quer) { it = sorteia(); if (R.f(it)) { if (B.length < quer) B.push({ ...it, bom: true }); } else if (M.length < 5 - quer) M.push({ ...it, bom: false }); }
      s.itens = [...B, ...M].sort(() => Math.random() - .5).map((a, i) => ({ ...a, m: cog(a, (2 - i) * .52) })); s.bons += quer; s.rodada++; li.innerHTML = `<b>Colha:</b>${R.b.map((x) => `<span class="boa">${x}</span>`).join('')}${R.m.length ? `<b>Nunca:</b>${R.m.map((x) => `<span class="ma">${x}</span>`).join('')}` : ''}`; P.som('interagir'); s.t = 0;
    }; nova();
    P.pose = () => { P.osso('Tronco', 16 + (s.tonto > 0 ? Math.sin(s.tonto * 14) * 12 : 0), 0, s.tonto > 0 ? Math.sin(s.tonto * 9) * 14 : 0); };
    return {
      passo(dt) {
        s.t += dt; const alvo = (2 - s.sel) * .52; seta.position.x = amortecer(seta.position.x, alvo, 18, dt); const lx = amortecer(s.x || 0, alvo * .8, 9, dt); P.ator.laco(Math.abs(lx - alvo * .8) > .04 ? 'Walk' : 'Idle'); s.x = lx; P.por(lx, 1.85, PI);
        for (const i of s.itens) if (i.voa > 0) { i.voa -= dt; i.m.position.y += dt * 2; i.m.scale.multiplyScalar(Math.exp(-5 * dt)); if (i.voa <= 0) { P.tirar(i.m); i.m = null; } }
        P.placar(`${s.rodada}/${RODADAS}`); if (s.tonto > 0) { s.tonto -= dt; return; }
        if (s.espera > 0) { if ((s.espera -= dt) <= 0) { if (s.rodada >= RODADAS) return true; nova(); } return; }
        if (P.aperta('KeyA') || P.aperta('ArrowLeft')) { s.sel = Math.max(0, s.sel - 1); P.som('clique'); } if (P.aperta('KeyD') || P.aperta('ArrowRight')) { s.sel = Math.min(4, s.sel + 1); P.som('clique'); }
        const i = s.itens[s.sel]; if (P.aperta('KeyE') && i?.m && !i.voa) { P.ator.tocar('Interact', { vel: 2 }); i.voa = .4; i.foi = true; const pos = [(2 - s.sel) * .52, 1.1, 1.1]; if (i.bom) { s.certos++; P.acerto('Bom', pos, 1 + s.certos * .03); P.som('coletar'); } else { s.maus++; P.erro('Venenoso!', pos); P.fagulhas(pos, '9B5FC0', 16, 1.4); s.tonto = 1.1; } }
        if (s.itens.every((q) => !q.bom || q.foi)) { s.espera = .55; P.som('sucesso', { vol: .6 }); }
      },
      nota: () => (s.certos - s.maus * .9) / Math.max(s.bons, 11),
    };
  },
};

const FERIDAS = [['Jorra em pulsos', 3, 'D8432B'], ['Corte fundo, escorre', 2, 'B8405E'], ['Osso à mostra, sem sangue', 2.5, 'E9E4D4'], ['Arranhão com areia', 1, 'C98A6B'], ['Bolha fechada', .5, 'F0866A']];
export const medicina = {
  titulo: 'Linha e agulha', dur: 38, armas: null,
  regra: 'Escolha sempre o ferimento mais grave primeiro (`1` `2` `3`). Depois, segure o clique e leve a agulha de ponto em ponto.\nVá devagar e não saia da linha, senão a pele rasga.',
  regraTq: 'Escolha sempre o ferimento mais grave primeiro (1, 2 ou 3). Depois, arraste o dedo para levar a agulha de ponto em ponto.\nVá devagar e não saia da linha, senão a pele rasga.', tq: (P) => (P.est.ativa >= 0 ? { olhar: true, tela: 'Mouse0', sens: .7 } : { botoes: [['Digit1', '1', 'g'], ['Digit2', '2', 'g'], ['Digit3', '3', 'g']] }),
  regraGp: "Escolha sempre o ferimento mais grave primeiro (`1` `2` `3` na cruz, para 1, 2 e 3). Depois, segure `RT` e leve a agulha com `R`, de ponto em ponto.\nVá devagar e não saia da linha, senão a pele rasga.",
  montar(P) {
    P.por(0, 1.42, PI); P.camera([0, 2.15, -.62], [0, .78, .72]); const s = P.est; Object.assign(s, { feridas: [], ativa: -1, ordem: 0, escolhas: 0, x: 0, y: 0, qual: 0, rasgos: 0, sol: 0 });
    P.vox((v) => { v.box(-56, 26, -13, 56, 30, 15, (x, y, z) => (Math.floor((z + 20) / 7) % 2 ? 'A8743E' : 'B98549')); for (const x of [-54, 50]) v.box(x, 0, -10, x + 4, 26, 12, '7A5026'); v.box(-50, 30, -9, 50, 38, 11, (x, y, z) => ((x + z * 2 + 300) % 11 ? 'E2CB9D' : 'C9A877')); for (const x of [-34, 0, 34]) v.box(x - 1, 38, -9, x, 39, 11, '7A5026'); }, { pos: [0, 0, .7] });
    const graves = [...FERIDAS].sort(() => Math.random() - .5).slice(0, 3); const N = 9 + Math.round(P.dif * 2);
    graves.forEach(([nome, g, cor], i) => {
      const cx = (1 - i) * .84, pts = [], fase = P.acaso(0, 6), amp = .05 + P.dif * .05; for (let k = 0; k < N; k++) { const u = k / (N - 1); pts.push([cx + .29 - u * .58, .7 + Math.sin(u * 5.5 + fase) * amp + (k % 2 ? .035 : -.035)]); }
      const gr = P.grupo(); for (let k = 0; k < N - 1; k++) { const [a, b] = [pts[k], pts[k + 1]], m = P.bloco(Math.hypot(b[0] - a[0], b[1] - a[1]), .012, .022, cor, { luz: true, pai: gr, pos: [(a[0] + b[0]) / 2, .985, (a[1] + b[1]) / 2] }); m.rotation.y = -Math.atan2(b[1] - a[1], b[0] - a[0]); }
      const bol = pts.map(([x, z]) => P.bloco(.034, .02, .034, 'FFF6DC', { luz: true, pai: gr, pos: [x, .995, z] })); s.feridas.push({ nome, g, pts, bol, k: 0, feita: false, erros: 0, rap: 0, cor });
    });
    const agulha = P.grupo([0, 1, .7]); P.vox((v) => { v.line(0, 0, 0, 5, 9, -3, .6, .6, 'D8DEE4'); v.line(5, 9, -3, 9, 12, -5, .5, .5, 'D8432B'); }, { pai: agulha, origin: 'none' });
    const ex = P.extra('<div class="linha"></div>'), li = ex.firstChild; const rot = () => { li.innerHTML = s.feridas.map((f, i) => `<span class="${f.feita ? 'boa' : i === s.ativa ? 'ma' : ''}">${i + 1}. ${f.nome}</span>`).join(''); }; rot(); let T = 0;
    P.pose = () => { P.osso('Tronco', 24, 0, 0); P.osso('Cabeca', 8, 0, 0); P.osso('BracoD', -62 + -(s.y - .7) * 40, 0, -s.x * 22); P.osso('AntebracoD', -34, 0, 0); P.osso('BracoE', -50, 0, 0); P.osso('AntebracoE', -46, 0, 0); };
    return {
      passo(dt) {
        T += dt; if (s.ativa < 0) { for (let i = 0; i < 3; i++) if (P.aperta('Digit' + (i + 1)) && !s.feridas[i].feita) { const f = s.feridas[i], pior = Math.max(...s.feridas.filter((q) => !q.feita).map((q) => q.g)); s.escolhas++; s.ativa = i; if (f.g === pior) { s.ordem++; P.acerto('Certo: era o pior'); } else P.erro('Havia caso mais grave'); s.x = f.pts[0][0] + .06; s.y = f.pts[0][1] - .06; rot(); } if (s.ativa < 0) { P.fala('Quem primeiro?', null, .1); return; } }
        const f = s.feridas[s.ativa], tr = (.0025 + P.dif * .005), mv = Math.hypot(P.mouse.dx, P.mouse.dy) * .00095; s.x = limitar(s.x - P.mouse.dx * .00095, -1.4, 1.4); s.y = limitar(s.y - P.mouse.dy * .00095, .35, 1.05);
        const x = s.x + Math.sin(T * 7) * tr, y = s.y + Math.cos(T * 9.3) * tr, seg = P.segura('Mouse0') || P.segura('Space'); agulha.position.set(x, seg ? 1 : 1.06, y); s.sol -= dt; f.bol.forEach((b, k) => b.scale.setScalar(k === f.k ? 1.5 + Math.sin(T * 9) * .3 : 1));
        if (seg) { const v = mv / Math.max(dt, .001); f.vm = amortecer(f.vm || 0, v, 14, dt);
          if (f.vm > .85 - P.dif * .2 && s.sol <= 0 && f.k > 0) { s.rasgos++; f.erros++; s.sol = .8; P.erro('Devagar!', [x, 1, y]); }
          const p = f.pts[f.k]; if (f.k > 0 && s.sol <= 0) { const a = f.pts[f.k - 1], L = Math.hypot(p[0] - a[0], p[1] - a[1]), d = Math.abs((p[0] - a[0]) * (a[1] - y) - (a[0] - x) * (p[1] - a[1])) / L; if (d > .058 - P.dif * .014) { s.rasgos++; f.erros++; s.sol = .8; P.erro('Fora da linha', [x, 1, y]); } }
          if (Math.hypot(x - p[0], y - p[1]) < .036) { f.bol[f.k].material.color.set('#3d8f7c'); f.k++; P.som('bom', { tom: .8 + f.k * .07, vol: .7 }); if (f.k >= f.pts.length) { f.feita = true; s.ativa = -1; P.acerto(f.erros ? 'Fechado' : 'Ponto perfeito', [p[0], 1, p[1]]); rot(); } } }
        P.placar(`${s.feridas.filter((q) => q.feita).length}/3`); return s.feridas.every((q) => q.feita);
      },
      nota: () => { const pr = s.feridas.reduce((a, q) => a + q.k / q.pts.length * Math.max(.3, 1 - q.erros * .15), 0) / 3; return pr * .75 + (s.escolhas ? s.ordem / 3 : 0) * .25; },
    };
  },
};

const BICHOS = { lebre: ['Lebre', .28, 9, 'C9A877', 'F4E4C4', 1.5], paca: ['Paca', .55, 13, '7A5026', 'E2CB9D', 1.15], javali: ['Javalim', .82, 17, '4A4038', '8A7A68', .9], fedorento: ['Fedorento', 0, 11, '1D2440', 'FFFFFF', 1.1] };
export const armadilhas = {
  titulo: 'O laço da trilha', dur: 33, armas: null,
  regra: 'Ajuste a tensão com `W` `S` até a faixa verde, que muda para cada bicho. Aperte `Espaço` quando ele pisar no meio do laço.\nDeixe passar o bicho listrado, porque pegar esse tira ponto.',
  regraTq: 'Ajuste a tensão com ▲ e ▼ até a faixa verde, que muda para cada bicho. Toque em Fechar quando ele pisar no meio do laço.\nDeixe passar o bicho listrado, porque pegar esse tira ponto.', tq: { botoes: [['KeyS', '▼', 'e'], ['KeyW', '▲', 'e'], ['Space', 'Fechar', 'g']] },
  montar(P) {
    P.por(1.05, .15, -.65); P.camera([-.25, 1.9, -2.3], [0, .5, 1.4]); const s = P.est; Object.assign(s, { ten: .5, b: null, n: 0, pontos: 0, validos: 0, rearma: 0 }); const total = 8;
    P.vox((v) => { for (let x = -52; x < 52; x++) for (let z = -6; z < 6; z++) v.box(x, 0, z, x + 1, 1, z + 1, (x * 3 + z * 7 + 500) % 5 ? '8A6A48' : '7A5A3C'); for (let i = 0; i < 46; i++) { const x = (i * 23) % 104 - 52, z = i % 2 ? 7 + i % 4 : -8 - i % 3, h = 4 + i % 6; v.box(x, 0, z, x + 1, h, z + 1, i % 3 ? '5F8F3E' : '86C25A'); } }, { size: .05, origin: 'none', pos: [0, -.02, 1.5] });
    const vara = P.grupo([0, 0, 2.1]); P.vox((v) => v.box(-1, 0, -1, 1, 62, 1, (x, y) => (y % 9 ? 'A0703A' : '6B4423')), { pai: vara, origin: 'none' });
    const laco = P.vox((v) => { for (let a = 0; a < 40; a++) { const g = a / 40 * PI * 2; v.set(Math.round(Math.cos(g) * 9), 0, Math.round(Math.sin(g) * 7), 'FFF6DC', true); } }, { origin: 'center', pos: [0, .06, 1.5] }), corda = P.bloco(.015, 1, .015, 'E2CB9D');
    const ex = P.extra('<div class="med"><div class="z"></div><div class="a"></div><label>Tensão</label></div>'), z = ex.querySelector('.z'), ag = ex.querySelector('.a');
    const nova = () => { const id = Math.random() < .2 && s.n ? 'fedorento' : P.de(['lebre', 'paca', 'javali']), [nome, peso, tam, c1, c2, vel] = BICHOS[id], l = Math.random() < .5 ? 1 : -1, g = P.grupo([l * 2.9, 0, 1.5]); g.rotation.y = l > 0 ? -PI / 2 : PI / 2;
      const m = P.vox((v) => { const h = tam * .5; v.ellipsoid(0, h + 3, 0, tam * .42, h * .75, tam * .8, (x, y) => (id === 'fedorento' && Math.abs(x) < 1.5 && y > h + 3 ? c2 : c1)); v.ellipsoid(0, h + 5, tam * .85, tam * .3, tam * .3, tam * .34, c1); for (const x of [-1, 1]) { v.box(x * 2 - 1, Math.round(h + 5 + tam * .22), Math.round(tam * .75), x * 2, Math.round(h + 5 + tam * (id === 'lebre' ? .95 : .42)), Math.round(tam * .75) + 1, c2); for (const k of [-1, 1]) v.box(Math.round(x * tam * .25) - 1, 0, Math.round(k * tam * .5), Math.round(x * tam * .25) + 1, 4, Math.round(k * tam * .5) + 2, c2); } if (id === 'fedorento') v.line(0, h + 4, -tam * .8, 0, h + 14, -tam, 2, 2, c2); }, { pai: g, origin: 'none' });
      s.b = { id, nome, peso, g, m, l, x: l * 2.9, vel: vel * (1.05 + P.dif * .55) * P.acaso(.9, 1.1), para: Math.random() < .3 + P.dif * .4 ? P.acaso(.55, 1.5) : -1, t: 0, espera: 0 }; s.n++; if (id !== 'fedorento') s.validos++; s.folga = .15 - P.dif * .05; P.fala(nome, null, .8); P.som('passo', { tom: 1.4, vol: 2 });
    }; let entre = .1, preso = null;
    P.pose = () => { P.descer(.24); P.osso('PernaD', -64, 0, 0); P.osso('PernaE', -20, 0, 0); P.osso('Tronco', 26, 0, 0); P.osso('BracoD', -72, 0, 0); P.osso('BracoE', -72, 0, 0); };
    const fio = () => { const inc = s.rearma > 0 ? 0 : .35 + s.ten * .5; vara.rotation.x = amortecer(vara.rotation.x, -inc, 20, .03); const topo = [0, Math.cos(vara.rotation.x) * 1.55, 2.1 + Math.sin(vara.rotation.x) * 1.55], b = preso ? [0, preso.g.position.y + .3, 1.5] : [0, .06, 1.5], d = [topo[1] - b[1], topo[2] - b[2]], L = Math.hypot(...d); corda.scale.y = L; corda.position.set(0, (topo[1] + b[1]) / 2, (topo[2] + b[2]) / 2); corda.rotation.x = Math.atan2(d[1], d[0]); laco.visible = s.rearma <= 0; };
    return {
      espera: fio,
      passo(dt) {
        const k = (P.segura('KeyW') || P.segura('ArrowUp') ? 1 : 0) - (P.segura('KeyS') || P.segura('ArrowDown') ? 1 : 0); s.ten = limitar(s.ten + k * dt * .62, 0, 1); if (k && Math.floor(s.ten * 14) !== s.tk) { s.tk = Math.floor(s.ten * 14); P.som('tique', { tom: .6 + s.ten }); } if (s.rearma > 0) s.rearma -= dt;
        if (preso) { preso.t += dt; preso.g.position.y = Math.min(.9, preso.t * 4); preso.g.rotation.z = Math.sin(preso.t * 14) * .3; if (preso.t > .8) { P.tirar(preso.g); preso = null; } } fio();
        const b = s.b; if (!b) { if ((entre -= dt) <= 0) { if (s.n >= total) return true; nova(); } P.aperta('Space'); return; }
        b.t += dt; if (b.para > 0 && Math.abs(b.x) < b.para && !b.parou) { b.parou = true; b.espera = P.acaso(.5, 1.1); } if (b.espera > 0) b.espera -= dt; else { b.x -= b.l * b.vel * dt * (b.foge ? 2 : 1); b.m.position.y = Math.abs(Math.sin(b.t * 9)) * .07; } b.g.position.x = b.x;
        const vai = P.aperta('Space'); if (vai && s.rearma <= 0) { s.rearma = 1; P.som('arco'); P.ator.tocar('Interact', { vel: 2.2 }); const d = Math.abs(b.x), jan = .3 - P.dif * .07;
          if (d < jan) { if (b.id === 'fedorento') { s.pontos -= .7; P.erro('Que fedor!', [0, .4, 1.5]); P.fagulhas([0, .4, 1.5], '86C25A', 18, 1.5); b.foge = true; } else { const e = Math.abs(s.ten - b.peso) / s.folga; if (e < 1) { s.pontos += d < jan * .5 ? 1 : .85; P.acerto(d < jan * .5 ? 'Laçada limpa!' : 'Preso!', [0, .4, 1.5]); preso = b; b.t = 0; s.b = null; entre = .6; } else { s.pontos += .15; P.erro(s.ten < b.peso ? 'Frouxo: escapou' : 'Forte demais: arrebentou', [0, .4, 1.5]); b.foge = true; } } } else { P.erro(b.x * b.l > 0 ? 'Cedo' : 'Tarde'); b.foge = true; } }
        if (b === s.b && b.x * b.l < -2.9) { P.tirar(b.g); s.b = null; entre = .35; }
        z.style.left = (b.peso - s.folga) * 100 + '%'; z.style.width = s.folga * 200 + '%'; z.style.visibility = b.id === 'fedorento' || (P.dif > .6 && b.t > 1.2) ? 'hidden' : ''; ag.style.left = s.ten * 100 + '%'; P.placar(`${s.n}/${total}`);
      },
      nota: () => s.pontos / Math.max(4, s.validos),
    };
  },
};

export const oficio = {
  titulo: 'A bigorna', dur: 36, armas: null,
  regra: 'Achate os 10 calombos: `A` `D` movem a peça e `W` vira. Segure `Espaço` e solte quando o malho estiver no alto, na faixa verde.\nSegure `S` para esquentar o ferro e bata com ele laranja: frio não achata, e quente demais queima.',
  regraTq: 'Achate os 10 calombos: ◀ e ▶ movem a peça e Virar vira. Segure Malho e solte quando ele estiver no alto, na faixa verde.\nSegure Forja para esquentar o ferro e bata com ele laranja: frio não achata, e quente demais queima.', tq: { botoes: [['KeyA', '◀', 'e'], ['KeyD', '▶', 'e'], ['KeyW', 'Virar', 'e'], ['KeyS', 'Forja', 'g'], ['Space', 'Malho', 'g']] },
  montar(P) {
    P.por(-.12, 1.42, PI); P.camera([-.35, 1.65, -1.25], [.12, .82, .9]); const s = P.est; Object.assign(s, { pos: 2, face: 0, calor: .85, malho: 0, bate: 0, feitos: 0, qual: 0, erros: 0, forja: 0, gira: 0, x: 2 });
    P.vox((v) => { v.box(-8, 0, -7, 8, 14, 7, '6B4423'); v.box(-7, 14, -5, 7, 18, 5, '4A4F57'); v.box(-12, 18, -6, 12, 25, 6, (x, y) => (y > 23 ? '9AA0A8' : '5E636B')); v.box(-18, 21, -3, -12, 24, 3, '7D8691'); }, { pos: [0, 0, .75] });
    P.vox((v) => { v.box(-14, 0, -12, 14, 30, 12, (x, y, z) => ((x + Math.floor(y / 4) * 3 + 60) % 8 && y % 4 ? '7A4A3A' : '4A332C')); v.box(-9, 30, -8, 9, 33, 8, (x, y, z) => ['FF7A1E', 'FFC23A', 'D8341C'][(x * x + z * 3 + y + 99) % 3], true); }, { pos: [1.3, 0, 1] });
    const M = 5, SEG = .15, peca = P.grupo([0, .68, .75]), eixo = P.grupo([0, 0, 0], peca), segs = []; for (let i = 0; i < M; i++) { const corpo = P.bloco(SEG * .97, .05, .1, 'FF7A1E', { luz: true, pai: eixo, pos: [(M / 2 - .5 - i) * SEG, 0, 0] }), cal = [1, -1].map((l) => P.bloco(SEG * .6, .05, .08, 'FF7A1E', { luz: true, pai: eixo, pos: [(M / 2 - .5 - i) * SEG, l * .045, 0] })); segs.push({ corpo, cal, feito: [false, false], ruim: 0 }); } P.bloco(.4, .025, .025, '4A4F57', { pai: eixo, pos: [M / 2 * SEG + .2, 0, 0] });
    const malho = P.grupo(); P.vox((v) => { v.box(-1, -4, -1, 1, 14, 1, 'A8743E'); v.box(-3, 12, -6, 3, 18, 6, (x, y, z) => (Math.abs(z) > 4 ? 'B9C1CA' : '7D8691')); }, { pai: malho, origin: 'none' }); malho.rotation.x = PI / 2; P.prender(malho, P.ator.grupo.getObjectByName('ArmaD') ? 'ArmaD' : 'AntebracoD'); if (malho.parent?.name === 'AntebracoD') malho.position.y = -.25;
    const ex = P.extra('<div class="med" style="background:linear-gradient(90deg,#333a4e,#7a2a1c 40%,#e8641e 62%,#ffc23a 86%,#fff6dc 96%)"><div class="z" style="left:50%;width:38%;background:none;outline:2px solid var(--papel)"></div><div class="a"></div><label>Calor</label></div><div class="med"><div class="z" style="left:72%;width:24%"></div><div class="a m"></div><label>Malho</label></div>'), [agC, agM] = ex.querySelectorAll('.a'), cC = new THREE.Color(), FRIO = new THREE.Color('#3a3f4c'), LAR = new THREE.Color('#ff7a1e'), BR = new THREE.Color('#fff0b8');
    P.pose = () => { const k = s.bate > 0 ? -.35 : s.malho; P.osso('Tronco', 16 - k * 14, 0, 0); P.osso('BracoD', -58 - k * 112, 0, -6); P.osso('AntebracoD', -34 - k * 20, 0, 0); P.osso('BracoE', -52, 0, 16); P.osso('AntebracoE', -20, 0, 0); };
    const pinta = () => { const c = s.calor; cC.copy(FRIO).lerp(LAR, limitar(c / .6, 0, 1)); if (c > .6) cC.lerp(BR, (c - .6) / .4); for (const g of segs) { g.corpo.material.color.copy(cC); g.cal.forEach((k, f) => { k.material.color.copy(cC).multiplyScalar(1.25); k.visible = !g.feito[f]; }); } };
    return {
      espera: pinta,
      passo(dt) {
        const f = P.segura('KeyS') || P.segura('ArrowDown'); s.forja = amortecer(s.forja, f ? 1 : 0, 9, dt); const naForja = s.forja > .8; s.calor = limitar(s.calor + (naForja ? .62 : -(.085 + P.dif * .05)) * dt, 0, 1.05); if (naForja && Math.random() < .3) P.fagulhas([1.3, 1, .8], 'FF7A1E', 1, 1);
        if (s.calor >= 1.02) { s.erros++; s.calor = .7; P.erro('Queimou o ferro', [1.3, 1, .9]); P.som('fogo'); }
        if (P.aperta('KeyA') || P.aperta('ArrowLeft')) { s.pos = Math.max(0, s.pos - 1); P.som('clique'); } if (P.aperta('KeyD') || P.aperta('ArrowRight')) { s.pos = Math.min(M - 1, s.pos + 1); P.som('clique'); } if (P.aperta('KeyW') || P.aperta('ArrowUp')) { s.face = 1 - s.face; P.som('bloqueio', { vol: .5 }); }
        // s.pos = segmento sob o malho, contado da esquerda da tela
        s.x = amortecer(s.x, s.pos, 16, dt); s.gira = amortecer(s.gira, s.face, 14, dt); eixo.rotation.x = s.gira * PI; peca.position.set((s.x - (M / 2 - .5)) * SEG + s.forja * 1.1, .68 + s.forja * .25, .75);
        if (s.bate > 0) { s.bate -= dt; P.aperta('Space'); } else if (f) s.malho = 0; else if (P.segura('Space') || P.segura('Mouse0')) { s.f = (s.f || 0) + dt * (1.5 + P.dif * .5); const u = s.f % 2; s.malho = u < 1 ? u : 2 - u; } else if (s.malho > .05) {
          const m = s.malho, g = segs[s.pos]; s.malho = 0; s.f = 0; s.bate = .16; P.som('martelo', { tom: .8 + s.calor * .4 }); P.tremer(.04); const q = [0, .73, .7];
          if (m < .72) P.erro('Golpe fraco'); else if (s.calor < .5) { s.erros++; P.erro('Frio demais', q); } else if (g.feito[s.face]) { s.erros++; P.erro('Já está plano', q); } else { const perf = s.calor < .88; g.feito[s.face] = true; s.feitos++; s.qual += perf ? 1 : .75; P.acerto(perf ? 'Assentou!' : 'Mole demais', q, .9 + s.feitos * .05); P.fagulhas(q, 'FFC23A', 14, 2.6); }
        } else { s.malho = 0; s.f = 0; }
        pinta(); agC.style.left = Math.min(1, s.calor) * 100 + '%'; agM.style.left = s.malho * 100 + '%'; P.placar(`${s.feitos}/${M * 2}`); s.segs = segs; return s.feitos >= M * 2;
      },
      nota: () => s.qual / (M * 2) - s.erros * .06,
    };
  },
};
