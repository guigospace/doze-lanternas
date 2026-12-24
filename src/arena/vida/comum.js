// comum.js — apoio dos módulos de vida na arena: fatores de velocidade, minijogo com interrupção, partículas e pequenos cálculos.
import * as THREE from 'three';
import { nivel01 } from '../../dados/habilidades.js';
import { ITENS } from '../../dados/itens.js';
import * as MJ from '../../core/minijogos/index.js';
import './vida.css';
export const d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const hab = (partida, id) => nivel01(partida.jogador?.hab, id);
/** Bônus da entrevista 0..1 */
export const astucia = (p) => p.entrevista?.astucia ?? 0;
/** Multiplicadores nomeados da velocidade do jogador, sem brigar com quem escreve em multVel. */
export function fatorVel(partida, nome, valor) {
  const c = partida.jogador?.controle; if (!c) return;
  if (!c._fatores) { let base = c.multVel ?? 1; c._fatores = {}; Object.defineProperty(c, 'multVel', { configurable: true, get: () => Object.values(c._fatores).reduce((a, b) => a * b, base), set: (v) => { base = v; } }); }
  if (valor === 1) delete c._fatores[nome]; else c._fatores[nome] = valor;
}
/** Roda um minijogo do núcleo; levar dano de verdade cancela. tipo: ritmo|precisao|equilibrio|sequencia|pesca */
export async function minijogo(partida, tipo, opcoes = {}) {
  const ab = new AbortController(), fora = partida.eventos.em('dano', ({ alvo, q, origem }) => { if (alvo.ehJogador && !origem?.continuo && q > 1) ab.abort(); });
  partida.ocupado = (partida.ocupado || 0) + 1;
  try { return await MJ[tipo](partida.jogo, { sinal: ab.signal, ...opcoes }); }
  catch (e) { console.error(e); return { qualidade: 0, cancelado: true }; } finally { fora(); partida.ocupado--; }
}
export const emMinijogo = MJ.emMinijogo;
/** Espera n segundos de jogo com barra própria. Cancela com movimento, dano ou soltar a tecla `segura`. passo(t) pode devolver false para parar. */
export function canal(partida, { texto, dur, segura = null, marcas = [], podeAndar = false, passo = null }) {
  const { jogo } = partida, j = partida.jogador, x0 = j.pos.x, z0 = j.pos.z; let ferido = false;
  const fora = partida.eventos.em('dano', ({ alvo, origem, q }) => { if (alvo === j && !origem?.continuo && q > 1) ferido = true; });
  const el = jogo.ui.el('div', { class: 'vd-canal', html: `<span></span><div class="barra"><i></i>${marcas.map((m) => `<b style="left:${m / dur * 100}%"></b>`).join('')}</div>` });
  el.firstChild.textContent = texto; const ba = el.querySelector('i');
  partida.ocupado = (partida.ocupado || 0) + 1;
  return MJ.laco(jogo, (dt, t) => {
    if (!el.isConnected || !j.vivo || partida.terminada) return { t, fim: false };
    ba.style.width = Math.min(1, t / dur) * 100 + '%';
    if (ferido || (!podeAndar && Math.hypot(j.pos.x - x0, j.pos.z - z0) > .7)) return { t, fim: false, ferido };
    if (segura && !jogo.entrada.segurando(segura)) return { t, fim: false, solto: true };
    if (passo?.(t, dt, el) === false) return { t, fim: false };
    if (t >= dur) return { t: dur, fim: true };
  }).finally(() => { fora(); el.remove(); partida.ocupado--; });
}
/** Tarefa comum: fica parado (segurando E, se veio de uma interação) até a barra encher. A qualidade vem da habilidade, não de um minijogo. */
export async function trabalho(partida, texto, dur, h, { segura = true, base = .5 } = {}) {
  const n = hab(partida, h), x = await canal(partida, { texto: segura ? `${texto} (segure ${partida.jogo.entrada.rotulo('KeyE')})` : texto, dur: dur * (1.15 - n * .5), segura: segura ? 'KeyE' : null });
  return { qualidade: Math.min(1, base + n * .4 + (Math.random() - .5) * .2), cancelado: !x.fim };
}
/** Nome que o jogador vê: bagas-véu parecem bagas até ele aprender. */
export const conheceVeneno = (p) => p.sabeBagaRuim || hab(p, 'forrageio') >= .5;
export const nomeItem = (p, id) => (id === 'bagaRuim' && conheceVeneno(p) ? ITENS[id].nomeReal : ITENS[id === 'bagaRuim' ? 'baga' : id].nome);
export const chaoLivre = (partida, pos, r0 = 1.2, r1 = 3) => { const m = partida.mundo, F = m.farol;
  if (F && F.raio(pos) < 6) {   // no farol: no mesmo piso, se couber; senão, no chão em volta da torre
    for (let i = 0; i < 24; i++) { const a = Math.random() * 6.28, r = r0 + Math.random() * (r1 - r0), x = pos.x + Math.sin(a) * r, z = pos.z + Math.cos(a) * r, y = m.chaoEm(x, z, (pos.y ?? 0) + .1); if (Math.abs(y - (pos.y ?? 0)) < .7 && F.raio({ x, z }) < 5) return { x, y, z }; }
    if (r0 > 4) { const a = Math.random() * 6.28, r = 8 + Math.random() * 7, x = F.x + Math.sin(a) * r, z = F.z + Math.cos(a) * r; return { x, y: m.alturaEm(x, z), z }; } return { x: pos.x, y: m.chaoEm(pos.x, pos.z, (pos.y ?? 0) + .1), z: pos.z };
  }
  for (let i = 0; i < 24; i++) { const a = Math.random() * 6.28, r = r0 + Math.random() * (r1 - r0), x = pos.x + Math.sin(a) * r, z = pos.z + Math.cos(a) * r; if (m.aguaEm(x, z) < .1 && Math.abs(m.alturaEm(x, z) - (pos.y ?? 0)) < 1.2) return { x, y: m.alturaEm(x, z), z }; } return { x: pos.x, y: m.alturaEm(pos.x, pos.z), z: pos.z }; };
