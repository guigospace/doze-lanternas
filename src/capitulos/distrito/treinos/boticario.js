// boticario.js — Medicina: ler a receita, guardar na memória e montar o remédio no pilão.
import * as THREE from 'three';
import { Voxels } from 'guigo-voxel-engine';
import { limitar, amortecer } from '../../../core/util.js';
import './boticario.css';
const PI = Math.PI, X = [1.36, .95, .54, -.54, -.95, -1.36], ALT = .9, FUNDO = .74, PILAO = [0, .76, .6], ESPIAR = .2;   // +x = esquerda da tela

/** Os seis ingredientes: cada um tem silhueta própria, para não depender da cor. */
const ING = [
  { nome: 'Mel', cor: 'F0A63A', d: (v) => { v.cylinder(0, 0, 0, 9, (y) => (y < 1 || y > 7 ? 4.6 : 5.8), (x, y) => (y > 2 && y < 6 ? 'FFC54A' : 'E0902A')); v.cylinder(0, 0, 9, 11, 5, 'F4E4C4'); v.cylinder(0, 0, 11, 13, 3.4, 'C9762A'); } },
  { nome: 'Raiz', cor: '9A5B2E', d: (v) => { const c = (x, y) => (y % 3 ? '9A5B2E' : '70401F'); v.line(0, 9, 0, 0, 15, 0, 2.8, 1.6, c); v.line(0, 10, 0, -6, 0, 0, 2.4, .8, c); v.line(0, 10, 0, 6, 1, 1, 2.4, .8, c); v.line(-1, 12, 0, -7, 9, 0, 1.2, .6, c); v.line(1, 13, 0, 7, 11, 0, 1.2, .6, c); } },
  { nome: 'Folha', cor: '4F9A3C', d: (v) => { for (let y = 0; y < 17; y++) { const l = y < 4 ? 0 : Math.round(Math.sin((y - 3) / 14 * PI) * 6.4); for (let x = -l; x <= l; x++) v.set(x, y, 0, x === 0 || (Math.abs(x) + y) % 4 === 0 ? 'B7DD7E' : '4F9A3C'); v.set(0, y, -1, '2F6A2C'); } } },
  { nome: 'Flor', cor: '9A62D0', d: (v) => { v.line(0, 0, 0, 0, 9, 0, .7, .7, '3F7A35'); v.box(1, 3, 0, 4, 5, 1, '5F9A45'); for (let i = 0; i < 5; i++) { const a = PI / 2 + i * PI * .4; v.ellipsoid(Math.cos(a) * 4.4, 12 + Math.sin(a) * 4.4, 0, 2.7, 2.7, 1.2, 'A871E0'); } v.ellipsoid(0, 12, -1, 2.2, 2.2, 1.6, 'FFE27A'); } },
  { nome: 'Sal', cor: 'F2F7FA', d: (v) => { const p = (x, z, r, h, c) => v.cylinder(x, z, 0, h, (y) => (y > h - r * 1.4 ? (h - y) / 1.4 : r), c); p(0, 1, 2.8, 16, (x, y) => (x < 0 ? 'FFFFFF' : 'BFE2F2')); p(-5, 0, 2.2, 9, (x, y) => (x < -5 ? 'FFFFFF' : 'A9D2E8')); p(5, 0, 2.2, 11, (x, y) => (x < 5 ? 'EAF7FF' : 'A9D2E8')); } },
  { nome: 'Baga', cor: 'D8342C', d: (v) => { v.line(0, 14, 0, -4, 6, 0, .6, .6, '3F7A35'); v.line(0, 14, 0, 4, 7, 0, .6, .6, '3F7A35'); v.line(0, 14, 0, 0, 4, 0, .6, .6, '3F7A35'); v.box(0, 13, 0, 5, 16, 1, '5F9A45'); for (const [x, y] of [[-5, 5.5], [5, 6.5], [0, 3]]) { v.ellipsoid(x, y, 0, 3.4, 3.4, 3.4, 'D8342C'); v.box(x - 2, Math.round(y) + 1, -4, x, Math.round(y) + 2, -2, 'FF9A8A'); } } },
];
/** Retrato do ingrediente visto de frente, para o papel. */
const tinta = new THREE.Color(), retrato = (d) => {
  const v = new Voxels(); d(v); const l = [...v.cells.values()], n = (k) => [Math.min(...l.map((c) => c[k])), Math.max(...l.map((c) => c[k]))], [x0, x1] = n('x'), [y0, y1] = n('y'), T = Math.max(x1 - x0, y1 - y0) + 1, cv = document.createElement('canvas'); cv.width = cv.height = T;
  const g = cv.getContext('2d'), k = Math.floor((T - (x1 - x0 + 1)) / 2); for (const c of l.sort((a, b) => b.z - a.z)) { g.fillStyle = tinta.setRGB(...c.color).getStyle(); g.fillRect(x1 - c.x + k, y1 - c.y, 1, 1); } return cv.toDataURL();
};
const PEDIDOS = ['Tosse que não deixa dormir', 'Febre alta e tremedeira', 'Dor de barriga depois do jantar', 'Queimadura na mão', 'Picada de vespa no pescoço', 'Dor de cabeça forte', 'Garganta inflamada', 'Corte no braço que não fecha'];
const RODADAS = 4;

