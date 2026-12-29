// Capítulo 05 — monta o mundo procedural e liga os módulos de src/arena/modulos/*.js, cada um com instalar(partida).
import { esquecerClipes } from '../../core/rosto.js';
import { aliancasDe } from '../../dados/aliancas.js';
import { Partida } from '../../arena/partida.js';
import { Interacoes } from '../../core/jogador.js';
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
  return {
    cena: mundo.cena, partida,
    async iniciar() { if (partida.modulos.roteiro?.iniciar && !parametros.livre) await partida.modulos.roteiro.iniciar(); else partida.fase = 'jogo'; },
    atualizar(dt) {
      partida.avancarRelogio(dt);
      for (const [n, m] of vivos) try { m.atualizar?.(dt); } catch (e) { console.error('módulo', n, e); }
      if (partida.jogador && partida.fase === 'jogo') partida.interacoes.atualizar(dt, partida.jogador.pos);
      mundo.atualizar(dt, partida);
    },
    sair() { for (const [, m] of vivos.reverse()) m.sair?.(); partida.eventos.limpar(); mundo.sair?.(); esquecerClipes(); },
  };
}
