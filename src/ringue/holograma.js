// holograma.js — corpo de luz: translúcido, com linhas que sobem, e que se desfaz em pedacinhos. Um material por holograma, com o mesmo programa.
import * as THREE from 'three';
export const CORES_HOLO = ['#9ff4ff', '#4fc8ea', '#2b86c9', '#e8ffff'], CORES_ALIADO = ['#ffe9a8', '#f0a63a', '#c9772b', '#fff6dd'];
const tempo = { value: 0 };
export const passarTempo = (dt) => { tempo.value = (tempo.value + dt) % 1000; };
export class Holograma {
  constructor(ator, { aliado = false } = {}) {
    this.ator = ator; this.u = { uT: tempo, uSome: { value: 1 }, uOp: { value: .8 }, uBrilho: { value: 0 }, uA: { value: new THREE.Color(aliado ? 0x8a4a10 : 0x0d4f8c) }, uB: { value: new THREE.Color(aliado ? 0xffe2a0 : 0xa8fbff) } };
    const m = this.m = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true }); m.customProgramCacheKey = () => 'holograma';
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vHolo;').replace('#include <project_vertex>', '#include <project_vertex>\nvHolo = (modelMatrix * vec4(transformed, 1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vHolo; uniform float uT, uSome, uOp, uBrilho; uniform vec3 uA, uB;').replace('#include <dithering_fragment>', `
        vec3 grao = floor(vHolo * 13.); float acaso = fract(sin(dot(grao, vec3(12.98, 78.23, 37.71))) * 43758.5453); if (acaso < uSome) discard;
        float tom = dot(diffuseColor.rgb, vec3(.3, .59, .11)), luz = dot(gl_FragColor.rgb, vec3(.33)), linha = .74 + .26 * step(.4, fract(vHolo.y * 15. - uT * 1.1)), faixa = smoothstep(.05, .0, abs(fract(vHolo.y * .32 - uT * .3) - .5));
        vec3 cor = mix(uA, uB, clamp(tom * 1.1 + luz * .55 + faixa * .3 + uBrilho, 0., 1.)); if (acaso < uSome + .14 && uSome > 0.) cor = vec3(1.);
        gl_FragColor = vec4(cor * linha, clamp(uOp * (.82 + .18 * linha) + uBrilho * .3, 0., 1.));`);
    };
    this.par = [m, m]; this.pintar();
  }
  /** O motor refaz as malhas a cada troca de arma: pinta de novo. */
  pintar() { this.ator.grupo.traverse((o) => { if (o.isMesh && o.material !== this.par) { o.material = this.par; o.castShadow = o.receiveShadow = false; } }); }
  dispose() { this.m.dispose(); }
}
