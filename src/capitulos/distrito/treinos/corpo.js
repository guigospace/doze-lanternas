// corpo.js — força (peso em equilíbrio), agilidade (engenho de obstáculos), furtividade (olho-vigia), fôlego (tanque de pérolas).
import * as THREE from 'three';
import { limitar, amortecer } from '../../../core/util.js';
const PI = Math.PI;

export const forca = {
  titulo: 'A canga', dur: 30, armas: null,
  regra: 'Erga 4 cargas: `A` levanta o lado esquerdo e `D` o direito. Alterne sem pressa e não deixe a barra tombar.\nNo alto, continue alternando para manter a carga lá até a contagem acabar.',
  regraGp: "Erga 4 cargas: `A` levanta o lado esquerdo e `D` o direito. Alterne sem pressa e não deixe a barra tombar.\nNo alto, continue alternando para manter a carga lá até a contagem acabar.", gp: { LB: 'KeyA', RB: 'KeyD' },
  regraTq: 'Erga 4 cargas: cada botão levanta um lado. Alterne sem pressa e não deixe a barra tombar.\nNo alto, continue alternando para manter a carga lá até a contagem acabar.', tq: { botoes: [['KeyA', 'Esquerdo', 'g e'], ['KeyD', 'Direito', 'g']] },
  montar(P) {
    P.camera([0, 1.75, -4], [0, .72, 1]); P.por(0, 0);
    const s = P.est; Object.assign(s, { h: 0, tilt: 0, vt: 0, feitos: 0, segura: 0, folga: 1, cai: 0, parcial: 0 }); const total = 4;
    const barra = P.grupo([0, .5, .22]); P.vox((v) => v.box(-46, -1, -1, 46, 2, 2, (x) => (Math.abs(x) % 11 === 0 ? '6B4423' : 'A8743E')), { pai: barra, origin: 'none' });
    let cestos = []; const carrega = () => {
      cestos.forEach(P.tirar); const n = s.feitos + 1;
      cestos = [-1, 1].map((l) => { const g = P.grupo([l * 1.02, 0, 0], barra); P.vox((v) => { v.line(0, 0, 0, -6, -12, 0, .6, .6, 'E2CB9D'); v.line(0, 0, 0, 6, -12, 0, .6, .6, 'E2CB9D'); v.box(-8, -16, -6, 8, -11, 6, (x, y) => ((x + y) & 1 ? 'A8743E' : '7A5026')); for (let i = 0; i < n * 2; i++) v.ellipsoid(-4 + (i % 3) * 4, -10 + Math.floor(i / 3) * 5, (i % 2) * 4 - 2, 3.5, 3.5, 3.5, (x, y, z) => ((x * 3 + y + z) & 3 ? '8A8F96' : 'AEB3B9')); }, { pai: g, origin: 'none' }); return g; });
    }; carrega();
    const ex = P.extra('<div class="med"><div class="z" style="left:30%;width:40%"></div><div class="a"></div><label>Inclinação</label></div><div class="med"><div class="n"></div><label>Altura</label></div>'), ag = ex.querySelector('.a'), al = ex.querySelector('.n');
    const mostra = () => { barra.position.y = .52 + s.h * 1.28; barra.rotation.z = -s.tilt * .42; cestos.forEach((c) => { c.rotation.z = s.tilt * .42; }); ag.style.left = 50 + s.tilt * 50 + '%'; al.style.width = s.h * 100 + '%'; };
    P.pose = () => { const k = s.h, ag2 = 1 - Math.min(1, k * 1.5), t = s.tilt; P.descer(ag2 * .2); P.osso('PernaD', -48 * ag2, 0, -8); P.osso('PernaE', -48 * ag2, 0, 8); P.osso('Tronco', 38 * ag2, 0, -t * 12); P.osso('Cabeca', -20 * ag2, 0, 0); const b = -40 - k * 128; P.osso('BracoD', b, 0, -22); P.osso('BracoE', b, 0, 22); P.osso('AntebracoD', -18, 0, 0); P.osso('AntebracoE', -18, 0, 0); };
    let vento = 0, tv = 1.5, T = 0;
    return {
      espera: mostra,
      passo(dt) {
        T += dt; if (s.cai > 0) { s.cai -= dt; s.h = Math.max(0, s.h - dt * 3); s.tilt *= Math.exp(-5 * dt); s.vt = 0; mostra(); return; }
        s.folga = Math.min(1, s.folga + dt * 3.6); if ((tv -= dt) <= 0) { tv = P.acaso(.8, 1.6); vento = P.acaso(-1, 1) * (.5 + P.dif * .7 + s.feitos * .12); }
        for (const [c, l] of [['KeyA', -1], ['KeyD', 1]]) if (P.aperta(c) || P.aperta(l < 0 ? 'ArrowLeft' : 'ArrowRight')) {
          const g = .35 + .65 * s.folga; if (s.folga < .45) P.som('dor', { vol: .3 }); s.folga = 0; s.h = Math.min(1, s.h + g * (.115 - s.feitos * .008)); s.vt -= l * (.62 + P.dif * .15); P.som('passo', { tom: .8 + s.h });
        }                                                         // tilt > 0: o lado direito da tela está baixo
        s.vt += (s.tilt * 1.1 + vento) * dt; s.vt *= Math.exp(-1.6 * dt); s.tilt += s.vt * dt; s.h = Math.max(0, s.h - dt * (.1 + s.feitos * .02 + P.dif * .05)); if (s.h <= 0) { s.tilt *= Math.exp(-4 * dt); s.vt *= .9; }
        if (Math.abs(s.tilt) > .95) { P.erro('Tombou!', [Math.sign(-s.tilt) * 1, .4, .2]); P.som('explosao', { vol: .3 }); P.tremer(.14); s.cai = 1; s.segura = 0; mostra(); return; }
        if (s.h > .8) { s.segura += dt * (Math.abs(s.tilt) < .4 ? 1 : .3); P.fala(s.segura < .5 ? 'Segure…' : s.segura < 1 ? 'Segure… 2' : 'Segure… 1', null, .1); if (s.segura >= 1.4) { s.feitos++; s.segura = 0; s.cai = .8; P.acerto(['Leve', 'Pesado', 'Brutal', 'Impossível'][s.feitos - 1] + '!', [0, 1.8, .2], .8 + s.feitos * .15); P.tremer(.08); if (s.feitos >= total) { mostra(); return true; } carrega(); } } else s.segura = Math.max(0, s.segura - dt);
        s.parcial = s.h; mostra(); P.placar(`${s.feitos}/${total}`);
      },
      nota: () => (s.feitos + (s.feitos < total && s.cai <= 0 ? s.parcial * .4 : 0)) / total,
    };
  },
};

