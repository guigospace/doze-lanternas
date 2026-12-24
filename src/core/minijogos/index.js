// minijogos — provas curtas (2 a 6 s) que rodam SEM pausar o mundo. Todas: Promise<{ qualidade: 0..1, cancelado? }>.
//   const { qualidade, cancelado } = await ritmo(jogo, { titulo: 'Raspando a pederneira', batidas: 5, dif: .4, sinal });
// Opções comuns: titulo, dif 0..1, sinal (AbortSignal: aborte ao levar dano), andarCancela = true (WASD/setas cancelam).
// Tecla de ação: Espaço (consumida: o corpo não pula). Só um por vez: começar outro cancela o anterior.
import './minijogos.css';
import { escaparHTML, limitar } from '../util.js';
import { laco } from './laco.js';
export { laco };

const ANDAR = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
const NOMES = { Space: 'Espaço', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→' };
export const nomeTecla = (c) => NOMES[c] || c.replace(/^(Key|Digit)/, '');
let atual = null;
/** Há um minijogo na tela? (a arena pode evitar abrir outra interação) */
export const emMinijogo = () => !!atual;
export const cancelarMinijogo = () => { if (atual) atual.parar = true; };

async function rodar(jogo, { titulo = '', ajuda = '', como = '', sinal = null, andarCancela = true, usa = [], toque = null }, montar) {
  if (sinal?.aborted) return { qualidade: 0, cancelado: true };
  cancelarMinijogo(); const eu = atual = { parar: false }, e = jogo.entrada;
  for (const v of jogo.ui.raiz.querySelectorAll('.mj')) v.remove();
  const el = jogo.ui.el('div', { class: 'mj', html: `<header><span>${escaparHTML(titulo)}</span><small>${ajuda}</small></header><div class="corpo"></div>` });
  let valendo = false; const largar = e.toque.usar(() => ({ andar: andarCancela, pausa: true, ...(valendo || toque?.botoes?.[0]?.[0] === 'Space' ? toque : null) }));   // na tela: só os botões da prova
  const bloqueios = new Set(e.bloqueios), presas = new Set(ANDAR.filter((c) => e.baixas.has(c)));
  const x = {
    el, corpo: el.querySelector('.corpo'),
    q: (s) => el.querySelector(s),
    aperta(c) { const r = e.pressionou(c, true); if (r) e.consumir(c); return r; },
    segura: (c) => e.segurando(c, true),
    pisca(bom, som = bom ? 'bom' : 'erro', o) { el.classList.remove('ok', 'mal'); void el.offsetWidth; el.classList.add(bom ? 'ok' : 'mal'); jogo.audio.tocar(som, o); },
  };
  try {
    x.corpo.innerHTML = `<p class="pronto">${como}</p><p class="pronto"><span class="tecla">Espaço</span> <b>Começar</b></p>`;
    const saiu = await laco(jogo, () => {
      if (eu.parar || sinal?.aborted || !el.isConnected) return 'fim';
      for (const c of [...presas]) if (!e.baixas.has(c)) presas.delete(c);
      if (andarCancela) for (const c of ANDAR) if (e.baixas.has(c) && !presas.has(c)) return 'fim';
      if (x.aperta('Space')) return 'vai';
    });
    if (saiu === 'fim') { el.remove(); return { qualidade: 0, cancelado: true }; }
    x.corpo.innerHTML = ''; valendo = true; const passo = montar(x);
    const r = await laco(jogo, (dt, t) => {
      if (eu.parar || sinal?.aborted || !el.isConnected) return { qualidade: 0, cancelado: true };
      for (const b of e.bloqueios) if (b !== 'pausa' && !bloqueios.has(b)) return { qualidade: 0, cancelado: true };   // abriu um menu
      for (const c of [...presas]) if (!e.baixas.has(c)) presas.delete(c);
      if (andarCancela) for (const c of ANDAR) if (!usa.includes(c) && e.baixas.has(c) && (!presas.has(c) || t > .6)) return { qualidade: 0, cancelado: true };
      const f = passo(dt, t);
      for (const c of usa) if (c !== 'Space') { e.consumir(c); if (ANDAR.includes(c)) e.baixas.delete(c); }                // o corpo não anda com as teclas do minijogo
      return f === undefined ? undefined : { qualidade: limitar(f, 0, 1) };
    });
    if (!r.cancelado) { x.pisca(r.qualidade >= .5, r.qualidade >= .75 ? 'sucesso' : r.qualidade >= .4 ? 'bom' : 'erro'); x.q('small').textContent = r.qualidade >= .85 ? 'Perfeito' : r.qualidade >= .6 ? 'Bom' : r.qualidade >= .3 ? 'Passável' : 'Ruim'; setTimeout(() => el.remove(), 450); }
    else el.remove();
    return r;
  } catch (erro) { el.remove(); throw erro; } finally { largar(); if (atual === eu) atual = null; }
}

/** Notas correm até a marca: Espaço na hora certa. O compasso não é regular; toque em falso desconta. */
export function ritmo(jogo, { titulo = 'No compasso', batidas = 5, dif = .4, ...o } = {}) {
  return rodar(jogo, { titulo, ajuda: '<span class="tecla">Espaço</span> na marca', usa: ['Space'], toque: { botoes: [['Space', 'Agora', 'g']] }, como: 'As notas correm até a marca. Aperte no momento em que cada uma chegar.', ...o }, (x) => {
    const base = .72 - dif * .26, janela = .2 - dif * .07, vel = 190 + dif * 60, MARCA = 46;
    const notas = []; let t0 = 1; for (let i = 0; i < batidas; i++) { notas.push({ t: t0, v: null }); t0 += base * (Math.random() < .35 ? .62 : 1); }
    x.corpo.innerHTML = `<div class="trilho"><div class="alvo" style="left:${MARCA}px"></div></div>`;
    for (const n of notas) { n.el = document.createElement('div'); n.el.className = 'nota'; x.corpo.firstChild.append(n.el); }
    let falsos = 0;
    const marca = (n, v) => { n.v = v; n.el.classList.add(v > 0 ? 'boa' : 'ma'); };
    return (dt, t) => {
      if (x.aperta('Space')) {
        const n = notas.find((m) => m.v === null && Math.abs(m.t - t) < janela);
        if (n) { const e = Math.abs(n.t - t) / janela; marca(n, e < .4 ? 1 : 1.25 - e * .85); x.pisca(true, 'bom', { tom: e < .4 ? 1.25 : 1 }); } else { falsos++; x.pisca(false); }
      }
      for (const n of notas) { if (n.v === null && t > n.t + janela) { marca(n, 0); x.pisca(false); } n.el.style.left = MARCA + (n.t - t) * vel + 'px'; }
      if (notas.every((n) => n.v !== null)) return notas.reduce((s, n) => s + n.v, 0) / batidas - falsos * .12;
    };
  });
}

/** Ponteiro varre a barra: Espaço dentro da zona (miolo âmbar = perfeito). A zona muda de lugar e encolhe. */
export function precisao(jogo, { titulo = 'Mão firme', dif = .4, vezes = 3, ...o } = {}) {
  return rodar(jogo, { titulo, ajuda: '<span class="tecla">Espaço</span> na zona', usa: ['Space'], toque: { botoes: [['Space', 'Agora', 'g']] }, ...o }, (x) => {
    x.corpo.innerHTML = '<div class="trilho"><div class="zona"></div><div class="agulha"></div></div>';
    const z = x.q('.zona'), ag = x.q('.agulha'); let i = 0, soma = 0, c, larg, f = 0, per, pausa = 0;
    const nova = () => { larg = (.24 - dif * .11) * (1 - i * .08); c = larg / 2 + .18 + Math.random() * (.8 - larg); per = (1.25 - dif * .45) * (1 - i * .06); f = 0; z.style.left = (c - larg / 2) * 100 + '%'; z.style.width = larg * 100 + '%'; };
    nova();
    const fecha = (q) => { soma += q; i++; pausa = .28; x.pisca(q > 0, q > .85 ? 'martelo' : q > 0 ? 'bom' : 'erro'); };
    return (dt) => {
      if (pausa > 0) { x.aperta('Space'); pausa -= dt; if (pausa <= 0) { if (i >= vezes) return soma / vezes; nova(); } return; }
      f += dt / per; const u = f % 2, p = u < 1 ? u : 2 - u; ag.style.left = p * 100 + '%';
      if (x.aperta('Space')) { const e = Math.abs(p - c) / (larg / 2); fecha(e < .34 ? 1 : e <= 1 ? 1.1 - e * .6 : 0); } else if (f >= 2) fecha(0);
    };
  });
}

/** Ponteiro instável com rajadas: mouse (ou Z/C) segura no centro por `dur` segundos. A câmera não gira enquanto isso. */
export function equilibrio(jogo, { titulo = 'Equilíbrio', dur = 4, dif = .4, ...o } = {}) {
  const mv = new AbortController();
  return rodar(jogo, { titulo, toque: { olhar: true, botoes: [] }, ajuda: '<span data-gp="alavanca direita" data-tq="arraste o dedo para os lados">mouse ou <span class="tecla">Z</span><span class="tecla">C</span></span>', usa: ['KeyZ', 'KeyC'], ...o }, (x) => {
    const zona = .46 - dif * .16;
    x.corpo.innerHTML = `<div class="trilho"><div class="zona" style="left:${50 - zona * 50}%;width:${zona * 100}%"></div><div class="agulha"></div></div><div class="barra"><i></i></div>`;
    const ag = x.q('.agulha'), ba = x.q('.barra i'), e = jogo.entrada; let p = (Math.random() < .5 ? -1 : 1) * .3, v = 0, bom = 0, aj = 0, raj = 0, prox = .7, solto = 0, som = 0;
    addEventListener('mousemove', (m) => { if (!document.pointerLockElement) solto += m.movementX; }, { signal: mv.signal });
    return (dt, t) => {
      const m = e.gp ? 0 : e.dx || solto; e.dx = e.dy = 0; solto = 0;
      if (t > prox) { prox = t + .7 + Math.random() * .7; raj = (Math.random() < .5 ? -1 : 1) * (1.1 + dif * 1.6); jogo.audio.tocar('esquiva', { vol: .3 }); }
      raj *= Math.exp(-3 * dt); aj = e.gp ? e.controle.olhar.x : (x.segura('KeyC') ? 1 : 0) - (x.segura('KeyZ') ? 1 : 0);
      v += (p * (2.6 + dif * 2) + raj + aj * 5) * dt + limitar(m, -80, 80) * .011; v *= Math.exp(-2.2 * dt); p += v * dt;
      if (Math.abs(p) > 1) { p = Math.sign(p); v = 0; if ((som -= dt) <= 0) { som = .4; x.pisca(false); } }
      const a = Math.abs(p); bom += dt * (a < zona * .35 ? 1 : a < zona ? .85 : 0);
      ag.style.left = 50 + p * 50 + '%'; ba.style.width = Math.min(100, t / dur * 100) + '%';
      if (t >= dur) return (bom / dur - .35) / .58;
    };
  }).finally(() => mv.abort());
}

const MARCAS = { KeyE: '●', KeyF: '▲', KeyQ: '■', KeyC: '◆' };   // no toque, quatro sinais em vez de letras
/** Repita as teclas na ordem, contra o tempo. teclas: códigos ('KeyE') ou quantidade; padrão 5 sorteadas. */
export function sequencia(jogo, { titulo = 'Na ordem', teclas = 5, dif = .4, ...o } = {}) {
  if (typeof teclas === 'number') { const l = jogo.entrada.tq ? Object.keys(MARCAS) : jogo.entrada.gp ? ['KeyE', 'KeyF', 'KeyQ', 'KeyC', 'KeyX', 'Space'] : ['KeyE', 'KeyF', 'KeyR', 'KeyC', 'KeyZ', 'KeyX']; let u; teclas = Array.from({ length: teclas }, () => { let k; do k = l[Math.floor(Math.random() * l.length)]; while (k === u); return u = k; }); }
  const letras = jogo.entrada.tq && teclas.every((c) => MARCAS[c]), nome = (c) => (letras ? MARCAS[c] : nomeTecla(c));
  const usa = [...new Set([...teclas, 'KeyE', 'KeyF', 'KeyR', 'KeyC', 'KeyZ', 'KeyX', 'KeyQ', 'Space'])];
  return rodar(jogo, { titulo, ajuda: 'aperte na ordem', como: 'Vão aparecer alguns botões. Aperte todos na ordem, da esquerda para a direita.', usa, toque: { botoes: (letras ? Object.keys(MARCAS) : [...new Set(teclas)]).map((c) => [c, nome(c)]) }, ...o }, (x) => {
    const dur = .6 + teclas.length * (1 - dif * .42); let i = 0, erros = 0;
    x.corpo.innerHTML = `<div class="teclas">${teclas.map((c) => `<span class="tecla${letras ? ' fixo' : ''}">${escaparHTML(nome(c))}</span>`).join('')}</div><div class="barra"><i></i></div>`;
    const ks = [...x.corpo.querySelectorAll('.tecla')], ba = x.q('.barra i'); ks[0]?.classList.add('agora');
    return (dt, t) => {
      for (const c of usa) if (x.aperta(c) && i < teclas.length) {
        if (c === teclas[i]) { ks[i].classList.remove('agora'); ks[i].classList.add('foi'); i++; ks[i]?.classList.add('agora'); jogo.audio.tocar('bom', { tom: .9 + i * .08, vol: .8 }); } else { erros++; x.pisca(false); }
      }
      ba.style.width = Math.max(0, 1 - t / dur) * 100 + '%';
      if (i >= teclas.length) return 1 - erros * .15 - Math.max(0, t / dur - .75) * .8;
      if (t >= dur) return i / teclas.length * .5 - erros * .1;
    };
  });
}

/** Tensão da linha: segure Espaço para recolher, solte quando o peixe puxa. Frouxa demais ele foge; esticada demais arrebenta. */
export function pesca(jogo, { titulo = 'Peixe na linha', dif = .4, ...o } = {}) {
  return rodar(jogo, { titulo, ajuda: 'segure <span class="tecla">Espaço</span>, solte no puxão', como: 'Segure para puxar a linha. Quando o peixe puxar, solte. Mantenha o marcador dentro da faixa.', usa: ['Space'], toque: { botoes: [['Space', 'Puxar', 'g']] }, ...o }, (x) => {
    const a = .34, b = .8 - dif * .12;
    x.corpo.innerHTML = `<div class="trilho"><div class="zona" style="left:${a * 100}%;width:${(b - a) * 100}%"></div><div class="agulha"></div></div><div class="barra"><i></i></div>`;
    const ag = x.q('.agulha'), ba = x.q('.barra i'), aj = x.q('small'); let ten = .45, prog = 0, puxa = 0, prox = 1.1, aviso = 0, fora = 0, total = 0;
    return (dt, t) => {
      x.aperta('Space'); const seg = x.segura('Space');
      if (t > prox && !aviso) { aviso = .35; aj.textContent = 'vai puxar!'; jogo.audio.tocar('agua', { vol: .7 }); }
      if (aviso > 0) { aviso -= dt; if (aviso <= 0) { aviso = 0; puxa = .55 + dif * .35; prox = t + puxa + .8 + Math.random() * .8; aj.textContent = 'PUXANDO'; } }
      if (puxa > 0) { puxa -= dt; if (puxa <= 0) aj.textContent = 'recolha'; }
      ten += (seg ? .62 : -.6) * dt + (puxa > 0 ? .55 + dif * .3 : 0) * dt; ten = Math.max(0, ten);
      const na = ten > a && ten < b; total += dt; if (!na) fora += dt; else prog += dt * (seg ? .34 : .2) * (1.1 - dif * .25);
      if (ten < a) prog = Math.max(0, prog - dt * .12);
      ag.style.left = Math.min(1, ten) * 100 + '%'; ba.style.width = Math.min(1, prog) * 100 + '%';
      if (ten >= 1) { aj.textContent = 'arrebentou'; return prog * .25; }
      if (ten <= .02 && t > 1) return prog * .2;
      if (prog >= 1) return 1 - fora / total * 1.1;
      if (t > 8) return prog * .5;
    };
  });
}
