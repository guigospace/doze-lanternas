// elevador.js — a subida para a arena: o último encontro com o par de distrito. O poço de pedra passa para baixo e a luz do dia vai chegando.
import * as THREE from 'three';
import { Voxels, mesh, materials } from 'guigo-voxel-engine';
import { Ator } from '../../core/ator.js';
import { Mundo } from '../../core/mundo.js';
import { amortecer, limitar, sorteador } from '../../core/util.js';
import { aliancasDe, ehAliado, mudarForca, recusou } from '../../dados/aliancas.js';
import { ENCONTRO, EFEITOS, situacaoDoEncontro } from '../../dados/falas/encontro.js';
import { distrito } from '../../dados/distritos.js';
import { parceiro } from '../../core/estado.js';
const VEL = 2.6, ALTO = 4.8;   // m/s da subida; altura de cada anel do poço
export function criarElevador(jogo) {
  const e = jogo.estado, t = e.tributo, par = parceiro(e), d = distrito(t.distrito), r = sorteador(e.semente + 'elevador'), cena = new THREE.Scene(), mundo = new Mundo(), desc = [], noite = new THREE.Color(0x0b0d18), dia = new THREE.Color(0xbfd8ea);
  cena.background = noite.clone(); cena.fog = new THREE.Fog(0x0b0d18, 7, 26); const malha = (v, tam) => { const m = mesh(v, { size: tam, origin: 'none' }); m.receiveShadow = true; desc.push(m.geometry); cena.add(m); return m; };
  // plataforma aberta: piso de chapa, guarda-corpo e quatro colunas
  const c = new Voxels(); c.box(-24, -3, -16, 24, 0, 16, (x, y, z) => (y < -1 ? '2A2A34' : Math.abs(x) > 21 || Math.abs(z) > 13 ? 'D9A441' : ((x >> 2) + (z >> 2)) & 1 ? '4E5262' : '444858')); for (const x of [-24, 22]) for (const z of [-16, 14]) c.box(x, 0, z, x + 2, 46, z + 2, '7A6A4A');
  for (const y of [9, 17]) { c.box(-22, y, -16, 22, y + 1, -15, 'C98A3A'); for (const x of [-24, 23]) c.box(x, y, -14, x + 1, y + 1, 14, 'C98A3A'); } malha(c, .06);
  // o poço: três anéis iguais que se revezam, cada um com duas lâmpadas
  const a = new Voxels(), pedra = ['4A4854', '54525F', '403E4A', '5C5864']; const bloco = (u, y) => pedra[(((u >> 2) * 7 + (y >> 1) * 13 + ((y >> 1) & 1) * 3) % 4 + 4) % 4];
  a.box(-16, 0, -15, 16, 24, -13, (x, y) => (y % 24 > 21 ? '7A6A4A' : bloco(x, y))); for (const s of [-1, 1]) { a.box(s < 0 ? -16 : 14, 0, -13, s < 0 ? -14 : 16, 24, 14, (x, y, z) => (y % 24 > 21 ? '7A6A4A' : bloco(z, y))); a.box(s * 7 - 1, 10, -13, s * 7 + 1, 14, -12, 'FFD98A', true); } const g = a.geometry({ size: .2, origin: 'none' }), mats = materials(.2); desc.push(g);
  const aneis = Array.from({ length: 4 }, (_, i) => { const m = new THREE.Mesh(g, g.groups.length > 1 ? mats : mats[0]); m.position.y = (i - 1) * ALTO; cena.add(m); return m; });
  const hemi = new THREE.HemisphereLight(0x9aa4d8, 0x3a3034, 1.3), l = new THREE.PointLight(0xffd090, 16, 11, 1.3), sol = new THREE.DirectionalLight(0xfff0d0, 0); l.position.set(0, 2.9, 1.2); sol.position.set(1.5, 8, 3); cena.add(hemi, l, sol);
  const corpo = (cfg, x, rot) => { const at = new Ator({ ...cfg, rightWeapon: null, leftWeapon: null }, { mundo, cena, x, z: 0, rot }); return at; }, eu = corpo(t.config, .5, -.35), ele = par ? corpo(par.config, -.55, .35) : null;
  let tt = 0, luz = 0, alvo = .08, vivo = true; const uma = (l2) => r.de(l2).replace(/\{eu\}/g, t.nome).replace(/\{distrito\}/g, d.nome);
  return {
    cena, eu, ele,
    /** A conversa inteira. Termina com a plataforma chegando à luz. */
    async rodar() {
      const ui = jogo.ui, au = jogo.audio; au.musica('tensao'); ui.faixas(true); ui.legenda('Na manhã seguinte, o elevador sobe para a arena.'); await ui.esperarToque(3.4); if (!vivo) return; ui.legenda(null);
      if (par) {
        const aliado = ehAliado(e, par.id), caso = situacaoDoEncontro({ aliado, forca: aliancasDe(e).jogador.forca[par.id] ?? 50, recusou: recusou(e, par.id), laco: e.lacos?.parceiro ?? 0 }), q = ENCONTRO[caso]; alvo = .3; ele.rot = .95; eu.rot = -.95; ele.p.setExpression?.(aliado ? 'neutral' : 'sad');
        const v = await ui.dialogo(par.nome, uma(q.abre), { ator: ele, escolhas: q.escolhas.map((x, i) => ({ texto: x.texto, valor: i })) }); if (!vivo) return; const x = q.escolhas[v] ?? q.escolhas[0], f = EFEITOS[x.tom]; alvo = .6;
        if (f.forca && aliado) mudarForca(e, par.id, f.forca); if (f.laco) { e.lacos ??= { parceiro: 0, mentor: 0 }; e.lacos.parceiro = limitar((e.lacos.parceiro || 0) + f.laco, 0, 1); } if (f.intimidacao && e.entrevista) e.entrevista.intimidacao = limitar((e.entrevista.intimidacao || 0) + f.intimidacao, 0, 1);
        ele.p.setExpression?.({ juntar: 'happy', ceder: 'happy', paz: 'happy', sorte: 'neutral', esfriar: 'sad', ameaca: 'angry' }[x.tom]); await ui.dialogo(par.nome, uma(x.resposta), { ator: ele }); if (!vivo) return;
        ui.aviso(aliado ? (f.forca > 0 ? 'A aliança ficou mais forte' : 'A aliança ficou mais fraca') : f.laco > 0 ? `${par.nome} vai pensar duas vezes antes de atacar você` : `${par.nome} não vai ter pena de você`, f.laco > 0 ? 'bom' : 'ruim', 5); e.encontro = x.tom;
      } else e.encontro = 'sem par';
      alvo = 1; eu.rot = 0; if (ele) ele.rot = 0; au.tocar('multidao', { vol: .6 }); ui.legenda('A luz do dia aparece lá em cima. A plataforma vai parar.'); await jogo.esperar(2.8); if (!vivo) return; ui.legenda(null); ui.faixas(false);
    },
    atualizar(dt) {
      tt += dt; luz = amortecer(luz, alvo, alvo === 1 ? 2.4 : 1.1, dt); for (const m of aneis) { m.position.y -= VEL * dt; if (m.position.y < -ALTO * 1.5) m.position.y += ALTO * aneis.length; }
      cena.background.lerpColors(noite, dia, luz * luz); cena.fog.color.copy(cena.background); hemi.intensity = 1.3 + luz * 1.5; sol.intensity = luz * luz * 3.2; l.intensity = 16 * (1 - luz * .6) + Math.sin(tt * 31) * .7; eu.atualizar(dt); ele?.atualizar(dt);
      const sobe = limitar((luz - .7) / .3, 0, 1); jogo.camera.position.set(Math.sin(tt * .22) * .25, 1.25 - sobe * .2 + Math.sin(tt * 11) * .005, 3.1 - Math.min(tt, 14) * .03); jogo.camera.lookAt(0, .72 + sobe * .75, -.2);
    },
    sair() { vivo = false; eu.dispose(); ele?.dispose(); desc.forEach((x) => x.dispose()); },
  };
}
