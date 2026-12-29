// Derrota — vinte e quatro lanternas na água; a do jogador se apaga. Curta, sem espetáculo.
import { listaDeMortes } from '../final/mortes.js';
import '../final/mortes.css';
import * as THREE from 'three';
import { Voxels, mesh, hash } from 'guigo-voxel-engine';
import { iluminar } from '../../core/luz.js';
import { estadoNovo } from '../../core/estado.js';
import { sorteador, limitar } from '../../core/util.js';
import { lanterna } from '../titulo/index.js';
import { Cena, estrelas, limparCena } from '../capital/comum.js';
import { distrito } from '../../dados/distritos.js';
export default async function (jogo) {
  const e = jogo.estado, t = e.tributo, R = { posicao: 24, causa: '', dias: 1, ...(e.resultado || {}) }, cena = new THREE.Scene(), r = sorteador(e.semente + 'lago'), corte = new Cena(jogo), d = distrito(t.distrito);
  iluminar(cena, { cor: 0x8fa2e0, intensidade: 1.3, ceu: 0x5a6cb0, chao: 0x1a2038, ambiente: 1.5, fundo: 0x0e1328, neblina: [12, 46] }); estrelas(cena, 420, 200);
  const agua = new THREE.Mesh(new THREE.PlaneGeometry(160, 160).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x2c3a72, roughness: .4, metalness: 0 })); cena.add(agua);
  const m = new Voxels(); for (let x = -70; x < 70; x++) { const h = 3 + Math.round(3 * Math.sin(x * .09 + 1) + 2 * Math.sin(x * .23)); m.box(x, 0, 0, x + 1, Math.max(1, h), 3, '161D38'); if (hash(x, 1, 1) > .8) m.box(x, h, 1, x + 1, h + 3 + Math.floor(hash(x, 2, 2) * 4), 2, '10162C'); } const margem = mesh(m, { size: .6 }); margem.position.set(0, -.2, -34); cena.add(margem);
  // as outras 23: acesas enquanto seus donos continuavam vivos
  const outros = e.elenco.filter((x) => !x.ehJogador), acesas = limitar(R.posicao - 1, 1, 23), viva = lanterna('F6B24A'), v2 = new Voxels(); v2.box(-4, 0, -4, 4, 1, 4, '20202C'); v2.ellipsoid(0, 6, 0, 5, 6, 5, (x, y) => (y % 3 === 0 ? '3A3C54' : '555874')); v2.box(-3, 12, -3, 3, 13, 3, '20202C'); const morta = mesh(v2, { size: .05 });
  const vivos = new Set([...outros].sort((a, b) => (b.vivo - a.vivo)).slice(0, acesas)), pos = outros.map((x, i) => { const a = i / 23 * 6.283 + r.entre(-.1, .1), k = r.entre(5, 13); const p = { x: Math.cos(a) * k, z: Math.sin(a) * k * .8 - 6 }, d = Math.hypot(p.x, p.z) || 1; if (d < 2.4) { p.x *= 2.4 / d; p.z *= 2.4 / d; }   /* longe da lanterna do jogador */ return { ...p, f: r() * 9, on: vivos.has(x) }; });
  const lote = (malha, l) => { const im = new THREE.InstancedMesh(malha.geometry, malha.material, Math.max(1, l.length)); im.count = l.length; im.frustumCulled = false; im.userData.l = l; cena.add(im); return im; }, lotes = [lote(viva, pos.filter((p) => p.on)), lote(morta, pos.filter((p) => !p.on))];
  // reflexo das acesas: quadrados mornos na água, desenhados em camadas
  const brilho = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff9a40, transparent: true, opacity: .13, blending: THREE.AdditiveBlending, depthWrite: false }), (acesas + 1) * 3); brilho.frustumCulled = false; cena.add(brilho);
  const base = new Voxels(); base.box(-7, 0, -7, 7, 1, 7, '5A3A26'); base.box(-6, 1, -6, 6, 2, 6, '6B4730'); const minha = new THREE.Group(), acesa = lanterna('FF8A4A', .06), apagada = mesh(v2, { size: .06 }), jangada = mesh(base, { size: .06 }); acesa.position.y = apagada.position.y = .1; apagada.visible = false; minha.add(jangada, acesa, apagada); const luz = new THREE.PointLight(0xff9040, 16, 10, 1.5); luz.position.y = .7; minha.add(luz); cena.add(minha);
  const fumo = new THREE.InstancedMesh(new THREE.BoxGeometry(.07, .07, .07), new THREE.MeshBasicMaterial({ color: 0x8a93b0, transparent: true, opacity: .35 }), 14); fumo.visible = false; fumo.frustumCulled = false; cena.add(fumo);
  const o = new THREE.Object3D(); let forca = 1, tf = 0;
  const tela = () => {
    const el = jogo.ui.el('div', { class: 'interativo', style: 'left:0;top:0;bottom:0;width:min(640px,100vw);padding:0 40px 0 6vw;display:flex;flex-direction:column;justify-content:center;background:linear-gradient(90deg,#0b0f22f2 72%,#0b0f2200);z-index:20', html: `<h1 style="font-size:clamp(56px,8vw,96px);line-height:.88">${jogo.ui.escapar(t.nome)}<br><span style="color:var(--cinza)">${R.posicao}º lugar</span></h1><p style="font-size:22px;margin:20px 0 6px;color:var(--papel2)">${jogo.ui.escapar(R.causa ? `Você morreu ${R.causa}.` : 'Você morreu na arena.')}</p><p style="margin:0 0 26px;color:var(--cinza)">Distrito ${d.id}, ${jogo.ui.escapar(d.nome)}. ${R.dias} ${R.dias === 1 ? 'dia' : 'dias'} na Vigília, ${e.estatisticas.eliminacoes} ${e.estatisticas.eliminacoes === 1 ? 'rival vencido' : 'rivais vencidos'}.</p>${listaDeMortes(jogo, { vivos: true })}<div style="display:flex;gap:12px;flex-wrap:wrap"><button class="botao brasa" data-a="de-novo">Tentar a arena de novo</button><button class="botao" data-a="novo">Começar com outro tributo</button></div>` });
    el.onclick = (ev) => {
      const a = ev.target.dataset?.a; if (!a || jogo.trocando) return; jogo.audio.tocar('sino', { vol: .5 });
      if (a === 'de-novo') { for (const x of e.elenco) x.vivo = true; e.tributo.vivo = true; e.resultado = null; e.mortes = []; if (e.aliancasEntrada) e.aliancas = structuredClone(e.aliancasEntrada); e.estatisticas = { eliminacoes: 0, dias: 0, danoCausado: 0, presentes: 0 }; jogo.irPara('arena'); }
      else { jogo.apagarSalvo(); jogo.estado = estadoNovo(); jogo.irPara('criador'); }
    }; el.querySelector('button').focus({ preventScroll: true });
  };
  jogo.camera.position.set(0, 3.4, 9); jogo.camera.lookAt(0, .6, -3);
  return {
    cena, pausavel: false,
    async iniciar() {
      jogo.audio.musica('luto');
      await corte.rodar(async (c) => {
        c.legenda('Cada tributo tem uma lanterna. Ela se apaga quando a pessoa morre.', 4); await c.camera({ pos: [2, 4.2, 10], alvo: [0, .6, -4] }, { pos: [.6, 1.3, 3.4], alvo: [0, .5, 0] }, 5.2);
        await c.animar(1.8, (k) => { forca = 1 - k * .8 + Math.sin(k * 40) * .12 * (1 - k); }); forca = 0; acesa.visible = false; apagada.visible = true; fumo.visible = true; jogo.audio.chiado(900, .7, { f2: 200, vol: .2 }); jogo.audio.tocar('canhao', { vol: .55 });
        await c.legenda(`A lanterna de ${t.nome} se apagou.`, 3.4);
      });
      forca = 0; acesa.visible = false; apagada.visible = fumo.visible = true; jogo.animar(2.2, (k) => { jogo.camera.position.set(.6 - k * 1.5, 1.3 + k * .5, 3.4 + k * 1.1); jogo.camera.lookAt(-1.9 * k, .5 + k * .3, -k); }); tela();
    },
    atualizar(dt) {
      corte.atualizar(dt); const T = jogo.tempo; for (const im of lotes) { im.userData.l.forEach((p, i) => { o.position.set(p.x + Math.sin(T * .2 + p.f) * .3, .02 + Math.sin(T * .9 + p.f) * .04, p.z); o.rotation.set(Math.sin(T * .7 + p.f) * .05, p.f, 0); o.scale.setScalar(1); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.instanceMatrix.needsUpdate = true; }
      let n = 0; for (const p of [...lotes[0].userData.l, { x: 0, z: 0, f: 0, eu: true }]) for (let k = 0; k < 3; k++) { o.position.set(p.eu ? 0 : p.x + Math.sin(T * .2 + p.f) * .3, .012 + k * .004, p.z); o.rotation.set(0, 0, 0); const q = (p.eu ? Math.max(.001, forca) : 1) * (.7 + k * .62 + Math.sin(T * 1.3 + p.f + k) * .06); o.scale.set(q, 1, q * 1.15); o.updateMatrix(); brilho.setMatrixAt(n++, o.matrix); } brilho.instanceMatrix.needsUpdate = true;
      minha.position.y = Math.sin(T * .9) * .04; minha.rotation.set(Math.sin(T * .7) * .04, .3, Math.sin(T * .8) * .04); luz.intensity = 16 * Math.max(0, forca) * (1 + Math.sin(T * 13) * .06);
      if (fumo.visible) { tf += dt; for (let i = 0; i < 14; i++) { const k = (tf * .16 + i / 14) % 1; o.position.set(Math.sin(i * 2 + tf) * .1 * k, .95 + k * 1.7, Math.cos(i * 3 + tf) * .1 * k); o.rotation.set(k * 3, k * 2, 0); o.scale.setScalar(tf < i * .35 ? .001 : (1 - k) * 1.5 + .01); o.updateMatrix(); fumo.setMatrixAt(i, o.matrix); } fumo.instanceMatrix.needsUpdate = true; }
    },
    sair() { limparCena(cena); },
  };
}
