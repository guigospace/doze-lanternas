// cerimonia.js — a Cerimônia das Lanternas: a praça à noite, o arauto, as lanternas que o vento apaga e a despedida.
import * as THREE from 'three';
import { Voxels, mix, darken, materials } from 'guigo-voxel-engine';
import { Ator } from '../../core/ator.js';
import { parceiro } from '../../core/estado.js';
import { HABILIDADES, treinar as somar } from '../../dados/habilidades.js';
import { sorteador, limitar, mistura, suave } from '../../core/util.js';
import { Obra } from './obra.js';
import { lanternaFixa } from './pecas.js';
import { figura } from './gente.js';
const semQueixa = (p) => { p.catch(() => {}); return p; };   // pular rejeita também as esperas que ninguém mais escuta
const PULAR = Symbol('pular'), NOMES = ['Tomé', 'Lia', 'Bento', 'Iza', 'Caio', 'Nina', 'Davi', 'Rute', 'Otto', 'Mel', 'Raul', 'Cora', 'Ivo', 'Dora', 'Zeca', 'Lena', 'Joca', 'Alma', 'Teo', 'Bia'];
export const ARAUTO = { nome: 'Dom Florisberto Vésper', cfg: { name: 'Arauto', height: 'tall', width: 'narrow', breasts: false, skin: 'F3E6DC', hair: 'bald', brows: 'arched', eyes: 'almond', eyeColor: '8E44AD', mouth: 'smile', glasses: 'monocle', glassesColor: 'C9A227', earrings: 'drop', earringsColor: '2BB5B0', top: 'royalCoat', topColor1: '2BB5B0', topColor2: 'F08AB0', bottom: 'puffPants', bottomColor1: 'F2C14E', bottomColor2: 'D8432B', shoes: 'pointedShoes', shoeColor: '7A3E8E', gloves: 'long', gloveColor: 'F4F0E0', headwear: 'none', accessories: ['wideCape'], accessoryColor: 'F2C14E', facePaint: 'none', rightWeapon: null, leftWeapon: null } };

export function geoLanterna() { const v = new Voxels(); v.box(-3, 0, -3, 3, 1, 3, '4A3428', true); for (let y = 1; y < 11; y++) { const r = [4, 5, 6, 6, 6, 6, 6, 5, 5, 4][y - 1]; v.box(-r, y, -r, r, y + 1, r, y % 3 === 0 ? 'D9924A' : y < 5 ? 'FFD890' : 'F6B24A', true); } v.box(-2, 11, -2, 2, 12, 2, '4A3428', true); return v.geometry({ size: .035, origin: 'center' }); }
export function geoPessoa(a, b, pele, cabelo) { const v = new Voxels(); v.box(-3, 0, -2, 0, 10, 2, b); v.box(0, 0, -2, 3, 10, 2, darken(b, .9)); v.box(-4, 10, -2, 4, 21, 3, a); v.box(-6, 11, -2, -4, 20, 1, a); v.box(4, 11, -2, 6, 20, 1, a); v.box(-6, 9, -1, -4, 11, 1, pele); v.box(4, 9, -1, 6, 11, 1, pele); v.box(-4, 22, -3, 4, 30, 4, pele); v.box(-1, 21, -1, 1, 22, 1, pele); v.box(-5, 26, -4, 5, 32, 2, cabelo); v.box(-4, 30, 2, 4, 32, 5, cabelo); v.set(-2, 26, 4, '2A2018'); v.set(1, 26, 4, '2A2018'); return v.geometry({ size: .047 }); }
/** Chapéu-lustre: aro dourado, pingentes e velinhas acesas. */
export function chapeu() {
  const o = new Obra(null, null, { bloco: 0 }); o.cx(0, 0, 0, .46, .06, .46, '7A3E8E'); o.cx(0, .06, 0, .3, .22, .3, '7A3E8E'); o.cx(0, .28, 0, .06, .2, .06, 'C9A227');
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, x = Math.cos(a) * .4, z = Math.sin(a) * .4; o.cx(x * .5, .3, z * .5, .42, .035, .035, 'E0B84A', { ry: -a }); o.cx(x, .3, z, .05, .1, .05, 'FFF6E0'); o.cx(x, .4, z, .035, .06, .035, 'FFC23A', { brilho: true }); o.cx(x, .16, z, .045, .13, .045, i % 2 ? '9FE8F0' : 'F8B8D8', { brilho: true }); }
  o.cx(0, .48, 0, .1, .1, .1, 'E0B84A'); return o.unica();
}

