// encarada.js — "Duelo de encarada": reagir só ao sinal verdadeiro da câmera. Mesma forma de criarPerformance (performances.js).
import { limitar } from '../../core/util.js';
import './encarada.css';
const V = 5, PERDE = .2, LARG = 1140, ALTU = 350, CX = LARG / 2, SY = 92;   // sinais verdadeiros; quanto custa piscar; desenho
/** Os sinais: forma, cor, texto. Só o primeiro vale. */
const SINAIS = {
  certo: { luz: true, forma: 'cheia', cor: '#e0321c', txt: 'NO AR' },
  flash: { forma: 'raio', cor: '#ffffff', txt: 'FLASH!', tinta: '#12172b' }, palmas: { forma: 'maos', cor: '#2f6f9c', txt: 'PALMAS!' },
  pisque: { forma: 'balao', cor: '#f4e4c4', txt: 'Pisque!', tinta: '#2a2018' }, olhe: { forma: 'balao', cor: '#f4e4c4', txt: 'Olhe para cá!', tinta: '#2a2018' },
  verde: { luz: true, forma: 'cheia', cor: '#2f8f5b', txt: 'ENSAIO' }, ambar: { luz: true, forma: 'triangulo', cor: '#b9791b', txt: 'ESPERE' },
  metade: { luz: true, forma: 'metade', cor: '#e0321c', txt: 'NO…' }, anel: { luz: true, forma: 'anel', cor: '#e0321c', txt: 'FORA DO AR' }, quadrado: { luz: true, forma: 'quadrado', cor: '#e0321c', txt: 'PARADO' },
};

