// minijogos — provas curtas (2 a 12 s) que rodam SEM pausar o mundo. Todas: Promise<{ qualidade: 0..1, cancelado? }>.
//   const { qualidade, cancelado } = await ritmo(jogo, { titulo: 'Raspando a pederneira', batidas: 5, dif: .4, sinal });
// Opções comuns: titulo, dif 0..1, sinal (AbortSignal: aborte ao levar dano), andarCancela = true (WASD/setas cancelam).
// direto = true pula o "Começar" (quem chama já deu o sinal); classe: classe extra do painel; fim(q): palavra do resultado.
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

async function rodar(jogo, { titulo = '', ajuda = '', como = '', sinal = null, andarCancela = true, usa = [], toque = null, direto = false, classe = '', fim = null }, montar) {
  if (sinal?.aborted) return { qualidade: 0, cancelado: true }; if (jogo.debug?.auto) return { qualidade: 1 };
  cancelarMinijogo(); const eu = atual = { parar: false }, e = jogo.entrada;
  for (const v of jogo.ui.raiz.querySelectorAll('.mj')) v.remove();
  const el = jogo.ui.el('div', { class: `mj ${classe}`.trim(), html: `<header><span>${escaparHTML(titulo)}</span><small>${ajuda}</small></header><div class="corpo"></div>` });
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
    const saiu = direto ? 'vai' : await laco(jogo, () => {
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
    if (!r.cancelado) { x.pisca(r.qualidade >= .5, r.qualidade >= .75 ? 'sucesso' : r.qualidade >= .4 ? 'bom' : 'erro'); x.q('small').textContent = fim ? fim(r.qualidade) : r.qualidade >= .85 ? 'Perfeito' : r.qualidade >= .6 ? 'Bom' : r.qualidade >= .3 ? 'Passável' : 'Ruim'; setTimeout(() => el.remove(), fim ? 900 : 450); }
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

/** Peixes da linha: nome, o jeito de nadar (dito ao jogador) e as cores do desenho (dorso, barriga, barbatana). */
export const PEIXES = {
  calmo: { nome: 'Lambari manso', jeito: 'Nada devagar.', cores: ['#9fb4c4', '#f4e4c4', '#f0a63a'] },
  arisco: { nome: 'Traíra arisca', jeito: 'Dá arrancadas.', cores: ['#d8432b', '#f3b48a', '#8f2415'] },
  fundo: { nome: 'Bagre do fundo', jeito: 'Fica mais embaixo.', cores: ['#8a6a4c', '#e2cb9d', '#5b4331'] },
  salta: { nome: 'Tainha saltadora', jeito: 'Pula e volta.', cores: ['#f0a63a', '#fff1cf', '#d8432b'] },
};
export const sortearPeixe = () => Object.keys(PEIXES)[Math.floor(Math.random() * 4)];
const CARENCIA = 1.2;
/** As contas da pesca, sem tela. Alturas de 0 (fundo) a 1 (superfície): y = meio do peixe, b = pé da barra, h = tamanho dela. */
function linhaDagua(tipo, dif) {
  const ale = (a, b) => a + Math.random() * (b - a), ag = .45 + dif * 1.1, h = .5 - dif * .4;
  const m = { h, b: 0, vb: 0, y: h * .5, v: 0, prog: .34, auge: .34, t: 0, total: 0, fora: 0, dentro: true, corre: false };
  let alvo = m.y, vm = .3, espera = CARENCIA, n = 0;
  const longe = (min, max, a, b) => { const d = ale(min, max), s = m.y + d > b ? -1 : m.y - d < a ? 1 : Math.random() < .5 ? -1 : 1; return limitar(m.y + s * d, a, b); };
  const JEITOS = {
    calmo() { alvo = n === 1 ? ale(.5, .7) : longe(.18, .4, .2, .92); vm = .32; espera = ale(1.1, 1.9); },
    arisco() { m.corre = n % 2 === 1; if (m.corre) { alvo = n === 1 ? ale(.55, .75) : longe(.24, .42, .2, .92); vm = .75; espera = ale(.6, .8); } else { alvo = longe(.04, .1, .2, .94); vm = .15; espera = ale(.8, 1.5); } },
    fundo() { alvo = n % 2 ? ale(.5, .68) : ale(.16, .36); vm = .36; espera = n % 2 ? ale(1.7, 2.4) : ale(1.1, 1.6); },
    salta() { m.corre = n % 2 === 1; if (m.corre) { alvo = limitar(m.y + ale(.26, .4), .5, .9); vm = .7; espera = .8; } else { alvo = ale(.3, .5); vm = .3; espera = ale(2, 2.8); } },
  };
  m.passo = (dt, sobe) => {
    m.t += dt;
    if ((espera -= dt) <= 0) { n++; JEITOS[tipo](); vm *= ag; espera /= .8 + ag * .2; }
    m.v += limitar(limitar((alvo - m.y) * 5, -vm, vm) - m.v, -4 * dt, 4 * dt); m.y = limitar(m.y + m.v * dt, .05, .95);
    m.vb += (sobe ? 1.75 : -1.6) * (m.dentro ? .8 : 1) * dt; m.vb *= Math.exp(-.7 * dt); m.b += m.vb * dt;
    if (m.b < 0) { m.b = 0; m.vb = m.vb < -.25 ? -m.vb * .35 : 0; } else if (m.b > 1 - h) { m.b = 1 - h; m.vb = Math.min(0, m.vb); }
    m.dentro = m.y > m.b - .015 && m.y < m.b + h + .015;
    if (m.t < CARENCIA) return;
    m.total += dt; if (!m.dentro) m.fora += dt;
    m.prog = limitar(m.prog + (m.dentro ? .135 : -.09 - dif * .09) * dt, 0, 1); m.auge = Math.max(m.auge, m.prog);
  };
  return m;
}
/** Desenho em pontos: d dorso, b barriga, f barbatana, o olho. Dois quadros: a cauda bate. */
const PEIXE = [['....ff........', '...dddddd...ff', '.dddddddddd.ff', 'doddddddddddf.', 'dddbbbbbbbbdf.', '.bbbbbbbbbb.ff', '...bbbbbb...ff', '....ff........'], ['....ff........', '...dddddd.....', '.dddddddddd.f.', 'doddddddddddff', 'dddbbbbbbbbdff', '.bbbbbbbbbb.f.', '...bbbbbb.....', '.....ff.......']];
const pontos = (l, cor) => `<svg viewBox="0 0 ${l[0].length} ${l.length}" shape-rendering="crispEdges">${l.map((s, y) => [...s].map((c, x) => (cor[c] ? `<rect x="${x}" y="${y}" width="1" height="1" fill="${cor[c]}"/>` : '')).join('')).join('')}</svg>`;
const misto = (k) => (k < .5 ? `color-mix(in srgb, var(--ambar) ${k * 200}%, var(--brasa))` : `color-mix(in srgb, #6fbf73 ${k * 200 - 100}%, var(--ambar))`);

/** Coluna de água: segurar Espaço sobe a barra, soltar desce. Peixe dentro da barra enche o medidor; fora, esvazia. peixe: chave de PEIXES. */
export function pesca(jogo, { titulo = 'Peixe na linha', dif = .4, peixe = sortearPeixe(), ...o } = {}) {
  const P = PEIXES[peixe] || PEIXES.calmo, tipo = PEIXES[peixe] ? peixe : 'calmo', regra = 'para a barra subir e solte para descer. Mantenha o peixe dentro dela.';
  return rodar(jogo, { titulo, classe: 'pesca', como: `Segure ${regra}`, usa: ['Space'], toque: { botoes: [['Space', 'Subir', 'g']] }, fim: (q) => (q < .3 ? 'Fugiu' : q >= .995 ? 'Perfeito' : q > .85 ? 'Ótimo' : 'Pegou'), ...o }, (x) => {
    const [d, b, f] = P.cores, m = linhaDagua(tipo, dif), cor = { d, b, f, o: '#12172b' };
    x.corpo.innerHTML = `<div class="texto"><b>${P.nome}</b><i>${P.jeito}</i><p>Segure <span class="tecla">Espaço</span> ${regra}</p><strong></strong></div>
      <div class="agua"><div class="ondas"></div>${[18, 62, 40].map((l, i) => `<s style="left:${l}%;animation-delay:${-i * 1.3}s"></s>`).join('')}<div class="pegador" style="height:${m.h * 100}%"></div><div class="fio"></div><div class="peixe">${PEIXE.map((l) => pontos(l, cor)).join('')}</div></div>
      <div class="medidor"><i></i></div>`;
    const pg = x.q('.pegador'), pe = x.q('.peixe'), fio = x.q('.fio'), me = x.q('.medidor i'), st = x.q('strong'); let nado = 0, dentro = true, correu = false, som = 0;
    return (dt) => {
      x.aperta('Space'); const sobe = x.segura('Space'); for (let r = Math.min(dt, .1); r > 1e-6; r -= 1 / 60) m.passo(Math.min(r, 1 / 60), sobe);
      if (m.corre && !correu) jogo.audio.tocar('agua', { vol: .5, tom: 1.3 }); correu = m.corre;
      if (m.dentro !== dentro) { dentro = m.dentro; if (!dentro && m.t - som > .7) { som = m.t; jogo.audio.tocar('esquiva', { vol: .5 }); } }
      nado += dt * (3 + Math.abs(m.v) * 16); pe.classList.toggle('bate', nado % 2 > 1); pg.classList.toggle('fora', !dentro);
      pg.style.bottom = m.b * 100 + '%'; pe.style.bottom = m.y * 100 + '%'; fio.style.height = (1 - m.y) * 100 + '%';
      me.style.height = m.prog * 100 + '%'; me.style.background = misto(m.prog);
      const s = m.t < CARENCIA ? 'Prepare-se' : dentro ? 'Isso, continue' : m.y > m.b ? 'Suba a barra' : 'Desça a barra'; if (st.textContent !== s) { st.textContent = s; st.className = dentro ? '' : 'mau'; }
      if (m.prog >= 1) return limitar(1 - m.fora / m.total, .5, 1);
      if (m.prog <= 0 || m.t > 90) return Math.min(.29, m.auge * .29);   // 90 s: só para nunca ficar preso
    };
  });
}
