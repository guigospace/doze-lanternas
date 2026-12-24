// armas.js — lâminas (corte no ângulo), hastes (estocada em argolas), pontaria (arco, vento e respiração).
import { limitar } from '../../../core/util.js';
const PI = Math.PI, PASSO = .05;

export const laminas = {
  titulo: 'Varas de vidro', dur: 27, armas: 'sword1H',
  regra: 'Corte cada vara: mova o mouse rápido e em linha reta, na direção da linha âmbar.\nNão corte as varas cinza. Elas são de ferro e tiram ponto.',
  regraGp: "Corte cada vara: mova a alavanca direita (`R`) rápido e em linha reta, na direção da linha âmbar.\nNão corte as varas cinza. Elas são de ferro e tiram ponto.",
  regraTq: 'Corte cada vara: passe o dedo rápido e em linha reta, na direção da linha âmbar.\nNão corte as varas cinza. Elas são de ferro e tiram ponto.', tq: { olhar: true },
  montar(P) {
    P.por(.55, 0, -.12); P.camera([-.5, 1.75, -2.5], [-.15, 1.3, 1.4]);
    P.vox((v) => { v.box(-16, 0, -7, 16, 4, 7, '5E636B'); v.box(-3, 4, -3, 3, 26, 3, '7A5026'); v.box(-9, 26, -5, 9, 29, 5, 'A8743E'); }, { pos: [-.25, 0, 1.35] });
    const pal = P.grupo([-.25, 1.4, 1.35]); pal.rotation.y = PI;   // +x do grupo = direita da tela
    const s = P.est; Object.assign(s, { vara: null, feitas: 0, pontos: 0, n: 0 }); let entre = .15, ac = null, trava = 0; const total = 13, soltos = [];
    const rastro = P.bloco(1.5, .022, .01, 'FFF6DC', { luz: true, pai: pal, pos: [0, 0, .12] }); rastro.visible = false; let rt = 0;
    const nova = () => {
      const ferro = s.n > 1 && Math.random() < .2, ang = P.de([0, 45, 90, 135]) + P.acaso(-14, 14) * P.dif, g = P.grupo([0, 0, 0], pal); g.rotation.z = ang * PI / 180;
      const cor = ferro ? ['4A4F57', '6B727C'] : P.de([['4FB3BF', 'BFF0EE'], ['7FC7A0', 'D9F7DF'], ['C98AB8', 'F6DDF0']]);
      const met = [-1, 1].map((l) => P.vox((v) => { v.box(-2, l < 0 ? -20 : 0, -2, 2, l < 0 ? 0 : 20, 2, (x, y) => (x === -1 ? cor[1] : (y & 7) === 0 ? cor[1] : cor[0])); }, { pai: g, origin: 'none' }));
      if (!ferro) P.bloco(.62, .018, .02, 'F0A63A', { luz: true, pai: g, pos: [0, 0, .08] });
      s.vara = { g, met, ang, ferro, t: 0, lim: ferro ? 1.15 : 2.15 - P.dif * .85 }; s.n++;
    };
    const fecha = (solta) => { const v = s.vara; s.vara = null; entre = .32; if (solta) v.met.forEach((m, i) => soltos.push({ m, vy: .8, vx: i ? .9 : -.9, t: .6 })); lixo.push({ g: v.g, t: solta ? .6 : 0 }); s.feitas++; };
    const lixo = [];
    return {
      passo(dt) {
        for (const o of soltos) { o.vy -= 6 * dt; o.m.position.y += o.vx * dt; o.m.position.x += o.vy * dt * .3; o.m.rotation.z += o.vx * 4 * dt; }
        for (let i = lixo.length - 1; i >= 0; i--) if ((lixo[i].t -= dt) <= 0) { P.tirar(lixo[i].g); lixo.splice(i, 1); }
        if ((rt -= dt) <= 0) rastro.visible = false; trava -= dt;
        const { dx, dy } = P.mouse, m = Math.hypot(dx, dy), v0 = m / Math.max(dt, .004);   // px/s: não depende do FPS
        if (v0 > 750 && trava <= 0) { ac ??= { x: 0, y: 0, c: 0, q: 0 }; ac.x += dx; ac.y -= dy; ac.c += m; ac.q = 0; } else if (v0 < 220 && ac && (ac.q += dt) > .05) ac = null;   // a tela de toque pode mandar menos leituras do que quadros
        let corte = null; if (ac && Math.hypot(ac.x, ac.y) > 130) { corte = Math.atan2(ac.y, ac.x) * 180 / PI; const reto = Math.hypot(ac.x, ac.y) / ac.c; ac = null; trava = .3; if (reto < .8) corte = null; }
        if (corte !== null) { P.ator.tocar('Attack', { vel: 2 }); P.som('golpe'); rastro.visible = true; rastro.rotation.z = corte * PI / 180; rt = .13; }
        const v = s.vara;
        if (!v) { if ((entre -= dt) <= 0) { if (s.feitas >= total) return true; nova(); } return; }
        v.t += dt; v.g.scale.setScalar(Math.min(1, v.t * 7));
        if (corte !== null) {
          if (v.ferro) { P.som('bloqueio'); P.erro('Ferro!', [-.25, 1.4, 1.2]); s.pontos -= .5; fecha(false); return; }
          let d = Math.abs(corte - v.ang) % 180; d = Math.min(d, 180 - d); s.ult = d;
          if (d < 11) { s.pontos++; P.acerto('Limpo!', [-.25, 1.4, 1.2], 1.2); fecha(true); } else if (d < 27) { s.pontos += .6; P.acerto('Cortou', [-.25, 1.4, 1.2]); fecha(true); } else { P.erro('Estilhaçou', [-.25, 1.4, 1.2]); fecha(false); }
        } else if (v.t > v.lim) { if (v.ferro) P.som('tique'); else { P.erro('Passou'); } if (v.ferro) s.ferros = (s.ferros || 0) + 1; fecha(false); }
        P.placar(`${Math.min(s.feitas, total)}/${total}`);
      },
      nota: () => s.pontos / Math.max(1, total - (s.ferros || 0)),
    };
  },
};

