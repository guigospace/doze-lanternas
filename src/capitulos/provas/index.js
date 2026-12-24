// Campo de provas: ?cena=provas — exemplo mínimo de capítulo andável.
import * as THREE from 'three';
import { QUADRUPED_PRESETS } from 'guigo-voxel-creature-creator';
import { iluminar } from '../../core/luz.js';
import { Mundo } from '../../core/mundo.js';
import { Ator } from '../../core/ator.js';
import { Jogador, Interacoes } from '../../core/jogador.js';
import { create } from '../../core/objetos.js';
export default async function (jogo) {
  const cena = new THREE.Scene(), luz = iluminar(cena), mundo = new Mundo({ limites: { raio: 30 } });
  const chao = new THREE.Mesh(new THREE.PlaneGeometry(80, 80).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x6f9a58 })); chao.receiveShadow = true; cena.add(chao);
  for (const [n, x, z, r] of [['arvore', 4, 4, .3], ['pedra', -3, 5, .6]]) { const m = create(n, { semente: 2 }); m.position.set(x, 0, z); m.castShadow = true; cena.add(m); mundo.circulo(x, z, r); }
  const cx = create('caixote'); cx.position.set(0, 0, 3); cx.castShadow = true; cena.add(cx); mundo.caixa(0, 3, .6, .6, { base: 0, topo: .6 });
  const jogador = new Jogador(jogo, { mundo, cena }), inter = new Interacoes(jogo);
  const par = jogo.estado.elenco[9], npc = new Ator({ ...par.config, rightWeapon: 'spear' }, { mundo, cena, x: 2, z: 2, rot: Math.PI, lod: true });
  const lobo = new Ator(QUADRUPED_PRESETS.wolf, { mundo, cena, x: -2, z: 3, tipo: 'quadruped' });
  inter.add({ pos: npc.pos, texto: `Falar com ${par.nome}`, acao: async () => { npc.olharPara(jogador.pos); await jogo.ui.dialogo(par.nome, ['Oi.', 'Pronto?'], { escolhas: [{ texto: 'Sim', valor: 1 }, { texto: 'Não', valor: 0 }] }); npc.tocar('Attack'); } });
  window.__p = { jogador, npc, lobo, mundo };
  return { cena, atualizar(dt) { jogador.atualizar(dt); npc.atualizar(dt, jogo.camera); lobo.atualizar(dt); inter.atualizar(dt, jogador.pos); luz.seguir(jogador.pos); }, sair() { jogador.dispose(); npc.dispose(); lobo.dispose(); } };
}
