// Prólogo: um livro oficial de história com ilustrações vivas. A quinta imagem não está no livro: rasga a página e toma a tela.
import * as THREE from 'three';
import { limitar } from '../../core/util.js';
import { marcha, enchente, trevas, perdao, segredo } from './cenas.js';
import './prologo.css';

const PAGINAS = [
  { titulo: 'A marcha dos vinte e quatro', faz: marcha, dur: 12, musica: 'luto', som: (a) => a.tocar('multidao', { vol: .22 }), texto: 'Durante três séculos, a luz do Vigilante guiou Meridara a partir do Grande Farol. No inverno do ano 312, vinte e quatro líderes, dois de cada distrito, voltaram o povo contra ela e ocuparam a represa da capital.' },
  { titulo: 'A nona noite', faz: enchente, dur: 9.2, musica: 'luto', som: (a) => { a.chiado(260, 5, { f2: 120, tipo: 'lowpass', vol: .4 * .7, ataque: .8 }); a.tocar('vento'); }, texto: 'Na nona noite, as comportas se abriram. A enchente levou sessenta vilas, e o Farol se apagou. O Vigilante havia fechado os olhos.' },
  { titulo: 'Os três dias de trevas', faz: trevas, dur: 10, musica: 'tensao', som: (a) => a.tocar('vento', { vol: .8 }), texto: 'Sem luz, os rebeldes perderam também a razão. Cada líder culpou o outro pela desgraça. Em três dias de trevas, mataram-se entre si, até restar apenas um.' },
  { titulo: 'O perdão', faz: perdao, dur: 11, musica: 'noite', som: (a) => a.tocar('vento', { vol: .6 }), texto: 'O sobrevivente chegou a Auréola a pé, ajoelhou-se e pediu perdão. Em sua clemência, o Vigilante reacendeu o Farol. Aquele homem entrou para a história como o Primeiro Iluminado.' },
  { faz: segredo, dur: 13.5, musica: null, som: (a) => { a.chiado(2600, .5, { f2: 700, q: .7, vol: .5, ataque: .05 }); a.chiado(1500, .7, { f2: 400, q: .6, vol: .35, em: .3 }); a.tocar('vento', { vol: .5 }); }, texto: 'Mas toda luz precisa ser renovada. Por isso, a cada ano, vinte e quatro jovens refazem esse caminho, para que surja um novo Iluminado. Esta é a quadragésima primeira Vigília.' },
];
const DUR_CAPA = 3.2, SEGURAR = .7, VIRAR = 1.15, RASGAR = 1.7;
// Farol dentro de um aro, em blocos
const EMBLEMA = `<svg viewBox="0 0 32 32" shape-rendering="crispEdges" aria-hidden="true"><g fill="currentColor"><path d="M11 1h10v2h4v2h2v3h2v4h1v8h-1v4h-2v3h-2v2h-4v2H11v-2H7v-2H5v-3H3v-4H2v-8h1V8h2V5h2V3h4zM11 3v2H7v3H5v4H4v8h1v4h2v3h4v2h10v-2h4v-3h2v-4h1v-8h-1V8h-2V5h-4V3z" fill-rule="evenodd"/><path d="M15 6h2v1h1v1h1v1h-6V8h1V7h1zM14 10h4v2h-4zM12 12h8v1h-8zM14 14h4v3h-4zM13 18h6v3h-6zM12 22h8v3h-8zM11 25h10v1H11zM8 9h3v1H8zM21 9h3v1h-3zM7 11h4v1H7zM21 11h4v1h-4z"/></g></svg>`;