export const agilidade = {
  titulo: 'O engenho', dur: 29, armas: null,
  regra: 'Desvie dos obstáculos: `Espaço` pula a barra baixa, e segurar `S` abaixa na barra alta.\nNo painel verde, aperte `A` ou `D` para ir ao lado livre. Atenção: alguns obstáculos mudam no caminho.',
  regraTq: 'Desvie dos obstáculos: Pular na barra baixa e segurar Abaixar na barra alta.\nNo painel verde, toque em ◀ ou ▶ para ir ao lado livre. Atenção: alguns obstáculos mudam no caminho.', tq: { botoes: [['KeyA', '◀', 'e'], ['KeyD', '▶', 'e'], ['KeyS', 'Abaixar', 'g'], ['Space', 'Pular', 'g']] },
  montar(P) {
    P.camera([0, 2.35, -3.1], [0, .95, 2.2]); P.por(0, 0);
    P.vox((v) => { for (const x of [-26, 24]) v.box(x, 0, -10, x + 2, 1, 92, (a, y, z) => (z % 8 ? '7A5026' : '5E636B')); v.box(-28, 0, 92, 28, 50, 96, (x, y) => (Math.abs(x) > 22 || y > 44 ? '7A5026' : (y % 9 ? '3A2C22' : '2A2018'))); }, { size: .05, origin: 'none' });
    const s = P.est; Object.assign(s, { obs: [], x: 0, alvoX: 0, dt: 0, abaixa: 0, passou: 0, n: 0 }); let prox = .2, fim = 0; const total = 14, TIPOS = ['baixo', 'alto', 'esq', 'dir'];
    const poe = (o, tipo) => { if (o.m) P.tirar(o.m); o.tipo = tipo; const c = tipo === 'baixo' ? 'D8432B' : tipo === 'alto' ? 'F0A63A' : '3D8F7C', d = (x, y) => ((x + y + 200) % 10 < 5 ? c : 'F4E4C4'); // esq/dir = lado (da tela) bloqueado; tela direita = −x
      o.m = P.vox((v) => { if (tipo === 'baixo') v.box(-46, 4, -3, 46, 16, 3, d); else if (tipo === 'alto') { v.box(-46, 44, -3, 46, 66, 3, d); for (const x of [-46, 43]) v.box(x, 0, -1, x + 3, 44, 2, '7A5026'); } else { const a = tipo === 'esq' ? -10 : -46; v.box(a, 0, -3, a + 56, 62, 3, d); } }, { pai: o.g, origin: 'none' }); };
    P.pose = () => { if (s.abaixa > .02) { const k = s.abaixa; P.descer(.34 * k); P.osso('PernaD', -80 * k, 0, 0, k); P.osso('PernaE', -80 * k, 0, 0, k); P.osso('Tronco', 52 * k, 0, 0, k); P.osso('Cabeca', -30 * k, 0, 0, k); } const inc = limitar((s.alvoX - s.x) * 40, -28, 28); if (Math.abs(inc) > 1) P.osso('Tronco', 8, 0, -inc); };
    return {
      passo(dt, t) {
        const p = P.ator; if (P.aperta('Space') && p.noChao) { p.pular(5.4); P.som('pulo'); }
        const ab = P.segura('KeyS') || P.segura('ArrowDown'); s.abaixa = amortecer(s.abaixa, ab && p.noChao ? 1 : 0, 16, dt);
        if (s.dt <= 0) for (const [c, c2, l] of [['KeyA', 'ArrowLeft', 1], ['KeyD', 'ArrowRight', -1]]) if (P.aperta(c) || P.aperta(c2)) { s.alvoX = l * .85; s.dt = .62; P.som('esquiva'); }
        if (s.dt > 0 && (s.dt -= dt) <= 0) s.alvoX = 0; s.x = amortecer(s.x, s.alvoX, 13, dt); const w = P.w(s.x, 0, 0); p.pos.x = w.x; p.pos.z = w.z;
        const vel = 3 + P.dif * 1.3 + t * .035;
        if (s.n < total && (prox -= dt) <= 0) { const o = { g: P.grupo([0, 0, 4.6]), z: 4.6, muda: null }; let tp = P.de(TIPOS); if (s.ult === tp && Math.random() < .7) tp = P.de(TIPOS); poe(o, tp); if (s.n > 2 && Math.random() < .1 + P.dif * .45) o.muda = P.de(TIPOS.filter((x) => x !== tp)); s.ult = o.muda || tp; s.obs.push(o); s.n++; prox = 1.75 - P.dif * .3; P.som('tique', { tom: .6 }); }
        for (let i = s.obs.length - 1; i >= 0; i--) {
          const o = s.obs[i], z0 = o.z; o.z -= vel * dt; o.g.position.z = o.z; if (o.muda && o.z < 2.9) { poe(o, o.muda); o.muda = null; P.som('bloqueio', { vol: .6 }); P.fagulhas([0, 1, o.z], 'F4E4C4', 5); }
          if (z0 > .05 && o.z <= .05) { const h = p.pos.y - P.raiz.position.y, ok = o.tipo === 'baixo' ? h > .32 : o.tipo === 'alto' ? s.abaixa > .6 : o.tipo === 'esq' ? s.x < -.45 : s.x > .45;
            if (ok) { s.passou++; P.acerto(P.de(['Lindo', 'Passou', 'Isso', 'No limite']), null, .9 + s.passou * .03); } else { P.erro('Pancada', [0, 1, .2]); P.som('acerto'); p.tocar('Hit'); P.tremer(.16); } }
          if (o.z < -1.2) { P.tirar(o.g); s.obs.splice(i, 1); }
        }
        P.placar(`${s.passou}/${total}`); if (s.n >= total && !s.obs.length) return (fim += dt) > .3;
      },
      nota: () => s.passou / total,
    };
  },
};

