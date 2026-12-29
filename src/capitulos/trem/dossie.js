// dossie.js — vagão-arquivo: os 23 rivais como apareceram na cerimônia de cada distrito. Ver a gravação (5 no máximo) revela o jeito e o ponto fraco.
import { createCharacter, portrait, disposePortraits } from 'guigo-voxel-character-creator';
import { HABILIDADES } from '../../dados/habilidades.js';
import { ESTILOS, estiloDe, fraseDe } from '../../dados/estilos.js';
import { apostar, premioDaAposta } from '../../dados/estudo.js';
import { distrito } from '../../dados/distritos.js';
import { Ator } from '../../core/ator.js';
import { sorteador } from '../../core/util.js';
import { falar } from '../../dados/falas.js';
import { anotar } from '../capital/comum.js';
export const FICHAS = 5;
const PISTAS = {
  cacador: ['Subiu ao palco sorrindo, como se estivesse esperando por isso.', 'Encarou a câmera o tempo todo, sem piscar.', 'Quando chamaram seu nome, levantou o punho para a multidão.'],
  sobrevivente: ['Demorou para subir ao palco e ficou olhando para os lados.', 'Ficou o tempo todo atrás do parceiro, quase escondido.', 'Guardou no bolso o pão que ofereceram.'],
  oportunista: ['Cumprimentou todo mundo no palco, até os guardas.', 'Sorriu para a câmera e acenou para o público.', 'Fez amizade com o apresentador em dois minutos.'],
  leal: ['Abraçou a família e prometeu voltar.', 'Segurou a mão do parceiro para dar força.', 'Pediu desculpas aos amigos antes de subir no trem.'],
  impulsivo: ['Discutiu com um guarda antes de subir ao palco.', 'Subiu correndo e quase caiu na escada.', 'Chutou uma cadeira quando chamaram seu nome.'],
  estrategista: ['Ficou em silêncio, observando cada pessoa no palco.', 'Não mostrou nenhuma reação quando chamaram seu nome.', 'Fez várias perguntas sobre as regras.'],
};
const FRACO = {
  folego: 'Cansa rápido. Faça correr e ataque quando parar.', tempera: 'Não aguenta frio nem calor. Vai ficar perto de fogo e de água.', furtividade: 'Faz muito barulho. Dá para ouvir de longe.',
  agilidade: 'É lento para virar. Desvie para o lado e ataque em seguida.', forca: 'Não segura golpe forte. Use o ataque carregado.', armadilhas: 'Não olha onde pisa. Vai cair fácil em armadilhas.', medicina: 'Não sabe cuidar de ferimentos. Um corte que sangra já faz estrago.',
};
export function fraquezaDe(f) { const r = sorteador('fraco' + f.id + f.nome), l = r.embaralhar(Object.keys(FRACO)); return l.reduce((a, b) => (f.habilidades[b] < f.habilidades[a] ? b : a)); }
export const pistaDe = (f) => sorteador('pista' + f.id + f.nome).de(PISTAS[f.personalidade] || PISTAS.sobrevivente);
const fortes = (f, n) => Object.entries(f.habilidades).sort((a, b) => b[1] - a[1]).slice(0, n);
const ARMA = { laminas: 'dagger', hastes: 'spear', pontaria: 'bow', forca: 'axe2H', agilidade: 'sword1H', oficio: 'axe2H', furtividade: 'dagger', armadilhas: 'spear', folego: 'spear', tempera: 'sword2H', forrageio: 'staff', medicina: 'staff' };
const MOV = ['Attack', 'Roll', 'Jump'];

const retratos = new Map();
function retratar(jogo, f) {
  const k = f.id + f.nome; if (retratos.has(k)) return retratos.get(k);
  const p = createCharacter(f.config, { cache: true }); let u = '';
  try { u = portrait(p, { size: 128, framing: 'bust', background: '#' + distrito(f.distrito).cores[1] }).toDataURL(); } catch (e) { console.warn('retrato', e); } finally { p.dispose(); }
  retratos.set(k, u); return u;
}
export function soltarRetratos() { disposePortraits(); }

