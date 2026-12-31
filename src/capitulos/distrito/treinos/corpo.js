// corpo.js — agilidade (engenho de obstáculos), furtividade (olho-vigia), fôlego (tanque de pérolas).
import { semArredores } from '../arredores.js';
import * as THREE from 'three';
import { limitar, amortecer } from '../../../core/util.js';
const PI = Math.PI;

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
          s.melhor = Math.max(s.melhor, (s.z - Z0) / (Z1 - Z0)); if (s.z >= Z1) { s.voltas++; s.melhor = 0; P.acerto('Pino solto!', [0, 1, Z1 + .4], 1 + s.voltas * .1); P.ator.tocar('PickUp'); if (s.voltas >= total) return true; s.volta = 2.6; s.fase = 'costas'; s.t = 3.2; s.ruido = 0; }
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

/** Paredes e fundo do poço por distrito: [pedra, pedra escura, musgo, água]. */
const POCO = { 4: ['7C8C86', '55665F', 'D8604B', 0x0f5566], 11: ['A9C8D8', '7FA3B8', 'E4F4FA', 0x1b5a80], 8: ['7A6A78', '564A58', '8E6BB0', 0x33306a] }, PADRAO = ['8A8172', '5E574E', '55704A', 0x0e4a58];
export const folego = {
  titulo: 'O mergulho', dur: 46, armas: null,
  regra: 'Nade com `WASD`, pegue o que brilha e desvie das pedras. O que está mais fundo vale mais.\nVolte à tona antes de o ar acabar: só conta o que chegar lá em cima.',
  regraTq: 'Nade com a alavanca, pegue o que brilha e desvie das pedras. O que está mais fundo vale mais.\nVolte à tona antes de o ar acabar: só conta o que chegar lá em cima.', tq: { andar: true },
  montar(P) {
    // o poço cortado ao meio e visto de lado: tudo acontece no plano x/y e a câmera, sempre de frente, só sobe e desce. Não há parede da frente.
    const BASE = -46, FUNDO = 12, X = 3.4, FOV = 32, total = 16, s = P.est, a = P.ator, cam = P.jogo.camera, [c1, c2, c3, agua] = POCO[P.distrito] || PADRAO; Object.assign(s, { x: 1.9, y: 0, vx: 0, vy: 0, ar: 1, leva: 0, pontos: 0, apaga: 0, itens: [], tonto: 0 }); a.congelado = true;
    const poco = P.grupo([0, BASE, 0]), cx = (x, y, z, w, h, d, cor, o) => P.bloco(w, h, d, cor, { luz: true, sombra: false, pai: poco, pos: [x, y, z], ...o }), pedra = [], mar = new THREE.Color(agua), C = new THREE.Color();
    /** Cor da pedra na profundidade: quanto mais fundo, mais escura e mais da cor da água. Acima da tona, a cor é a da pedra. */
    const tom = (cor, y, k = 1) => { C.set('#' + cor); if (y < .3) C.lerp(mar, limitar(.22 - y / FUNDO * .4, .22, .62)); return C.multiplyScalar(limitar(1 + y / FUNDO * .5, .45, 1) * k); }, hex = (cor, y) => tom(cor, y).getHexString(), por = (x, y, z, w, h, d, cor, k) => pedra.push([x, y, z, w, h, d, tom(cor, y, k).clone()]), qual = () => { const r = Math.random(); return r < .035 ? c3 : r < .4 ? c2 : c1; };
    for (let y = 1.32, i = 0; y > -FUNDO - 4.6; y -= .42, i++) {
      const f = i & 1; if (y > -FUNDO - .6) for (let u = -X - .3; u < X + .5; u += .56) por(u + f * .28, y, 1.75 + P.acaso(0, .1), .565, .425, .5, Math.random() < .3 ? c2 : c1, P.acaso(.74, .84));   // parede de trás, lisa e sem musgo, para o mergulhador sobressair
      for (const lado of [-1, 1]) { if (y > -FUNDO - .6) for (let j = 0; j < 2; j++) por(lado * (X + .3 + j * .56 + (j ? 0 : P.acaso(0, .08))), y, .4 + P.acaso(-.06, .06), .565, .425, 2.6, qual(), P.acaso(.88, 1.12)); for (let j = y > -FUNDO - .6 ? 2 : 0; j < 14; j++) por(lado * (X + .3 + j * .56), y, .5, .57, .43, 2.4, Math.random() < .07 ? c2 : '5A4636', P.acaso(.42, .52)); }   // corte: pedra e, atrás dela, terra
      if (y <= -FUNDO - .6) for (let u = -X; u < X + .1; u += .56) por(u, y, .5, .57, .43, 2.4, '8A7350', P.acaso(.5, .6));
    }
    for (let u = -X; u <= X + .1; u += .4) for (let j = 0; j < 6; j++) por(u, -FUNDO - .5 + P.acaso(-.07, .1), -.6 + j * .45, .41, .5, .46, Math.random() < .1 ? c2 : 'E0C08A', P.acaso(1.05, 1.3));
    for (const lado of [-1, 1]) por(lado * (X + .62), 1.66, .4, 1.5, .3, 2.9, c1, 1.15);
    const ceu = cx(0, 4.2, 4, 26, 8, .1, 'BFE3EE'), brilho = cx(0, .3, -.1, X * 2, .05, .04, 'F2FFFB', { op: .85 }), tona = cx(0, .28, .5, X * 2, .03, 2.2, 'A9DDE0', { op: .35 }); ceu.material.fog = brilho.material.fog = false; cx(-2.9, -4, 1.3, .07, 12, .07, 'A8743E');
    for (const [x, w] of [[-2.1, .5], [-.9, .28], [.7, .7], [2.2, .34]]) { const r = cx(x - .4, -3.5, 1.2, w, 7.8, .02, 'BFF2EA', { op: .1 }); r.material.blending = THREE.AdditiveBlending; r.rotation.z = .1; }
    // pedras que saem das paredes, uma de cada lado: é preciso desviar
    const pedras = []; for (let i = 0; i < 6; i++) { const lado = i % 2 ? 1 : -1, y = -2.3 - i * 1.6, w = P.acaso(1.9, 2.7), h = .56; pedras.push({ x: lado * (X - w / 2), y, w, h }); const n = Math.round(w / .42), l = w / n; for (let k = 0; k < n; k++) { const px = lado * (X - (k + .5) * l), fim = k === n - 1 ? .8 : 1; por(px, y - .06, .4, l * 1.01, (h - .1) * fim, 2.1, k & 1 ? c2 : c1, P.acaso(1.02, 1.2)); por(px, y + h / 2 - .06, .4, l * 1.01, .14, 2.16, c3, P.acaso(1.25, 1.5)); } }
    // clarão suave atrás do mergulhador: ele nunca some contra a pedra
    const halo = new THREE.Mesh(new THREE.RingGeometry(.01, 2.5, 32, 10), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide })), hc = [], hp = halo.geometry.attributes.position; for (let i = 0; i < hp.count; i++) { const k = (1 - Math.min(1, Math.hypot(hp.getX(i), hp.getY(i)) / 2.5)) ** 2; hc.push(.07 * k, .15 * k, .15 * k); } halo.geometry.setAttribute('color', new THREE.Float32BufferAttribute(hc, 3)); halo.renderOrder = 1; poco.add(halo);
    // tudo isso numa malha só, com as faces de baixo e dos lados mais escuras
    const geo = new THREE.BoxGeometry(1, 1, 1), sombra = [.7, .7, 1.12, .5, .92, .92], cv = []; for (const k of sombra) for (let i = 0; i < 4; i++) cv.push(k, k, k); geo.setAttribute('color', new THREE.Float32BufferAttribute(cv, 3)); const matP = new THREE.MeshBasicMaterial({ vertexColors: true }), parede = new THREE.InstancedMesh(geo, matP, pedra.length), M4 = new THREE.Matrix4(); pedra.forEach(([x, y, z, w, h, d, cor], i) => { parede.setMatrixAt(i, M4.makeScale(w, h, d).setPosition(x, y, z)); parede.setColorAt(i, cor); }); parede.frustumCulled = false; poco.add(parede);
    const alga = []; for (let i = 0; i < 9; i++) { const g = P.grupo([-3 + i * .75 + P.acaso(-.2, .2), -FUNDO - .3, P.acaso(.7, 1.3)], poco), n = 3 + i * 5 % 4; for (let k = 0; k < n; k++) { const b = P.bloco(.13, .36, .13, hex(i & 1 ? '6FBF7A' : '4E9A6A', -FUNDO + 3 + k), { luz: true, sombra: false, pai: g, pos: [0, .2 + k * .34, 0] }); alga.push({ b, k, f: i }); } }
    const nasce = (y, v, lado) => { for (let t = 0; t < 60; t++) { const x = t < 30 ? lado * P.acaso(.3, X - .6) : P.acaso(-X + .6, X - .6); if (pedras.some((q) => Math.abs(q.y - y) < .8 && Math.abs(q.x - x) < q.w / 2 + .5) || s.itens.some((q) => Math.hypot(q.x - x, q.y - y) < .9)) continue; const g = P.grupo([x, y, 0], poco), k = v === 3 ? 1.35 : 1; P.bloco(.19 * k, .19 * k, .19 * k, v === 3 ? 'FFD27A' : 'FFF6DC', { luz: true, sombra: false, pai: g }).material.fog = false; P.bloco(.42 * k, .42 * k, .42 * k, v === 3 ? 'FFB84A' : 'E8F6E8', { luz: true, sombra: false, op: .28, pai: g }).material.fog = false; s.itens.push({ g, x, y, v, f: P.acaso(0, 6) }); return; } };
    for (let i = 0; i < 6; i++) nasce(-2.2 - i * 1.05, 1, i % 2 ? -1 : 1); for (let i = 0; i < 6; i++) nasce(-8.9 - (i % 3) * 1.1, 3, i % 2 ? -1 : 1); s.pedras = pedras;
    // dentro d'água, a neblina e o fundo são da água; tudo volta ao sair (a lente quem devolve é o palco)
    const f = P.cena.fog, bg = P.cena.background, foto = f && { cor: f.color.clone(), near: f.near, far: f.far, density: f.density }, azul = new THREE.Color(agua), fundo = azul.clone(); P.cena.background = fundo; cam.fov = FOV; cam.updateProjectionMatrix();
    const veu = P.el('tr-agua', ''), ex = P.extra(`<div class="tr-bolhas" role="img" aria-label="Ar">${'<i></i>'.repeat(8)}</div>`), bol = [...ex.querySelectorAll('i')]; const mostra = semArredores(P.cena); P.aoSair = () => { mostra(); halo.geometry.dispose(); halo.material.dispose(); parede.dispose(); geo.dispose(); matP.dispose(); if (f) { f.color.copy(foto.cor); if (foto.near !== undefined) { f.near = foto.near; f.far = foto.far; } if (foto.density !== undefined) f.density = foto.density; } P.cena.background = bg; };
    let T = 0, bolha = 0, bate = 0, incl = .1, vira = 1, lado = 1, emb = .25, topo = 0, mede = 0; const eul = new THREE.Euler(0, 0, 0, 'YXZ'), meio = new THREE.Vector3(), tela = new THREE.Vector3();
    P.pose = () => { const k = limitar(Math.hypot(s.vx, s.vy) / 2, .3, 1), w = T * (3 + k * 7); P.osso('PernaD', Math.sin(w) * 28 * k, 0, 0); P.osso('PernaE', -Math.sin(w) * 28 * k, 0, 0); if (k < .4) { P.osso('BracoD', -35 + Math.sin(T * 2) * 20, 0, 50); P.osso('BracoE', -35 - Math.sin(T * 2) * 20, 0, -50); } else { const b = (Math.sin(T * 4) + 1) / 2; P.osso('BracoD', -172 + b * 95, 0, 8 + b * 34); P.osso('BracoE', -172 + b * 95, 0, -8 - b * 34); } P.osso('Cabeca', -22 * k, 0, 0); };
    const corpo = (dt) => {
      const v = Math.hypot(s.vx, s.vy); if (Math.abs(s.vx) > .3) lado = Math.sign(s.vx); vira = amortecer(vira, lado, 9, dt); incl = amortecer(incl, v > .5 && s.apaga <= 0 ? PI / 2 - Math.atan2(s.vy, Math.abs(s.vx)) : .12, 7, dt);
      a.rot = P.rot0 + PI - vira * 1.25; /* vira de perfil passando de frente para a câmera */ a.grupo.rotation.x = incl; meio.set(0, .8, 0).applyEuler(eul.set(incl, a.rot, 0)); a.pos.copy(P.w(s.x, BASE + s.y, 0)).sub(meio);
      if ((mede -= dt) <= 0) { mede = .25; const q = ex.closest('.tr')?.getBoundingClientRect(); if (q?.height) { const alta = q.top + q.bottom < innerHeight; topo = alta ? limitar(q.bottom / innerHeight, 0, .5) : 0; emb = alta ? 0 : limitar(1 - q.top / innerHeight, 0, .5); } }   // o painel fica embaixo no computador e em cima no toque: o mergulhador fica no meio do que sobra
      const alto = Math.max(6.8, (X * 2 + 1.2) / cam.aspect), D = alto / 2 / Math.tan(FOV * PI / 360), y = BASE + limitar(s.y + (topo - emb) * alto / 2, -FUNDO - .9 + alto * (.5 - emb), 2.3 - alto * (.5 - topo) - topo * .8); P.camera([0, y, -D], [0, y, 0], 7, dt);
      const k = limitar(-s.y / FUNDO, 0, 1); fundo.copy(azul).multiplyScalar(1 - k * .5); if (f) { f.color.copy(fundo); if (f.near !== undefined) { f.near = D; f.far = D + 9; } else f.density = .008; }
      tela.copy(P.w(s.x, BASE + s.y, 0)).project(cam); veu.style.setProperty('--mx', ((tela.x + 1) * 50).toFixed(1) + '%'); veu.style.setProperty('--my', ((1 - tela.y) * 50).toFixed(1) + '%');
      halo.position.set(s.x, s.y, 1.25); halo.visible = s.y < -.8; for (const q of alga) q.b.position.x = Math.sin(T * 1.3 + q.k * .5 + q.f) * q.k * .07; brilho.position.y = .3 + Math.sin(T * 1.7) * .03; tona.position.y = brilho.position.y - .02; for (const q of s.itens) { q.g.position.y = q.y + Math.sin(T * 1.6 + q.f) * .06; q.g.rotation.y = T + q.f; } };
    P.rot0 = a.rot; corpo(.01);
    return {
      espera(dt) { T += dt; corpo(dt); },
      passo(dt, t) {
        T += dt; if (t > 2) ex.closest('.tr').classList.add('limpo'); const fundoJa = s.y < -.35, d = P.jogo.entrada.direcao(true), corr = Math.sin(T * .7) * (.15 + P.dif * .6) * (fundoJa ? 1 : 0), ac = 8.2 * (1 - Math.min(.25, s.leva * .02));
        if (s.apaga > 0) { s.apaga -= dt; s.vy += (2.6 - s.vy) * Math.min(1, dt * 4); } else { s.vx += (-d.x * ac + corr) * dt; s.vy += (d.y * ac + (fundoJa ? .25 : 0)) * dt; s.vy *= Math.exp(-3 * dt); } s.vx *= Math.exp(-3 * dt);
        const y0 = s.y, sx = Math.abs(Math.sin(incl)), rx = .3 + sx * .4, ry = .32 + (1 - sx) * .4; s.x = limitar(s.x + s.vx * dt, -X + rx, X - rx); s.y = limitar(s.y + s.vy * dt, -FUNDO + .35, 0); s.tonto = Math.max(0, s.tonto - dt);
        for (const q of pedras) {   // encostou: sai pelo lado mais perto; se veio com força, perde um pouco de ar
          const ox = q.w / 2 + rx - Math.abs(s.x - q.x), oy = q.h / 2 + ry - Math.abs(s.y - q.y); if (ox <= 0 || oy <= 0) continue; let forte; const px = q.x > 0 ? -1 : 1;
          if (s.apaga > 0 || ox < oy) { forte = s.vx * px < -1.3; if (s.apaga > 0) s.x += px * Math.min(ox, 4 * dt); else s.x += px * ox; if (s.vx * px < 0) s.vx = 0; } else { const py = Math.sign(s.y - q.y) || 1; forte = s.vy * py < -1.3; s.y += py * oy; if (s.vy * py < 0) s.vy = 0; }
          if (forte && !s.tonto && s.apaga <= 0) { s.tonto = 1.2; s.ar -= .04; P.tremer(.07); P.som('dano', { vol: .35 }); P.fala('Cuidado com a pedra!', false, .8); P.fagulhas([s.x, BASE + s.y, -.3], 'BFE8EC', 12, 1.4); }
        }
        if (!fundoJa) {
          s.ar = Math.min(1, s.ar + dt * .75); if (s.leva && s.apaga <= 0) { s.pontos += s.leva; P.acerto(`+${s.leva}`, [s.x, BASE + .3, -.3], 1 + s.leva * .04); P.som('agua', { vol: .6 }); s.leva = 0; }
        } else if (s.apaga <= 0) s.ar -= dt * (.05 + P.dif * .02 - s.y / FUNDO * .014);
        if (y0 > -.35 && s.y <= -.35) { P.som('agua'); P.fagulhas([s.x, BASE + .3, -.2], 'DDF6F4', 14, 1.6); }
        if (s.ar <= 0 && s.apaga <= 0) { s.apaga = 6; s.ar = 0; P.erro(s.leva > 1 ? 'O ar acabou! Você largou metade' : 'O ar acabou!'); s.leva = Math.floor(s.leva / 2); } if (s.apaga > 0 && s.y > -.3) s.apaga = Math.min(s.apaga, .4);
        // o corpo avisa: o coração acelera e a vista escurece
        const falta = limitar((.55 - s.ar) / .55, 0, 1); veu.style.setProperty('--fecha', (fundoJa ? Math.max(.12, falta) : falta * .5).toFixed(2)); if (fundoJa && (bate -= dt) <= 0) { bate = 1.05 - falta * .62; const v = .1 + falta * .3; P.jogo.audio.nota(62, .13, { f2: 42, vol: v }); P.jogo.audio.nota(54, .15, { f2: 36, vol: v * .8, em: .17 }); }
        const n = Math.ceil(s.ar * 8 - .01); bol.forEach((b, i) => b.classList.toggle('foi', i >= n));
        s.itens = s.itens.filter((q) => { if (s.apaga > 0 || Math.hypot(q.x - s.x, q.y - s.y) > .72) return true; s.leva += q.v; P.tirar(q.g); P.som('coletar', { tom: q.v === 3 ? 1.3 : 1 }); P.fagulhas([q.x, BASE + q.y, -.2], q.v === 3 ? 'FFD27A' : 'FFF6DC', 8, .9); return false; });
        if (fundoJa && (bolha -= dt) <= 0) { bolha = P.acaso(.25, .6); const b = P.bloco(.08, .08, .08, 'DDF6F4', { luz: true, sombra: false, op: .7, pai: poco, pos: [s.x + P.acaso(-.15, .15), s.y + .3, -.3] }); (s.sobem ??= []).push(b); } if (s.sobem) s.sobem = s.sobem.filter((b) => { b.position.y += dt * 1.9; b.position.x += Math.sin(T * 7 + b.position.y * 3) * dt * .25; if (b.position.y < .2) return true; P.tirar(b); return false; });
        corpo(dt); P.placar(`${s.pontos} de ${total}${s.leva ? ` (levando ${s.leva})` : ''}`); return s.pontos >= total;
      },
      nota: () => s.pontos / total,
    };
  },
};