export const hastes = {
  titulo: 'Argolas ao vento', dur: 26, armas: 'spear',
  regra: 'Acerte 9 argolas com a lança. O mouse sobe e desce a mira, e o clique (ou `Espaço`) dá o golpe.\nAtaque um pouco antes de a argola chegar à mira, porque errar tira ponto.',
  regraGp: "Acerte 9 argolas com a lança. `R` sobe e desce a mira, e `RT` (ou `Espaço`) dá o golpe.\nAtaque um pouco antes de a argola chegar à mira, porque errar tira ponto.",
  regraTq: 'Acerte 9 argolas com a lança. Arraste o dedo para subir e descer a mira, e toque em Golpe.\nAtaque um pouco antes de a argola chegar à mira, porque errar tira ponto.', tq: { olhar: true, botoes: [['Mouse0', 'Golpe', 'g']] },
  montar(P) {
    P.por(.35, -.2); P.camera([-.75, 1.95, -2.7], [0, 1.35, 2]);
    P.vox((v) => { for (const x of [-34, 32]) v.box(x, 0, -1, x + 3, 54, 2, (a, y) => (y % 9 ? '7A5026' : '6B4423')); v.box(-36, 54, -2, 37, 58, 3, 'A8743E'); }, { size: PASSO, pos: [0, 0, 2] });
    const s = P.est; Object.assign(s, { h: 1.3, argolas: [], pontos: 0, erros: 0, atraso: .2 }); const total = 9;
    const mira = P.grupo([0, 1.3, 1.95]); for (const [w, h] of [[.16, .02], [.02, .16]]) P.bloco(w, h, .02, 'D8432B', { luz: true, pai: mira }); P.bloco(.045, .045, .03, 'FFF6DC', { luz: true, pai: mira });
    const nova = (i) => {
      const y = [1.0, 1.4, 1.8][i] + P.acaso(-.08, .08), r = .2 - P.dif * .05, g = P.grupo([0, 2.72, 2]), c = 2.72 - y;
      P.bloco(.012, c - r, .012, 'E2CB9D', { pai: g, pos: [0, -(c - r) / 2, 0] });
      const a = P.vox((v) => { const R = r / .025; for (let x = -9; x <= 9; x++) for (let k = -9; k <= 9; k++) { const d = Math.hypot(x, k); if (d >= R - 1 && d < R + 1) v.box(x, k, -1, x + 1, k + 1, 1, (x + k) & 3 ? 'F0A63A' : 'FFD98A', true); } }, { pai: g, origin: 'center', pos: [0, -c, 0] });
      return { g, a, y, c, r, amp: P.acaso(.55, .85) + P.dif * .15, w: P.acaso(1.5, 2.1) + P.dif * .9, f: P.acaso(0, 6), t: 0 };
    };
    s.xy = (g, t = 0) => { const a = Math.sin(g.f + g.w * t) * Math.min(.62, g.amp / g.c); return [Math.sin(a) * g.c, 2.72 - Math.cos(a) * g.c]; };
    for (let i = 0; i < 3; i++) s.argolas.push(nova(i)); let golpe = 0, volta = 0; const mexe = (dt) => { for (const g of s.argolas) { g.f += g.w * dt; g.g.rotation.z = Math.sin(g.f) * Math.min(.62, g.amp / g.c); g.t += dt; g.g.scale.setScalar(Math.min(1, .2 + g.t * 4)); } s.h = limitar(s.h - P.mouse.dy * .0032, .75, 2.05); mira.position.y = s.h; };
    P.pose = () => { const k = golpe > 0 ? 1 - golpe / s.atraso : volta > 0 ? volta / .28 : 0, inc = (s.h - 1.3) * 42; P.osso('Tronco', -inc * .35 + 6 * k, 0, 0, .8); P.osso('BracoD', -48 - inc - 34 * k, 0, 0); P.osso('AntebracoD', -46 + 42 * k, 0, 0); P.osso('BracoE', -46 - inc, 0, -14); P.osso('AntebracoE', -34, 0, 0); };
    return {
      espera: mexe,
      passo(dt) {
        mexe(dt); volta -= dt;
        if (golpe > 0) { if ((golpe -= dt) <= 0) {
          volta = .28; let m = null, md = 9; s.argolas.forEach((g, i) => { const [x, y] = s.xy(g), d = Math.hypot(x, y - s.h) / g.r; if (d < md) { md = d; m = i; } });
          if (md < .92) { const g = s.argolas[m]; s.pontos += md < .5 ? 1 : .8; P.acerto(md < .5 ? 'Em cheio!' : 'Fisgou', [0, s.h, 1.9], 1.1); P.tirar(g.g); s.argolas[m] = nova(m); } else { s.erros++; P.erro('Vazio'); }
        } } else if (volta <= 0 && (P.aperta('Mouse0') || P.aperta('Space'))) { golpe = s.atraso; P.som('golpe', { tom: 1.2 }); P.ator.tocar('Attack', { vel: 1.8 }); }
        P.placar(`${Math.floor(s.pontos)}/${total}`); return s.pontos >= total;
      },
      nota: () => s.pontos / total - s.erros * .04,
    };
  },
};


