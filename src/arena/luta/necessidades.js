// necessidades.js — fome, sede e frio dos rivais. Não matam: deixam lento, com menos ar, e fazem o tributo largar a briga para se cuidar.
import { limitar } from '../../core/util.js';
import { nivel01 } from '../../dados/habilidades.js';
import { dist } from './golpes.js';
import { criarFogueira } from './fogueira.js';
const SINAL = { frio: ['🥶', 'Com frio'], sede: ['💧', 'Com sede'], fome: ['🍖', 'Com fome'] };
/** Beiras d'água da arena, calculadas uma vez. */
export function beiras(mundo, nav) {
  const l = [], R = nav.R - 6; for (let x = -R; x <= R; x += 4) for (let z = -R; z <= R; z += 4) { if (Math.hypot(x, z) > R || mundo.aguaEm(x, z) > .05) continue; for (const [a, b] of [[3, 0], [-3, 0], [0, 3], [0, -3]]) if (mundo.aguaEm(x + a, z + b) > .12) { l.push(nav.secoPerto(x, z)); break; } } return l;
}
export class Necessidades {
  constructor(ia) { this.ia = ia; this.sede = 75 + ia.r() * 25; this.calor = 100; this.folegoBase = ia.c.folegoMax; this.limite = 22 + 14 * ia.p.cautela; }
  get fome() { return this.ia.sup; }
  get pior() { return Math.min(this.fome, this.sede, this.calor); }
  get qual() { const m = this.pior; return m === this.calor ? 'frio' : m === this.sede ? 'sede' : 'fome'; }
  /** 1 = inteiro; cai até .6 quando alguma necessidade zera. */
  get ritmo() { return .6 + .4 * limitar(this.pior / 38, 0, 1); }
  passar(dt) {
    const { ia } = this, { c, partida: P } = ia, M = P.mundo; ia.sup = Math.max(0, ia.sup - dt * (ia.junto ? .11 : .16));
    this.sede = Math.max(0, this.sede - .165 * (c.correndo ? 1.5 : 1) * (1 - nivel01(c.hab, 'folego') * .35) * (1 + (M.bioma?.calor || 0) * .5) * dt);
    /* mesma conta do jogador, com roupa simples de arena */
    let fogo = 0; for (const f of P.fogos) if (f.calor > 0) { const d = dist(f.pos, c.pos); if (d < f.raio) fogo = Math.max(fogo, f.calor * (1 - d / f.raio * .6)); }
    const s = (M.temperaturaEm?.(c.pos, P.hora) ?? 18) + (P.modulos.perigos?.tempExtra?.(c.pos) || 0) + 5 + fogo - (c.nadando ? 10 : 0);
    if (ia.fogo || fogo > 4) this.calor = Math.min(100, this.calor + 2.4 * dt); else if (s < 13) this.calor = Math.max(0, this.calor - Math.min(.75, (13 - s) * .032) * (1 - nivel01(c.hab, 'tempera') * .5) * dt); else this.calor = Math.min(100, this.calor + dt);
    if (ia.junto) { if (ia.abrigado) this.calor = Math.max(50, this.calor); this.sede = Math.max(28, this.sede + dt * .055); this.calor = Math.max(28, this.calor); ia.sup = Math.max(28, ia.sup); }   // ao lado do jogador cansa menos e pede o que falta (alianca.js)
    c.folegoMax = this.folegoBase * Math.min(1, .5 + this.pior / 70); c.folego = Math.min(c.folego, c.folegoMax);
  }
  /** Mal o bastante para largar uma briga? No duelo final ninguém larga. */
  get grave() { return !this.ia.partida.muralha && this.pior < this.limite && this.ia.partida.tributosVivos.length > 2; }
  /** Precisa parar para se cuidar (fora de briga)? Fome tem estado próprio ('procurar'). Com a muralha acesa ninguém para: a água ficou do lado de fora. */
  get precisa() { return this.ia.partida.muralha ? null : this.calor < 42 ? 'frio' : this.sede < 32 ? 'sede' : null; }
  /** Larga tudo e vai se cuidar. v = de quem se afastar. */
  cuidar(v = null) {
    const { ia } = this, tipo = this.precisa || this.qual; ia.paz = ia.jogo.tempo + 25; ia.decidiu = false; if (v) this.mostrar(2.5, tipo);
    if (tipo === 'fome') return ia.muda('procurar', { destino: ia.fonte() });
    const d = tipo === 'sede' ? ia.comando.agua(ia.c, v) : v ? ia.longeDe(v.pos, 28) : ia.comando.recanto(ia.c); this.tipo = tipo; this.parou = 0; ia.muda('cuidar', { destino: d || { x: ia.c.pos.x, z: ia.c.pos.z } });
  }
  mostrar(dur = .3, tipo = this.qual) { const { c, fx, partida } = this.ia; if (dist(c.pos, partida.jogador.pos) < 25) fx.sinal(c, SINAL[tipo][0], { tipo: 'medo', texto: SINAL[tipo][1], dur }); }
  /** Estado 'cuidar': vai até a água ou um canto, bebe ou acende fogo. anda(destino, vel, tol) → chegou? */
  agir(dt, anda) {
    const { ia } = this, { c, partida: P } = ia, a = c.ator; this.mostrar();
    if (!this.parou) {
      ia.destino ||= { x: c.pos.x, z: c.pos.z };   // outro sistema apagou o destino: cuida-se ali mesmo
      const perto = this.tipo === 'frio' && !c.distante && ia.vendo?.some((x) => ia.hostil(x) && dist(x.pos, c.pos) < 9);
      if (!anda(ia.destino, perto ? 4.4 : 3, 1.3) && ia.t < 30) return; if (perto && ia.t < 20) { ia.destino = ia.longeDe(ia.vendo.find((x) => ia.hostil(x)).pos, 25); return; }
      this.parou = .01; if (this.tipo === 'frio' && !ia.fogo) { const f = a.frente(); ia.fogo = criarFogueira(P, c.pos.x + f.x * 1.3, c.pos.z + f.z * 1.3, c); } if (!c.distante) a.tocar(this.tipo === 'frio' ? 'Sit' : 'PickUp', { manter: this.tipo === 'frio', vel: this.tipo === 'frio' ? 1 : .5 });
    }
    this.parou += dt; if (!c.distante) a.mover(0, 0, 0, dt, { animar: false }); ia.fogo?.atualizar(dt); c.curar(.4 * dt);
    if (this.tipo === 'sede') { if (this.parou > 3) { this.sede = 100; ia.muda('patrulhar'); } } else if (this.calor > 85 || this.parou > 45) ia.muda('patrulhar');
  }
}