export function cerimonia(ctx) {
  const { jogo, d, def, cena, mundo, luz, pr, lampadas, jogador, agua, festa, obra } = ctx, e = jogo.estado, par = parceiro(e), r = sorteador(e.semente + 'lanternas' + d.id), limpar = [];
  const cs = Math.cos(pr.rot), sn = Math.sin(pr.rot), W = (x, y, z) => [pr.x + x * cs + z * sn, pr.y + y, pr.z - x * sn + z * cs], V = (...a) => new THREE.Vector3(...W(...a));
  const atores = []; let t = 0, vivo = true, pulou = false, segura = 0, fimPular;
  const pulo = new Promise((_, no) => { fimPular = no; }); pulo.catch(() => {});
  const ate = (p) => semQueixa(Promise.race([p, pulo])), espera = (s) => ate(jogo.esperar(s));

  // ---- noite ----
  for (const m of festa.malhas) m.visible = false;   // os varais são recolhidos: nada entre a câmera e o céu
  luz.sol.color.set(0x8fa4e8); luz.sol.intensity = .95; luz.dir.set(-.45, 1, .5).normalize(); luz.hemi.color.set(0x4a5a98); luz.hemi.groundColor.set(0x2a2438); luz.hemi.intensity = 1.25; cena.background.set(0x0f1530); if (cena.fog) { cena.fog.color.set(0x0f1530); cena.fog.near = 22; cena.fog.far = 95; } if (agua) agua.material.color.multiplyScalar(.35);
  if (d.id !== 12) { const g = new THREE.BufferGeometry(), p = []; for (let i = 0; i < 500; i++) { const a = r() * 6.28, b = .08 + r() * 1.4; p.push(Math.cos(a) * Math.cos(b) * 260, Math.sin(b) * 260, Math.sin(a) * Math.cos(b) * 260); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); const s = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xdfe6ff, size: 1.6, sizeAttenuation: false, fog: false })); cena.add(s); limpar.push(g); }
  luz.seguir({ x: pr.x + sn * 4, y: pr.y, z: pr.z + cs * 4 });
  const L = [[0, 3.1, 2.2, 0xffb868, 16, 9], [-4, 3, 6, 0xffa040, 20, 11], [4, 3, 6, 0xffa040, 20, 11], [0, 3, 9.6, 0xffa040, 16, 11]]; lampadas.forEach((l, i) => { const [x, y, z, c, f, q] = L[i]; l.position.copy(V(x, y, z)); l.color.set(c); l.distance = q; l.userData.f = f; l.intensity = f; });
  const enf = new Obra(cena, null, { bloco: 0 }); enf.em(pr.x, pr.z, pr.rot, () => { for (const x of [-2, -.7, .7, 2]) { lanternaFixa(enf, x, 2.8, -1.1, 'FFC060', 1.14); } }, pr.y); enf.finalizar(false);

  // ---- gente ----
  const chao = (x, z) => { const [X, , Z] = W(x, 0, z); return mundo.chaoEm(X, Z, pr.y + .6); };
  const por = (cfg, x, z, rot, { y = null, lod = true } = {}) => { const [X, , Z] = W(x, 0, z), a = new Ator(cfg, { mundo, cena, x: X, z: Z, rot: pr.rot + rot, lod }); a.congelado = true; a.pos.y = y ?? chao(x, z); a.px = x; a.pz = z; a.bracos = 0; a.t0 = r() * 3; a.mixer.update(a.t0); atores.push(a); return a; };
  const arauto = por(ARAUTO.cfg, .2, .3, 0, { y: pr.y + .9, lod: false }), ch = chapeu(); ch.position.y = .41; (arauto.grupo.getObjectByName('Cabeca') ?? arauto.grupo).add(ch); arauto.grupo.traverse((m) => { m.castShadow = false; });
  const eu = jogador.ator; jogador.controle = false; jogador.semCamera = true; eu.soltar(); eu.congelado = true; const JX = -1.05, JZ = 5.4, PX = 1.15, PZ = 5.1; eu.pos.set(...W(JX, 0, JZ)); eu.pos.y = chao(JX, JZ); eu.rot = pr.rot + Math.PI; eu.laco('Idle'); eu.px = JX; eu.pz = JZ; eu.bracos = 1;
  const outro = por(par.config, PX, PZ, Math.PI), jovens = [{ nome: e.tributo.nome, a: eu, x: JX, z: JZ, meu: true }, { nome: par.nome, a: outro, x: PX, z: PZ, par: true }];
  const vagas = r.embaralhar([[-3.3, 5], [3.2, 5.2], [-2.2, 6.7], [0, 6.8], [2.3, 6.7], [-4.4, 6.4], [4.4, 6.6], [-3.2, 8.2], [-1, 8.3], [1.2, 8.3], [3.3, 8.2], [-5.3, 5.2], [5.3, 5.3], [-5.3, 7.9], [5.3, 7.9], [-2.1, 9.7], [0, 9.8], [2.2, 9.7]]), nomes = r.embaralhar([...d.nomes, ...NOMES].filter((n) => n !== par.nome && n !== e.tributo.nome));
  const peles = ['F6D2BC', 'C98E6B', '8D5A3E', '5A3A2A'], cabelos = ['2B1E1A', '5A3A22', 'B5482A', 'C9A15A'], tipos = Array.from({ length: 5 }, (_, i) => ({ g: geoPessoa(mix(d.cores[i % 3], '3A3040', .25), mix(d.cores[(i + 1) % 3], '2A2430', .45), peles[i % 4], cabelos[(i * 3) % 4]), m: [] }));
  const figurante = (x, z, rot, s = 1) => { const [X, , Z] = W(x, 0, z), y = chao(x, z); if (Math.abs(y - pr.y) > .7) return false; for (const c of mundo.perto(X, Z, .4)) if (c.topo > y + .5 && c.base < y + 1 && mundo.dentro(c, X, Z, .3)) return false; r.de(tipos).m.push(new THREE.Matrix4().compose(new THREE.Vector3(X, y, Z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, pr.rot + rot, 0)), new THREE.Vector3(s, s * r.entre(.94, 1.06), s))); return true; };
  vagas.forEach(([x, z], i) => { const n = nomes[i % nomes.length]; if (i < 6) { const a = por(figura(d, 'jovem' + i), x, z, Math.PI); a.bracos = 1; jovens.push({ nome: n, a, x, z }); } else if (figurante(x, z, Math.PI, .95)) jovens.push({ nome: n, x, z }); });
  outro.bracos = 1; for (let i = 0; i < 70; i++) { const lado = i % 3, x = lado === 2 ? r.entre(-6, 6) : (lado ? 1 : -1) * r.entre(6.1, 8.2), z = lado === 2 ? r.entre(11, 13.6) : r.entre(1, 11); figurante(x, z, Math.PI + (lado === 2 ? 0 : lado ? .5 : -.5) + r.entre(-.2, .2)); }
  for (const q of tipos) { limpar.push(q.g); if (!q.m.length) continue; const im = new THREE.InstancedMesh(q.g, materials(.047), q.m.length); q.m.forEach((m, i) => im.setMatrixAt(i, m)); im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; cena.add(im); limpar.push(im); }

  // ---- lanternas: corpo instanciado + etiqueta com o nome ----
  const N = jovens.length, gl = geoLanterna(), corpo = new THREE.InstancedMesh(gl, materials(.035), N); corpo.frustumCulled = false; corpo.castShadow = false; cena.add(corpo); limpar.push(gl, corpo);
  const ordem = r.embaralhar(jovens.map((_, i) => i).filter((i) => i > 1)), gp = new THREE.PlaneGeometry(.4, .15); limpar.push(gp);
  const lans = jovens.map((j, i) => {
    const c = document.createElement('canvas'); c.width = 192; c.height = 72; const g = c.getContext('2d'); g.fillStyle = '#fff3d6'; g.fillRect(0, 0, 192, 72); g.fillStyle = '#6a2418'; g.font = '700 46px "Grenze Gotisch", serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(j.nome, 96, 38, 178);
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(gp, new THREE.MeshBasicMaterial({ map: tx, side: THREE.DoubleSide })); cena.add(m); limpar.push(tx, m.material);
    const f = [Math.sin(pr.rot + Math.PI), Math.cos(pr.rot + Math.PI)], [X, , Z] = W(j.x, 0, j.z), y0 = (j.a ? j.a.pos.y : chao(j.x, j.z)) + 1.06, a = r() * 6.28, q = 1 + r() * 4.2;
    return { j, m, p: new THREE.Vector3(X + f[0] * .42, y0, Z + f[1] * .42), casa: new THREE.Vector3(X + f[0] * .42, y0, Z + f[1] * .42), alto: V(Math.cos(a) * q, i === 0 ? 5.4 : i === 1 ? 5.9 : 4.6 + r() * 4, 1.6 + Math.sin(a) * q * .7), atraso: r() * 1.6, sobe: 0, luz: 1, apagando: false, f: r() * 9, esc: 1, giro: 0 };
  });
  lans[0].alto = V(-.75, 5.2, 1.6); lans[1].alto = V(.75, 5.45, 1.5);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(), K = new THREE.Color(), F = new THREE.Vector3(); let solta = false, acesas = N;
  function moverLanternas(dt) {
    lans.forEach((l, i) => {
      const cp = jogo.camera.position, cy = Math.atan2(cp.x - l.p.x, cp.z - l.p.z);
      if (solta && !l.livre) { if ((l.atraso -= dt) < 0) l.sobe = Math.min(1, l.sobe + dt / 5.5); l.p.lerpVectors(l.casa, l.alto, suave(l.sobe)); }
      const bal = l.sobe * (1 - (l.livre ? .7 : 0)); F.set(Math.sin(t * .6 + l.f) * .28 * bal, Math.sin(t * .9 + l.f) * .16 * bal, Math.cos(t * .5 + l.f) * .22 * bal);
      if (l.apagando) { l.luz = Math.max(0, l.luz - dt * 1.7); if (l.luz < .3) { l.queda = (l.queda ?? 0) + dt; l.p.y = Math.max(pr.y + .2, l.p.y - dt * Math.min(1.5, l.queda * .8)); l.alto.y = l.p.y; l.livre = true; } }
      const pisca = l.apagando && l.luz > .3 ? .6 + .4 * Math.random() : .94 + .06 * Math.sin(t * 9 + l.f), k = mistura(.13, 1, l.luz) * pisca; K.setRGB(k, k * mistura(.95, 1, l.luz), k * mistura(1.25, 1, l.luz)); corpo.setColorAt(i, K); l.m.material.color.copy(K);
      E.set(Math.sin(t + l.f) * .06 * bal, cy + Math.sin(t * .4 + l.f) * .22 * (1 - l.giro), Math.cos(t * .8 + l.f) * .06 * bal); Q.setFromEuler(E); S.setScalar(l.esc);
      F.add(l.p); M.compose(F, Q, S); corpo.setMatrixAt(i, M); l.m.quaternion.copy(Q); l.m.scale.copy(S); l.m.position.set(0, .0, .216 * l.esc).applyQuaternion(Q).add(F);
    });
    corpo.instanceMatrix.needsUpdate = true; corpo.instanceColor.needsUpdate = true;
  }
  function apagar(i) { const l = lans[i]; if (l.apagando) return; l.apagando = true; acesas--; jogo.audio.chiado(1500, .5, { f2: 260, vol: .16 }); if (placar) placar.firstChild.textContent = acesas; }

  let placar = null, pulso = 0, batida = 0; const vinheta = jogo.ui.el('div', { id: 'c-vinheta' }), dica = jogo.ui.el('div', { id: 'c-pular', html: 'Segure <span class="tecla">Espaço</span> para pular<div class="barra"><i style="width:0"></i></div>' });
  /** O coração acelera e a tela escurece nas bordas enquanto sobram poucas lanternas (pulso 0..1). */
  function coracao(dt) { if (!pulso || (batida -= dt) > 0) return; batida = mistura(1.2, .62, pulso); jogo.audio.nota(58, .16, { f2: 40, vol: mistura(.2, .42, pulso) }); jogo.audio.nota(52, .14, { f2: 36, vol: mistura(.12, .28, pulso), em: .2 }); }
  function aperto(k) { pulso = k; vinheta.style.opacity = .25 + k * .4; }

  // ---- câmera ----
  const raio = new THREE.Raycaster();
  /** Primeiro caminho de câmera sem casa, copa ou poste entre ela e a praça (ou o menos tapado). */
  function vistaLivre(ops) {
    let melhor = ops[0], menos = 1e9;
    for (const op of ops) {
      let n = 0; for (const p of [op[0], op[1], op[0].map((v, i) => (v + op[1][i]) / 2)]) for (const q of [[0, 2.2, .6], [-3, 1.6, .8], [3, 1.6, .8], [-3.4, 1.3, 5], [3.4, 1.3, 5], [0, 1.3, 6], [5.4, 1.2, 4], [-5.4, 1.2, 4], [5, 1.2, 7.5], [-5, 1.2, 7.5]]) { const a = V(...p), b = V(...q), L = a.distanceTo(b); raio.set(a, b.sub(a).normalize()); raio.far = L - .3; if (raio.intersectObjects(obra.malhas, false).length) n++; const v = raio.ray.direction.clone().negate(); raio.set(V(...q), v); raio.far = L; if (raio.intersectObjects(obra.malhas, false).length) n++; }
      if (n < menos) { menos = n; melhor = op; } if (!n) break;
    } return melhor;
  }
  const cam = (a, b, dur, a2 = a, b2 = b) => { const p = jogo.camadaCena({ de: { pos: W(...a), alvo: W(...b) }, para: { pos: W(...a2), alvo: W(...b2) }, dur, ease: (k) => k }); return ate(p); };
  const fala = async (texto, seg, gesto = null) => { jogo.ui.legenda(texto); arauto.p.setExpression?.(gesto === 'Attack' ? 'laughing' : 'happy'); if (gesto) arauto.tocar(gesto, { vel: .7 }); for (let i = 0; i < Math.min(9, texto.length / 9); i++) setTimeout(() => vivo && !pulou && jogo.audio.tocar('voz', { tom: 1.5, vol: 1.6 }), i * 110); await espera(seg ?? 1.6 + texto.length * .052); };

  async function cena1() {
    jogo.audio.musica('luto'); jogo.ui.faixas(true);
    const [ini, fim] = vistaLivre([[[8.4, 5.2, 14], [5.6, 3.4, 10.4]], [[-8.4, 5.2, 14], [-5.6, 3.4, 10.4]], [[4.6, 5.6, 14.4], [3, 3.6, 11]], [[-4.6, 5.6, 14.4], [-3, 3.6, 11]], [[0, 5.4, 13.6], [.6, 3.6, 10.8]]]), c1 = cam(ini, [0, 1.6, 4], 8.5, fim, [0, 2, 1]); jogo.ui.legenda('Cerimônia das Lanternas. Cada jovem do distrito escreveu o nome em uma lanterna, acesa com a chama do Grande Farol.'); await espera(4); jogo.ui.legenda('Hoje, duas delas vão decidir quem vai para a Vigília.'); await c1;
    cam([1.5, 2.55, 4], [.2, 2.35, 0], 26, [.9, 2.5, 3.1], [.2, 2.4, 0]).catch(() => {});
    await fala(`Boa noite, ${d.nome}! Eu sou ${ARAUTO.nome}, apresentador da Vigília.`, null, 'PickUp'); await fala(def.arauto, null, 'Attack'); await fala('Hoje vamos sortear dois jovens daqui para a Vigília: 24 tributos numa arena, até o Vigilante escolher um novo Iluminado.', null, 'PickUp');
    jogo.anims = jogo.anims.filter((x) => !x.fn || x.dur < 20); cam([3, 2.5, 2.3], [-.2, 1.05, 6], 9, [1.5, 2.1, 2.5], [-.1, 1.05, 5.8]).catch(() => {});
    await fala(`As ${N} lanternas sobem juntas e o vento vai apagando. As duas últimas acesas mostram os sorteados.`, 5.6); await fala('Podem soltar as lanternas, por favor.', 2.4, 'PickUp');
    // sobem
    solta = true; jogo.audio.tocar('vento'); jogo.audio.musica('noite'); jogo.ui.legenda(null); for (const j of jovens) if (j.a) j.a.solto = true;
    await cam([JX - .75, 1.75, JZ + 2.7], [0, 2.4, 1], 5.2, [JX - .7, 1.45, JZ + 2.5], [0, 4.6, 1.2]);
    placar = jogo.ui.el('div', { id: 'c-acesas', html: `<b>${N}</b><small>lanternas acesas</small>` }); jogo.ui.legenda('O vento começa a apagar as lanternas.');
    // três levas: muitas de uma vez no céu, a praça olhando e as últimas, devagar
    const n = ordem.length, k1 = Math.ceil(n * .5), k2 = n - 4; let k = 0; const leva = async (ate, dur, ...c) => { cam(c[0], c[1], dur, c[2], c[3]).catch(() => {}); const passo = dur / (ate - k); while (k < ate) { apagar(ordem[k++]); if (k % 5 === 2) jogo.audio.tocar('vento', { vol: .7 }); await espera(passo); } };
    aperto(.2); await leva(k1, 5.2, [JX - .7, 1.45, JZ + 2.5], [0, 4.6, 1.2], [JX - .5, 1.42, JZ + 2.2], [0, 5, 1.3]);
    aperto(.5); eu.p.setExpression?.('surprised'); jogo.ui.legenda(`A sua lanterna e a de ${par.nome} continuam acesas.`); await leva(k2, 4.6, [JX + 1.9, 1.75, JZ - 3], [JX + .9, 1.35, JZ], [JX + 1.4, 1.65, JZ - 2.4], [JX + .9, 1.4, JZ]);
    aperto(1); jogo.ui.legenda('Só restam cinco.'); await leva(n, 5.4, [.4, 2.6, 7], [0, 5, 1.4], [.2, 4, 5.8], [0, 5.3, 1.5]);
    aperto(0); placar?.remove(); placar = null;
    // as duas
    jogo.ui.legenda('Agora só há duas lanternas no céu.', 4);
    await cam([.2, 4.3, 5.4], [0, 5.3, 1.5], 3.4, [0, 4.9, 4.2], [0, 5.35, 1.5]); lans[0].giro = lans[1].giro = 1; jogo.audio.musica('tensao');
    await ate(jogo.animar(2.4, (k) => { for (const [i, x] of [[1, PX], [0, JX]]) { const l = lans[i], q = i ? k : k * .55; l.livre = true; l.p.lerpVectors(l.alto, V(x, 2.5, i ? PZ - .5 : JZ - .5), q); l.fim = l.p.clone(); } const a = V(.8, 3.4, 2.4), b = V(PX, 2, PZ - .2); jogo.camera.position.lerpVectors(V(0, 4.9, 4.2), a, k); jogo.camera.lookAt(V(0, 5.35, 1.5).lerp(b, k)); }));
    outro.p.setExpression?.('surprised'); jogo.audio.tocar('sino', { vol: .8 }); await fala(`A primeira lanterna é de ${par.nomeCompleto}! Uma salva de palmas, por favor.`, null, 'Attack');
    await ate(jogo.animar(3, (k) => { const l = lans[0]; l.p.lerpVectors(l.fim, V(JX + .5, 1.72, JZ - .15), k); jogo.camera.position.lerpVectors(V(.8, 3.4, 2.4), V(JX + .8, 1.55, JZ - 2.5), k); jogo.camera.lookAt(V(PX, 2, PZ - .2).lerp(V(JX + .1, 1.22, JZ), k)); }));
    eu.p.setExpression?.('sad'); jogo.audio.tocar('sino', { vol: 1, tom: .8 }); await fala(`E a segunda é de ${e.tributo.nome}! Vocês vão representar ${d.nome} na Vigília.`, null, 'PickUp');
    cam([JX + .8, 1.55, JZ - 2.5], [JX + .1, 1.22, JZ], 4.6, [JX + .5, 1.5, JZ - 1.9], [JX + .1, 1.2, JZ]).catch(() => {}); jogo.ui.legenda('Ninguém aplaude. Em silêncio, as pessoas da praça cobrem as próprias luzes com a mão.'); jogo.animar(4, (k) => { luz.hemi.intensity = mistura(1.25, .8, k); for (const l of lampadas.slice(1)) l.userData.f = mistura(18, 7, k); }); await espera(4.6);
  }

  async function despedida() {
    jogo.ui.faixas(true); jogo.ui.legenda(null); placar?.remove(); placar = null; aperto(0); dica.remove(); jogo.audio.musica('luto');
    await jogo.ui.cortina(true, .4); if (!vivo) return; luz.hemi.intensity = 1.15; solta = true; for (const l of lans.slice(2)) { l.livre = true; l.luz = 0; l.apagando = true; l.p.y = pr.y + .15; l.m.visible = false; } for (const a of atores) if (a !== outro) a.grupo.visible = false; for (const i of limpar) if (i.isInstancedMesh && i !== corpo) i.visible = false;
    for (const i of ordem) lans[i].esc = .001; lans.forEach((l) => { l.sobe = 1; });
    const quem = por({ ...figura(d, 'adeus'), ...def.adeus.cfg }, .55, 4.6, -.75, { lod: false }); eu.pos.set(...W(-.65, 0, 4.6)); eu.pos.y = chao(-.65, 4.6); eu.rot = pr.rot + .8; eu.bracos = 0; eu.solto = false; outro.pos.set(...W(3.4, 0, 2.7)); outro.pos.y = chao(3.4, 2.7); outro.rot = pr.rot - .8; outro.bracos = 0; outro.p.setExpression?.('sad');
    lans[0].livre = lans[1].livre = true; lans[0].luz = lans[1].luz = 1; lans[0].p.copy(V(-1.6, 1.75, 3.9)); lans[1].p.copy(V(3.1, 2, 2.1)); lampadas[1].position.copy(V(-.9, 2.3, 5.6)); lampadas[1].userData.f = 14; lampadas[2].position.copy(V(2, 2.4, 5.4)); lampadas[2].userData.f = 10;
    jogo.camadaCena({ de: { pos: W(.6, 1.9, 8), alvo: W(.2, .55, 4.4) }, para: { pos: W(.3, 1.75, 7.3), alvo: W(.15, .5, 4.4) }, dur: 14 }); await jogo.ui.cortina(false, .5); if (!vivo) return;
    const A = def.adeus, P1 = HABILIDADES[d.primaria]; quem.p.setExpression?.('sad'); const op = await jogo.ui.dialogo(A.nome, ['O trem sai em dez minutos. Só deixaram a gente vir se despedir.', ...A.falas], { ator: quem, expressao: 'sad', escolhas: [{ texto: `Levar ${A.objeto} (${P1.nome} +0,4)`, valor: 'objeto' }, { texto: `Pedir uma lembrança para ${par.nome} também (aumenta o laço com ${par.nome})`, valor: 'parceiro' }, { texto: `Perguntar como é ${d.mentor.nome}, que vai cuidar de vocês dois (aumenta o laço e dá uma dica)`, valor: 'mentor' }] }); if (!vivo) return;
    quem.tocar('PickUp'); e.lacos.parceiro ??= 0; e.lacos.mentor ??= 0; const mais = (k, q) => { e.lacos[k] = Math.min(1, e.lacos[k] + q); };
    if (op === 'objeto') { somar(e.tributo.habilidades, d.primaria, .4); await jogo.ui.dialogo(A.nome, 'Quando bater o medo, segura isso e lembra da gente.', { ator: quem }); }
    if (op === 'parceiro') { mais('parceiro', .2); outro.p.setExpression?.('surprised'); await jogo.ui.dialogo(A.nome, `Pra ${par.nome}? Claro, leva uma também. E se ajudem lá, por favor.`, { ator: quem }); }
    if (op === 'mentor') { mais('mentor', .15); const x = `${d.mentor.nome}, que cuida dos tributos do seu distrito, é ${d.mentor.jeito}. Escute até o fim antes de perguntar.`; if (!e.dicas.includes(x)) e.dicas.push(x); await jogo.ui.dialogo(A.nome, `${d.mentor.nome}? É ${d.mentor.jeito}. Escuta até o fim antes de perguntar, que vocês vão se dar bem.`, { ator: quem }); }
    if (!vivo) return;
    e.cerimonia = { lembranca: op, objeto: op === 'mentor' ? null : A.objeto };
    jogo.audio.tocar('apito'); jogo.ui.legenda('O trem apita. Está na hora de ir.'); await jogo.esperar(3);
  }

  return {
    get estado() { return { t, acesas, solta, pulou, pulso }; },
    async rodar() { pulo.catch(() => {}); try { await cena1(); } catch (x) { if (x !== PULAR) console.error('cerimônia', x); jogo.anims = []; } if (!vivo) return; pulou = true; await despedida(); jogo.ui.legenda(null); },
    atualizar(dt) {
      t += dt; enf.atualizar(dt); for (const a of atores) if (a.grupo.visible) { a.atualizar(dt, jogo.camera); } for (const a of [eu, ...atores]) if (a.bracos) { a.solto && (a.k = Math.min(1, (a.k ?? 0) + dt * .35)); const k = a.solto ? 1 + .9 * Math.sin(Math.min(1, (a.k ?? 0) * 2.2) * Math.PI * .5) * (1 - suave(limitar((a.k ?? 0) * 1.6 - .6, 0, 1))) - suave(limitar((a.k ?? 0) * 1.6 - .6, 0, 1)) : 1; for (const [n, s] of [['BracoD', 1], ['BracoE', -1]]) { const o = a.grupo.getObjectByName(n); if (o) o.rotation.set(-1.05 * k, 0, s * .16 * k); } }
      moverLanternas(dt); coracao(dt); lampadas.forEach((l, i) => { l.intensity = l.userData.f * (.9 + .1 * Math.sin(t * (6 + i) + i)); });
      if (!pulou) { segura = jogo.entrada.segurando('Space', true) ? segura + dt : 0; dica.querySelector('i').style.width = Math.min(1, segura / 1.2) * 100 + '%'; if (segura > 1.2) { pulou = true; fimPular(PULAR); } }
    },
    sair() { vivo = false; pulou = true; fimPular(PULAR); for (const a of atores) a.dispose(); for (const x of limpar) x.dispose?.(); enf.dispose(); ch.geometry.dispose(); },
  };
}
