// sessao.js — uma visita ao ringue: escolher, lutar quantas vezes quiser e sair com tudo como estava.
import { Ringue } from './nucleo.js';
import { Hud, escolherLuta, pausa, resumo } from './tela.js';
import { PADRAO } from './opcoes.js';
const ultima = { ...PADRAO };   // a última escolha vale até fechar o jogo; não vai para o jogo salvo
export class Sessao {
  /** lugar: { cena, centro, camera }. aoEntrar roda uma vez, quando a primeira luta é escolhida. */
  constructor(jogo, lugar, { aoEntrar = null } = {}) { this.jogo = jogo; this.lugar = lugar; this.aoEntrar = aoEntrar; this.op = ultima; this.ringue = this.hud = null; this.parado = false; this.fim = false; }
  /** Volta quando o jogador sai do ringue. */
  async rodar() {
    const { jogo, op } = this; if (!await escolherLuta(jogo, op) || this.fim) return;
    this.aoEntrar?.(); this.abrir(); await this.lutar();
    while (!this.fim) {
      const a = await new Promise((ok) => { this.responder = ok; }); if (this.fim || a === 'sair') break;
      if (a === 'mudar') { this.parado = true; const sim = await escolherLuta(jogo, op, { voltar: 'Sair do ringue' }); this.parado = false; if (!sim || this.fim) break; } await this.lutar();
    }
  }
  abrir() {
    document.body.classList.add('rg-on');
    const { jogo } = this, r = this.ringue = new Ringue(jogo, this.lugar); this.hud = new Hud(jogo, r); r.aoFim = async (f) => { const a = await resumo(jogo, f); this.responder?.(a || 'sair'); };
    this.largaToque = jogo.entrada.toque.usar(() => { const c = jogo.entrada.toque.arena(r.partida); return c && { ...c, bolsa: false, sair: true }; });
    /* Esc abre a pausa do treino, não a do jogo. Na captura: chega antes de todos */
    this.tecla = (e) => { if (e.code !== 'Escape' || e.repeat || jogo.pausado || jogo.atributos.aberto || jogo.entrada.bloqueada) return; e.stopImmediatePropagation(); jogo.entrada.consumir('Escape'); this.pausar(); }; addEventListener('keydown', this.tecla, true);
  }
  async lutar() { const en = this.jogo.entrada; en.bloquear('ringue'); this.hud.mostrar(true); try { await this.ringue.comecar(this.op); } finally { en.liberar('ringue'); } }
  async pausar() {
    if (this.parado || !this.ringue || this.ringue.acabou) return; this.parado = true; const a = await pausa(this.jogo); this.parado = false; if (this.fim) return;
    if (a === 'opcoes') { this.jogo.pausar(true); return; } if (a && a !== 'continuar') this.responder?.(a);
  }
  atualizar(dt) { if (!this.ringue || this.parado) return; this.ringue.atualizar(dt); this.hud.atualizar(dt); }
  dispose() { if (this.fim) return; this.fim = true; document.body.classList.remove('rg-on'); removeEventListener('keydown', this.tecla, true); this.largaToque?.(); this.hud?.dispose(); this.ringue?.dispose(); this.jogo.entrada.liberar('ringue'); this.jogo.entrada.semBorda = false; this.responder?.('sair'); this.ringue = this.hud = null; }
}
