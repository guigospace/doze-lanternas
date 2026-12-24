// util.js — matemática, sorteio e eventos.
export const limitar = (v, a, b) => Math.min(b, Math.max(a, v));
export const mistura = (a, b, t) => a + (b - a) * t;
export const suave = (t) => t * t * (3 - 2 * t);
export const dist2D = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
/** Aproximação exponencial independente do FPS. */
export const amortecer = (a, b, vel, dt) => mistura(a, b, 1 - Math.exp(-vel * dt));
export function girarPara(a, b, vel, dt) {
  const d = Math.atan2(Math.sin(b - a), Math.cos(b - a));
  return a + d * (1 - Math.exp(-vel * dt));
}
/** Sorteador com semente (número ou texto): r() 0..1, r.int(a,b) inclusivo, r.de(lista), r.chance(p), r.embaralhar(lista), r.entre(a,b) */
export function sorteador(semente) {
  let h = 2166136261 >>> 0;
  for (const ch of String(semente)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }
  let s = h;
  const r = () => {
    s = (s + 0x6d2b79f5) >>> 0; let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  r(); r();
  r.entre = (a, b) => a + r() * (b - a);
  r.int = (a, b) => Math.floor(r.entre(a, b + 1));
  r.de = (l) => l[Math.floor(r() * l.length)];
  r.chance = (p) => r() < p;
  r.embaralhar = (l) => { const c = [...l]; for (let i = c.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [c[i], c[j]] = [c[j], c[i]]; } return c; };
  return r;
}
export class Eventos {
  constructor() { this.m = new Map(); }
  /** Devolve a função que cancela a inscrição. */
  em(nome, fn) { if (!this.m.has(nome)) this.m.set(nome, new Set()); this.m.get(nome).add(fn); return () => this.m.get(nome)?.delete(fn); }
  emitir(nome, dado) { for (const fn of [...(this.m.get(nome) || [])]) { try { fn(dado); } catch (e) { console.error(`evento ${nome}`, e); } } }
  limpar() { this.m.clear(); }
}
export const escaparHTML = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
