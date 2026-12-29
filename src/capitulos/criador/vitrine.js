// vitrine.js — foto de uma peça de roupa vestida, recortada na parte do corpo que interessa (o retrato do pacote só vai até os ombros).
import * as THREE from 'three';
import { createCharacter } from 'guigo-voxel-character-creator';
/** Centro da foto e meia altura, em metros, no corpo médio; e o giro do corpo. */
const RECORTE = { top: [.93, .36, .45], bottom: [.42, .45, .45], shoes: [.2, .24, .6], gloves: [.83, .3, .7], headwear: [1.5, .42, .45], accessories: [1.05, .72, .6] };
const COSTAS = new Set(['backpack', 'lute', 'shortCape', 'tatteredCape', 'pleatedCape']);
export function fotoDaPeca(render, cfg, campo, valor, lado = 132) {
  const [cy, meia, giro] = RECORTE[campo], p = createCharacter({ ...cfg, height: 'medium', width: 'medium', rightWeapon: null, leftWeapon: null }, { cache: true }), cena = new THREE.Scene(), rt = new THREE.WebGLRenderTarget(lado, lado);
  rt.texture.colorSpace = THREE.SRGBColorSpace; p.group.rotation.y = COSTAS.has(valor) ? Math.PI - .5 : giro;
  const sol = new THREE.DirectionalLight(0xfff4e4, 2.2), contra = new THREE.DirectionalLight(0xbcd0ff, .8); sol.position.set(2, 4, 3); contra.position.set(-2, 2, -3); cena.add(p.group, new THREE.HemisphereLight(0xffffff, 0xb0a090, 1.6), sol, contra);
  const cam = new THREE.OrthographicCamera(-meia, meia, meia, -meia, .01, 20); cam.position.set(0, cy + .5, 6); cam.lookAt(0, cy, 0);
  const antes = render.getRenderTarget(), cor = render.getClearColor(new THREE.Color()), alfa = render.getClearAlpha(), auto = render.autoClear, buf = new Uint8Array(lado * lado * 4);
  try { render.setRenderTarget(rt); render.setClearColor(0, 0); render.autoClear = true; render.render(cena, cam); render.readRenderTargetPixels(rt, 0, 0, lado, lado, buf); }
  finally { render.setRenderTarget(antes); render.setClearColor(cor, alfa); render.autoClear = auto; rt.dispose(); p.dispose(); }
  const cv = document.createElement('canvas'); cv.width = cv.height = lado; const g = cv.getContext('2d'), im = g.createImageData(lado, lado);
  for (let y = 0; y < lado; y++) im.data.set(buf.subarray((lado - 1 - y) * lado * 4, (lado - y) * lado * 4), y * lado * 4);
  g.putImageData(im, 0, 0); return cv;
}
