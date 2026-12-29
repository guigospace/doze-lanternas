// Capítulo 06 — a única acesa: cortejo pelo canal, palco sobre a água, discurso com escolha, resumo e créditos.
import * as THREE from 'three';
import { Voxels, mesh } from 'guigo-voxel-engine';
import { iluminar } from '../../core/luz.js';
import { Mundo } from '../../core/mundo.js';
import { Ator } from '../../core/ator.js';
import { genero } from '../../core/estado.js';
import { distrito } from '../../dados/distritos.js';
import { sorteador, limitar } from '../../core/util.js';
import { lanterna } from '../titulo/index.js';
import { horizonte, granAro } from '../capital/cidade.js';
import { configDeGala } from '../capital/trajes.js';
import { Cena, Plateia, Baloes, Fogos, cidadao, darPoses, estrelas, limparCena } from '../capital/comum.js';
import './final.css';
const PALCO = 78, VOZ = 'Cesário Trovão, voz de Auréola';
export default async function (jogo, par = {}) {
  const e = jogo.estado, t = e.tributo, d = distrito(t.distrito), r = sorteador(e.semente + 'final'), cena = new THREE.Scene(), corte = new Cena(jogo), mundo = new Mundo();
  const luz = iluminar(cena, { cor: 0xc4b4ff, intensidade: 1.4, ceu: 0x9a86d8, chao: 0x5a3a58, ambiente: 1.4, direcao: [5, 12, 6], area: 18, fundo: 0x2a2150, neblina: [50, 165] }); estrelas(cena, 380, 320);
  const agua = new THREE.Mesh(new THREE.PlaneGeometry(420, 420).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x34408a, roughness: .35, metalness: 0 })); agua.position.set(0, -.15, 40); cena.add(agua);
  // margens do canal, pontes em aro e o palco
  const c = new Voxels(); for (const s of [-1, 1]) for (let z = -120; z < 420; z += 1) for (let x = 22; x < 74; x++) { const X = s < 0 ? -x - 1 : x, h = x < 26 ? 3 : x < 38 ? 4 : x < 50 ? 7 : 10; if (z > 270 && x < 60) continue; c.set(X, h, z, x < 24 ? 'C9A15A' : ((x >> 2) + (z >> 3)) % 2 ? '574880' : '4A3F70'); for (let y = h - (x === 22 || x === 38 || x === 50 || x === 60 ? 5 : 1); y < h; y++) c.set(X, y, z, y === h - 1 && x === 22 && z % 6 < 2 ? 'FFE08A' : '3A3166', y === h - 1 && x === 22 && z % 6 < 2); }
  const cm = mesh(c, { size: .2, origin: 'none' }); cm.castShadow = false; cena.add(cm);
  const pt = new Voxels(); for (let a = 0; a <= 100; a++) { const g = a / 100 * Math.PI, x = Math.cos(g) * 34, y = Math.sin(g) * 42; pt.box(Math.round(x) - 1, Math.round(y) - 1, -3, Math.round(x) + 2, Math.round(y) + 2, 3, '6A4A9A'); if (a % 3 === 0) pt.box(Math.round(x * .92), Math.round(y * .92), -1, Math.round(x * .92) + 1, Math.round(y * .92) + 1, 1, a % 2 ? 'F4A0C8' : 'FFC873', true); } const ponte = mesh(pt, { size: .2 }), pontes = new THREE.InstancedMesh(ponte.geometry, ponte.material, 4); [-6, 14, 34, 54].forEach((z, i) => pontes.setMatrixAt(i, new THREE.Matrix4().makeTranslation(0, .4, z))); pontes.frustumCulled = false; cena.add(pontes);
  const p = new Voxels(); p.cylinder(0, 0, 0, 5, 52, (x, y, z) => { const q = Math.hypot(x, z), a = Math.floor((Math.atan2(z, x) + Math.PI) / 6.2832 * 24); return q > 50 ? 'FFE08A' : y < 4 ? '3A3166' : q < 14 ? '8E2F2A' : a % 2 ? '6A5896' : '574880'; }); p.cylinder(0, 0, 5, 7, 14, (x, y, z) => (Math.hypot(x, z) > 12 ? 'C9A15A' : 'D8432B')); p.box(-8, 0, -60, 8, 4, -50, 'C9A15A');
  const palco = mesh(p, { size: .15, origin: 'none' }); palco.position.set(0, -.1, PALCO); cena.add(palco); mundo.circulo(0, PALCO, 7.8, { base: -1, topo: .65 }); mundo.circulo(0, PALCO, 2.1, { base: -1, topo: .95 });
  const lug = []; for (const s of [-1, 1]) for (let z = -16; z < 70; z += 1.5) for (const [x, y] of [[6.6, 1], [8.8, 1.6]]) if (r.chance(.78)) lug.push({ x: s * (x + r.entre(-.3, .4)), y, z: z + r.entre(-.4, .4), rot: -s * Math.PI / 2 });
  const arqV = new Voxels(); for (let k = 0; k < 4; k++) for (let a = 0; a < 220; a++) { const g = a / 220 * Math.PI + .0, q = 78 + k * 9; for (let w = 0; w < 9; w++) arqV.box(Math.round(Math.cos(g) * (q + w)), 0, Math.round(Math.sin(g) * (q + w)), Math.round(Math.cos(g) * (q + w)) + 1, 5 + k * 6, Math.round(Math.sin(g) * (q + w)) + 1, w === 0 ? 'C9A15A' : '4A3F78'); }
  const arq = mesh(arqV, { size: .15, origin: 'none' }); arq.position.set(0, -.1, PALCO); cena.add(arq); for (let k = 0; k < 4; k++) for (let i = 0; i < 26 + k * 4; i++) { const g = (i + .5) / (26 + k * 4) * Math.PI, q = 12.4 + k * 1.35; lug.push({ x: Math.cos(g) * q, y: .65 + k * .9, z: PALCO + Math.sin(g) * q, rot: Math.atan2(-Math.cos(g), -Math.sin(g)) }); }
  const plateia = new Plateia(cena, lug, 'final'); plateia.animo = .6;
  const pred = []; for (const s of [-1, 1]) for (let i = 0; i < 9; i++) pred.push({ x: s * r.entre(24, 30), z: -22 + i * 14, e: .8 }); for (let i = 0; i < 34; i++) { const a = r() * 6.283, k = r.entre(56, 120); pred.push({ x: Math.cos(a) * k * (Math.abs(Math.cos(a)) < .45 ? 1.6 : 1), z: 50 + Math.sin(a) * k + (Math.sin(a) > 0 ? 34 : -34), e: r.entre(1, 1.5) }); } horizonte(cena, pred.filter((q) => Math.abs(q.x) > 20 || q.z > PALCO + 34), 'final'); const halo = granAro(cena, 0, 44, PALCO, 40);
  // barca
  const b = new Voxels(); for (let z = -34; z < 34; z++) { const w = Math.round(13 * Math.sqrt(Math.max(0, 1 - (z / 35) ** 4))), sobe = Math.round(Math.max(0, Math.abs(z) - 20) ** 1.6 * .16); b.box(-w, sobe, z, w, sobe + 5, z + 1, (x, y) => (y === sobe + 4 ? (Math.abs(x + .5) > w - 2 ? 'D9A441' : z % 6 === 0 ? '5A2230' : '7A2F3A') : '2A2448')); for (const x of [-w, w - 1]) b.box(x, sobe + 5, z, x + 1, sobe + 8, z + 1, z % 4 ? 'D9A441' : 'B5382A'); } b.cylinder(0, 0, 5, 9, 7, 'D9A441'); aroV(b, 22, 40, 'FFC873'); for (const x of [-22, 21]) b.box(x, 5, 0, x + 1, 40, 1, 'C9A15A'); b.box(-13, 5, 0, 13, 6, 1, 'C9A15A');
  const barca = mesh(b, { size: .1, origin: 'none' }); barca.position.set(0, -.1, -14); cena.add(barca); const lb = new THREE.PointLight(0xffc080, 26, 12, 1.4); lb.position.set(0, 3.4, 1.5); barca.add(lb);
  // 24 lanternas em volta do palco: 23 apagadas, a do jogador acesa
  const postes = new Voxels(); postes.box(-1, 0, -1, 1, 26, 1, '8A78C0'); postes.box(-1, 26, -1, 1, 27, 6, '8A78C0'); const pm = mesh(postes, { size: .06, origin: 'none' }), aps = new Voxels(); aps.box(-3, 0, -3, 3, 1, 3, '20202C'); aps.ellipsoid(0, 5, 0, 4, 5, 4, (x, y) => (y % 3 === 0 ? '30304A' : '43435E')); aps.box(-2, 10, -2, 2, 11, 2, '20202C'); const am = mesh(aps, { size: .06 }), lm = lanterna('F6B24A', .048);
  const outros = e.elenco.filter((x) => !x.ehJogador), roda = Array.from({ length: 24 }, (_, i) => { const a = (i + .5) / 24 * 6.283 - Math.PI / 2; return { x: Math.cos(a) * 6.6, z: PALCO + Math.sin(a) * 6.6, a: Math.atan2(-Math.cos(a), -Math.sin(a)) }; }), o = new THREE.Object3D();
  const ip = new THREE.InstancedMesh(pm.geometry, pm.material, 24), ia = new THREE.InstancedMesh(am.geometry, am.material, 24), il = new THREE.InstancedMesh(lm.geometry, lm.material, 24), acesas = new Array(24).fill(false); acesas[12] = true; for (const x of [ip, ia, il]) { x.frustumCulled = false; cena.add(x); }
  const arrumar = () => { roda.forEach((q, i) => { o.scale.setScalar(1); o.rotation.set(0, q.a, 0); o.position.set(q.x, .65, q.z); o.updateMatrix(); ip.setMatrixAt(i, o.matrix); const nx = q.x + Math.sin(q.a) * .3, nz = q.z + Math.cos(q.a) * .3; o.position.set(nx, 1.5, nz); o.scale.setScalar(acesas[i] ? .0001 : 1); o.updateMatrix(); ia.setMatrixAt(i, o.matrix); o.scale.setScalar(acesas[i] ? 1 : .0001); o.updateMatrix(); il.setMatrixAt(i, o.matrix); }); for (const x of [ip, ia, il]) x.instanceMatrix.needsUpdate = true; }; arrumar();
  const holofote = new THREE.PointLight(0xffd0a0, 40, 18, 1.4); holofote.position.set(0, 5.5, PALCO - 3); cena.add(holofote); const quente = new THREE.PointLight(0xffa040, 0, 16, 1.4); quente.position.set(0, 2.2, PALCO); cena.add(quente);
  const baloes = new Baloes(cena, 70, { raio: 55, centro: [0, 40], y0: 5, y1: 40, vel: .6, escala: 1.5 }), fogos = new Fogos(cena); let salvas = 0, tFogo = 0, fimCam = null;
  const j = darPoses(new Ator(configDeGala(e), { mundo, cena, x: 0, z: -14, rot: 0 })), voz = darPoses(new Ator({ ...cidadao('trovao'), breasts: false, height: 'tall', headwear: 'aur-disco', headwearColor1: 'D8432B', headwearColor2: 'FFE08A', top: 'royalCoat', topColor1: 'D8432B', topColor2: 'FFE08A', bottom: 'stripedPants', bottomColor1: 'F4E4C4', bottomColor2: 'D8432B', hairColor: '2FB7A8', accessories: ['wideCape'] }, { mundo, cena, x: 2.9, z: PALCO - 1, rot: Math.PI }));
  j.congelado = true; const naBarca = { on: true, v: 0 };

  /** Cortejo: a plateia chama de um lado ou do outro; acene para o lado certo, a tempo. */
  const cortejo = async (cc) => {
    const ui = jogo.ui.el('div', { id: 'aceno', html: '<div class="grande"></div><div>Acene para quem chamar: <span class="tecla">A</span> esquerda &nbsp; <span class="tecla">D</span> direita</div><div class="barra"><i style="width:40%"></i></div>' }), desmapear = jogo.entrada.controle.mapear({ LB: 'KeyA', RB: 'KeyD' }), g = ui.querySelector('.grande'), i = ui.querySelector('i'); let amor = .4, pede = null, prazo = 0, espera = 1.2, resp = 0; ui.hidden = false;
    corte.extra = { atualizar(dt) {
      resp = Math.max(0, resp - dt); if (pede) { prazo -= dt; if (prazo <= 0) { pede = null; g.textContent = 'Você não acenou a tempo.'; amor -= .06; espera = .7; } } else if ((espera -= dt) <= 0) { pede = r.chance(.5) ? 'KeyA' : 'KeyD'; prazo = 1.5; g.textContent = pede === 'KeyA' ? '◀ Aqui! Aqui!' : 'Olha para cá! ▶'; jogo.audio.tocar('multidao', { vol: .35 }); }
      for (const k of ['KeyA', 'KeyD']) if (jogo.entrada.pressionou(k, true) && !resp) { resp = .5; j.tocar(k === 'KeyA' ? 'AcenoE' : 'AcenoD', { vel: 1.3 }); if (pede === k) { amor += .11; g.textContent = ['Você viu? Acenou para mim!', 'A gente te ama!', 'Parabéns!'][Math.floor(r() * 3)]; jogo.audio.tocar('bom'); pede = null; espera = r.entre(.5, 1.1); } else amor -= .04; }
      amor = limitar(amor, .05, 1); i.style.width = amor * 100 + '%'; plateia.animo = .15 + amor * .85;
    } };
    cc.legenda('Você venceu a Vigília. A capital inteira veio comemorar.', 4); jogo.audio.tocar('multidao');
    await cc.animar(26, (_, k) => { barca.position.z = -14 + k * 82; const z = barca.position.z, u = k < .28 ? k / .28 : k > .7 ? 1 - (k - .7) / .3 : 1; const l = Math.sin(k * 5.2) * 4.2; jogo.camera.position.set(l, 2.3 + (1 - u) * 1.6, z + 5.4 - (k > .82 ? (k - .82) / .18 * 11.5 : 0)); jogo.camera.lookAt(0, k > .82 ? 1.7 + (k - .82) * 4 : 1.7, k > .82 ? z + (k - .82) / .18 * 10 : z); }, (x) => x);
    corte.extra = null; desmapear(); ui.remove(); return amor;
  };
  const DISCURSO = {
    agradecer: { rotulo: 'Agradecer à capital e ficar do lado dela.', fala: ['Eu quero agradecer a todo mundo que torceu por mim e mandou presentes.', 'Sem a ajuda de vocês, eu não teria voltado. É isso. Agora eu quero aproveitar a festa.'] },
    voltar: { rotulo: 'Dizer que só quer voltar para casa e viver em paz.', fala: ['Eu não preparei nenhum discurso.', 'Eu só quero voltar para casa, dormir na minha cama e nunca mais falar disso.'] },
    lembrar: { rotulo: 'Homenagear os 23 que morreram, dizendo o nome de cada um.', fala: ['Eu não quero falar de mim hoje.', 'Vinte e três pessoas morreram naquela arena. Eu quero dizer o nome de cada uma.'] },
    desafiar: { rotulo: 'Protestar contra a Vigília, apagando a sua lanterna.', fala: ['Vinte e três pessoas morreram, e vocês estão fazendo festa.', 'Eu não quero comemorar isso. Vou apagar a minha lanterna, e espero que esta Vigília seja a última.'] },
  };
  /** Acender (ou apagar) segurando E: o ritmo é do jogador. */
  const lembrar = (cc) => new Promise((ok) => {
    const ui = jogo.ui.el('div', { id: 'nome23', html: '<b></b><span>Segure <span class="tecla">E</span> para acender uma lanterna para cada um</span>' }), ordem = [...roda.keys()].filter((i) => i !== 12), nb = ui.querySelector('b'), sp = ui.querySelector('span'); let n = 0, k = 0;
    corte.extra = { atualizar(dt) {
      const seg = jogo.entrada.segurando('KeyE', true) || cc.pulou; k += seg ? dt * (cc.pulou ? 30 : 1 + n * .05) : -dt * .5; k = Math.max(0, k); const a = n / 23 * 5.2 - 1.9; jogo.camera.position.set(Math.sin(a) * 9.6, 3.1, PALCO - Math.cos(a) * 9.6); jogo.camera.lookAt(0, 1.7, PALCO);
      if (k > .62) { k = 0; const i = ordem[n], f = outros[n++]; acesas[i] = true; arrumar(); jogo.audio.nota(330 * 2 ** ((n * 2 % 12) / 12), 1.6, { onda: 'triangle', vol: .16 }); nb.textContent = f.nomeCompleto; sp.textContent = `${distrito(f.distrito).nome}, ${f.idade} anos`; quente.intensity = n * 2.4; plateia.animo = Math.max(0, .4 - n * .03); if (n >= 23) { corte.extra = null; jogo.esperar(cc.pulou ? .05 : 1.8).then(() => { ui.remove(); ok(); }); } }
    } };
  });
  const apagar = (cc) => new Promise((ok) => {
    const ui = jogo.ui.el('div', { id: 'nome23', html: '<b>Apague a sua lanterna</b><span>Segure <span class="tecla">E</span> até a barra encher</span><div class="barra" style="width:300px;margin:12px auto"><i style="width:0"></i></div>' }), i = ui.querySelector('i'); let k = 0; const h0 = holofote.intensity, q = roda[12];
    corte.extra = { atualizar(dt) { const s = jogo.entrada.segurando('KeyE', true) || cc.pulou; k = limitar(k + (s ? dt / 2.6 : -dt / 2), 0, 1); if (cc.pulou) k = 1; i.style.width = k * 100 + '%'; holofote.intensity = h0 * (1 - k * .8); luz.hemi.intensity = 1.4 - k * .7; plateia.animo = .5 * (1 - k); jogo.camera.position.set(q.x * .35 + 1.2 - k * .5, 2, q.z - 3.2 + k * .7); jogo.camera.lookAt(q.x * .8, 1.65, q.z); if (s && Math.random() < dt * 5) jogo.audio.chiado(500, .15, { vol: .1 }); if (k >= 1) { corte.extra = null; acesas[12] = false; arrumar(); holofote.intensity = 4; luz.hemi.intensity = .5; luz.sol.intensity = .5; jogo.audio.musica(null); jogo.audio.chiado(800, .9, { f2: 160, vol: .3 }); jogo.esperar(cc.pulou ? .05 : 2.6).then(() => { ui.remove(); ok(); }); } } };
  });
  if (import.meta.env?.DEV) window.__final = { corte, j, plateia };
  return {
    cena, pausavel: false,
    async iniciar() {
      if (par.so) {   // página de minigames: só a parte jogável
        const noPalco = () => { naBarca.on = false; j.congelado = false; j.pos.set(0, .95, PALCO); j.rot = Math.PI; barca.visible = false; plateia.animo = .25; }; corte.comecar();
        return par.so({ cortejo: () => cortejo(corte), lembrar: () => { noPalco(); return lembrar(corte); }, apagar: () => { noPalco(); return apagar(corte); } });
      }
      let esc = 'agradecer'; jogo.audio.musica('vitoria'); corte.comecar(); jogo.camera.position.set(0, 4, -4);
      await jogo.ui.capitulo('Capítulo 06', 'A vitória', `${t.nome}, do distrito ${d.id}, venceu a 41ª Vigília.`, 4);
      const amor = await cortejo(corte); const pulou = corte.pulou; naBarca.on = false; j.congelado = false; j.pos.set(0, .65, PALCO - 5.6); j.rot = 0; barca.position.z = 67.5;
      corte.pulou = false; corte.comecar(); jogo.audio.tocar('sino'); const w = j.irAte(0, PALCO, 1.6); salvas = 8;
      await corte.camera({ pos: [-7, 6.5, PALCO - 15], alvo: [0, 2.5, PALCO] }, { pos: [-2.6, 2.5, PALCO - 6.2], alvo: [.5, 1.8, PALCO] }, 4.4); if (corte.pulou) { j.destino = null; j.pos.set(0, .95, PALCO); j.laco('Idle'); } else await w; j.rot = Math.PI;
      barca.visible = false; voz.tocar('PoseAberta', { manter: true }); await corte.falar(VOZ, [amor > .6 || pulou ? 'Que recepção maravilhosa! Está ouvindo? A cidade inteira está gritando o seu nome!' : 'Vamos, Auréola, mais animação! Hoje é dia de festa!', `Eram vinte e quatro tributos, e só um voltou. De ${d.nome}, com vocês, ${genero(t, 'o novo Iluminado', 'a nova Iluminada')} de Meridara: ${t.nome}!`]); voz.soltar();
      jogo.audio.tocar('multidao'); plateia.animo = 1; j.tocar('Erguer', { manter: true }); salvas = 6; await corte.camera({ pos: [1.6, 1.6, PALCO - 4], alvo: [0, 2.1, PALCO] }, { pos: [.7, 2.1, PALCO - 3], alvo: [0, 2.2, PALCO] }, 2.6); j.soltar(); plateia.animo = .25;
      esc = await corte.falar(VOZ, 'O país inteiro está assistindo. O que você quer dizer para o público?', { escolhas: Object.entries(DISCURSO).map(([valor, x]) => ({ texto: x.rotulo, valor })) }); corte.pulou = false; corte.comecar();
      jogo.camera.position.set(.5, 2.25, PALCO - 2.5); jogo.camera.lookAt(0, 2.1, PALCO); await corte.falar(t.nome, DISCURSO[esc].fala, { ator: j });
      if (esc === 'agradecer') { j.tocar('Reverencia', { manter: true }); jogo.audio.tocar('multidao'); plateia.animo = 1; salvas = 26; await corte.camera({ pos: [2, 2.4, PALCO - 5], alvo: [0, 2.4, PALCO] }, { pos: [6, 7, PALCO - 17], alvo: [0, 7, PALCO] }, 6); j.soltar(); }
      if (esc === 'voltar') { plateia.animo = .05; j.p.setExpression?.('sad'); await corte.camera({ pos: [1.6, 2.2, PALCO - 4], alvo: [0, 2.1, PALCO] }, { pos: [3.4, 4.6, PALCO - 12], alvo: [0, 3.4, PALCO] }, 4.5); await corte.falar(VOZ, 'Bom... palmas, pessoal! E uma boa viagem de volta!'); plateia.animo = .4; jogo.audio.tocar('multidao'); }
      if (esc === 'lembrar') { jogo.audio.musica('luto'); await lembrar(corte); jogo.audio.tocar('sino'); await corte.camera({ pos: [0, 3, PALCO - 9], alvo: [0, 1.8, PALCO] }, { pos: [0, 12, PALCO - 15], alvo: [0, 1, PALCO] }, 4.5); }
      if (esc === 'desafiar') { await apagar(corte); await corte.legenda('O público fica em silêncio, sem saber o que fazer.', 3.4); }
      corte.pulou = false; corte.acabar(); jogo.audio.tocar('sino', { vol: .6 }); e.discurso = esc; fimCam = { t: 0, esc }; await jogo.esperar(2.4); jogo.irPara('epilogo');
    },
    atualizar(dt) {
      corte.atualizar(dt); const T = jogo.tempo; barca.position.y = -.1 + Math.sin(T * 1.1) * .05; barca.rotation.z = Math.sin(T * .8) * .015;
      if (naBarca.on) { j.pos.set(0, barca.position.y + .9, barca.position.z); }
      j.atualizar(dt); voz.atualizar(dt); luz.seguir(j.pos); corte.extra?.atualizar(dt); plateia.atualizar(dt); baloes.atualizar(dt); fogos.atualizar(dt); halo.rotation.y += dt * .03;
      if (salvas > 0 && (tFogo -= dt) <= 0) { tFogo = .28; salvas--; const x = (Math.random() - .5) * 26, y = 13 + Math.random() * 9; fogos.estourar(x, y, PALCO + 6 + Math.random() * 12, [0xffb040, 0xff6a4a, 0x7fe0d0, 0xf4a0c8][salvas % 4]); jogo.audio.tocar('explosao', { vol: .25 }); }
      if (fimCam) { fimCam.t += dt; const a = -.5 + fimCam.t * .03, k = 10.5; jogo.camera.position.set(Math.sin(a) * k, 3.6, PALCO - Math.cos(a) * k); jogo.camera.lookAt(-Math.cos(a) * 3.6, 2.2, PALCO - Math.sin(a) * 3.6); if (fimCam.esc === 'agradecer' && salvas <= 0 && Math.random() < dt * .5) salvas = 3; }
    },
    sair() { j.dispose(); voz.dispose(); limparCena(cena); },
  };
}
function aroV(v, raio, y, cor) { for (let a = 0; a < 160; a++) { const g = a / 160 * 6.283, x = Math.round(Math.cos(g) * raio), z = Math.round(Math.sin(g) * raio); v.box(x, y, z, x + 1, y + 2, z + 1, cor, true); } }