export default async function (jogo, parametros = {}) {
  const { ui, audio, render, camera, entrada } = jogo, vazia = new THREE.Scene(); vazia.background = new THREE.Color(0x07090f);
  const cenas = []; for (const p of PAGINAS) { cenas.push(p.faz()); await new Promise((r) => setTimeout(r)); }   // respira entre uma e outra
  let n = -1, t = 0, transito = 1e9, segurando = 0, seg = new Set(), toqueBom = false, raiz, mesa, moldura, legenda, barra, botao, ouvir, recuo = 0, fim = false, pronto = false;
  const papel = (p, i) => `<h2>${ui.escapar(p.titulo)}</h2><div class="pr-janela"></div><p class="pr-texto">${ui.escapar(p.texto)}</p><span class="pr-num">${i + 1}</span>`;
  const janela = () => { const e = mesa.querySelector('.pr-janela'); return e && n >= 0 && n < 4 ? e.getBoundingClientRect() : null; };

  /** Encaixa a câmera no vão da página (ou na tela inteira) e recorta o vão no papel. */
  const encaixar = () => {
    if (!raiz) return; const c = cenas[Math.max(0, n)], W = innerWidth, H = innerHeight, r = janela(), w = r?.width || W, h = r?.height || H;
    const a = w / h, f = Math.tan(c.camera.fov * Math.PI / 360) * Math.max(1, c.camera.ideal / a); camera.fov = Math.min(84, Math.atan(f) * 360 / Math.PI); recuo = Math.max(0, f / Math.tan(42 * Math.PI / 180) - 1);   // tela estreita: recua em vez de distorcer
    if (r) { camera.setViewOffset(w, h, -r.left, -r.top, W, H); render.setScissor(r.left - 2, H - r.bottom - 2, w + 4, h + 4); render.setScissorTest(true); mesa.style.clipPath = `path(evenodd,"M0 0H${W}V${H}H0ZM${r.left} ${r.top}V${r.bottom}H${r.right}V${r.top}Z")`; moldura.style.cssText = `left:${r.left}px;top:${r.top}px;width:${w}px;height:${h}px`; }
    else { camera.clearViewOffset(); camera.aspect = W / H; render.setScissorTest(false); if (n >= 4) { const q = legenda.getBoundingClientRect().height; camera.setViewOffset(W, H, 0, Math.round(q * .3), W, H); } }
    camera.updateProjectionMatrix();
  };
  const filmar = () => { const c = cenas[Math.max(0, n)], k = limitar(t / c.dur, 0, 1), m = (i, j) => c.camera.de[i][j] + (c.camera.para[i][j] - c.camera.de[i][j]) * k; camera.position.set(m(0, 0), m(0, 1), m(0, 2)); camera.lookAt(m(1, 0), m(1, 1), m(1, 2)); if (recuo) camera.translateZ(recuo * (n >= 4 ? 3.6 : 7)); };
  /** Fotografa o vão da página atual para a folha que vai virar. */
  const retrato = () => { const r = janela(), c = document.createElement('canvas'), e = render.domElement, k = e.width / innerWidth; if (!r) return null; filmar(); jogo.desenhar(); c.width = Math.round(r.width * k); c.height = Math.round(r.height * k); c.getContext('2d').drawImage(e, r.left * k, r.top * k, c.width, c.height, 0, 0, c.width, c.height); return c; };
  const folhaSolta = (foto) => { const f = mesa.querySelector('.pr-pagina').cloneNode(true); if (foto) { const j = f.querySelector('.pr-janela'); j.appendChild(foto); j.insertAdjacentHTML('beforeend', '<div class="pr-moldura"></div>'); } return f; };

  const virar = () => {
    if (transito > 0 || fim || !pronto) return; if (n >= 4) return acabar();
    const capa = n < 0, rasga = n === 3, foto = retrato(); let some;
    if (rasga) {
      const caixa = ui.el('div', { class: 'pr-rasgo', pai: raiz }), corte = Array.from({ length: 32 }, (_, i) => [49 + Math.sin(i * .55) * 2.6 + (Math.abs(Math.sin(i * 12.9898) * 43758.5) % 1 - .5) * 3.4 + i * .09, i / 31 * 100]);
      for (const s of [0, 1]) { const m = mesa.cloneNode(true); m.style.clipPath = `polygon(${s ? '100% 0,100% 100%' : '0 0,0 100%'},${[...corte].reverse().map(([x, y]) => `${x + (s ? 0 : .05)}% ${y}%`).join(',')})`; const f = document.createElement('canvas'); f.width = foto.width; f.height = foto.height; f.getContext('2d').drawImage(foto, 0, 0); m.querySelector('.pr-pagina').replaceWith(folhaSolta(f)); const b = ui.el('div', { class: 'pr-metade m' + s, pai: caixa }); b.appendChild(m); }
      some = caixa; mesa.hidden = moldura.hidden = true;
    } else { some = ui.el('div', { class: 'pr-vira' + (capa ? ' capa' : ''), pai: raiz }); const f = capa ? mesa.querySelector('.pr-capa') : folhaSolta(foto), r = mesa.querySelector('.pr-pagina').getBoundingClientRect(), g = ui.el('div', { class: 'pr-giro', pai: some, style: `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px` }); g.appendChild(f); ui.el('div', { class: 'pr-verso', pai: g }); audio.chiado(1700, .5, { f2: 650, q: .8, vol: .16, ataque: .12 }); }
    setTimeout(() => some.remove(), (rasga ? RASGAR : VIRAR) * 1000 + 60);
    n++; t = 0; transito = rasga ? RASGAR : VIRAR; segurando = 0; toqueBom = false; const p = PAGINAS[n]; raiz.dataset.n = n;
    if (n < 4) mesa.querySelector('.pr-pagina').innerHTML = papel(p, n); else { legenda.textContent = p.texto; legenda.hidden = false; }
    botao.textContent = n >= 4 ? 'Continuar' : 'Virar a página'; ouvir.textContent = p.texto; encaixar(); filmar(); cenas[n].aoEntrar?.(jogo); audio.musica(p.musica); p.som?.(audio);
  };
  const acabar = () => { if (fim || !pronto) return; fim = true; jogo.irPara(parametros.volta === 'titulo' ? 'titulo' : 'criador'); };

  // Espaço (A) curto vira a página, longo pula; E e Enter viram na hora. Um aperto nunca vale por dois.
  const desce = (e) => {
    const b = e.target.closest?.('button'); if (e.code === 'Space') { if (b?.dataset.a === 'pular') return; e.preventDefault(); if (e.repeat) return; seg.add('Space'); toqueBom = transito <= 0; }
    else if (e.code === 'Escape') { if (!e.repeat) seg.add('Escape'); } else if ((e.code === 'KeyE' || (e.code === 'Enter' && !b)) && !e.repeat) virar();
  };
  const sobe = (e) => { if (!seg.delete(e.code) || e.code !== 'Space') return; e.preventDefault(); if (toqueBom && segurando < .4) virar(); toqueBom = false; };
  const solta = () => { seg.clear(); toqueBom = false; };

  return {
    get cena() { return n < 0 ? vazia : cenas[n].cena; }, pausavel: false,
    get pagina() { return n; }, virar,
    iniciar() {
      entrada.bloquear('painelPrologo');   // 'painel…' avisa o toque de que a tela já tem botões próprios
      raiz = ui.el('div', { id: 'prologo', class: 'interativo', 'data-n': -1 });
      mesa = ui.el('div', { class: 'pr-mesa', pai: raiz, html: `<div class="pr-esquerda"></div><div class="pr-pagina"></div><div class="pr-capa"><div class="pr-filete">${EMBLEMA}<h1>O Primeiro Iluminado</h1><p>História de Meridara, edição oficial de Auréola</p></div></div>` });
      moldura = ui.el('div', { class: 'pr-moldura', pai: raiz }); legenda = ui.el('p', { class: 'pr-legenda', pai: raiz }); legenda.hidden = true; ouvir = ui.el('p', { class: 'pr-ouvir', pai: raiz, 'aria-live': 'polite' });
      const pe = ui.el('div', { class: 'pr-pe', pai: raiz, html: '<button class="brasa" data-a="virar">Abrir o livro</button><button data-a="pular">Pular</button><small><span class="tecla">Espaço</span><br>segure para pular<i></i></small>' }); botao = pe.querySelector('[data-a=virar]'); barra = pe.querySelector('i');
      raiz.onclick = (e) => { if (e.target.closest('[data-a=pular]')) acabar(); else virar(); };
      addEventListener('keydown', desce); addEventListener('keyup', sobe); addEventListener('blur', solta); addEventListener('resize', encaixar); document.fonts?.ready.then(encaixar);
      // aquece luzes, sombras e materiais de cada cena ainda sob a cortina
      for (n = 0; n < 5; n++) { encaixar(); filmar(); cenas[n].atualizar(.016, 0); jogo.desenhar(); } n = -1; encaixar(); transito = .7; pronto = true; audio.musica('luto');
    },
    atualizar(dt) {
      if (fim || !raiz || entrada.toque?.empe) return; transito -= dt; t += dt; if (n >= 0) { cenas[n].atualizar(dt, t); filmar(); }
      segurando = seg.size ? segurando + dt : 0; barra.style.width = limitar((segurando - .15) / (SEGURAR - .15), 0, 1) * 100 + '%'; if (segurando >= SEGURAR) return acabar();
      if (t > (n < 0 ? DUR_CAPA : PAGINAS[n].dur + (n === 4 ? RASGAR : VIRAR)) && !seg.size) virar();
    },
    sair() {
      removeEventListener('keydown', desce); removeEventListener('keyup', sobe); removeEventListener('blur', solta); removeEventListener('resize', encaixar); render.setScissorTest(false); raiz?.remove(); entrada.liberar('painelPrologo'); for (const c of cenas) c.dispose();
    },
  };
}
