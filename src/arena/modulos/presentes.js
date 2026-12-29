// presentes.js — o público reage só ao que está em dados/patrocinadores.js; se gosta, o mentor compra e a lanterna-balão desce. Pousou, é de quem chegar primeiro.
import * as THREE from 'three';
import { distrito } from '../../dados/distritos.js';
import { item } from '../../dados/itens.js';
import { falar } from '../../dados/falas.js';
import { Opiniao, nivelDaOpiniao, opiniaoInicial, ACOES } from '../../dados/patrocinadores.js';
import { objeto } from '../vida/objetos.js';
import { d2, chaoLivre, sumir } from '../vida/comum.js';
const BILHETES = { vida: ['Use isto para se curar. E descanse um pouco.', 'Vi que você se machucou. Cuide disso logo.'], veneno: ['É antídoto. Tome logo, o veneno não passa sem ele.'], sede: ['É água limpa. Beba antes que a sede piore.', 'Você precisa beber água. Tome.'], fome: ['Coma alguma coisa, você está sem forças.', 'Um patrocinador mandou comida. Aproveite.'], calor: ['Isto é para o frio. Use agora.', 'Está muito frio aí. Você precisa se aquecer.'], arma: ['Consegui isto para você se defender.', 'Agora você tem como lutar. Tome cuidado.'], dormir: ['Monte o abrigo e durma um pouco. Você precisa.'], mimo: ['O público está gostando de você. Continue assim.', 'Um patrocinador mandou isto. Você está indo bem.'] };
const COMIDA = ['racao', 'ensopado', 'carneAssada', 'peixeAssado', 'fruta', 'baga'];
export async function instalar(partida) {
  const { jogo, mundo, eventos, cena } = partida, est = jogo.estado, mentor = distrito(est.tributo?.distrito || 1).mentor, caindo = [], j = () => partida.jogador, r = partida.r;
  const op = new Opiniao(opiniaoInicial(partida.entrevista?.carisma)), horas = () => partida.dia * 24 + partida.hora; est.publico = op.d;
  let proximo = horas() + 3, ultimo = -99, h0 = horas(), vivo = 0, tOlhar = 0; const luz = new THREE.PointLight(0xffb050, 0, 16, 1.5); cena.add(luz);
  // ---- opinião: o único lugar que soma pontos ----
  let animou = false;
  function agir(id) {
    if (partida.terminada || partida.fase !== 'jogo' || !j()?.vivo) return null; const a = op.somar(id, vivo, { dia: partida.dia, hora: Math.floor(partida.hora) }); if (!a) return null;
    if (a.q > 0 && id !== 'sobreviveuNoite') animou = true; eventos.emitir('popularidade', { acao: id, q: a.q, motivo: a.texto, pop: op.pop }); return a;
  }
  // ---- o que o próprio jogo mostra: lutas, perigos, relógio ----
  const antes = new WeakMap(), semGloria = new WeakSet();
  const rival = (c) => c && c !== j() && !c.ehJogador && !c.ehCriatura;
  /** Dormindo, rendido ou já correndo há um tempo, no instante antes do golpe. */
  const indefeso = (c) => { const a = antes.get(c); return !!a && !a.aliado && (a.dorme || a.foge); };
  const F = {
    publico: ({ acao }) => agir(acao),
    dano: ({ alvo, origem }) => {
      if (origem?.continuo || !origem?.quem) return; const eu = j(), meu = origem.quem === eu, outro = meu ? alvo : alvo === eu ? origem.quem : null; if (!outro) return;
      if (!rival(outro) || outro.aliado) return;
      if (meu && ['golpe', 'flecha'].includes(origem.tipo) && indefeso(outro)) { agir('atacouIndefeso'); if (!outro.vida) semGloria.add(outro); }
      if (meu && !outro.vida && antes.get(outro)?.aliado) semGloria.add(outro);   // era aliado: a traição já foi contada
    },
    morte: ({ quem, por }) => { if (por !== j() || quem.ehJogador || quem.aliado || semGloria.has(quem)) return; if (!quem.ehCriatura) agir('venceuRival'); },
    amanheceu: () => agir('sobreviveuNoite'), anoiteceu: () => { if (!animou) agir('diaParado'); animou = false; },
  };
  for (const [n, f] of Object.entries(F)) eventos.em(n, f);
  function vigiar() {
    for (const c of partida.atores) if (c.ia && c.vivo) { const e = c.ia.estado, a = antes.get(c) || {}; a.aliado = c.aliado; a.dorme = e === 'descansar' && !!c.ia.acampou; a.foge = e === 'render' || e === 'fugir' && !!c.ia.alvo && c.ia.t > 1.5; antes.set(c, a); }
  }
  /** O que mais falta agora: { id, motivo, urgencia }. 'mimo' com urgência baixa quer dizer que não falta nada. */
  function falta() {
    const p = j(), S = partida.modulos.sobrevivencia || {}, inv = partida.modulos.inventario, tem = (...l) => l.some((x) => inv?.contar(x)), l = [], rico = nivelDaOpiniao(op.pop).id === 'adora', v = p.vida / p.vidaMax, cura = tem('unguento', 'atadura');
    if (v < .5 && !cura) l.push([(1 - v) * 1.4, rico ? 'unguento' : 'atadura', 'vida']); if (p.efeitos.veneno > 6 && !tem('antidoto')) l.push([1.1, 'antidoto', 'veneno']);
    if (S.sede < 35 && !tem('cantilLimpo', 'cantilSujo')) l.push([1.25 - S.sede / 100, 'cantilLimpo', 'sede']); if (S.fome < 35 && !tem(...COMIDA)) l.push([1.05 - S.fome / 100, rico ? 'ensopado' : 'racao', 'fome']); if (S.calor < 35 && !tem('tochaMao')) l.push([1.2 - S.calor / 100, rico && !tem('capa', 'colete') && !inv?.roupa ? 'capa' : 'tochaMao', 'calor']);
    if (!inv?.arma) { const h = p.hab, m = ['laminas', 'hastes', 'pontaria', 'forca'].sort((a, b) => (h[b] || 1) - (h[a] || 1))[0]; l.push([.62, { laminas: rico ? 'espada' : 'faca', hastes: 'lanca', pontaria: 'arco', forca: rico ? 'machado' : 'bastao' }[m], 'arma']); } else if (['arco', 'besta'].includes(inv.arma) && inv.contar('flecha') < 3) l.push([.7, 'flecha', 'arma']);
    if (rico && partida.noite && !tem('abrigo') && !S.abrigos?.length) l.push([.5, 'abrigo', 'dormir']); if (rico && !cura && v < .7) l.push([.48, 'unguento', 'mimo']); l.push([.2, 'fruta', 'mimo']); l.sort((a, b) => b[0] - a[0]); return { urgencia: l[0][0], id: l[0][1], motivo: l[0][2] };
  }
  /** Solta uma lanterna-balão perto do jogador. */
  function enviar(id, motivo = 'mimo') {
    if (!item(id) || !j()?.vivo) return null; const a = chaoLivre(partida, j().pos, 9, 17), m = objeto('lanterna', { cor: distrito(est.tributo.distrito).cores[0] }), g = { id, n: { flecha: 8, atadura: 2, fruta: 3 }[id] || 1, motivo, pos: { x: a.x, y: a.y + 40, z: a.z }, chao: a.y, malha: m, t: 0, pousou: false, disputa: 0 }; m.position.copy(g.pos); m.scale.setScalar(1.25); cena.add(m); caindo.push(g); est.estatisticas.presentes++;
    jogo.audio.tocar('presente'); jogo.ui.aviso('Um patrocinador mandou um presente! Procure a lanterna descendo', 'bom'); eventos.emitir('presente', { id, motivo, pos: g.pos });
    g.ponto = partida.interacoes.add({ pos: g.pos, raio: 2.1, quando: () => g.pos.y - j().pos.y < 2.6 && !partida.ocupado, texto: () => (g.pousou ? 'Abrir o presente' : 'Pegar o presente no ar'), acao: () => abrir(g) }); return g;
  }
  // ---- o Favorito do público: o rival que mais matou. Ganha presentes, que qualquer um pode pegar antes, e vira o grande adversário do final
  let favorito = null, tFav = 0, faltaFav = 25; const LISTA = ['colete', 'unguento', 'arma', 'unguento', 'atadura'];
  function escolherFavorito() {
    const n = partida.tributosVivos.length, l = partida.atores.filter((c) => c.vivo && rival(c) && !c.aliado && (c.abates || 0) >= 2).sort((a, b) => b.abates - a.abates); if (n > 13 || n < 3 || !l.length || jogo.tempo < (partida.anuncio || 0)) return; partida.anuncio = jogo.tempo + 12;
    favorito = l[0]; favorito.favorito = true; favorito.ganhou = 0; faltaFav = 25; jogo.ui.legenda(`O público escolheu um favorito: ${favorito.nome}, do distrito ${favorito.distrito}, com ${favorito.abates} vitórias. A partir de agora, os patrocinadores vão ajudar.`, 7); jogo.audio.tocar('multidao', { vol: .6 }); eventos.emitir('favorito', { quem: favorito });
  }
  /** O rival usa na hora o que ganhou. */
  function receber(c, id) {
    const ia = c.ia; if (id === 'colete') c.armadura = Math.max(c.armadura, item('colete').armadura); else if (item(id).vida) { c.curar(item(id).vida * 1.4); c.efeitos.sangrando = 0; } else if (item(id).tipo === 'arma') { if (!item(id).distancia && ia.pronta(id)) ia.empunhar(id); } else if (id === 'flecha') ia.flechas += 8; (c.itens ||= []).push({ id, n: 1 }); ia.fx?.sinal(c, '🎁', { tipo: 'raiva', texto: item(id).nome, dur: 2.4 });
  }
  function enviarFavorito() {
    const c = favorito, pede = LISTA[c.ganhou % LISTA.length]; let id = c.vida < c.vidaMax * .45 ? 'unguento' : pede === 'colete' && c.armadura ? 'unguento' : pede; if (id === 'arma') { const m = ['espadao', 'machado', 'espada', 'lanca'].filter((x) => c.ia.pronta(x)).sort((a, b) => c.ia.valor(b) - c.ia.valor(a))[0]; id = c.ia.temTiro ? 'flecha' : m && c.ia.valor(m) > c.ia.valor(c.arma) ? m : 'unguento'; }
    const a = chaoLivre(partida, c.pos, 4, 9), m = objeto('lanterna', { cor: distrito(c.distrito).cores[0] }), g = { id, n: id === 'flecha' ? 8 : 1, motivo: 'mimo', para: c, pos: { x: a.x, y: a.y + 30, z: a.z }, chao: a.y, malha: m, t: 0, pousou: false, disputa: 0 }; m.position.copy(g.pos); m.scale.setScalar(1.25); cena.add(m); caindo.push(g); c.ganhou++;
    if (d2(c.pos, j().pos) < 90) jogo.ui.aviso(`Um presente está descendo para ${c.nome}. Dá para pegar antes`, '', 5); g.ponto = partida.interacoes.add({ pos: g.pos, raio: 2.1, quando: () => g.pos.y - j().pos.y < 2.6 && !partida.ocupado, texto: () => `Pegar o presente de ${c.nome}`, acao: () => abrir(g) });
  }
  function cuidarDoFavorito(dt) {
    if (favorito && (!favorito.vivo || favorito.aliado)) { favorito.favorito = false; if (!favorito.vivo && favorito.ultimoAtacante === j()) jogo.ui.aviso('Você derrotou o favorito do público', 'bom', 5); favorito = null; tFav = -30; }
    if ((tFav += dt) < 1) return; const s = tFav; tFav = 0; if (!favorito) return escolherFavorito(); const c = favorito; if (d2(c.pos, j().pos) < 34 && !c.distante && !c.daCoroa && Math.floor(vivo) % 5 === 0 && c.ia.estado !== 'emboscar') c.ia.fx.sinal(c, '🌟', { tipo: 'raiva', texto: 'Favorito do público', dur: 1.5 });
    if ((faltaFav -= s) <= 0 && !caindo.some((g) => g.para) && c.ganhou < 5) { faltaFav = 95; enviarFavorito(); }
    const g = caindo.find((x) => x.para === c); if (g?.pousou && ['patrulhar', 'procurar', 'investigar', 'descansar'].includes(c.ia.estado)) c.ia.muda('investigar', { destino: { x: g.pos.x, z: g.pos.z } });
  }
  function tirar(g) { partida.interacoes.remover(g.ponto); sumir(g.malha); caindo.splice(caindo.indexOf(g), 1); }
  function abrir(g) { if (!caindo.includes(g)) return; tirar(g); partida.modulos.inventario?.dar(g.id, g.n, { q: .4 + op.pop * .006 }); eventos.emitir('coletou', { id: g.id, n: g.n }); jogo.audio.tocar('sucesso'); const b = jogo.ui.el('div', { class: 'folha vd-bilhete' }); const geral = r.de(BILHETES.mimo), t = g.para ? `Esse era para ${g.para.nome}. Muito esperto!` : BILHETES[g.motivo] && g.motivo !== 'mimo' ? r.de(BILHETES[g.motivo]) : falar(jogo, 'mentor.presente', { nome: mentor.nome, jogador: est.tributo?.nome || '', distrito: est.tributo?.distrito || '' }, geral); b.innerHTML = `<b></b><span></span>`; b.firstChild.textContent = `${item(g.id).icone} ${item(g.id).nome}${g.n > 1 ? ` ×${g.n}` : ''}`; b.lastChild.textContent = `${mentor.nome}: “${t}”`; jogo.esperar(6).then(() => b.remove()); }
  return { get favorito() { return favorito; }, get popularidade() { return op.pop; }, set popularidade(v) { op.pop = v; }, nivel: () => nivelDaOpiniao(op.pop), agir, falta, enviar, caindo,
    /** Nome antigo de `agir`: só vale id da lista; número solto não muda mais nada. */
    ganhar: (id) => (ACOES[id] ? agir(id) : null),
    atualizar(dt) {
      if (!j() || partida.fase !== 'jogo') return; vivo += dt; const h = horas(); if (h > h0) op.esquecer((h - h0) / 24); h0 = h; if (partida.terminada || !j().vivo) return void (luz.intensity = 0); vigiar();
      // no máximo 1 presente a cada 24 h de jogo para quem o público gosta, 2 para quem ele adora, e só se faltar algo de verdade
      const n = nivelDaOpiniao(op.pop).presentes; cuidarDoFavorito(dt); if (n && !caindo.some((x) => !x.para) && h >= proximo && h - ultimo >= 24 / n && (tOlhar -= dt) <= 0) { tOlhar = 3; const f = falta(); if (f.urgencia >= .45 && enviar(f.id, f.motivo)) ultimo = h; }
      let l = null; for (const g of [...caindo]) { g.t += dt; if (!g.pousou) { const vel = g.pos.y - g.chao > 12 ? 4.4 : 1.7; g.pos.y -= vel * dt; g.malha.position.set(g.pos.x + Math.sin(g.t * 1.3) * .5, g.pos.y, g.pos.z + Math.cos(g.t * 1.1) * .4); g.malha.rotation.y += dt * .5; if (g.pos.y <= g.chao) { g.pos.y = g.chao; g.pousou = true; g.malha.position.set(g.pos.x, g.chao, g.pos.z); jogo.audio.tocar('sino', { vol: .5, dist: d2(g.pos, j().pos) }); partida.barulho(g.pos, 55, null); } }
        else { const o = partida.perto(g.pos, 2.2, (c) => !c.ehJogador && !c.ehCriatura && !c.aliado)[0]; g.disputa = o ? g.disputa + dt : 0; if (o && g.disputa > 1.6) { tirar(g); receber(o, g.id); if (!g.para) { jogo.ui.aviso(`${o.nome} pegou o seu presente`, 'ruim'); jogo.audio.tocar('erro'); } continue; } if (g.para?.distante && g.t > 26 && g.para.vivo) { tirar(g); receber(g.para, g.id); continue; } if (g.t > 150) { tirar(g); continue; } }
        if (!l || d2(g.pos, j().pos) < d2(l.pos, j().pos)) l = g; }
      if (l) { luz.position.set(l.malha.position.x, l.malha.position.y + 1, l.malha.position.z); luz.intensity = partida.noite ? 30 : 10; } else luz.intensity = 0;
    }, sair() { luz.removeFromParent(); [...caindo].forEach(tirar); } };
}
