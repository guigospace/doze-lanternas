// Toda ponte dos distritos dá passagem: ninguém fica preso no meio nem nas duas pontas, e nada atravessa o caminho.
import test from 'node:test'; import assert from 'node:assert/strict';
import * as THREE from 'three';
import { MundoDistrito, Obra } from '../src/capitulos/distrito/obra.js';
import * as P from '../src/capitulos/distrito/pecas.js';
import { farolDoDistrito } from '../src/capitulos/distrito/farois.js';
import { DISTRITOS } from '../src/dados/distritos.js';
const RAIO = .28, ALTO = 1.7, SOBRA = 1.1;   // corpo do jogador; quanto se confere além de cada ponta
/** Obra que lembra das caixas desenhadas, para achar o que aparece no caminho mesmo sem barrar. */
class ObraVista extends Obra {
  constructor(...a) { super(...a); this.vistas = []; }
  cx(x, y, z, w, h, d, cor, op = {}) { const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(op.rx || 0, op.ry || 0, op.rz || 0)).setPosition(x, y + h / 2, z).premultiply(this.M); this.vistas.push({ i: m.invert(), H: [w / 2, h / 2, d / 2], cor, p: this.ponto(x, y, z) }); return super.cx(x, y, z, w, h, d, cor, op); }
  geo(g, x = 0, y = 0, z = 0, rot = 0, esc = 1) { g.computeBoundingBox(); const b = g.boundingBox, c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3()), m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rot, 0)), new THREE.Vector3(esc, esc, esc)).premultiply(this.M).multiply(new THREE.Matrix4().makeTranslation(c.x, c.y, c.z)); this.vistas.push({ i: m.invert(), H: [s.x / 2, s.y / 2, s.z / 2], cor: 'objeto', p: this.ponto(x, y, z) }); return super.geo(g, x, y, z, rot, esc); }
}
async function montar(d) {
  const def = (await import(`../src/capitulos/distrito/cenarios/d${String(d.id).padStart(2, '0')}.js`)).default, cena = new THREE.Scene(), mundo = new MundoDistrito(def.mundo), o = new ObraVista(cena, mundo); o.festa = new Obra(cena, null, { bloco: 0 });
  def.construir(o, { cena }); const pr = { y: mundo.alturaEm(def.praca.x, def.praca.z), ...def.praca };
  o.em(pr.x, pr.z, pr.rot, () => P.palanque(o, d.cores, { cor: def.palanque }), pr.y); farolDoDistrito(o, mundo, d, pr); o.em(def.sino.x, def.sino.z, def.sino.rot, () => P.sino(o), pr.y);
  for (const p of def.postos) o.em(p.x, p.z, p.rot, () => p.fazer(o), p.y ?? mundo.alturaEm(p.x, p.z));
  for (const m of def.moradores) if (m.faz !== 'anda') { const y = mundo.chaoEm(m.x, m.z); mundo.circulo(m.x, m.z, .26, { base: y - 1, topo: y + 1.7 }).nome = m.nome; }
  return { mundo, o };
}
const lugar = (p, t, u) => { const dx = p.b[0] - p.a[0], dz = p.b[1] - p.a[1], n = Math.hypot(dx, dz), k = Math.min(1, Math.max(0, t / n)); return { x: p.a[0] + dx / n * t + dz / n * u, z: p.a[1] + dz / n * t - dx / n * u, y: p.y0 + (p.y1 - p.y0) * k, n }; };
/** Anda em linha reta de uma ponta à outra, como quem só segura para a frente. Devolve quanto faltou (0 = chegou). */
function atravessar(mundo, p, volta, u) {
  const n = lugar(p, 0, 0).n, q = volta ? { ...p, a: p.b, b: p.a, y0: p.y1, y1: p.y0 } : p, s = lugar(q, -.8, u), fim = lugar(q, n + .8, u), pos = { x: s.x, z: s.z, y: mundo.chaoEm(s.x, s.z, s.y + .3) }, dx = (fim.x - s.x) / (n + 1.6), dz = (fim.z - s.z) / (n + 1.6);
  for (let i = 0; i < 60 * 12; i++) { pos.x += dx * 4 / 60; pos.z += dz * 4 / 60; mundo.resolver(pos, RAIO, ALTO); pos.y = mundo.chaoEm(pos.x, pos.z, pos.y); if ((fim.x - pos.x) * dx + (fim.z - pos.z) * dz <= .15) return 0; }
  return (fim.x - pos.x) * dx + (fim.z - pos.z) * dz;
}
function obstaculos(mundo, o, p) {
  const l = new Set(), n = lugar(p, 0, 0).n, v = new THREE.Vector3();
  for (let t = -SOBRA; t <= n + SOBRA; t += .1) for (const u of [-.4, -.2, 0, .2, .4]) {
    const q = lugar(p, t, u), h = mundo.chaoEm(q.x, q.z, q.y + .1);
    for (const c of mundo.perto(q.x, q.z, RAIO)) if (c.topo > h + mundo.degrau && c.base < h + ALTO && mundo.dentro(c, q.x, q.z, RAIO * .95)) l.add(`barra ${c.nome || ''}(${c.x.toFixed(1)}, ${c.z.toFixed(1)}) ${c.r ? 'raio ' + c.r : c.w.toFixed(1) + ' x ' + c.d.toFixed(1)}`);
    for (const y of [.15, .5, .9, 1.3, 1.6]) for (const b of o.vistas) { if (Math.max(...b.H) < .13 || Math.abs(b.p.x - q.x) > 9 || Math.abs(b.p.z - q.z) > 9) continue; v.set(q.x, h + y, q.z).applyMatrix4(b.i); if (Math.abs(v.x) < b.H[0] && Math.abs(v.y) < b.H[1] && Math.abs(v.z) < b.H[2]) l.add(`aparece (${b.p.x.toFixed(1)}, ${b.p.y.toFixed(1)}, ${b.p.z.toFixed(1)}) ${b.H.map((x) => (x * 2).toFixed(2)).join(' x ')} ${b.cor}`); }
  } return [...l];
}
for (const d of DISTRITOS) test(`pontes de ${d.nome}`, async () => {
  const { mundo, o } = await montar(d), ruins = [];
  for (const p of o.pontes ?? []) {
    const nome = `(${p.a.map((x) => x.toFixed(1))}) → (${p.b.map((x) => x.toFixed(1))})`, preso = [];
    for (const volta of [false, true]) for (const u of [-.3, 0, .3]) { const f = atravessar(mundo, p, volta, u); if (f > 0) preso.push(`${volta ? 'volta' : 'ida'} ${u}: faltou ${f.toFixed(1)} m`); }
    const obs = obstaculos(mundo, o, p); if (preso.length || obs.length) ruins.push([nome, ...preso, ...obs].join('\n    '));
  }
  assert.equal(ruins.length, 0, `${ruins.length} de ${o.pontes?.length ?? 0} com problema:\n  ` + ruins.join('\n  '));
});
// ---- a Ponte Sem Rumo, na arena
const { gerarArena } = await import('../src/arena/mundo/gerar.js'), { MundoArena } = await import('../src/arena/mundo/index.js');
test('Ponte Sem Rumo: dá para subir, passar pela caixa e descer do outro lado', () => {
  let vistas = 0; const ruins = [];
  for (const bioma of ['floresta', 'pantano', 'ilhas', 'ruinas']) for (let k = 0, n = 0; k < 14 && n < 3; k++) {
    const d = gerarArena({ semente: `p${k}`, bioma }), m = d.marcos.find((x) => x.tipo === 'ponte'); if (!m) continue; n++; vistas++;
    const mundo = new MundoArena({}, d); for (const c of d.caixas) mundo.caixa(c.x, c.z, .95, .65, { base: c.y - .5, topo: c.y + .62, rot: c.rot });   // como em criarMundo
    const p = { a: [m.x - 9.6, m.z], b: [m.x + 9.6, m.z], y0: m.y, y1: m.y };
    for (const volta of [false, true]) for (const z of [-1.1, -.5, 0]) { const u = volta ? z : -z, f = atravessar(mundo, p, volta, u); if (f > 0) ruins.push(`${bioma} p${k} ${volta ? 'volta' : 'ida'} z ${z}: faltou ${f.toFixed(1)} m`); }
  }
  assert.ok(vistas >= 6, `só ${vistas} pontes sorteadas`); assert.equal(ruins.length, 0, ruins.join('\n'));
});
