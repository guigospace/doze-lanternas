// Campo de provas dos treinos: ?cena=provatreino&hab=laminas[&nivel=5]  ou  &mini=ritmo[&dif=.4] (minijogos da arena).
import * as THREE from 'three';
import { iluminar } from '../../core/luz.js';
import { Mundo } from '../../core/mundo.js';
import { Jogador } from '../../core/jogador.js';
import { create } from '../../core/objetos.js';
import * as mini from '../../core/minijogos/index.js';
export default async function (jogo, q) {
  const cena = new THREE.Scene(), luz = iluminar(cena), mundo = new Mundo({ limites: { raio: 30 } });
  const chao = new THREE.Mesh(new THREE.PlaneGeometry(80, 80).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x9a8a63 })); chao.receiveShadow = true; cena.add(chao);
  for (const [n, x, z, s] of [['arvore', 6, 12, 2], ['arvore', -5, 13, 5], ['pedra', -6, 8, 3], ['barril', 5, 9, 1]]) { const m = create(n, { semente: s }); m.position.set(x, 0, z); m.castShadow = true; cena.add(m); }
  const jogador = new Jogador(jogo, { mundo, cena }), posto = { x: 1, y: 0, z: 3, rot: +q.rot || 0 };
  const prova = window.__prova = { jogador, mini, res: null, posto };
  prova.treinar = async (hab = q.hab || 'laminas', nivel = +q.nivel || 5) => { prova.res = null; const { treinar } = await import('../distrito/treinos/index.js'); prova.res = await treinar(jogo, hab, { nivel, distrito: jogo.estado.tributo.distrito, cena, jogador, posto }); if (!jogo.manual) jogo.ui.aviso(JSON.stringify(prova.res)); return prova.res; };
  prova.mini1 = async (n, o = {}) => { prova.res = null; prova.res = await mini[n](jogo, { dif: +q.dif || .4, ...o }); return prova.res; };
  return { cena, iniciar() { if (q.auto === '0') return; if (q.mini) prova.mini1(q.mini); else prova.treinar(); }, atualizar(dt) { jogador.atualizar(dt); luz.seguir(jogador.pos); }, sair() { jogador.dispose(); } };
}
