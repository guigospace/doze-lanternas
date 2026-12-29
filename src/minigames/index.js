// Página de teste dos minigames: a lista, um de cada vez, com a nota no fim. Não mexe no jogo salvo.
import './minigames.css';
import { Jogo } from '../core/jogo.js';
import { DISTRITOS } from '../dados/distritos.js';
import { OPCOES, preparar } from '../debug/preparar.js';
import { GRUPOS, ITENS } from './lista.js';
const GUARDA = 'doze-lanternas-minigames', jogo = window.__jogo = new Jogo(), h = (t) => jogo.ui.escapar(String(t));
Object.assign(jogo, { salvar() {}, carregar: () => null, salvarManual: () => false, carregarManual: () => null, apagarSalvo() {} });
let g = { nivel: 5, distrito: 4, notas: {} }; try { g = { ...g, ...JSON.parse(localStorage.getItem(GUARDA) || '{}') }; } catch { /* sem memória: começa do zero */ }
// os cinco que saíram do grupo de teste guardam a nota no nome da habilidade; a nota do minigame antigo não vale mais
if (!g.troca) { for (const [de, para] of Object.entries({ travessia: 'tempera', boticario: 'medicina', martelo: 'oficio', lenha: 'forca', encarada: 'firmeza' })) { delete g.notas[para]; if (de in g.notas) { g.notas[para] = g.notas[de]; delete g.notas[de]; } } g.troca = 1; }
const guardar = () => { try { localStorage.setItem(GUARDA, JSON.stringify(g)); } catch { /* bloqueado: só não lembra */ } };
const ir = jogo.irPara.bind(jogo), por = (id, classe) => { const e = document.createElement('div'); e.id = id; e.className = classe; document.body.append(e); return e; };
const lista = por('mg-lista', ''), barra = por('mg-barra', ''), fim = por('mg-fim', ''); let atual = null, vez = 0, rolo = 0;
/** Sair pela pausa, ou uma cena que seguiria para o próximo capítulo: aqui tudo volta para a lista. */
jogo.irPara = () => { mostrar(); return Promise.resolve(); };
const pronto = (id) => id in g.notas, selo = (id) => (pronto(id) ? (g.notas[id] === null ? 'Testado' : `Melhor nota: ${Math.round(g.notas[id] * 100)}`) : '');

