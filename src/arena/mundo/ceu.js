// ceu.js — sol, lua, estrelas, nuvens em blocos, neblina, clima com partículas. Tudo guiado por partida.hora e mundo.clima.
import * as THREE from 'three';
import { iluminar } from '../../core/luz.js';
import { limitar, suave } from '../../core/util.js';
const C = (h) => new THREE.Color('#' + h), misto = (a, b, t, s = new THREE.Color()) => s.copy(a).lerp(b, t);
//            luz    cinza  nuvens  neblina(x)  cor da névoa        partículas
const CLIMAS = {
  limpo: { luz: 1, cinza: 0, nuvens: .42, nev: 1, cor: null, parte: null }, chuva: { luz: .5, cinza: .62, nuvens: .95, nev: .62, cor: C('76858F'), parte: 'chuva' }, neve: { luz: .66, cinza: .5, nuvens: .9, nev: .42, cor: C('C9D4DE'), parte: 'neve' },
  areia: { luz: .62, cinza: .75, nuvens: .7, nev: .32, cor: C('C99A5E'), parte: 'areia' }, nevoa: { luz: .62, cinza: .6, nuvens: .8, nev: .42, cor: C('A9B5AC'), parte: 'nevoa' },
};
const PARTES = {
  chuva: { n: 2600, vel: [1.5, -19, .6], caixa: [30, 18, 30], tam: .62, fino: .045, cor: C('B8CCDC'), a: .5 }, neve: { n: 2200, vel: [1.6, -1.9, .8], caixa: [34, 16, 34], tam: .085, fino: .5, cor: C('FFFFFF'), a: .95 },
  areia: { n: 2600, vel: [13, -.7, 4], caixa: [34, 11, 34], tam: .1, fino: .5, cor: C('FFE3B0'), a: .95 }, nevoa: { n: 110, vel: [.7, .02, .3], caixa: [46, 7, 46], tam: 5.5, fino: .5, cor: C('C8D2C8'), a: .055, mole: 1 },
  vagalume: { n: 120, vel: [.25, .12, .2], caixa: [38, 5, 38], tam: .075, fino: .5, cor: C('D8F27A'), a: 1, pisca: 1 },
};
export function criarCeu(m, jogo) {
  const B = m.d.B, cena = m.cena, L = iluminar(cena, { fundo: '#' + B.ceu.baixo, neblina: [...B.neblina], area: 34, ambiente: 1.6 });
  const dia = { alto: C(B.ceu.alto), baixo: C(B.ceu.baixo), luz: C(m.d.id === 'deserto' ? 'FFE7BE' : m.d.id === 'gelo' ? 'F4F6FF' : 'FFF1D6'), hc: C('C9DCF4'), hs: C(m.d.id === 'gelo' ? 'A9BACB' : m.d.id === 'deserto' ? 'A8845C' : '6E6A54') };
  const cre = { alto: C('3D4482'), baixo: C('E58B5C'), luz: C('FFA35C'), hc: C('9A86B8'), hs: C('6A4E48') }, noi = { alto: C('0A0F30'), baixo: C('27315E'), luz: C('A6BCFF'), hc: C('7088CC'), hs: C('4A5078') };
  const u = { alto: { value: new THREE.Color() }, baixo: { value: new THREE.Color() }, sol: { value: new THREE.Vector3() }, lua: { value: new THREE.Vector3() }, estrelas: { value: 0 }, tempo: { value: 0 }, nuvens: { value: .4 }, corNuvem: { value: new THREE.Color() }, corSol: { value: C('FFE0A0') }, ocaso: { value: 0 } };
  const gC = new THREE.SphereGeometry(480, 40, 24), mC = new THREE.ShaderMaterial({ uniforms: u, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 vD; uniform vec3 alto, baixo, sol, lua, corNuvem, corSol; uniform float estrelas, tempo, nuvens, ocaso;
float h2(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
vec2 disco(vec3 d, vec3 s){ vec3 r = normalize(cross(vec3(0., 1., .01), s)), c = cross(s, r); return vec2(dot(d, r), dot(d, c)) / max(.001, dot(d, s)); }
void main(){ vec3 d = normalize(vD); float y = max(d.y, 0.); vec3 c = mix(baixo, alto, pow(smoothstep(0., .75, y), .7));
  float ps = max(0., dot(d, sol)); c += corSol * (pow(ps, 9.) * .22 * (.4 + ocaso) + pow(ps, 90.) * .3) * step(-.12, sol.y);
  if (estrelas > .01 && d.y > .01) { vec3 a = abs(d); vec2 p = a.y > max(a.x, a.z) ? d.xz / a.y : a.x > a.z ? d.yz / a.x + 5. : d.xy / a.z + 9.; vec2 g = floor(p * 90.); float e = h2(g); if (e > .9925) { vec2 f = fract(p * 90.) - .5; float t = .3 + .7 * h2(g + 4.); c += mix(vec3(.75, .82, 1.), vec3(1., .86, .62), h2(g + 9.)) * step(max(abs(f.x), abs(f.y)), .16 + .2 * t) * t * estrelas * smoothstep(.02, .2, d.y) * (.7 + .3 * sin(tempo * 2. + e * 9000.)); } }
  // sol e lua quadrados, em blocos
  if (dot(d, sol) > .9) { vec2 q = disco(d, sol); float b = max(abs(q.x), abs(q.y)); c = mix(c, vec3(1., .93, .74) * 1.5, step(b, .052) * smoothstep(-.1, .0, d.y)); c += corSol * .25 * step(b, .078); }
  if (dot(d, lua) > .9) { vec2 q = disco(d, lua); float b = max(abs(q.x), abs(q.y)); vec2 g = floor((q + .05) * 90.); c = mix(c, mix(vec3(.62, .68, .86), vec3(.95, .96, 1.), step(.36, h2(g))), step(b, .046) * estrelas); c += vec3(.25, .32, .6) * .35 * step(b, .066) * estrelas; }
  if (d.y > .035) { vec2 p = d.xz / (d.y + .12) * 7. + tempo * vec2(.035, .012); vec2 g = floor(p * 3.) / 3.; float n = n2(g * .55) * .65 + n2(g * 1.4 + 7.) * .35; float k = smoothstep(1. - nuvens, 1.04 - nuvens * .8, n); vec2 g2 = floor((p + sol.xz * .5) * 3.) / 3.; float som = n2(g2 * .55) * .65 + n2(g2 * 1.4 + 7.) * .35; c = mix(c, corNuvem * (1.04 - max(0., som - .4) * .5), k * .8 * smoothstep(.035, .22, d.y)); }
  gl_FragColor = vec4(c, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` }), ceu = new THREE.Mesh(gC, mC); ceu.frustumCulled = false; ceu.renderOrder = -10; cena.add(ceu); cena.background = null;
  // ---- partículas: uma nuvem de pontos que segue a câmera
  const NP = 2600, pr = new Float32Array(NP * 3), sr = new Float32Array(NP); for (let i = 0; i < NP; i++) { pr[i * 3] = Math.random(); pr[i * 3 + 1] = Math.random(); pr[i * 3 + 2] = Math.random(); sr[i] = Math.random(); }
  const gP = new THREE.BufferGeometry(); gP.setAttribute('position', new THREE.BufferAttribute(pr, 3)); gP.setAttribute('s', new THREE.BufferAttribute(sr, 1));
  const uP = { desl: { value: new THREE.Vector3() }, caixa: { value: new THREE.Vector3(1, 1, 1) }, cam: { value: new THREE.Vector3() }, tam: { value: .1 }, fino: { value: .5 }, cor: { value: new THREE.Color() }, a: { value: 0 }, escala: { value: 700 }, mole: { value: 0 }, pisca: { value: 0 }, tempo: u.tempo };
  const mP = new THREE.ShaderMaterial({ uniforms: uP, transparent: true, depthWrite: false,
    vertexShader: `attribute float s; uniform vec3 desl, caixa, cam; uniform float tam, escala, tempo, pisca, mole; varying float vA;
void main(){ vec3 p = position * caixa + desl * (.75 + s * .5); p.x += sin(tempo * .9 + s * 40.) * .35; p = mod(p - cam, caixa) - caixa * .5; float borda = 1. - smoothstep(.36, .5, max(abs(p.x) / caixa.x, abs(p.z) / caixa.z)); vA = borda * mix(1., .5 + .5 * sin(tempo * (1. + s * 2.) + s * 90.), pisca);
  vec4 mv = viewMatrix * vec4(p + cam, 1.); vA *= mix(1., smoothstep(2., 9., -mv.z), mole); gl_PointSize = min(700., tam * (.7 + s * .6) * escala / max(.3, -mv.z)); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 cor; uniform float a, fino, mole; varying float vA; void main(){ vec2 q = abs(gl_PointCoord - .5); if (q.x > fino) discard; float m = mole > .5 ? smoothstep(.5, .05, length(q)) : 1.; gl_FragColor = vec4(cor, a * vA * m);
  #include <colorspace_fragment>
}` }), pontos = new THREE.Points(gP, mP); pontos.frustumCulled = false; pontos.renderOrder = 6; cena.add(pontos);
  let parte = null, forca = 0, raio = 0; const est = { luz: 1, cinza: 0, nuvens: .42, nev: 1, cor: C(B.ceu.baixo), parte: null }; let alvo = CLIMAS.limpo, vel = 1; const tmp = new THREE.Color(), tmp2 = new THREE.Color(), vx = new THREE.Vector3(), branco = C('FFFFFF');
  const usarParte = (n) => { parte = n; const p = PARTES[n]; if (!p) return; uP.caixa.value.set(...p.caixa); uP.tam.value = p.tam; uP.fino.value = p.fino; uP.mole.value = p.mole || 0; uP.pisca.value = p.pisca || 0; gP.setDrawRange(0, p.n); };
  return {
    luz: L,
    clima(c, dur = 6) { alvo = CLIMAS[c] || CLIMAS.limpo; vel = dur > .05 ? 1 / dur : 1e3; },
    atualizar(dt, hora, foco, cam, abrigado) {
      const k = Math.min(1, dt * vel * 2.2 || (vel > 100 ? 1 : 0)); for (const q of ['luz', 'cinza', 'nuvens', 'nev']) est[q] += (alvo[q] - est[q]) * k; if (alvo.cor) est.cor.lerp(alvo.cor, k);
      // sol de 5h30 a 19h30; a lua ocupa o resto
      const td = (hora - 5.5) / 14, tn = (((hora - 19.5) + 24) % 24) / 10, as = td * Math.PI, S = u.sol.value.set(Math.cos(as) * .92, Math.sin(as), .42).normalize(); if (td < 0 || td > 1) S.y = -Math.abs(S.y) - .02; const al = tn * Math.PI, U = u.lua.value.set(Math.cos(al) * .8, Math.max(-.3, Math.sin(al)), -.5).normalize();
      const claro = suave(limitar((S.y + .02) / .3, 0, 1)), D = suave(limitar((S.y + .1) / .32, 0, 1)), oc = Math.exp(-(((S.y - .04) / .17) ** 2)) * (1 - est.cinza * .8), noite = 1 - D; u.ocaso.value = oc; u.estrelas.value = limitar(noite * 1.25 - .2, 0, 1) * (1 - est.cinza * .85); m.visual?.noite(noite);
      const mix3 = (n, s) => misto(misto(noi[n], dia[n], D, tmp), cre[n], oc * .85, s); mix3('alto', u.alto.value); mix3('baixo', u.baixo.value);
      if (est.cinza > .01) { const b = .13 + .87 * D; tmp2.copy(est.cor).multiplyScalar(b); u.alto.value.lerp(misto(tmp2, noi.alto, .25, tmp), est.cinza * .85); u.baixo.value.lerp(tmp2, est.cinza); }
      u.corNuvem.value.copy(u.baixo.value).lerp(branco, D * .55 * (1 - est.cinza)); u.nuvens.value = est.nuvens; u.tempo.value += dt; cena.fog.color.copy(u.baixo.value); m.serras?.mat.color.copy(u.baixo.value); 
      const dn = 1 - noite * .28; cena.fog.near = B.neblina[0] * est.nev * dn; cena.fog.far = Math.max(62, B.neblina[1] * est.nev * dn);
      // luz: troca sol ↔ lua quando ambos estão fracos
      const usaSol = S.y > -.01, fs = usaSol ? 2.7 * claro : 1.5 * suave(limitar(U.y / .22, 0, 1)); mix3('luz', L.sol.color); if (!usaSol) L.sol.color.copy(noi.luz); L.sol.intensity = fs * est.luz; L.dir.copy(usaSol ? S : U); L.dir.y = Math.max(.2, L.dir.y); L.dir.normalize();
      mix3('hc', L.hemi.color); mix3('hs', L.hemi.groundColor); L.hemi.intensity = (2.5 + noite * .9) * (.55 + est.luz * .45);
      // relâmpagos na chuva forte
      if (alvo === CLIMAS.chuva && !m.semRaios && Math.random() < dt * .045) { raio = 1; jogo?.audio?.chiado?.(160, 2.2, { f2: 50, tipo: 'lowpass', vol: .22, em: .5 + Math.random(), ataque: .15 }); } if (raio > 0) { raio = Math.max(0, raio - dt * 3.2); L.hemi.intensity += (raio > .55 || (raio < .35 && raio > .1) ? 2.4 : .3) * raio; }
      L.seguir(foco); ceu.position.copy(cam.position);
      // partículas: some a antiga, entra a nova
      let quer = alvo.parte; if (!quer && noite > .75 && B.dia > 12 && m.d.id !== 'deserto') quer = 'vagalume'; if (parte !== quer) { forca = Math.max(0, forca - dt * .9 - (vel > 100 ? 1 : 0)); if (!forca) usarParte(quer); } else if (parte) forca = Math.min(1, forca + dt * .5 + (vel > 100 ? 1 : 0));
      pontos.visible = !!parte && forca > 0; if (pontos.visible) { const p = PARTES[parte]; uP.desl.value.addScaledVector(vx.set(...p.vel), dt); uP.cam.value.copy(cam.position); if (parte !== 'nevoa') uP.cam.value.y += 2; uP.escala.value = jogo.render.domElement.height / 2 / Math.tan(cam.fov * Math.PI / 360); uP.a.value = p.a * forca * (abrigado ? .15 : 1); uP.cor.value.copy(p.cor); if (parte !== 'vagalume') uP.cor.value.multiplyScalar(.35 + .65 * D); }
    },
    sair() { gC.dispose(); mC.dispose(); gP.dispose(); mP.dispose(); L.sol.dispose(); L.sol.shadow.map?.dispose(); },
  };
}
