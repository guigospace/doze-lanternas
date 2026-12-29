// base.js — palco comum dos treinos: guarda e devolve jogador, câmera, entrada e cena; contagem, relógio, HUD e nota.
import * as THREE from 'three';
import { Voxels, mesh, PIXEL } from 'guigo-voxel-engine';
import { laco } from '../../../core/minijogos/laco.js';
import { escaparHTML, limitar, amortecer } from '../../../core/util.js';
import { HABILIDADES } from '../../../dados/habilidades.js';
import './treinos.css';
const G = Math.PI / 180, COR = (c) => new THREE.Color('#' + c);
/**
 * def: { titulo, regra (até 2 linhas; `tecla`), dur, armas?, montar(P) → { passo(dt, t), nota() } }.
 * Coordenadas locais do posto: +z = frente; a câmera olha para +z, logo a DIREITA da tela é −x.
 * tarefa: { titulo, texto } troca o título e põe uma introdução acima da regra (o distrito usa; a Sala de Exibição não).
 */
export async function palco(jogo, { cena, jogador, posto, nivel = 4, sinal = null, tarefa = null, hab = null }, def) {
  const titulo = tarefa?.titulo ?? def.titulo, H = HABILIDADES[hab], selo = H ? `<span class="melhora">Melhora <b>${H.icone} ${H.nome}</b></span>` : '';
  const ator = jogador.ator, e = jogo.entrada, cam = jogo.camera, base = new THREE.Vector3(posto.x, posto.y ?? 0, posto.z), rot = posto.rot ?? 0;
  const antes = { controle: jogador.controle, semCamera: jogador.semCamera, pos: ator.pos.clone(), rot: ator.rot, congelado: ator.congelado, vel: ator.vel.clone(), ordem: ator.grupo.rotation.order,
    cp: cam.position.clone(), cq: cam.quaternion.clone(), fov: cam.fov, D: ator.p.config?.rightWeapon ?? null, E: ator.p.config?.leftWeapon ?? null, semTrava: e.semTrava, laco: ator.nomeLaco };
  const raiz = new THREE.Group(); raiz.position.copy(base); raiz.rotation.y = rot; raiz.updateMatrixWorld(true);
  const geos = new Set(), mats = new Set(), presos = [], els = [], ossos = new Map(), ab = new AbortController(), part = [];
  const desmapear = e.controle.mapear({ B: 'Escape', ...def.gp });   // no controle, B desiste
  const semToque = e.toque.usar(() => ({ sair: true, ...(typeof def.tq === 'function' ? def.tq(P) : def.tq) }));   // na tela: os botões deste treino
  let trocou = false, mdx = 0, mdy = 0, teveTrava = !!document.pointerLockElement, visto = 0, popT = 0, treme = 0, ultimaCam = null;
  const el = (cls, html) => { const x = jogo.ui.el('div', { class: cls, html }); els.push(x); return x; };
  const t2h = (s) => escaparHTML(s).replace(/`([^`]+)`/g, '<span class="tecla">$1</span>');
  const P = {
    jogo, ator, raiz, nivel, cena, distrito: jogo.estado?.tributo?.distrito, dif: limitar((nivel - 1) / 9, 0, 1), dur: def.dur, est: {}, mouse: { dx: 0, dy: 0 }, pose: null,
    acaso: (a, b) => a + Math.random() * (b - a), de: (l) => l[Math.floor(Math.random() * l.length)],
    w: (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(raiz.matrixWorld),
    /** Malha de voxels: desenho(v) → adicionada a `pai`. */
    vox(desenho, { size = PIXEL, origin = 'base', pai = raiz, pos = [0, 0, 0] } = {}) { const v = new Voxels(); desenho(v); const m = mesh(v, { size, origin }); geos.add(m.geometry); m.castShadow = m.receiveShadow = true; m.position.set(...pos); pai.add(m); return m; },
    mat(cor, { luz = false, op = 1 } = {}) { const m = new (luz ? THREE.MeshBasicMaterial : THREE.MeshLambertMaterial)({ color: COR(cor), transparent: op < 1, opacity: op, depthWrite: op >= 1 }); mats.add(m); return m; },
    /** Bloco liso com material próprio (muda de cor à vontade). */
    bloco(w, h, d, cor, { pos = [0, 0, 0], pai = raiz, sombra = true, ...o } = {}) { const g = new THREE.BoxGeometry(w, h, d); geos.add(g); const m = new THREE.Mesh(g, P.mat(cor, o)); m.position.set(...pos); m.castShadow = sombra && !o.luz; pai.add(m); return m; },
    grupo(pos = [0, 0, 0], pai = raiz) { const g = new THREE.Group(); g.position.set(...pos); pai.add(g); return g; },
    prender(obj, osso) { const o = ator.grupo.getObjectByName(osso); if (o) { o.add(obj); presos.push(obj); } return obj; },
    por(x, z, r = 0, y = null) { const p = P.w(x, y ?? 0, z); ator.pos.x = p.x; ator.pos.z = p.z; if (y !== null) ator.pos.y = p.y; ator.rot = rot + r; },
    armas(D, E = null) { ator.vestir({ rightWeapon: D, leftWeapon: E }); trocou = true; },
    /** Gira um osso (graus), só dentro de P.pose; k mistura com o clipe. */
    osso(n, x, y = 0, z = 0, k = 1) { const o = ator.grupo.getObjectByName(n); if (!o) return; if (!ossos.has(n)) ossos.set(n, { o, q: o.quaternion.clone(), p: o.position.clone() }); q1.setFromEuler(e1.set(x * G, y * G, z * G)); o.quaternion.slerp(q1, k); },
    descer(m) { const o = ator.grupo.getObjectByName('Quadril'); if (!o) return; if (!ossos.has('Quadril')) ossos.set('Quadril', { o, q: o.quaternion.clone(), p: o.position.clone() }); o.position.y -= m; },
    aperta(c) { const r = e.pressionou(c, true); if (r) e.consumir(c); return r; },
    segura: (c) => e.segurando(c, true), solta: (c) => e.soltou(c, true),
    camera(pos, alvo, vel = 0, dt = 0) { const a = P.w(...pos), b = P.w(...alvo); if (!ultimaCam || !vel) ultimaCam = { a, b }; else for (const [u, v] of [[ultimaCam.a, a], [ultimaCam.b, b]]) for (const k of ['x', 'y', 'z']) u[k] = amortecer(u[k], v[k], vel, dt); },
    tremer(f = .06) { treme = Math.max(treme, f); },
    som: (n, o) => jogo.audio.tocar(n, o),
    fala(txt, bom = null, dur = .75) { pop.textContent = txt; pop.className = 'trpop' + (bom === true ? ' boa' : bom === false ? ' ma' : ''); popT = dur; },
    acerto(txt, pos = null, tom = 1) { P.fala(txt, true); P.som('bom', { tom }); if (pos) P.fagulhas(pos, 'F0A63A'); },
    erro(txt, pos = null) { P.fala(txt, false); P.som('erro'); P.tremer(); if (pos) P.fagulhas(pos, 'D8432B', 6); },
    /** Estilhaços voxel em coordenadas locais. */
    fagulhas(pos, cor = 'F0A63A', n = 10, vel = 2) { for (let i = 0; i < n; i++) { const m = P.bloco(.045, .045, .045, cor, { pos, luz: true }); part.push({ m, v: new THREE.Vector3(P.acaso(-1, 1), P.acaso(.2, 1.4), P.acaso(-1, 1)).multiplyScalar(vel), t: P.acaso(.4, .8) }); } },
    placar(txt) { plc.textContent = txt; },
    /** Área livre do HUD (medidores). */
    extra(html) { ex.innerHTML = html; return ex; }, mira() { return el('trmira', ''); }, el,
  };
  const q1 = new THREE.Quaternion(), e1 = new THREE.Euler();
  let pop, plc, ex, r;
  const relaxa = () => { for (const { o, q, p } of ossos.values()) { o.quaternion.copy(q); o.position.copy(p); } ossos.clear(); };
  const quadro = (dt) => {
    P.mouse.dx = mdx + e.gpdx; P.mouse.dy = mdy + e.gpdy; mdx = mdy = 0;
    if (popT > 0 && (popT -= dt) <= 0) pop.textContent = '';
    for (let i = part.length - 1; i >= 0; i--) { const f = part[i]; f.t -= dt; f.v.y -= 7 * dt; f.m.position.addScaledVector(f.v, dt); f.m.rotation.x += 9 * dt; if (f.t <= 0) { P.tirar(f.m); part.splice(i, 1); } }
    if (++visto > 2) ator.atualizar(dt);            // o capítulo não está atualizando o corpo: fazemos nós
    if (ultimaCam) { cam.position.copy(ultimaCam.a); cam.up.set(0, 1, 0); cam.lookAt(ultimaCam.b); if (treme > .002) { cam.position.x += (Math.random() - .5) * treme; cam.position.y += (Math.random() - .5) * treme; treme *= Math.exp(-7 * dt); } }
    const preso = !!document.pointerLockElement; if (e.tq) teveTrava = false;
    if (teveTrava && !preso) { teveTrava = false; if (document.hasFocus()) return true; jogo.pausar(true); } else if (preso) teveTrava = true;
    if (!preso && e.querPonteiro && !e.semTrava && e.pressionou('Mouse0', true)) e.travar();
    return !!sinal?.aborted || e.pressionou('Escape', true) || !raiz.parent;
  };
  P.tirar = (m) => { m.removeFromParent(); m.traverse((o) => { if (o.geometry && geos.delete(o.geometry)) o.geometry.dispose(); if (o.material && mats.delete(o.material)) o.material.dispose(); }); };
  try {
    e.bloquear('treino', true); jogador.controle = false; jogador.semCamera = true; jogo.ui.dica(null); ator.destino?.ok(false); ator.destino = null; ator.soltar(); ator.laco('Idle'); ator.vel.set(0, 0, 0);
    addEventListener('mousemove', (m) => { mdx += m.movementX || 0; mdy += m.movementY || 0; }, { signal: ab.signal });
    ator.grupo.rotation.order = 'YXZ'; cena.add(raiz);
    ator.atualizar = function (dt, c) { visto = 0; relaxa(); Object.getPrototypeOf(ator).atualizar.call(ator, dt, c); P.pose?.(dt); };
    if ('armas' in def) P.armas(...[def.armas].flat());
    const hud = el('tr', `<header><h3>${escaparHTML(titulo)}</h3>${selo}<b class="plc"></b></header>${tarefa?.texto ? `<p class="intro">${escaparHTML(tarefa.texto)}</p>` : ''}<p><span${def.regraGp ? ` data-gp="${escaparHTML(t2h(def.regraGp))}"` : ''}${def.regraTq ? ` data-tq="${escaparHTML(def.regraTq)}"` : ''}>${t2h(def.regra)}</span> <span class="sai"><span class="tecla">Esc</span> desiste</span></p><div class="ex"></div><div class="barra"><i style="width:100%"></i></div>`);
    pop = el('trpop', ''); plc = hud.querySelector('.plc'); ex = hud.querySelector('.ex'); const ba = hud.querySelector('.barra'), bi = ba.firstChild;
    P.por(0, 0); ator.pos.y = base.y; P.camera([1.4, 2, -3], [0, 1.1, 1.5]);
    const jogoT = def.montar(P); jogo._treino = P;   // _treino: só para testes
    let n = -1, ini = null; const bot = el('trcomeca', '<span class="tecla">Espaço</span> Começar');   // ninguém corre antes de ler
    const cancelou = await laco(jogo, (dt, t) => {
      if (quadro(dt)) return true; if (ini === null) { jogoT.espera?.(dt, t); if (t > .4 && ['Space', 'Enter', 'KeyE', 'Mouse0'].some((c) => e.pressionou(c, true))) { ini = t; bot.remove(); P.som('clique'); e.novas.clear(); } return; } const k = Math.floor((t - ini - .15) / .6);
      if (k >= 0 && k !== n) { n = k; if (k > 2) return false; P.fala(String(3 - k), null, .6); pop.classList.add('conta'); P.som('tique', { tom: .8 + k * .1 }); }
      jogoT.espera?.(dt, t);
    });
    let nota = 0;
    if (!cancelou) {
      P.fala('Vai!', true); P.som('sino', { vol: .5, tom: 1.6 }); P.valendo = true; hud.classList.add('valendo'); let tq = 6;
      r = await laco(jogo, (dt, t) => {
        if (quadro(dt)) return 'cancela';
        const f = jogoT.passo(dt, t), resta = P.dur - t; bi.style.width = Math.max(0, resta / P.dur) * 100 + '%'; ba.classList.toggle('fim', resta < 5);
        if (resta < tq && resta > 0) { tq = Math.floor(resta); P.som('tique'); }
        if (f || resta <= 0) return 'fim';
      });
      nota = limitar(jogoT.nota() || 0, 0, 1); P.valendo = false;
    } else r = 'cancela';
    if (r === 'fim') {
      const frase = nota >= .9 ? 'Perfeito!' : nota >= .7 ? 'Muito bom!' : nota >= .45 ? 'Nada mal.' : nota >= .2 ? 'Dá para melhorar.' : 'Não foi dessa vez.';
      pop.textContent = ''; const c = el('trnota folha', `<h3>${escaparHTML(titulo)}</h3><h2>0</h2><p>${frase}</p>${selo}`), h = c.querySelector('h2'); P.som(nota >= .45 ? 'sucesso' : 'erro');
      await laco(jogo, (dt, t) => { quadro(dt); h.textContent = Math.round(nota * 100 * Math.min(1, t / .7)); return t > 2.1 || (t > .9 && (P.aperta('Space') || P.aperta('KeyE') || P.aperta('Mouse0'))) || undefined; });
      return { nota };
    }
    P.fala(tarefa ? 'Você parou no meio' : 'Treino interrompido', false, 2); await laco(jogo, (dt, t) => { quadro(dt); return t > 1.4 || undefined; });   // o navegador só deixa prender o ponteiro de novo ~1,3 s depois do Esc
    return { nota: 0, cancelado: true };
  } finally {
    desmapear(); semToque(); ab.abort(); relaxa(); try { P.aoSair?.(); } catch (x) { console.error(x); } delete ator.atualizar; if (jogo._treino === P) delete jogo._treino;
    for (const o of presos) { o.removeFromParent(); } raiz.removeFromParent(); for (const g of geos) g.dispose(); for (const m of mats) m.dispose(); for (const x of els) x.remove();
    ator.soltar(); if (trocou) ator.vestir({ rightWeapon: antes.D, leftWeapon: antes.E }); ator.laco(antes.laco || 'Idle', 0);
    ator.congelado = antes.congelado; ator.grupo.rotation.order = antes.ordem; ator.grupo.rotation.set(0, antes.rot, 0); ator.pos.copy(antes.pos); ator.rot = antes.rot; ator.vel.copy(antes.vel); ator.noChao = true;
    jogador.controle = antes.controle; jogador.semCamera = antes.semCamera; cam.fov = antes.fov; cam.updateProjectionMatrix(); cam.position.copy(antes.cp); cam.quaternion.copy(antes.cq);
    e.semTrava = antes.semTrava; e.novas.clear(); e.liberar('treino');
  }
}
