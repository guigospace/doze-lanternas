// cenario.js — o tablado (peças para uma Obra, centro em 0,0) e a cortina de luz que o fecha durante a luta.
import * as THREE from 'three';
export const RAIO = 9.5, ALTO = .3, LUZ = '58D0E8';
const PI = Math.PI;
/** Desenha o tablado de base y = 0. Vale no salão e na página de teste. */
export function tablado(o, { raio = RAIO, colunas = true } = {}) {
  const R = raio + .35, n = Math.ceil(R);
  for (let i = -n; i < n; i++) for (let j = -n; j < n; j++) { const x = i + .5, z = j + .5, d = Math.hypot(x, z); if (d < R - .35) o.cx(x, 0, z, 1, ALTO, 1, d < 1.1 ? 'C98A3A' : d < 2.2 ? '3F8C9C' : Math.abs(d - 5.6) < .5 ? '56719F' : (i + j) & 1 ? '3C4A74' : '455483'); }
  for (let i = 0; i < 48; i++) { const a = (i + .5) / 48 * 2 * PI, x = Math.sin(a), z = Math.cos(a), w = 2 * PI * R / 48 + .06; o.cx(x * R, 0, z * R, w, ALTO + .06, .8, i % 4 ? '5F3F26' : 'C98A3A', { ry: a }); o.cx(x * (R - .02), ALTO + .06, z * (R - .02), w, .035, .12, LUZ, { ry: a, brilho: true }); }
  if (colunas) for (let i = 0; i < 12; i++) { const a = (i + .5) / 12 * 2 * PI, x = Math.sin(a) * (R + .3), z = Math.cos(a) * (R + .3); o.cx(x, 0, z, .34, .2, .34, 'C98A3A'); o.cx(x, .2, z, .2, .62, .2, '5F3F26'); o.cx(x, .82, z, .3, .1, .3, 'C98A3A'); o.cx(x, .92, z, .18, .16, .18, LUZ, { brilho: true }); o.colC(x, z, .2, { base: -1, topo: 1.1 }); }
}
/** Cortina de luz: aparece quando a luta começa e mostra até onde dá para ir. */
export function cortina(raio = RAIO) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(raio + .1, raio + .1, 2.6, 64, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: { value: 0 }, k: { value: 0 } },
    vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying vec2 u; uniform float t, k; void main(){ float l = step(.86, fract(u.y * 9. - t * .35)), c = step(.93, fract(u.x * 96.)); float a = (1. - u.y) * (1. - u.y) * (.13 + .22 * l + .16 * c) * k; gl_FragColor = vec4(.42, .88, 1., a); }' }));
  m.position.y = 1.3; m.renderOrder = 4; m.visible = false; let quer = 0;
  return { m, ligar(s) { quer = s ? 1 : 0; }, atualizar(dt) { const u = m.material.uniforms; u.t.value += dt; u.k.value += (quer - u.k.value) * (1 - Math.exp(-5 * dt)); m.visible = u.k.value > .01; }, dispose() { m.geometry.dispose(); m.material.dispose(); m.removeFromParent(); } };
}
