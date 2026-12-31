// inventario.js — bolsa com espaços e pilhas, equipar, sacos no chão, saque (segurar E) e fabricação com minijogo.
import { ITENS, RECEITAS, item, duasMaos } from '../../dados/itens.js';
import { distrito } from '../../dados/distritos.js';
import { uniformeArena } from '../../dados/tributos.js';
import { criarTela } from '../vida/telaInventario.js';
import { organizar, trocarLugar, trocarComBau, bauNoAtalho } from '../vida/bolsa.js';
import { objeto } from '../vida/objetos.js';
import { minijogo, canal, trabalho, d2, hab, fatorVel, nomeItem, conheceVeneno, chaoLivre, sumir, emMinijogo } from '../vida/comum.js';
const BASE = 12;
const SABIDAS = ['fogueira', 'tochaMao', 'carneAssada', 'peixeAssado', 'cantilLimpo', 'bastao'];
const POR_HAB = { medicina: ['atadura', 'unguento', 'antidoto'], oficio: ['corda', 'faca', 'escudo', 'cantil', 'colete'], armadilhas: ['corda', 'laco', 'estrepe'], pontaria: ['flecha', 'arco'], hastes: ['lanca', 'corda'], forca: ['machado'], tempera: ['capa', 'abrigo'], forrageio: ['ensopado', 'atadura'], laminas: ['faca'], agilidade: ['corda'], furtividade: ['laco'], folego: ['cantil'] };
// saque por qualidade: [id, mín, máx, peso]
const SAQUE = {
  1: [['fruta', 1, 3, 4], ['racao', 1, 1, 4], ['cantil', 1, 1, 4], ['madeira', 2, 5, 3], ['fibra', 3, 6, 3], ['corda', 1, 1, 3], ['tochaMao', 1, 1, 3], ['faca', 1, 1, 2], ['bastao', 1, 1, 2], ['atadura', 1, 1, 2], ['pena', 2, 5, 2], ['estrepe', 1, 1, 1]],
  2: [['atadura', 1, 2, 4], ['faca', 1, 1, 3], ['lanca', 1, 1, 3], ['arco', 1, 1, 2], ['flecha', 5, 9, 4], ['escudo', 1, 1, 3], ['espada', 1, 1, 2], ['cantilLimpo', 1, 1, 4], ['racao', 1, 2, 4], ['mochila', 1, 1, 2], ['laco', 1, 2, 2], ['capa', 1, 1, 2], ['metal', 2, 4, 2], ['resina', 1, 3, 2]],
  3: [['espada', 1, 1, 4], ['espadao', 1, 1, 3], ['machado', 1, 1, 4], ['besta', 1, 1, 2], ['arco', 1, 1, 3], ['flecha', 8, 14, 4], ['mochila', 1, 1, 4], ['unguento', 1, 2, 4], ['colete', 1, 1, 3], ['capa', 1, 1, 3], ['antidoto', 1, 1, 2], ['abrigo', 1, 1, 2], ['cantilLimpo', 1, 1, 3], ['lanca', 1, 1, 3], ['estrepe', 2, 3, 2]],
};
const FERRO = new Set(['faca', 'espada', 'espadao', 'machado', 'lanca']);
export async function instalar(partida) {
  const { jogo, eventos } = partida, r = partida.r, sacos = [], pontos = [], sabe = new Set(SABIDAS);
  for (const [h, l] of Object.entries(POR_HAB)) if ((jogo.estado.tributo?.habilidades?.[h] ?? 1) >= 3.5) l.forEach((x) => sabe.add(x));
  const eq = { arma: null, escudo: null, roupa: null };   // entradas da bolsa em uso
  const comb = () => partida.modulos.combate, vida = () => partida.modulos.sobrevivencia, j = () => partida.jogador;
  const inv = {
    espacos: Array(BASE).fill(null), pista: '', mochila: false,
    get arma() { return eq.arma?.id ?? null; }, get escudo() { return eq.escudo?.id ?? null; }, get roupa() { return eq.roupa?.id ?? null; },
    get tochaAcesa() { return !!vida()?.tocha; },
    entrada: (s) => eq[s], equipado: (e) => e === eq.arma || e === eq.escudo || e === eq.roupa,
    durMax: (e) => (item(e.id).durabilidade ?? 60) * (.6 + (e.q ?? .5) * .8),
    contar: (id) => inv.espacos.reduce((s, e) => s + (e?.id === id ? e.n : 0), 0),
    /** Devolve o que não coube. extra: { q (qualidade 0..1), dur } */
    adicionar(id, n = 1, extra = {}) {
      const d = item(id); if (!d) return n;
      if (id === 'mochila') { if (inv.mochila) return n; inv.mochila = true; inv.espacos.push(...Array(d.espacos).fill(null)); jogo.ui.aviso(`Mochila nas costas: +${d.espacos} espaços`, 'bom'); mudou(); return n - 1; }
      const unico = d.pilha === 1;
      if (!unico) for (const e of inv.espacos) if (e?.id === id && e.n < d.pilha && n > 0) { const k = Math.min(n, d.pilha - e.n); if (extra.q !== undefined || e.q !== undefined) e.q = ((e.q ?? .5) * e.n + (extra.q ?? .5) * k) / (e.n + k); e.n += k; n -= k; }
      for (let i = 0; i < inv.espacos.length && n > 0; i++) if (!inv.espacos[i]) { const k = Math.min(n, d.pilha), e = inv.espacos[i] = { id, n: k }; if (extra.q !== undefined) e.q = extra.q; if (d.durabilidade && d.durabilidade < 1e6) e.dur = extra.dur ?? inv.durMax(e); n -= k; }
      mudou(); return n;
    },
    remover(id, n = 1) { let t = 0; for (let i = inv.espacos.length - 1; i >= 0 && t < n; i--) { const e = inv.espacos[i]; if (e?.id !== id) continue; const k = Math.min(e.n, n - t); e.n -= k; t += k; if (!e.n) tirar(i); } if (t) mudou(); return t; },
    /** Dá ou, se não couber, deixa num saco aos pés. */
    dar(id, n = 1, extra = {}) { const s = inv.adicionar(id, n, extra); if (s) { inv.soltar(chaoLivre(partida, j().pos, .6, 1.4), [{ id, n: s, ...extra }]); jogo.ui.aviso(`${item(id).nome}: não coube, ficou no chão`, 'ruim'); } return s; },
    trocar(a, b) { const ok = trocarLugar(inv.espacos, a, b); if (ok) mudou(); return ok; },
    /** Junta pilhas e ordena; atalhos e o que está na mão ficam. Devolve se algo mudou. */
    organizar() { const ok = organizar(inv.espacos); if (ok) mudou(); return ok; },
    /** Troca um item do baú pelo que está no espaço i (que vai para o baú). Com atalho, o que sai do atalho fica na bolsa se houver lugar. */
    trocarComBau(lista, x, i, atalho = false) {
      const e = inv.espacos[i], junta = e?.id === x?.id && item(x.id).pilha > 1; if (!lista.includes(x) || x.id === 'mochila' || i < 0 || i >= inv.espacos.length) return false;
      if (e && !junta && inv.equipado(e) && !(atalho && inv.espacos.includes(null))) inv.equipar(e);   // não se deixa no baú o que está na mão
      const res = (atalho ? bauNoAtalho : trocarComBau)(inv.espacos, lista, x, i, entrada); if (res) eventos.emitir('coletou', { id: x.id, n: res.n }); mudou(); return !!res;
    },
    dividir(i) { const e = inv.espacos[i], v = inv.espacos.indexOf(null); if (!e || e.n < 2 || v < 0) return; const k = Math.floor(e.n / 2); e.n -= k; inv.espacos[v] = { ...e, n: k }; mudou(); },
    largar(i) { const e = inv.espacos[i]; if (!e) return; tirar(i); inv.soltar(chaoLivre(partida, j().pos, .8, 1.5), [e]); mudou(); },
    /** Pega um item da lista de saque; leva o que couber. */
    pegarDe(lista, x) { const i = lista.indexOf(x); if (i < 0) return false; const fica = inv.adicionar(x.id, x.n, x), n = x.n - fica; if (n > 0) eventos.emitir('coletou', { id: x.id, n }); if (fica) x.n = fica; else lista.splice(i, 1); return n > 0; },
    /** Quantos itens da lista cabem nas pilhas que já existem na bolsa (sem abrir espaço novo). */
    cabeNasPilhas: (id) => { const p = item(id).pilha; return p > 1 ? inv.espacos.reduce((s, e) => s + (e?.id === id ? Math.max(0, p - e.n) : 0), 0) : 0; },
    /** Pega da lista só o que o jogador já tem, completando as pilhas. Devolve { levou, resta (pilha cheia), avulsos (não empilham) }. */
    pegarIguais(lista) {
      const res = { levou: [], resta: [], avulsos: [] };
      for (const x of [...lista]) {
        if (!inv.contar(x.id)) continue; if (item(x.id).pilha === 1) { res.avulsos.push(x.id); continue; }
        const k = Math.min(x.n, inv.cabeNasPilhas(x.id)), n = k ? k - inv.adicionar(x.id, k, x) : 0;
        if (n) { x.n -= n; if (x.n <= 0) lista.splice(lista.indexOf(x), 1); res.levou.push({ id: x.id, n }); eventos.emitir('coletou', { id: x.id, n }); } if (x.n > 0) res.resta.push(x.id);
      }
      return res;
    },
    /** Tira da bolsa e deixa no baú (ou no corpo). */
    deixarEm(lista, i) { const e = inv.espacos[i]; if (!e) return; tirar(i); lista.push(e); mudou(); },
    verbo(e) { if (!e) return null; const d = item(e.id); if (inv.equipado(e)) return d.tipo === 'roupa' ? 'Tirar' : 'Guardar'; return { arma: 'Empunhar', roupa: 'Vestir', comida: 'Comer', agua: 'Beber', cura: 'Aplicar', luz: inv.tochaAcesa ? 'Apagar' : 'Acender', armadilha: 'Armar' }[d.tipo] || (d.posiciona ? 'Montar' : e.id === 'cantil' ? 'Encher' : null); },
    demorado: (e) => !!e && (['cura', 'armadilha'].includes(item(e.id).tipo) || item(e.id).tipo === 'luz' && !inv.tochaAcesa && !inv.escudo && !duasMaos(inv.arma) || !!item(e.id).posiciona),
    equipar(e) {
      const d = item(e.id), s = d.tipo === 'roupa' ? 'roupa' : d.mao === 'esquerda' ? 'escudo' : 'arma', c = comb();
      if (s === 'arma' && eq.arma !== e && duasMaos(e.id) && vida()?.tocha) { jogo.audio.tocar('erro'); return jogo.ui.aviso(`Apague a tocha primeiro: ${d.nome} ocupa as duas mãos`, 'ruim', 3.5); }
      if (s === 'escudo' && eq.escudo !== e && vida()?.tocha) { jogo.audio.tocar('erro'); return jogo.ui.aviso('Apague a tocha primeiro: o escudo vai na mão esquerda', 'ruim', 3.5); }
      if (eq[s] === e) eq[s] = null; else eq[s] = e;
      if (s === 'roupa') { const x = eq.roupa ? item(eq.roupa.id) : null; j().armadura = (x?.armadura || 0) * (.8 + (eq.roupa?.q ?? .5) * .4); const u = uniformeArena(distrito(j().ficha.distrito)); j().ator.vestir?.(x ? (eq.roupa.id === 'capa' ? { top: 'mantle', topColor1: '7A5533' } : { top: 'doublet', topColor1: '6E5433' }) : { top: u.top, topColor1: u.topColor1 }); c?.equipar?.(j(), j().arma); }
      else if (s === 'escudo') { if (eq.escudo && !c?.equipar) j().ator.vestir({ leftWeapon: 'shield' }); else c?.equipar?.(j(), eq.escudo ? 'escudo' : 'semEscudo'); if (!eq.escudo && !c?.equipar) { j().escudo = null; j().ator.vestir({ leftWeapon: null }); } }
      else if (c?.equipar) c.equipar(j(), eq.arma?.id || 'punhos'); else { j().arma = eq.arma?.id || 'punhos'; j().ator.vestir({ rightWeapon: eq.arma ? d.modelo : null }); }
      jogo.audio.tocar('interagir'); mudou();
    },
    /** Desgaste. qual: 'arma' | 'escudo' */
    gastar(q = 1, qual = 'arma') { const e = eq[qual]; if (!e || e.dur === undefined) return; const antes = e.dur / inv.durMax(e); e.dur -= q; if (antes > .2 && e.dur / inv.durMax(e) <= .2) jogo.ui.aviso(`${item(e.id).nome}: quase quebrando`, 'ruim'); if (e.dur <= 0) { const i = inv.espacos.indexOf(e); inv.equipar(e); inv.espacos[i] = null; jogo.audio.tocar('bloqueio', { tom: .6 }); jogo.ui.aviso(`${item(e.id).nome} quebrou`, 'ruim'); } mudou(); },
    async usar(i) {
      const e = inv.espacos[i]; if (!e || partida.terminada || partida.ocupado) return; const d = item(e.id), um = () => { e.n--; if (e.n <= 0) tirar(inv.espacos.indexOf(e)); mudou(); };
      if (d.tipo === 'arma' || d.tipo === 'roupa') return inv.equipar(e);
      if (d.tipo === 'comida') { if (vida()?.comer) { vida().comer(e.id, e.q); um(); } return; }
      if (d.tipo === 'agua') { if (vida()?.beber) { vida().beber(e.id, e.q); um(); if (d.vira) inv.dar(d.vira); } return; }
      if (d.tipo === 'cura') return curar(e, um);
      if (d.tipo === 'luz') { return vida()?.usarTocha?.(); }
      if (d.tipo === 'armadilha') return partida.modulos.perigos?.armarJogador?.(e.id);
      if (d.posiciona) { if (await vida()?.montar?.(e.id, e.q)) um(); return; }
      if (e.id === 'cantil') return vida()?.encher?.();
    },
    usarRapido() { const p = j(), f = p.efeitos; const ordem = f.veneno > 0 ? ['antidoto', 'unguento', 'atadura'] : p.vida / p.vidaMax < .5 ? ['unguento', 'atadura'] : ['atadura', 'unguento']; const id = ordem.find((x) => inv.contar(x)); if (!id) return jogo.ui.aviso('Nenhuma cura na bolsa', 'ruim', 2); if (p.vida >= p.vidaMax - 1 && !f.veneno && !f.sangrando) return jogo.ui.aviso('Você está inteiro', '', 2); return inv.usar(inv.espacos.findIndex((e) => e?.id === id)); },
    rapido() { const p = j(); const id = (p?.efeitos.veneno > 0 ? ['antidoto', 'unguento', 'atadura'] : ['unguento', 'atadura', 'antidoto']).find((x) => inv.contar(x)); return id ? { id, n: inv.contar(id) } : null; },
    // ---- receitas ----
    conhece: (id) => sabe.has(id), aprender(id) { if (sabe.has(id)) return false; sabe.add(id); jogo.ui.aviso(`Receita aprendida: ${item(id).nome}`, 'bom'); mudou(); return true; },
    custo(rec) { const o = hab(partida, 'oficio'); return Object.fromEntries(Object.entries(rec.usa).map(([id, n]) => [id, n > 1 ? Math.max(1, Math.round(n * (1 - .4 * o))) : 1])); },
    fogoPerto: () => partida.fogos.find((f) => f.calor > 0 && d2(f.pos, j().pos) < 4),
    podeFazer(rec) { const fogo = !rec.perto || !!inv.fogoPerto(), mat = Object.entries(inv.custo(rec)).every(([id, n]) => inv.contar(id) >= n); return { ok: fogo && mat, fogo, mat }; },
    async fabricar(rec) {
      if (!rec || partida.ocupado || !inv.podeFazer(rec).ok) return null; tela.fechar(); const d = item(rec.faz), of = hab(partida, d.tipo === 'cura' ? 'medicina' : d.tipo === 'armadilha' ? 'armadilhas' : 'oficio');
      const dif = Math.max(.05, .2 + rec.dif * .22 - of * .35), titulo = `${rec.perto && d.tipo === 'comida' ? 'No ponto' : 'Fazendo'}: ${d.nome}`; let res;
      partida.barulho(j().pos, 10 + rec.dif * 4, j());
      if (d.tipo === 'arma' && rec.dif >= 2) res = await minijogo(partida, 'ritmo', { titulo, dif, batidas: 4 + rec.dif });   // só a forja das armas melhores pede compasso
      else res = await trabalho(partida, titulo, 1.6 + rec.dif * .9, d.tipo === 'comida' || d.tipo === 'agua' ? 'forrageio' : d.tipo === 'cura' ? 'medicina' : d.tipo === 'armadilha' ? 'armadilhas' : 'oficio', { segura: false, base: .72 - rec.dif * .1 });
      if (res.cancelado) { jogo.ui.aviso('Você parou antes de terminar', '', 2.5); return null; }
      if (!inv.podeFazer(rec).ok) return null; const q = Math.min(1, res.qualidade * .9 + of * .15), c = inv.custo(rec);
      if (q < .2) { for (const [id, n] of Object.entries(c)) inv.remover(id, Math.max(rec.perto ? 1 : 0, Math.floor(n / 2))); jogo.ui.aviso(`${d.nome}: estragou parte do material`, 'ruim'); if (rec.faz === 'cantilLimpo') inv.dar('cantil'); return { id: rec.faz, qualidade: 0 }; }
      for (const [id, n] of Object.entries(c)) inv.remover(id, n); if (rec.faz === 'ensopado') inv.dar('cantil');
      const n = rec.n > 1 ? Math.max(1, Math.round(rec.n * (.7 + q * .6))) : rec.n + (q > .9 && d.pilha > 1 && rec.dif < 3 && !rec.perto ? 1 : 0); inv.dar(rec.faz, n, { q });
      jogo.ui.aviso(`${d.icone} ${d.nome}${n > 1 ? ` ×${n}` : ''} (${q > .85 ? 'qualidade ótima' : q > .6 ? 'boa qualidade' : q > .35 ? 'qualidade comum' : 'qualidade ruim'})`, 'bom'); eventos.emitir('fabricou', { id: rec.faz, qualidade: q }); return { id: rec.faz, qualidade: q, n };
    },
    experimentar(ids) {
      const s = new Set(ids), k = ids.length; if (!k || ids.some((i) => !inv.contar(i))) return;
      const igual = RECEITAS.filter((x) => { const u = Object.keys(x.usa); return u.length === k && u.every((i) => s.has(i)); }), nova = igual.find((x) => !sabe.has(x.faz));
      if (nova) { inv.aprender(nova.faz); jogo.audio.tocar('sucesso'); inv.pista = `Isso! ${item(nova.faz).nome}. Está na lista de fabricação.`; return nova.faz; }
      if (igual.length) { inv.pista = `Dá em ${igual.map((x) => item(x.faz).nome).join(' ou ')}, e isso você já sabe.`; return; }
      const perto = RECEITAS.find((x) => { const u = Object.keys(x.usa); return !sabe.has(x.faz) && u.length === k + 1 && ids.every((i) => u.includes(i)); }), sobra = RECEITAS.find((x) => { const u = Object.keys(x.usa); return !sabe.has(x.faz) && u.length < k && u.every((i) => s.has(i)); });
      inv.pista = perto ? `Quase vira alguma coisa. Falta um material${hab(partida, 'oficio') > .3 ? `: ${item(Object.keys(perto.usa).find((i) => !s.has(i))).nome.toLowerCase()}, talvez` : ''}.` : sobra ? 'Tem coisa sobrando aí.' : 'Não dá em nada.';
      jogo.audio.tocar('erro'); if (!perto && r.chance(.6 - hab(partida, 'oficio') * .5)) { const id = r.de(ids); inv.remover(id, 1); inv.pista += ` Perdeu 1 ${item(id).nome.toLowerCase()}.`; }
    },
    // ---- chão e saque ----
    soltar(pos, itens) {
      itens = itens.filter((x) => x && x.n > 0).map((x) => ({ ...x })); if (!itens.length) return null;
      const y = partida.mundo.chaoEm(pos.x, pos.z, (pos.y ?? partida.mundo.alturaEm(pos.x, pos.z)) + .2), perto = sacos.find((s) => d2(s.pos, pos) < 1 && Math.abs(s.pos.y - y) < 1); if (perto) { perto.itens.push(...itens); return perto; }
      const p = { x: pos.x, y, z: pos.z }, malha = objeto('saco'); malha.position.set(p.x, p.y, p.z); malha.rotation.y = r() * 6; partida.cena.add(malha);
      const s = { pos: p, itens, malha }; s.ponto = partida.interacoes.add({ pos: p, raio: 1.7, texto: () => `Pegar: ${s.itens.slice(0, 3).map((x) => nomeItem(partida, x.id) + (x.n > 1 ? ` ×${x.n}` : '')).join(', ')}${s.itens.length > 3 ? '…' : ''}`, acao: () => s.itens.length > 1 ? vasculhar(s.itens, 'Saco no chão', () => { if (!s.itens.length) fimSaco(s); }, 0) : pegarSaco(s) }); sacos.push(s); if (sacos.length > 40) fimSaco(sacos[0]); return s;
    },
    sacos, sortear(q) { const t = SAQUE[Math.max(1, Math.min(3, q))], tot = t.reduce((s, x) => s + x[3], 0); let k = r() * tot; const x = t.find((y) => (k -= y[3]) <= 0) || t[0]; return { id: x[0], n: r.int(x[1], x[2]), q: .35 + q * .15 + r() * .15 }; },
    /** O que há na caixa agora (a lista de verdade: quem mexe nela mexe na caixa). */
    olhar: (caixa) => conteudo(caixa),
    /** Entrega uma peça a outra pessoa: primeiro a que está guardada, senão a da mão. */
    entregar(id) { let i = inv.espacos.findIndex((e) => e?.id === id && !inv.equipado(e)); if (i < 0) i = inv.espacos.findIndex((e) => e?.id === id); const e = inv.espacos[i]; if (!e) return 0; if (inv.equipado(e)) inv.equipar(e); if (--e.n <= 0) tirar(i); mudou(); return 1; },
    /** Um rival pega da caixa: devolve [{id,n}] e reduz o que sobra. */
    saqueRival(caixa, n = 1) { const c = conteudo(caixa); return c.splice(0, n); },
  };
  const entrada = (x, n) => { const e = { id: x.id, n }, d = item(x.id); if (x.q !== undefined) e.q = x.q; if (d.durabilidade && d.durabilidade < 1e6) e.dur = x.dur ?? inv.durMax(e); return e; };
  const conteudos = new Map();
  /** Do comum ao raro: quem demora chega ao fundo. */
  function conteudo(cx) { if (!conteudos.has(cx)) { const q = cx.qualidade || 1, l = []; for (let i = 0; i < 2 + q; i++) { let s, k = 0; do s = inv.sortear(i < 2 ? Math.max(1, q - 1) : q); while (l.some((x) => x.id === s.id) && ++k < 8); l.push(s); } conteudos.set(cx, l); } return conteudos.get(cx); }
  const tirar = (i) => { const e = inv.espacos[i]; if (!e) return; if (inv.equipado(e)) inv.equipar(e); inv.espacos[i] = null; };
  const mudou = () => { if (tela?.aberta) tela.desenhar(); };
  const fimSaco = (s) => { partida.interacoes.remover(s.ponto); sumir(s.malha); const i = sacos.indexOf(s); if (i >= 0) sacos.splice(i, 1); };
  function pegarSaco(s) { const fica = []; for (const x of s.itens) { const n = inv.adicionar(x.id, x.n, x); if (n < x.n) eventos.emitir('coletou', { id: x.id, n: x.n - n }); if (n) fica.push({ ...x, n }); } s.itens = fica; jogo.audio.tocar('coletar'); if (fica.length) jogo.ui.aviso('A bolsa está cheia', 'ruim'); else fimSaco(s); }
  async function curar(e, um) {
    const d = item(e.id), m = hab(partida, 'medicina'), dur = d.tempo * (1.15 - m * .5); fatorVel(partida, 'cura', .45); jogo.ui.dica(null);
    const res = await canal(partida, { texto: `Usando ${d.nome.toLowerCase()}`, dur, podeAndar: true }); fatorVel(partida, 'cura', 1); if (!res.fim) { if (res.ferido) jogo.ui.aviso('Você foi atingido e parou o curativo', 'ruim', 2.5); return; }
    um(); const p = j(); p.curar(d.vida * (1 + m * .9) * (.8 + (e.q ?? .5) * .4)); if (d.estanca) p.efeitos.sangrando = 0; if (d.curaVeneno) p.efeitos.veneno = 0; jogo.audio.tocar('bom');
  }
  /** Abre a tela de saque: de um lado a bolsa, do outro o que há no baú ou no corpo. Só sai o que o jogador escolher. */
  async function vasculhar(lista, nome, aoFechar, dur = .7, aoAbrir = null) {
    if (dur) { partida.barulho(j().pos, 14, j()); jogo.audio.tocar('passo', { tom: .6 }); const x = await canal(partida, { texto: 'Abrindo…', dur }); if (!x.fim) return; }
    aoAbrir?.(); await tela.abrirSaque(nome, lista); aoFechar?.();
  }
  for (const cx of partida.mundo.caixas || []) { const pt = partida.interacoes.add({ pos: cx.pos, raio: 2, quando: () => !partida.ocupado && !cx.vazia && conteudo(cx).length > 0, texto: () => (cx.aberta ? 'Ver o que sobrou na caixa' : ['', 'Abrir caixa', 'Abrir caixa boa', 'Abrir caixa rara'][cx.qualidade || 1]), acao: () => vasculhar(conteudo(cx), ['', 'Caixa', 'Caixa boa', 'Caixa rara'][cx.qualidade || 1], () => { if (!conteudo(cx).length) cx.vazia = true; }, cx.aberta ? .25 : .7, () => cx.abrir?.()) }); pontos.push(pt); }
  eventos.em('morte', ({ quem }) => {
    if (quem.ehCriatura || quem.ehJogador) return; const t = [];
    const extra = quem.itens || quem.inventario?.espacos || []; for (const x of extra) if (x) t.push(typeof x === 'string' ? { id: x, n: 1 } : { id: x.id, n: x.n || 1 });
    while (t.length < 2) t.push(inv.sortear(r.chance(.5) ? 1 : 2)); const dele = quem.arma; if (dele && dele !== 'punhos' && ITENS[dele] && !t.some((x) => x.id === dele)) t.push({ id: dele, n: 1, q: .4 + r() * .3 });
    if (t.length < 4 && r.chance(.6)) t.push(inv.sortear(2));
    const pt = partida.interacoes.add({ pos: quem.pos, raio: 1.9, quando: () => !partida.ocupado && t.length > 0, texto: () => `Revistar ${quem.nome}`, acao: () => { quem.saqueado = true; if (quem.levaram) { for (const id of [quem.levaram].flat()) { const i = t.findIndex((x) => x.id === id); if (i >= 0) t.splice(i, 1); } quem.levaram = null; } return vasculhar(t, `Pertences de ${quem.nome}`); } }); pontos.push(pt);
  });
  // desgaste: quem acerta ou apara gasta a peça (o combate pode chamar gastar() ele mesmo: basta marcar partida.desgasteNoCombate)
  eventos.em('dano', ({ alvo, origem }) => { if (partida.desgasteNoCombate || alvo.ehJogador || origem?.quem !== j() || origem.continuo) return; if (['golpe', 'flecha'].includes(origem.tipo)) inv.gastar(FERRO.has(inv.arma) ? 1 : 1.4); });
  const tela = criarTela(partida, inv); inv.tela = tela;
  inv.atualizar = () => {
    if (!j() || partida.fase !== 'jogo') return; const e = jogo.entrada;
    if (!j().vivo || partida.terminada) return tela.fechar();
    tela.vigiar();
    if (tela.aberta) {
      if (e.pressionou('KeyR', true)) { e.consumir('KeyR'); tela.pegarIguais(); } if (tela.saque && e.pressionou('KeyE', true)) { e.consumir('KeyE'); tela.pegarTudo(); if (!tela.aberta) return; } if (e.pressionou('KeyG', true)) tela.organizar();
      for (let i = 0; i < 6; i++) if (e.pressionou('Digit' + (i + 1), true)) tela.atalho(i);
      if (e.pressionou('Tab', true)) { e.consumir('Tab'); tela.fechar(); } else if (e.pressionou('Escape', true)) tela.voltar(); return;
    }
    if (partida.ocupado || emMinijogo()) return;
    if (e.pressionou('Tab')) { e.consumir('Tab'); return tela.abrir(); }
    for (let i = 0; i < 6; i++) if (e.pressionou('Digit' + (i + 1)) && inv.espacos[i]) inv.usar(i);
    if (e.pressionou('KeyF')) { e.consumir('KeyF'); inv.usarRapido(); }
  };
  inv.sair = () => { tela.dispose(); sacos.splice(0).forEach((s) => sumir(s.malha)); };
  inv.sabeVeneno = () => conheceVeneno(partida); inv.inv = inv; return inv;
}
