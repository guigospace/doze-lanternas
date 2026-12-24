// bagas.js — exame do galho: bagas boas têm coroa fechada; as de véu têm um anel claro em volta da ponta. Clique para colher.
import { hab, conheceVeneno } from './comum.js';
import { laco } from '../../core/minijogos/index.js';
/** Devolve { boas, mas } ou null se desistiu. O mundo segue correndo; levar dano fecha. */
export async function escolherBagas(partida, chanceRuim) {
  const { jogo } = partida, W = 440, HH = 250, f = hab(partida, 'forrageio'), sabe = conheceVeneno(partida), tempo = 9 + f * 5;
  const p = jogo.ui.painel(`<h3>De qual você confia?</h3><p>${sabe ? 'A baga-véu tem um anel claro na ponta. Deixe essas no galho.' : 'Nem todas são iguais. Olhe bem a ponta de cada uma.'}</p><canvas data-cursor width="${W * 2}" height="${HH * 2}"></canvas><div class="barra"><i></i></div><p data-tq='Toque nas bagas para colher. <span class="botao" data-toca="KeyE">Terminar</span>'><span data-gp='<span class="tecla">Espaço</span> colhe'>Clique para colher</span> · <span class="tecla">E</span> termina</p>`, { classe: 'folha vd-olho', estilo: '' });
  const cv = p.el.querySelector('canvas'), g = cv.getContext('2d'), ba = p.el.querySelector('i'), l = []; g.scale(2, 2);
  for (let i = 0; i < 9; i++) l.push({ x: 58 + (i % 5) * 80 + (i > 4 ? 40 : 0) + (Math.random() - .5) * 22, y: 70 + Math.floor(i / 5) * 100 + (Math.random() - .5) * 26, r: 25 + Math.random() * 6, a: Math.random() * 6.28, ruim: Math.random() < chanceRuim, foi: false });
  if (!l.some((b) => !b.ruim)) l[0].ruim = false; if (!l.some((b) => b.ruim)) l[4].ruim = true;
  const px = (x, y, c, s = 4) => { g.fillStyle = c; g.fillRect(Math.round(x / 4) * 4, Math.round(y / 4) * 4, s, s); };
  function pintar(t) {
    g.fillStyle = '#b9cf92'; g.fillRect(0, 0, W, HH); for (let i = 0; i < 26; i++) { const x = (i * 97) % W, y = (i * 53) % HH; g.fillStyle = i % 2 ? '#8fb36a' : '#a3c27c'; g.fillRect(x, y, 34, 12); g.fillRect(x + 8, y - 6, 18, 24); } g.fillStyle = '#6b4a2c'; g.fillRect(0, 26, W, 7); g.fillRect(0, 126, W, 6);
    for (const b of l) { if (b.foi) continue; const yy = b.y + Math.sin(t * 1.6 + b.a) * 2; g.fillStyle = '#5d7a35'; g.fillRect(b.x - 2, b.y < 100 ? 30 : 130, 4, Math.max(4, yy - (b.y < 100 ? 30 : 130) - b.r * .8));
      for (let y = -b.r; y < b.r; y += 4) for (let x = -b.r; x < b.r; x += 4) { const d = Math.hypot(x, y) / b.r; if (d > 1) continue; const lx = Math.cos(b.a) * b.r * .3, ly = b.r * .32, dp = Math.hypot(x - lx, y - ly) / b.r; let c = d > .86 ? '#27315f' : x + y < -b.r * .5 ? '#7d8fd8' : '#4557a3'; if (dp < .16) c = '#1a2145'; else if (b.ruim && dp > .24 && dp < .36) c = '#8b9ad0'; else if (!b.ruim && dp < .27 && ((x + y) / 4 | 0) % 2) c = '#27315f'; px(b.x + x, yy + y, c); }
      if (b.ruim && f > .32) { g.strokeStyle = `rgba(216,67,43,${Math.min(.9, f)})`; g.lineWidth = 3; g.strokeRect(b.x - b.r - 3, yy - b.r - 3, b.r * 2 + 6, b.r * 2 + 6); } }
  }
  const clique = (e) => { const q = cv.getBoundingClientRect(), x = (e.clientX - q.left) / q.width * W, y = (e.clientY - q.top) / q.height * HH, b = l.find((k) => !k.foi && Math.hypot(k.x - x, k.y - y) < k.r + 5); if (b) { b.foi = true; jogo.audio.tocar('coletar', { tom: 1.2 }); } }; cv.addEventListener('pointerdown', clique);
  let ferido = false; const fora = partida.eventos.em('dano', ({ alvo, origem }) => { if (alvo.ehJogador && !origem?.continuo) ferido = true; }); partida.ocupado = (partida.ocupado || 0) + 1;
  try { const ok = await laco(jogo, (dt, t) => { if (!p.el.isConnected || ferido) return 0; pintar(t); ba.style.width = (1 - t / tempo) * 100 + '%'; if (t >= tempo || l.every((b) => b.foi || b.ruim && sabe) || (t > .4 && ['KeyE', 'Escape', 'Tab'].some((k) => jogo.entrada.pressionou(k, true)))) return 1; }); if (!ok) return null; return { boas: l.filter((b) => b.foi && !b.ruim).length, mas: l.filter((b) => b.foi && b.ruim).length }; } finally { fora(); p.fechar(); partida.ocupado--; }
}
