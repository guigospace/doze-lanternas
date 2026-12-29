// Modo debug: só carrega com ?debug no endereço. Painel (F2 ou o botão Debug) para abrir qualquer capítulo e usar cheats. Salva à parte: não toca no jogo salvo de verdade.
import './debug.css';
import { DISTRITOS } from '../dados/distritos.js';
import { HABILIDADES } from '../dados/habilidades.js';
import { ITENS } from '../dados/itens.js';
import { CAPITULOS, ATOS, NIVEIS, OPCOES, preparar, nivelar } from './preparar.js';
import { Cheats, LIGAR } from './cheats.js';
const GUARDA = 'doze-lanternas-debug-opcoes', BIOMAS = { '': 'Sorteado', floresta: 'Floresta', gelo: 'Gelo', deserto: 'Deserto', pantano: 'Pântano', ilhas: 'Ilhas', ruinas: 'Ruínas' }, CLIMAS = { limpo: 'Limpo', chuva: 'Chuva', neve: 'Neve', areia: 'Areia', nevoa: 'Névoa' };
const DISCURSOS = { lembrar: 'Lembrar os mortos', agradecer: 'Agradecer à capital', desafiar: 'Desafiar a capital', voltar: 'Voltar para casa' };
const VEL = [[.25, '¼×'], [1, '1×'], [2, '2×'], [4, '4×']];
export function instalar(jogo) {
  const d = jogo.debug = { aberto: false, vel: 1, auto: false, numeros: false, ...Object.fromEntries(Object.keys(LIGAR).map((k) => [k, false])) }, C = new Cheats(jogo, d), h = (t) => jogo.ui.escapar(String(t));
  let o = { ...OPCOES }, aba = 'cap', el = null, corpo = null; try { o = { ...o, ...JSON.parse(localStorage.getItem(GUARDA) || '{}') }; } catch { /* opções estragadas: fica o padrão */ }
  // ---- salvamento separado ----
  const ler = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, por = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } }, K = 'doze-lanternas-debug';
  jogo.salvar = () => { por(K, jogo.estado); }; jogo.carregar = () => ler(K); jogo.salvarManual = () => por(K + '-salvo', { ...jogo.estado, salvoEm: Date.now() }); jogo.carregarManual = () => ler(K + '-salvo'); jogo.apagarSalvo = () => localStorage.removeItem(K);
  // ---- peças da tela ----
  const novo = (tag, x) => document.body.appendChild(Object.assign(document.createElement(tag), x)), bot = novo('button', { id: 'dbg-abre', type: 'button', innerHTML: 'Debug<i> (F2)</i>' }), tela = novo('canvas', { id: 'dbg-ver' }), num = novo('div', { id: 'dbg-num' });
  const lista = (campo, m, v) => `<select data-o="${campo}">${Object.entries(m).map(([k, t]) => `<option value="${h(k)}"${String(v) === k ? ' selected' : ''}>${h(t)}</option>`).join('')}</select>`, linha = (t, c) => `<label><span>${t}</span>${c}</label>`, b = (a, t, x = '') => `<button type="button" data-a="${a}"${x}>${t}</button>`, liga = (k, t) => `<label class="liga"><input type="checkbox" data-l="${k}"${d[k] ? ' checked' : ''}><span>${t}</span></label>`;
  const bloco = (t, c, cl = '') => `<section class="${cl}"><h3>${t}</h3>${c}</section>`;
  const ABAS = {
    cap: ['Capítulos', () => {
      const tem = !!jogo.estado?.tributo, m = tem && o.manter;
      return bloco('Começar em', `<div class="grade">${CAPITULOS.map(([id, t]) => b('cap', t, ` data-v="${id}"`)).join('')}</div>`)
        + bloco('Tributo', `${tem ? `<label class="liga"><input type="checkbox" data-o="manter"${o.manter ? ' checked' : ''}><span>Continuar com ${h(jogo.estado.tributo.nome)}, do distrito ${jogo.estado.tributo.distrito}</span></label>` : ''}<div class="campos"${m ? ' hidden' : ''}>${linha('Nome', `<input data-o="nome" maxlength="16" value="${h(o.nome)}">`)}${linha('Distrito', lista('distrito', Object.fromEntries(DISTRITOS.map((x) => [x.id, `${x.id}. ${x.nome}`])), o.distrito))}${linha('Corpo', lista('corpo', { f: 'Feminino', m: 'Masculino' }, o.corpo))}${linha('Atributos', lista('niveis', NIVEIS, o.niveis))}${linha('Aliados', lista('aliados', { 0: 'Nenhum', 1: '1', 2: '2', 3: '3' }, o.aliados))}${linha('Semente', `<input data-o="semente" placeholder="Sorteada" value="${h(o.semente)}">`)}</div>`)
        + bloco('Arena e finais', `<div class="campos">${linha('Bioma da arena', lista('bioma', BIOMAS, o.bioma))}${linha('Parceiro de distrito', lista('relacao', { neutro: 'Sem aliança', aliado: 'Foi seu aliado', matou: 'Você matou' }, o.relacao))}${linha('Parte do epílogo', lista('ato', ATOS, o.ato))}${linha('Discurso da vitória', lista('discurso', DISCURSOS, o.discurso))}</div>`);
    }],
    geral: ['Geral', () => {
      const t = jogo.estado?.tributo, H = t?.habilidades;
      return bloco('Tempo e provas', `<div class="linha">${VEL.map(([v, x]) => b('vel', x, ` data-v="${v}" aria-pressed="${d.vel === +v}"`)).join('')}</div>${liga('auto', 'Ganhar minijogos e treinos na hora')}${liga('numeros', 'Mostrar FPS, posição e relógio')}`)
        + (H ? bloco('Atributos', `<div class="linha">${b('niv', 'Todos em 5', ' data-v="medio"')}${b('niv', 'Todos em 10', ' data-v="max"')}</div><div class="campos">${Object.entries(HABILIDADES).map(([id, x]) => `<label class="faixa"><span>${x.icone} ${x.nome}</span><input type="range" min="1" max="10" step="0.5" data-h="${id}" value="${H[id]}"><b>${H[id]}</b></label>`).join('')}</div>`) : '<p>Os atributos aparecem depois que o tributo é criado.</p>');
    }],
    arena: ['Arena', () => {
      const P = C.P; if (!P) return `<p>Estes cheats só funcionam na arena.</p><div class="linha">${b('cap', 'Ir para a arena', ' data-v="arenaJa"')}</div>`; const A = P.modulos.presentes, per = P.modulos.perigos;
      return bloco('Ligar e desligar', `<div class="campos">${Object.entries(LIGAR).map(([k, t]) => liga(k, t)).join('')}</div>`)
        + bloco('Você', `<div class="linha">${b('curar', 'Curar tudo')}${b('morrer', 'Morrer')}</div>${linha('Ir para', `<span class="linha">${[['coroa', 'Coroa'], ['topo', 'Topo do farol'], ['bau', 'Baú fechado'], ['agua', 'Água'], ['rival', 'Rival']].map(([v, t]) => b('ir', t, ` data-v="${v}"`)).join('')}</span>`)}`)
        + bloco('Itens', `<div class="linha"><select id="dbg-item">${Object.values(ITENS).filter((i) => i.id !== 'punhos').map((i) => `<option value="${i.id}">${i.icone} ${h(i.nomeReal || i.nome)}</option>`).join('')}</select><input id="dbg-n" type="number" min="1" max="40" value="1" aria-label="Quantidade">${b('dar', 'Dar')}</div><div class="linha">${b('kit', 'Kit completo')}${b('materiais', 'Materiais')}${b('receitas', 'Todas as receitas')}</div>`)
        + bloco('Tributos', `<div class="linha">${b('matarPerto', 'Matar o mais próximo')}${b('deixar', 'Deixar 5 rivais', ' data-v="5"')}${b('deixar', 'Deixar 1 rival', ' data-v="1"')}${b('vencer', 'Vencer a partida')}</div><div class="linha">${b('aliar', 'Aliar o mais próximo')}${b('trazer', 'Trazer aliados')}${b('laco', 'Laço no máximo')}</div>`)
        + bloco('Mundo', `<div class="linha">${b('hora', 'Amanhecer', ' data-v="6"')}${b('hora', 'Meio-dia', ' data-v="12"')}${b('hora', 'Anoitecer', ' data-v="19.6"')}</div><div class="linha">${Object.entries(CLIMAS).map(([k, t]) => b('clima', t, ` data-v="${k}" aria-pressed="${P.mundo.clima === k}"`)).join('')}</div><div class="linha"><select id="dbg-per">${Object.entries(per.catalogo).map(([k, x]) => `<option value="${k}">${h(x.nome)}</option>`).join('')}</select>${b('perigo', 'Criar perigo')}${b('muralha', 'Fechar a muralha')}</div>`)
        + bloco('Patrocinadores', `<label class="faixa"><span>Opinião</span><input type="range" min="0" max="100" step="1" data-pub value="${Math.round(A.popularidade)}"><b>${Math.round(A.popularidade)}</b></label><div class="linha">${b('presente', 'Mandar um presente')}</div>`);
    }],
  };
  function pintar() { const y = corpo?.scrollTop || 0; el.innerHTML = `<div class="folha"><header><nav>${Object.entries(ABAS).map(([k, [t]]) => `<button type="button" data-aba="${k}" aria-pressed="${k === aba}">${t}</button>`).join('')}</nav><button type="button" data-a="fechar" class="fecha">Fechar</button></header><div class="corpo">${ABAS[aba][1]()}</div></div>`; corpo = el.querySelector('.corpo'); corpo.scrollTop = y; }
  function abrir(qual) {
    if (d.aberto || jogo.trocando || jogo.entre || !jogo.cap) return; jogo.pausar(false); jogo.atributos.fechar(); aba = qual || (C.P ? 'arena' : 'cap'); d.aberto = true; jogo.entrada.bloquear('debug'); corpo = null;
    el = jogo.ui.el('div', { id: 'debug', class: 'interativo' }); pintar(); el.addEventListener('click', clique); el.addEventListener('input', mexeu); el.addEventListener('change', (e) => { if (e.target.dataset.o === 'manter') pintar(); });
  }
  function fechar() { if (!d.aberto) return; d.aberto = false; el.remove(); el = null; jogo.entrada.soltarTudo(); jogo.entrada.liberar('debug'); }
  async function comecar(id) { const x = preparar(id, o, jogo.estado); fechar(); jogo.estado = x.estado; jogo.nomeCap = null;   /* sem capítulo anterior: não pergunta se quer salvar */ await jogo.irPara(x.cap, x.par); }
  function mexeu(e) {
    const t = e.target, v = t.type === 'checkbox' ? t.checked : t.value, D = t.dataset;
    if (D.o) { o[D.o] = v; localStorage.setItem(GUARDA, JSON.stringify(o)); } if (D.l) d[D.l] = v;
    if (D.h) { jogo.estado.tributo.habilidades[D.h] = +v; t.nextElementSibling.textContent = v; C.recalcular(); } if ('pub' in D) { C.P.modulos.presentes.popularidade = +v; t.nextElementSibling.textContent = v; }
  }
  /** Ações que continuam no jogo: fecham o painel para o resultado aparecer. */
  const SAI = new Set(['morrer', 'ir', 'vencer', 'trazer', 'aliar', 'perigo', 'muralha', 'presente', 'matarPerto', 'deixar']);
  function clique(e) {
    const t = e.target.closest('button'); if (!t) return; if (t.dataset.aba) { aba = t.dataset.aba; corpo = null; return pintar(); }
    const a = t.dataset.a, v = t.dataset.v, P = C.P, val = (id) => el.querySelector(id)?.value; if (!a) return; if (a === 'fechar') return fechar(); if (a === 'cap') return void comecar(v);
    if (a === 'vel') { d.vel = +v; return pintar(); } if (a === 'niv') { nivelar(jogo.estado.tributo.habilidades, v); C.recalcular(); return pintar(); }
    if (!P || P.terminada || !P.jogador.vivo) return C.aviso('A partida já acabou', 'ruim');
    const item = val('#dbg-item'), n = Math.max(1, Math.min(40, Math.round(+val('#dbg-n')) || 1)), per = val('#dbg-per'); if (SAI.has(a)) fechar();
    if (a === 'dar') C.dar(item, n); else if (a === 'perigo') C.perigo(per); else if (a === 'muralha') P.modulos.perigos.iniciarMuralha(150); else if (a === 'clima') { P.mundo.definirClima(v, { dur: 1 }); pintar(); } else if (a === 'presente') P.modulos.presentes.enviar(P.modulos.presentes.falta().id); else if (['hora', 'deixar'].includes(a)) C[a](+v); else if (a === 'ir') C.ir(v); else C[a]();
  }
  bot.onclick = () => { bot.blur(); (d.aberto ? fechar : abrir)(); };
  // em fase de captura: com o painel aberto, nenhuma tecla chega ao jogo
  addEventListener('keydown', (e) => { if (e.code === 'F2') { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) (d.aberto ? fechar : abrir)(); } else if (d.aberto) { if (e.code === 'Escape') fechar(); e.stopImmediatePropagation(); } }, true);
  d.abrir = abrir; d.fechar = fechar; d.comecar = comecar; d.cheats = C; let t = 0;
  /** Chamado pelo jogo a cada quadro, com o tempo real. */
  d.quadro = (dt) => {
    if (!d.aberto) C.quadro(); C.desenhar(tela); num.style.display = d.numeros ? '' : 'none'; if (!d.numeros || (t -= dt) > 0) return; t = .25; const P = C.P, p = P?.jogador.pos;
    num.textContent = [`${Math.round(jogo.fps)} FPS`, jogo.nomeCap, d.vel !== 1 && `${d.vel}×`, P && `dia ${P.dia}, ${String(Math.floor(P.hora)).padStart(2, '0')}h${String(Math.floor(P.hora % 1 * 60)).padStart(2, '0')}`, P && `${P.tributosVivos.length} vivos`, p && `x ${p.x.toFixed(1)}  y ${p.y.toFixed(1)}  z ${p.z.toFixed(1)}`, P && P.mundo.clima].filter(Boolean).join('  ·  ');
  };
  return d;
}
