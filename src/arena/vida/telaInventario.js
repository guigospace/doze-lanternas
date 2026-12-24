// telaInventario.js — a folha do inventário (Tab): grade com arrasto, dica do item, receitas e bancada de experimentos. O mundo segue correndo.
import { ITENS, RECEITAS, item } from '../../dados/itens.js';
import { HABILIDADES } from '../../dados/habilidades.js';
import { escaparHTML as h } from '../../core/util.js';
import { nomeItem, conheceVeneno, hab } from './comum.js';
const TIPO = { material: 'Material', municao: 'Munição', ferramenta: 'Ferramenta', armadilha: 'Armadilha', luz: 'Luz' };
export function criarTela(partida, inv) {
  const { jogo } = partida; let el = null, aba = 'receitas', sel = -1, recSel = null, banca = [], arrasto = null, filtro = false, mov = -1, saque = null;   /* saque: { nome, lista, n, fim } enquanto um baú ou corpo está aberto */
    // mov: espaço que o controle está mudando de lugar
  const barra = (e) => e.dur !== undefined ? `<u style="width:${Math.max(4, e.dur / inv.durMax(e) * 100)}%"></u>` : '';
  const celula = (e, i) => `<div class="cel${i === sel ? ' sel' : ''}${i === mov ? ' mov' : ''}${e && inv.equipado(e) ? ' eq' : ''}" data-i="${i}">${i < (jogo.entrada.gp ? 4 : 6) ? `<em>${jogo.entrada.gp ? '↑→↓←'[i] : i + 1}</em>` : ''}${e ? `<span class="ic">${item(e.id).icone}</span>${e.n > 1 ? `<b>${e.n}</b>` : ''}${barra(e)}` : ''}</div>`;
  /** O que o item faz, em poucas palavras. */
  function resumo(e) {
    const d = item(e.id), ruim = e.id === 'bagaRuim' && !conheceVeneno(partida), l = []; if (d.dano) l.push(`Dano ${d.dano}`); if (d.bloqueio) l.push(`Bloqueia ${d.bloqueio * 100}%`); if (d.vida) l.push(`Vida +${d.vida}`); if (d.fome) l.push(`Fome +${ruim ? 8 : d.fome}`); if (d.sede) l.push(`Sede +${d.sede}`); if (d.isolamento) l.push(`Agasalho ${d.isolamento}`); if (d.armadura) l.push(`Armadura ${d.armadura * 100}%`); if (d.curaVeneno) l.push('Cura veneno'); if (e.id === 'mochila') l.push(`+${d.espacos} espaços`);
    return l.join(' · ') || TIPO[d.tipo] || '';
  }
  const doSaque = () => `<h2>${h(saque.nome)}</h2><div class="saq">${saque.lista.map((e, i) => `<button data-s="${i}"><span class="ic">${item(e.id).icone}</span><span><b>${h(nomeItem(partida, e.id))}${e.n > 1 ? ` ×${e.n}` : ''}</b><small>${resumo(e)}</small></span></button>`).join('') || '<p class="nada">Não sobrou nada aqui.</p>'}</div><div class="bts">${saque.lista.length ? `<button data-a="tudo">Pegar tudo</button><button data-a="iguais"><span data-gp='<span class="tecla">LT</span>' data-tq=''><span class="tecla">R</span></span> Pegar o que já tenho</button>` : ''}<button data-a="fechar">Fechar</button></div>
      <footer data-tq="Toque para pegar. Para abrir espaço, escolha um item da bolsa e deixe aqui."><span data-gp='<span class="tecla">Espaço</span> pega. Na bolsa, <span class="tecla">F</span> deixa aqui. '>Clique para pegar. Para abrir espaço, escolha um item da bolsa e deixe aqui. </span><span class="tecla">Tab</span> fecha</footer>`;
  function detalhes(e) {
    if (!e) return `<p class="nada"><span data-tq='Toque num item para ver o que ele faz.' data-gp='<span class="tecla">Espaço</span> escolhe o item. <span class="tecla">RT</span> pega e troca de lugar.<br>Os quatro primeiros espaços ficam na cruz.'>Passe o mouse ou clique num item.<br>Arraste para trocar de lugar; solte fora da folha para largar.</span></p>`;
    const d = item(e.id), l = [], ruim = e.id === 'bagaRuim' && !conheceVeneno(partida), q = e.q ?? .5;
    if (d.dano) l.push(`Dano ${Math.round(d.dano * (.85 + q * .3))}`, d.distancia ? 'à distância' : `alcance ${d.alcance} m`, HABILIDADES[d.hab].nome);
    if (d.bloqueio) l.push(`Bloqueia ${d.bloqueio * 100}%`); if (d.fome) l.push(`Fome +${ruim ? 8 : d.fome}`); if (d.sede) l.push(`Sede +${d.sede}`); if (ruim) l.push('Sede +4'); if (d.calor && d.tipo === 'comida') l.push(`Calor +${d.calor}`);
    if (d.vida) l.push(`Vida +${d.vida}`); if (d.estanca) l.push('estanca sangue'); if (d.curaVeneno) l.push('cura veneno'); if (d.isolamento) l.push(`Agasalho ${d.isolamento}`); if (d.armadura) l.push(`Armadura ${d.armadura * 100}%`);
    if (d.veneno && !ruim) l.push(e.id === 'bagaRuim' ? 'VENENO' : 'pode fazer mal cru'); if (d.prende) l.push(`prende ${d.prende} s`); if (e.dur !== undefined) l.push(`Uso ${Math.ceil(e.dur / inv.durMax(e) * 100)}%`);
    if (e.q !== undefined && ['arma', 'roupa', 'cura', 'comida', 'armadilha'].includes(d.tipo)) l.push(q > .85 ? 'Qualidade ótima' : q > .6 ? 'Boa qualidade' : q > .3 ? 'Qualidade comum' : 'Qualidade ruim');
    if (!l.length) l.push(TIPO[d.tipo] || '');
    const v = inv.verbo(e); return `<h3>${d.icone} ${h(nomeItem(partida, e.id))}</h3><p>${l.join(' · ')}</p><div class="bts">${v ? `<button data-a="usar">${v}</button>` : ''}${jogo.entrada.tq ? '<button data-a="mover">Mover</button>' : ''}<button data-a="soltar">${saque ? 'Deixar aqui' : jogo.entrada.tq ? 'Largar' : 'Largar no chão'}</button>${e.n > 1 ? '<button data-a="metade">Dividir</button>' : ''}${saque ? '' : '<button data-a="banca">Experimentar</button>'}</div>`;
  }
  function receitas() {
    const l = RECEITAS.filter((r) => inv.conhece(r.faz) && (!filtro || inv.podeFazer(r).ok)), faltam = RECEITAS.length - RECEITAS.filter((r) => inv.conhece(r.faz)).length;
    const r = recSel && inv.conhece(recSel) ? RECEITAS.find((x) => x.faz === recSel) : null;
    let fim = '<p class="nada">Escolha o que fabricar. Quanto maior a sua habilidade, melhor o resultado.</p>';
    if (r) { const p = inv.podeFazer(r), d = item(r.faz); fim = `<h3>${d.icone} ${d.nome}${r.n > 1 ? ` ×${r.n}` : ''}</h3><p>${Object.entries(inv.custo(r)).map(([id, n]) => `<span class="${inv.contar(id) >= n ? 'tem' : 'falta'}">${item(id).icone} ${item(id).nome} ${inv.contar(id)}/${n}</span>`).join('')}${r.perto ? `<span class="${p.fogo ? 'tem' : 'falta'}">🔥 perto do fogo</span>` : ''}<span class="dif">${'◆'.repeat(r.dif)}${'◇'.repeat(3 - r.dif)}</span></p><div class="bts"><button data-a="fazer" ${p.ok ? '' : 'disabled'}>Fabricar</button></div>`; }
    return `<label class="fil"><input type="checkbox" data-f ${filtro ? 'checked' : ''}> só o que dá para fazer agora</label><div class="recs">${l.map((r) => `<div class="rec${r.faz === recSel ? ' sel' : ''}${inv.podeFazer(r).ok ? '' : ' nao'}" data-r="${r.faz}" title="${item(r.faz).nome}"><span class="ic">${item(r.faz).icone}</span><i>${item(r.faz).nome}</i></div>`).join('') || '<p class="nada">Nada por enquanto.</p>'}</div><div class="det">${fim}</div>${faltam ? `<small>${faltam} receitas ainda por descobrir na bancada.</small>` : ''}`;
  }
  const bancada = () => `<p>Junte de 1 a 4 <b>tipos</b> de material e tente. Combinação certa ensina a receita; errada pode estragar uma peça.</p><div class="banca">${[0, 1, 2, 3].map((i) => `<div class="cel" data-b="${i}">${banca[i] ? `<span class="ic">${item(banca[i]).icone}</span>` : ''}</div>`).join('')}</div><div class="bts"><button data-a="tentar" ${banca.length ? '' : 'disabled'}>Experimentar</button><button data-a="limpar">Limpar</button></div><p class="pista">${h(inv.pista || '')}</p>`;
  function desenhar() {
    if (!el) return; if (saque) saque.n = saque.lista.length; banca = banca.filter((id) => inv.contar(id)); if (sel >= inv.espacos.length || !inv.espacos[sel]) sel = -1;
    const eq = (n, id) => `<div><small>${n}</small>${id ? `${item(id).icone} ${item(id).nome}` : '—'}</div>`, cheios = inv.espacos.filter(Boolean).length;
    el.innerHTML = `<div class="esq"><header><h2>Bolsa</h2><small>${cheios} de ${inv.espacos.length} espaços</small>${jogo.entrada.tq && !saque ? '<button data-a="fechar">Fechar</button>' : ''}</header><div class="grade">${inv.espacos.map(celula).join('')}</div><div class="equi">${eq('Arma', inv.arma)}${eq('Escudo', inv.escudo)}${eq('Roupa', inv.roupa)}</div><div class="det" data-det>${detalhes(inv.espacos[sel])}</div></div>
      <div class="dir">${saque ? doSaque() : `<nav><button data-aba="receitas" class="${aba === 'receitas' ? 'on' : ''}">Fabricar</button><button data-aba="banca" class="${aba === 'banca' ? 'on' : ''}">Experimentar</button></nav>${aba === 'receitas' ? receitas() : bancada()}<footer data-tq="O jogo continua com a bolsa aberta."><span data-gp='<span class="tecla">E</span> usa <span class="tecla">F</span> larga <span class="tecla">RT</span> move <span class="tecla">LB</span> <span class="tecla">RB</span> abas '>O jogo continua com a bolsa aberta. </span><span class="tecla">Tab</span> fecha</footer>`}</div>`;
  }
  const poeBanca = (id) => { if (!banca.includes(id) && banca.length < 4) { banca.push(id); aba = 'banca'; inv.pista = ''; } };
  const larga = (i) => (saque ? inv.deixarEm(saque.lista, i) : inv.largar(i));
  function pegar(x) { if (!x) return; if (inv.pegarDe(saque.lista, x)) jogo.audio.tocar('coletar'); else { jogo.audio.tocar('erro'); jogo.ui.aviso(x.id === 'mochila' ? 'Você já tem uma mochila' : 'A bolsa está cheia. Deixe algum item aqui para abrir espaço', 'ruim', 3); } }
  /** Atalho do saque: completa as pilhas do que já está na bolsa e deixa o resto. */
  function pegarIguais() {
    if (!el || !saque || !saque.lista.length) return; const { levou, resta, avulsos } = inv.pegarIguais(saque.lista), nomes = (l) => [...new Set(l)].map((id) => nomeItem(partida, id)).join(', ');
    if (levou.length) { jogo.audio.tocar('coletar'); jogo.ui.aviso(`Pegou ${levou.map((x) => `${nomeItem(partida, x.id)} ×${x.n}`).join(', ')}`, 'bom', 3); } else jogo.audio.tocar('erro');
    if (resta.length) jogo.ui.aviso(`Pilha cheia: ${nomes(resta)}. O que sobrou ficou aqui`, 'ruim', 3);
    else if (!levou.length) jogo.ui.aviso(avulsos.length ? `Você já tem ${nomes(avulsos)}, mas isso não empilha` : 'Nada aqui é igual ao que você já tem na bolsa', 'ruim', 3);
    if (!saque.lista.length) tela.fechar(); else desenhar();
  }
  function clique(ev) {
    const y = ev.target.closest('[data-s]'); if (y && saque) { pegar(saque.lista[+y.dataset.s]); return desenhar(); }
    const s = jogo.entrada.tq && ev.target.closest('[data-i]'); if (s) { const i = +s.dataset.i; if (mov >= 0) { if (mov !== i) inv.trocar(mov, i); mov = -1; } sel = i; jogo.audio.tocar('clique'); return desenhar(); }   // toque: escolhe; depois de Mover, troca de lugar
    const t = ev.target.closest('[data-aba],[data-a],[data-r],[data-b],[data-f]'); if (!t) return; const x = t.dataset;
    if (x.aba) aba = x.aba; else if (x.r) recSel = x.r; else if (x.b) banca.splice(+x.b, 1); else if ('f' in x) filtro = t.checked;
    else if (x.a === 'usar') { const i = sel; if (inv.demorado(inv.espacos[i])) tela.fechar(); inv.usar(i); } else if (x.a === 'mover') { mov = sel; jogo.ui.aviso('Toque no espaço de destino', '', 2); } else if (x.a === 'soltar') larga(sel); else if (x.a === 'fechar') return tela.fechar(); else if (x.a === 'iguais') return pegarIguais(); else if (x.a === 'tudo') { for (const e of [...saque.lista]) if (!inv.pegarDe(saque.lista, e)) { pegar(e); break; } jogo.audio.tocar('coletar'); if (!saque.lista.length) return tela.fechar(); } else if (x.a === 'metade') inv.dividir(sel); else if (x.a === 'banca') poeBanca(inv.espacos[sel].id);
    else if (x.a === 'fazer') { const r = RECEITAS.find((y) => y.faz === recSel); inv.fabricar(r); return; } else if (x.a === 'tentar') inv.experimentar(banca); else if (x.a === 'limpar') banca = [];
    jogo.audio.tocar('clique'); desenhar();
  }
  const cel = (ev) => document.elementFromPoint(ev.clientX, ev.clientY)?.closest?.('.vd-inv [data-i], .vd-inv [data-b]');
  function baixo(ev) { if (ev.pointerType === 'touch') return; const c = ev.target.closest('[data-i]'); if (!c) return; const i = +c.dataset.i; if (ev.button === 2) { ev.preventDefault(); if (inv.espacos[i]) { if (inv.demorado(inv.espacos[i])) tela.fechar(); inv.usar(i); desenhar(); } return; } sel = i; if (inv.espacos[i]) { arrasto = { i, x: ev.clientX, y: ev.clientY, f: null }; } desenhar(); }
  function mexe(ev) {
    if (!el || ev.pointerType === 'touch') return; if (arrasto) { if (!arrasto.f && Math.hypot(ev.clientX - arrasto.x, ev.clientY - arrasto.y) > 6) arrasto.f = jogo.ui.el('div', { class: 'vd-fantasma', html: item(inv.espacos[arrasto.i]?.id)?.icone || '' }); if (arrasto.f) { arrasto.f.style.left = ev.clientX + 'px'; arrasto.f.style.top = ev.clientY + 'px'; } return; }
    const c = ev.target.closest?.('.vd-inv [data-i]'); const d = el.querySelector('[data-det]'); if (d && sel < 0) d.innerHTML = detalhes(c ? inv.espacos[+c.dataset.i] : null);
  }
  function cima(ev) { const a = arrasto; arrasto = null; if (!a) return; a.f?.remove(); if (!a.f || !el) return; const c = cel(ev); if (c?.dataset.i !== undefined) { inv.trocar(a.i, +c.dataset.i); sel = +c.dataset.i; } else if (c) poeBanca(inv.espacos[a.i].id); else if (!el.contains(document.elementFromPoint(ev.clientX, ev.clientY))) inv.largar(a.i); else if (saque && document.elementFromPoint(ev.clientX, ev.clientY)?.closest('.dir')) larga(a.i); desenhar(); }
  function doControle(ev) {   // X usa, Y larga, RT pega e troca de lugar; no saque, LT pega o que já tenho
    if (ev.detail === 'LT' && saque) { ev.preventDefault(); return pegarIguais(); }
    const c = ev.target.closest?.('[data-i]'); if (!c || !['X', 'Y', 'RT'].includes(ev.detail)) return; ev.preventDefault(); const i = +c.dataset.i;
    if (ev.detail === 'RT') { if (mov >= 0) { if (mov !== i) inv.trocar(mov, i); mov = -1; sel = i; } else if (inv.espacos[i]) mov = i; jogo.audio.tocar('clique'); return desenhar(); }
    if (!inv.espacos[i]) return; mov = -1; if (ev.detail === 'Y') { larga(i); return desenhar(); } if (inv.demorado(inv.espacos[i])) tela.fechar(); inv.usar(i); desenhar();
  }
  const semMenu = (e) => e.preventDefault();
  addEventListener('pointermove', mexe); addEventListener('pointerup', cima);
  const tela = {
    get aberta() { return !!el; }, desenhar, pegarIguais, abaBanca() { aba = 'banca'; desenhar(); },
    /** Se um rival pegou algo da mesma caixa, a lista na tela muda junto. */
    vigiar() { if (saque && el && saque.lista.length !== saque.n) desenhar(); },
    abrirSaque(nome, lista) {
      if (el) tela.fechar(); return new Promise((ok) => { const fora = partida.eventos.em('dano', ({ alvo, origem, q }) => { if (alvo.ehJogador && !origem?.continuo && q > 1) tela.fechar(); });
        saque = { nome, lista, n: lista.length, fim: () => { fora(); ok(); } }; const antes = partida.ocupado; partida.ocupado = 0; tela.abrir(); partida.ocupado = antes; if (!el) { saque.fim(); saque = null; } }); },
    abrir() { if (el || partida.ocupado) return; el = jogo.ui.el('div', { class: 'vd-inv interativo' }); sel = mov = -1; el.addEventListener('gp', doControle); jogo.entrada.bloquear('inventario'); el.addEventListener('click', clique); el.addEventListener('pointerdown', baixo); el.addEventListener('contextmenu', semMenu); jogo.audio.tocar('passo'); desenhar(); },
    fechar() { if (!el) return; el.remove(); el = null; arrasto?.f?.remove(); arrasto = null; jogo.entrada.liberar('inventario'); const s = saque; saque = null; s?.fim(); },
    dispose() { tela.fechar(); removeEventListener('pointermove', mexe); removeEventListener('pointerup', cima); },
  };
  return tela;
}
