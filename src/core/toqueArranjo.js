// toqueArranjo.js — onde ficam os comandos na tela do celular. O jogador arrasta cada um, muda o tamanho e a opacidade.
// Guardado em jogo.opcoes.toque = { pos: { codigo: { x, y, s } }, opaco }: x e y são frações da tela (centro do botão), s é a escala. Quem não está em pos fica no lugar padrão do CSS.
import { ICONES, icone } from './toqueIcones.js';
const PECAS = [['Mouse0', 'Atacar'], ['Mouse2', 'Bloquear'], ['KeyQ', 'Esquivar'], ['Space', 'Pular'], ['KeyR', 'Travar alvo'], ['KeyF', 'Cura']];
const GRUPO = [...PECAS.map((p) => p[0]), 'KeyE'];   // andam juntos no modo em grupo
const NOME = { ...Object.fromEntries(PECAS), KeyE: 'Interagir', menu: 'Bolsa e pausa', alavanca: 'Alavanca', atalhos: 'Atalhos' };
const pc = (v) => (v * 100).toFixed(2) + '%', lim = (v, a, b) => Math.max(a, Math.min(b, v));
export const posicao = (op, c) => op.toque?.pos?.[c];

/** Põe os botões de `raiz` no lugar escolhido. Só os que têm lugar guardado mudam. */
export function arranjar(op, raiz) {
  for (const b of raiz.querySelectorAll('[data-c]')) { const p = posicao(op, b.dataset.c); if (p) por(b, p); }
}
function por(b, p) {
  const s = b.style; s.position = 'fixed'; s.bottom = 'auto'; s.top = `clamp(26px, ${pc(p.y)}, calc(100% - 26px))`;
  if (b.dataset.c === 'KeyE') {   // cresce com o texto: fica preso pela borda do lado em que está
    const dir = p.x > .5; s.left = dir ? 'auto' : `max(8px, calc(${pc(p.x)} - ${66 * p.s}px))`; s.right = dir ? `max(8px, calc(${pc(1 - p.x)} - ${66 * p.s}px))` : 'auto'; s.transformOrigin = dir ? 'right center' : 'left center'; s.transform = `translateY(-50%) scale(${p.s})`;
  } else { s.right = 'auto'; s.left = `clamp(26px, ${pc(p.x)}, calc(100% - 26px))`; s.transformOrigin = 'center'; s.transform = `translate(-50%, -50%) scale(${p.s})`; }
}
/** Alavanca, atalhos e opacidade: por variáveis, porque esses elementos vivem fora da camada de toque ou se mexem com o dedo. */
export function aplicarVariaveis(op) {
  const s = document.body.style, v = (n, x) => (x === undefined ? s.removeProperty(n) : s.setProperty(n, x)), j = posicao(op, 'alavanca'), a = posicao(op, 'atalhos');
  v('--jx', j && pc(j.x)); v('--jy', j && pc(j.y)); v('--js', j && j.s); v('--ax', a && pc(a.x)); v('--ay', a && pc(a.y)); v('--as', a && a.s); v('--tqo', op.toque?.opaco); document.body.classList.toggle('tq-atl', !!a);
}

