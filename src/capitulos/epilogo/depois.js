// depois.js — um ano mais tarde: a cerimônia de novo, com o jogador no palanque como mentor.
import * as THREE from 'three';
import { materials } from 'guigo-voxel-engine';
import { Ator } from '../../core/ator.js';
import { genero } from '../../core/estado.js';
import { sorteador, suave, limitar } from '../../core/util.js';
import { criarTributo } from '../../dados/tributos.js';
import { ARAUTO, chapeu, geoLanterna } from '../distrito/cerimonia.js';
import { montar } from './lugar.js';
/** As lanternas da cerimônia: sobem todas, o vento apaga e ficam duas (a primeira sai de x = -0,9; a segunda, de x = 1). */
export function lanternasNoCeu(jogo, L, r) {
  const { pr, W } = L;
  const N = 18, g = geoLanterna(), im = new THREE.InstancedMesh(g, materials(.035), N), O = new THREE.Object3D(), K = new THREE.Color(), ls = Array.from({ length: N }, (_, i) => { const x = i === 0 ? -.9 : i === 1 ? 1 : (i % 6 - 2.5) * 1.15, z = i < 2 ? 4.8 : 6.2 + Math.floor((i - 2) / 6) * 1.3, a = r() * 6.28, q = 1 + r() * 3.6; return { de: new THREE.Vector3(...W(x, 1.1, z)), ate: new THREE.Vector3(...(i < 2 ? W(i ? .8 : -.8, 5, 1.7) : W(Math.cos(a) * q, 4.4 + r() * 2.6, 2 + Math.sin(a) * q * .6))), atraso: r() * 1.2, apaga: i < 2 ? 1e9 : 4.4 + (i - 2) * .36, luz: 1, cai: 0, f: r() * 9 }; }); im.frustumCulled = false; L.cena.add(im); let solta = -1;
  function lanternas(dt) { if (solta >= 0) solta += dt; ls.forEach((l, i) => { const k = suave(limitar((solta - l.atraso) / 4.6, 0, 1)); if (solta > l.apaga) { if (!l.foi) { l.foi = true; if (i % 3 === 0) jogo.audio.chiado(1500, .4, { f2: 260, vol: .1 }); } l.luz = Math.max(0, l.luz - dt * 1.8); if (l.luz < .3) l.cai += dt * (1 + l.cai); } O.position.lerpVectors(l.de, l.ate, k); O.position.x += Math.sin(jogo.tempo * .7 + l.f) * .2 * k; O.position.y = Math.max(pr.y + .1, O.position.y + Math.sin(jogo.tempo + l.f) * .12 * k - l.cai); O.rotation.y = l.f + jogo.tempo * .2; O.updateMatrix(); im.setMatrixAt(i, O.matrix); K.setScalar(.13 + .87 * l.luz); im.setColorAt(i, K); }); im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; }
  lanternas(0); return { atualizar: lanternas, soltar(s = 0) { solta = Math.max(solta, s); }, sair() { g.dispose(); im.dispose(); } };
}
export async function depois(ctx) {
  const { jogo, d, t, P, corte, fora } = ctx, L = await montar(jogo, d, { aceso: false, tipo: 'velho', linha: `${genero(t, 'Iluminado', 'Iluminada')} de Meridara` }), { cena, mundo, pr, W } = L, r = sorteador(ctx.e.semente + 'ano42' + d.id), atores = [];
  const por = (cfg, x, z, rot, y = null) => { const [X, , Z] = W(x, 0, z), a = new Ator(cfg, { mundo, cena, x: X, z: Z, rot: pr.rot + rot, lod: false }); a.congelado = true; a.pos.y = y ?? L.chao(x, z); atores.push(a); return a; };
  const arauto = por(ARAUTO.cfg, -.5, .3, 0, pr.y + .9), ch = chapeu(); ch.position.y = .41; (arauto.grupo.getObjectByName('Cabeca') ?? arauto.grupo).add(ch);
  const eu = por({ ...t.config, top: 'longCoat', topColor1: '2B3040', topColor2: d.cores[0], bottom: 'dressPants', bottomColor1: '23262F', bottomColor2: d.cores[0], shoes: 'cuffedBoots', shoeColor: '2A2422', gloves: 'leather', gloveColor: '2A2422', headwear: 'none', accessories: [], rightWeapon: null, leftWeapon: null }, 1.7, .1, -.15, pr.y + .9); eu.p.setExpression?.('sad');
  const a1 = criarTributo(d, ctx.e.semente + 'ano42', 0, P.nome), a2 = criarTributo(d, ctx.e.semente + 'ano42', 1, a1.nome), j1 = por(a1.config, -.9, 5.3, Math.PI), j2 = por(a2.config, 1, 5.1, Math.PI);
  const pts = []; for (let i = 0; i < 16; i++) pts.push([(i % 6 - 2.5) * 1.15 + r.entre(-.2, .2), 6.7 + Math.floor(i / 6) * 1.3, Math.PI]); for (let i = 0; i < 56; i++) { const s = i % 2 ? 1 : -1; pts.push([s * r.entre(5.2, 7.6), r.entre(1.5, 11), Math.PI + s * .5]); } L.multidao(pts); L.gente.animo = 0;
  const rosto = new THREE.PointLight(0xffc890, 9, 6, 1.4); rosto.position.set(...W(1.3, 2.3, 1.7)); cena.add(rosto);   // luz do palanque no rosto de quem se aproxima
  const ceu = lanternasNoCeu(jogo, L, r);
  return {
    cena, livre: false, L,
    async rodar() {
      jogo.audio.musica('noite'); jogo.camera.position.set(...W(5, 4.6, 13)); await jogo.ui.capitulo('Epílogo', 'Um ano depois', 'O farol se apagou. Chegou a noite da cerimônia, e agora é você quem treina os tributos.', 4.6); if (fora()) return; corte.comecar();
      corte.camera({ pos: W(4.8, 4.4, 12.5), alvo: W(0, 1.8, 2) }, { pos: W(3.4, 3, 7.4), alvo: W(.3, 2, 0) }, 7); await corte.esperar(1.6); arauto.tocar('Attack', { vel: .7 }); await corte.falar('Apresentador', 'Que as lanternas subam! É a quadragésima segunda Vigília!', { ator: arauto, expressao: 'happy' }); if (fora()) return;
      ceu.soltar(); jogo.audio.tocar('vento'); await corte.camera({ pos: W(1.8, 1.9, 9.6), alvo: W(.4, 2.4, 1) }, { pos: W(1.2, 1.8, 8.4), alvo: W(.2, 4.4, 1.6) }, 6.5); if (corte.pulou) ceu.soltar(20); await corte.camera({ pos: W(3.2, 2.6, 2.2), alvo: W(1.6, 2.2, 0) }, { pos: W(2.6, 2.5, 1.9), alvo: W(1.6, 2.25, .1) }, 5); if (fora()) return; ceu.soltar(11);
      jogo.audio.tocar('sino'); await corte.camera({ pos: W(0, 3.4, 6.4), alvo: W(0, 4.9, 1.7) }, { pos: W(0, 3.6, 5.6), alvo: W(0, 5, 1.7) }, 3); if (fora()) return;
      const x1 = W(.9, 0, 2.9), x2 = W(2, 0, 2.95); j1.irAte(x1[0], x1[2], 1.5); j2.irAte(x2[0], x2[2], 1.5); await corte.camera({ pos: W(4.6, 2.6, 4.6), alvo: W(.6, 1.2, 4) }, { pos: W(4.2, 2.3, 3.8), alvo: W(1.4, 1.5, 1.8) }, 2.6); if (fora()) return; for (const [a, x] of [[j1, x1], [j2, x2]]) { a.destino = null; a.pos.x = x[0]; a.pos.z = x[2]; a.rot = pr.rot + Math.PI; a.laco('Idle'); a.p.setExpression?.('sad'); }
      corte.camera({ pos: W(.5, 2.35, .5), alvo: W(1.45, .55, 3) }, { pos: W(.7, 2.25, .7), alvo: W(1.45, .6, 3) }, 10); eu.rot = pr.rot - .1;
      const v = await corte.falar(a1.nome, 'É você quem vai treinar a gente? Dá para voltar de lá?', { ator: j1, escolhas: [{ texto: 'Eu voltei. Vou fazer de tudo para um de vocês voltar também.', valor: 'promessa' }, { texto: 'Dá. Mas você não volta a mesma pessoa.', valor: 'verdade' }, { texto: 'Descansa hoje. Amanhã a gente começa.', valor: 'calma' }] }); if (fora()) return; ctx.e.conselho = v; corte.pulou = false;
      eu.tocar('PickUp'); j1.p.setExpression?.(v === 'verdade' ? 'surprised' : 'neutral'); jogo.audio.tocar('apito'); jogo.ui.legenda('O trem apita. Está na hora de ir.', 4); await corte.camera({ pos: W(2.6, 2.7, 6.6), alvo: W(1.4, 1.7, .6) }, { pos: W(4.6, 5.2, 13.5), alvo: W(0, 3, 0) }, 5); corte.pulou = false; corte.acabar();
    },
    atualizar(dt) { for (const a of atores) a.atualizar(dt, null); ceu.atualizar(dt); L.atualizar(dt, { x: pr.x, y: pr.y, z: pr.z + 3 }); },
    sair() { for (const a of atores) a.dispose(); ceu.sair(); ch.geometry.dispose(); L.sair(); },
  };
}