/** Passa a gravação no tablado. Perpétua comenta enquanto o rival aparece treinando no distrito dele. */
async function gravacao({ jogo, cena, mundo, jogador, palco, corte }, f) {
  const r = sorteador('grav' + f.id + f.nome), vel = 1, ator = new Ator({ ...f.config, rightWeapon: ARMA[fortes(f, 1)[0][0]] || null }, { mundo, cena, x: palco.x, z: palco.z, rot: Math.PI }); ator.congelado = true; ator.pos.y = .15;
  corte.comecar(); corte.el?.remove(); jogador.ator.grupo.visible = false;
  const tela = jogo.ui.el('div', { id: 'gravacao', html: `<p>${jogo.ui.escapar(f.nomeCompleto)}<small>Gravado em ${jogo.ui.escapar(distrito(f.distrito).nome)}, no dia da cerimônia</small></p>` });
  const cam = (a, d) => { jogo.camera.position.set(palco.x + Math.sin(a) * d, 1.55, palco.z + Math.cos(a) * d); jogo.camera.lookAt(palco.x, 1, palco.z); };
  corte.extra = { atualizar(dt) { ator.atualizar(dt); } }; let i = 0, vivo = true; const passos = (async () => { while (vivo) { await ator.tocar(MOV[i++ % MOV.length], { vel }); await jogo.esperar(.3); } })();
  jogo.animar(9, (k) => { if (vivo) cam(Math.PI - .42 + k * .4, 2.9 - k * .4); }); cam(Math.PI - .42, 2.9);
  await jogo.esperar(1.1); await jogo.ui.dialogo('Perpétua Salgueiro', [falar(jogo, 'trem.gravacao', { nome: f.nome, frase: fraseDe(f) }), FRACO[fraquezaDe(f)]]);
  vivo = false; corte.extra = null; tela.remove(); ator.soltar(); ator.dispose(); passos.catch(() => {}); jogador.ator.grupo.visible = true; corte.acabar();
}