export const pontaria = {
  titulo: 'Alvos e vento', dur: 32, armas: [null, 'bow'],
  regra: 'Você tem 8 flechas: mire com o mouse, segure o clique até puxar tudo e solte.\nO vento leva a flecha para o lado da fita, então mire um pouco para o outro lado. Segure `Shift` para tremer menos.',
  regraGp: "Você tem 8 flechas: mire com `R`, segure `RT` até puxar tudo e solte.\nO vento leva a flecha para o lado da fita, então mire um pouco para o outro lado. Segure `Shift` para tremer menos.", gp: { LB: 'ShiftLeft', LT: 'ShiftLeft' },
  regraTq: 'Você tem 8 flechas: arraste para mirar, segure Puxar até o fim e solte. Dá para mirar com o mesmo dedo.\nO vento leva a flecha para o lado da fita, então mire um pouco para o outro lado. Segure Fôlego para tremer menos.', tq: { olhar: true, sens: .7, botoes: [['ShiftLeft', 'Fôlego', 'g e'], ['Mouse0', 'Puxar', 'g']] },
  montar(P) {
    P.armas('bow'); P.por(.1, 0); const s = P.est; Object.assign(s, { yaw: 0, pit: 0, vento: 0, puxa: 0, ar: 1, flechas: 8, pontos: 0, alvos: [], voo: [], cx: 0, cy: 0 });
    const ex = P.extra('<div class="med"><div class="n ar"></div><label>Fôlego</label></div>'), ar = ex.querySelector('.ar'), mira = P.mira(), OLHO = [-.5, 1.75, -1.7];
    const alvo = (i) => {
      const g = P.grupo([0, 1.05 + i * .62, 4.6 + i * .5]), r = 12 - Math.round(P.dif * 3);
      P.vox((v) => v_disco(v, r, (d) => (d < r * .3 ? 'D8432B' : d < r * .62 ? 'F4E4C4' : (d < r * .84 ? '3E5C8A' : 'E2CB9D'))), { pai: g, origin: 'center' });
      P.bloco(3.4, .03, .03, '7A5026', { pos: [0, 1.05 + i * .62 - r * .025 - .04, 4.65 + i * .5] });
      return { g, r: r * .025, f: P.acaso(0, 6), w: (.35 + i * .16) * (1 + P.dif * .8), amp: 1.35, cai: 0 };
    };
    for (let i = 0; i < 3; i++) s.alvos.push(alvo(i));
    P.vox((v) => { v.box(-1, 0, -1, 1, 92, 1, 'A8743E'); }, { pos: [-1.5, 0, 2.4] }); const fita = P.grupo([-1.5, 2.25, 2.4]), pan = [0, 1, 2, 3].map((i) => P.bloco(.15, .1, .02, i % 2 ? 'F4E4C4' : 'D8432B', { pai: fita, pos: [0, 0, 0] }));
    const sopra = () => { s.vento = P.acaso(.25, 1) * (Math.random() < .5 ? -1 : 1) * (.28 + P.dif * .42); P.som('vento', { vol: .5 }); }; sopra();
    s.desvio = () => s.vento;   // metros para a direita da tela no plano do alvo
    s.direcao = () => { const y = s.yaw + s.cx, p = s.pit + s.cy; return [-Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)]; };
    let T = 0; const segue = (dt) => {
      T += dt; const pr = P.segura('ShiftLeft') && s.ar > 0; s.ar = limitar(s.ar + (pr ? -.42 : .2) * dt, 0, 1); const b = (pr ? .12 : 1) * (.016 + P.dif * .014) * (1 + (s.puxa >= 1 ? .3 : 0));
      s.cx = Math.sin(T * 1.7) * b; s.cy = Math.sin(T * 2.6 + 1) * b * .8; s.yaw = limitar(s.yaw + P.mouse.dx * .0014, -.6, .6); s.pit = limitar(s.pit - P.mouse.dy * .0014, -.3, .5);
      const d = s.direcao(); P.camera(OLHO, [OLHO[0] + d[0] * 5, OLHO[1] + d[1] * 5, OLHO[2] + d[2] * 5]); ar.style.width = s.ar * 100 + '%'; ar.style.background = s.ar < .25 ? 'var(--brasa)' : '';
      pan.forEach((m, i) => { m.position.set(-s.vento * (i + .6) * .3, -.05 * i * (1 - Math.abs(s.vento)) * 1.6 + Math.sin(T * 9 - i) * .03, 0); });
      for (const a of s.alvos) { a.f += a.w * dt; a.g.position.x = Math.sin(a.f) * a.amp; if (a.cai > 0) { a.cai -= dt; a.g.rotation.x = a.cai > 0 ? Math.min(PI / 2, (1 - a.cai) * 8) : 0; } }
    };
    P.pose = () => { P.ator.rot = (P.rotBase ??= P.ator.rot) - s.yaw; P.osso('Tronco', -s.pit * 40, 0, 0); };
    P.ator.tocar('Aim', { manter: true });
    return {
      espera: segue,
      passo(dt) {
        segue(dt); const seg = P.segura('Mouse0') || P.segura('Space'); mira.style.transform = `scale(${1.7 - s.puxa * .8})`;
        if (s.flechas > 0) { if (seg) { if (!s.puxa) P.som('interagir', { vol: .4 }); s.puxa = Math.min(1, s.puxa + dt * 1.5); } else if (s.puxa > 0) {
          const d = s.direcao(), al = s.alvos[1], k = (al.g.position.z - OLHO[2]) / d[2], f = s.puxa; s.puxa = 0; s.flechas--; P.som('arco'); P.ator.tocar('Attack', { vel: 1.5 }).then(() => P.valendo && P.ator.tocar('Aim', { manter: true }));
          const m = P.vox((v) => { v.box(0, 0, 0, 1, 1, 26, 'E2CB9D'); v.box(-1, 0, 0, 2, 1, 5, 'D8432B'); }, { origin: 'center', pos: [0, 1.4, .4] });
          s.voo.push({ m, d, f, t: 0, dur: .3 + .15 / f, v: s.vento, k }); sopra();
        } }
        for (let i = s.voo.length - 1; i >= 0; i--) {
          const f = s.voo[i], u0 = f.t / f.dur; f.t += dt; const u = Math.min(1, f.t / f.dur), P1 = (z) => { const k = (z - OLHO[2]) / f.d[2], r = (z - .4) / 5; return [OLHO[0] + f.d[0] * k - f.v * r, OLHO[1] + f.d[1] * k - (1 - f.f) * 2.4 * r, z]; };
          const z0 = .4 + u0 * 6.4, z = .4 + u * 6.4, a = P1(z), mist = Math.min(1, u * 3); f.m.position.set(a[0] * mist, a[1] * mist + 1.4 * (1 - mist), z); let bateu = false;
          for (const al of s.alvos) { const q = al.g.position; if (al.cai > 0 || q.z < z0 || q.z > z) continue; const b = P1(q.z), e = Math.hypot(b[0] - q.x, b[1] - q.y) / al.r; if (e < 1.05) { bateu = true; s.pontos += e < .34 ? 1 : e < .68 ? .85 : .6; al.cai = 1.1; P.acerto(e < .34 ? 'Na mosca!' : e < .68 ? 'Bom tiro' : 'Raspou', [q.x, q.y, q.z], e < .34 ? 1.3 : 1); break; } }
          if (bateu || u >= 1) { if (!bateu) P.erro(f.f < .8 ? 'Sem força' : 'O vento levou'); P.tirar(f.m); s.voo.splice(i, 1); }
        }
        P.placar(`${s.flechas} flechas`); return s.flechas <= 0 && !s.voo.length;
      },
      nota: () => s.pontos / 7,
    };
  },
};
function v_disco(v, r, cor) { for (let x = -r; x < r; x++) for (let y = -r; y < r; y++) { const d = Math.hypot(x + .5, y + .5); if (d < r) v.box(x, y, 0, x + 1, y + 1, 2, cor(d)); } }
