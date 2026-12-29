// aquecer.js — ensaio geral atrás da cortina: tudo o que a arena pode mostrar é desenhado uma vez no carregamento.
// Sem isso, a placa de vídeo prepara cada material na primeira aparição e a tela trava bem na hora do golpe ou do perigo.
import * as THREE from 'three';
/** Um exemplar de cada tipo de material que só nasce no meio do jogo (perigos, avisos de golpe, rastro da arma, cubinhos). */
function exemplares() {
  const g = new THREE.Group(), cx = new THREE.BoxGeometry(.01, .01, .01), cor = cx.clone(), n = cx.attributes.position.count; cor.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3).fill(1), 3)); const cor4 = cx.clone(); cor4.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 4).fill(1), 4)); cor4.deleteAttribute('normal'); cor4.deleteAttribute('uv');   // o rastro da arma só tem posição e cor
  const B = (o) => new THREE.MeshBasicMaterial(o), L = (o) => new THREE.MeshLambertMaterial(o), T = { transparent: true }, D = { side: THREE.DoubleSide, transparent: true, depthWrite: false };
  for (const m of [B(D), B(T), B({ ...D, fog: false }), B({ toneMapped: false })]) g.add(new THREE.Mesh(cx, m));
  for (const m of [B({ vertexColors: true }), L({ vertexColors: true })]) for (const r of [false, true]) { const o = new THREE.Mesh(cor, m); o.receiveShadow = o.castShadow = r; g.add(o); }
  g.add(new THREE.Mesh(cor4, B({ ...D, vertexColors: true, fog: false })));
  for (const m of [B(), B(T), B(D), L(), L(T)]) { const o = new THREE.InstancedMesh(cx, m, 1); o.setMatrixAt(0, new THREE.Matrix4()); g.add(o); }
  for (const m of [B({ toneMapped: false }), B(), B(T)]) { const o = new THREE.InstancedMesh(cx, m, 1); o.setMatrixAt(0, new THREE.Matrix4()); o.setColorAt(0, new THREE.Color(1, 1, 1)); g.add(o); }
  for (const f of [true, false]) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: f })); s.scale.setScalar(.01); g.add(s); }
  return g;
}
export async function aquecer(jogo, cena, atores = []) {
  // a troca suave entre níveis de detalhe usa uma variação do material: um corpo começa a trocar aqui para ela também ficar pronta
  const longe = jogo.camera.clone(), corpo = atores.find((a) => a.p?.lod)?.p.lod; if (corpo) { jogo.camera.updateMatrixWorld(); corpo.update(jogo.camera); for (const d of [0, 60, 400]) { longe.position.copy(atores.find((a) => a.p?.lod).pos); longe.position.x += d; longe.updateMatrixWorld(); corpo.update(longe); if (corpo.fading) break; } }
  const g = exemplares(), volta = []; jogo.camera.updateMatrixWorld(); g.position.copy(jogo.camera.position); cena.add(g);
  // tudo visível por um quadro; as luzes ficam como estão, porque mudar a quantidade delas refaz todos os materiais
  cena.traverse((o) => { if (o.isLight) return; volta.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; });
  try { await jogo.render.compileAsync(cena, jogo.camera); jogo.render.render(cena, jogo.camera); } catch (e) { console.warn('ensaio da arena', e); }
  for (const [o, v, f] of volta) { o.visible = v; o.frustumCulled = f; }
  jogo.segurarProgramas(); g.removeFromParent(); g.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); o.isInstancedMesh && o.dispose(); });
}
