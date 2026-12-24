import * as THREE from 'three';
import { Voxels, mesh, PIXEL } from 'guigo-voxel-engine';
import { iluminar } from '../../core/luz.js';
import { estadoNovo, religar } from '../../core/estado.js';
import { sorteador } from '../../core/util.js';
import { NOMES_CAP } from '../../core/jogo.js';
/** Lanterna de papel em voxels. */
export function lanterna(cor = 'F0A63A', tam = 2 * PIXEL) {
  const v = new Voxels(); v.box(-4, 0, -4, 4, 1, 4, '3A2A22');
  v.ellipsoid(0, 6, 0, 5, 6, 5, (x, y) => (y % 3 === 0 ? 'C9762A' : cor), true); v.box(-3, 12, -3, 3, 13, 3, '3A2A22'); v.box(0, 13, 0, 1, 16, 1, '3A2A22');
  const m = mesh(v, { size: tam }); m.castShadow = false; return m;
}
export default async function (jogo) {
  const cena = new THREE.Scene(), r = sorteador('titulo'), salvo = jogo.carregar(), manual = jogo.carregarManual(), quando = manual?.salvoEm ? new Date(manual.salvoEm).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';
  iluminar(cena, { cor: 0x7f8fd0, intensidade: .8, ceu: 0x33406e, chao: 0x111526, ambiente: .9, fundo: 0x12172b, neblina: [14, 55] });
  const agua = new THREE.Mesh(new THREE.PlaneGeometry(200, 200).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x1a2446, roughness: .25, metalness: .5 })); cena.add(agua);
  const ls = Array.from({ length: 12 }, (_, i) => { const m = lanterna(i === 11 ? 'FF6A4A' : 'F6B24A'); m.position.set(r.entre(-1, 11), r.entre(.6, 5), -r.entre(4, 22)); m.userData.f = r() * 9; cena.add(m); const l = new THREE.PointLight(0xffa040, 9, 9, 1.8); l.position.y = .4; m.add(l); return m; });
  const serra = new Voxels(); for (let x = -80; x < 80; x += 1) { const h = 8 + Math.floor(5 * Math.sin(x * .11) + 4 * Math.sin(x * .27 + 1)); serra.box(x, 0, 0, x + 1, h, 2, '1B2342'); }
  const s = mesh(serra, { size: .8 }); s.position.set(0, 0, -44); cena.add(s);
  jogo.camera.position.set(0, 2.2, 6); jogo.camera.lookAt(0, 2.6, -10); jogo.audio.musica('noite');
  const ir = (n, p) => { jogo.audio.tocar('sino', { vol: .5 }); jogo.irPara(n, p); };
  return {
    cena, pausavel: false, atualizar() { for (const m of ls) { m.position.y += Math.sin(jogo.tempo * .7 + m.userData.f) * .0025; m.rotation.y = Math.sin(jogo.tempo * .3 + m.userData.f) * .5; } },
    iniciar() {
      const el = jogo.ui.el('div', { class: 'interativo', style: 'left:7vw;top:50%;transform:translateY(-50%);max-width:520px', html: `<h1 style="font-size:clamp(64px,min(12vw,22vh),168px);line-height:.78;color:var(--papel)">Doze<br><span style="color:var(--brasa)">Lanternas</span></h1><p style="font-size:clamp(18px,4.6vh,22px);color:var(--papel2);margin:clamp(12px,3.6vh,26px) 0">Vinte e quatro tributos entram na Vigília.<br>Ao fim, só uma lanterna continua acesa.</p><div style="display:flex;gap:12px;flex-wrap:wrap">${salvo?.tributo ? `<button class="botao brasa" data-a="c">Continuar com ${jogo.ui.escapar(salvo.tributo.nome)}</button>` : ''}<button class="botao ${salvo?.tributo ? '' : 'brasa'}" data-a="n">Novo tributo</button>${manual?.tributo ? `<button class="botao" data-a="m">Carregar jogo salvo</button>` : ''}<button class="botao" data-a="p" style="background:#12172b99;color:var(--papel2);border-color:#e2cb9d55;font-weight:400;font-size:17px;padding:10px 16px 8px">Ver prólogo</button></div>${manual?.tributo ? `<p style="font-size:17px;color:var(--papel2);margin:clamp(8px,2vh,14px) 0 0">Jogo salvo: ${jogo.ui.escapar(manual.tributo.nome)}, ${NOMES_CAP[manual.capitulo] || ''} (${quando})</p>` : ''}` });
      el.onclick = (e) => { const a = e.target.dataset?.a; if (a === 'n') { jogo.estado = estadoNovo(); ir('prologo'); } if (a === 'p') ir('prologo', { volta: 'titulo' }); if (a === 'c') { jogo.estado = religar(salvo); ir(salvo.capitulo); } if (a === 'm') { jogo.estado = religar(manual); ir(manual.capitulo); } };
    }, sair() { cena.traverse((o) => { if (o.isMesh) o.geometry.dispose(); if (o.isLight) o.dispose?.(); }); agua.material.dispose(); },
  };
}
