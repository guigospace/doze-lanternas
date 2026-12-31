// Capítulo 05 — monta o mundo procedural e liga os módulos de src/arena/modulos/*.js, cada um com instalar(partida).
import { esquecerClipes } from '../../core/rosto.js';
import { aliancasDe } from '../../dados/aliancas.js';
import { Partida } from '../../arena/partida.js';
import { Interacoes } from '../../core/jogador.js';
import { criarElevador } from './elevador.js';
import { aquecer } from '../../arena/aquecer.js';
const mods = import.meta.glob('../../arena/modulos/*.js'), mundos = import.meta.glob('../../arena/mundo/index.js');
// ordem de instalação e de atualização
const ORDEM = ['combate', 'inventario', 'sobrevivencia', 'tributos', 'criaturas', 'perigos', 'presentes', 'noite', 'hud', 'roteiro'];
export default async function (jogo, parametros = {}) {
  const fabrica = Object.values(mundos)[0]; if (!fabrica) throw new Error('mundo da arena ausente');
  const mundo = await (await fabrica()).criarMundoArena(jogo, { semente: jogo.estado.semente, bioma: parametros.bioma });
  const partida = new Partida(jogo, mundo); partida.interacoes = new Interacoes(jogo); partida.parametros = parametros;
  const est = jogo.estado; est.aliancasEntrada = structuredClone(aliancasDe(est));   // "tentar de novo" recomeça com as alianças daqui
  const vivos = [];
  for (const n of ORDEM) {
    const f = mods[`../../arena/modulos/${n}.js`]; if (!f) { console.info('módulo ausente:', n); continue; }
    try { const m = await (await f()).instalar(partida); partida.modulos[n] = m || {}; vivos.push([n, m || {}]); } catch (e) { console.error('módulo', n, e); }
  }
  window.__partida = partida; await aquecer(jogo, mundo.cena, partida.atores.map((c) => c.ator));
  if (parametros.livre) partida.fase = 'jogo';   // ?livre=1 pula a contagem (testes)
  // o último encontro só acontece uma vez: quem tenta de novo já começa na pedra
  let elev = !parametros.livre && !parametros.curto && !est.encontro || parametros.elevador ? criarElevador(jogo) : null, fora = false;
  return {
    get cena() { return elev ? elev.cena : mundo.cena; }, partida, get elevador() { return elev; },
    async iniciar() {
      if (elev) { jogo.entrada.bloquear('elevador', true); partida.semHud = true; for (const el of [partida.modulos.hud?.el, partida.modulos.tributos?.comando?.alianca?.el]) if (el) el.style.display = 'none';   /* cada um reaparece sozinho quando o jogo começa */ await elev.rodar(); if (fora) return; await jogo.ui.cortina(true); if (fora) return; const x = elev; elev = null; x.sair(); jogo.entrada.liberar('elevador'); jogo.ui.cortina(false); }
      if (partida.modulos.roteiro?.iniciar && !parametros.livre) await partida.modulos.roteiro.iniciar(); else { partida.semHud = false; partida.fase = 'jogo'; }
    },
    atualizar(dt) {
      if (elev) return elev.atualizar(dt);
      partida.avancarRelogio(dt);
      for (const [n, m] of vivos) try { m.atualizar?.(dt); } catch (e) { console.error('módulo', n, e); }
      if (partida.jogador && partida.fase === 'jogo') partida.interacoes.atualizar(dt, partida.jogador.pos);
      mundo.atualizar(dt, partida);
    },
    sair() { fora = true; elev?.sair(); jogo.entrada.liberar('elevador'); for (const [, m] of vivos.reverse()) m.sair?.(); partida.eventos.limpar(); mundo.sair?.(); esquecerClipes(); },
  };
}
