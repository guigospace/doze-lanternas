// peso.js — golpes próprios de espada, lança e bastão. O corpo inteiro trabalha: recua e torce, dispara, passa do ponto e só então volta.
// Cada pose diz onde fica a mão (frações do braço a partir do ombro, no sistema do tronco), para onde aponta a arma (no sistema do corpo em pé) e o corpo.
// x+ = esquerda do personagem; Y+ gira a frente para a esquerda; X- leva a perna para a frente. O tempo de cada parte fica em tempoDoClipe().
import * as THREE from 'three';
const G = Math.PI / 180, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), eu = new THREE.Euler();
const deg = (r, q = Q()) => q.setFromEuler(eu.set(r[0] * G, r[1] * G, r[2] * G)), suave = (t) => t * t * (3 - 2 * t);
/** Instantes de todo golpe: fim do preparo, contato, fim do embalo, duração. */
export const PARTES = { arma: .4, bate: .5, segue: .62, fim: 1 };
const pose = (mao, ponta, quadril, tronco, cabeca, pernas, y = 0, z = 0) => ({ mao, ponta, y, z, p: { Quadril: [0, quadril, 0], Tronco: tronco, Cabeca: cabeca, PernaD: [pernas[0], 0, 0], PernaE: [pernas[1], 0, 0], Capa: [Math.max(0, tronco[0]) * 1.2, 0, 0] } });
// [preparo, contato, embalo]; duas = a mão esquerda também segura o cabo durante o golpe; braco = o braço livre [preparo, embalo]
const ESPADA = { braco: [[-38, 0, 22], [30, 0, 26]], golpes: [
  [pose([-.5, .38, -.02], [-.5, .62, -.6], -14, [-9, -30, 0], [5, 40, 0], [16, -16], -.01, -.03), pose([-.12, -.18, .92], [-.12, .3, .95], 8, [13, 10, 0], [-9, -14, 0], [-28, 18], -.03, .05), pose([.42, -.6, .55], [.82, -.5, .3], 16, [22, 30, 0], [-15, -36, 0], [-32, 20], -.05, .07)],   // de cima, da direita para a esquerda
  [pose([.52, .02, .4], [.78, .45, -.44], 16, [2, 40, 0], [-2, -48, 0], [-14, 12], -.02, 0), pose([-.08, -.16, .95], [.1, .14, 1], -4, [12, -4, 0], [-9, 6, 0], [18, -28], -.03, .04), pose([-.8, -.02, .4], [-.92, .12, -.2], -16, [10, -36, 0], [-6, 46, 0], [20, -32], -.04, .06)],   // revés
  [pose([-.2, .8, .02], [-.08, .45, -.9], -8, [-16, -12, 0], [10, 18, 0], [20, -20], .015, -.05), pose([-.04, .02, .98], [0, .5, .87], 6, [18, 6, 0], [-14, -10, 0], [-32, 24], -.05, .07), pose([.06, -.62, .72], [.08, -.62, .78], 8, [36, 10, 0], [-26, -14, 0], [-38, 26], -.09, .1)],   // de cima para baixo, com o corpo todo
] };
const LANCA = { duas: true, golpes: [
  [pose([-.5, -.42, -.42], [.06, .1, 1], -16, [-7, -34, 0], [5, 46, 0], [20, -20], -.02, -.06), pose([-.02, -.28, .9], [0, .02, 1], 12, [16, 20, 0], [-12, -28, 0], [-34, 26], -.05, .1), pose([.06, -.26, .96], [.02, 0, 1], 16, [20, 26, 0], [-15, -36, 0], [-38, 28], -.06, .13)],   // estocada
  [pose([-.52, .05, -.4], [.05, -.12, 1], -18, [-10, -36, 0], [7, 50, 0], [22, -20], 0, -.05), pose([0, -.1, .92], [0, -.12, 1], 12, [18, 18, 0], [-13, -26, 0], [-34, 26], -.05, .1), pose([.06, -.2, .97], [.02, -.2, 1], 16, [24, 24, 0], [-18, -34, 0], [-38, 28], -.07, .13)],   // estocada alta
  [pose([-.6, .02, -.15], [-.9, .25, -.35], -22, [-6, -42, 0], [4, 56, 0], [20, -18], -.01, -.04), pose([.02, -.22, .85], [-.05, .02, 1], 10, [14, 14, 0], [-10, -20, 0], [-30, 22], -.05, .06), pose([.4, -.4, .6], [.95, -.18, .1], 24, [18, 40, 0], [-12, -56, 0], [-32, 24], -.06, .07)],   // varre de lado a lado
] };
const BASTAO = { duas: true, golpes: [
  [pose([-.58, .15, -.1], [-.82, .45, -.4], -18, [-7, -40, 0], [4, 52, 0], [18, -18], -.01, -.04), pose([0, -.18, .85], [-.08, .1, 1], 10, [13, 14, 0], [-9, -20, 0], [-30, 20], -.04, .06), pose([.42, -.36, .58], [.94, -.12, .15], 22, [18, 38, 0], [-12, -54, 0], [-34, 22], -.05, .07)],
  [pose([.45, .05, .5], [.88, .35, -.3], 20, [0, 42, 0], [0, -56, 0], [-16, 14], -.02, 0), pose([-.02, -.2, .85], [.08, .05, 1], -6, [13, -6, 0], [-9, 10, 0], [20, -30], -.04, .05), pose([-.62, -.25, .42], [-.95, -.05, .15], -20, [14, -38, 0], [-9, 54, 0], [22, -34], -.05, .07)],
  [pose([-.12, .62, .15], [-.05, .5, -.88], -8, [-18, -10, 0], [12, 16, 0], [22, -22], .015, -.05), pose([.02, -.02, .9], [0, .42, .9], 6, [20, 4, 0], [-15, -8, 0], [-34, 26], -.05, .08), pose([.06, -.5, .72], [.04, -.5, .86], 8, [38, 8, 0], [-28, -12, 0], [-40, 28], -.1, .11)],
] };
const POSES = { sword1H: ESPADA, spear: LANCA, staff: BASTAO }, NOMES = ['Golpe1', 'Golpe2', 'Golpe3'];
/** Braço de dois ossos: ombro e cotovelo que levam o punho até `alvo` (sistema do tronco), com o cotovelo para `polo`. */
function dobrar(B, alvo, polo, qb, qa) {
  const t = alvo.clone().sub(B.ombro), d = t.length() || 1e-4, eixo = V(1, 0, 0), h = V(); let a = 0, b = 150 * G;
  for (let i = 0; i < 18; i++) { const m = (a + b) / 2; h.copy(B.punho).applyAxisAngle(eixo, -m).add(B.cotovelo); if (h.length() > d) a = m; else b = m; }
  qa.setFromAxisAngle(eixo, -a); h.copy(B.punho).applyQuaternion(qa).add(B.cotovelo); const n = t.clone().normalize(); qb.setFromUnitVectors(h.clone().normalize(), n);
  /* gira em volta da linha ombro-mão até o cotovelo cair do lado certo */
  const c = B.cotovelo.clone().applyQuaternion(qb).projectOnPlane(n), p = polo.clone().projectOnPlane(n); if (c.lengthSq() > 1e-9 && p.lengthSq() > 1e-9) { const g = Math.atan2(c.clone().cross(p).dot(n), c.dot(p)); qb.premultiply(Q().setFromAxisAngle(n, g)); }
}
/** Golpe1..3 e GolpeF desta arma neste corpo, ou null se ela usa os golpes do motor. */
export function golpesComPeso(p) {
  const arma = p.config?.rightWeapon, def = POSES[arma]; if (!def) return null; const raiz = p.group, id = p.clips.Idle, osso = (n) => raiz.getObjectByName(n), malha = osso('ArmaD')?.children[0]; if (!malha || !osso('AntebracoE')) return null;
  const val = (n, t) => { const x = id.tracks.find((k) => k.name === `${n}.${t}`); return x && Array.from(x.values.slice(0, x.getValueSize())); }, quat = (n) => { const v = val(n, 'quaternion'); return v ? Q().fromArray(v) : Q(); };
  const lado = (L) => ({ ombro: osso('Braco' + L).position.clone(), cotovelo: osso('Antebraco' + L).position.clone(), punho: (osso('Arma' + L)?.position || osso('ArmaD').position.clone().multiply(V(-1, 1, 1))).clone() }), D = lado('D'), E = lado('E'); const comp = D.cotovelo.length() + D.punho.length();
  const monta = malha.quaternion.clone(), desmonta = monta.clone().invert(), livre = p.config.leftWeapon ? null : def.braco, S = .025;   /* um voxel */
  const repouso = () => { const q = quat('BracoD').multiply(quat('AntebracoD')), m = D.punho.clone().applyQuaternion(quat('AntebracoD')).add(D.cotovelo).applyQuaternion(quat('BracoD')).add(D.ombro); const corpo = {}; for (const n of ['Quadril', 'Tronco', 'Cabeca', 'PernaD', 'PernaE', 'Capa', 'BracoE', 'AntebracoE']) corpo[n] = quat(n); return { mao: m, arma: q.multiply(quat('ArmaD')).multiply(monta), corpo, y: 0, z: 0, duas: 0 }; };
  const perna = (p.measurements?.leg || 20) * .025, base = V(...(val('Quadril', 'position') || [0, perna, 0]));
  const montar = (tres, forte) => {
    const px = tres.map((k) => V(...k.ponta).normalize()), n1 = px[0].clone().cross(px[1]).normalize(), n2 = px[1].clone().cross(px[2]).normalize(); if (n2.dot(n1) < 0 || px[1].angleTo(px[2]) < .1) n2.copy(n1);
    return tres.map((k, i) => {
      const f = forte ? 1.18 : 1, corpo = {}; for (const [n, r] of Object.entries(k.p)) corpo[n] = deg(r.map((v) => v * f)); const y = px[i], fio = (i < 2 ? n1 : n2).clone().cross(y).normalize(), q = Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(y.clone().cross(fio), y, fio));
      q.premultiply(corpo.Quadril.clone().multiply(corpo.Tronco).invert()); if (livre) { corpo.BracoE = deg(i ? livre[1] : livre[0]); corpo.AntebracoE = deg([-34, 0, 0]); } else { corpo.BracoE = quat('BracoE'); corpo.AntebracoE = quat('AntebracoE'); }
      return { mao: V(...k.mao).multiplyScalar(comp).add(D.ombro), arma: q, corpo, y: k.y * f - (1 - Math.cos(Math.min(Math.abs(k.p.PernaD[0]), Math.abs(k.p.PernaE[0])) * f * G)) * perna, z: k.z * f, duas: def.duas ? 1 : 0 };
    });
  };
  const parado = repouso(), jogos = def.golpes.map((g) => montar(g, false)), T = [0, PARTES.arma, PARTES.bate, PARTES.segue, PARTES.fim];
  const clipe = (nome, chaves) => {
    const N = 48, tempos = Array.from({ length: N + 1 }, (_, i) => i / N), tr = {}, pos = [], qb = Q(), qa = Q(), bota = (n, q) => { const l = (tr[n] ||= []); if (l.length) { const k = l.length - 4; if (l[k] * q.x + l[k + 1] * q.y + l[k + 2] * q.z + l[k + 3] * q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w); } l.push(q.x, q.y, q.z, q.w); };
    let ant = null; for (const t of tempos) {
      let i = 0; while (i < 3 && t > T[i + 1]) i++; const a = chaves[i], b = chaves[i + 1], u = (t - T[i]) / (T[i + 1] - T[i]), k = i === 0 || i === 3 ? suave(u) : u, corpo = {}; for (const n in a.corpo) corpo[n] = a.corpo[n].clone().slerp(b.corpo[n], k);
      const mao = a.mao.clone().lerp(b.mao, k); if (i !== 1 && i !== 2) { const o = D.ombro, r = a.mao.distanceTo(o) + (b.mao.distanceTo(o) - a.mao.distanceTo(o)) * k; mao.sub(o).setLength(Math.max(mao.length(), r * .8)).add(o); }   /* a mão contorna o corpo em vez de atravessá-lo */
      const q = a.arma.clone().slerp(b.arma, k); dobrar(D, mao, V(-.8, -.55, -.35), qb, qa); bota('BracoD', qb.clone()); bota('AntebracoD', qa.clone()); bota('ArmaD', qb.clone().multiply(qa).invert().multiply(q).multiply(desmonta));
      const w = a.duas + (b.duas - a.duas) * k; if (w > 0) { const cabo = V(0, 1, 0).applyQuaternion(q), real = D.punho.clone().applyQuaternion(qa).add(D.cotovelo).applyQuaternion(qb).add(D.ombro), max = (E.cotovelo.length() + E.punho.length()) * .97; let melhor = null;
        for (let g = -8; g <= 14; g++) { if (Math.abs(g) < 4) continue; const pt = cabo.clone().multiplyScalar(g * S).add(real), falta = Math.max(0, pt.distanceTo(E.ombro) - max), c = falta * 60 + Math.abs(g - 7) * .05 + (ant === null ? 0 : Math.abs(g - ant) * .35); if (!melhor || c < melhor.c) melhor = { c, pt, g }; } ant = melhor.g;
        dobrar(E, melhor.pt, V(.8, -.6, -.2), qb, qa); corpo.BracoE.slerp(qb, w); corpo.AntebracoE.slerp(qa, w); }
      for (const n in corpo) bota(n, corpo[n]); pos.push(base.x, base.y + a.y + (b.y - a.y) * k, base.z + a.z + (b.z - a.z) * k);
    }
    const l = []; for (const t of id.tracks) { const [n, tipo] = t.name.split('.'); if (tipo === 'quaternion' && tr[n]) continue; if (t.name === 'Quadril.position') continue; const v = Array.from(t.values.slice(0, t.getValueSize())); l.push(new t.constructor(t.name, [0, 1], [...v, ...v])); }
    for (const n in tr) if (osso(n)) l.push(new THREE.QuaternionKeyframeTrack(n + '.quaternion', tempos, tr[n])); l.push(new THREE.VectorKeyframeTrack('Quadril.position', tempos, pos));
    const c = new THREE.AnimationClip(nome, 1, l); c.userData = { impact: PARTES.bate, peso: true, loop: false }; return c;
  };
  /* o segundo e o terceiro partem de onde o anterior terminou: a sequência emenda sem voltar à guarda */
  return [...jogos.map((j, i) => clipe(NOMES[i], [i ? jogos[i - 1][2] : parado, ...j, parado])), clipe('GolpeF', [parado, ...montar(arma === 'spear' ? def.golpes[0] : def.golpes[2], true), parado])];
}
/** Em que ponto do clipe o corpo está. Sobe depressa e segura no alto, desce num estalo, crava, e só no fim volta à guarda. */
export function tempoDoClipe(g) {
  const { arma: A, bate: B, segue: F, fim } = PARTES, f = g.f;
  if (!g.feito) { const u = Math.min(1, g.t / f.prep), s = .74; if (u < s) { const k = u / s; return A * (1 - (1 - k) ** 2.2); } return A + (B - A) * ((u - s) / (1 - s)) ** 1.6; }
  const r = Math.min(1, (g.t - f.prep) / f.recup); if (r < .2) return B + (F - B) * (1 - (1 - r / .2) ** 2); return r < .56 ? F : F + (fim - F) * suave((r - .56) / .44);
}
