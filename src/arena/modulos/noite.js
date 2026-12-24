// noite.js — uma lanterna por tributo paira acima da Coroa; de dia o sino dobra a cada morte; às 20h30 o canhão soa e um cartão no canto lista os mortos do dia.
import * as THREE from 'three';
import { distrito } from '../../dados/distritos.js';
import { d2 } from '../vida/comum.js';
export async function instalar(partida) {
  const { jogo, mundo, eventos, cena } = partida, O = new THREE.Object3D(), C = new THREE.Color(); let fila = Promise.resolve(), fim = false, emSalva = false, t = 0;
  /** O sino da Vigília: grave, rachado, com o papel queimando depois. */
  const dobre = (vol) => { jogo.audio.tocar('sino', { vol: vol * 1.5, tom: .42 }); jogo.audio.nota(49, 2.6, { f2: 41, vol: .5 * vol }); jogo.audio.chiado(1600, 1.1, { f2: 300, vol: .1 * vol, em: .5, ataque: .2 }); };
  // coroa de 24 luzes, uma por tributo
  const elenco = jogo.estado.elenco, co = mundo.coroa || { x: 0, z: 0, raio: 12 }, alto = (mundo.alturaEm(co.x, co.z) || 0) + 27, mat = new THREE.MeshBasicMaterial({ fog: false }), m = new THREE.InstancedMesh(new THREE.BoxGeometry(1.3, 1.8, 1.3), mat, 24); m.frustumCulled = false; cena.add(m); const apagadas = new Set();
  function anel() { for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283 + t * .02; O.position.set(co.x + Math.sin(a) * 15, alto + Math.sin(t * .6 + i) * .6, co.z + Math.cos(a) * 15); O.rotation.y = a; O.scale.setScalar(apagadas.has(i) ? .55 : 1); O.updateMatrix(); m.setMatrixAt(i, O.matrix); m.setColorAt(i, C.set(apagadas.has(i) ? 0x232842 : i % 2 ? 0xf0a63a : 0xffd98a)); } m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } anel();
  eventos.em('morte', ({ quem }) => { if (quem.ehCriatura) return; const i = elenco.indexOf(quem.ficha); if (i >= 0) apagadas.add(i); if (quem.ehJogador) return; const d = d2(quem.pos, partida.jogador.pos), n = partida.tributosVivos.length; jogo.esperar(1.1).then(() => { if (fim) return; dobre(d < 40 ? .7 : .45); jogo.ui.aviso(`Um tributo morreu. Restam ${n}.`, 'ruim', 4); }); });
  /** 20h30: o canhão soa e um cartão no canto da tela diz quem morreu hoje. Não para o jogo, não mexe na câmera e não cria luz (era isso que travava). */
  let cartao = null;
  async function salva(mortos) {
    if (fim || partida.terminada) return; const n = partida.tributosVivos.length; emSalva = true; cartao?.remove();
    const el = cartao = jogo.ui.el('div', { class: 'vd-mortos', role: 'status', html: `<h3>${mortos.length ? 'Mortos de hoje' : 'Ninguém morreu hoje'}</h3><ul></ul><p>${n === 1 ? 'Resta 1 tributo' : `Restam ${n} tributos`}</p>` }), ul = el.querySelector('ul');
    for (const q of mortos) { if (fim || partida.terminada) break; jogo.audio.tocar('canhao', { vol: .6 }); const li = document.createElement('li'); li.style.setProperty('--c', '#' + distrito(q.ficha.distrito).cores[0]); li.innerHTML = `<b>${q.ficha.distrito}</b> `; li.append(q.ficha.nomeCompleto || q.ficha.nome); ul.append(li); await jogo.esperar(.9); }
    emSalva = false; await jogo.esperar(7); el.classList.add('sai'); await jogo.esperar(.6); el.remove(); if (cartao === el) cartao = null;
  }
  eventos.em('salva', ({ mortos }) => { fila = fila.then(() => salva(mortos)).catch((e) => console.error(e)); });
  return { salva, get emSalva() { return emSalva; }, atualizar(dt) { t += dt; anel(); }, sair() { fim = true; m.removeFromParent(); m.geometry.dispose(); mat.dispose(); m.dispose(); } };
}