/** Abre o dossiê. Promessa resolvida ao fechar. ctx: { jogo, cena, mundo, jogador, palco, corte } */
export function abrirDossie(ctx) {
  const { jogo } = ctx, e = jogo.estado, lista = e.elenco.filter((t) => !t.ehJogador), esc = (t) => jogo.ui.escapar(t); e.atencao ??= FICHAS;
  let sel = lista.find((t) => t.distrito !== e.tributo.distrito) || lista[0], painel, ativo = true;
  return new Promise((fim) => {
    const fechar = () => { ativo = false; removeEventListener('keydown', tecla); painel?.fechar(); jogo.entrada.liberar('dossie'); fim(); };
    const tecla = (ev) => { if (!painel) return; if (ev.code === 'Escape') fechar(); const d = { ArrowRight: 1, KeyD: 1, ArrowLeft: -1, KeyA: -1 }[ev.code]; if (d) { sel = lista[(lista.indexOf(sel) + d + lista.length) % lista.length]; ficha(); } if (ev.code === 'KeyE' && !ev.repeat) sel.estudado ? mirar() : estudar(); };
    const grade = () => {
      painel.el.querySelector('.fichas').innerHTML = `Gravações que dá para ver: ${Array.from({ length: FICHAS }, (_, i) => `<i class="${i < e.atencao ? '' : 'gasta'}"></i>`).join('')}`;
      painel.el.querySelector('.lista').innerHTML = lista.map((t, i) => { const u = retratos.get(t.id + t.nome); return `<button data-i="${i}" aria-pressed="${t === sel}" title="${esc(t.nomeCompleto)}" style="--c:#${distrito(t.distrito).cores[0]}">${u ? `<img alt="" src="${u}">` : ''}<b>${t.distrito}</b>${t.estudado ? `<span class="ok">${e.aposta?.id === t.id ? '🎯' : '●'}</span>` : ''}</button>`; }).join('');
    };
    const ficha = () => {
      const f = sel, d = distrito(f.distrito), par = f.distrito === e.tributo.distrito, E = ESTILOS[estiloDe(f)];
      painel.el.querySelectorAll('.lista button').forEach((b, i) => b.setAttribute('aria-pressed', lista[i] === f));
      painel.el.querySelector('.ficha').innerHTML = `<div class="cab"><div><img alt="Retrato de ${esc(f.nome)}" src="${retratar(jogo, f)}"></div><div><h2>${esc(f.nomeCompleto)}</h2><p>Distrito ${d.id}, ${esc(d.nome)}. ${f.idade} anos.<br>${esc(d.oficio)}.<br>Quem é de lá costuma ser bom em ${HABILIDADES[d.primaria].nome.toLowerCase()}.</p></div></div>
        <div class="pista"><b>Na cerimônia:</b> ${esc(pistaDe(f))}</div>
        ${f.estudado ? `<div class="hab">${fortes(f, 3).map(([h, n]) => `<span>${HABILIDADES[h].nome}</span><div class="barra"><i style="width:${n * 10}%"></i></div>`).join('')}</div><div class="segredo"><b>${E.icone} ${E.nome}:</b> ${esc(f.nome)} ${esc(E.frase)}. ${esc(E.dica)}<br><b>Ponto fraco:</b> ${esc(FRACO[f.fraqueza || fraquezaDe(f)])}<br><b>Se virar aliado:</b> ${esc(E.ajuda)}</div>${e.aposta?.id === f.id ? `<p style="margin:0"><b>🎯 Este é o seu alvo.</b> Derrote ${esc(f.nome)} na arena e ganhe um prêmio ${premioDaAposta(f).nome}. Se outro derrotar antes, o público fica decepcionado.</p>` : ''}` : '<p style="margin:0">Assista à gravação para descobrir o jeito e o ponto fraco. Na arena, você reconhece de longe quem estudou e bate mais forte nele.</p>'}
        ${par ? '<p style="margin:0">É do seu distrito e está neste trem. Você também pode ir lá conversar.</p>' : ''}
        <div class="acoes">${f.estudado ? '' : `<button class="botao brasa" data-a="ver" ${e.atencao > 0 ? '' : 'disabled'}>${e.atencao > 0 ? 'Assistir à gravação' : 'Você já assistiu a cinco'}</button>`}${f.estudado && !par ? `<button class="botao${e.aposta?.id === f.id ? '' : ' brasa'}" data-a="alvo">${e.aposta?.id === f.id ? 'Desfazer a aposta' : '🎯 Marcar como alvo e apostar'}</button>` : ''}<button class="botao" data-a="sair">Fechar</button></div>`;
    };
    const abrir = () => { painel = jogo.ui.painel('<div class="grade"><div class="topo"><h2>Os outros 23 tributos</h2><div class="fichas"></div></div><div class="lista"></div></div><div class="ficha"></div>', { classe: '', estilo: '' }); painel.el.id = 'dossie';
      painel.el.onclick = (ev) => { const b = ev.target.closest('button'); if (!b) return; if (b.dataset.i) { sel = lista[+b.dataset.i]; jogo.audio.tocar('clique'); ficha(); } if (b.dataset.a === 'sair') fechar(); if (b.dataset.a === 'ver') estudar(); if (b.dataset.a === 'alvo') mirar(); }; grade(); ficha(); };
    const mirar = () => { if (sel.distrito === e.tributo.distrito || !apostar(e, sel)) return; jogo.audio.tocar(e.aposta ? 'bom' : 'clique'); grade(); ficha(); painel.el.querySelector('[data-a=alvo]')?.focus({ preventScroll: true }); };
    const estudar = async () => {
      const f = sel; if (!painel || f.estudado || e.atencao <= 0) return;
      e.atencao--; painel.fechar(); painel = null; await gravacao(ctx, f); f.gravacaoVista = f.estudado = true; f.fraqueza = fraquezaDe(f);
      jogo.audio.tocar('bom'); anotar(jogo, `${f.nome} (distrito ${f.distrito}) ${fraseDe(f)}. ${FRACO[f.fraqueza]}`);
      abrir();
    };
    jogo.entrada.bloquear('dossie'); addEventListener('keydown', tecla); abrir();   // um bloqueio só para a visita inteira: entre a gravação e a volta à lista o ponteiro não some
    (async () => { for (const f of lista) { if (!ativo) return; const novo = !retratos.has(f.id + f.nome); retratar(jogo, f); if (novo) await new Promise((ok) => setTimeout(ok, 0)); { if (painel) { const b = painel.el.querySelectorAll('.lista button')[lista.indexOf(f)]; if (b && !b.querySelector('img')) b.insertAdjacentHTML('afterbegin', `<img alt="" src="${retratos.get(f.id + f.nome)}">`); } } } })();
  });
}