export const boticario = {
  titulo: 'O boticário', dur: 75, armas: null,
  regra: 'Decore a receita e ponha no pilão as quantidades certas: `A` `D` escolhe e `Espaço` põe, ou clique no ingrediente.\n`Enter` entrega, `Q` desfaz e `Tab` mostra a receita de novo, mas espiar tira nota.',
  regraTq: 'Decore a receita e toque nos ingredientes para pôr no pilão as quantidades certas.\nEspiar mostra a receita de novo, mas tira nota.',
  regraGp: 'Decore a receita e ponha no pilão as quantidades certas (`L` escolhe e `Espaço` põe).\n`F` entrega, `Q` desfaz e `Tab` mostra a receita de novo, mas espiar tira nota.',
  gp: { A: 'Space', X: 'KeyF', Y: 'KeyQ', LB: 'Tab', View: 'Tab', Esq: 'KeyA', Dir: 'KeyD' },
  tq: (P) => ({ botoes: { ler: [['Space', 'Já decorei', 'g']], espia: [['Space', 'Fechar', 'g']], fim: [['Space', 'Seguir', 'g']], preparo: [['KeyQ', 'Desfazer', 'e'], ['KeyW', 'Espiar', 'e'], ['Enter', 'Entregar', 'g']] }[P.est.fase] || [] }),
  montar(P) {
    const s = P.est, ui = P.jogo.ui, e = P.jogo.entrada, cam = P.jogo.camera; Object.assign(s, { fase: 'antes', t: 0, rodada: 0, notas: [], pilao: [], sel: 2, espiadas: 0, espiou: 0, receita: [], certo: [], tipo: null, moer: 0, lado: 0 });
    // ---- bancada ----
    P.por(0, 1.5, PI, 0); P.ator.congelado = true;   // sem colisão: no distrito, a mesa do lugar continua ali
    P.vox((v) => {
      v.box(-68, 26, -13, 68, 30, 13, (x, y, z) => (Math.floor((z + 20) / 7) % 2 ? '8A5A30' : '9C6A3A')); for (const x of [-66, 62]) v.box(x, 0, -10, x + 4, 26, 10, '6B4524'); v.box(-62, 8, 6, 62, 24, 8, '6B4524');
      for (const l of [-1, 1]) { const a = l < 0 ? -66 : 13, b = l < 0 ? -13 : 66; v.box(a, 30, -6, b, 35, 10, (x, y) => (y === 34 ? 'C08A52' : '7A5026')); }
    }, { pos: [0, 0, .7] });
    const tapete = X.map((x) => P.bloco(.34, .012, .3, 'E2CB9D', { pos: [x, ALT - .02, FUNDO] })), malhas = ING.map((g, i) => P.vox(g.d, { pos: [X[i], ALT, FUNDO] }));
    P.vox((v) => { v.cylinder(0, 0, 0, 3, 7, '5E636B'); v.cylinder(0, 0, 3, 13, (y) => 6 + (y - 3) * .42, (x, y) => (y === 12 ? 'AEB6C0' : (x + y) % 5 ? '7D8691' : '6C7480')); for (let y = 6; y < 13; y++) for (let x = -9; x <= 9; x++) for (let z = -9; z <= 9; z++) if (Math.hypot(x + .5, z + .5) < 4.6 + (y - 3) * .42) v.delete(x, y, z); }, { pos: PILAO });
    const mao = P.vox((v) => { v.cylinder(0, 0, 0, 4, 2.6, 'C7CDD4'); v.cylinder(0, 0, 4, 15, 1.5, '9AA2AC'); v.cylinder(0, 0, 15, 18, 2.2, 'C7CDD4'); }, { pos: [-.1, .93, .6] }); mao.rotation.z = .5;
    const dentro = [], voos = [], fotos = ING.map((g) => retrato(g.d));
    // ---- tela: um alvo por ingrediente, o papel e as ações ----
    const alvos = ING.map((g, i) => { const a = P.el('bot-ing', `<span><kbd class="fixo">${i + 1}</kbd><b>${g.nome}</b><i></i></span>`); a.setAttribute('role', 'button'); a.dataset.i = i; a.addEventListener('pointerdown', (ev) => { ev.preventDefault(); s.toque = i; }); a.addEventListener('mousedown', (ev) => ev.preventDefault()); return a; });
    const papel = P.el('bot-papel', '<div></div>'), ex = P.extra('<div class="bot-ped"><span></span><b></b></div><div class="bot-acoes"><div data-c="KeyE"><span class="tecla">Espaço</span> Pôr <span data-nome></span></div><div data-c="KeyQ"><span class="tecla">Q</span> Desfazer</div><div data-c="KeyW"><span class="tecla">Tab</span> Espiar (perde nota)</div><div data-c="Enter"><span class="tecla fixo" data-gp="X">Enter</span> Entregar</div></div>');
    const hud = ex.closest('.tr'), ped = ex.querySelector('.bot-ped'), acoes = ex.querySelector('.bot-acoes'), nomeSel = ex.querySelector('[data-nome]'); hud.classList.add('limpo', 'bot-hud');
    acoes.addEventListener('mousedown', (ev) => ev.preventDefault()); acoes.addEventListener('pointerdown', (ev) => { const b = ev.target.closest('[data-c]'); if (b) { ev.preventDefault(); s.acao = b.dataset.c; } });
    const v3 = new THREE.Vector3(), naTela = (x, y, z) => { v3.copy(P.w(x, y, z)).project(cam); return [(v3.x + 1) / 2 * innerWidth, (1 - v3.y) / 2 * innerHeight]; };
    const quantos = (l, i) => l.filter((q) => q === i).length, mistura = (l) => [...l].sort(() => Math.random() - .5);
    const ir = (f) => { s.fase = f; s.t = 0; papel.classList.toggle('on', f === 'ler' || f === 'espia' || f === 'fim'); hud.classList.toggle('prep', f === 'preparo'); };

    // ---- pedidos ----
    const pedidos = mistura(PEDIDOS), tipos = ['simples', ...mistura(['ordem', 'simples', 'simples'])];
    const linhas = (l, fn) => l.map(([i, n], k) => `<li><img src="${fotos[i]}" alt=""><b>${s.tipo === 'ordem' ? `${k + 1}º ` : ''}${ING[i].nome}</b>${fn(i, n)}</li>`).join('');
    const mostraReceita = () => { papel.className = 'bot-papel on n' + s.receita.length; papel.firstChild.innerHTML = `<h4>${s.pedido}</h4><ul>${linhas(s.receita, (i, n) => `<em>× ${n}</em>`)}</ul>${s.tipo === 'ordem' ? '<p>Ponha nesta ordem.</p>' : ''}<u><i></i></u>`; };
    const nova = () => {
      const n = [2, 3, 3, 4][s.rodada], max = P.dif > .6 ? 4 : 3, l = mistura([0, 1, 2, 3, 4, 5]).slice(0, n); s.tipo = tipos[s.rodada]; s.pedido = pedidos[s.rodada]; s.espiou = 0; s.rodada++;
      s.receita = l.map((i) => [i, P.de(max > 3 ? [1, 2, 3, 4] : [1, 2, 3])]);
      if (s.receita.every((q) => q[1] === s.receita[0][1])) s.receita[0][1] = s.receita[0][1] === 1 ? 2 : 1;   // nunca tudo igual
      s.certo = s.receita.map((q) => [...q]);
      s.ler = 2 + n * (1.25 - P.dif * .55); limpa(); ped.innerHTML = `<span>${s.pedido}</span><b>${s.tipo === 'ordem' ? 'A ordem importa.' : ''}</b>`; mostraReceita(); ir('ler'); P.som('interagir'); pinta();
    };
    const limpa = () => { s.pilao.length = 0; for (const m of dentro.splice(0)) P.tirar(m); for (const f of voos.splice(0)) f.m.removeFromParent(); };
    const pinta = () => alvos.forEach((a, i) => { const n = quantos(s.pilao, i); a.querySelector('i').textContent = n ? `×${n}` : ''; a.classList.toggle('tem', n > 0); });
    const voar = (i, volta) => { const m = malhas[i].clone(); P.raiz.add(m); voos.push({ m, i, t: 0, volta, a: [X[i], ALT, FUNDO], b: [PILAO[0], 1.02, PILAO[2]] }); };
    const por = (i) => {
      s.sel = i; s.lado = Math.sign(X[i]) * (1 - .25 * (2 - (X[i] > 0 ? i : 5 - i))); if (s.pilao.length >= 16) { P.fala('O pilão está cheio', false); return; }
      s.pilao.push(i); voar(i, false); P.som('esquiva', { vol: .35, tom: 1.4 }); pinta();
    };
    const desfazer = () => { if (!s.pilao.length) return; const i = s.pilao.pop(); const m = dentro.pop(); if (m) P.tirar(m); const k = voos.findLastIndex((f) => !f.volta); if (k >= 0) { voos[k].m.removeFromParent(); voos.splice(k, 1); } voar(i, true); P.som('esquiva', { vol: .35, tom: .9 }); P.fala(`Tirou: ${ING[i].nome}`, null, .6); pinta(); };
    const entregar = () => {
      if (!s.pilao.length) { P.fala('O pilão está vazio', false); P.som('erro'); return; }
      const ids = [...s.certo.map((q) => q[0]), ...[...new Set(s.pilao)].filter((i) => !s.certo.some((q) => q[0] === i))]; let soma = 0;
      const res = ids.map((i) => { const era = s.certo.find((q) => q[0] === i)?.[1] || 0, pos = quantos(s.pilao, i), v = era === pos ? 1 : era && pos && Math.abs(era - pos) === 1 ? .25 : 0; soma += v; return { i, era, pos, ok: era === pos }; });
      const tudo = res.every((q) => q.ok), ordem = s.tipo !== 'ordem' || s.certo.flatMap(([i, n]) => Array(n).fill(i)).every((i, k) => s.pilao[k] === i), nota = Math.max(0, (soma / ids.length) ** 1.5 * (tudo && !ordem ? .5 : 1) - s.espiou * ESPIAR); s.notas.push(nota);
      papel.className = 'bot-papel on res n' + ids.length; const tit = tudo && ordem ? 'Remédio certo!' : tudo ? 'Ordem trocada' : nota >= .5 ? 'Quase certo' : 'Remédio errado', tp = s.tipo; if (tp === 'ordem' && ids.length > s.certo.length) s.tipo = 'x';
      papel.firstChild.innerHTML = `<h4>${tit}</h4><ul>${linhas(res.map((q) => [q.i, q]), (i, q) => `<em class="${q.ok ? 'ok' : 'nao'}">${q.ok ? `✓ ${q.pos}` : `✗ pôs ${q.pos}, era ${q.era}`}</em>`)}</ul>${tudo && !ordem ? '<p>As quantidades estavam certas, mas a ordem era esta.</p>' : ''}`;
      s.tipo = tp; s.pausa = 1.5 + ids.length * .4; s.moer = .9; ir('fim'); P.som('martelo', { vol: .4, tom: .6 }); if (tudo && ordem) P.som('sucesso', { vol: .7 }); else P.som(nota >= .5 ? 'bom' : 'erro', { tom: .7 });
    };

    // ---- quadro ----
    P.pose = () => { const l = s.lado, m = s.moer > 0 ? Math.sin(s.moer * 22) * 12 : 0; P.osso('Tronco', 14, l * -10, 0); P.osso('Cabeca', 10, l * -12, 0); P.osso('BracoD', -44 - Math.max(0, l) * 22 + m, 0, -Math.max(0, l) * 46); P.osso('AntebracoD', -48 + Math.max(0, l) * 36, 0, 0); P.osso('BracoE', -44 - Math.max(0, -l) * 22, 0, Math.max(0, -l) * 46); P.osso('AntebracoE', -48 + Math.max(0, -l) * 36, 0, 0); };
    const cena = (dt) => {
      if (nomeSel.textContent !== ING[s.sel].nome) nomeSel.textContent = ING[s.sel].nome;
      const larga = innerWidth / innerHeight, tq = e.tq; P.camera([0, 1.98, -(larga > 2 ? .82 : 1.02)], [0, tq ? 1.0 : .8, .74]); s.anda = (s.anda || 0) + dt;
      malhas.forEach((m, i) => { const alvo = s.fase === 'preparo' && s.sel === i ? .05 : 0; m.position.y = amortecer(m.position.y, ALT + alvo, 14, dt); m.rotation.y = s.fase === 'preparo' && s.sel === i ? Math.sin(s.anda * 3) * .25 : m.rotation.y * Math.exp(-8 * dt); tapete[i].material.color.set(s.fase === 'preparo' && s.sel === i ? '#f0a63a' : '#e2cb9d'); });
      for (let k = voos.length - 1; k >= 0; k--) { const f = voos[k]; f.t += dt / .3; const u = Math.min(1, f.t), q = f.volta ? 1 - u : u; f.m.position.set(f.a[0] + (f.b[0] - f.a[0]) * q, f.a[1] + (f.b[1] - f.a[1]) * q + Math.sin(q * PI) * .32, f.a[2] + (f.b[2] - f.a[2]) * q); f.m.scale.setScalar(1 - q * .55); f.m.rotation.y = q * 4;
        if (u >= 1) { f.m.removeFromParent(); voos.splice(k, 1); if (!f.volta) { const n = dentro.length, a = n * 2.4, r = n % 7 ? .1 : .02; dentro.push(P.bloco(.075, .06, .075, ING[f.i].cor, { pos: [PILAO[0] + Math.cos(a) * r, .99 + Math.floor(n / 7) * .05, PILAO[2] + Math.sin(a) * r] })); P.som('coletar', { tom: .8 + n * .04 }); P.fagulhas([PILAO[0], 1.1, PILAO[2]], ING[f.i].cor, 4, 1); } } }
      if (s.moer > 0) s.moer -= dt; mao.position.y = .93 + (s.moer > 0 ? Math.abs(Math.sin(s.moer * 14)) * .14 : 0); if (Math.abs(s.lado) > .01) s.lado *= Math.exp(-1.6 * dt);
      alvos.forEach((a, i) => { const [x, y] = naTela(X[i], ALT + .5, FUNDO), [, y2] = naTela(X[i], ALT - .16, FUNDO - .2), [xa] = naTela(X[i] + .195, ALT, FUNDO - .2), [xb] = naTela(X[i] - .195, ALT, FUNDO - .2); a.style.cssText = `left:${xa}px;width:${xb - xa}px;top:${y}px;height:${y2 - y}px`; a.classList.toggle('sel', s.fase === 'preparo' && s.sel === i); a.classList.toggle('mudo', s.fase !== 'preparo'); });
    };
    pinta();
    return {
      espera: cena,
      passo(dt) {
        cena(dt); s.t += dt; if (s.fase === 'antes') nova(); P.placar(`Pedido ${s.rodada} de ${RODADAS}`);
        const pega = (...c) => { let r = c.includes(s.acao); for (const k of c) r = P.aperta(k) || r; return r; }, seguir = s.fase !== 'preparo' && s.t > .5 && pega('Space', 'KeyE', 'Enter'), b = papel.querySelector('u i');
        if (s.fase === 'ler' || s.fase === 'espia') {
          const d = s.fase === 'ler' ? s.ler : s.ver; if (b) b.style.width = Math.max(0, 1 - s.t / d) * 100 + '%'; if (s.t >= d || seguir) { ir('preparo'); P.som('esquiva', { vol: .5, tom: .7 }); }
        } else if (s.fase === 'fim') {
          if (s.t >= s.pausa || seguir) { if (s.rodada >= RODADAS) return true; nova(); }
        } else {
          if (pega('KeyA', 'ArrowLeft')) { s.sel = Math.max(0, s.sel - 1); P.som('clique'); } if (pega('KeyD', 'ArrowRight')) { s.sel = Math.min(5, s.sel + 1); P.som('clique'); }
          for (let i = 0; i < 6; i++) if (pega('Digit' + (i + 1), 'Numpad' + (i + 1)) || s.toque === i) por(i); if (pega('KeyE', 'Space')) por(s.sel); if (pega('KeyQ')) desfazer();
          if (pega('Tab') || (!e.gp && pega('KeyW'))) { s.espiadas++; s.espiou++; s.ver = 1.3 + s.receita.length * .4; mostraReceita(); ir('espia'); P.som('interagir'); }
          else if (pega('Enter', 'NumpadEnter', 'KeyF')) entregar();
        }
        s.toque = s.acao = null;
      },
      nota: () => limitar(s.notas.reduce((a, b) => a + b, 0) / RODADAS, 0, 1),
    };
  },
};