/** Tela de ajuste. Devolve uma promessa que termina ao fechar; `true` se salvou. */
export function editar(jogo) {
  return new Promise((fim) => {
    const op = jogo.opcoes, antes = op.toque && JSON.stringify(op.toque), t = op.toque = { opaco: 1, ...op.toque, pos: { ...op.toque?.pos } }; let sel = 'Mouse0', junto = false;
    const el = document.createElement('div'); el.className = 'tq-ed'; const bt = ([c, n]) => `<div class="tq-b r" data-c="${c}" aria-label="${n}">${icone(c, n)}</div>`;
    el.innerHTML = `<div class="tq-ed-painel folha"><h2>Posicionar controles</h2><div class="tq-ed-modo"><button type="button" data-a="um">Um por um</button><button type="button" data-a="grupo">Em grupo</button></div><p></p>
      <label><span data-n></span><input type="range" data-v="s" min="0.7" max="1.6" step="0.05"></label><label><span>Opacidade</span><input type="range" data-v="opaco" min="0.3" max="1" step="0.05"></label>
      <div class="tq-ed-bts"><button class="botao" data-a="lados">Inverter lados</button><button class="botao" data-a="padrao">Voltar ao padrão</button><button class="botao" data-a="nao">Cancelar</button><button class="botao brasa" data-a="ok">Salvar</button></div></div><div class="tq-ed-pecas"></div>`;
    document.body.append(el); const pecas = el.querySelector('.tq-ed-pecas'), q = (s) => el.querySelector(s), peca = (c) => pecas.querySelector(`[data-c="${c}"]`), todas = () => [...pecas.querySelectorAll('[data-c]')];
    const montar = () => {   // monta no lugar padrão e depois aplica o que foi escolhido
      pecas.innerHTML = `<div class="tq-alav" data-c="alavanca"><i>${ICONES.agacha}</i></div><div class="tq-bts luta">${PECAS.map(bt).join('')}<div class="tq-b tq-acao" data-c="KeyE"><b>${ICONES.mao}</b><span>Interagir</span></div></div><div class="tq-topo">${bt(['menu', 'Bolsa e pausa'])}</div><div class="tq-ed-at" data-c="atalhos">${'<div></div>'.repeat(4)}</div>`;
      aplicarVariaveis(op); for (const b of todas()) { const p = t.pos[b.dataset.c]; if (p && !['alavanca', 'atalhos'].includes(b.dataset.c)) por(b, p); } pintar();
    };
    const centro = (b) => { const r = b.getBoundingClientRect(); return { x: (r.left + r.width / 2) / innerWidth, y: (r.top + r.height / 2) / innerHeight }; };
    const fixar = (c) => t.pos[c] ||= { ...centro(peca(c)), s: 1 };
    const emGrupo = (c) => junto && GRUPO.includes(c), alvos = (c) => (emGrupo(c) ? GRUPO : [c]);
    /** Empurra as peças de volta para dentro da tela, todas pela mesma distância. */
    const caber = (l) => { const r = l.map((c) => { const b = peca(c).getBoundingClientRect(), p = t.pos[c], x = p.x * innerWidth, y = p.y * innerHeight; return [x - b.width / 2, x + b.width / 2, y - b.height / 2, y + b.height / 2]; }), a = Math.min(...r.map((x) => x[0])), b = Math.max(...r.map((x) => x[1])), u = Math.min(...r.map((x) => x[2])), v = Math.max(...r.map((x) => x[3])), dx = a < 4 ? 4 - a : b > innerWidth - 4 ? innerWidth - 4 - b : 0, dy = u < 4 ? 4 - u : v > innerHeight - 4 ? innerHeight - 4 - v : 0; if (dx || dy) for (const c of l) { t.pos[c].x += dx / innerWidth; t.pos[c].y += dy / innerHeight; mostrar(c); } };
    const mostrar = (c) => { if (c === 'alavanca' || c === 'atalhos') aplicarVariaveis(op); else por(peca(c), t.pos[c]); };
    function pintar() {
      const l = todas().map((b) => [b, b.getBoundingClientRect()]);   // borda vermelha em quem ficou por cima de outro
      for (const [b, r] of l) { b.classList.toggle('sel', alvos(sel).includes(b.dataset.c)); b.classList.toggle('bate', l.some(([o, s]) => o !== b && (!(o.matches('.r') && b.matches('.r')) || Math.hypot(r.x + r.width / 2 - s.x - s.width / 2, r.y + r.height / 2 - s.y - s.height / 2) < (r.width + s.width) / 2 - 3) && r.left < s.right - 5 && s.left < r.right - 5 && r.top < s.bottom - 5 && s.top < r.bottom - 5)); }
      q('[data-n]').textContent = emGrupo(sel) ? 'Tamanho: grupo' : 'Tamanho: ' + NOME[sel]; q('p').textContent = junto ? 'Arraste um botão de ação e todos vão juntos.' : 'Arraste cada controle para onde preferir.'; q('[data-a=um]').classList.toggle('on', !junto); q('[data-a=grupo]').classList.toggle('on', junto); q('[data-v=s]').value = t.pos[sel]?.s ?? 1; q('[data-v=opaco]').value = t.opaco;
    }
    let d = null;
    pecas.addEventListener('pointerdown', (e) => { const b = e.target.closest('[data-c]'); if (!b || d) return; e.preventDefault(); sel = b.dataset.c; const p = centro(b); d = { id: e.pointerId, c: sel, dx: p.x * innerWidth - e.clientX, dy: p.y * innerHeight - e.clientY, x: e.clientX, y: e.clientY, foi: false }; pintar(); });
    const move = (e) => {
      if (d?.id !== e.pointerId) return; if (!d.foi && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 5) return; d.foi = true; el.classList.add('leva');   // tremor do dedo não tira do lugar
      if (emGrupo(d.c)) { for (const c of GRUPO) fixar(c); const p = t.pos[d.c], mx = (e.clientX + d.dx) / innerWidth - p.x, my = (e.clientY + d.dy) / innerHeight - p.y; for (const c of GRUPO) { t.pos[c].x += mx; t.pos[c].y += my; } for (const c of GRUPO) mostrar(c); caber(GRUPO); return pintar(); }
      const p = fixar(d.c), r = peca(d.c).getBoundingClientRect(), w = r.width / 2 + 4, h = r.height / 2 + 4; p.x = lim(e.clientX + d.dx, w, innerWidth - w) / innerWidth; p.y = lim(e.clientY + d.dy, h, innerHeight - h) / innerHeight; mostrar(d.c); pintar();
    }, solta = (e) => { if (d?.id === e.pointerId) { d = null; el.classList.remove('leva'); } };
    addEventListener('pointermove', move); addEventListener('pointerup', solta); addEventListener('pointercancel', solta);
    el.addEventListener('input', (e) => { const k = e.target.dataset.v; if (k === 's') { const l = alvos(sel); for (const c of l) fixar(c); const f = +e.target.value / t.pos[sel].s, n = l.length, cx = l.reduce((a, c) => a + t.pos[c].x, 0) / n, cy = l.reduce((a, c) => a + t.pos[c].y, 0) / n; for (const c of l) { const p = t.pos[c]; p.s = lim(p.s * f, .5, 2); p.x = cx + (p.x - cx) * f; p.y = cy + (p.y - cy) * f; mostrar(c); } caber(l); } else if (k) { t.opaco = +e.target.value; aplicarVariaveis(op); } pintar(); });
    el.addEventListener('click', (e) => {
      const a = e.target.dataset?.a; if (!a) return;
      if (a === 'um' || a === 'grupo') { junto = a === 'grupo'; if (junto && !GRUPO.includes(sel)) sel = 'Mouse0'; pintar(); return; }
      if (a === 'lados') { const l = todas().map((b) => b.dataset.c).filter((c) => c !== 'menu'); for (const c of l) fixar(c);   /* o botão da janela fica: do outro lado está a vida */ for (const c of l) t.pos[c].x = 1 - t.pos[c].x; montar(); return; }
      if (a === 'padrao') { t.pos = {}; t.opaco = 1; montar(); return; }
      if (a === 'nao') { if (antes) op.toque = JSON.parse(antes); else delete op.toque; }
      removeEventListener('pointermove', move); removeEventListener('pointerup', solta); removeEventListener('pointercancel', solta); el.remove(); aplicarVariaveis(op); if (a === 'ok') jogo.aplicarOpcoes(); jogo.entrada.toque.chave = null; fim(a === 'ok');
    });
    montar();
  });
}