export const furtividade = {
  titulo: 'O olho de latão', dur: 34, armas: null,
  regra: 'Segure `W` para andar até o olho de latão, 3 vezes. Pare ao ouvir os dois cliques, porque ele vai se virar e não pode ver você andando.\nCascalho faz barulho: se a barra encher, ele se vira na hora.',
  regraTq: 'Segure Andar para ir até o olho de latão, 3 vezes. Pare ao ouvir os dois cliques, porque ele vai se virar e não pode ver você andando.\nCascalho faz barulho: se a barra encher, ele se vira na hora.', tq: { botoes: [['KeyW', 'Andar', 'g']] },
  montar(P) {
    P.camera([1.9, 2.7, -4.1], [-.1, .7, 1.6]); const s = P.est; Object.assign(s, { z: -2.2, ruido: 0, olha: 0, fase: 'costas', t: 2, voltas: 0, pegos: 0, melhor: 0, volta: 0 }); const Z0 = -2.2, Z1 = 2.2, total = 3; P.por(0, Z0);
    const FAIXAS = [0, 1, 0, 1, 1, 0, 1, 0].map((c, i) => ({ c, z: Z0 + .3 + i * .5 }));
    P.vox((v) => { FAIXAS.forEach((f, i) => { const z = Math.round((f.z - Z0) / .05); for (let x = -16; x < 16; x++) for (let k = 0; k < 10; k++) { const h = (x * 7 + k * 13 + i * 5 + 999) % 5; v.box(x, 0, z + k, x + 1, f.c ? 1 + (h === 0) : 1, z + k + 1, f.c ? ['8A8F96', 'AEB3B9', '5E636B', '8A8F96', '9AA0A8'][h] : ['3E7D33', '5F8F3E', '4C8A3A', '3E7D33', '67A646'][h]); } }); }, { size: .05, origin: 'none', pos: [0, -.02, Z0] });
    P.vox((v) => { v.box(-7, 0, -7, 7, 3, 7, '5E636B'); v.box(-2, 3, -2, 2, 60, 2, (x, y) => (y % 10 ? 'B08D3C' : '7A5026')); v.box(-1, 34, -6, 1, 36, -2, 'D8432B'); }, { pos: [0, 0, Z1 + .75] });
    const cab = P.grupo([0, 1.75, Z1 + .75]); P.vox((v) => { v.ellipsoid(0, 0, 0, 11, 11, 11, (x, y) => (y === 0 ? '7A5026' : 'B08D3C')); v.cylinder(0, 0, 10, 13, 4, 'D9C9A3'); }, { pai: cab, origin: 'center' });
    const iris = P.bloco(.24, .24, .1, '58D6B0', { luz: true, pai: cab, pos: [0, 0, -.26] }), feixe = P.bloco(1.5, .02, 4.6, 'D8432B', { luz: true, op: .28, pai: cab, pos: [0, -1.7, -2.6] });
    const ex = P.extra('<div class="med"><div class="n"></div><label>Barulho</label></div>'), n = ex.querySelector('.n'); let anda = 0;
    P.pose = () => { P.descer(.12); P.osso('Tronco', 24, 0, 0); P.osso('Cabeca', -18, 0, 0); P.osso('PernaD', -22, 0, 0, .35); P.osso('PernaE', -22, 0, 0, .35); };
    const pego = () => { s.pegos++; P.erro('Viu você!', [0, 1.2, s.z]); P.som('alarme', { vol: .7 }); P.ator.tocar('Hit'); s.melhor = Math.max(s.melhor, 0); s.volta = 1; s.ruido = 0; };
    return {
      passo(dt) {
        if (s.volta > 0) { s.volta -= dt; s.z = Math.max(Z0, s.z - dt * 1.7); } else {
          const quer = P.segura('KeyW') || P.segura('ArrowUp'); anda = amortecer(anda, quer ? 1 : 0, quer ? 6 : 14, dt); const v = anda > .06 ? anda * 1.15 : 0; s.z += v * dt; const f = FAIXAS.find((q) => s.z >= q.z && s.z < q.z + .5); s.casc = !!f?.c;
          s.ruido = limitar(s.ruido + (v > .1 ? (f?.c ? .62 + P.dif * .22 : .1) : -.75) * dt, 0, 1.01); P.ator.laco(v > .1 ? 'Walk' : 'Idle', .12, .8); s.passo = (s.passo || 0) + v * dt; if (s.passo > .5) { s.passo = 0; P.som('passo', { vol: f?.c ? 1.6 : .5, tom: f?.c ? 1.5 : .8 }); }
          if (s.ruido >= 1) { s.fase = 'vira'; s.t = .18; s.ruido = .55; P.som('rosnado', { vol: .4, tom: 2 }); P.fala('Ouviu…', false); }
          if (s.fase === 'olha' && v > .22) { pego(); s.fase = 'olha'; s.t = .6; }
          s.melhor = Math.max(s.melhor, (s.z - Z0) / (Z1 - Z0)); if (s.z >= Z1) { s.voltas++; s.melhor = 0; P.acerto('Pino solto!', [0, 1, Z1 + .4], 1 + s.voltas * .1); P.ator.tocar('Interact'); if (s.voltas >= total) return true; s.volta = 2.6; s.fase = 'costas'; s.t = 3.2; s.ruido = 0; }
        }
        s.t -= dt; if (s.t <= 0) {
          if (s.fase === 'costas') { s.fase = 'aviso'; s.t = .62 - P.dif * .22; P.som('tique', { tom: .7 }); s.tic = s.t / 2; } else if (s.fase === 'aviso') { if (Math.random() < P.dif * .3) { s.fase = 'costas'; s.t = P.acaso(.5, 1.2); } else { s.fase = 'vira'; s.t = .2; } } else if (s.fase === 'vira') { s.fase = 'olha'; s.t = P.acaso(.8, 1.7); P.som('bloqueio', { vol: .4 }); } else { s.fase = 'costas'; s.t = P.acaso(1.3, 2.9) - P.dif * .5; }
        } else if (s.fase === 'aviso' && s.tic && s.t < s.tic) { s.tic = 0; P.som('tique', { tom: .9 }); }
        const frente = s.fase === 'olha' || s.fase === 'vira'; s.olha = amortecer(s.olha, frente ? 1 : s.fase === 'aviso' ? .16 : 0, 17, dt); cab.rotation.y = (1 - s.olha) * PI; feixe.visible = s.olha > .75; iris.material.color.set(frente ? '#d8432b' : s.fase === 'aviso' ? '#f0a63a' : '#58d6b0');
        P.por(0, s.z, 0); n.style.width = Math.min(1, s.ruido) * 100 + '%'; n.style.background = s.ruido > .7 ? 'var(--brasa)' : ''; P.placar(`${s.voltas}/${total}`);
      },
      nota: () => (s.voltas + s.melhor * .9) / (total - .4) - s.pegos * .06,
    };
  },
};

