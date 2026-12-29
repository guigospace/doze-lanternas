// conversa.js — a conversa de aliança: ler a pista e escolher a fala, ler o corpo e escolher o gesto, e propor. Se a pessoa aceitar, os dois apertam as mãos.
import { laco } from '../../core/minijogos/laco.js';
import { limitar } from '../../core/util.js';
import { distrito } from '../../dados/distritos.js';
import { HABILIDADES, IDS_HABILIDADES } from '../../dados/habilidades.js';
import { PERSONALIDADES } from '../../dados/tributos.js';
import { ESTILOS, estiloDe } from '../../dados/estilos.js';
import { apostar, premioDaAposta } from '../../dados/estudo.js';
import { falar } from '../../dados/falas.js';
import { aspectoDominante, chanceDeAlianca, aliarAoJogador, anotarRecusa, lanternasPropensao, nomePropensao, nomeChance, barradoPor, EFEITO_ASPECTO } from '../../dados/aliancas.js';
import { prepararConversa, reacaoFala, reacaoGesto, semResposta, RESERVA, jeito } from './assuntos.js';
const TECLAS = ['Digit1', 'Digit2', 'Digit3'];
/** Quanto cada escolha muda a chance. Acertar as duas dá +.30, o teto; resposta morna não muda nada; errar as duas tira .22. O acerto pesa mais que o erro de propósito. */
const VALOR = { fala: { 1: .17, 0: 0, '-1': -.13 }, gesto: { 1: .13, 0: 0, '-1': -.09 } };
export const lanternas = (n, de) => `<span class="ex-lan" role="img" aria-label="${n} de ${de}">${Array.from({ length: de }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`;
const mao = (pele, manga, vira) => `<svg viewBox="0 0 48 30" ${vira ? 'style="transform:scaleX(-1)"' : ''} shape-rendering="crispEdges"><path d="M0 7h14v18H0z" fill="#${manga}"/><path d="M14 8h16v16H14zM18 3h10v5H18zM30 8h14v3H30zM30 12h16v3H30zM30 16h15v3H30zM30 20h12v3H30z" fill="#${pele}"/><path d="M30 11h14v1H30zM30 15h15v1H30zM30 19h12v1H30zM12 7h2v18h-2z" fill="#0004"/></svg>`;

/** As 12 habilidades da pessoa, da melhor para a pior. */
const atributos = (t) => `<div class="atr" role="list" aria-label="Atributos">${IDS_HABILIDADES.slice().sort((a, b) => t.habilidades[b] - t.habilidades[a]).map((k) => { const n = Math.floor(t.habilidades[k]); return `<span role="listitem" class="${n >= 6 ? 'alto' : n >= 3 ? '' : 'baixo'}" title="${HABILIDADES[k].nome}">${HABILIDADES[k].icone}<em>${HABILIDADES[k].nome}</em><b>${n}</b></span>`; }).join('')}</div>`;