async function trocar(cap, par) { while (jogo.trocando) await new Promise((r) => setTimeout(r, 30)); if (jogo.pausado) jogo.pausar(false); jogo.nomeCap = null;   /* sem a pergunta de salvar entre capítulos */ await ir(cap, par); }
function pintar() {
  lista.innerHTML = `<div class="mg-dentro"><header><h1>Minigames</h1><p>${ITENS.filter((i) => pronto(i.id)).length} de ${ITENS.length} testados. O jogo salvo não é alterado.</p></header>
    <div class="mg-op"><label>Nível da habilidade <b>${g.nivel}</b><input type="range" min="0" max="10" step="1" value="${g.nivel}" data-o="nivel"></label><label>Distrito <select data-o="distrito">${DISTRITOS.map((d) => `<option value="${d.id}"${d.id === g.distrito ? ' selected' : ''}>${d.id}. ${h(d.nome)}</option>`).join('')}</select></label><button class="botao escuro" data-limpar>Desmarcar testados</button></div>
    <p class="mg-nota">O nível vale para os que têm essa marca. Nos treinos, nível maior é mais difícil. Na arena, é mais fácil.</p>
    ${GRUPOS.map((x) => `<section><h2>${h(x.nome)}</h2><p>${h(x.onde)}</p><div class="mg-grade">${x.itens.map((i) => `<button data-id="${i.id}" class="${pronto(i.id) ? 'feito' : ''}"><b>${h(i.nome)}</b><span>${h(i.info)}</span><small>${[i.nivel && 'nível', selo(i.id)].filter(Boolean).map((s) => `<i>${h(s)}</i>`).join('')}</small></button>`).join('')}</div></section>`).join('')}</div>`;
}
async function mostrar() {
  vez++; rolo ||= lista.scrollTop; fim.classList.remove('on'); barra.classList.remove('on'); pintar(); lista.classList.add('on'); document.exitPointerLock?.(); const eu = vez, id = atual?.id; atual = null;
  jogo.audio.musica(null); if (!jogo.estado.tributo) jogo.estado = preparar('distrito', { ...OPCOES, distrito: g.distrito }, null).estado; await trocar('provatreino', { auto: '0' }); if (eu !== vez) return; jogo.entrada.bloquear('lista'); lista.scrollTop = rolo; rolo = 0; lista.querySelector(`[data-id="${id}"]`)?.focus({ preventScroll: true });
}
async function jogar(item) {
  const eu = ++vez, meu = () => eu === vez; rolo = lista.scrollTop || rolo; atual = item; lista.classList.remove('on'); fim.classList.remove('on'); barra.innerHTML = `<button>☰ Lista</button><span>Abrindo: ${h(item.nome)}…</span>`; barra.className = 'on'; document.activeElement?.blur?.();
  const x = { jogo, nivel: g.nivel, distrito: g.distrito, async abrir(cap, par = {}, id, op = {}) {
    const p = preparar(id, { ...OPCOES, distrito: g.distrito, ...op }, null); jogo.estado = p.estado; if (p.estado.tributo) for (const k of Object.keys(p.estado.tributo.habilidades)) if (item.nivel) p.estado.tributo.habilidades[k] = g.nivel;
    await trocar(cap, { ...p.par, ...par }); if (!meu()) return new Promise(() => {}); if (jogo.nomeCap !== cap || !jogo.cap) throw new Error('a cena não abriu'); barra.querySelector('span').textContent = item.nome; barra.classList.add('aberto');
  } };
  let r; try { r = await item.rodar(x); } catch (e) { if (!meu()) return; console.error('minigame', item.id, e); r = { erro: e.message || 'erro' }; }
  if (!meu()) return; if (!r.erro && !r.cancelado) { const n = r.nota ?? null; g.notas[item.id] = n === null ? null : Math.max(n, g.notas[item.id] ?? 0); guardar(); }
  resultado(item, r);
}
function resultado(item, r) {
  const prox = ITENS[(ITENS.indexOf(item) + 1) % ITENS.length], t = r.erro ? 'Não abriu' : r.cancelado ? 'Você saiu antes do fim' : r.nota === null || r.nota === undefined ? 'Feito' : `Nota ${Math.round(r.nota * 100)} de 100`;
  jogo.entrada.bloquear('lista'); document.exitPointerLock?.(); barra.classList.remove('on');
  fim.innerHTML = `<div class="folha"><small>${h(item.nome)}</small><h2>${t}</h2><p>${h(r.erro || r.texto || '')}</p><div><button class="botao brasa" data-a="de-novo">Repetir</button><button class="botao" data-a="proximo">Próximo: ${h(prox.nome)}</button><button class="botao" data-a="lista">Voltar à lista</button></div></div>`; fim.classList.add('on');
  // quem ainda está apertando a tecla da prova não escolhe um botão sem querer
  setTimeout(() => { if (fim.classList.contains('on')) fim.querySelector('button')?.focus({ preventScroll: true }); }, 700); fim.onclick = (e) => { const a = e.target.dataset?.a; if (a === 'de-novo') jogar(item); if (a === 'proximo') jogar(prox); if (a === 'lista') mostrar(); };
}
lista.addEventListener('click', (e) => { const b = e.target.closest('[data-id]'); if (b) return void jogar(ITENS.find((i) => i.id === b.dataset.id)); if (e.target.closest('[data-limpar]')) { g.notas = {}; guardar(); const y = lista.scrollTop; pintar(); lista.scrollTop = y; } });
lista.addEventListener('input', (e) => { const k = e.target.dataset.o; if (!k) return; g[k] = +e.target.value; guardar(); if (k === 'nivel') e.target.parentElement.querySelector('b').textContent = g.nivel; });
barra.addEventListener('click', (e) => { if (e.target.closest('button')) mostrar(); });
for (const el of [lista, barra, fim]) for (const t of ['pointerdown', 'mousedown', 'touchstart', 'wheel']) el.addEventListener(t, (e) => e.stopPropagation(), { passive: true });   // cliques daqui não chegam ao jogo
for (const el of [lista, fim]) el.addEventListener('keydown', (e) => e.stopPropagation());
window.__mg = { ITENS, jogar: (id) => jogar(ITENS.find((i) => i.id === id)), mostrar, get atual() { return atual?.id; } };
mostrar();
