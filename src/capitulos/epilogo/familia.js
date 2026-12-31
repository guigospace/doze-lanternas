// familia.js — dezoito anos depois de vencer: um dia de paz em casa, a cerimônia que chama o filho mais velho e a ordem de treiná-lo.
import * as THREE from 'three';
import { iluminar } from '../../core/luz.js';
import { Mundo } from '../../core/mundo.js';
import { Ator } from '../../core/ator.js';
import { Jogador, Interacoes } from '../../core/jogador.js';
import { sorteador } from '../../core/util.js';
import { criarTributo } from '../../dados/tributos.js';
import { ARAUTO, chapeu } from '../distrito/cerimonia.js';
import { Obra } from '../distrito/obra.js';
import { montar, cenario } from './lugar.js';
import { lanternasNoCeu } from './depois.js';
import { lanternaDeMao, segurarE } from './gente.js';
import { parentes, lar, MESA, BANCADA, TOCAS, LUGARES } from './lar.js';
import { horizonte } from './moradia.js';
import { CADEIRA } from '../distrito/pecas.js';

/** (a) O dia: brincar com o mais novo, ajudar o mais velho com a lanterna e comer todo mundo junto. */
export async function familia(ctx) {
  const { jogo, d, t, P, dest, corte, fora } = ctx, F = parentes(ctx), def = await cenario(d), cena = new THREE.Scene(), mundo = new Mundo({ limites: { minX: -8, maxX: 8, minZ: -4, maxZ: 12.2 } }), atores = [], [bx, bz] = BANCADA, [mx, mz] = MESA;
  const luz = iluminar(cena, { ...def.ceu, area: 18 }), ob = new Obra(cena, mundo); lar(ob, d); ob.finalizar(); const longe = horizonte(cena, d, luz); const ar = (['deserto', 'porto', 'cidade'].includes(d.bioma) ? null : def.ar)?.(cena) ?? [];
  const por = (q, x, z, rot) => { const a = new Ator(q.cfg, { mundo: null, cena, x, z, rot, lod: false, escala: q.escala ?? 1 }); a.congelado = true; a.pos.y = 0; atores.push(a); return a; };
  const conj = por(F.conj, mx - .3, mz - 1.75, 0), velho = por(F.velho, bx, bz - .85, 0), novo = por(F.novo, .9, 7.4, 0), jogador = new Jogador(jogo, { mundo, cena, x: 0, z: 10.6, rot: Math.PI, config: F.eu }), j = jogador.ator, inter = new Interacoes(jogo); corte.jogador = jogador; jogador.controle = false; conj.p.setExpression?.('happy'); novo.p.setExpression?.('happy');
  const lan = lanternaDeMao(.034); lan.position.set(bx + .52, .82, bz + .05); cena.add(lan); let livre = false, fase = 'livre', espera = 0, fim; const feito = { novo: false, velho: false }, pronto = new Promise((ok) => { fim = ok; });
  const g = new THREE.OctahedronGeometry(.15), m = new THREE.MeshBasicMaterial({ color: 0xffd36a, fog: false }), setas = [[novo, 'novo'], [velho, 'velho'], [conj, 'mesa']].map(([a, k]) => { const s = new THREE.Mesh(g, m); s.a = a; s.k = k; cena.add(s); return s; });
  const objetivo = () => { if (feito.novo && feito.velho) { fase = 'mesa'; jogo.ui.objetivo('Vá para a mesa', `${F.conj.nome} já serviu a comida`); } else { fase = 'livre'; jogo.ui.objetivo('Passe o dia com a família', [!feito.novo && `${F.novo.nome} quer brincar`, !feito.velho && `${F.velho.nome} está na bancada`].filter(Boolean).join('. ')); } };
  const voltar = () => { corte.pulou = false; corte.acabar(); livre = true; objetivo(); };
  const V = (dono, texto, raio, quando, acao) => inter.add({ pos: dono.pos, raio, texto, quando: () => livre && quando(), acao });
  V(novo, `Brincar com ${F.novo.nome}`, 2, () => fase === 'livre' && !feito.novo, async () => {
    livre = false; novo.olharPara(j.pos); await jogo.ui.dialogo(F.novo.nome, ['Vamos brincar de esconder? Você conta até dez.', 'E não vale olhar!'], { ator: novo, expressao: 'happy' }); if (fora()) return; jogador.controle = false; jogo.ui.objetivo(null);
    await jogo.ui.cortina(true, .4); if (fora()) return; const [x, z, rot, pista] = TOCAS[Math.floor(Math.random() * TOCAS.length)]; novo.soltar(); novo.pos.set(x, 0, z); novo.rot = rot; novo.p.setExpression?.('laughing'); jogo.ui.legenda('Oito... nove... dez!', 2); await jogo.esperar(1.4); if (fora()) return; jogo.ui.cortina(false, .4); jogador.controle = true; fase = 'esconde'; espera = 0; livre = true; jogo.ui.objetivo(`Encontre ${F.novo.nome}`, pista);
  });
  V(novo, 'Achei você!', 1.7, () => fase === 'esconde', async () => {
    livre = false; await jogo.ui.cortina(true, .25); if (fora()) return; corte.comecar(); novo.pos.set(.8, 0, 8); novo.rot = -.8; j.vel.set(0, 0, 0); j.pos.set(-.3, 0, 7.9); j.rot = .95; jogo.camera.position.set(.6, 1.6, 10.9); jogo.camera.lookAt(.25, .6, 8); jogo.ui.cortina(false, .25); corte.camera({ pos: [.6, 1.6, 11], alvo: [.25, .6, 8] }, { pos: [.5, 1.5, 10.5], alvo: [.25, .6, 8] }, 8); novo.tocar('Jump');
    const v = await corte.falar(F.novo.nome, ['Ah, não! Você sempre me acha!', 'Na Vigília você também achava todo mundo?'], { ator: novo, expressao: 'happy', escolhas: [{ texto: 'Lá, quem se escondia era eu.', valor: 'medo' }, { texto: 'Lá não era brincadeira.', valor: 'serio' }, { texto: 'Esquece isso. Quer que eu conte de novo?', valor: 'fuga' }] }); if (fora()) return;
    if (v === 'serio') novo.p.setExpression?.('sad'); await corte.falar(F.novo.nome, { medo: 'Então foi com você que eu aprendi!', serio: 'Eu sei. Você ainda grita de noite, às vezes.', fuga: 'Depois do almoço! Agora eu estou com fome.' }[v], { ator: novo }); if (fora()) return;
    novo.p.setExpression?.('happy'); j.tocar('PickUp'); await corte.esperar(.9); if (fora()) return; feito.novo = true; voltar();
  });
  V(velho, `Ajudar ${F.velho.nome} com a lanterna`, 2.7, () => fase === 'livre' && !feito.velho, async () => {
    livre = false; corte.comecar(); velho.soltar(); velho.pos.set(bx - .15, 0, bz - .85); velho.rot = .55; j.vel.set(0, 0, 0); j.pos.set(bx + 1.3, 0, bz - .35); j.rot = -1.35; corte.camera({ pos: [bx + 1, 1.75, bz + 3.2], alvo: [bx + .45, .8, bz - .4] }, { pos: [bx + .7, 1.7, bz + 2.7], alvo: [bx + .45, .8, bz - .4] }, 12);
    const v = await corte.falar(F.velho.nome, ['Escrevi o meu nome, mas ficou torto.', 'É a minha primeira cerimônia. Todo mundo na vila fala da sua Vigília, menos você.'], { ator: velho, expressao: 'neutral', escolhas: [{ texto: 'Vinte e três pessoas morreram lá. Eu ainda sei todos os nomes.', valor: 'nomes' }, { texto: dest.tipo === 'matou' ? `Eu fiz uma coisa com ${P.nome} que ainda não consigo contar.` : F.homenagem ? `${P.nome} dividiu a comida comigo lá. Por isso você tem esse nome.` : `Eu penso em ${P.nome} toda vez que acendem o farol.`, valor: 'parceiro' }, { texto: 'Hoje não. Deixa eu ver essa letra.', valor: 'calar' }] }); if (fora()) return; ctx.e.conversaFilho = v;
    velho.p.setExpression?.(v === 'calar' ? 'neutral' : 'sad'); await corte.falar(F.velho.nome, { nomes: 'Todos? Você nunca falou nada.', parceiro: dest.tipo === 'matou' ? 'Tudo bem. Quando der, eu escuto.' : 'Você podia ter contado antes.', calar: 'Você sempre faz isso.' }[v], { ator: velho }); if (fora()) return;
    jogo.ui.legenda(null); j.tocar('PickUp', { vel: .5 }); await segurarE(jogo, corte, 'Termine a lanterna', 'Segure <span class="tecla">E</span> até a barra encher', 1.8, (k) => lan.acender(k)); if (fora()) return; jogo.audio.nota(520, 1.4, { onda: 'triangle', vol: .12 }); velho.p.setExpression?.('happy');
    await corte.falar(F.velho.nome, 'Agora dá para ler. Valeu.', { ator: velho }); if (fora()) return; feito.velho = true; voltar();
  });
  V(conj, 'Sentar para comer', 3.5, () => fase === 'mesa', () => { livre = false; almoco().then(fim); });
  async function almoco() {
    await jogo.ui.cortina(true, .4); if (fora()) return; corte.comecar(); j.congelado = true; mundo.limites = null; [conj, velho, j, novo].forEach((a, i) => { const [x, z, rot] = LUGARES[i]; a.pos.set(mx + x, CADEIRA, mz + z); a.rot = rot; a.soltar(); a.tocar('Cadeira', { manter: true, vel: 9 }); }); jogo.camera.position.set(mx + .6, 1.9, mz + 4); jogo.ui.cortina(false, .5); jogo.audio.musica('vila');
    corte.camera({ pos: [mx + .7, 2.3, mz + 4], alvo: [mx, .75, mz - .3] }, { pos: [mx + .2, 2.1, mz + 3.4], alvo: [mx, .75, mz - .3] }, 14); await corte.falar(F.conj.nome, `${F.novo.nome}, deixa um pedaço para os outros.`, { ator: conj, expressao: 'happy' }); if (fora()) return;
    await corte.falar(F.novo.nome, 'Quando eu crescer, também vou ter uma lanterna com o meu nome?', { ator: novo }); if (fora()) return; conj.p.setExpression?.('sad'); j.p.setExpression?.('sad'); await corte.esperar(1.3); await corte.falar(F.conj.nome, 'Come o seu pão.', { ator: conj }); if (fora()) return;
    const c0 = luz.sol.color.clone(), c1 = new THREE.Color(def.tarde.cor), f0 = cena.background.clone(), f1 = new THREE.Color(def.tarde.fundo), i0 = luz.sol.intensity; jogo.audio.tocar('sino', { vol: .7 }); jogo.audio.musica('luto'); jogo.ui.legenda('O sino da praça começa a tocar.');
    await Promise.all([corte.camera({ pos: [mx + .2, 2.1, mz + 3.4], alvo: [mx, .75, mz - .3] }, { pos: [mx - .4, 2.5, mz + 5.6], alvo: [mx - .3, 1.1, mz - .6] }, 4.5), corte.animar(4.5, (k) => { luz.sol.color.lerpColors(c0, c1, k); cena.background.lerpColors(f0, f1, k); cena.fog?.color.copy(cena.background); luz.sol.intensity = i0 * (1 - k * .4); })]); if (fora()) return;
    await corte.falar(F.velho.nome, 'Está na hora.', { ator: velho }); if (fora()) return; await corte.falar(t.nome, 'Ainda dá tempo de terminar de comer.', { ator: j }); if (fora()) return; corte.pulou = false; corte.acabar(); jogador.controle = false; jogador.semCamera = true;
  }
  return {
    cena, almoco, get livre() { return livre; }, inter, jogador, feito, get fase() { return fase; },
    async rodar() {
      if (ctx.curto) { corte.comecar(); corte.acabar(); jogador.cam.giro = Math.PI; livre = true; objetivo(); await pronto; return; }   // página de minigames: sem a abertura
      jogo.entrada.bloquear('cena', true); jogador.semCamera = true; jogo.audio.musica('vila'); jogo.camera.position.set(6, 5, 17); jogo.camera.lookAt(0, 1.4, 3); await jogo.ui.capitulo('Epílogo', 'Dezoito anos depois', `${d.mentor.nome} voltou a treinar os tributos, e você pôde ficar em casa com ${F.conj.nome} e ${F.velho.ela && F.novo.ela ? 'as suas filhas' : 'os seus filhos'}, ${F.velho.nome} e ${F.novo.nome}.`, 6); if (fora()) return;
      corte.comecar(); await corte.camera({ pos: [6, 5, 17], alvo: [0, 1.4, 3] }, { pos: [1.4, 2.4, 14.6], alvo: [0, 1.2, 6] }, 4.5); if (fora()) return; corte.pulou = false; corte.acabar(); jogador.cam.giro = Math.PI; livre = true; objetivo(); await pronto;
    },
    atualizar(dt) {
      jogador.atualizar(dt); espera -= dt; if (livre && espera <= 0 && fase !== 'esconde') { espera = 3.4; if (!feito.velho) velho.tocar('PickUp', { vel: .6 }); if (fase === 'livre') conj.tocar('PickUp', { vel: .7 }); if (!feito.novo) novo.tocar('Jump'); }
      for (const a of atores) a.atualizar(dt, null); if (livre) inter.atualizar(dt, jogador.pos);
      for (const s of setas) { s.visible = livre && (s.k === 'mesa' ? fase === 'mesa' : fase === 'livre' ? !feito[s.k] : fase === 'esconde' && s.k === 'novo' && espera < -14); s.position.set(s.a.pos.x, s.a.altura + .55 + Math.sin(jogo.tempo * 3) * .08, s.a.pos.z); s.rotation.y += dt * 2; }
      for (const a of ar) a.atualizar(dt); ob.atualizar(dt); luz.seguir({ x: 0, y: 0, z: 4 });
    },
    sair() { jogador.dispose(); for (const a of atores) a.dispose(); g.dispose(); m.dispose(); ob.dispose(); longe?.dispose(); },
  };
}

