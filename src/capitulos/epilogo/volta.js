// volta.js — a chegada: a vila em festa, o prefeito e, se for o caso, a família que vaia. rodar() devolve true se o jogador vai visitar a família.
import * as THREE from 'three';
import { Ator } from '../../core/ator.js';
import { Jogador, Interacoes } from '../../core/jogador.js';
import { genero } from '../../core/estado.js';
import { sorteador } from '../../core/util.js';
import { Morador, Bicho } from '../distrito/gente.js';
import { montar } from './lugar.js';
import { falar } from '../../dados/falas.js';
import { familia, GUARDA, PREFEITO, lanternaDeMao } from './gente.js';

/** Criança fala do farol e do cartaz; adulto cuida de quem voltou e, uma vez ou outra, lembra quem não voltou. Se o jogador matou o parceiro, metade da vila mantém distância. */
function dizer(jogo, nome, i, parceiro, matou) {
  let n = i; if (/menin|crian|garot|guri|moleq|aprendiz/i.test(nome)) return () => falar(jogo, 'epilogo.crianca');
  return () => { const v = n++; return falar(jogo, matou && i % 2 === 0 ? 'epilogo.morador.matou' : !matou && v % 3 === 2 ? 'epilogo.morador.luto' : 'epilogo.morador', { parceiro }); };
}
export async function volta(ctx) {
  const { jogo, d, t, P, dest, corte, fora } = ctx, I = genero(t, 'Iluminado', 'Iluminada'), L = await montar(jogo, d, { aceso: true, tipo: 'festa', linha: `${I} de Meridara` }), { def, cena, mundo, pr, W } = L, r = sorteador('festa' + d.id), atores = [];
  const matou = dest.tipo === 'matou', fam = familia(d, P), o = genero(P, 'o', 'a');
  const por = (cfg, x, z, rot, op = {}) => { const [X, , Z] = W(x, 0, z), a = new Ator(cfg, { mundo, cena, x: X, z: Z, rot: pr.rot + rot, lod: true, ...op }); a.pos.y = op.y ?? L.chao(x, z); atores.push(a); return a; };
  const prefeito = por(PREFEITO(d), -.6, .3, 0, { y: pr.y + .9 });
  // multidão nas laterais e no fundo, com corredor no meio uma roda vazia onde a família fica e outra em volta do retrato
  const pts = []; for (let i = 0; i < 90; i++) { const s = i % 2 ? 1 : -1, x = s * r.entre(1.9, 6), z = r.entre(4.2, 11); const [X, , Z] = W(x, 0, z); if (Math.hypot(x - 2.6, z - 6.2) < 1.9 || (L.luto && Math.hypot(X - L.luto.x, Z - L.luto.z) < ((X - L.luto.x) * Math.sin(L.luto.rot) + (Z - L.luto.z) * Math.cos(L.luto.rot) > -.2 ? 3.9 : 1.7))) continue; pts.push([x, z, Math.PI + s * .15]); } L.multidao(pts);
  const criancas = [], moradores = def.moradores.map((f, i) => { const m = new Morador(jogo, d, { ...f, exp: matou ? 'neutral' : 'happy', dizer: dizer(jogo, f.nome, i, P.nome, matou) }, { mundo, cena, i }); if (f.faz !== 'anda') m.col = mundo.circulo(m.pos.x, m.pos.z, .26, { base: m.pos.y - 1, topo: m.pos.y + 1.7 }); return m; });
  const bichos = (def.bichos ?? []).map((f, i) => new Bicho(f, { mundo, cena, i })), jogador = new Jogador(jogo, { mundo, cena, ...def.nascer }), inter = new Interacoes(jogo); corte.jogador = jogador; jogador.controle = false; jogador.semCamera = true;
  // duas crianças correm atrás do jogador
  for (const s of [-1, 1]) { const a = new Ator({ ...fam.cacula, ...PREFEITO(d), height: 'short', width: 'narrow', hair: s < 0 ? 'twinBraids' : 'bowlCut', hairColor: s < 0 ? '5A3A22' : 'B5482A', skin: s < 0 ? 'C98E6B' : '8D5A3E', breasts: false, top: 'shirt', topColor1: d.cores[s < 0 ? 0 : 1], bottom: 'patchedPants', shoes: 'boots', accessories: [] }, { mundo, cena, x: def.nascer.x + s * 1.3, z: def.nascer.z + .8, rot: def.nascer.rot, lod: true }); a.lado = s; atores.push(a); criancas.push(a); }
  const lan = lanternaDeMao(); let fim, fase = 'abertura', temLanterna = false, livre = false; const promessa = new Promise((ok) => { fim = ok; });
  const luto = L.luto ?? new THREE.Vector3(...W(-4.6, 0, 6)); if (!matou) { lan.position.copy(luto).add(new THREE.Vector3(Math.sin(luto.rot || 0) * .45, .02, Math.cos(luto.rot || 0) * .45)); cena.add(lan); }
  // quem não matou o parceiro encontra o avô dele ao lado do retrato
  const avo = matou ? null : new Ator(fam.avo, { mundo, cena, lod: true }), nomeAvo = `Avô de ${P.nome}`; if (avo) { const g = luto.rot || 0, s = Math.sin(g), k = Math.cos(g); avo.pos.set(luto.x + s * .55 + k * 1.05, 0, luto.z + k * .55 - s * 1.05); avo.pos.y = mundo.chaoEm(avo.pos.x, avo.pos.z, luto.y + 1); avo.rot = g + .35; avo.congelado = true; avo.p.setExpression?.('sad'); atores.push(avo); }
  const seta = new THREE.Mesh(new THREE.OctahedronGeometry(.17), new THREE.MeshBasicMaterial({ color: 0xffd36a, fog: false })); seta.visible = false; cena.add(seta); const apontar = (p) => { seta.visible = !!p; if (p) seta.userData.p = p; };
  const saida = new THREE.Vector3(def.nascer.x, mundo.alturaEm(def.nascer.x, def.nascer.z), def.nascer.z), frente = new THREE.Vector3(...W(0, 0, 3)); frente.y = L.chao(0, 3);
  inter.add({ pos: frente, raio: 2.6, texto: 'Falar com o prefeito', quando: () => fase === 'livre', acao: () => { cerimonia(); } });
  for (const m of moradores) inter.add({ pos: m.pos, raio: 1.9, texto: `Falar com ${m.f.nome}`, quando: () => livre, acao: () => m.conversar(jogador) });
  if (!matou) inter.add({ pos: lan.position, raio: 1.7, texto: `Pegar a lanterna de ${P.nome}`, segurar: 1, quando: () => fase === 'lanterna' && !temLanterna, acao: async () => {
    temLanterna = true; jogo.audio.tocar('coletar'); lan.removeFromParent(); const mao = jogador.ator.grupo.getObjectByName('AntebracoD') ?? jogador.ator.grupo; mao.add(lan); lan.position.set(0, mao === jogador.ator.grupo ? .8 : -.62, .05); lan.scale.setScalar(.85); fase = 'visita'; apontar(saida); jogo.ui.objetivo(`Leve a lanterna até a família de ${P.nome}`, 'A saída da vila fica onde você chegou');
  } });
  if (avo) inter.add({ pos: avo.pos, raio: 2.1, texto: `Falar com o avô de ${P.nome}`, quando: () => ['parente', 'lanterna'].includes(fase) && !temLanterna && livre, acao: () => { fase === 'parente' ? conversaDoAvo() : jogo.ui.dialogo(nomeAvo, 'A lanterna está ali, ao pé do retrato. Leva para casa, por favor.', { ator: avo }); } });
  inter.add({ pos: saida, raio: 2.2, texto: () => (temLanterna ? `Ir até a casa da família de ${P.nome}` : 'Ir embora da festa'), quando: () => ['parente', 'lanterna', 'visita'].includes(fase), acao: async () => {
    if (temLanterna) return fim(true); const v = await jogo.ui.dialogo('Ir embora da festa', `A lanterna de ${P.nome} ainda está na praça.`, { escolhas: [{ texto: 'Voltar para buscar a lanterna', valor: 0 }, { texto: 'Ir embora sem visitar a família', valor: 1 }] }); if (v) fim(false);
  } });

  /** O avô lamenta e pede que o jogador leve a lanterna para casa. */
  async function conversaDoAvo() {
    livre = false; apontar(null); jogo.ui.objetivo(null); const j = jogador.ator, ele = genero(P, 'ele', 'ela'), dele = genero(P, 'dele', 'dela'), neto = genero(P, 'meu neto', 'minha neta'), g = luto.rot || 0, s = Math.sin(g), k = Math.cos(g), L2 = (x, z) => [luto.x + k * x + s * z, luto.z - s * x + k * z];
    corte.comecar(); { const [x, z] = L2(.55, 1.95); j.pos.set(x, mundo.chaoEm(x, z, luto.y + 1), z); j.vel.set(0, 0, 0); j.olharPara(avo.pos); avo.olharPara(j.pos); } const cam = (x, y, z, ax, ay, az) => { const [X, Z] = L2(x, z), [AX, AZ] = L2(ax, az); return { pos: [X, luto.y + y, Z], alvo: [AX, luto.y + ay, AZ] }; };
    // cartazes, casas e gente mudam de lugar em cada distrito: fica com os dois ângulos mais livres
    const olho = new THREE.PerspectiveCamera(58, 16 / 9, .1, 40), raio = new THREE.Raycaster(), alvo = new THREE.Vector3(), tapado = (x, y, z) => { const q = cam(x, y, z, .75, 1.1, .9); olho.position.set(...q.pos); olho.lookAt(alvo.set(...q.alvo)); olho.updateMatrixWorld(true); let n = 0;
      for (const a of [avo, j]) { alvo.set(a.pos.x, a.pos.y + 1.15, a.pos.z); const d = alvo.distanceTo(olho.position); raio.set(olho.position, alvo.sub(olho.position).normalize()); raio.camera = olho; raio.far = d - .5; if (raio.intersectObject(cena, true).length) n += 4; }
      raio.far = 1.5; for (const u of [-.9, -.45, 0, .45, .9]) for (const v2 of [-.3, .2, .7]) { raio.setFromCamera({ x: u, y: v2 }, olho); if (raio.intersectObject(cena, true).length) n++; } return n; };
    const sai = [...moradores, ...bichos, ...criancas].filter((q) => q.pos && Math.hypot(q.pos.x - luto.x, q.pos.z - luto.z) < 3.9).map((q) => (q.grupo ?? q.ator?.grupo)).filter((q) => q?.visible); for (const q of sai) q.visible = false;   /* quem passava por perto dá espaço */
    cena.updateMatrixWorld(true); const [A, B] = [[-1.5, 1.75, 3.1], [1.9, 1.55, 2.6], [-1.2, 1.7, 2.3], [.3, 1.9, 3.3], [2.7, 1.6, 1.3], [-1.6, 1.7, 1.4], [.9, 2.3, 3]].map((p, i) => ({ p, n: tapado(...p) + i * .1 })).sort((a, b) => a.n - b.n).map((x) => x.p), perto = ([x, y, z]) => cam(x + (.75 - x) * .12, y - .04, z + (.9 - z) * .12, .75, 1.12, .9);
    corte.camera(cam(...A, .75, 1.1, .9), perto(A), 9); avo.p.setExpression?.('sad'); jogo.audio.musica('luto');
    await corte.falar(nomeAvo, dest.houveAlianca ? [`Você é ${t.nome}. Eu vi vocês dois juntos na televisão, todas as noites.`, `Enquanto ${ele} estava com você, eu conseguia dormir. Obrigado por isso.`] : [`Você é ${t.nome}, não é? Eu sou o avô de ${P.nome}.`, 'Eu não vim cobrar nada. Eu sei que não foi você.'], { ator: avo }); if (fora()) return;
    corte.camera(cam(...B, .75, 1.1, .9), perto(B), 12);
    await corte.falar(nomeAvo, [`Fui eu que ensinei ${neto} a acender lanterna. Era para ${ele} acender a minha um dia, e não o contrário.`, `Eu queria ter ido no lugar ${dele}. Penso nisso toda noite.`], { ator: avo, expressao: 'sad' }); if (fora()) return;
    const v = await corte.falar(nomeAvo, `A lanterna ${dele} está aqui desde que tudo acabou. Eu não tenho força para carregar. Você leva para casa, para a mãe ${dele}?`, { ator: avo, escolhas: [{ texto: 'Eu levo.', valor: 'levo' }, { texto: `Eu sinto muito por ${P.nome}.`, valor: 'sinto' }, { texto: 'Não sei se eu consigo olhar para ela.', valor: 'medo' }] }); if (fora()) return;
    avo.tocar('PickUp'); await corte.falar(nomeAvo, { levo: 'Obrigado. É só seguir o caminho por onde você chegou. A casa é a que está com a luz da frente acesa.', sinto: 'Eu sei. Dá para ver no seu rosto. Leva a lanterna, por favor. Ela vai gostar de ouvir isso de você.', medo: 'Ela também tem medo de ver você. Vai assim mesmo. Nenhum dos dois devia passar por isso sem companhia.' }[v] ?? 'Obrigado.', { ator: avo }); if (fora()) return;
    for (const q of sai) q.visible = true; ctx.e.pedidoDoAvo = v; corte.pulou = false; corte.acabar(); jogador.cam.giro = Math.atan2(lan.position.x - j.pos.x, lan.position.z - j.pos.z); fase = 'lanterna'; livre = true; apontar(lan.position); jogo.ui.objetivo(`Pegue a lanterna de ${P.nome}`, 'Ela está ao pé do retrato');
  }
  async function cerimonia() {
    fase = 'cerimonia'; livre = false; apontar(null); jogo.ui.objetivo(null); await jogo.ui.cortina(true, .4); if (fora()) return; corte.comecar(); const j = jogador.ator, [X, , Z] = W(.9, 0, .3); j.pos.set(X, pr.y + .9, Z); j.vel.set(0, 0, 0); j.rot = pr.rot; for (const a of criancas) { const [x, , z] = W(a.lado * 1.4, 0, 3); a.pos.set(x, L.chao(a.lado * 1.4, 3), z); a.rot = pr.rot + Math.PI; a.paradinha = true; }
    let mae, cacula; if (matou) { mae = por(fam.mae, 2.4, 6, Math.PI); cacula = por(fam.cacula, 3.2, 6.4, Math.PI); }
    jogo.camera.position.set(...W(4.6, 4.6, 12)); jogo.ui.cortina(false, .5); jogo.audio.tocar('multidao'); L.gente.animo = 1;
    await corte.camera({ pos: W(4.4, 4.8, 12.5), alvo: W(0, 3.4, 0) }, { pos: W(1.9, 2.5, 5.4), alvo: W(.1, 2.05, 0) }, 5); L.gente.animo = .25;
    await corte.falar('Prefeito', [`Abram espaço, abram espaço! Povo de ${d.nome}, ${t.nome} voltou para casa!`, 'Eu tinha onze anos na última vez que alguém daqui voltou. Achei que não fosse ver isso de novo.'], { ator: prefeito, expressao: 'happy' }); if (fora()) return;
    prefeito.rot = pr.rot + .9; j.rot = pr.rot - .5; prefeito.tocar('PickUp');
    if (!matou) {
      await corte.falar('Prefeito', `Em nome do distrito, receba a medalha de ${I} e a chave da sua casa nova. O farol fica aceso o ano inteiro por sua causa.`, { ator: prefeito, expressao: 'happy' }); if (fora()) return;
      jogo.audio.tocar('sucesso'); jogo.audio.tocar('multidao'); L.gente.animo = 1; await corte.camera({ pos: W(2.6, 2.3, 4.4), alvo: W(.2, 2.1, 0) }, { pos: W(3.4, 2.2, 6.6), alvo: W(0, 6, -4) }, 3.6); L.gente.animo = .45; if (fora()) return;
      corte.pulou = false; corte.acabar(); const [x, , z] = W(0, 0, 3.4); j.pos.set(x, L.chao(0, 3.4), z); j.rot = pr.rot; jogador.cam.giro = Math.atan2(luto.x - x, luto.z - z); for (const a of criancas) a.paradinha = false; fase = 'parente'; livre = true; apontar(avo.pos);
      jogo.ui.objetivo(`Fale com o avô de ${P.nome}`, 'Ele está ao lado do retrato, num canto da praça'); return;
    }
    // a família interrompe
    const conv = corte.falar('Prefeito', `Em nome do distrito, receba a medalha de ${I} e a…`, { ator: prefeito }); await conv; if (fora()) return;
    corte.pulou = false; L.gente.animo = 0; jogo.audio.musica('tensao'); mae.p.setExpression?.('angry'); cacula.p.setExpression?.('angry'); const lado = jogo.camera.position; corte.camera({ pos: W(1.3, 2.4, 2.4), alvo: W(2.7, 1.2, 6.2) }, { pos: W(1.9, 1.8, 3.6), alvo: W(2.75, 1.15, 6.2) }, 5); mae.tocar('Attack', { vel: .7 });
    await corte.falar('Mãe', ['Tira esse sorriso da cara! A gente viu! O país inteiro viu!', ...(dest.houveAlianca ? [`${genero(P, 'Ele', 'Ela')} confiou em você!`] : [])], { ator: mae }); if (fora()) return; await corte.falar('Caçula', 'Vocês brincavam nesta praça!', { ator: cacula }); if (fora()) return;
    const g1 = por(GUARDA(d, 1), .9, 9, Math.PI), g2 = por(GUARDA(d, 2), 4.6, 8.6, Math.PI); for (const g of [g1, g2]) g.congelado = true; g1.irAte(W(1.6, 0, 6.6)[0], W(1.6, 0, 6.6)[2], 2.4); g2.irAte(W(4, 0, 6.7)[0], W(4, 0, 6.7)[2], 2.4);
    corte.camera({ pos: W(-1.6, 2.3, 4.2), alvo: W(-.5, 2.05, .2) }, { pos: W(-1.3, 2.25, 3.4), alvo: W(-.5, 2.05, .2) }, 4); prefeito.rot = pr.rot; await corte.falar('Prefeito', 'Guardas, por favor. Hoje é dia de festa.', { ator: prefeito }); if (fora()) return;
    corte.camera({ pos: W(1.6, 1.9, 3.4), alvo: W(2.8, 1.2, 6.3) }, { pos: W(1.9, 1.8, 3.9), alvo: W(2.8, 1.2, 6.3) }, 8);
    const v = await corte.falar('Mãe', `Fala o nome ${genero(P, 'dele', 'dela')}! Pelo menos fala o nome ${genero(P, 'do meu filho', 'da minha filha')}!`, { ator: mae, escolhas: [{ texto: `Dizer o nome de ${P.nome}`, valor: 'nome' }, { texto: 'Pedir que soltem os dois', valor: 'soltar' }, { texto: 'Ficar em silêncio', valor: 'silencio' }] }); if (fora()) return;
    ctx.e.reacaoFamilia = v; corte.pulou = false; if (v !== 'silencio') { corte.camera({ pos: W(2, 2.3, 2.7), alvo: W(.9, 2.1, .3) }, { pos: W(1.8, 2.25, 2.3), alvo: W(.9, 2.1, .3) }, 4); j.rot = pr.rot + .3; await corte.falar(t.nome, v === 'nome' ? `${P.nomeCompleto}. O nome era ${P.nomeCompleto}.` : 'Soltem os dois. Eles têm razão.', { ator: j, expressao: 'sad' }); if (fora()) return; if (v === 'nome') { mae.p.setExpression?.('sad'); } else await corte.falar('Prefeito', 'Não ligue para isso. Podem levar.', { ator: prefeito }); if (fora()) return; }
    for (const [a, x] of [[g1, 1.6], [mae, 2.4], [cacula, 3.2], [g2, 4]]) { a.congelado = true; a.soltar(); a.irAte(W(x + .6, 0, 13)[0], W(x + .6, 0, 13)[2], 1.25); } jogo.audio.musica('luto');
    await corte.camera({ pos: W(.2, 3, 1.4), alvo: W(2.9, 1.1, 7) }, { pos: W(.4, 3.3, .8), alvo: W(3.4, .9, 12) }, 5.4); if (fora()) return; L.gente.animo = .7; jogo.audio.tocar('multidao'); await corte.legenda('A família é levada embora. A festa continua até de madrugada.', 4); corte.pulou = false; corte.acabar(); fim(false);
  }
  return {
    cena, get livre() { return livre; }, L, inter, jogador, get fase() { return fase; }, cerimonia, conversaDoAvo, atores,
    async rodar() {
      jogo.entrada.bloquear('cena', true); jogo.audio.musica('vitoria'); const p = jogador.pos, f = def.nascer.rot, s = Math.sin(f), c = Math.cos(f), T = L.topo; jogo.camera.position.set(p.x, p.y + 4, p.z);
      await jogo.ui.capitulo('Epílogo', 'A volta para casa', `Pela primeira vez em muitos anos, o farol de ${d.nome} está aceso.`, 4.5); if (fora()) return false; jogo.ui.faixas(true);
      await jogo.camadaCena({ de: { pos: W(3, 7, 12), alvo: [T.x, T.y - .5, T.z] }, para: { pos: W(4.5, 5, 16), alvo: W(0, 3, 0) }, dur: 5 }); if (fora()) return false; jogo.ui.faixas(false); jogo.entrada.liberar('cena'); jogador.controle = true; jogador.semCamera = false; jogador.cam.pronta = false; jogador.cam.giro = f; fase = 'livre'; livre = true; apontar(frente);
      jogo.ui.objetivo('Vá até o palanque', 'O prefeito está esperando. No caminho, fale com quem quiser'); return promessa;
    },
    atualizar(dt) {
      jogador.atualizar(dt); for (const m of moradores) m.atualizar(dt, jogo.camera, jogador.pos); for (const b of bichos) b.atualizar(dt, jogo.camera);
      for (const a of criancas) if (!a.paradinha) { const g = jogador.ator.rot, x = jogador.pos.x - Math.sin(g) * 1.3 + Math.cos(g) * a.lado * .9, z = jogador.pos.z - Math.cos(g) * 1.3 - Math.sin(g) * a.lado * .9, dx = x - a.pos.x, dz = z - a.pos.z, n = Math.hypot(dx, dz); a.vai = n > (a.vai ? .3 : 1.1); a.mover(dx / (n || 1), dz / (n || 1), a.vai ? Math.min(5.6, 1.6 + n) : 0, dt); } else a.mover(0, 0, 0, dt);
      for (const a of atores) a.atualizar(dt, jogo.camera); if (livre) inter.atualizar(dt, jogador.pos); if (seta.visible) { const q = seta.userData.p; seta.position.set(q.x, q.y + 2.5 + Math.sin(jogo.tempo * 3) * .14, q.z); seta.rotation.y += dt * 2; } L.atualizar(dt, jogador.pos);
    },
    sair() { jogador.dispose(); for (const a of atores) a.dispose(); for (const m of moradores) m.dispose(); for (const b of bichos) b.dispose(); L.sair(); },
  };
}