export const folego = {
  titulo: 'O tanque', dur: 34, armas: null,
  regra: 'Nade com `WASD`, pegue pérolas e volte à superfície, onde elas contam e você respira.\nAs do fundo valem 3 pontos, as outras valem 1. Se o ar acabar, você desmaia e perde as que está levando.',
  regraTq: 'Nade com a alavanca, pegue pérolas e volte à superfície, onde elas contam e você respira.\nAs do fundo valem 3 pontos, as outras valem 1. Se o ar acabar, você desmaia e perde as que está levando.', tq: { andar: true },
  montar(P) {
    const L = 2.1, H = 3.1, s = P.est; Object.assign(s, { x: 0, y: H - .35, vx: 0, vy: 0, ar: 1, leva: 0, pontos: 0, apaga: 0, perolas: [], peso: 0 }); const total = 18;
    P.camera([0, 1.7, -5.7], [0, 1.25, 0]); const a = P.ator; a.congelado = true;
    P.vox((v) => { const w = 44; for (const x of [-w - 2, w]) for (const z of [-13, 11]) v.box(x, 0, z, x + 2, 68, z + 2, '7A5026'); for (const y of [0, 66]) { v.box(-w - 2, y, -13, w + 2, y + 2, -11, 'A8743E'); v.box(-w - 2, y, 11, w + 2, y + 2, 13, 'A8743E'); } v.box(-w, 0, -11, w, 2, 11, (x, y, z) => ((x * 5 + z * 3) % 7 ? 'E2CB9D' : 'C9A877')); for (const [x, h] of [[-36, 16], [-20, 9], [30, 20], [14, 7]]) v.ellipsoid(x, 3, 5, 6, h / 2, 4, (q, y, z) => ((q + y + z) & 3 ? 'F0866A' : 'D8604B')); }, { size: .05, origin: 'none' });
    P.bloco(4.4, H, .02, '2E8C9A', { op: .2, sombra: false, pos: [0, H / 2 + .05, -.58] }); P.bloco(4.4, H, .02, '1D5A70', { op: .72, sombra: false, pos: [0, H / 2 + .05, .58] }); const sup = P.bloco(4.4, .03, 1.16, 'BFE8EC', { op: .5, sombra: false, pos: [0, H + .05, 0] });
    const lugares = [[-1.45, .4], [-.75, .35], [.1, .35], [.85, .4], [1.45, .45], [-1.2, 1.3], [.4, 1.25], [1.3, 1.6]];
    const nasce = (i) => { const [x, y] = lugares[i], v = y < .6 ? 3 : 1, g = P.grupo([x, y, 0]); P.vox((o) => { o.ellipsoid(0, 0, 0, 5, 2, 4, 'B8A9C9'); if (v === 1) o.line(0, 0, 0, 0, -9, 0, .8, .8, '3D8F7C'); }, { pai: g, origin: 'none' }); const tampa = P.grupo([0, .04, .09], g); P.vox((o) => o.ellipsoid(0, 0, -4, 5, 2, 4, 'D9CCE6'), { pai: tampa, origin: 'none' }); P.bloco(.08, .08, .08, v === 3 ? 'FFD98A' : 'FFF6DC', { luz: true, pai: g, pos: [0, .07, 0] }); return { g, tampa, x, y, v, f: P.acaso(0, 6), viva: true, t: 0 }; };
    lugares.forEach((_, i) => s.perolas.push(nasce(i)));
    const ex = P.extra('<div class="med"><div class="n"></div><label>Ar</label></div>'), n = ex.querySelector('.n'); let bolha = 0, T = 0, ang = 0, lado = 1; const eul = new THREE.Euler(0, 0, 0, 'YXZ'), meio = new THREE.Vector3();
    P.pose = () => { const k = Math.min(1, Math.hypot(s.vx, s.vy)), f = T * (4 + k * 5); P.osso('PernaD', Math.sin(f) * 30, 0, 0); P.osso('PernaE', -Math.sin(f) * 30, 0, 0); P.osso('BracoD', -90 - Math.cos(f * .5) * 70, 0, -20); P.osso('BracoE', -90 + Math.cos(f * .5) * 70, 0, 20); P.osso('AntebracoD', -12, 0, 0); P.osso('AntebracoE', -12, 0, 0); };
    const corpo = (dt) => { const v = Math.hypot(s.vx, s.vy); if (Math.abs(s.vx) > .15) lado = Math.sign(s.vx); ang = amortecer(ang, lado, 9, dt); a.rot = P.rot0 + ang * 1.5; a.grupo.rotation.x = amortecer(a.grupo.rotation.x, v > .15 ? limitar(PI / 2 - Math.atan2(s.vy, Math.abs(s.vx) + .15), .1, 2.7) * .8 : .15, 7, dt); meio.set(0, .62, 0).applyEuler(eul.set(a.grupo.rotation.x, a.rot, 0)); a.pos.copy(P.w(s.x, s.y, 0)).sub(meio); /* gira pelo centro do corpo, não pelos pés */ };
    P.rot0 = a.rot; corpo(.01);
    return {
      espera(dt) { T += dt; corpo(dt); },
      passo(dt, t) {
        T += dt; sup.position.y = H + .05 + Math.sin(T * 2) * .02; const corr = Math.sin(t * .55) * (.25 + P.dif * .55), prof = 1 - s.y / H;
        if (s.apaga > 0) { s.apaga -= dt; s.vx *= .95; s.vy = 1.1; } else { const d = P.jogo.entrada.direcao(true), ac = 6.5 - Math.min(2.6, s.leva * .22); s.vx += (-d.x * ac + corr) * dt; s.vy += (d.y * ac + (s.leva > 0 ? -.25 : .18)) * dt; }
        s.vx *= Math.exp(-3 * dt); s.vy *= Math.exp(-3 * dt); s.x = limitar(s.x + s.vx * dt, -L + .7, L - .7); s.y = limitar(s.y + s.vy * dt, .4, H - .1);
        const topo = s.y > H - .45; if (topo) { s.ar = Math.min(1, s.ar + dt * .85); if (s.leva && s.apaga <= 0) { s.pontos += s.leva; P.acerto(`+${s.leva}`, [s.x, H, -.3], 1 + s.leva * .04); P.som('coletar'); s.leva = 0; } } else if (s.apaga <= 0) s.ar -= dt * (.105 + P.dif * .035 + prof * .035);
        if (s.ar <= 0 && s.apaga <= 0) { s.apaga = 2.4; s.ar = 0; P.erro(s.leva ? 'Apagou! Perdeu a colheita' : 'Apagou!'); s.leva = 0; } if (s.ar < .28 && !topo && Math.floor(t * 2.5) !== Math.floor((t - dt) * 2.5)) P.som('tique', { tom: .5, vol: 2 });
        s.perolas.forEach((p, i) => { if (!p.viva) { if ((p.t -= dt) <= 0) s.perolas[i] = nasce(i); return; } p.f += dt * (1 + P.dif * .5); p.aberta = p.v === 1 || Math.sin(p.f) > -.35; p.tampa.rotation.x = amortecer(p.tampa.rotation.x, p.aberta ? .95 : 0, 12, dt); if (p.aberta && s.apaga <= 0 && Math.hypot(p.x - s.x, p.y - s.y) < .38) { p.viva = false; p.t = 9; s.leva += p.v; P.tirar(p.g); P.som('coletar', { tom: p.v === 3 ? 1.3 : 1 }); P.fala(`Leva ${s.leva}`, null, .5); P.fagulhas([p.x, p.y, 0], 'FFF6DC', 5, 1); } });
        if ((bolha -= dt) <= 0 && !topo) { bolha = .3; P.fagulhas([s.x, s.y + .3, -.1], 'BFE8EC', 1, .6); }
        corpo(dt); n.style.width = s.ar * 100 + '%'; n.style.background = s.ar < .28 ? 'var(--brasa)' : 'var(--musgo)'; P.placar(`${s.pontos}/${total}${s.leva ? ` (+${s.leva})` : ''}`); return s.pontos >= total;
      },
      nota: () => s.pontos / total,
    };
  },
};
