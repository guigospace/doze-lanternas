// cenario.js — ponte com o guigo-voxel-world-creator: gera uma peça (ou um conjunto) do pacote em geometria simples, pronta para juntar na malha da cena,
// com colisores, luzes e partes que giram. Medidas em metros, frente em +Z, base em y = 0.
import { createWorld, resolveScene, compileLayers, compileBlueprint, lightBlueprint, collisionBoxes, solidBlueprint, isSoftAsset, localAnchors, defineTexture, hasTexture } from 'guigo-voxel-world-creator';
import { Color } from 'three';
import { mix, darken } from 'guigo-voxel-engine';

/** Pás e rodas que giram não barram ninguém. */
const semGiro = (b) => ({ ...b, parts: b.parts.filter((p) => p.motion?.kind !== 'spin') });
const CACHE = new Map(), GRAU = Math.PI / 180;
/** Celular: prédios e árvores com metade do detalhe. */
export const LEVE = !!globalThis.matchMedia?.('(pointer: coarse)').matches;

/** Fecha os vãos sem saída para fora (o interior de casas de porta fechada): ninguém vê, então não vira triângulo. */
export function fecharMiolo(g) {
  let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9; const P = [];
  g.each((x, y, z) => { P.push(x, y, z); if (x < x0) x0 = x; if (y < y0) y0 = y; if (z < z0) z0 = z; if (x > x1) x1 = x; if (y > y1) y1 = y; if (z > z1) z1 = z; });
  if (!P.length) return g; const X = x1 - x0 + 3, Y = y1 - y0 + 3, Z = z1 - z0 + 3; if (X * Y * Z > 2e7) return g;
  const c = new Uint8Array(X * Y * Z), id = (x, y, z) => (x * Y + y) * Z + z, dx = Y * Z, dy = Z; for (let i = 0; i < P.length; i += 3) c[id(P[i] - x0 + 1, P[i + 1] - y0 + 1, P[i + 2] - z0 + 1)] = 1;
  const f = new Int32Array(X * Y * Z); let n = 1; f[0] = 0; c[0] = 2;
  while (n) {
    const k = f[--n], z = k % Z, y = ((k / Z) | 0) % Y, x = (k / dx) | 0;
    if (x > 0 && !c[k - dx]) { c[k - dx] = 2; f[n++] = k - dx; } if (x < X - 1 && !c[k + dx]) { c[k + dx] = 2; f[n++] = k + dx; }
    if (y > 0 && !c[k - dy]) { c[k - dy] = 2; f[n++] = k - dy; } if (y < Y - 1 && !c[k + dy]) { c[k + dy] = 2; f[n++] = k + dy; }
    if (z > 0 && !c[k - 1]) { c[k - 1] = 2; f[n++] = k - 1; } if (z < Z - 1 && !c[k + 1]) { c[k + 1] = 2; f[n++] = k + 1; }
  }
  const cor = [.02, .02, .02]; for (let k = 0; k < c.length; k++) if (!c[k]) g.set(((k / dx) | 0) + x0 - 1, (((k / Z) | 0) % Y) + y0 - 1, (k % Z) + z0 - 1, cor);
  return g;
}

/**
 * Peça do pacote. Devolve { geo, giros: [{ geo, eixo, centro, vel }], caixas(res), ancoras, tam } — tudo guardado: a mesma peça com os mesmos parâmetros sai pronta na segunda vez.
 * f = redução (2 = voxels do dobro do tamanho); oco: true mantém o interior (peças em que se entra).
 */
