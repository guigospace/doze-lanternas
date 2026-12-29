// Epílogo — a volta para casa: festa no distrito, a família do parceiro, a cerimônia do ano seguinte, a família do jogador (se ele só quis voltar para casa) e o que aconteceu depois.
import '../final/final.css';
import './epilogo.css';
import { distrito } from '../../dados/distritos.js';
import { destinoDoParceiro } from '../../core/estado.js';
import { Cena } from '../capital/comum.js';
import { volta } from './volta.js';
import { casa } from './casa.js';
import { depois } from './depois.js';
import { familia, sorteio } from './familia.js';
import { futuro } from './futuros.js';
import { resumo } from './resumo.js';

export default async function (jogo, par = {}) {
  const e = jogo.estado, t = e.tributo, d = distrito(t.distrito), dest = destinoDoParceiro(e); let fora = false, ato = null;
  if (import.meta.env?.DEV && par.caso) { dest.tipo = par.caso.replace('traiu', 'matou'); dest.houveAlianca = ['aliado', 'traiu'].includes(par.caso); }
  const ctx = { curto: !!par.curto, jogo, e, t, d, P: dest.parceiro, dest, disc: (import.meta.env?.DEV && par.discurso) || e.discurso || 'agradecer', fora: () => fora, corte: new Cena(jogo) };
  /** Troca de cena sem sair do capítulo: fecha a cortina, solta tudo e monta a próxima. */
  async function abrir(fazer) {
    if (ato) await jogo.ui.cortina(true); if (fora) return null; const velho = ato; ato = null; velho?.sair(); ctx.corte.jogador = null; ctx.corte.extra = null; jogo.anims = []; jogo.ui.dica(null); jogo.ui.objetivo(null); jogo.ui.legenda(null);
    const novo = await fazer(ctx); if (fora) { novo.sair(); return null; } ato = novo; if (!novo.jogador) jogo.entrada.usarPonteiro(false);   /* só solta o mouse em cena sem andar: soltar antes de andar abriria a pausa */ jogo.camera.fov = 58; jogo.camera.updateProjectionMatrix(); jogo.ui.cortina(false); return novo;
  }
  const ordem = { volta, casa, depois, familia, sorteio, futuro, resumo }, inicio = (import.meta.env?.DEV || jogo.debug) && par.ato ? par.ato : 'volta';
  if (inicio === 'volta') ato = await volta(ctx);
  if (import.meta.env?.DEV) window.__ep = { ctx, get ato() { return ato; } };
  return {
    get cena() { return ato?.cena; }, get pausavel() { return !!ato?.livre; },
    async iniciar() {
      let quer = inicio === 'casa';
      if (inicio === 'volta') { quer = await ato.rodar(); if (fora) return; }
      if (['volta', 'casa'].includes(inicio) && quer) { const a = await abrir(casa); await a?.rodar(); if (fora) return; }
      if (['volta', 'casa', 'depois'].includes(inicio)) { const a = await abrir(depois); await a?.rodar(); if (fora) return; }
      if (ctx.disc === 'voltar') for (const [k, fazer] of [['familia', familia], ['sorteio', sorteio]]) if (['volta', 'casa', 'depois', 'familia', k].includes(inicio)) { const a = await abrir(fazer); await a?.rodar(); if (fora) return; }
      if (inicio !== 'resumo') { const a = await abrir(futuro); await a?.rodar(); if (fora) return; }
      if (inicio === 'resumo') await abrir(futuro);
      if (!fora) resumo(ctx);
    },
    atualizar(dt) { ctx.corte.atualizar(dt); ctx.corte.extra?.atualizar(dt); ato?.atualizar(dt); },
    sair() { fora = true; ato?.sair(); ato = null; jogo.audio.musica(null); },
  };
}
