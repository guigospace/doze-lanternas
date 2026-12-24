// performances.js — a entrega da resposta: um pequeno jogo por tom. Cada um devolve { atualizar(dt), fim: Promise<0..1> }.
import { limitar } from '../../core/util.js';
import { REPLICAS } from './replicas.js';

const NOMES = {
  calor: ['Entre na risada', 'A plateia vai rir em ondas. Aperte <span class="tecla">Espaço</span> quando o topo de cada onda passar pela linha branca.'],
  firmeza: ['Sustente o olhar', 'Mantenha <span data-gp=\'a mira (alavanca <span class="tecla">L</span>)\' data-tq="a mira (arraste o dedo na tela)">o cursor (ou <span class="tecla">WASD</span>)</span> dentro do círculo da câmera. Ele se mexe devagar.'],
  leitura: ['Responda à provocação', 'Benvinda vai distorcer o que você disse. Escolha a melhor forma de se defender.'],
  ousadia: ['Faça suspense', 'Segure <span class="tecla">Espaço</span> para a plateia ficar em silêncio e solte dentro da faixa clara. Se passar da faixa, ela perde a paciência.'],
};

export function criarPerformance(tom, ctx) {
  const { jogo, r } = ctx, e = jogo.entrada, [tit, inst] = NOMES[tom];
  const el = jogo.ui.el('div', { id: 'ent-perf', class: 'interativo', html: `<h2>${tit}</h2><p>${inst}</p><button class="botao brasa comeca">Começar</button><div class="jogo"></div>` }), area = el.querySelector('.jogo');
  const extras = []; let ok, acabou = false; const fim = new Promise((f) => { ok = f; });
  const terminar = (n) => { if (acabou) return; acabou = true; el.remove(); extras.forEach((x) => (typeof x === 'function' ? x() : x.remove())); ok(limitar(n, 0, 1)); };
  extras.push(e.toque.usar(() => (tom === 'leitura' ? { botoes: [] } : tom === 'firmeza' ? { olhar: true, botoes: [] } : { botoes: [['Space', tom === 'calor' ? 'Agora' : 'Segurar', 'g']] })));   // comandos na tela
  let gabarito = null, solto = false;   // só para os testes: diz quando/onde agir
  const passo = { calor, firmeza, leitura, ousadia }[tom](), bt = el.querySelector('.comeca'); let foi = false, espera = .35;   // só vale depois do botão
  const vai = () => { if (foi) return; foi = true; bt.remove(); jogo.audio.tocar('clique'); }; bt.onclick = vai; bt.focus({ preventScroll: true });
  return { fim, tom, gabarito: () => gabarito?.(), atualizar(dt) { if (acabou) return; if (!foi && e.pressionou('Space', true)) { e.consumir('Space'); vai(); } if (!foi || (espera > 0 && (espera -= dt, true)) || (tom === 'ousadia' && !solto && (solto = !e.segurando('Space', true), !solto))) { passo(0, true); return; } passo(dt, false); } };

  function calor() {
    const cv = document.createElement('canvas'); cv.width = 1140; cv.height = 195; area.append(cv); const g = cv.getContext('2d');
    const cristas = []; let q = 1.3; for (let i = 0; i < 5; i++) { cristas.push({ t: q, alt: r.entre(.6, 1), nota: null }); q += r.entre(.72, 1.35); }
    let t = 0, extra = 0; const PX = 270, X0 = 330, alturaDe = (s) => cristas.reduce((m, c) => m + c.alt * Math.exp(-(((s - c.t) / .2) ** 2)), .06);
    gabarito = () => cristas.some((x) => x.nota === null && Math.abs(x.t - t) < .05);
    return (dt, lendo) => {
      t += dt;
      if (!lendo && e.pressionou('Space', true)) {
        const c = cristas.filter((x) => x.nota === null).sort((a, b) => Math.abs(a.t - t) - Math.abs(b.t - t))[0], d = c ? Math.abs(c.t - t) : 9;
        if (d < .32) { c.nota = d < .08 ? 1 : d < .16 ? .75 : .35; jogo.audio.tocar('bom', { tom: .8 + c.nota * .5 }); ctx.riso(.4 + c.nota * .6); } else { extra++; jogo.audio.tocar('erro', { vol: .5 }); }
      }
      for (const c of cristas) if (!c.som && t > c.t - .06) { c.som = true; ctx.gargalhada(c.alt); } else if (c.nota === null && t > c.t + .32) c.nota = 0;
      g.clearRect(0, 0, 1140, 195); g.beginPath(); g.moveTo(0, 195); for (let x = 0; x <= 1140; x += 6) g.lineTo(x, 178 - alturaDe(t + (x - X0) / PX) * 140); g.lineTo(1140, 195); g.fillStyle = '#f0a63a'; g.fill();
      for (const c of cristas) { const x = X0 + (c.t - t) * PX; g.beginPath(); g.arc(x, 160 - c.alt * 140, 9, 0, 7); g.fillStyle = c.nota === null ? '#f4e4c4' : c.nota > .7 ? '#3d8f7c' : c.nota > 0 ? '#c9762a' : '#d8432b'; g.fill(); }
      g.fillStyle = '#fff'; g.fillRect(X0 - 3, 0, 6, 195);
      if (t > cristas.at(-1).t + .55) terminar(cristas.reduce((s, c) => s + (c.nota || 0), 0) / 5 - extra * .08);
    };
  }
  function firmeza() {
    const olho = jogo.ui.el('div', { id: 'ent-olho' }), mira = jogo.ui.el('div', { id: 'ent-mira' }); extras.push(olho, mira);
    const c = ctx.cursor, f1 = r() * 6, f2 = r() * 6, DUR = 5.6; let t = 0, dentro = 0, px = 0, py = 0, tr = r.entre(1.4, 2), pisca = 0;
    const barra = document.createElement('div'); barra.className = 'barra'; barra.innerHTML = '<i style="width:0"></i>'; area.append(barra);
    return (dt, lendo) => {
      const W = innerWidth, H = innerHeight, gp = e.gp, raio = Math.min(W, H) * (.13 - .03 * t / DUR) * (gp ? 1.25 : 1); t += dt; if (lendo) { c.x = W * .5; c.y = H * .36; }
      if (t > tr) { tr = t + r.entre(1.1, 1.7); px = r.entre(-1, 1) * W * (gp ? .05 : .08); py = r.entre(-1, 1) * H * .05; pisca = .18; jogo.audio.tocar('tique', { vol: 2 }); }   // o operador puxa a câmera
      pisca -= dt; const v = Math.min(1, .5 + t / DUR), an = gp ? .7 : 1, alvoX = W * .5 + Math.sin(t * 1.5 * an * v + f1) * W * .13 * v + px, alvoY = H * .36 + Math.sin(t * 2.1 * an * v + f2) * H * .1 * v + py;
      const k = lendo ? 1 : 1 - Math.exp(-5 * dt); olho.x = (olho.x ?? alvoX) + (alvoX - (olho.x ?? alvoX)) * k; olho.y = (olho.y ?? alvoY) + (alvoY - (olho.y ?? alvoY)) * k;
      const d = e.direcao(true); if (d.x || d.y) { const vel = W * dt * (gp ? .27 * e.forca ** 2 : .4); c.x = limitar(c.x + d.x * vel, 0, W); c.y = limitar(c.y - d.y * vel, 0, H); }   // alavanca: pouco empurrão, movimento fino
      const esta = Math.hypot(c.x - olho.x, c.y - olho.y) < raio; if (esta && !lendo) dentro += dt; olho.className = esta ? 'dentro' : '';
      Object.assign(olho.style, { width: raio * 2 + 'px', height: raio * 2 + 'px', transform: `translate(${olho.x - raio}px,${olho.y - raio}px)`, opacity: pisca > 0 ? .35 : 1 }); mira.style.transform = `translate(${c.x - 9}px,${c.y - 9}px)`;
      barra.firstChild.style.width = dentro / DUR * 100 + '%'; ctx.tensao(esta ? .5 : 0);
      if (t >= DUR) terminar((dentro / DUR - .15) / .72);
    };
  }
  function leitura() {
    const q = r.de(REPLICAS), frase = ctx.preencher(q.frase), ops = r.embaralhar(q.op.map(([texto, nota, volta]) => ({ texto: ctx.preencher(texto), nota, volta: ctx.preencher(volta) }))); let ini = false, fecha = 0, nota = 0;
    gabarito = () => ops.findIndex((o) => o.nota === 1); const instr = el.querySelector('p');
    const tocar = (i) => { if (fecha || !ini || !ops[i]) return; nota = ops[i].nota; fecha = 2.6; jogo.audio.tocar(nota > .5 ? 'bom' : 'erro'); instr.textContent = `Você: ${ops[i].texto}`; area.innerHTML = `<div class="replica">${jogo.ui.escapar(ops[i].volta)}</div>`; ctx.benvindaFala(ops[i].volta); };
    area.onclick = (ev) => { const b = ev.target.closest('button'); if (b) tocar(+b.dataset.i); };
    return (dt, lendo) => {
      if (lendo) return; if (!ini) { ini = true; instr.innerHTML = `<b>Benvinda:</b> ${jogo.ui.escapar(frase)}`; area.innerHTML = `<div class="respostas">${ops.map((o, i) => `<button class="botao" data-i="${i}">${i + 1}. ${jogo.ui.escapar(o.texto)}</button>`).join('')}</div>`; area.querySelector('button').focus({ preventScroll: true }); ctx.benvindaFala(frase); }
      if (fecha) { if ((fecha -= dt) <= 0) terminar(nota); return; } for (const i of [0, 1, 2]) if (e.pressionou('Digit' + (i + 1), true)) tocar(i);
    };
  }
  function ousadia() {
    const ini = r.entre(.62, .78), larg = .13; area.innerHTML = `<div class="tensao"><u style="left:${ini * 100}%;width:${larg * 100}%"></u><i style="width:0"></i></div>`; const b = area.querySelector('i'), faixa = area.querySelector('u'); let v = 0, seg = false, t = 0, f = r() * 6, z = ini;
    gabarito = () => v > z + .05; const segura = () => e.segurando('Space', true);
    return (dt, lendo) => {
      if (lendo) return; t += dt; z = ini + Math.sin(t * 1.3 + f) * .05; faixa.style.left = z * 100 + '%';
      if (segura()) { if (!seg) { seg = true; jogo.audio.chiado(180, 3.5, { f2: 900, q: 2, vol: .14, ataque: 1.5 }); } v += dt * (.14 + v * .46 + .1 * Math.max(0, Math.sin(t * 5 + f))); ctx.tensao(v); if (v >= 1) { b.style.width = '100%'; ctx.vaia(); terminar(0); return; } }
      else if (seg) { const d = v < z ? z - v : v > z + larg ? v - z - larg : 0; terminar(d === 0 ? .8 + .2 * (v - z) / larg : Math.max(0, .6 - d * 3)); return; }
      b.style.width = v * 100 + '%'; if (!seg && t > 6) terminar(0);
    };
  }
}