function modelo(m, { f = 1, oco = false } = {}) {
  const k = `${m.key}|${f}|${oco}`; let r = CACHE.get(k); if (r) return r;
  const bp0 = m.blueprint(), bp = f > 1 ? lightBlueprint(bp0) : bp0, s = bp.voxelSize, c = compileLayers(bp, { seed: m.seed, edits: m.edits }), gira = c.moving.filter((l) => l.motion.kind === 'spin');
  for (const l of c.moving) if (l.motion.kind !== 'spin') l.grid.each((x, y, z, _id, brilho) => { c.still.has(x, y, z) || c.still.set(x, y, z, corDe(l.grid, x, y, z), brilho); });
  const red = (q) => (f > 1 ? q.reduce(f) : q), geo = (q) => red(q).geometry(s * f), base = red(c.still), g = (oco ? base : fecharMiolo(base)).geometry(s * f);   // reduz antes de fechar: o miolo escuro não mancha portas e vidros
  r = {
    geo: g, tam: s * f, asset: m.asset, ancoras: localAnchors(bp0),
    giros: gira.map((l) => ({ geo: geo(l.grid), eixo: l.motion.axis, centro: l.motion.center.map((v) => v * s), vel: l.motion.speed * GRAU })),
    /** Caixas sólidas em metros (folhagem, chama e enfeite mole não contam). */
    caixas(res = .5) { this._cx ??= new Map(); if (!this._cx.has(res)) this._cx.set(res, isSoftAsset(m.asset) ? [] : collisionBoxes(compileBlueprint(semGiro(solidBlueprint(bp0)), { seed: m.seed, edits: m.edits }), s, { resolution: res })); return this._cx.get(res); },
  };
  CACHE.set(k, r); return r;
}
// a grade do pacote só entrega a cor pelo identificador compactado; esta leitura passa pelos voxels do motor
const LIDOS = new WeakMap();
function corDe(grade, x, y, z) { let v = LIDOS.get(grade); if (!v) LIDOS.set(grade, v = grade.toVoxels()); return v.get(x, y, z)?.color ?? [1, 1, 1]; }

const CENAS = new Map();
/** Lista de { modelo, x, y, z, rot (rad), esc } de um gerador: uma peça só ou, nos conjuntos (cômodo, acampamento…), várias. */
export function gerar(asset, params = {}, op = {}) {
  const k = asset + JSON.stringify(params); let l = CENAS.get(k);
  if (!l) { const doc = createWorld({ name: asset }); doc.nodes.push({ id: 'p', asset, params, position: [0, 0, 0] }); CENAS.set(k, l = resolveScene(doc).models); }
  return l.map((m) => ({ modelo: modelo(m, op), x: m.transform.position[0], y: m.transform.position[1], z: m.transform.position[2], rot: m.transform.rotation * GRAU, esc: m.transform.scale ?? 1 }));
}
/** Texturas do pacote nas cores do lugar: material('telha', 'C8553D') devolve o nome para usar em wallTexture, roofTexture, leaves… */
const PADROES = {
  reboco: ['blotches', { size: 7, accentChance: .02 }, .9], telha: ['shingles', {}, .55], palha: ['fibers', { length: 5 }, .68], tabua: ['planks', {}, .55], tijolo: ['bricks', { width: 6, height: 3 }, .68], tora: ['planks', { width: 4, length: 40 }, .52], folha: ['blotches', { size: 4, accentChance: .03 }, .72], pano: ['blotches', { size: 3, accentChance: .01 }, .88],
};
export function material(tipo, cor) {
  if (Array.isArray(cor)) cor = new Color(...cor).getHexString();   // mix() e darken() devolvem lista
  const id = `${tipo}_${cor.replace('#', '')}`.toLowerCase(); if (hasTexture(id)) return id; const [pattern, options, esc] = PADROES[tipo], h = (c) => '#' + (Array.isArray(c) ? new Color(...c).getHexString() : String(c).replace('#', ''));
  defineTexture({ id, pattern, colors: [darken(cor, .92), cor, mix(cor, 'FFFFFF', .1)].map(h), accent: h(darken(cor, esc)), options }); return id;
}
/** A peça como voxels do motor ({ v, s }), para quem monta os próprios níveis de detalhe (a arena). semMiolo tira o que ninguém vê; so/fora = nomes de partes a manter/tirar. */
export function voxels(asset, params = {}, { so = null, fora = null, semMiolo = false } = {}) {
  const doc = createWorld({ name: asset }); doc.nodes.push({ id: 'p', asset, params, position: [0, 0, 0] }); const m = resolveScene(doc).models[0], b = m.blueprint();
  const bp = so || fora ? { ...b, parts: b.parts.filter((p) => (so ? so.includes(p.name) : !fora.includes(p.name))) } : b; let v;
  if (semMiolo) { const c = compileLayers(bp, { seed: m.seed }); if (!c.moving.length) v = fecharMiolo(c.still).toVoxels(); }
  return { v: v ?? compileBlueprint(bp, { seed: m.seed }), s: b.voxelSize };
}