/** (b) e (c) A noite: a lanterna do mais velho não apaga, e a capital manda o jogador treiná-lo. */
export async function sorteio(ctx) {
  const { jogo, d, t, P, corte, fora } = ctx, F = parentes(ctx), L = await montar(jogo, d, { aceso: false, tipo: 'velho', cartazes: false }), { cena, mundo, pr, W } = L, sem = ctx.e.semente + 'ano59', r = sorteador(sem + d.id), atores = [], filho = F.velho.ela ? 'filha' : 'filho';
  const por = (cfg, x, z, rot, { y = null, escala = 1 } = {}) => { const [X, , Z] = W(x, 0, z), a = new Ator(cfg, { mundo, cena, x: X, z: Z, rot: pr.rot + rot, lod: false, escala }); a.congelado = true; a.pos.y = y ?? L.chao(x, z); atores.push(a); return a; };
  const lugar = (a, x, z, rot, y = null) => { const [X, , Z] = W(x, 0, z); a.destino?.ok(false); a.destino = null; a.soltar(); a.laco('Idle'); a.pos.set(X, y ?? L.chao(x, z), Z); a.rot = pr.rot + rot; }, ir = (a, x, z, v) => { const [X, , Z] = W(x, 0, z); a.irAte(X, Z, v); };
  const PAL = pr.y + .9, arauto = por(ARAUTO.cfg, -.5, .3, 0, { y: PAL }), ch = chapeu(); ch.position.y = .41; (arauto.grupo.getObjectByName('Cabeca') ?? arauto.grupo).add(ch);
  const OLHA = Math.PI - .75, eu = por(F.eu, -3, 4.3, OLHA), novo = por(F.novo.cfg, -3.65, 4.55, OLHA, { escala: F.novo.escala }), conj = por(F.conj.cfg, -4.3, 4.8, OLHA), velho = por(F.velho.cfg, -2.15, 4.75, 3.35, { escala: F.velho.escala }), outro = criarTributo(d, sem, 0, F.velho.nome), jo = por(outro.config, 1, 5.3, Math.PI);
  const pts = []; for (let i = 0; i < 16; i++) pts.push([(i % 6 - 2.5) * 1.15 + r.entre(-.2, .2), 6.9 + Math.floor(i / 6) * 1.3, Math.PI]); for (let i = 0; i < 56; i++) { const s = i % 2 ? 1 : -1, x = s * r.entre(5.4, 7.8), z = r.entre(1.5, 11); pts.push([x, z, Math.PI + s * .5]); } L.multidao(pts); L.gente.animo = 0;
  const rosto = new THREE.PointLight(0xffc890, 8, 6, 1.4); rosto.position.set(...W(-2.4, 2.5, 2.6)); cena.add(rosto); const ceu = lanternasNoCeu(jogo, L, r); let abraco = 0, quer = 0;
  const bracos = (a, k) => { for (const [n, s] of [['BracoD', 1], ['BracoE', -1]]) { const o = a.grupo.getObjectByName(n); if (o) o.rotation.set(-1.25 * k, 0, s * -.32 * k); } };
  return {
    cena, livre: false, L,
    async rodar() {
      jogo.audio.musica('noite'); jogo.camera.position.set(...W(5, 4.6, 13)); jogo.camera.lookAt(...W(0, 1.8, 2)); await jogo.ui.capitulo('Epílogo', 'A noite da cerimônia', `${F.velho.nome} fez dezesseis anos. É a primeira lanterna com o nome ${F.velho.ela ? 'dela' : 'dele'}.`, 5); if (fora()) return; corte.comecar();
      corte.camera({ pos: W(-1.4, 1.8, 1.1), alvo: W(-3, .9, 4.4) }, { pos: W(-1.6, 1.7, 1.6), alvo: W(-3, .9, 4.4) }, 9); await corte.falar(F.velho.nome, 'Minha mão não para de tremer.', { ator: velho, expressao: 'sad' }); if (fora()) return; await corte.falar(F.conj.nome, 'Solta a lanterna e volta para cá. Depois a gente vai para casa.', { ator: conj }); if (fora()) return;
      ir(velho, -.9, 5.1, 1.6); await corte.camera({ pos: W(4.8, 4.4, 12.5), alvo: W(0, 1.8, 2) }, { pos: W(3.4, 3, 8), alvo: W(-.2, 2, .4) }, 3.4); if (fora()) return; lugar(velho, -.9, 5.1, Math.PI);
      arauto.tocar('Attack', { vel: .7 }); corte.camera({ pos: W(1.5, 2.5, 4), alvo: W(-.5, 2.2, .2) }, { pos: W(1.1, 2.45, 3.4), alvo: W(-.5, 2.25, .2) }, 6); await corte.falar('Apresentador', 'Que as lanternas subam! É a quinquagésima nona Vigília!', { ator: arauto, expressao: 'happy' }); if (fora()) return;
      ceu.soltar(corte.pulou ? 20 : 0); jogo.audio.tocar('vento'); await corte.camera({ pos: W(.6, 1.9, 9.6), alvo: W(-.3, 2.4, 1) }, { pos: W(.3, 1.8, 8.4), alvo: W(-.2, 4.4, 1.6) }, 6.2); if (fora()) return; if (corte.pulou) ceu.soltar(20);
      for (const a of [eu, conj]) a.p.setExpression?.('surprised'); corte.camera({ pos: W(-1.4, 1.75, 1.6), alvo: W(-3.6, 1.05, 4.5) }, { pos: W(-1.7, 1.6, 2), alvo: W(-3.6, 1.05, 4.5) }, 8); await corte.esperar(1.4); ceu.soltar(10); await corte.falar(F.novo.nome, `A de ${F.velho.nome} ainda está acesa! Isso é bom, não é?`, { ator: novo, expressao: 'happy' }); if (fora()) return; for (const a of [eu, conj]) a.p.setExpression?.('sad'); await corte.esperar(1.6); if (fora()) return;
      jogo.audio.tocar('sino'); await corte.camera({ pos: W(0, 3.4, 6.4), alvo: W(0, 4.9, 1.7) }, { pos: W(0, 3.6, 5.6), alvo: W(0, 5, 1.7) }, 3.4); if (fora()) return;
      corte.camera({ pos: W(1.1, 2.45, 3.4), alvo: W(-.5, 2.25, .2) }, { pos: W(.9, 2.4, 3), alvo: W(-.5, 2.25, .2) }, 8); await corte.falar('Apresentador', [`A primeira lanterna é de ${outro.nomeCompleto}!`, `E a segunda é de ${F.velho.nome}, ${F.velho.ela ? 'filha' : 'filho'} de ${t.nome}!`], { ator: arauto, expressao: 'happy' }); if (fora()) return;
      jogo.audio.musica('luto'); velho.p.setExpression?.('surprised'); await corte.camera({ pos: W(-.3, 1.75, 2.4), alvo: W(-.9, 1.2, 5.1) }, { pos: W(-.6, 1.6, 3), alvo: W(-.9, 1.25, 5.1) }, 2.6); if (fora()) return;
      // o mais novo corre para segurar o irmão
      ir(novo, -1.45, 4.75, 3.4); novo.p.setExpression?.('sad'); corte.camera({ pos: W(1, 1.9, 2.2), alvo: W(-1.7, 1, 4.8) }, { pos: W(.5, 1.75, 2.6), alvo: W(-1.5, 1, 4.9) }, 6); await corte.falar(F.novo.nome, 'Sopra! Apaga antes que vejam!', { ator: novo }); if (fora()) return; lugar(novo, -1.45, 4.75, .95); novo.p.setExpression?.('sad'); ir(conj, -2.05, 4.6, 1.8); await corte.esperar(1.6); await corte.falar(F.conj.nome, `${F.novo.nome}. Vem. Solta.`, { ator: conj }); if (fora()) return; lugar(conj, -2.05, 4.6, 1.2);
      eu.rot = pr.rot + OLHA + .1; corte.camera({ pos: W(1, 2.5, 3.2), alvo: W(-.5, 2.25, .2) }, { pos: W(.8, 2.45, 2.8), alvo: W(-.5, 2.25, .2) }, 7); arauto.tocar('PickUp', { vel: .7 }); await corte.falar('Apresentador', `E tem mais! Este ano, a capital quer ${t.nome} de volta como mentor${t.config.breasts ? 'a' : ''}. Vai treinar ${F.velho.ela ? 'a própria filha' : 'o próprio filho'}!`, { ator: arauto, expressao: 'happy' }); if (fora()) return;
      corte.camera({ pos: W(-3.1, 1.85, 1.8), alvo: W(-3, 1.2, 4.3) }, { pos: W(-3.1, 1.75, 2.2), alvo: W(-3, 1.2, 4.3) }, 7); await corte.falar(t.nome, `Quem treina é ${d.mentor.nome}. Eu parei faz anos.`, { ator: eu, expressao: 'angry' }); if (fora()) return; corte.camera({ pos: W(.3, 2.35, 2.3), alvo: W(-.5, 2.3, .2) }, { pos: W(.2, 2.35, 2.1), alvo: W(-.5, 2.3, .2) }, 6); await corte.falar('Apresentador', 'Não é um convite. Ou você treina os dois, ou eles vão para a arena sem ninguém.', { ator: arauto, expressao: 'neutral' }); if (fora()) return;
      // no palanque, de frente um para o outro
      await jogo.ui.cortina(true, .35); if (fora()) return; corte.comecar(); lugar(arauto, -3, -.2, .3, PAL); lugar(eu, .45, .55, .95, PAL); lugar(velho, 1.4, .55, -.95, PAL); lugar(jo, 2.7, -.1, 0, PAL); lugar(novo, .7, 3.6, Math.PI); lugar(conj, 1.35, 3.7, Math.PI); rosto.position.set(...W(.9, 2.9, 2.2)); eu.p.setExpression?.('sad'); velho.p.setExpression?.('sad'); jo.p.setExpression?.('sad');
      jogo.camera.position.set(...W(1.6, 2.35, 3.2)); jogo.camera.lookAt(...W(.92, 2.1, .5)); jogo.ui.cortina(false, .4); corte.camera({ pos: W(1.5, 2.35, 3.1), alvo: W(.92, 2.05, .5) }, { pos: W(1.15, 2.3, 2.6), alvo: W(.92, 2.08, .5) }, 14);
      const v = await corte.falar(F.velho.nome, [{ nomes: 'Você disse que ainda sabe os vinte e três nomes. Eu não quero ser mais um.', parceiro: `No trem, você me conta de ${P.nome}. Tudo.`, calar: 'Agora você vai ter que me contar como foi, não vai?' }[ctx.e.conversaFilho ?? 'calar'], 'Você me traz de volta?'], { ator: velho, escolhas: [{ texto: 'Prometo. Você volta para casa.', valor: 'promessa' }, { texto: 'Não sei. Mas vou te ensinar tudo o que eu sei.', valor: 'verdade' }, { texto: 'Abraçar em silêncio', valor: 'abraco' }] }); if (fora()) return; ctx.e.ultimaConversa = v; corte.comecar();
      if (v === 'abraco') { lugar(eu, .7, .5, 1.35, PAL); lugar(velho, 1.13, .6, -1.35, PAL); quer = 1; await corte.esperar(1.8); if (fora()) return; } else { eu.tocar('PickUp'); velho.p.setExpression?.(v === 'verdade' ? 'neutral' : 'surprised'); }
      await corte.falar(F.velho.nome, { promessa: 'Você me ensinou a não prometer o que não dá para cumprir.', verdade: 'Então começa hoje. Eu não vou conseguir dormir mesmo.', abraco: 'Você também está tremendo.' }[v], { ator: velho }); if (fora()) return; if (v === 'promessa') { await corte.falar(t.nome, 'Essa eu vou cumprir.', { ator: eu }); if (fora()) return; }
      jogo.audio.tocar('apito'); jogo.ui.legenda('O trem apita. Está na hora de ir.', 4); await corte.camera({ pos: W(1.6, 2.6, 6.8), alvo: W(1, 1.7, .6) }, { pos: W(3, 4.6, 13.5), alvo: W(0, 3, 0) }, 5.5); corte.pulou = false; corte.acabar();
    },
    atualizar(dt) { for (const a of atores) a.atualizar(dt, null); abraco += (quer - abraco) * Math.min(1, dt * 4); if (abraco > .01) { bracos(eu, abraco); bracos(velho, abraco); } ceu.atualizar(dt); L.atualizar(dt, { x: pr.x, y: pr.y, z: pr.z + 3 }); },
    sair() { for (const a of atores) a.dispose(); ceu.sair(); ch.geometry.dispose(); L.sair(); },
  };
}
