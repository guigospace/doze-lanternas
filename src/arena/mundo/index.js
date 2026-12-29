// index.js — a arena: junta geração, malhas, céu e clima num Mundo (contrato em PLANO.md).
import * as THREE from 'three';
import { Mundo } from '../../core/mundo.js';
import { sorteador, limitar } from '../../core/util.js';
import { gerarArena, celula, N, H, PASSO, RAIO, NIVEL_AGUA } from './gerar.js';
import { PLANTAS, RECURSOS } from './biomas.js';
import { MARCOS, PREDIOS } from './marcos-dados.js';
import { criarTerreno, criarAgua, criarSerras } from './terreno.js';
import { criarVisual } from './visual.js';
import { criarCeu } from './ceu.js';
import { FarolDaCoroa, colisoresDoFarol } from './farol-dados.js';
import { criarLuzFarol } from './farol.js';
const QUINA = .95, PAREDE = .65;
export class MundoArena extends Mundo {
  constructor(jogo, d) {
    super({ limites: { raio: RAIO } }); this.jogo = jogo; this.d = d; this.raio = RAIO; this.semente = d.semente;
    this.bioma = { id: d.id, nome: d.B.nome, frio: d.B.frio, calor: d.B.calor, criaturas: d.B.criaturas, perigos: d.B.perigos, regioes: d.subs.map((s) => ({ id: s.id, nome: s.nome })) };
    this.coroa = { ...d.coroa }; this.pedestais = d.pedestais; this.marcos = d.marcos; this.esconderijos = d.esconderijos; this.clima = 'limpo'; this.abrigos = []; this.farol = new FarolDaCoroa(this.coroa);
    this._colisores(); this._recursos();
  }
  // ---- consultas de terreno
  alturaEm(x, z) { const k = celula(x, z); return k < 0 ? 0 : this.d.alt[k] * PASSO; }
  aguaEm(x, z) { const k = celula(x, z); return k < 0 ? 0 : Math.max(0, NIVEL_AGUA - this.d.alt[k] * PASSO); }
  /** Entre andares do farol a linha é quase vertical: amostra também pela altura, senão se enxergaria através do piso. */
  visaoLivre(a, b, olhos = 1.4) {
    if (!super.visaoLivre(a, b, olhos)) return false; const dy = (b.y ?? 0) - (a.y ?? 0); if (Math.abs(dy) < 1.5 || Math.min(this.farol.raio(a), this.farol.raio(b)) > 6) return true;
    const n = Math.ceil(Math.hypot(b.x - a.x, dy, b.z - a.z) / .25); for (let i = 1; i < n; i++) { const t = i / n, x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t, y = a.y + dy * t + olhos; for (const c of this.perto(x, z)) if (c.topo > y && c.base < y && this.dentro(c, x, z)) return false; } return true;
  }
  /** O que cai do céu bate aqui: o terreno ou o alto do farol. */
  tetoEm(x, z) { return this.farol.teto(x, z) ?? this.alturaEm(x, z); }
  /** Dá para chegar a pé? (ligado à Coroa e sem objeto em cima) */
  andavel(x, z, folga = .35) { const k = celula(x, z); if (k < 0 || !this.d.alcance[k] || Math.hypot(x, z) > RAIO - 1) return false; const h = this.d.alt[k] * PASSO; for (const c of this.perto(x, z, folga)) if (c.topo > h + this.degrau && c.base < h + 1.6 && this.dentro(c, x, z, folga)) return false; return true; }
  regiaoEm(x, z) { const s = this.d.subs[this.d.regiao[Math.max(0, celula(x, z))]]; return { id: s.id, nome: s.nome }; }
  /** Penhascos são paredes: além dos colisores, empurra o corpo para fora das células altas demais. */
  resolver(pos, raio = .3, altura = 1.6) {
    const saiu = this.farol.expulsar(pos, raio); let tocou = super.resolver(pos, raio, altura) || saiu; const alt = this.d.alt, k0 = celula(pos.x, pos.z); if (k0 < 0) return tocou;
    if (alt[k0] * PASSO > pos.y + PAREDE) {   // caiu dentro da rocha: volta à célula baixa mais próxima
      let m = null, md = 2.3; const i = Math.floor(pos.x), j = Math.floor(pos.z);
      for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const k = celula(i + a + .5, j + b + .5); if (k < 0 || alt[k] * PASSO > pos.y + PAREDE) continue; const x = limitar(pos.x, i + a + .02, i + a + .98), z = limitar(pos.z, j + b + .02, j + b + .98), d = Math.hypot(x - pos.x, z - pos.z); if (d < md) { md = d; m = [x, z]; } }
      if (m) { pos.x = m[0]; pos.z = m[1]; tocou = true; }
    }
    const i = Math.floor(pos.x), j = Math.floor(pos.z);
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
      if (!a && !b) continue; const k = celula(i + a + .5, j + b + .5); if (k < 0 || alt[k] * PASSO <= pos.y + (a && b ? QUINA : PAREDE)) continue;
      const cx = limitar(pos.x, i + a, i + a + 1), cz = limitar(pos.z, j + b, j + b + 1), dx = pos.x - cx, dz = pos.z - cz, d = Math.hypot(dx, dz), R = Math.min(raio, .45); if (d >= R || d < 1e-5) continue;
      pos.x = cx + dx / d * R; pos.z = cz + dz / d * R; tocou = true;
    }
    return tocou;
  }
  // ---- colisões do cenário
  _colisores() {
    const d = this.d;
    for (const m of d.marcos) {
      const c = Math.cos(m.rot), s = Math.sin(m.rot), M = MARCOS[m.tipo], g = (x, z) => [m.x + x * c + z * s, m.z - x * s + z * c];
      for (const q of M.col) { const [x, z] = g(q[1], q[2]); if (q[0] === 'c') this.circulo(x, z, q[3], { base: m.y + q[4] - (q[4] ? 0 : 2), topo: m.y + q[5] }); else this.caixa(x, z, q[3], q[4], { base: m.y + q[5] - (q[5] ? 0 : 2), topo: m.y + q[6], rot: m.rot + (q[7] || 0) }); }
      if (M.abrigo) { const [x, z] = g(M.abrigo[0], M.abrigo[1]); this.abrigos.push({ x, z, raio: M.abrigo[2] }); this.esconderijos.push({ x, z, raio: M.abrigo[2], tipo: m.tipo, cobertura: .85 }); }
    }
    for (const p of d.predios) { const c = Math.cos(p.rot), s = Math.sin(p.rot); for (const [x, z, w, f, h] of PREDIOS[p.v]) this.caixa(p.x + x * c + z * s, p.z - x * s + z * c, w, f, { base: p.y - 2, topo: p.y + h, rot: p.rot }); this.esconderijos.push({ x: p.x, z: p.z, raio: 3.4, tipo: 'predio', cobertura: .55 }); }
    for (const p of d.plantas) if (p.r) { p.col = this.circulo(p.x, p.z, p.r * p.esc, { base: p.y - 1, topo: p.y + p.h * p.esc }); p.col.liso = p.r < .55 || !!PLANTAS[p.modelo].arv; }   // liso: não dá para escalar
    for (const p of d.pedestais) this.circulo(p.x, p.z, .85, { base: p.y - 1, topo: p.y + .4 });
    for (const q of colisoresDoFarol()) { const e = { base: d.coroa.y + q.base, topo: d.coroa.y + q.topo, rot: q.rot }, c = q.r !== undefined ? this.circulo(q.x, q.z, q.r, e) : this.caixa(q.x, q.z, q.w, q.d, e); c.liso = true; if (q.vazaCamera) c.vazaCamera = true; }
    d.coroa.monolitos = Array.from({ length: 7 }, (_, k) => { const a = k / 7 * Math.PI * 2 + .35, h = [7.4, 5.2, 6.4, 8.6, 4.6, 7, 5.8][k]; this.circulo(Math.cos(a) * 10.4, Math.sin(a) * 10.4, .95, { base: d.coroa.y - 1, topo: d.coroa.y + h }); return { x: Math.cos(a) * 10.4, z: Math.sin(a) * 10.4, h, rot: -a }; });
    this._copas = new Uint8Array(N * N);
    for (const p of d.plantas) if (p.copa) { const R = p.copa * p.esc; for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) if (Math.hypot(a, b) <= R) { const k = celula(p.x + a, p.z + b); if (k >= 0) this._copas[k] = 1; } }
  }
  // ---- recursos
  _recursos() {
    const eu = this; this._voltando = [];
    this.recursos = this.d.recursos.map((q) => {
      const R = RECURSOS[q.tipo], planta = q.planta !== undefined ? this.d.plantas[q.planta] : null, e = {
        id: q.id, tipo: q.tipo, pos: new THREE.Vector3(q.x, q.y, q.z), rot: q.rot, esc: q.esc, raio: planta ? planta.r * planta.esc : R.r, planta, cheio: true, espera: 0,
        /** Colhe: some com o visual e devolve true (false se já estava vazio). */
        colher() { if (!e.cheio) return false; e.cheio = false; e.espera = R.volta; eu._mostrar(e, false); if (e.espera < 1e8) eu._voltando.push(e); return true; },
        renascer(dt) { if (e.cheio) return; e.espera -= dt; if (e.espera <= 0) { e.cheio = true; eu._mostrar(e, true); } },
      };
      if (!planta && R.r) e.col = this.circulo(q.x, q.z, R.r * q.esc, { base: q.y - 1, topo: q.y + .55 }); return e;
    });
    this._gradeRec = new Map(); for (const e of this.recursos) { const k = Math.floor(e.pos.x / 12) * 999 + Math.floor(e.pos.z / 12); if (!this._gradeRec.has(k)) this._gradeRec.set(k, []); this._gradeRec.get(k).push(e); }
  }
  _mostrar(e, sim) {
    const p = e.planta, c = p ? p.col : e.col; if (c) c.topo = sim ? (p ? p.y + p.h * p.esc : e.pos.y + .55) : p ? p.y + .4 : e.pos.y;
    this.visual?.mostrar(e, sim);
  }
  /** Recursos cheios a até `raio` de pos (opcional: só de um tipo ou lista). */
  recursosPerto(pos, raio, tipos = null) {
    const s = [], T = tipos && [].concat(tipos); for (let i = Math.floor((pos.x - raio) / 12); i <= Math.floor((pos.x + raio) / 12); i++) for (let j = Math.floor((pos.z - raio) / 12); j <= Math.floor((pos.z + raio) / 12); j++)
      for (const e of this._gradeRec.get(i * 999 + j) || []) if (e.cheio && (!T || T.includes(e.tipo)) && Math.hypot(e.pos.x - pos.x, e.pos.z - pos.z) <= raio) s.push(e); return s;
  }
  // ---- regras do ambiente
  cobertura(pos) {
    const k = celula(pos.x, pos.z); if (k < 0) return 0; let c = this.d.mato[k] ? .75 : 0; if (this._copas[k]) c = Math.max(c + .1, .25);
    for (const e of this._escPerto(pos)) if (Math.hypot(e.x - pos.x, e.z - pos.z) < e.raio) c = Math.max(c, e.cobertura);
    if (this.clima === 'nevoa' || this.clima === 'areia') c += .15; return Math.min(1, c);
  }
  _escPerto(pos) {
    if (!this._gradeEsc) { this._gradeEsc = new Map(); for (const e of this.esconderijos) if (e.tipo !== 'mato') for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const k = (Math.floor(e.x / 6) + a) * 999 + Math.floor(e.z / 6) + b; if (!this._gradeEsc.has(k)) this._gradeEsc.set(k, []); this._gradeEsc.get(k).push(e); } }
    return this._gradeEsc.get(Math.floor(pos.x / 6) * 999 + Math.floor(pos.z / 6)) || [];
  }
  /** Protegido de chuva, neve e areia? */
  abrigado(pos) { return this.abrigos.some((a) => Math.hypot(a.x - pos.x, a.z - pos.z) < a.raio); }
  temperaturaEm(pos, hora = 12) {
    const B = this.d.B, k = celula(pos.x, pos.z), s = this.d.subs[this.d.regiao[Math.max(0, k)]], dia = Math.max(0, Math.sin((hora - 6.5) / 14 * Math.PI)) * (hora > 6.5 && hora < 20.5 ? 1 : 0), ab = this.abrigado(pos);
    let t = B.noite + (B.dia - B.noite) * dia + s.dT - Math.max(0, pos.y ?? this.alturaEm(pos.x, pos.z)) * .25;
    if (this.clima === 'chuva') t -= ab ? 2 : 6; if (this.clima === 'neve') t -= ab ? 2 : 7; if (this.clima === 'areia') t += 3; if (this.clima === 'nevoa') t -= 2;
    if (k >= 0 && this._copas[k] && dia > .3 && B.calor > .4) t -= 6; if (this.aguaEm(pos.x, pos.z) > .3) t -= 6; if (ab) t += (18 - t) * .3; return t;
  }
  /** Ponto andável, seco e sem objetos. longeDe: ponto ou lista; dist = distância mínima deles. */
  pontoLivre(r = Math.random, { min = 10, max = RAIO - 8, longeDe = null, dist = 25, perto = null } = {}) {
    const L = longeDe ? [].concat(longeDe).map((p) => p.pos || p) : [], cx = perto?.x ?? 0, cz = perto?.z ?? 0;
    for (let t = 0; t < 400; t++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(min * min + r() * (max * max - min * min)), x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d, f = t < 250 ? dist : dist * .4;
      if (this.aguaEm(x, z) || !this.andavel(x, z, .7) || this.abrigado({ x, z }) || L.some((p) => Math.hypot(p.x - x, p.z - z) < f)) continue; return { x, z };
    }
    return { x: 0, z: 13 };
  }
  /** Água mais próxima: { x, z, dist } da margem, ou null. */
  aguaPerto(pos, max = 200) { let m = null, md = max; for (const p of this.d.margens) { const d = Math.hypot(p.x - pos.x, p.z - pos.z); if (d < md) { md = d; m = p; } } return m && { x: m.x, z: m.z, dist: md }; }
  /** Caminho a pé (A* em malha de 2 m, contorna penhascos e objetos): lista de {x,z}; vazia se não achou. */
  rota(de, para, limite = 5000) {
    const M = N / 2, no = (p) => { const i = limitar(Math.floor((p.x + H) / 2), 1, M - 2), j = limitar(Math.floor((p.z + H) / 2), 1, M - 2); return j * M + i; }, xz = (k) => ({ x: k % M * 2 + .5 - H, z: Math.floor(k / M) * 2 + .5 - H });
    if (!this._passa) this._passa = new Int8Array(M * M).fill(-1);
    const passa = (k) => { if (this._passa[k] < 0) { const p = xz(k); this._passa[k] = this.andavel(p.x, p.z, .4) ? 1 : 0; } return this._passa[k]; };
    const alt = this.d.alt, beirada = (p) => { const k = celula(p.x, p.z), h = alt[k]; for (const v of [k + 1, k - 1, k + N, k - N, k + N + 1, k + N - 1, k - N + 1, k - N - 1]) if (Math.abs((alt[v] ?? h) - h) > 2) return 4; return 0; }, sobe = (a, b) => { const p = xz(a), q = xz(b), k0 = celula(p.x, p.z), k1 = celula((p.x + q.x) / 2, (p.z + q.z) / 2), k2 = celula(q.x, q.z); if (!this.andavel((p.x + q.x) / 2, (p.z + q.z) / 2, .4)) return false; return Math.abs(alt[k0] - alt[k1]) <= 2 && Math.abs(alt[k1] - alt[k2]) <= 2; };
    const a = no(de), b = no(para), g = new Map([[a, 0]]), veio = new Map(), bx = b % M, bz = Math.floor(b / M), est = (k) => Math.hypot(k % M - bx, Math.floor(k / M) - bz), heap = [[est(a), a]]; let melhor = a, me = est(a), n = 0;
    const poe = (e) => { heap.push(e); let i = heap.length - 1; while (i) { const p = i - 1 >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } }, tira = () => { const t = heap[0], u = heap.pop(); if (heap.length) { heap[0] = u; let i = 0; for (;;) { let c = i * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[i][0] <= heap[c][0]) break; [heap[c], heap[i]] = [heap[i], heap[c]]; i = c; } } return t; };
    const fechado = new Set();
    while (heap.length && n++ < limite) { const k = tira()[1]; if (fechado.has(k)) continue; fechado.add(k); if (k === b) { melhor = b; break; } const e = est(k); if (e < me) { me = e; melhor = k; }
      for (const [v, c] of [[k + 1, 1], [k - 1, 1], [k + M, 1], [k - M, 1], [k + M + 1, 1.42], [k + M - 1, 1.42], [k - M + 1, 1.42], [k - M - 1, 1.42]]) { if (v < 0 || v >= M * M || (v !== b && !passa(v)) || (c > 1 && (!passa(k + (v % M - k % M)) || !passa(k + (Math.floor(v / M) - Math.floor(k / M)) * M))) || !sobe(k, v)) continue; const p = xz(v), q = g.get(k) + c * (this.aguaEm(p.x, p.z) > .4 ? 2.2 : 1) + beirada(p); if (q < (g.get(v) ?? 1e9)) { g.set(v, q); veio.set(v, k); poe([q + est(v), v]); } } }
    if (melhor === a) return []; const s = []; for (let k = melhor; k !== undefined && k !== a; k = veio.get(k)) s.push(xz(k)); return s.reverse();
  }
  definirClima(c, { dur = 6 } = {}) { if (!['limpo', 'chuva', 'neve', 'areia', 'nevoa'].includes(c)) return; this.clima = c; this._trava = 100; this._prox = 100; this.ceu?.clima(c, dur); }
  atualizar(dt, partida) {
    const cam = this.jogo.camera, hora = partida?.hora ?? 12, foco = partida?.jogador?.pos || cam.position;
    // o tempo muda sozinho, com o peso de cada bioma
    this._prox = (this._prox ?? 70) - dt; if (this._prox <= 0) { const l = Object.entries(this.d.B.climas), t = l.reduce((a, [, p]) => a + p, 0); let q = this.rClima() * t; const e = l.find(([, p]) => (q -= p) <= 0) || l[0]; this.clima = e[0]; this.ceu?.clima(e[0], 9); this._prox = 55 + this.rClima() * 70; }
    for (let i = this._voltando.length - 1; i >= 0; i--) { const e = this._voltando[i]; e.renascer(dt); if (e.cheio) this._voltando.splice(i, 1); }
    this.agua?.atualizar(dt); this.ceu?.atualizar(dt, hora, foco, cam, this.abrigado(foco)); this.visual?.atualizar(dt, cam, foco);
    this.luzFarol?.atualizar(dt, partida?.noite, partida?.fase === 'jogo' && partida.tributosVivos.length === 1);
  }
  sair() { this.luzFarol?.sair(); this.visual?.sair(); this.ceu?.sair(); this.terreno?.sair(); this.agua?.sair(); this.serras?.sair(); this.cena.clear(); }
}
export async function criarMundoArena(jogo, { semente = 'arena', bioma } = {}) {
  const t0 = performance.now(), d = gerarArena({ semente, bioma }), m = new MundoArena(jogo, d), cena = m.cena = new THREE.Scene(); m.rClima = sorteador(`${semente}-clima`);
  m.terreno = criarTerreno(d); cena.add(m.terreno.grupo); m.agua = criarAgua(d); cena.add(m.agua.malha); m.serras = criarSerras(d); cena.add(m.serras.malha);
  m.ceu = criarCeu(m, jogo); m.visual = criarVisual(m, jogo); m.caixas = m.visual.caixas; m.luzFarol = criarLuzFarol(cena, d.coroa);
  for (const c of m.caixas) c.col = m.caixa(c.pos.x, c.pos.z, .95, .65, { base: c.pos.y - .5, topo: c.pos.y + .62, rot: c.rot });
  const e = Object.entries(d.B.climas).sort((a, b) => b[1] - a[1])[0][0]; m.clima = e === 'neve' ? 'limpo' : e; m.ceu.clima(m.clima, 0);
  const p = d.pedestais[0]; jogo.camera.position.set(p.x * 1.5, d.coroa.y + 7, p.z * 1.5); jogo.camera.lookAt(0, d.coroa.y + 2, 0); m.atualizar(0, null);
  m.msGeracao = Math.round(performance.now() - t0); console.info(`arena ${d.id} em ${m.msGeracao} ms`); return m;
}