/** memo: { extra, pronto } desta pessoa (a conversa só se joga uma vez). Devolve 'aliado', 'recusou' ou 'saiu'. */
export async function conversar({ jogo, pessoa, eu, memo, viu, bonusNota = 0, vivo }) {
  const { ui, audio: au, entrada: en, estado: e } = jogo, t = pessoa.t, d = distrito(t.distrito), h = ui.escapar, asp = aspectoDominante(e), P = PERSONALIDADES[t.personalidade], id = 'painel-conversa', sabe = !!t.estudado, E = ESTILOS[estiloDe(t)], c = prepararConversa(e.semente, t, viu || sabe, e.elenco), par = t.distrito === e.tributo.distrito;
  const dados = { nome: t.nome, jogador: e.tributo.nome, distrito: d.nome }, dizer = (tipo) => falar(jogo, `exibicao.${tipo}.${t.personalidade}`, dados, RESERVA[tipo][t.personalidade] || RESERVA[tipo].leal);
  const chance = () => chanceDeAlianca(e, t, limitar((memo.extra || 0) + bonusNota, -.3, .3));
  en.bloquear(id); const el = ui.el('div', { id: 'ex-conversa', class: 'interativo', html: `<header><div><h3>${h(t.nome)}</h3><small>${h(d.nome)}, distrito ${d.id}${par ? ' (o seu)' : ''}</small></div><div class="jeito"><small>Jeito</small><b>${h(P.frase)}</b></div><div class="prop"><small>${nomePropensao(t)}</small>${lanternas(lanternasPropensao(t), 3)}</div></header>${atributos(t)}${sabe ? `<p class="est"><b>${E.icone} ${E.nome}.</b> Como aliado: ${h(E.ajuda[0].toLowerCase() + E.ajuda.slice(1))}</p>` : ''}<p class="fala" aria-live="polite"></p><div class="meio"></div><footer><span class="asp">${par ? 'Vocês são do mesmo distrito. Isso facilita muito.' : EFEITO_ASPECTO[asp]}</span><span class="ch"></span></footer>` });
  const q = (s) => el.querySelector(s), meio = q('.meio'), corpo = pessoa.a, seg = async (p) => { const x = await p; if (!vivo()) throw SAIU; return x; };
  const pintar = (dif = 0) => { const p = chance(); q('.ch').innerHTML = `Chances: <b>${nomeChance(p)}</b> ${lanternas(p <= 0 ? 0 : Math.max(1, Math.round(p * 5)), 5)}`; if (dif) { q('.ch').classList.remove('sobe', 'desce'); void el.offsetWidth; q('.ch').classList.add(dif > 0 ? 'sobe' : 'desce'); } };
  const fala = (txt, exp = 'neutral', narra = false) => { q('.fala').textContent = narra ? txt : `“${txt}”`; q('.fala').classList.toggle('narra', narra); corpo.p.setExpression?.(exp); if (!narra) for (let i = 0; i < 4; i++) setTimeout(() => au.tocar('voz'), i * 70); };
  const somar = (v) => { memo.extra = Math.round(limitar((memo.extra || 0) + v, -.3, .3) * 100) / 100; pintar(v); };
  /** Botões com relógio opcional. Devolve o índice, ou -1 se o tempo acabar. */
  const escolher = (ops, tempo = 0, titulo = '') => {
    meio.innerHTML = `${titulo ? `<p class="titulo">${titulo}</p>` : ''}<div class="ops">${ops.map((o, i) => `<button data-i="${i}"${o.cls ? ` class="${o.cls}"` : ''}><b>${i + 1}</b><span>${h(o.texto)}</span></button>`).join('')}</div>${tempo ? '<div class="barra"><i style="width:100%"></i></div>' : ''}`;
    let r; meio.onclick = (ev) => { const b = ev.target.closest('[data-i]'); if (b) r = +b.dataset.i; }; if (en.gp || !tempo) meio.querySelector('button').focus({ preventScroll: true }); const barra = meio.querySelector('.barra i'); let tq = 4;
    return seg(laco(jogo, (_, s) => {
      if (!vivo()) return -1; if (s > .25) TECLAS.forEach((k, i) => { if (i < ops.length && en.pressionou(k, true)) r = i; }); if (!tempo && s > .25 && en.pressionou('Escape', true)) r = ops.length - 1;
      if (r !== undefined && s > .25) { au.tocar('clique'); meio.onclick = null; return r; } r = undefined; if (!tempo) return; const falta = tempo - s; barra.style.width = Math.max(0, falta / tempo) * 100 + '%'; if (falta < tq) { tq = Math.ceil(falta) - 1; au.tocar('tique'); } if (falta <= 0) { meio.onclick = null; return -1; }
    }));
  };
  const espera = (s) => seg(jogo.esperar(s));
  /** Aperto de mão depois do sim: só simbólico, sem tecla e sem nota. As mãos se encontram uma vez, com a fala de aceite. */
  async function aperto(aceite) {
    const pele = (x) => x.config.skin || 'C98E6B'; meio.innerHTML = `<div class="aperto" aria-hidden="true"><div class="m e">${mao(pele(e.tributo), distrito(e.tributo.distrito).cores[0])}</div><div class="m d">${mao(pele(t), d.cores[0], true)}</div></div>`;
    const E = meio.querySelector('.e'), D = meio.querySelector('.d'), por = (x, y) => { E.style.transform = `translate(${-x}%, ${y}px)`; D.style.transform = `translate(${x}%, ${y}px)`; }; por(100, 0); fala(aceite, 'happy'); eu.tocar('ExiAperto', { manter: true }); corpo.tocar('ExiAperto', { manter: true });
    await seg(jogo.animar(.5, (k) => por((1 - k) * 100, 0))); au.tocar('martelo', { vol: .5, tom: .6 }); au.tocar('sucesso'); meio.firstChild.classList.add('junto');
    await seg(jogo.animar(.5, (k) => por(0, Math.sin(k * Math.PI * 2) * -6))); await espera(.8);
  }
  /** Quem você estudou pode virar alvo da sua aposta. Devolve true se a escolha foi essa. */
  const aposta = () => (sabe && !par && e.aposta?.id !== t.id ? [{ texto: 'Marcar como alvo e apostar', valor: 'alvo' }] : []);
  async function marcarAlvo() { apostar(e, t); au.tocar('bom'); pintar(); fala(`Você apostou em segredo que vai derrotar ${t.nome}. Se conseguir, ganha um prêmio ${premioDaAposta(t).nome} na arena.`, 'neutral', true); await escolher([{ texto: 'Certo', cls: 'forte' }], 0, 'Só dá para ter um alvo por vez. Se vocês virarem aliados, a aposta é desfeita.'); return 'saiu'; }
  try {
    pintar(); corpo.soltar(); const x = barradoPor(e, t.id), quem = x && e.elenco.find((o) => o.id === x);
    if (quem) {   // relação secreta: não suporta alguém que já está com o jogador
      q('.asp').textContent = ''; anotarRecusa(e, t.id); corpo.tocar('ExiNao'); au.tocar('erro'); fala(falar(jogo, 'exibicao.barrado', { ...dados, outro: quem.nome }, `Eu vi você com ${quem.nome}. Com essa pessoa eu não ando.`), 'angry'); await escolher([{ texto: 'Entendi.', cls: 'forte' }], 0, `${h(t.nome)} não quer aliança com quem anda com ${h(quem.nome)}.`); return 'recusou';
    }
    fala(dizer('saudacao'));
    if (!memo.pronto) {
      const q1 = [{ texto: 'Puxar conversa', cls: 'forte' }, ...aposta(), { texto: 'Agora não' }], r1 = await escolher(q1, 0, viu || sabe ? `${viu ? 'Você viu a apresentação' : 'Você estudou esta pessoa'}: ${h(t.nome)} ${jeito(t).dica}.` : ''); if (q1[r1].valor === 'alvo') return await marcarAlvo(); if (r1 !== 0) return 'saiu';
      memo.pronto = true; const mais = asp === 'astucia' ? 4 : 0;
      fala(c.pista); let i = await escolher(c.falas, 11 + mais, 'O que você responde? A fala dessa pessoa dá uma pista.'), v = i < 0 ? -1 : c.falas[i].v;
      somar(i < 0 ? -.06 : VALOR.fala[v]); au.tocar(v > 0 ? 'bom' : v < 0 ? 'erro' : 'clique'); meio.innerHTML = ''; corpo.tocar(v > 0 ? 'ExiSim' : v < 0 ? 'ExiNao' : 'ExiPensa'); fala(i < 0 ? semResposta(jogo) : reacaoFala(jogo, v), v > 0 ? 'happy' : v < 0 ? 'angry' : 'neutral'); await espera(1.9);
      fala(c.corpo, c.humor.cara, true); i = await escolher(c.gestos, 10 + mais, 'O que você faz? Repare no corpo dessa pessoa.'); v = i < 0 ? -1 : c.gestos[i].v;
      somar(i < 0 ? -.05 : VALOR.gesto[v]); au.tocar(v > 0 ? 'bom' : v < 0 ? 'erro' : 'clique'); meio.innerHTML = ''; if (v > 0) fala(c.humor.valeu, 'happy'); else fala(reacaoGesto(jogo, v, t.nome), v < 0 ? 'angry' : 'neutral', true); await espera(1.7);
    }
    const p = chance(), q2 = [{ texto: 'Propor uma aliança', cls: 'forte' }, ...aposta(), { texto: 'Agora não. Depois eu volto.' }], r2 = await escolher(q2, 0, `Suas chances são: ${nomeChance(p).toLowerCase()}. ${p >= .5 ? '' : 'Quem recusa não muda de ideia.'}`); if (q2[r2].valor === 'alvo') return await marcarAlvo(); if (r2 !== 0) return 'saiu';
    meio.innerHTML = '<div class="pensa"><i></i><i></i><i></i></div>'; fala(`${t.nome} pensa um pouco…`, 'neutral', true); corpo.tocar('ExiPensa'); for (let i = 0; i < 3; i++) { await espera(.55); meio.querySelectorAll('.pensa i')[i].className = 'on'; au.tocar('tique', { tom: .7 + i * .15 }); } await espera(.6);
    const sim = Math.random() < chance() && aliarAoJogador(e, t.id, Math.round((par ? 60 : 50) + (memo.extra || 0) * 50));
    if (sim) { await aperto(dizer('aceita')); corpo.tocar('ExiFesta'); eu.soltar(); } else { anotarRecusa(e, t.id); corpo.tocar('ExiNao'); au.tocar('erro'); fala(dizer('recusa'), 'bored'); }
    await escolher([{ texto: sim ? 'Combinado!' : 'Tudo bem.', cls: 'forte' }], 0, sim ? `Aliança feita com ${h(t.nome)}.` : `${h(t.nome)} não quis a aliança.`); return sim ? 'aliado' : 'recusou';
  } finally { el.remove(); corpo.p.setExpression?.('neutral'); en.liberar(id); }
}
export const SAIU = Symbol('saiu');
