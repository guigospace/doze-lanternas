// lenha.js — Força: leve a marca do machado até o veio da tora, segure para juntar força e solte.
import * as THREE from 'three';
import { limitar, amortecer, mistura, suave } from '../../../core/util.js';
import './lenha.css';
const PI = Math.PI, V = .02, CEPO = .4, Z = .95, PE = 1.98, CABO = .56, MAO = .33;   // MAO: o braço trabalha ao lado da cabeça, nunca na frente dela
const qa = new THREE.Quaternion(), va = new THREE.Vector3(), vd = new THREE.Vector3(), vp = new THREE.Vector3(), BAIXO = new THREE.Vector3(0, -1, 0);
/** Leva a mão do ator (lado 'D' ou 'E') a um ponto do mundo, dobrando o cotovelo. Só dentro de P.pose, depois do tronco. */
export function agarrar(P, lado, alvo) {
  const g = P.ator.grupo, b = g.getObjectByName('Braco' + lado), f = g.getObjectByName('Antebraco' + lado); if (!b || !f) return; P.osso(b.name, 0, 0, 0, 0); P.osso(f.name, 0, 0, 0, 0);
  const l1 = f.position.length(), l2 = l1 * .95; b.updateWorldMatrix(true, false); b.getWorldPosition(va); vd.copy(alvo).sub(va); const d = limitar(vd.length(), .05, (l1 + l2) * .995); vd.normalize();
  const c = limitar((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1); vp.set(lado === 'D' ? -.6 : .6, -1, -.2).transformDirection(g.matrixWorld); vp.addScaledVector(vd, -vp.dot(vd)).normalize();
  vd.multiplyScalar(c).addScaledVector(vp, Math.sqrt(1 - c * c)); b.parent.getWorldQuaternion(qa).invert(); b.quaternion.setFromUnitVectors(BAIXO, vd.applyQuaternion(qa).normalize());
  f.updateWorldMatrix(true, false); f.getWorldPosition(va); vd.copy(alvo).sub(va).normalize(); b.getWorldQuaternion(qa).invert(); f.quaternion.setFromUnitVectors(BAIXO, vd.applyQuaternion(qa).normalize());
}
/** nome, raio e altura em voxels, força pedida (0..1), golpes, casca, miolo claro e escuro. */
const TIPOS = {
  comum: ['Comum', 11, 19, .38, 1, '6B4423', 'E2CB9D', 'CFAE74'], no: ['Com nó', 12, 21, .5, 1, '5E4630', 'E6C793', 'C99F63'],
  umida: ['Úmida', 12, 21, .7, 1, '2F3D38', '9FA98A', '7D8B70'], grossa: ['Grossa: 2 golpes', 16, 23, .6, 2, '57371F', 'E2CB9D', 'C39A5E'],
};
const ORDEM = ['comum', 'no', 'umida', 'grossa', 'comum', 'umida', 'no', 'grossa', 'comum', 'umida'];

export const lenha = {
  titulo: 'Rachar lenha', dur: 45, armas: null,
  regra: 'Leve a marca até o veio da tora com o mouse ou `A` `D`. Segure o clique ou `Espaço` e solte com a força na faixa verde.\nForça de menos prende o machado. Força demais cansa.',
  regraTq: 'Arraste para levar a marca até o veio da tora. Segure Golpe e solte com a força na faixa verde.\nForça de menos prende o machado. Força demais cansa.', tq: { olhar: true, botoes: [['Mouse0', 'Golpe', 'g']] },
  regraGp: 'Leve a marca até o veio da tora com `L`. Segure `RT` ou `Espaço` e solte com a força na faixa verde.\nForça de menos prende o machado. Força demais cansa.',
  montar(P) {
    const e = P.jogo.entrada, cam = P.jogo.camera, s = P.est, total = 8 + Math.round(P.dif * 2); Object.assign(s, { i: 0, soma: 0, feitas: 0, falhas: 0, modo: 'cai', t: 0, x: .12, forca: 0, cansado: false, total, tol: .046 - P.dif * .016, larg: .24 - P.dif * .09, preso: 0, golpes: 0 });
    // ——— terreiro: cepo, cerca e lascas no chão
    P.vox((v) => { v.cylinder(0, 0, 0, 19, (y) => (y < 3 ? 20 : 18), (x, y, z) => { const d = Math.hypot(x + .5, z + .5); return y > 17 ? (d > 16 ? '4A2F1A' : Math.floor(d) % 4 ? 'B58A55' : '95693A') : (x * 5 + z * 3) % 4 ? '5A3A20' : '472C17'; }); v.cylinder(0, 0, 19, 20, 17, (x, y, z) => (Math.floor(Math.hypot(x + .5, z + .5)) % 4 ? 'BD935E' : '9B7040')); }, { size: V, origin: 'none', pos: [0, 0, Z] });
    P.vox((v) => { for (const x of [-100, -60, -20, 20, 60, 97]) v.box(x, 0, 0, x + 4, 34, 4, '6B4423'); for (const y of [12, 25]) v.box(-104, y, 1, 104, y + 4, 3, (x) => (x % 19 ? '8A5A30' : '6B4423')); }, { pos: [0, 0, 3.6] });
    P.vox((v) => { for (let i = 0; i < 70; i++) { const a = i * 2.4, r = 20 + (i * 7) % 38; v.set(Math.round(Math.cos(a) * r), 0, Math.round(Math.sin(a) * r * .7), i % 3 ? 'E2CB9D' : 'C39A5E'); } }, { origin: 'none', pos: [0, 0, Z] });
    // ——— machado: a origem é o fio, o cabo vai para quem golpeia
    const machado = P.grupo(); machado.rotation.order = 'YXZ'; P.vox((v) => {
      v.box(-1, 4, -2, 1, 6, 27, (x, y, z) => (z > 20 ? '7A2A1C' : z % 9 ? 'B98549' : 'A8743E')); for (let y = 0; y < 9; y++) { const l = y < 4 ? 5 - y * .5 : 3, w = y < 2 ? 1 : 2; v.box(-w, y, Math.round(-l), w, y + 1, Math.round(l), y < 2 ? 'EEF3F7' : y < 5 ? '9AA4B0' : '626B77'); }
    }, { pai: machado, origin: 'none' });
    // ——— pilhas: cada metade vira uma acha
    const pilha = [0, 0], LUGAR = []; for (let fila = 0, n = 4; n; fila++, n--) for (let c = 0; c < n; c++) LUGAR.push([(c - (n - 1) / 2) * .2, fila * .15]);
    const acha = (lado) => { const cs = P.acaso(0, 1) < .45, tom = P.de(['D2B07A', 'DDBD88', 'C6A169']), [x, y] = LUGAR[pilha[lado > 0 ? 0 : 1]++ % LUGAR.length], pos = [lado * 1.45 + x, y, 1.25]; return { pos, por() { P.vox((v) => { for (let b = 0; b < 6; b++) { const l = b < 1 || b > 4 ? 3 : 4; v.box(-l, b, -10, l, b + 1, 10, (a, y, c) => (c === -10 || c === 9 ? ((a + y + 9) % 3 ? 'F0DCB0' : 'C39A5E') : (cs ? y > 2 : y < 3) ? (c % 4 ? '6B4423' : '57371F') : tom)); } }, { pos }); } }; };
    for (const l of [1, -1]) for (const z of [1.02, 1.48]) P.bloco(.95, .04, .05, '4A2F1A', { pos: [l * 1.45, -.0, z] });
    // ——— tora: duas metades já cortadas no veio, encostadas
    let tora = null; const voando = [];
    function nova() {
      const id = ORDEM[s.i % ORDEM.length], [nome, r, h, pede0, golpes, casca, claro, escuro] = TIPOS[id], g = P.grupo([0, CEPO + 1.6, Z]); let c = 0; for (let k = 0; k < 30; k++) { c = Math.round(P.acaso(-.55, .55) * r); if (Math.abs(c * V - s.x) > .09) break; }
      const giro = P.acaso(-1, 1) * (id === 'comum' ? .22 : .38), desvio = id === 'no' ? (c > 0 ? -1 : 1) : 0, yn = Math.round(h * .45), fj = P.acaso(0, 6), jit = Array.from({ length: h }, (_, y) => Math.round(Math.sin(y * .42 + fj) * .9));
      const f = (y) => (y > h - 3 ? c : c + jit[y] + (desvio ? Math.round(-desvio * 6 * Math.exp(-(((y - yn) / 4) ** 2))) : 0)), zig = (z) => ((z + 40) % 7 < 3 ? 0 : 1), xn = desvio ? c + desvio * 1 : 99;
      const pinta = (x, y, z) => {
        const d = Math.hypot(x + .5, z + .5), k = x - f(y), frente = z < 0 && d > r - 1.7;
        if (y >= h - 3 && d < r - .5) { const q = x - c - zig(z); if (q >= -1 && q <= 1) return '1E0F08'; }
        if (frente && y < h) { if (k === 0) return '1E0F08'; if ((k === -1 || k === 1) && y > 1) return 'FFE2A6'; }
        if (frente && desvio) { const dn = Math.hypot((x + .5 - xn) / 1.1, (y - yn) / 1); if (dn < 4) return dn < 1.6 ? '2A1810' : dn < 2.8 ? 'B0713A' : '3A2414'; }
        if (d > r - 1.6) return y === h - 1 ? casca : (x * 7 + z * 11 + 400) % 5 < 2 ? casca : '#' + new THREE.Color('#' + casca).multiplyScalar(1.25).getHexString();
        return Math.floor(d + (id === 'umida' ? Math.sin(x) * .4 : 0)) % 3 ? claro : escuro;
      };
      const metades = [-1, 1].map((l) => { const m = P.grupo([0, 0, 0], g); P.vox((v) => { v.cylinder(0, 0, 0, h, r, pinta); const fora = []; for (const q of v.cells.values()) { const dentro = q.x >= f(q.y) + (q.y >= h - 3 ? zig(q.z) : 0) ? 1 : -1; if (dentro !== l || (q.y >= h - 2 && Math.abs(q.x - c - zig(q.z)) < 1 && Math.hypot(q.x + .5, q.z + .5) < r - .5)) fora.push([q.x, q.y, q.z]); } for (const q of fora) v.delete(...q); }, { size: V, origin: 'none', pai: m }); return m; });
      if (id === 'umida') for (let k = 0; k < 7; k++) P.bloco(.018, .05, .018, 'A9DDEB', { luz: true, pai: g, pos: [Math.sin(k * 2.2) * r * V * .8, .06 + (k * .11) % .3, -Math.sqrt(Math.max(0, 1 - (Math.sin(k * 2.2) * .8) ** 2)) * r * V - .008] });
      g.rotation.y = giro; const w = s.larg, pede = limitar(pede0 + P.acaso(-.05, .05), .2, .97 - w);
      tora = { id, nome, r: r * V, h: h * V, pede, golpes, g, metades, c: (c + .5) * V, falhas: 0, q: 0, abre: 0, vy: 0, yaw: giro, gx: 0, treme: 0 }; s.tora = tora; s.modo = 'cai'; s.t = 0; s.i++;
      zona.style.bottom = pede * 100 + '%'; zona.style.height = w * 100 + '%'; rot.textContent = nome;
    }
    // ——— a marca do machado sobre a tora
    const marca = P.grupo(), fio = P.bloco(.026, .014, 1, 'FFFFFF', { pai: marca, luz: true }), desceM = P.bloco(.026, .15, .014, 'FFFFFF', { pai: marca, luz: true }), bordas = [-1, 1].map((l) => P.bloco(.012, .01, 1, '12172B', { pai: marca, luz: true }));
    // ——— medidor
    const med = P.el('lnh', '<div><i></i><u></u></div><b></b><small></small>'), [caixa, rot, sub] = med.children, [cheio, zona] = caixa.children; const v3 = new THREE.Vector3();
    const projeta = (x, y, z) => { v3.copy(P.w(x, y, z)).project(cam); return [(v3.x + 1) / 2 * innerWidth, (1 - v3.y) / 2 * innerHeight]; };
    const xDaTela = (px) => { const y = CEPO + (tora?.h || .4), [a] = projeta(.5, y, Z), [b] = projeta(-.5, y, Z); return [.5 - (px - a) / (b - a), 1 / Math.abs(b - a)]; };
    let px = null; const andou = (ev) => { if (ev.pointerType === 'mouse' && !document.pointerLockElement) px = ev.clientX; }; addEventListener('pointermove', andou, true); P.aoSair = () => removeEventListener('pointermove', andou, true);
    // ——— corpo e machado: k de 0 (descanso) a 1 (no alto); golpe leva ao topo da tora
    P.por(0, PE, PI, 0); P.ator.congelado = true; const enquadra = () => P.camera(...(e.tq ? [[0, 1.85, -.6], [0, .98, 1]] : [[0, 1.9, -.62], [0, .73, 1]])); enquadra();
    const A = { k: 0, corpo: 0, bate: 0, dentro: 0, x: 0 }, H = new THREE.Vector3(), Hs = new THREE.Vector3(), cb = new THREE.Vector3(), eu = new THREE.Euler(0, 0, 0, 'YXZ'), mD = new THREE.Vector3();
    P.pose = () => {
      const g = A.golpe, k = A.k; P.osso('Tronco', mistura(4 - k * 10, 20, g), 0, 0); P.osso('Cabeca', mistura(14 + k * 8, 2, g), 0, 0); P.descer(g * .05); P.osso('PernaD', 12 - g * 4, 0, -7); P.osso('PernaE', -12 - g * 10, 0, 7);
      P.osso('BracoE', mistura(-12 - k * 38, 34, g), 0, mistura(14 + k * 10, 26, g)); P.osso('AntebracoE', mistura(-38 - k * 20, -24, g), 0, 0); P.ator.grupo.updateMatrixWorld(true); machado.updateWorldMatrix(true, false);
      agarrar(P, 'D', mD.set(0, .12, CABO).applyMatrix4(machado.matrixWorld));
    };
    A.golpe = 0;
    const moveMachado = (dt, T) => {
      const t = tora, a = t ? t.yaw : 0, alvoG = s.modo === 'desce' || s.modo === 'preso' ? 1 : 0; A.k = alvoG ? A.k : amortecer(A.k, s.modo === 'carrega' ? .35 + s.forca * .65 : 0, 14, dt); A.golpe = alvoG ? limitar(A.golpe + dt / .11, 0, 1) : amortecer(A.golpe, 0, 11, dt);
      const g = alvoG ? A.golpe ** 2 : A.golpe, mx = s.xm ?? 0; A.x = amortecer(A.x, mx, 18, dt); const bx = A.x + Math.sin(a) * CABO - MAO; A.corpo = amortecer(A.corpo, bx, 9, dt); const p = P.w(A.corpo, 0, PE); P.ator.pos.x = p.x; P.ator.pos.z = p.z;
      const tr = s.modo === 'carrega' && s.forca > t.pede + s.larg ? Math.sin(T * 60) * .012 : s.modo === 'preso' ? Math.sin(T * 26) * .02 : 0, fundo = s.modo === 'preso' ? .035 : s.fundo || 0;
      const ang = mistura(mistura(1.35, 2.35, suave(A.k)), s.modo === 'preso' ? .06 + Math.abs(tr) * 2 : 0, g); eu.set(ang, a * g, 0);
      cb.set(0, .1, CABO).applyEuler(eu); H.set(A.corpo + MAO + tr, mistura(.74, 1.17, suave(A.k)), PE - mistura(.2, .06, A.k)); Hs.set(A.x, CEPO + (t ? t.h : .4) - fundo, Z).add(cb); H.lerp(Hs, g); const arco = Math.sin(g * PI); H.y += arco * .1; H.z -= arco * .1; machado.position.copy(H).sub(cb); machado.rotation.copy(eu);
    };
    const mira = (dt) => {
      const t = tora, cs = Math.cos(t.yaw), lim = t.r + .02; cam.updateMatrixWorld(); const [, m] = xDaTela(0); let x = s.x;
      if (px !== null && !e.gp && !e.tq) { x = (xDaTela(px)[0] - t.gx) / cs; px = null; } else if (P.mouse.dx && (e.gp || e.tq || document.pointerLockElement)) x -= P.mouse.dx * (e.tq ? m / (2300 / Math.max(640, innerWidth)) : m * .8) / cs;
      const al = e.alavanca, d = al && !e.tq ? al.x * al.m : (P.segura('KeyD') || P.segura('ArrowRight') ? 1 : 0) - (P.segura('KeyA') || P.segura('ArrowLeft') ? 1 : 0); if (d) x -= d * .42 * dt; s.x = limitar(x, -lim, lim); s.xm = t.gx + s.x * cs; s.zm = Z - s.x * Math.sin(t.yaw);
    };
    const mostra = (dt, T) => {
      const t = tora; t.treme = Math.max(0, t.treme - dt * 4); t.g.position.x = t.gx + Math.sin(T * 70) * t.treme * .012; t.g.rotation.y = amortecer(t.g.rotation.y, t.yaw, 12, dt); t.metades.forEach((m, i) => { const l = i ? 1 : -1; m.position.x = l * t.abre * .022; m.rotation.z = -l * t.abre * .06; });
      const ve = s.modo === 'mira' || s.modo === 'carrega', no = Math.abs(s.x - t.c) < s.tol; if (no && !s.no && ve) P.som('tique', { tom: 1.4, vol: 1.5 }); s.no = no; marca.visible = ve; marca.position.set(t.gx, CEPO + t.h, Z); marca.rotation.y = t.g.rotation.y; const L = t.r * 2 + .1;
      fio.scale.z = L; fio.position.set(s.x, .012, 0); bordas.forEach((b, i) => { b.scale.z = L; b.position.set(s.x + (i ? 1 : -1) * .019, .01, 0); }); desceM.position.set(s.x, -.07, -t.r - .05); for (const q of [fio, desceM]) q.material.color.set(no ? '#6dff8a' : '#ffffff'); desceM.scale.x = fio.scale.x = no ? 1.35 : 1;
      const [mx, my] = projeta(.62, CEPO, Z); med.style.transform = `translate(${mx}px,${my}px)`; med.style.setProperty('--h', innerHeight * (e.tq ? .4 : .34) + 'px'); cheio.style.height = s.forca * 100 + '%'; med.classList.toggle('boa', s.forca >= t.pede && s.forca <= t.pede + s.larg); med.classList.toggle('passou', s.forca > t.pede + s.larg); med.classList.toggle('cansada', s.cansado); sub.textContent = s.cansado ? 'Cansado' : 'Força';
      for (let i = voando.length - 1; i >= 0; i--) { const f = voando[i]; f.t += dt / f.dur; const k = Math.min(1, f.t); f.m.position.set(mistura(f.de[0], f.pos[0], k), mistura(f.de[1], f.pos[1] + .1, k) + Math.sin(k * PI) * .55, mistura(f.de[2], f.pos[2], k)); f.m.rotation.z = f.l * k * -PI * 1.5; f.m.scale.setScalar(1 - k * .35); if (k >= 1) { P.tirar(f.m); f.por(); P.som('passo', { tom: .6, vol: 2 }); voando.splice(i, 1); } }
    };
    const cai = (dt) => { const t = tora; if (t.g.position.y > CEPO) { t.vy -= 22 * dt; t.g.position.y = Math.max(CEPO, t.g.position.y + t.vy * dt); if (t.g.position.y <= CEPO) { P.som('passo', { tom: .5, vol: 3 }); t.treme = .6; } return false; } return true; };
    function impacto() {
      const t = tora, d = Math.abs(s.x - t.c), topo = [s.xm, CEPO + t.h, Z - t.r * .6]; s.golpes++; const f = s.forca, demais = f > t.pede + s.larg; s.cansado = demais; s.forca = 0; P.jogo.entrada.controle?.vibrar?.(.4); P.fagulhas(topo, 'E2CB9D', 9, 1.8);
      if (d > s.tol) { t.falhas++; s.falhas++; t.treme = 1; s.modo = 'volta'; s.t = .38; P.som('bloqueio', { tom: .5, vol: .7 }); P.fala(demais ? 'Fora do veio, e cansou' : 'Fora do veio', false); P.tremer(.05); P.fagulhas(topo, '6B4423', 8, 2.2); return; }
      if (f < t.pede) { t.falhas++; s.falhas++; s.modo = 'preso'; s.t = 1.0; t.treme = .5; P.som('acerto', { vol: .6, tom: .8 }); P.fala('Fraco: prendeu', false, 1); return; }
      t.q += (1 - (demais ? .2 : 0) - limitar(d / s.tol - .5, 0, .5) * .2) / t.golpes; P.som('acerto', { vol: 1.1, tom: .9 + s.feitas * .03 }); P.som('golpe', { vol: .8, tom: .6 }); t.bons = (t.bons || 0) + 1; P.tremer(.09);
      if (t.bons < t.golpes) { t.abre = 1; t.treme = 1; t.gx = P.acaso(.05, .12) * (Math.random() < .5 ? -1 : 1); t.yaw = -t.yaw || .2; rot.textContent = 'Falta 1 golpe'; s.modo = 'volta'; s.t = .3; P.fala(demais ? 'Abriu, mas cansou' : 'Abriu! Mais um', true, .7); P.fagulhas(topo, 'FFE2A6', 14, 2.4); return; }
      s.soma += limitar(t.q - t.falhas * .17, .35, 1); s.feitas++; const limpo = !t.falhas && !demais; P.fala(demais ? 'Rachou, mas cansou' : limpo ? 'Golpe limpo!' : 'Rachou!', true, .6); P.som('bom', { tom: .8 + s.feitas * .05 }); P.fagulhas([s.xm, CEPO + t.h * .6, Z], 'FFE2A6', 24, 3);
      t.metades.forEach((m, i) => { const l = i ? 1 : -1, a = acha(l); P.raiz.attach(m); voando.push({ m, l, t: 0, dur: .62, de: m.position.toArray(), ...a }); }); t.g.visible = false; s.fundo = .3; s.modo = 'rachou'; s.t = .26;
    }
    let livre = false, T = 0; nova();
    return {
      espera(dt) { T += dt; cai(dt); enquadra(); mira(dt); mostra(dt, T); moveMachado(dt, T); if (s.modo === 'cai' && tora.g.position.y <= CEPO) s.modo = 'mira'; },
      passo(dt) {
        T += dt; enquadra(); const seg = P.segura('Mouse0') || P.segura('Space'), novo = P.aperta('Mouse0') | P.aperta('Space'); if (novo) livre = true; if (!seg) { if (s.modo !== 'carrega') livre = false; }
        if (s.modo === 'fim') { mostra(dt, T); moveMachado(dt, T); return (s.t -= dt) <= 0; }
        if (s.modo === 'cai' && cai(dt)) s.modo = 'mira';
        if (s.modo !== 'desce' && s.modo !== 'preso' && s.modo !== 'rachou') mira(dt);
        if (s.modo === 'mira' && seg && livre) { s.modo = 'carrega'; s.forca = 0; s.ok = false; P.som('interagir', { vol: .4, tom: .6 }); }
        if (s.modo === 'carrega') {
          if (seg) { s.forca = Math.min(1, s.forca + dt * (.9 + P.dif * .25) * (s.cansado ? .6 : 1)); if (!s.ok && s.forca >= tora.pede) { s.ok = true; P.som('tique', { tom: 1.1, vol: 2 }); } }
          else { s.modo = 'desce'; s.t = .11; livre = false; P.som('esquiva', { tom: 1.2 }); }
        } else if (s.modo === 'desce') { if ((s.t -= dt) <= 0) { A.golpe = 1; impacto(); } }
        else if (s.modo === 'preso') { if ((s.t -= dt) <= 0) { s.modo = 'volta'; s.t = .15; P.som('passo', { vol: 3 }); } }
        else if (s.modo === 'volta') { if ((s.t -= dt) <= 0) s.modo = 'mira'; }
        else if (s.modo === 'rachou') { if ((s.t -= dt) <= 0) { s.fundo = 0; if (s.feitas >= total) { s.modo = 'fim'; s.t = .9; } else { P.tirar(tora.g); nova(); } } }
        mostra(dt, T); moveMachado(dt, T); P.placar(`${s.feitas}/${total}`);
      },
      nota: () => s.soma / total,
    };
  },
};
