// saberes.js — forrageio (regras da colheita) e armadilhas (tensão e gatilho).
import { limitar, amortecer } from '../../../core/util.js';
const PI = Math.PI;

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
        const i = s.itens[s.sel]; if (P.aperta('KeyE') && i?.m && !i.voa) { P.ator.tocar('PickUp', { vel: 2 }); i.voa = .4; i.foi = true; const pos = [(2 - s.sel) * .52, 1.1, 1.1]; if (i.bom) { s.certos++; P.acerto('Bom', pos, 1 + s.certos * .03); P.som('coletar'); } else { s.maus++; P.erro('Venenoso!', pos); P.fagulhas(pos, '9B5FC0', 16, 1.4); s.tonto = 1.1; } }
        if (s.itens.every((q) => !q.bom || q.foi)) { s.espera = .55; P.som('sucesso', { vol: .6 }); }
      },
      nota: () => (s.certos - s.maus * .9) / Math.max(s.bons, 11),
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
        const vai = P.aperta('Space'); if (vai && s.rearma <= 0) { s.rearma = 1; P.som('arco'); P.ator.tocar('PickUp', { vel: 2.2 }); const d = Math.abs(b.x), jan = .3 - P.dif * .07;
          if (d < jan) { if (b.id === 'fedorento') { s.pontos -= .7; P.erro('Que fedor!', [0, .4, 1.5]); P.fagulhas([0, .4, 1.5], '86C25A', 18, 1.5); b.foge = true; } else { const e = Math.abs(s.ten - b.peso) / s.folga; if (e < 1) { s.pontos += d < jan * .5 ? 1 : .85; P.acerto(d < jan * .5 ? 'Laçada limpa!' : 'Preso!', [0, .4, 1.5]); preso = b; b.t = 0; s.b = null; entre = .6; } else { s.pontos += .15; P.erro(s.ten < b.peso ? 'Frouxo: escapou' : 'Forte demais: arrebentou', [0, .4, 1.5]); b.foge = true; } } } else { P.erro(b.x * b.l > 0 ? 'Cedo' : 'Tarde'); b.foge = true; } }
        if (b === s.b && b.x * b.l < -2.9) { P.tirar(b.g); s.b = null; entre = .35; }
        z.style.left = (b.peso - s.folga) * 100 + '%'; z.style.width = s.folga * 200 + '%'; z.style.visibility = b.id === 'fedorento' || (P.dif > .6 && b.t > 1.2) ? 'hidden' : ''; ag.style.left = s.ten * 100 + '%'; P.placar(`${s.n}/${total}`);
      },
      nota: () => s.pontos / Math.max(4, s.validos),
    };
  },
};

