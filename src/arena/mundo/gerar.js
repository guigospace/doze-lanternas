// gerar.js — gera a arena como dados puros (sem malhas): relevo em degraus, água, marcos, plantas e recursos. Mesma semente, mesmo mapa.
// Grade de 1 m, altura em unidades de 0,2 m. O relevo base sobe no máximo 2 unidades por célula (degrau andável, também na diagonal);
// por cima entram patamares com penhasco, ligados ao resto por rampas.
import { sorteador, limitar, suave, mistura } from '../../core/util.js';
import { BIOMAS, IDS_BIOMAS, PLANTAS, RECURSOS, MULT_RECURSOS } from './biomas.js';
import { MARCOS } from './marcos-dados.js';
import { FAROL, CAIXAS_TOPO } from './farol-dados.js';
export const N = 340, H = N / 2, PASSO = .2, RAIO = 148, NIVEL_AGUA = -.1, FUNDO = -6, ANDA = 2;
export const RAIO_COROA = 34, RAIO_PEDESTAIS = 26, ALT_COROA = 10;
export const celula = (x, z) => { const i = Math.floor(x + H), j = Math.floor(z + H); return i < 0 || j < 0 || i >= N || j >= N ? -1 : j * N + i; };
/** Ruído de valor 2D 0..1 com semente. */
export function criarRuido(s) {
  const h = (i, j) => { let a = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(s, 1274126177) | 0; a = Math.imul(a ^ a >>> 13, 1274126177); return ((a ^ a >>> 16) >>> 0) / 4294967296; };
  const n = (x, z, e) => { x /= e; z /= e; const i = Math.floor(x), j = Math.floor(z), u = suave(x - i), v = suave(z - j), a = h(i, j), b = h(i + 1, j), c = h(i, j + 1), d = h(i + 1, j + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
  n.fbm = (x, z, e) => (n(x, z, e) + n(x + 91, z - 37, e / 2.1) * .5 + n(x - 53, z + 71, e / 4.3) * .25) / 1.75;
  n.h = h; return n;
}
export function gerarArena({ semente, bioma } = {}) {
  const r = sorteador(`${semente}-arena`), sorteado = r.de(IDS_BIOMAS), id = BIOMAS[bioma] ? bioma : sorteado, B = BIOMAS[id];
  const ru = criarRuido(r.int(1, 1e9)), rb = criarRuido(r.int(1, 1e9));
  // ---- sub-regiões: 6 a 7 focos em volta, com 2 ou 3 tipos
  const nomes = r.embaralhar(Object.keys(B.sub)).slice(0, r.chance(.7) ? 3 : 2), subs = nomes.map((n) => ({ id: n, ...B.sub[n] }));
  const kf = r.int(6, 7), a0 = r() * 7, focos = [];
  for (let k = 0; k < kf; k++) { const a = a0 + (k + r.entre(-.2, .2)) / kf * Math.PI * 2, d = r.entre(70, 105); focos.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, s: k % subs.length }); }
  // ---- marcos espalhados por ângulo; prédios só nas ruínas
  const marcos = [], am = r() * 7, tipos = escolherMarcos(r, id, r.int(6, 7)), nm = tipos.length;
  for (let k = 0; k < nm; k++) {
    const a = am + (k + r.entre(-.18, .18)) / nm * Math.PI * 2, d = k % 2 ? r.entre(108, 126) : r.entre(70, 92), m = MARCOS[tipos[k]];
    marcos.push({ tipo: tipos[k], nome: m.nome, x: Math.round(Math.cos(a) * d), z: Math.round(Math.sin(a) * d), raio: m.raio, rot: m.gira === false ? 0 : r.int(0, 3) * Math.PI / 2 });
  }
  // ---- água: rio serpenteando por fora da Coroa, lagos entre os marcos
  const rio = [], lagos = [];
  if (B.agua === 'rio') {
    const a = r() * 7, desvio = r.entre(60, 72) * (r.chance(.5) ? 1 : -1), c = Math.cos(a), s = Math.sin(a), f = r() * 7;
    for (let t = -175; t <= 175; t += 2) { const l = desvio + Math.sin(t / 27 + f) * 9 + Math.sin(t / 61 + f * 2) * 13 * Math.sign(desvio); rio.push({ x: c * t - s * l, z: s * t + c * l, w: 3 + Math.sin(t / 19 + f) * 1 }); }
  }
  for (let t = 0; lagos.length < B.lagos && t < 900; t++) {
    const a = r() * 7, d = r.entre(56, 122), w = r.entre(5, 8.5), l = { x: Math.cos(a) * d, z: Math.sin(a) * d, w };
    if (marcos.some((m) => Math.hypot(m.x - l.x, m.z - l.z) < m.raio + w + 9) || lagos.some((q) => Math.hypot(q.x - l.x, q.z - l.z) < 42) || distRio(rio, l.x, l.z) < 20) continue; lagos.push(l);
  }
  // marcos não ficam dentro do rio: empurra para longe
  for (const m of marcos) for (let t = 0; t < 40 && distRio(rio, m.x, m.z) < m.raio + 9; t++) { const p = maisPerto(rio, m.x, m.z), dx = m.x - p.x || 1, dz = m.z - p.z || 1, q = Math.hypot(dx, dz); m.x += Math.round(dx / q * 3); m.z += Math.round(dz / q * 3); const d = Math.hypot(m.x, m.z); if (d > 128) { m.x = Math.round(m.x * 126 / d); m.z = Math.round(m.z * 126 / d); } if (d < 60) { m.x = Math.round(m.x * 62 / d); m.z = Math.round(m.z * 62 / d); } }
  const pesos = new Float64Array(subs.length);
  const regiaoEm = (x, z) => {
    const wx = x + (rb(x, z, 31) - .5) * 26, wz = z + (rb(z + 300, x, 31) - .5) * 26; pesos.fill(0); let t = 0;
    for (const f of focos) { const d2 = (wx - f.x) ** 2 + (wz - f.z) ** 2 + 30, w = 1 / (d2 * d2 * d2); pesos[f.s] += w; t += w; }
    let m = 0; for (let k = 0; k < pesos.length; k++) { pesos[k] /= t; if (pesos[k] > pesos[m]) m = k; } return m;
  };
  const relevo = (s, x, z) => {
    let h = s.base + (ru.fbm(x, z, s.esc) - .5) * 2 * s.amp;
    if (s.duna) { const v = x * .8 + z * .6 + (ru(x, z, 40) - .5) * 34, p = ((v / 24) % 1 + 1) % 1; h += s.duna * (p < .7 ? suave(p / .7) : suave((1 - p) / .3)); }
    return h;
  };
  /** Patamar (em unidades) no ponto: 0, 1 ou 2 andares. */
  const patamar = (s, x, z) => { if (!s.mesa) return 0; const n = ru.fbm(x + 500, z - 200, s.mesa.esc), u = Math.round(s.mesa.h / PASSO); return n > s.mesa.lim + .13 ? Math.round(u * 1.8) : n > s.mesa.lim ? u : 0; };
  // ---- relevo contínuo
  const alt = new Int16Array(N * N), mesa = new Int16Array(N * N), regiao = new Uint8Array(N * N), bruto = new Float32Array(N * N);
  for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k++) {
    const x = i + .5 - H, z = j + .5 - H, d = Math.hypot(x, z); regiao[k] = regiaoEm(x, z);
    let h = 0; for (let q = 0; q < subs.length; q++) if (pesos[q] > .02) h += relevo(subs[q], x, z) * pesos[q];
    if (B.agua === 'mar') { const c = Math.abs(ru.fbm(x + 900, z + 350, 74) - .5), c2 = Math.abs(ru.fbm(x - 640, z + 120, 60) - .5); h -= 6 * (1 - suave(limitar(Math.min(c, c2) / .05, 0, 1))); }
    if (B.agua === 'mar') h = d > 122 ? mistura(h, -3, limitar((d - 122) / 24, 0, 1)) : h; else if (d > RAIO + 2) h += (d - RAIO - 2) * .55;
    bruto[k] = h;
  }
  const em = (x, z) => bruto[celula(limitar(x, -H + 1, H - 1), limitar(z, -H + 1, H - 1))];
  const planos = marcos.map((m) => ({ x: m.x, z: m.z, r: m.raio + 1, b: B.agua === 'mar' ? 18 : 12, h: limitar(em(m.x, m.z), 1, B.agua === 'mar' ? 2.2 : 9) })); marcos.forEach((m, k) => { m.y = Math.round(planos[k].h / PASSO) * PASSO; });
  const predios = [];
  if (B.predios) for (let t = 0; predios.length < B.predios && t < 3000; t++) {
    const x = Math.round(r.entre(-128, 128) / 14) * 14, z = Math.round(r.entre(-128, 128) / 14) * 14, d = Math.hypot(x, z); if (d < 50 || d > 132) continue;
    if (!r.chance((subs[regiao[celula(x, z)]].predios || 0) / 3) || predios.some((p) => p.x === x && p.z === z) || marcos.some((m) => Math.hypot(m.x - x, m.z - z) < m.raio + 9) || distRio(rio, x, z) < 13 || lagos.some((l) => Math.hypot(l.x - x, l.z - z) < l.w + 13)) continue;
    const p = { x, z, v: r.int(0, 2), rot: r.int(0, 3) * Math.PI / 2, y: limitar(em(x, z), 1, 8) }; p.y = Math.round(p.y / PASSO) * PASSO; predios.push(p); planos.push({ x, z, r: 6.5, b: 5, h: p.y });
  }
  const terra = (k) => Math.max(FUNDO, Math.round(bruto[k] / PASSO));
  for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k++) {
    const x = i + .5 - H, z = j + .5 - H, d = Math.hypot(x, z); let h = bruto[k];
    // leito e margens (0,3 m por metro)
    let da = 1e9; if (rio.length) da = distRio(rio, x, z, true); for (const l of lagos) da = Math.min(da, Math.hypot(x - l.x, z - l.z) + (ru(x, z, 6) - .5) * 4 - l.w);
    if (da < 40 && d < RAIO + 6) h = Math.min(h, -1.1 + Math.max(0, da) * .3 + (ru(x, z, 5) - .5) * .3);
    for (const p of planos) { const q = Math.hypot(x - p.x, z - p.z); if (q < p.r + p.b) h = mistura(p.h, h, suave(limitar((q - p.r) / p.b, 0, 1))); }
    if (d < 60) h = mistura(ALT_COROA * PASSO, h, suave(limitar((d - RAIO_COROA) / 24, 0, 1)));
    bruto[k] = h; alt[k] = terra(k);
    if (d > 48 && d < RAIO + 14 && da > 7 && !planos.some((p) => Math.hypot(x - p.x, z - p.z) < p.r + 3)) mesa[k] = patamar(subs[regiao[k]], x, z);
  }
  for (const m of marcos) MARCOS[m.tipo].terreno?.(m, (x, z, h) => { const k = celula(x, z); if (k >= 0) alt[k] = Math.round((m.y + h) / PASSO); });
  relaxar(alt); for (let k = 0; k < N * N; k++) if (mesa[k] && alt[k] >= 0) alt[k] += mesa[k];
  const alcance = ligar(alt, r);
  // ---- lagos congelados: parte vira piso de gelo andável
  const gelo = new Uint8Array(N * N);
  if (B.congela) for (let k = 0; k < N * N; k++) if (alt[k] < 0) { const x = k % N - H, z = Math.floor(k / N) - H; if (ru(x, z, 7) > .42) { gelo[k] = 1; alt[k] = 0; } else alt[k] = Math.max(-2, alt[k]); }
  if (B.congela) alcance.set(inundar(alt));
  const seco = (k) => alt[k] * PASSO >= NIVEL_AGUA;
  // ---- mato alto em manchas
  const mato = new Uint8Array(N * N), esconderijos = [];
  for (let k = 0; k < N * N; k++) {
    const x = k % N + .5 - H, z = Math.floor(k / N) + .5 - H, d = Math.hypot(x, z), s = subs[regiao[k]]; if (d < 38 || d > RAIO || !alcance[k] || gelo[k]) continue;
    const fundo = NIVEL_AGUA - alt[k] * PASSO, junco = B.mato === 'junco'; if (fundo > (junco ? .35 : 0)) continue;
    if (planos.some((p) => Math.hypot(x - p.x, z - p.z) < p.r)) continue;
    const n = ru.fbm(x - 700, z + 400, 13), perto = !seco(k) || bordaAgua(alt, k); if (n > .74 - s.mato * .5 - (perto ? .1 : 0)) mato[k] = 1;
  }
  for (let j = 4; j < N - 4; j += 5) for (let i = 4; i < N - 4; i += 5) {
    let q = 0; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) q += mato[(j + b) * N + i + a];
    if (q >= 20) esconderijos.push({ x: i + .5 - H, z: j + .5 - H, raio: 2.4, tipo: 'mato', cobertura: .75 });
  }
  // ---- ocupação: nada nasce em cima de nada
  const ocup = new Map(), chave = (x, z) => Math.floor(x / 4) * 4096 + Math.floor(z / 4);
  const ocupar = (x, z, e) => { const k = chave(x, z); if (!ocup.has(k)) ocup.set(k, []); ocup.get(k).push({ x, z, e }); };
  const livre = (x, z, e) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const o of ocup.get(chave(x + a * 4, z + b * 4)) || []) if (Math.hypot(o.x - x, o.z - z) < o.e + e) return false; return true; };
  const plano = (x, z) => { const k = celula(x, z), h = alt[k]; for (const q of [N + 1, N - 1, 1 - N, -N - 1]) if (h - alt[k + q] > ANDA + 1) return false; return Math.abs(alt[k + 1] - h) <= ANDA && Math.abs(alt[k - 1] - h) <= ANDA && Math.abs(alt[k + N] - h) <= ANDA && Math.abs(alt[k - N] - h) <= ANDA; };
  const foraMarcos = (x, z, f = 0) => !marcos.some((m) => Math.hypot(m.x - x, m.z - z) < m.raio + f) && !predios.some((p) => Math.abs(p.x - x) < 5.6 + f && Math.abs(p.z - z) < 5.6 + f);
  const bom = (x, z, e, f = 0) => { const k = celula(x, z); return k >= 0 && alcance[k] && seco(k) && !gelo[k] && plano(x, z) && foraMarcos(x, z, f) && livre(x, z, e); };
  // ---- plantas e pedras grandes
  const plantas = [], recursos = [], enfeites = [];
  const por = (modelo, x, z, s = 1) => { const P = PLANTAS[modelo], p = { modelo, x, z, y: alt[celula(x, z)] * PASSO, rot: r() * 6.283, esc: r.entre(.82, 1.22) * s, r: P.r, h: P.h, copa: P.copa || 0 }; plantas.push(p); ocupar(x, z, P.e / 2); if (P.esconde) esconderijos.push({ x, z, raio: 1.1, tipo: 'arbusto', cobertura: P.esconde }); return p; };
  for (const m of marcos) for (const c of MARCOS[m.tipo].vazio || []) ocupar(m.x + c[0], m.z + c[1], c[2]);
  for (let t = 0; t < 16000 && plantas.length < 1150; t++) {
    const a = r() * 6.2832, d = Math.sqrt(r()) * RAIO, x = Math.cos(a) * d, z = Math.sin(a) * d; if (d < 40) continue;
    const k = celula(x, z), s = subs[regiao[k]], bosque = .35 + 1.3 * ru.fbm(x + 40, z + 900, 24);
    for (const [m, q] of s.plantas) if (r.chance(q * bosque * .1 * 4.2)) { const P = PLANTAS[m]; if (bom(x, z, P.e / 2, .5)) { por(m, x, z); break; } if (m === 'mangue' && k >= 0 && alcance[k] && alt[k] >= -3 && foraMarcos(x, z, 1) && livre(x, z, P.e / 2)) { por(m, x, z); break; } }
  }
  const arvores = plantas.filter((p) => PLANTAS[p.modelo].arv);
  const novo = (tipo, x, z, extra = {}) => { const e = { id: `${tipo}-${recursos.length}`, tipo, x, z, y: alt[celula(x, z)] * PASSO, rot: r() * 6.283, esc: r.entre(.9, 1.15), ...extra }; recursos.push(e); return e; };
  for (const p of arvores) if (alt[celula(p.x, p.z)] >= 0) novo('arvore', p.x, p.z, { planta: plantas.indexOf(p), y: p.y });
  const reserva = B.sub[nomes[0]].plantas.find(([m]) => PLANTAS[m].arv)?.[0] || (id === 'deserto' ? 'acacia' : 'troncoMorto');
  for (let t = 0; t < 4000 && recursos.length < RECURSOS.arvore.n; t++) { const p = ponto(48, 140); if (bom(p.x, p.z, 1.4, 1)) { por(reserva, p.x, p.z); novo('arvore', p.x, p.z, { planta: plantas.length - 1 }); arvores.push(plantas.at(-1)); } }
  function ponto(a, b) { const an = r() * 6.2832, d = Math.sqrt(mistura(a * a, b * b, r())); return { x: Math.cos(an) * d, z: Math.sin(an) * d }; }
  // ---- recursos com lógica: raiz e erva perto d'água, cogumelo na sombra, resina no tronco, sucata em marcos e prédios…
  const rochas = plantas.filter((p) => /rocha|basalto|serac|entulho|cristal/.test(p.modelo)), feitos = [...marcos, ...predios];
  const junto = (l, a, b) => { if (!l.length) return ponto(44, 140); const o = r.de(l), an = r() * 6.2832, d = r.entre(a, b); return { x: o.x + Math.cos(an) * d, z: o.z + Math.sin(an) * d }; };
  const margens = []; for (let t = 0; t < 40000 && margens.length < 260; t++) { const p = ponto(40, 140), k = celula(p.x, p.z); if (alcance[k] && seco(k) && !gelo[k] && bordaAgua(alt, k)) margens.push(p); }
  const regra = {
    pedra: () => r.chance(.55) ? junto(rochas, 1.8, 6) : ponto(40, 142), arbustoFibra: () => ponto(42, 142), bagas: () => r.chance(.4) ? junto(arvores, 2, 6) : ponto(46, 140), bagasRuins: () => r.chance(.4) ? junto(arvores, 2, 6) : ponto(46, 140),
    cogumelo: () => junto(arvores, 1, 2.6), raiz: () => junto(margens, .5, 9), erva: () => r.chance(.6) ? junto(margens, 1, 13) : ponto(44, 140), resina: () => junto(arvores, .75, 1), sucata: () => junto(feitos, 5, 16), ninho: () => r.chance(.6) ? junto(arvores, 1.3, 3) : junto(margens, 2, 8),
  };
  for (const tipo of Object.keys(regra)) {
    const n = Math.round(RECURSOS[tipo].n * (MULT_RECURSOS[id]?.[tipo] ?? 1)); let q = 0;
    for (let t = 0; q < n && t < n * 60; t++) { const p = t > n * 40 ? ponto(42, 142) : regra[tipo](), d = Math.hypot(p.x, p.z); if (d < 40 || d > RAIO - 4 || !bom(p.x, p.z, tipo === 'resina' ? -1.1 : .35, .3)) continue; novo(tipo, p.x, p.z); ocupar(p.x, p.z, .5); q++; }
  }
  // ---- enfeites baixos (sem colisão)
  for (let k = 0; k < N * N; k++) {
    const x = k % N + r() - H, z = Math.floor(k / N) + r() - H, d = Math.hypot(x, z); if (d < 13 || d > RAIO + 6) continue;
    for (const [m, q] of subs[regiao[k]].chao) if (r.chance(q / 100 * (d < 40 ? .35 : 1))) {
      const agua = m === 'ninfeia', prof = NIVEL_AGUA - alt[k] * PASSO; if (agua ? prof < .2 || gelo[k] : prof > 0 || gelo[k] || mato[k]) continue; if (predios.some((p) => Math.abs(p.x - x) < 5 && Math.abs(p.z - z) < 5)) continue;
      enfeites.push({ modelo: m, x, z, y: agua ? NIVEL_AGUA : alt[k] * PASSO, rot: r() * 6.283, esc: r.entre(.75, 1.3) }); break;
    }
  }
  // ---- Coroa, pedestais e caixas
  const yC = ALT_COROA * PASSO, coroa = { x: 0, z: 0, raio: 10, y: yC }, pedestais = [], caixas = [];
  for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2 + .13, x = Math.cos(a) * RAIO_PEDESTAIS, z = Math.sin(a) * RAIO_PEDESTAIS; pedestais.push({ x, z, y: yC, rot: Math.atan2(-x, -z) }); }
  const cx = (x, z, qualidade, y) => caixas.push({ x, z, y: y ?? alt[celula(x, z)] * PASSO, rot: r() * 6.283, qualidade });
  // as raras ficam no alto do farol; no chão, quatro boas entre a torre e os monólitos (longe da entrada da escada) e quatro do lado de fora
  for (const c of CAIXAS_TOPO) { cx(c.x, c.z, 3, yC + FAROL.topo); Object.assign(caixas.at(-1), { rot: c.rot, alto: true }); }
  for (let k = 0; k < 4; k++) { const a = 1.5 + k * 1.1 + r.entre(-.15, .15); cx(Math.cos(a) * 7.5, Math.sin(a) * 7.5, 2); }
  for (const k of [1, 2, 4, 5]) { const a = .799 + k * .8976; cx(Math.cos(a) * 10.4, Math.sin(a) * 10.4, 2); }
  for (let k = 0; k < 11; k++) { const a = (k + r() * .6) / 11 * 6.283, d = r.entre(12.5, 18.5); cx(Math.cos(a) * d, Math.sin(a) * d, 1); }
  marcos.forEach((m, k) => { const l = MARCOS[m.tipo].caixas || [[0, 0]], c = Math.cos(m.rot), s = Math.sin(m.rot); l.forEach(([x, z, y = 0], q) => cx(m.x + x * c + z * s, m.z - x * s + z * c, q === 0 ? (k % 2 ? 3 : 2) : 1, m.y + y)); });
  for (const p of predios) if (r.chance(.3)) cx(p.x + r.entre(-2, 2), p.z + r.entre(-2, 2), 1, p.y);
  return { semente, id, B, subs, alt, regiao, alcance, gelo, mato, rio, lagos, marcos, predios, plantas, enfeites, recursos, esconderijos, coroa, pedestais, caixas, ru, margens };
}
function escolherMarcos(r, id, n) {
  const l = r.embaralhar(Object.keys(MARCOS)), bons = l.filter((t) => MARCOS[t].biomas?.includes(id)), neutros = l.filter((t) => !MARCOS[t].biomas);
  return [...bons.slice(0, 4), ...neutros, ...bons.slice(4)].slice(0, n);
}
function distRio(rio, x, z, borda = false) { let m = 1e9; for (const p of rio) { const dx = x - p.x, dz = z - p.z; if (Math.abs(dx) > 48 || Math.abs(dz) > 48) continue; const d = Math.hypot(dx, dz) - (borda ? p.w : 0); if (d < m) m = d; } return m; }
function maisPerto(rio, x, z) { return rio.reduce((a, p) => Math.hypot(p.x - x, p.z - z) < Math.hypot(a.x - x, a.z - z) ? p : a); }
const molhada = (h) => h * PASSO < NIVEL_AGUA;
function bordaAgua(alt, k) { for (const d of [1, -1, N, -N, 2, -2, 2 * N, -2 * N]) if (molhada(alt[k + d] ?? 1)) return true; return false; }
/** Limita a subida a ANDA unidades por célula nas 8 direções, baixando o lado alto. */
function relaxar(alt) {
  const fila = [], na = new Uint8Array(N * N), V = [1, -1, N, -N, N + 1, N - 1, -N + 1, -N - 1];
  for (let k = 0; k < N * N; k++) { fila.push(k); na[k] = 1; }
  for (let a = 0; a < fila.length; a++) {
    const k = fila[a], i = k % N, lim = alt[k] + ANDA; na[k] = 0;
    for (const d of V) { const v = k + d; if (v < 0 || v >= N * N || Math.abs(v % N - i) > 1) continue; if (alt[v] > lim) { alt[v] = lim; if (!na[v]) { na[v] = 1; fila.push(v); } } }
  }
}
/** Tudo que se alcança a pé (ida e volta) a partir da Coroa. */
function inundar(alt) {
  const ok = new Uint8Array(N * N), pilha = [celula(0, 0)]; ok[pilha[0]] = 1;
  while (pilha.length) { const k = pilha.pop(), i = k % N; for (const v of [i < N - 1 ? k + 1 : -1, i ? k - 1 : -1, k + N, k - N]) if (v >= 0 && v < N * N && !ok[v] && Math.abs(alt[v] - alt[k]) <= ANDA) { ok[v] = 1; pilha.push(v); } }
  return ok;
}
/** Abre rampas (uma a cada ~60 m de beirada) até que nenhuma área grande fique isolada; buracos pequenos são tapados. */
function ligar(alt, r) {
  let ok = inundar(alt);
  for (let volta = 0; volta < 14; volta++) {
    const visto = new Uint8Array(ok); let mudou = false;
    for (let k0 = 0; k0 < N * N; k0++) {
      if (visto[k0]) continue; if (Math.hypot(k0 % N - H, Math.floor(k0 / N) - H) > RAIO) { visto[k0] = 1; continue; }
      const comp = [k0], beira = []; visto[k0] = 1;
      for (let q = 0; q < comp.length; q++) { const k = comp[q], i = k % N; for (const v of [i < N - 1 ? k + 1 : -1, i ? k - 1 : -1, k + N, k - N]) { if (v < 0 || v >= N * N) continue; if (ok[v]) { if (Math.hypot(v % N - H, Math.floor(v / N) - H) < RAIO - 4) beira.push([k, v]); } else if (!visto[v] && Math.abs(alt[v] - alt[k]) <= ANDA) { visto[v] = 1; comp.push(v); } } }
      if (!beira.length) continue;
      if (comp.length < 45) { if (alt[beira[0][0]] < alt[beira[0][1]]) { const teto = Math.min(...beira.map(([, v]) => alt[v])); for (const c of comp) alt[c] = teto; mudou = true; } continue; }   // topo pequeno: fica como rochedo
      const feitas = []; mudou = true;
      for (let t = 0; t < 60 && feitas.length < 1 + Math.floor(beira.length / 60); t++) {
        const [k, v] = r.de(beira), sobe = alt[k] < alt[v], lo = sobe ? k : v, hi = sobe ? v : k, i0 = lo % N, j0 = Math.floor(lo / N), dx = hi % N - i0, dz = Math.floor(hi / N) - j0; if (feitas.some(([a, b]) => Math.hypot(a - i0, b - j0) < 26)) continue; feitas.push([i0, j0]);
        for (let q = 1; q < 60; q++) { let corta = false; for (let l = -2; l <= 2; l++) { const i = i0 + dx * q + (dx ? 0 : l), j = j0 + dz * q + (dz ? 0 : l); if (i < 0 || j < 0 || i >= N || j >= N) continue; const c = j * N + i, lim = alt[lo] + Math.ceil(q * 1.5); if (alt[c] > lim) { alt[c] = lim; corta = true; } } if (!corta) break; }
      }
    }
    if (!mudou) break; ok = inundar(alt);
  }
  return ok;
}
