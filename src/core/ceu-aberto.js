// ceu-aberto.js — céu dos cenários ao ar livre: degradê, sol e lua quadrados, estrelas e nuvens em blocos com volume. Uma chamada de desenho.
// Segue a cena sozinho: o horizonte usa a cor da neblina, e o sol fica do lado de onde vem a luz. Neblina escura = noite.
import * as THREE from 'three';
const N = 128;
/** Ruído que se repete, em 0–255 com distribuição igual: nuvens = .3 cobre 30% do céu. */
function ruido() {
  let s = 4711; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, v = new Float32Array(N * N), liso = (t) => t * t * (3 - 2 * t);
  for (const [n, peso] of [[6, 1], [14, .55], [32, .32]]) {
    const g = Float32Array.from({ length: n * n }, r), em = (i, j) => g[(j % n) * n + (i % n)];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const a = x / N * n, b = y / N * n, i = a | 0, j = b | 0, p = liso(a - i), q = liso(b - j); v[y * N + x] += peso * ((em(i, j) * (1 - p) + em(i + 1, j) * p) * (1 - q) + (em(i, j + 1) * (1 - p) + em(i + 1, j + 1) * p) * q); }
  }
  const d = new Uint8Array(N * N); Array.from(v.keys()).sort((a, b) => v[a] - v[b]).forEach((k, i) => { d[k] = i / d.length * 256; });
  const t = new THREE.DataTexture(d, N, N, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}
const FRAG = /* glsl */ `varying vec3 vD; uniform vec3 alto, baixo, sol, corSol, clara, escura; uniform float noite, nuvens; uniform vec2 vento; uniform sampler2D mapa;
const float LADO = 13., BASE = 90., PASSO = 6.;
float h2(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
/** Distância até o centro de um quadrado no céu. */
float quadro(vec3 d, vec3 s){ if (dot(d, s) < .5) return 9.; vec3 r = normalize(cross(vec3(0., 1., .01), s)), c = cross(s, r); return max(abs(dot(d, r)), abs(dot(d, c))); }
/** Anda célula a célula pela camada de nuvens até bater num bloco: dá para ver o fundo e os lados. */
vec4 bloco(vec3 d){
  if (d.y < .045) return vec4(0.);
  float t = BASE / d.y, plano = length(d.xz) + 1e-5, corte = 1. - nuvens; vec2 p = (vento + d.xz * t) / LADO, dir = d.xz / plano, c = floor(p), s = sign(dir), dl = 1. / max(abs(dir), vec2(1e-5));
  vec2 prox = vec2(dir.x > 0. ? c.x + 1. - p.x : p.x - c.x, dir.y > 0. ? c.y + 1. - p.y : p.y - c.y) * dl; float andou = 0., luz = .3;
  for (int i = 0; i < 22; i++) {
    float y = andou * LADO / plano * d.y; if (y > PASSO * 3.) break; float n = texture2D(mapa, (c + .5) / ${N}.).r;
    if (n > corte && y < PASSO * (1. + floor(min(.99, (n - corte) / max(.14, nuvens * .7)) * 3.))) { float longe = t * plano + andou * LADO; return vec4(mix(escura, clara, clamp(luz + .06 * (h2(c) - .5), 0., 1.)), .92 * (1. - smoothstep(500., 1700., longe))); }
    if (prox.x < prox.y) { andou = prox.x; prox.x += dl.x; c.x += s.x; luz = .7 + .3 * step(0., -s.x * sol.x); } else { andou = prox.y; prox.y += dl.y; c.y += s.y; luz = .62 + .3 * step(0., -s.y * sol.z); }
  }
  return vec4(0.);
}
void main(){
  vec3 d = normalize(vD); float y = max(d.y, 0.), dia = 1. - noite, br = max(0., dot(d, sol)); vec3 c = mix(baixo, alto, pow(smoothstep(0., .8, y), .62));
  c += corSol * (pow(br, 8.) * .1 + pow(br, 70.) * .22) * dia;
  if (noite > .02 && d.y > .01) { vec3 a = abs(d); vec2 p = a.y > max(a.x, a.z) ? d.xz / a.y : a.x > a.z ? d.yz / a.x + 5. : d.xy / a.z + 9., g = floor(p * 90.); float e = h2(g); if (e > .992) { vec2 f = fract(p * 90.) - .5; float t = .3 + .7 * h2(g + 4.); c += vec3(.8, .86, 1.) * step(max(abs(f.x), abs(f.y)), .14 + .2 * t) * t * noite * smoothstep(.02, .2, d.y); } }
  float q = quadro(d, sol); c = mix(c, vec3(1., .95, .78), step(q, .05) * dia); c += corSol * .2 * step(q, .075) * dia;
  vec2 lg = floor(vec2(d.x + d.z, d.y) * 80.); c = mix(c, vec3(.8, .86, 1.) * (.86 + .14 * step(.35, h2(lg))), step(q, .04) * noite); c += vec3(.06, .08, .16) * step(q, .058) * noite;
  vec4 n = bloco(d); c = mix(c, n.rgb, n.a); gl_FragColor = vec4(c, 1.);
  #include <colorspace_fragment>
}`;
let MAPA = null;
/** { alto: cor do alto do céu de dia, luz: retorno de iluminar(), nuvens: 0 a 1 }. Devolve a malha; some junto com o grupo em que estiver. */
export function ceuAberto(cena, { alto = 0x4f8fd0, luz, nuvens = .34 } = {}) {
  MAPA ??= ruido(); const v = (x) => ({ value: x }), C = () => new THREE.Color(), topo = new THREE.Color(alto), dia = cena.background.clone(), branco = C().set(0xffffff);
  const u = { alto: v(C()), baixo: v(C()), sol: v(new THREE.Vector3(0, 1, 0)), corSol: v(C()), clara: v(C()), escura: v(C()), noite: v(0), nuvens: v(nuvens), vento: v(new THREE.Vector2(300, 90)), mapa: v(MAPA) };
  // no plano mais distante e depois do que é sólido: o que está coberto não custa nada
  const m = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: u, fragmentShader: FRAG, vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); gl_Position = p.xyww; gl_Position.z *= .999999; }' }));
  m.name = 'ceu'; m.frustumCulled = false; m.renderOrder = 1; m.raycast = () => {}; const brilho = (c) => { const q = c.getHSL({}, THREE.SRGBColorSpace); return q.l; };
  m.onBeforeRender = () => {
    const f = cena.fog?.color ?? cena.background, b = u.baixo.value.copy(f), n = u.noite.value = 1 - THREE.MathUtils.smoothstep(brilho(f), .14, .3), a = u.alto.value;
    for (const k of ['r', 'g', 'b']) a[k] = topo[k] * Math.min(1.25, b[k] / Math.max(.02, dia[k])); a.lerp(b, .12);
    u.sol.value.copy(luz.dir).multiply({ x: 1, y: .58, z: 1 }).normalize(); u.corSol.value.copy(luz.sol.color);
    u.clara.value.copy(b).lerp(branco, .72 * (1 - n)); if (n > 0) u.clara.value.multiplyScalar(1 + n * 1.2); u.escura.value.copy(b).lerp(a, .35).multiplyScalar(1 - .06 * (1 - n)); u.vento.value.x = 300 + performance.now() * .0011; u.nuvens.value = nuvens * (1 - n * .45);
    m.material.uniformsNeedUpdate = true;
  };
  return m;
}
