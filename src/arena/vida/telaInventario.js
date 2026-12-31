// telaInventario.js — a folha do inventário (Tab): grade com arrasto, atalhos de cada controle, dica do item, receitas e bancada de experimentos. O mundo segue correndo.
import { NOMES_PESO } from '../luta/ritmo.js';
import { ITENS, RECEITAS, item, duasMaos } from '../../dados/itens.js';
import { HABILIDADES } from '../../dados/habilidades.js';
import { escaparHTML as h } from '../../core/util.js';
import { nomeItem, conheceVeneno, hab } from './comum.js';
import { proximo } from './bolsa.js';
import { htmlPublico } from './telaPublico.js';
const SETAS = ['R↑', 'R→', 'R↓', 'R←'];   // alavanca direita: a mesma ordem dos atalhos na cruz
/** O botão do aparelho em uso, desenhado. */
const T = (t) => `<span class="tecla fixo"${/^[ABXY]$/.test(t) ? ` data-b="${t}"` : ''}>${t}</span>`;
const TIPO = { material: 'Material', municao: 'Munição', ferramenta: 'Ferramenta', armadilha: 'Armadilha', luz: 'Luz' };
export function criarTela(partida, inv) {
  const { jogo } = partida; let el = null, aba = 'receitas', sel = -1, recSel = null, banca = [], arrasto = null, filtro = false, mov = null, saque = null, sobre = null, linha = 0, modoAntes = '', quieto = false;   /* saque: { nome, lista, n, fim } enquanto um baú ou corpo está aberto */
    // mov: { e, bau } o item que espera o destino da troca; sobre: { i } ou { s } sob o ponteiro; linha: último item do baú em foco
  const modo = () => (jogo.entrada.gp ? 'gp' : jogo.entrada.tq ? 'tq' : ''), por = (gp, tecla, tq = '') => ({ gp, tq })[modo()] ?? tecla;
  const dicas = (l) => `<footer class="dicas">${l.map(([b, t]) => `<span>${b.map(T).join('')} ${t}</span>`).join('')}</footer>`;
  const barra = (e) => e.dur !== undefined ? `<u style="width:${Math.max(4, e.dur / inv.durMax(e) * 100)}%"></u>` : '';
  const celula = (e, i) => `<div class="cel${i === sel ? ' sel' : ''}${e && e === mov?.e ? ' mov' : ''}${e && (inv.equipado(e) || inv.tochaAcesa && e.id === 'tochaMao' && inv.espacos.find((x) => x?.id === 'tochaMao') === e) ? ' eq' : ''}" data-i="${i}">${i < (jogo.entrada.gp ? 4 : 6) ? `<em>${jogo.entrada.gp ? '↑→↓←'[i] : i + 1}</em>` : ''}${e ? `<span class="ic">${item(e.id).icone}</span>${e.n > 1 ? `<b>${e.n}</b>` : ''}${barra(e)}` : ''}</div>`;
  /** O que o item faz, em poucas palavras. */
  function resumo(e) {
    const d = item(e.id), ruim = e.id === 'bagaRuim' && !conheceVeneno(partida), l = []; if (d.dano) l.push(`Dano ${d.dano}`); if (d.bloqueio) l.push(`Bloqueia ${d.bloqueio * 100}%`); if (d.vida) l.push(`Vida +${d.vida}`); if (d.fome) l.push(`Fome +${ruim ? 8 : d.fome}`); if (d.sede) l.push(`Sede +${d.sede}`); if (d.isolamento) l.push(`Agasalho ${d.isolamento}`); if (d.armadura) l.push(`Armadura ${d.armadura * 100}%`); if (d.curaVeneno) l.push('Cura veneno'); if (e.id === 'mochila') l.push(`+${d.espacos} espaços`);
    return l.join(' · ') || TIPO[d.tipo] || '';
  }
  const doSaque = () => `<h2>${h(saque.nome)}</h2><div class="saq">${saque.lista.map((e, i) => `<button data-s="${i}" class="${e === mov?.e ? 'mov' : ''}"><span class="ic">${item(e.id).icone}</span><span><b>${h(nomeItem(partida, e.id))}${e.n > 1 ? ` ×${e.n}` : ''}</b><small>${resumo(e)}</small></span></button>`).join('') || '<p class="nada">Não sobrou nada aqui.</p>'}</div><div class="bts">${saque.lista.length ? `<button data-a="tudo">${por(T('Y'), T('E'))} Pegar tudo</button><button data-a="iguais">${por(T('LT'), T('R'))} Pegar o que já tenho</button>` : ''}<button data-a="fechar">Fechar</button></div>
      ${por(dicas([[['A'], 'pega'], [['Y'], 'pega tudo'], [['RT'], 'troca'], [['R'], '↑→↓← põe no atalho'], [['LB', 'RB'], 'baú ou bolsa'], [['B'], 'fecha']]),
    `<footer>Clique para pegar. Clique direito ou ${T('E')}: pega tudo. Arraste até um item para trocar. ${T('1')} a ${T('6')} com o mouse no item: atalho. ${T('Tab')} fecha</footer>`, '<footer>Toque para pegar. Se a bolsa encher, escolha o que deixar no lugar.</footer>')}`;
  function detalhes(e) {
    if (!e) return `<p class="nada">${por(mov ? 'Escolha o espaço de destino.' : 'Espaço vazio. Os quatro primeiros espaços ficam na cruz.', 'Clique direito usa. Arraste para trocar de lugar; solte fora da folha para largar.<br>Com o mouse no item, 1 a 6 define o atalho.', 'Toque num item para ver o que ele faz.')}</p>`;
    const d = item(e.id), l = [], ruim = e.id === 'bagaRuim' && !conheceVeneno(partida), q = e.q ?? .5;
    if (d.dano) l.push(`Dano ${Math.round(d.dano * (.85 + q * .3))}`, d.distancia ? 'à distância' : `alcance ${d.alcance} m`, HABILIDADES[d.hab].nome, ...(d.peso ? [`arma ${NOMES_PESO[d.peso]}`] : []));
    if (d.bloqueio) l.push(`Bloqueia ${d.bloqueio * 100}%`); if (d.fome) l.push(`Fome +${ruim ? 8 : d.fome}`); if (d.sede) l.push(`Sede +${d.sede}`); if (ruim) l.push('Sede +4'); if (d.calor && d.tipo === 'comida') l.push(`Calor +${d.calor}`);
    if (d.vida) l.push(`Vida +${d.vida}`); if (d.estanca) l.push('estanca sangue'); if (d.curaVeneno) l.push('cura veneno'); if (d.isolamento) l.push(`Agasalho ${d.isolamento}`); if (d.armadura) l.push(`Armadura ${d.armadura * 100}%`);
    if (d.veneno && !ruim) l.push(e.id === 'bagaRuim' ? 'VENENO' : 'pode fazer mal cru'); if (d.prende) l.push(`prende ${d.prende} s`); if (e.dur !== undefined) l.push(`Uso ${Math.ceil(e.dur / inv.durMax(e) * 100)}%`);
    if (e.q !== undefined && ['arma', 'roupa', 'cura', 'comida', 'armadilha'].includes(d.tipo)) l.push(q > .85 ? 'Qualidade ótima' : q > .6 ? 'Boa qualidade' : q > .3 ? 'Qualidade comum' : 'Qualidade ruim');
    if (d.tipo === 'luz') l.push('Luz e calor'); if (d.tipo === 'luz' || d.mao === 'esquerda') l.push('vai na mão esquerda'); if (duasMaos(e.id)) l.push('duas mãos');
    if (!l.length) l.push(TIPO[d.tipo] || '');
    const v = inv.verbo(e), k = inv.espacos.indexOf(e), tq = modo() === 'tq';
    return `<h3>${d.icone} ${h(nomeItem(partida, e.id))}</h3><p>${l.join(' · ')}</p><div class="bts">${v ? `<button data-a="usar">${por(T('A'), '')} ${v}</button>` : ''}${modo() ? `<button data-a="mover">${por(T('RT'), '')} Mover</button>` : ''}<button data-a="soltar">${por(T('Y'), '')} ${saque ? 'Deixar aqui' : modo() ? 'Largar' : 'Largar no chão'}</button>${e.n > 1 ? '<button data-a="metade">Dividir</button>' : ''}${saque ? '' : '<button data-a="banca">Experimentar</button>'}</div>${tq ? `<div class="atl"><span>Atalho</span>${[0, 1, 2, 3].map((i) => `<button data-k="${i}" class="${i === k ? 'on' : ''}" aria-label="Pôr no atalho ${i + 1}">${i + 1}</button>`).join('')}</div>` : ''}`;
  }
  function receitas() {
    const l = RECEITAS.filter((r) => inv.conhece(r.faz) && (!filtro || inv.podeFazer(r).ok)), faltam = RECEITAS.length - RECEITAS.filter((r) => inv.conhece(r.faz)).length;
    const r = recSel && inv.conhece(recSel) ? RECEITAS.find((x) => x.faz === recSel) : null;
    let fim = '<p class="nada">Escolha o que fabricar. Quanto maior a sua habilidade, melhor o resultado.</p>';
    if (r) { const p = inv.podeFazer(r), d = item(r.faz); fim = `<h3>${d.icone} ${d.nome}${r.n > 1 ? ` ×${r.n}` : ''}</h3><p>${Object.entries(inv.custo(r)).map(([id, n]) => `<span class="${inv.contar(id) >= n ? 'tem' : 'falta'}">${item(id).icone} ${item(id).nome} ${inv.contar(id)}/${n}</span>`).join('')}${r.perto ? `<span class="${p.fogo ? 'tem' : 'falta'}">🔥 perto do fogo</span>` : ''}<span class="dif">${'◆'.repeat(r.dif)}${'◇'.repeat(3 - r.dif)}</span></p><div class="bts"><button data-a="fazer" ${p.ok ? '' : 'disabled'}>Fabricar</button></div>`; }
    return `<label class="fil"><input type="checkbox" data-f ${filtro ? 'checked' : ''}> só o que dá para fazer agora</label><div class="recs">${l.map((r) => `<div class="rec${r.faz === recSel ? ' sel' : ''}${inv.podeFazer(r).ok ? '' : ' nao'}" data-r="${r.faz}" title="${item(r.faz).nome}"><span class="ic">${item(r.faz).icone}</span><i>${item(r.faz).nome}</i></div>`).join('') || '<p class="nada">Nada por enquanto.</p>'}</div><div class="det">${fim}</div>${faltam ? `<small>${faltam} receitas ainda por descobrir na bancada.</small>` : ''}`;
  }
  const bancada = () => `<p>Junte de 1 a 4 <b>tipos</b> de material e tente. Combinação certa ensina a receita; errada pode estragar uma peça.</p><div class="banca">${[0, 1, 2, 3].map((i) => `<div class="cel" data-b="${i}">${banca[i] ? `<span class="ic">${item(banca[i]).icone}</span>` : ''}</div>`).join('')}</div><div class="bts"><button data-a="tentar" ${banca.length ? '' : 'disabled'}>Experimentar</button><button data-a="limpar">Limpar</button></div><p class="pista">${h(inv.pista || '')}</p>`;
  const abas = () => `<nav>${[['receitas', 'Fabricar'], ['banca', 'Experimentar'], ['publico', 'Público']].map(([a, n]) => `<button data-aba="${a}" class="${aba === a ? 'on' : ''}">${n}</button>`).join('')}</nav>`, rodape = () => por(dicas([[['LB', 'RB'], 'muda de lado'], [['R'], '↑→↓← põe no atalho'], [['B'], 'fecha']]), `<footer>O jogo continua com a bolsa aberta. ${T('Tab')} fecha</footer>`, '<footer>O jogo continua com a bolsa aberta.</footer>');
  const ROLA = ['.esq', '.grade', '.dir', '.saq', '.recs'];
  /** Redesenha sem perder a rolagem nem o foco do controle. */
  function desenhar() {
    if (!el) return; modoAntes = modo(); if (mov && !(mov.bau ? saque?.lista : inv.espacos)?.includes(mov.e)) mov = null; const y0 = ROLA.map((s) => el.querySelector(s)?.scrollTop || 0), pub = aba === 'publico' && !saque; el.classList.toggle('pubt', pub);
    if (pub) { const y = el.scrollTop; el.innerHTML = `<header><h2>O público</h2>${abas()}</header>${htmlPublico(jogo)}${rodape()}`; el.scrollTop = y; return refoca(); } if (saque) saque.n = saque.lista.length; banca = banca.filter((id) => inv.contar(id)); if (sel >= inv.espacos.length || (!inv.espacos[sel] && !jogo.entrada.gp)) sel = -1;
    const eq = (n, id) => `<div><small>${n}</small>${id ? `${item(id).icone} ${item(id).nome}` : '—'}</div>`, cheios = inv.espacos.filter(Boolean).length;
    el.innerHTML = `<div class="esq"><header><h2>Bolsa</h2><small>${cheios} de ${inv.espacos.length} espaços</small><button data-a="organizar">${por(T('X'), T('G'))} Organizar</button>${modo() === 'tq' && !saque ? '<button data-a="fechar">Fechar</button>' : ''}</header><div class="grade">${inv.espacos.map(celula).join('')}</div><div class="equi">${eq('Arma', inv.arma)}${eq('Mão esquerda', inv.escudo || (inv.tochaAcesa ? 'tochaMao' : null))}${eq('Roupa', inv.roupa)}</div><div class="det" data-det>${detalhes(inv.espacos[sel])}</div></div>
      <div class="dir">${saque ? doSaque() : `${abas()}${aba === 'receitas' ? receitas() : bancada()}${rodape()}`}</div>`;
    ROLA.forEach((s, k) => { const e = y0[k] && el.querySelector(s); if (e) e.scrollTop = y0[k]; }); refoca();
  }
  const refoca = () => { const c = jogo.entrada.controle; if (jogo.entrada.gp && c.foco && c.menu === el) { quieto = true; c.garantir(el); quieto = false; } };   // quieto: refazer a folha não é o jogador mudando de item
  /** Põe o foco do controle neste elemento da folha. */
  const foca = (s) => { const x = jogo.entrada.gp && el?.querySelector(s); if (x) jogo.entrada.controle.focar(x); }, focaBolsa = () => foca(`[data-i="${Math.max(0, sel)}"]`);
  const focaBau = () => { linha = Math.min(linha, saque.lista.length - 1); foca(linha >= 0 ? `[data-s="${linha}"]` : '.dir [data-a=fechar]'); linha = Math.max(0, linha); };
  const aviso = (t, tipo = 'ruim', s = 2.5) => jogo.ui.aviso(t, tipo, s), som = (s) => jogo.audio.tocar(s);
  const poeBanca = (id) => { if (!banca.includes(id) && banca.length < 4) { banca.push(id); aba = 'banca'; inv.pista = ''; } };
  const larga = (i) => (saque ? inv.deixarEm(saque.lista, i) : inv.largar(i));
  /** Um espaço esvaziou ou mudou: segue para o item seguinte. */
  function segue(i) { if (!el) return; sel = jogo.entrada.gp || inv.espacos[i] ? proximo(inv.espacos, i) : -1; desenhar(); focaBolsa(); }
  function pegar(x) {
    if (!x) return; mov = null; if (inv.pegarDe(saque.lista, x)) return som('coletar'); som('erro'); if (x.id === 'mochila') return aviso('Você já tem uma mochila');
    mov = { e: x, bau: true }; aviso('Bolsa cheia. Escolha o que deixar no lugar', 'ruim', 3);
  }
  /** Pega a linha do baú; com a bolsa cheia, o foco pula para a bolsa e espera a troca. */
  function pegarLinha(k) { linha = k; pegar(saque.lista[k]); desenhar(); if (mov) { focaBolsa(); jogo.entrada.controle.espera = .35; } else focaBau(); }
  function usar(i) {
    const e = inv.espacos[i]; if (!e) return; if (!inv.verbo(e)) { som('erro'); return aviso(`${nomeItem(partida, e.id)}: não dá para usar direto`); }
    if (inv.demorado(e)) tela.fechar(); inv.usar(i); segue(i);
  }
  /** Marca o item que vai mudar de lugar. O do baú leva o foco para a bolsa. */
  function marcar(e, bau) { if (!e) return; if (bau && e.id === 'mochila') return pegarLinha(saque.lista.indexOf(e)); mov = { e, bau }; som('clique'); if (modo() === 'tq') aviso(saque && !bau ? 'Toque no destino, na bolsa ou no baú' : 'Toque no espaço de destino', '', 2); desenhar(); if (bau) focaBolsa(); }
  /** Fecha a troca marcada: no espaço i da bolsa ou na linha s do baú. */
  function concluir({ i, s }) {
    const { e, bau } = mov, de = bau ? -1 : inv.espacos.indexOf(e); mov = null;
    if (s !== undefined) { if (bau) return e === saque.lista[s] ? desenhar() : marcar(saque.lista[s], true); linha = s; trocaBau(saque.lista[s], de); sel = de; desenhar(); return focaBau(); }
    if (bau) { trocaBau(e, i); sel = i; desenhar(); return focaBau(); }
    if (de !== i) inv.trocar(de, i); som('clique'); sel = i; desenhar(); focaBolsa();
  }
  function trocaBau(x, i, atalho = false) {
    if (x?.id === 'mochila') return pegar(x); const ok = inv.trocarComBau(saque.lista, x, i, atalho); som(ok ? 'coletar' : 'erro'); if (!ok) aviso('A pilha já está cheia'); return ok;
  }
  /** Põe o item no atalho k: o do ponteiro, o do foco ou o escolhido. */
  function atalho(k, { i, s } = sobre || {}) {
    if (!el || aba === 'publico' && !saque) return; mov = null;
    if (s !== undefined && saque?.lista[s]) { linha = s; trocaBau(saque.lista[s], k, true); desenhar(); focaBau(); } else {
      if (!inv.espacos[i]) i = sel; if (!inv.espacos[i]) return; if (i !== k && !inv.trocar(i, k)) { som('erro'); return aviso('A pilha já está cheia'); }
      som('clique'); if (modo() === 'gp') sel = proximo(inv.espacos, i); else if (sel === i) sel = k; desenhar(); focaBolsa();
    }
    el?.querySelector(`[data-i="${k}"]`)?.classList.add('pisca');
  }
  function organizar() {
    if (!el || (aba === 'publico' && !saque)) return; mov = null; const e = inv.espacos[sel], mudou = inv.organizar(); som(mudou ? 'coletar' : 'clique'); if (!mudou) aviso('A bolsa já está em ordem', '', 1.5);
    if (e) sel = inv.espacos.indexOf(e); desenhar(); if (jogo.entrada.controle?.foco?.matches('[data-i]')) focaBolsa();
  }
  /** LB e RB: entre baú e bolsa; sem baú, entre a bolsa e as abas. */
  function pular(d) {
    const naDireita = !!jogo.entrada.controle.foco?.closest('.dir'), P = ['bolsa', 'receitas', 'banca', 'publico'], pub = aba === 'publico'; som('tique'); if (saque) return naDireita ? focaBolsa() : focaBau();
    const n = P[(P.indexOf(naDireita || pub ? aba : 'bolsa') + d + 4) % 4]; if (n !== 'bolsa') aba = n; else if (pub) aba = 'receitas'; mov = null; desenhar();
    if (n === 'bolsa') focaBolsa(); else foca(n === 'receitas' && el.querySelector('.rec') ? '.rec' : n === 'banca' ? '.cel[data-b]' : '[data-aba].on');
  }
  /** Atalho do saque: completa as pilhas do que já está na bolsa e deixa o resto. */
  function pegarIguais() {
    if (!el || !saque || !saque.lista.length) return; const { levou, resta, avulsos } = inv.pegarIguais(saque.lista), nomes = (l) => [...new Set(l)].map((id) => nomeItem(partida, id)).join(', ');
    if (levou.length) { jogo.audio.tocar('coletar'); jogo.ui.aviso(`Pegou ${levou.map((x) => `${nomeItem(partida, x.id)} ×${x.n}`).join(', ')}`, 'bom', 3); } else jogo.audio.tocar('erro');
    if (resta.length) jogo.ui.aviso(`Pilha cheia: ${nomes(resta)}. O que sobrou ficou aqui`, 'ruim', 3);
    else if (!levou.length) jogo.ui.aviso(avulsos.length ? `Você já tem ${nomes(avulsos)}, mas isso não empilha` : 'Nada aqui é igual ao que você já tem na bolsa', 'ruim', 3);
    if (!saque.lista.length) tela.fechar(); else desenhar();
  }
  /** Atalho do saque: leva tudo o que couber. A mochila vai primeiro, porque abre espaço. */
  function pegarTudo() {
    if (!el || !saque?.lista.length) return; mov = null; const l = saque.lista, conta = () => l.reduce((s, e) => s + (e.n || 1), 0), antes = conta(); for (const e of [...l].sort((a, b) => (b.id === 'mochila') - (a.id === 'mochila'))) inv.pegarDe(l, e);
    som(conta() < antes ? 'coletar' : 'erro'); if (!l.length) return tela.fechar(); aviso(l.every((e) => e.id === 'mochila') ? 'Você já tem uma mochila' : 'A bolsa está cheia. O resto ficou aqui', 'ruim', 3); desenhar(); focaBau();
  }
  function clique(ev) {
    const y = ev.target.closest('[data-s]'); if (y && saque) return mov && !mov.bau ? concluir({ s: +y.dataset.s }) : pegarLinha(+y.dataset.s);
    const s = jogo.entrada.tq && ev.target.closest('[data-i]'); if (s) { const i = +s.dataset.i; if (mov) return concluir({ i }); sel = i; som('clique'); desenhar(); return el.querySelector('.grade .sel')?.scrollIntoView({ block: 'nearest' }); }   // toque: escolhe; com algo marcado, troca de lugar
    const t = ev.target.closest('[data-aba],[data-a],[data-r],.cel[data-b],[data-f],[data-k]'); if (!t) return; const x = t.dataset;
    if (x.k) return atalho(+x.k, { i: sel }); if (x.a === 'organizar') return organizar(); if (x.a === 'usar') return usar(sel); if (x.a === 'mover') return marcar(inv.espacos[sel], false); if (x.a === 'soltar') { const i = sel; larga(i); return segue(i); }
    if (x.aba) { aba = x.aba; mov = null; } else if (x.r) recSel = x.r; else if (x.b) banca.splice(+x.b, 1); else if ('f' in x) filtro = t.checked;
    else if (x.a === 'fechar') return tela.fechar(); else if (x.a === 'iguais') return pegarIguais(); else if (x.a === 'tudo') return pegarTudo(); else if (x.a === 'metade') inv.dividir(sel); else if (x.a === 'banca') poeBanca(inv.espacos[sel].id);
    else if (x.a === 'fazer') { const r = RECEITAS.find((y) => y.faz === recSel); inv.fabricar(r); return; } else if (x.a === 'tentar') inv.experimentar(banca); else if (x.a === 'limpar') banca = [];
    jogo.audio.tocar('clique'); desenhar();
  }
  /** Clique direito em qualquer ponto do baú leva tudo. No mousedown: se a folha fechasse já no pointerdown, o clique cairia no jogo. */
  function direito(ev) { if (ev.button === 2 && saque && ev.target.closest('.dir')) { ev.preventDefault(); pegarTudo(); } }
  function baixo(ev) {
    if (ev.pointerType === 'touch') return; const b = ev.target.closest('[data-s]'); if (b && saque) { if (ev.button === 0 && !mov) arrasto = { e: saque.lista[+b.dataset.s], bau: true, x: ev.clientX, y: ev.clientY, f: null }; return; }
    const c = ev.target.closest('[data-i]'); if (!c) return; const i = +c.dataset.i, e = inv.espacos[i]; if (ev.button === 2) { ev.preventDefault(); mov = null; return usar(i); }
    if (mov) return concluir({ i }); sel = i; if (e) arrasto = { e, x: ev.clientX, y: ev.clientY, f: null }; desenhar();
  }
  function mexe(ev) {
    if (!el || ev.pointerType === 'touch') return; const c = ev.target.closest?.('.vd-inv [data-i]'), b = ev.target.closest?.('.vd-inv [data-s]'); sobre = c ? { i: +c.dataset.i } : b ? { s: +b.dataset.s } : null;
    if (arrasto) { if (!arrasto.f && Math.hypot(ev.clientX - arrasto.x, ev.clientY - arrasto.y) > 6) arrasto.f = jogo.ui.el('div', { class: 'vd-fantasma', html: item(arrasto.e.id).icone }); if (arrasto.f) { arrasto.f.style.left = ev.clientX + 'px'; arrasto.f.style.top = ev.clientY + 'px'; } return; }
    const d = el.querySelector('[data-det]'); if (d && sel < 0) d.innerHTML = detalhes(c ? inv.espacos[+c.dataset.i] : null);
  }
  function cima(ev) {
    const a = arrasto; arrasto = null; if (!a) return; a.f?.remove(); if (!a.f || !el) return; const t = document.elementFromPoint(ev.clientX, ev.clientY), em = (s) => t?.closest?.('.vd-inv ' + s), c = em('[data-i]'), b = em('.cel[data-b]'), s = em('[data-s]');
    if (a.bau) { if (saque?.lista.includes(a.e)) { if (c) { trocaBau(a.e, +c.dataset.i); sel = +c.dataset.i; } else if (em('.esq')) pegar(a.e); } return desenhar(); }
    const i = inv.espacos.indexOf(a.e); if (i < 0) return desenhar();   // o item sumiu no meio do arrasto (quebrou, foi roubado)
    if (c) { inv.trocar(i, +c.dataset.i); sel = +c.dataset.i; } else if (b) poeBanca(a.e.id); else if (!el.contains(t)) inv.largar(i); else if (saque && s) trocaBau(saque.lista[+s.dataset.s], i); else if (saque && em('.dir')) larga(i); desenhar();
  }
  /** Controle: A usa ou pega, Y larga (no baú, pega tudo), X organiza, RT marca e troca, LT pega os iguais, LB e RB pulam de lado, alavanca direita define o atalho. */
  function doControle(ev) {
    const b = ev.detail, seu = { X: organizar, LB: () => pular(-1), RB: () => pular(1), LT: () => saque && pegarIguais() }[b]; if (seu) { ev.preventDefault(); return seu(); }
    if (b === 'Y' && saque && !ev.target.closest?.('.esq')) { ev.preventDefault(); return pegarTudo(); }
    const c = ev.target.closest?.('[data-i]'), l = ev.target.closest?.('[data-s]'); if (!c && !l) return; ev.preventDefault(); const i = c && +c.dataset.i, s = l && +l.dataset.s, k = SETAS.indexOf(b);
    if (k >= 0) return atalho(k, c ? { i } : { s }); if (mov && (b === 'A' || b === 'RT')) return concluir(c ? { i } : { s });
    if (b === 'RT') return c ? marcar(inv.espacos[i], false) : marcar(saque.lista[s], true);
    if (l) return b === 'A' && pegarLinha(s); if (b === 'A') return usar(i); if (b === 'Y' && inv.espacos[i]) { mov = null; larga(i); som('clique'); segue(i); }
  }
  /** O foco do controle escolhe o item: os detalhes aparecem sem apertar nada. */
  function doFoco(ev) {
    el.classList.toggle('nobau', !!saque && !ev.target.closest('.esq')); if (quieto) return; const c = ev.target.closest('[data-i]'), s = ev.target.closest('[data-s]'); if (s) linha = +s.dataset.s; if (!c || +c.dataset.i === sel) return; sel = +c.dataset.i;
    for (const x of el.querySelectorAll('.grade .sel')) x.classList.remove('sel'); c.classList.add('sel'); el.querySelector('[data-det]').innerHTML = detalhes(inv.espacos[sel]);
  }
  partida.eventos.em('popularidade', () => { if (el && aba === 'publico') desenhar(); });
  const semMenu = (e) => e.preventDefault();
  addEventListener('pointermove', mexe); addEventListener('pointerup', cima);
  const tela = {
    get aberta() { return !!el; }, desenhar, pegarIguais, pegarTudo, organizar, get saque() { return !!saque; }, atalho: (k) => atalho(k), abaBanca() { aba = 'banca'; desenhar(); },
    /** Se um rival pegou algo da mesma caixa, a lista na tela muda junto. */
    vigiar() { if (el && ((saque && saque.lista.length !== saque.n) || modo() !== modoAntes)) desenhar(); },   // também quando troca o aparelho em uso
    /** Esc e B: primeiro desistem da troca marcada, depois fecham. */
    voltar() { if (mov) { mov = null; desenhar(); } else tela.fechar(); },
    abrirSaque(nome, lista) {
      if (el) tela.fechar(); return new Promise((ok) => { const fora = partida.eventos.em('dano', ({ alvo, origem, q }) => { if (alvo.ehJogador && !origem?.continuo && q > 1) tela.fechar(); });
        saque = { nome, lista, n: lista.length, fim: () => { fora(); ok(); } }; const antes = partida.ocupado; partida.ocupado = 0; tela.abrir(); partida.ocupado = antes; if (!el) { saque.fim(); saque = null; } }); },
    abrir() { if (el || partida.ocupado) return; el = jogo.ui.el('div', { class: 'vd-inv interativo' }); sel = jogo.entrada.gp ? 0 : -1; mov = sobre = null; linha = 0; el.addEventListener('gp', doControle); el.addEventListener('gp-foco', doFoco); jogo.entrada.bloquear('inventario'); el.addEventListener('click', clique); el.addEventListener('pointerdown', baixo); el.addEventListener('mousedown', direito); el.addEventListener('contextmenu', semMenu); jogo.audio.tocar('passo'); desenhar(); if (saque) focaBau(); else focaBolsa(); },
    fechar() { if (!el) return; el.remove(); el = null; arrasto?.f?.remove(); arrasto = null; jogo.entrada.liberar('inventario'); const s = saque; saque = null; s?.fim(); },
    dispose() { tela.fechar(); removeEventListener('pointermove', mexe); removeEventListener('pointerup', cima); },
  };
  return tela;
}
