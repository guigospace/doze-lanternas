// efeitos.js — o que se vê e sente na luta: estilhaços, aviso de golpe, números, sinais sobre a cabeça, tremor e pausa de impacto.
import * as THREE from 'three';
import { Voxels, mesh } from 'guigo-voxel-engine';
const MAX = 420, m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(), cor = new THREE.Color(), eu = new THREE.Euler();
const CSS = `
.lu-num{position:fixed;left:0;top:0;font:700 19px var(--texto);color:var(--papel);text-shadow:0 1px 0 #0b0e1a,0 0 5px #0b0e1a;will-change:transform,opacity;pointer-events:none}
.lu-num.meu{color:#ff8d74}.lu-num.forte{font-size:26px;color:var(--ambar)}.lu-num.som{color:#a9d8cc;font-size:16px}
.lu-sinal{position:fixed;left:0;top:0;text-align:center;font:700 15px/1.1 var(--texto);color:var(--papel);text-shadow:0 0 5px #0b0e1a,0 1px 0 #0b0e1a;pointer-events:none;white-space:nowrap}
.lu-sinal b{display:block;font:700 26px/1 var(--titulo)}.lu-sinal .v{width:64px;height:5px;background:#0b0e1ab0;margin:3px auto 0}.lu-sinal .v i{display:block;height:100%;background:var(--brasa)}
.lu-estudo{font-size:14px;font-weight:500;opacity:.82}
.lu-sinal.medo b{color:#9fc4ff}.lu-sinal.alerta b{color:var(--ambar)}.lu-sinal.raiva b{color:var(--brasa)}.lu-sinal.amigo b{color:#7fd0b8}.lu-sinal.amigo .v i{background:var(--musgo)}
.lu-mira{left:50%;top:50%;width:0;height:0;opacity:0;transition:opacity .12s}.lu-mira i{position:absolute;background:var(--papel);box-shadow:0 0 3px #0b0e1a}
.lu-mira .c{position:absolute;left:-24px;top:-24px;width:48px;height:48px;border-radius:50%;background:conic-gradient(var(--ambar) var(--p,0%),#0b0e1a50 0);-webkit-mask:radial-gradient(circle,#0000 19px,#000 20px);mask:radial-gradient(circle,#0000 19px,#000 20px)}
.lu-trava{position:fixed;left:0;top:0;width:26px;height:26px;border:3px solid var(--ambar);rotate:45deg;pointer-events:none;box-shadow:0 0 6px #0b0e1a}
.lu-dor{inset:0;opacity:0;pointer-events:none}.lu-dor i{position:absolute;left:50%;top:50%;width:210px;height:20px;margin:-10px -105px;clip-path:polygon(0 100%,50% 0,100% 100%);background:var(--brasa)}
.lu-fera{left:50%;top:26px;transform:translateX(-50%)}`;
export class Efeitos {
  constructor(partida) {
    this.partida = partida; this.jogo = partida.jogo; this.cena = partida.cena; this.vivas = []; this.numeros = []; this.sinais = new Map(); this.avisos = [];
    this.im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ toneMapped: false }), MAX);
    this.im.frustumCulled = false; this.im.count = 0; this.im.setColorAt(0, cor.set('#fff')); this.cena.add(this.im);
    const ui = this.jogo.ui; this.estilo = document.createElement('style'); this.estilo.textContent = CSS; document.head.appendChild(this.estilo);
    this.camada = ui.el('div', { class: 'lu-camada', style: 'inset:0' });
    this.mira = ui.el('div', { class: 'lu-mira', html: '<div class="c"></div>' + [[-13, -1, 8, 2], [5, -1, 8, 2], [-1, -13, 2, 8], [-1, 5, 2, 8], [-1, 18, 2, 3], [-1, 28, 2, 3]].map(([x, y, w, h]) => `<i style="left:${x}px;top:${y}px;width:${w}px;height:${h}px"></i>`).join('') });
    this.trava = ui.el('div', { class: 'lu-trava', pai: this.camada, style: 'display:none' });
    this.dorEl = ui.el('div', { class: 'lu-dor', html: '<i></i>' }); this.dorT = 0;
    // aviso de golpe: exclamação voxel + leque no chão que enche até a hora do contato
    const e = new Voxels(); e.box(-1, 0, -1, 1, 2, 1, 'FF5A3C', true); e.box(-1, 3, -1, 1, 9, 1, 'FF5A3C', true); e.box(-2, 6, -1, 2, 9, 1, 'FF8A5C', true);
    this.poolAviso = Array.from({ length: 14 }, () => {
      const g = new THREE.Group(), ex = mesh(e, { size: .03 }), f = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: 0xff4a2c, transparent: true, opacity: .4, depthWrite: false, side: THREE.DoubleSide })), b = new THREE.Mesh(f.geometry, new THREE.MeshBasicMaterial({ color: 0xff4a2c, transparent: true, opacity: .16, depthWrite: false, side: THREE.DoubleSide }));
      ex.castShadow = false; f.renderOrder = b.renderOrder = 3; g.add(ex, f, b); g.visible = false; this.cena.add(g); return { g, ex, f, b, livre: true };
    });
    this.leques = new Map();
  }
  /** Cubinhos: cor (texto ou lista), n, força, direção preferida. */
  estilhacos(pos, cores, n = 10, { forca = 3, dir = null, tam = .05, vida = .6, sobe = 2, grav = 12 } = {}) {
    if (this.longe(pos, 45)) return; cores = [cores].flat();
    for (let i = 0; i < n && this.vivas.length < MAX; i++) {
      const a = Math.random() * 6.283, f = forca * (.4 + Math.random() * .8);
      this.vivas.push({ x: pos.x, y: pos.y, z: pos.z, vx: Math.cos(a) * f * .6 + (dir ? dir.x * f : 0), vy: sobe * (.4 + Math.random()), vz: Math.sin(a) * f * .6 + (dir ? dir.z * f : 0), t: 0, vida: vida * (.6 + Math.random() * .7), tam: tam * (.6 + Math.random() * .8), cor: cores[i % cores.length], r: Math.random() * 6, g: grav, chao: pos.y - 1.6 });
    }
  }
  faiscas(pos, dir) { this.estilhacos(pos, ['#ffe9a8', '#ffc23a', '#ffffff'], 14, { forca: 5, dir, tam: .032, vida: .32, sobe: 3 }); }
  poeira(pos, n = 6) { this.estilhacos({ x: pos.x, y: pos.y + .1, z: pos.z }, ['#b9a98a', '#94866c'], n, { forca: 1.6, tam: .07, vida: .5, sobe: 1.1, grav: 3 }); }
  longe(pos, d) { const j = this.partida.jogador; return j ? Math.hypot(pos.x - j.pos.x, pos.z - j.pos.z) > d : false; }
  leque(cone, r) {
    const k = cone + '|' + r.toFixed(1); if (!this.leques.has(k)) { const a = Math.min(360, cone) * Math.PI / 180, g = new THREE.RingGeometry(.25, 1, Math.max(6, Math.round(cone / 9)), 1, Math.PI / 2 - a / 2, a); g.rotateX(Math.PI / 2); this.leques.set(k, g); } return this.leques.get(k);
  }
  /** Aviso antes do golpe. dono: Combatente; dur até o contato; faixa = {comp, larg} desenha um corredor (investida). */
  avisar(dono, dur, { alcance = 1.6, cone = 80, faixa = null, circulo = null } = {}) {
    if (this.longe(circulo?.pos || dono.pos, 40)) return null; const p = this.poolAviso.find((x) => x.livre); if (!p) return null;
    p.livre = false; let geo; if (faixa) { geo = new THREE.PlaneGeometry(faixa.larg, 1).rotateX(-Math.PI / 2).translate(0, 0, .5); } else geo = this.leque(circulo ? 360 : cone, alcance);
    p.f.geometry = p.b.geometry = geo; const a = { p, dono, t: 0, dur, alcance: circulo?.raio ?? alcance, faixa, circulo, fim: () => { a.t = 1e9; } }; this.avisos.push(a); return a;
  }
  numero(pos, texto, classe = '') {
    if (this.longe(pos, 24)) return; if (this.numeros.length > 14) this.numeros.shift().el.remove();
    const el = this.jogo.ui.el('div', { class: 'lu-num ' + classe, pai: this.camada }); el.textContent = texto; this.numeros.push({ el, x: pos.x + (Math.random() - .5) * .5, y: pos.y, z: pos.z + (Math.random() - .5) * .5, t: 0 });
  }
  /** Sinal sobre a cabeça por `dur` s. tipo: medo | alerta | raiva | amigo. vida=true mostra a barra. */
  sinal(c, icone, { tipo = 'alerta', texto = '', dur = 1.6, vida = false } = {}) {
    let x = this.sinais.get(c); if (!x) { x = { el: this.jogo.ui.el('div', { class: 'lu-sinal', pai: this.camada }) }; this.sinais.set(c, x); }
    const k = icone + tipo + texto + vida; x.fim = this.jogo.tempo + dur; if (x.k === k) return; x.k = k; x.vida = vida;
    x.el.className = 'lu-sinal ' + tipo; x.el.innerHTML = `${icone ? `<b>${icone}</b>` : ''}${this.jogo.ui.escapar(texto)}${vida ? '<div class="v"><i></i></div>' : ''}`; x.barra = x.el.querySelector('i');
  }
  /** Posição no mundo → tela. null se atrás da câmera. */
  tela(x, y, z) { v.set(x, y, z).project(this.jogo.camera); return v.z > 1 || Math.abs(v.x) > 1.15 || Math.abs(v.y) > 1.2 ? null : [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }
  por(el, p, dy = 0) { if (!p) { el.style.display = 'none'; return; } el.style.display = ''; el.style.transform = `translate(${p[0].toFixed(1)}px,${(p[1] + dy).toFixed(1)}px) translate(-50%,-100%)`; }
  tremer(f, pos = null) { const j = this.partida.jogador; if (!j) return; const d = pos ? Math.hypot(pos.x - j.pos.x, pos.z - j.pos.z) : 0; if (d < 14) j.controle.cam.tremer(f * (1 - d / 14)); }
  /** Seta vermelha na borda, na direção de quem feriu o jogador. */
  dor(dir, q) { this.dorT = Math.min(.9, .35 + q / 45); if (dir) { const cam = this.partida.jogador.controle.cam, a = Math.atan2(-dir.x, -dir.z), g = cam.giro - a; this.dorEl.firstChild.style.transform = `rotate(${g}rad) translateY(-210px)`; this.dorEl.firstChild.style.display = ''; } else this.dorEl.firstChild.style.display = 'none'; }
  atualizar(dt) {
    let n = 0;
    for (let i = this.vivas.length - 1; i >= 0; i--) {
      const p = this.vivas[i]; p.t += dt; if (p.t > p.vida) { this.vivas[i] = this.vivas.at(-1); this.vivas.pop(); continue; }
      p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < p.chao) { p.y = p.chao; p.vy *= -.3; p.vx *= .6; p.vz *= .6; }
    }
    for (const p of this.vivas) { const k = p.tam * Math.min(1, (p.vida - p.t) / p.vida * 2.5); m4.compose(v.set(p.x, p.y, p.z), q.setFromEuler(eu.set(p.r + p.t * 7, p.r, p.t * 5)), s.set(k, k, k)); this.im.setMatrixAt(n, m4); this.im.setColorAt(n++, cor.set(p.cor)); }
    this.im.count = n; this.im.visible = n > 0; if (n) { this.im.instanceMatrix.needsUpdate = true; this.im.instanceColor.needsUpdate = true; }
    for (let i = this.avisos.length - 1; i >= 0; i--) {
      const a = this.avisos[i], g = a.p.g, k = a.t / a.dur; a.t += dt;
      if (k >= 1 || !a.dono.vivo) { g.visible = false; a.p.livre = true; if (a.faixa) a.p.f.geometry.dispose(); this.avisos.splice(i, 1); continue; }
      const o = a.circulo?.pos || a.dono.pos; g.visible = true; g.position.set(o.x, (a.circulo ? this.partida.mundo.tetoEm(o.x, o.z) : o.y) + .09, o.z); g.rotation.y = a.dono.ator.rot;
      const L = a.faixa ? a.faixa.comp : a.alcance; a.p.b.scale.set(a.faixa ? 1 : L, 1, L); a.p.f.scale.set(a.faixa ? 1 : L * k, 1, L * k); a.p.f.material.opacity = .22 + .4 * k;
      a.p.ex.visible = !a.circulo; a.p.ex.position.y = a.dono.ator.altura + .22 + (a.dono.voo || 0); const e = k < .15 ? k / .15 : 1; a.p.ex.scale.setScalar(e * (1.5 - .35 * k)); a.p.ex.rotation.y = this.jogo.tempo * 5;
    }
    const cam = this.jogo.camera; cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
    for (let i = this.numeros.length - 1; i >= 0; i--) { const e = this.numeros[i]; e.t += dt; if (e.t > .85) { e.el.remove(); this.numeros.splice(i, 1); continue; } this.por(e.el, this.tela(e.x, e.y + e.t * .7, e.z)); e.el.style.opacity = Math.min(1, (0.85 - e.t) * 3); }
    for (const [c, x] of this.sinais) {
      if (this.jogo.tempo > x.fim || !c.vivo) { x.el.remove(); this.sinais.delete(c); continue; }
      this.por(x.el, this.longe(c.pos, 45) ? null : this.tela(c.pos.x, c.pos.y + c.ator.altura + .25 + (c.voo || 0), c.pos.z), c.aliado ? -42 : -4);   // o balão do aliado fica acima do marcador dele
      if (x.barra) x.barra.style.width = c.vida / c.vidaMax * 100 + '%';
    }
    this.dorT = Math.max(0, this.dorT - dt * 1.3); this.dorEl.style.opacity = this.dorT;
  }
  sair() { this.cena.remove(this.im); this.im.geometry.dispose(); this.im.material.dispose(); this.estilo.remove(); for (const e of [this.camada, this.mira, this.dorEl]) e.remove(); for (const p of this.poolAviso) this.cena.remove(p.g); }
}