export const frenteDe = (partida, dist = 1.4) => { const a = partida.jogador.ator, x = a.pos.x + Math.sin(a.rot) * dist, z = a.pos.z + Math.cos(a.rot) * dist; return { x, y: partida.mundo.chaoEm(x, z, a.pos.y + .3), z }; };
/** Remove da cena e libera geometria própria (material do motor é compartilhado: fica). */
export function sumir(o) { if (!o) return; o.removeFromParent(); o.traverse?.((m) => { if (m.userData?.proprio) { m.geometry?.dispose(); m.material?.dispose?.(); } }); }
/** Cubinhos em lote. `emitir({x,y,z, vx,vy,vz, vida, tam, cor, g, cresce})`; um só desenho por lote. */
export class Cubos {
  constructor(cena, max = 300, { opacidade = 1, brilho = false } = {}) {
    this.max = max; this.l = []; this.m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new (brilho ? THREE.MeshBasicMaterial : THREE.MeshLambertMaterial)({ transparent: opacidade < 1, opacity: opacidade, depthWrite: opacidade >= 1 }), max);
    this.m.frustumCulled = false; this.m.count = 0; this.m.setColorAt(0, new THREE.Color(1, 1, 1)); this.cena = cena; cena.add(this.m); this.o = new THREE.Object3D(); this.c = new THREE.Color();
  }
  emitir(p) { if (this.l.length >= this.max) this.l.shift(); this.l.push({ vx: 0, vy: 0, vz: 0, vida: 1, tam: .1, g: 0, cresce: 0, t: 0, cor: 0xffffff, ...p }); }
  atualizar(dt) {
    let n = 0; const o = this.o;
    for (let i = this.l.length - 1; i >= 0; i--) { const p = this.l[i]; p.t += dt; if (p.t >= p.vida) { this.l.splice(i, 1); continue; } p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; }
    for (const p of this.l) { const k = p.t / p.vida, s = p.tam * (1 + p.cresce * k) * (k > .7 ? (1 - k) / .3 : 1); o.position.set(p.x, p.y, p.z); o.rotation.set(p.t * 2 + p.x, p.t * 1.3 + p.z, 0); o.scale.setScalar(Math.max(.001, s)); o.updateMatrix(); this.m.setMatrixAt(n, o.matrix); this.m.setColorAt(n, this.c.set(p.cor)); n++; }
    this.m.count = n; if (n) { this.m.instanceMatrix.needsUpdate = true; this.m.instanceColor.needsUpdate = true; }
  }
  dispose() { this.m.removeFromParent(); this.m.geometry.dispose(); this.m.material.dispose(); this.m.dispose(); }
}
/** Contorno de área no chão (postinhos de luz que seguem o relevo). */
export class Contorno {
  constructor(partida, cor = 0xd8432b, n = 56) { this.p = partida; this.n = n; this.m = new THREE.InstancedMesh(new THREE.BoxGeometry(.16, .5, .16), new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: .85 }), n); this.m.frustumCulled = false; this.m.visible = false; partida.cena.add(this.m); this.o = new THREE.Object3D(); }
  mostrar(pos, raio) { for (let i = 0; i < this.n; i++) { const a = i / this.n * Math.PI * 2, x = pos.x + Math.sin(a) * raio, z = pos.z + Math.cos(a) * raio; this.o.position.set(x, this.p.mundo.alturaEm(x, z) + .25, z); this.o.rotation.y = a; this.o.updateMatrix(); this.m.setMatrixAt(i, this.o.matrix); } this.m.instanceMatrix.needsUpdate = true; this.m.visible = true; }
  esconder() { this.m.visible = false; }
  dispose() { this.m.removeFromParent(); this.m.geometry.dispose(); this.m.material.dispose(); this.m.dispose(); }
}
