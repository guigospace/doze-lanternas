// presentes.js — o público gosta, o mentor compra, a lanterna-balão desce. Pousou, é de quem chegar primeiro.
import * as THREE from 'three';
import { distrito } from '../../dados/distritos.js';
import { item } from '../../dados/itens.js';
import { limitar } from '../../core/util.js';
import { objeto } from '../vida/objetos.js';
import { d2, chaoLivre, sumir } from '../vida/comum.js';
const BILHETES = { vida: ['Use isto para se curar. E descanse um pouco.', 'Vi que você se machucou. Cuide disso logo.'], veneno: ['É antídoto. Tome logo, o veneno não passa sem ele.'], sede: ['É água limpa. Beba antes que a sede piore.', 'Você precisa beber água. Tome.'], fome: ['Coma alguma coisa, você está sem forças.', 'Um patrocinador mandou comida. Aproveite.'], calor: ['Isto é para o frio. Use agora.', 'Está muito frio aí. Você precisa se aquecer.'], arma: ['Consegui isto para você se defender.', 'Agora você tem como lutar. Tome cuidado.'], dormir: ['Monte o abrigo e durma um pouco. Você precisa.'], mimo: ['O público está gostando de você. Continue assim.', 'Um patrocinador mandou isto. Você está indo bem.'] };
export async function instalar(partida) {
  const { jogo, mundo, eventos, cena } = partida, est = jogo.estado, car = partida.entrevista?.carisma ?? 0, mentor = distrito(est.tributo?.distrito || 1).mentor, caindo = [], j = () => partida.jogador, r = partida.r;
  let pop = 18 + 30 * car, espera = 55 - car * 15, vivo = 0, tOlhar = 0; const luz = new THREE.PointLight(0xffb050, 0, 16, 1.5); cena.add(luz);
  const ganhar = (q, motivo) => { pop = limitar(pop + q * (q > 0 ? 1 + car * .6 : 1), 0, 100); if (q >= 5 && motivo) eventos.emitir('popularidade', { q, motivo }); };
  /** O que mais falta agora: { id, motivo, urgencia } */
  function falta() {
    const p = j(), S = partida.modulos.sobrevivencia || {}, inv = partida.modulos.inventario, tem = (...l) => l.some((x) => inv?.contar(x)), l = [], rico = pop > 62; const v = p.vida / p.vidaMax;
    if (v < .55 && !tem('unguento', 'atadura')) l.push([(1 - v) * 1.4, rico || v < .3 ? 'unguento' : 'atadura', 'vida']); if (p.efeitos.veneno > 6 && !tem('antidoto')) l.push([1.1, 'antidoto', 'veneno']);
    if (S.sede < 50 && !tem('cantilLimpo', 'cantilSujo')) l.push([1.25 - S.sede / 100, 'cantilLimpo', 'sede']); if (S.fome < 45) l.push([1.05 - S.fome / 100, rico ? 'ensopado' : 'racao', 'fome']); if (S.calor < 48) l.push([1.2 - S.calor / 100, tem('capa', 'colete') || inv?.roupa ? 'tochaMao' : 'capa', 'calor']);
    if (!inv?.arma) { const h = p.hab, m = ['laminas', 'hastes', 'pontaria', 'forca'].sort((a, b) => (h[b] || 1) - (h[a] || 1))[0]; l.push([.62, { laminas: rico ? 'espada' : 'faca', hastes: 'lanca', pontaria: 'arco', forca: rico ? 'machado' : 'bastao' }[m], 'arma']); } else if (['arco', 'besta'].includes(inv.arma) && inv.contar('flecha') < 3) l.push([.7, 'flecha', 'arma']);
    if (partida.noite && !tem('abrigo') && !S.abrigos?.length && rico) l.push([.5, 'abrigo', 'dormir']); l.push([.3, rico ? 'unguento' : 'fruta', 'mimo']); l.sort((a, b) => b[0] - a[0]); return { urgencia: l[0][0], id: l[0][1], motivo: l[0][2] };
  }
  /** Solta uma lanterna-balão perto do jogador. */
  function enviar(id, motivo = 'mimo') {
    if (!item(id) || !j()?.vivo) return null; const a = chaoLivre(partida, j().pos, 9, 17), m = objeto('lanterna', { cor: distrito(est.tributo.distrito).cores[0] }), g = { id, n: { flecha: 8, atadura: 2, fruta: 3 }[id] || 1, motivo, pos: { x: a.x, y: a.y + 40, z: a.z }, chao: a.y, malha: m, t: 0, pousou: false, disputa: 0 }; m.position.copy(g.pos); m.scale.setScalar(1.25); cena.add(m); caindo.push(g); est.estatisticas.presentes++;
    jogo.audio.tocar('presente'); jogo.ui.aviso('Um patrocinador mandou um presente! Procure a lanterna descendo', 'bom'); eventos.emitir('presente', { id, motivo, pos: g.pos });
    g.ponto = partida.interacoes.add({ pos: g.pos, raio: 2.1, quando: () => g.pos.y - j().pos.y < 2.6 && !partida.ocupado, texto: () => (g.pousou ? 'Abrir o presente' : 'Pegar o presente no ar'), acao: () => abrir(g) }); return g;
  }
  function tirar(g) { partida.interacoes.remover(g.ponto); sumir(g.malha); caindo.splice(caindo.indexOf(g), 1); }
  function abrir(g) { if (!caindo.includes(g)) return; const ar = !g.pousou; tirar(g); partida.modulos.inventario?.dar(g.id, g.n, { q: .8 }); eventos.emitir('coletou', { id: g.id, n: g.n }); jogo.audio.tocar('sucesso'); if (ar) { ganhar(6, 'Pegou no ar'); jogo.ui.aviso('Você pegou no ar e o público adorou', 'bom'); } const b = jogo.ui.el('div', { class: 'folha vd-bilhete' }); const t = r.de(BILHETES[g.motivo] || BILHETES.mimo); b.innerHTML = `<b></b><span></span>`; b.firstChild.textContent = `${item(g.id).icone} ${item(g.id).nome}${g.n > 1 ? ` ×${g.n}` : ''}`; b.lastChild.textContent = `${mentor.nome}: “${t}”`; jogo.esperar(6).then(() => b.remove()); }
  const F = [['dano', ({ alvo, origem, q }) => { if (origem?.continuo) return; if (origem?.quem === j() && alvo !== j()) ganhar(Math.min(3, q * .09)); }], ['morte', ({ quem, por }) => { if (por === j() && !quem.ehJogador) ganhar(quem.ehCriatura ? 4 : 13, 'Venceu um duelo'); if (quem.aliado) ganhar(4, 'Luto'); }], ['esquivou', ({ alvo }) => { if (alvo === j()) ganhar(3.5, null); }], ['alianca', ({ fim }) => ganhar(fim ? -4 : 9, 'Uma aliança')], ['poupou', () => ganhar(11, 'Poupou um rival')], ['fabricou', ({ qualidade }) => { if (qualidade > .85) ganhar(2.5); }], ['perigo', (g) => { if (g.fase === 'fim' && j()?.vivo && g.pos && d2(g.pos, j().pos) < (g.raio || 20) + 14) ganhar(8, 'Escapou dos Arquitetos'); }], ['amanheceu', () => ganhar(7, 'Mais um dia')], ['armadilha', ({ dono }) => { if (dono === j()) ganhar(6, 'Armadilha certeira'); }]]; F.forEach(([n, f]) => eventos.em(n, f));
  return { get popularidade() { return pop; }, set popularidade(v) { pop = limitar(v, 0, 100); }, ganhar, falta, enviar, caindo,
    atualizar(dt) {
      if (!j() || partida.fase !== 'jogo') return; vivo += dt; espera -= dt; pop = Math.max(0, pop - dt * .02);
      if (espera <= 0 && !caindo.length && !partida.terminada && (tOlhar -= dt) <= 0) { tOlhar = 3; const f = falta(), custo = f.motivo === 'mimo' ? 55 : 24 + (1 - Math.min(1, f.urgencia)) * 26; if (pop >= custo) { enviar(f.id, f.motivo); pop -= custo * .62; espera = 72 - car * 32; } }
      let l = null; for (const g of [...caindo]) { g.t += dt; if (!g.pousou) { const vel = g.pos.y - g.chao > 12 ? 4.4 : 1.7; g.pos.y -= vel * dt; g.malha.position.set(g.pos.x + Math.sin(g.t * 1.3) * .5, g.pos.y, g.pos.z + Math.cos(g.t * 1.1) * .4); g.malha.rotation.y += dt * .5; if (g.pos.y <= g.chao) { g.pos.y = g.chao; g.pousou = true; g.malha.position.set(g.pos.x, g.chao, g.pos.z); jogo.audio.tocar('sino', { vol: .5, dist: d2(g.pos, j().pos) }); partida.barulho(g.pos, 55, null); } }
        else { const o = partida.perto(g.pos, 2.2, (c) => !c.ehJogador && !c.ehCriatura && !c.aliado)[0]; g.disputa = o ? g.disputa + dt : 0; if (o && g.disputa > 1.6) { tirar(g); (o.itens ||= []).push({ id: g.id, n: g.n }); jogo.ui.aviso(`${o.nome} pegou o seu presente`, 'ruim'); jogo.audio.tocar('erro'); continue; } if (g.t > 150) { tirar(g); continue; } }
        if (!l || d2(g.pos, j().pos) < d2(l.pos, j().pos)) l = g; }
      if (l) { luz.position.set(l.malha.position.x, l.malha.position.y + 1, l.malha.position.z); luz.intensity = partida.noite ? 30 : 10; } else luz.intensity = 0;
    }, sair() { luz.removeFromParent(); [...caindo].forEach(tirar); } };
}