export function criarEncarada(tom, ctx) {
  const { jogo, r } = ctx, e = jogo.entrada, au = jogo.audio, extras = [];
  const el = jogo.ui.el('div', { id: 'ent-perf', class: 'interativo', html: `<h2>Duelo de encarada</h2><p><span data-tq="Toque na tela assim que acender a luz vermelha inteira, com “NO AR”.">Aperte <span class="tecla">Espaço</span> assim que acender a luz vermelha inteira, com “NO AR”.</span> O resto é para distrair você: não aperte nada.</p><button class="botao brasa comeca">Começar</button><div class="jogo"><canvas class="enc" width="${LARG}" height="${ALTU}"></canvas><div class="enc-placar"><span>Você</span><div class="barra"><i></i></div><span>Câmera</span></div></div>` });
  const g = el.querySelector('canvas').getContext('2d'), barra = el.querySelector('.barra i'), bt = el.querySelector('.comeca'), palp = jogo.ui.el('div', { class: 'enc-palpebra' }); extras.push(palp);
  let ok, acabou = false, foi = false, espera = .35, apertou = false, t = 0; const fim = new Promise((f) => { ok = f; });
  const terminar = (n) => { if (acabou) return; acabou = true; el.remove(); extras.forEach((x) => (typeof x === 'function' ? x() : x.remove())); ok(limitar(n, 0, 1)); };
  extras.push(e.toque.usar(() => (foi ? { tela: 'Space', botoes: [['Space', 'Agora', 'g']] } : { botoes: [] })));
  const vai = () => { if (foi) return; foi = true; bt.remove(); el.classList.add('enc-vale'); au.tocar('clique'); }; bt.onclick = vai; bt.focus({ preventScroll: true });
  el.addEventListener('pointerdown', (ev) => { if (foi && !ev.target.closest('button')) { ev.preventDefault(); apertou = true; } });

  // ---- a sequência: começa por um verdadeiro; os falsos fáceis primeiro, os parecidos no fim ----
  const falsos = [r.de(['flash', 'palmas']), 'pisque', r.de(['verde', 'ambar']), 'olhe', ...r.embaralhar(['metade', 'anel', 'quadrado']).slice(0, 2)], N = V + falsos.length; let ordem;
  do ordem = [1, ...r.embaralhar([...Array(V - 1).fill(1), ...Array(falsos.length).fill(0)])]; while (ordem.some((x, i) => i > 1 && x === ordem[i - 1] && x === ordem[i - 2]));
  let nf = 0; const fila = ordem.map((c, i) => ({ id: c ? 'certo' : falsos[nf++], certo: !!c, vida: 1 - .25 * i / N, vao: r.entre(.5, 1.25) * (1 - .3 * i / N) }));
  let i = 0, sinal = null, vao = 1, pontos = 0, erros = 0, cedo = 0, trava = 0, final = 0, aberto = 1, olhar = 0, recado = null; const nota = () => limitar(pontos / V - erros * PERDE - cedo * .1, 0, 1);
  const dizer = (txt, cor) => { recado = { txt, cor, t: .5 }; };
  const piscar = (txt) => { palp.classList.remove('pisca'); void palp.offsetWidth; palp.classList.add('pisca'); trava = .45; dizer(txt, '#ff8f7a'); au.tocar('erro'); ctx.tensao(.8); };
  const acender = () => {
    const f = fila[i]; sinal = { ...f, ...SINAIS[f.id], t: 0 }; au.tocar('tique', { vol: 3, tom: .6 });
    if (f.id === 'flash') { au.nota(2400, .25, { f2: 5200, vol: .06 }); au.chiado(3200, .12, { vol: .3 }); } if (f.id === 'palmas') { for (let k = 0; k < 16; k++) au.chiado(r.entre(1100, 2600), .035, { q: 1.4, vol: .1, em: r() * .7 }); ctx.riso(.6); }
    if (f.id === 'pisque' || f.id === 'olhe') { ctx.benvindaFala(sinal.txt); for (let k = 0; k < 4; k++) au.nota(r.entre(280, 380), .05, { onda: 'triangle', vol: .1, em: k * .09 }); }
  };
  const apagar = () => { sinal = null; i++; vao = i < N ? fila[i].vao : .5; };

  // ---- desenho ----
  const bloco = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, letra = (s, x, y, tam, c, al = 'center') => { g.font = `800 ${tam}px "Alegreya Sans", sans-serif`; g.textAlign = al; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(s, x, y); };
  function lampada(f, x, y, R, cor) {
    g.save(); g.lineWidth = 10; const disco = (c) => { g.beginPath(); g.arc(x, y, R, 0, 7); g.fillStyle = c; g.fill(); };
    if (f === 'cheia') { g.shadowColor = cor; g.shadowBlur = 34; disco(cor); g.shadowBlur = 0; bloco(x - R * .45, y - R * .55, R * .4, R * .22, '#ffffffa0'); }
    if (f === 'metade') { disco('#3a4160'); g.beginPath(); g.arc(x, y, R, Math.PI / 2, Math.PI * 1.5); g.fillStyle = cor; g.fill(); }
    if (f === 'anel') { g.strokeStyle = cor; g.beginPath(); g.arc(x, y, R - 6, 0, 7); g.stroke(); g.beginPath(); g.moveTo(x - R * .62, y + R * .62); g.lineTo(x + R * .62, y - R * .62); g.stroke(); }
    if (f === 'quadrado') { g.shadowColor = cor; g.shadowBlur = 34; bloco(x - R + 6, y - R + 6, R * 2 - 12, R * 2 - 12, cor); g.shadowBlur = 0; bloco(x - R * .6, y - R * .65, R * .4, R * .22, '#ffffffa0'); }
    if (f === 'triangulo') { g.beginPath(); g.moveTo(x, y - R); g.lineTo(x + R, y + R * .8); g.lineTo(x - R, y + R * .8); g.closePath(); g.fillStyle = cor; g.fill(); letra('!', x, y + 10, R * 1.3, '#1a1620'); }
    if (f === 'raio') { g.fillStyle = '#f0a63a'; g.beginPath(); for (let k = 0; k < 20; k++) { const a = k * Math.PI / 10, q = k % 2 ? R * .5 : R * 1.12; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.fill(); }
    if (f === 'maos') { const b = Math.abs(Math.sin(t * 16)) * 14; for (const l of [-1, 1]) { const X = x + l * (13 + b); bloco(X - 11, y - 18, 22, 44, '#f4c9a0'); for (let k = 0; k < 3; k++) bloco(X - 11 + k * 8, y - 40, 6, 24, '#f4c9a0'); } }
    g.restore();
  }
  function placa(s, forca = 1) {   // o sinal grande, no centro
    if (!s) { bloco(CX - 260, SY - 74, 520, 148, '#2a3152'); bloco(CX - 248, SY - 62, 496, 124, '#151b33'); g.beginPath(); g.arc(CX - 170, SY, 46, 0, 7); g.fillStyle = '#2a3152'; g.fill(); return; }
    const k = 1 + .1 * Math.max(0, 1 - forca * 8); g.save(); g.translate(CX, SY); g.scale(k, k); g.translate(-CX, -SY);
    if (s.forma === 'balao') { bloco(CX - 300, SY - 78, 600, 138, s.cor); g.fillStyle = s.cor; g.beginPath(); g.moveTo(CX - 230, SY + 58); g.lineTo(CX - 170, SY + 58); g.lineTo(CX - 270, SY + 100); g.fill(); letra('Benvinda diz:', CX - 276, SY - 50, 32, '#8a4a7c', 'left'); letra(s.txt, CX, SY + 12, 76, s.tinta); g.restore(); return; }
    g.shadowColor = s.cor; g.shadowBlur = 40; bloco(CX - 268, SY - 80, 536, 160, s.luz ? s.cor : '#fff'); g.shadowBlur = 0; bloco(CX - 258, SY - 70, 516, 140, s.luz ? '#1a1620' : s.cor);   // luzes: placa escura, para a forma da lâmpada aparecer
    lampada(s.forma, CX - 184, SY, 58, s.cor); const w = 330; let tam = 100; g.font = `800 ${tam}px "Alegreya Sans", sans-serif`; tam = Math.min(100, tam * w / g.measureText(s.txt).width); letra(s.txt, CX + 72, SY + 6, tam, s.tinta || '#fff'); g.restore();
  }
  function desenhar(dt) {
    const v = foi ? .25 + .75 * nota() : .25, quer = final ? (nota() >= .5 ? 0 : 1) : 1 - v * .8; aberto += (quer - aberto) * Math.min(1, dt * 8); olhar += ((sinal ? 0 : Math.sin(t * 1.7) * 14) - olhar) * Math.min(1, dt * 8);
    bloco(0, 0, LARG, ALTU, '#0b0e1a'); if (sinal?.id === 'flash' && sinal.t < .16) bloco(0, 0, LARG, ALTU, '#dfe6f2');
    // a câmera: corpo, tripé e a lente que vai cedendo
    const y = 268; bloco(CX - 330, 190, 660, 160, '#2a3152'); bloco(CX - 330, 190, 660, 10, '#46507a'); bloco(CX - 300, 214, 70, 22, '#46507a'); bloco(CX - 300, 248, 70, 8, '#151b33'); bloco(CX - 300, 264, 70, 8, '#151b33'); bloco(CX + 230, 214, 70, 70, '#46507a'); bloco(CX + 246, 230, 38, 38, '#151b33');
    g.save(); g.beginPath(); g.arc(CX, y, 76, 0, 7); g.fillStyle = '#9aa0b5'; g.fill(); g.beginPath(); g.arc(CX, y, 66, 0, 7); g.fillStyle = '#f4e4c4'; g.fill(); g.clip(); g.beginPath(); g.arc(CX + olhar, y, 38, 0, 7); g.fillStyle = '#7a4fa0'; g.fill(); g.beginPath(); g.arc(CX + olhar, y, 19, 0, 7); g.fillStyle = '#12172b'; g.fill(); bloco(CX + olhar - 18, y - 22, 13, 13, '#fff');
    const p = (1 - aberto) * 68; bloco(CX - 80, y - 68, 160, p, '#5b6488'); bloco(CX - 80, y + 68 - p, 160, p, '#5b6488'); bloco(CX - 80, y - 68 + p - 5, 160, 5, '#12172b'); bloco(CX - 80, y + 68 - p, 160, 5, '#12172b'); g.restore();
    placa(foi ? sinal : { ...SINAIS.certo }, sinal ? sinal.t : 1);
    if (final) { bloco(CX - 400, SY - 60, 800, 120, '#12172b'); letra(nota() >= .5 ? 'A câmera piscou primeiro!' : 'Você piscou primeiro.', CX, SY + 4, 68, nota() >= .5 ? '#f0a63a' : '#ff8f7a'); } else if (recado) { const larg = recado.txt.length * 30 + 70; if (!sinal) { bloco(CX - larg / 2, SY - 48, larg, 96, '#12172b'); letra(recado.txt, CX, SY + 4, 64, recado.cor); } }
    barra.style.width = v * 100 + '%';
  }
  desenhar(0);
  return {
    fim, tom, gabarito: () => !!sinal?.certo,
    atualizar(dt) {
      if (acabou) return; t += dt; const ap = e.pressionou('Space', true) || e.pressionou('Mouse0', true) || apertou; apertou = false;
      if (!foi) { if (e.pressionou('Space', true)) { e.consumir('Space'); vai(); } desenhar(dt); return; }
      if (espera > 0) { espera -= dt; desenhar(dt); return; }
      if (recado && (recado.t -= dt) <= 0) recado = null; if (trava > 0) trava -= dt;
      if (final) { if ((final -= dt) <= 0) return terminar(nota()); desenhar(dt); return; }
      const vale = ap && trava <= 0;
      if (sinal) {
        sinal.t += dt;
        if (vale) {
          if (sinal.certo) { const rt = sinal.t, p = rt < .45 ? 1 : 1 - .5 * (rt - .45) / (sinal.vida - .45); pontos += Math.max(.5, p); dizer(p > .9 ? 'Firme!' : 'Por pouco!', '#f0a63a'); au.tocar('bom', { tom: .8 + p * .4 }); ctx.tensao(.5); }
          else { erros++; piscar('Você piscou!'); }
          apagar();
        } else if (sinal.t >= sinal.vida) { if (sinal.certo) { dizer('Perdeu o sinal', '#ff8f7a'); au.tocar('erro', { vol: .6 }); } apagar(); }
      } else {
        if (vale) { cedo++; piscar('Cedo demais!'); }
        if ((vao -= dt) <= 0) { if (i < N) acender(); else { final = 1.5; const b = nota() >= .5; au.tocar(b ? 'sucesso' : 'erro'); if (!b) { palp.classList.remove('pisca'); void palp.offsetWidth; palp.classList.add('pisca'); } } }
      }
      desenhar(dt);
    },
  };
}
