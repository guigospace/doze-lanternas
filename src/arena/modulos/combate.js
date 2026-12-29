// combate.js — cria o jogador, cuida dos relógios de todos os combatentes e oferece a API de luta aos outros módulos.
import { Combatente } from '../partida.js';
import { Ator } from '../../core/ator.js';
import { Jogador } from '../../core/jogador.js';
import { ITENS } from '../../dados/itens.js';
import { distrito } from '../../dados/distritos.js';
import { uniformeArena } from '../../dados/tributos.js';
import { Efeitos } from '../luta/efeitos.js';
import { Golpes } from '../luta/golpes.js';
import { Projeteis } from '../luta/projeteis.js';
import { Chamas } from '../luta/chamas.js';
import { Controle } from '../luta/controle.js';
import { Escalada } from '../luta/escalar.js';
import { contarVitoria } from '../luta/ritmo.js';
import { prepararClipes } from '../luta/clipes.js';
import * as THREE from 'three';
export function instalar(partida) {
  const { jogo, mundo, cena } = partida; partida.desgasteNoCombate = true; const fx = new Efeitos(partida), golpes = new Golpes(partida, fx), projeteis = new Projeteis(partida, golpes, fx), chamas = new Chamas(partida, fx), v = new THREE.Vector3();
  const roupa = (f) => ({ ...f.config, ...uniformeArena(distrito(f.distrito)), rightWeapon: null, leftWeapon: null });
  const p0 = mundo.pedestais[0], t = jogo.estado.tributo, jog = new Jogador(jogo, { mundo, cena, x: p0.x, z: p0.z, rot: p0.rot, config: roupa(t) });
  /* nada se abre, pega ou conversa através do piso: o ponto precisa estar mais ou menos na altura do jogador */
  partida.escalada = new Escalada(partida);
  const I = partida.interacoes, por = I?.add.bind(I); if (por) I.add = (p) => por({ ...p, quando: () => !partida.jogador.escala && Math.abs((p.pos.y ?? partida.jogador.pos.y) - partida.jogador.pos.y) < (partida.mundo.farol?.onde(p.pos)?.topo ? .7 : 2.6) && (!p.quando || p.quando()) });
  prepararClipes(jog.ator); const jogador = partida.jogador = new Combatente(partida, { ator: jog.ator, ficha: t, ehJogador: true }); jogador.controle = jog; partida.atores.push(jogador);
  const api = {
    fx, golpes, projeteis, chamas, get travado() { return controle.travado; }, set travado(x) { controle.travado = x; }, get mirando() { return controle.mirando; },
    /** ficha do elenco (ou {nome, config, habilidades, distrito}); opções {x, z, rot, arma, vidaMax}. Entra em partida.atores. */
    criarCombatente(ficha, { x = 0, z = 0, rot = 0, arma = 'punhos', vidaMax = null, lod = true } = {}) {
      const ator = new Ator(roupa(ficha), { mundo, cena, x, z, rot, lod }); prepararClipes(ator); const c = new Combatente(partida, { ator, ficha, vidaMax }); partida.atores.push(c); if (arma !== 'punhos') api.equipar(c, arma); return c;
    },
    /** Põe a arma (ou o escudo) na mão. itemId null/'punhos' desarma; {escudo:false} tira o escudo. */
    equipar(c, itemId, { escudo } = {}) {
      const d = ITENS[itemId]; if (d && d.tipo !== 'arma') return false; golpes.cancelar(c); golpes.bloquear(c, false); if (c.ehJogador) controle.soltarMira();
      if (itemId === 'escudo') c.querEscudo = true; else if (itemId === 'semEscudo') c.querEscudo = false; else c.arma = d ? itemId : 'punhos'; if (escudo !== undefined) c.querEscudo = escudo;
      c.escudo = !!c.querEscudo && ['punhos', 'faca', 'espada'].includes(c.arma); if (itemId === 'escudo' && !c.escudo && c.ehJogador) jogo.ui.aviso('O escudo volta quando houver uma mão livre', '', 2.5);
      const m = ITENS[c.arma].modelo; c.ator.vestir({ rightWeapon: m, leftWeapon: c.escudo ? 'shield' : null }); prepararClipes(c.ator); partida.eventos.emitir('equipou', { quem: c, id: itemId }); return true;
    },
    /** Golpe corpo a corpo, ou disparo se a arma é de distância. Devolve o golpe (ou null). */
    atacar(c, o = {}) { return c.dadosArma.distancia && !o.cfg ? api.atirar(c, o) : golpes.iniciar(c, o); },
    /** Disparo direto (rivais): o preparo da mira fica por conta de quem chama. */
    atirar(c, { alvo = null, dir = null, erro = 0 } = {}) {
      const d = c.dadosArma; if (alvo) c.ator.olharPara(alvo.pos); const fr = c.ator.frente(), de = v.set(c.pos.x + fr.x * .45, c.pos.y + c.ator.altura * .76, c.pos.z + fr.z * .45).clone(), r = alvo ? projeteis.mirarEm(de, alvo, d.velocidade, erro) : new THREE.Vector3(dir.x, dir.y || 0, dir.z).normalize();
      jogo.audio.tocar('arco', { dist: golpes.distJ(c) }); partida.barulho(c.pos, 14, c); golpes.gastar(c, 1); return projeteis.lancar({ quem: c, de, dir: r, velocidade: d.velocidade, dano: d.dano * (c.ehJogador ? 1 : .8), empurrao: d.empurrao });
    },
    projetil: (o) => projeteis.lancar(o), esquivar: (c, dir) => golpes.esquivar(c, dir), bloquear: (c, sim) => golpes.bloquear(c, sim), acertar: (a, b, q, f) => golpes.acertar(a, b, q, f),
    /** Fração de durabilidade restante 0..1 da arma (ou do item dado). */
    durabilidade: (c, id = c.arma) => { const m = ITENS[id]?.durabilidade; return !m || m === Infinity ? 1 : 1 - (c.desgaste?.[id] || 0) / m; },
    /** dt do corpo de c neste quadro: 0 na pausa de impacto; mais lento na câmera lenta. */
    tempoDe(c, dt) { return c.pausa > 0 ? dt * .04 : dt; }, ritmo: 1,
    atualizar(dt0) {
      golpes.lenta = Math.max(0, (golpes.lenta || 0) - dt0); api.ritmo = golpes.lenta > 0 ? .28 : 1; const dt = dt0 * api.ritmo; partida.ritmoTempo = api.ritmo;
      for (const c of partida.atores) { if (!c.vivo) { if (c.golpe) golpes.cancelar(c); continue; } const meu = c.ehJogador ? dt0 * (golpes.lenta > 0 ? .75 : 1) : dt; c.pausa = Math.max(0, (c.pausa || 0) - dt0); c.tique(meu); golpes.atualizar(c, c.pausa > 0 ? 0 : meu); }
      const dj = dt0 * (golpes.lenta > 0 ? .75 : 1); controle.atualizar(dt0, api.tempoDe(jogador, dj)); projeteis.atualizar(dt); chamas.atualizar(dt); fx.atualizar(dt0); golpes.rastros.atualizar(dt);
    },
    sair() { projeteis.sair(); chamas.sair(); golpes.rastros.sair(); fx.sair(); jog.dispose(); },
  };
  partida.eventos.em('morte', ({ quem, por, origem }) => { if (!quem.ehCriatura) contarVitoria(por, origem); });   /* antes de o rival trocar pela arma do morto */
  golpes.aoQuebrar = (c, id) => { if (c.ehJogador) partida.modulos.inventario?.remover?.(id, 1); if (id === 'escudo') { c.escudo = false; api.equipar(c, c.arma, { escudo: false }); } else api.equipar(c, 'punhos'); };
  const controle = new Controle(partida, api); api.controle = controle; partida.eventos.em('dano', (x) => golpes.reagir(x));
  partida.eventos.em('dano', ({ alvo, q, origem }) => { if (origem.quem === jogador && alvo !== jogador) jogo.estado.estatisticas.danoCausado += q; }); partida.eventos.em('morte', ({ quem, por }) => { if (por === jogador && !quem.ehCriatura) jogo.estado.estatisticas.eliminacoes++; if (quem === jogador) { controle.soltarMira(); controle.travado = null; } });
  return api;
}
