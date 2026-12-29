// patrocinadores.js — o que o público gosta e detesta na arena. Quem vê a ação só emite: partida.eventos.emitir('publico', { acao: 'salvouAliado' }).
// Esta lista é a única coisa que muda a opinião, fora o esquecimento (ESQUECE). O valor é sempre exatamente o que está escrito aqui.
// q: pontos de opinião (0..100). espera: segundos até a mesma ação contar de novo.
export const ACOES = {
  // o público gosta
  venceuRival:     { texto: 'Venceu um rival', q: 9, espera: 0 },
  salvouAliado:    { texto: 'Salvou um aliado', q: 8, espera: 180 },
  poupou:          { texto: 'Poupou um rival', q: 5, espera: 180 },
  ajudouAliado:    { texto: 'Deu a um aliado o que ele precisava', q: 3, espera: 300 },
  sobreviveuNoite: { texto: 'Sobreviveu a uma noite', q: 3, espera: 0 },
  // o público detesta
  traiuAliado:     { texto: 'Traiu um aliado', q: -25, espera: 0 },
  abandonouAliado: { texto: 'Deixou um aliado em perigo', q: -14, espera: 20 },
  atacouIndefeso:  { texto: 'Atacou quem dormia, fugia ou se rendia', q: -12, espera: 15 },
  perdeuAposta:    { texto: 'Perdeu a aposta: outro derrotou o alvo', q: -8, espera: 0 },
  diaParado:       { texto: 'Passou o dia sem animar o público', q: -10, espera: 0 },
};
/** O público esquece aos poucos: pontos perdidos por dia de jogo. */
export const ESQUECE = 12;
/** Níveis da opinião. presentes: máximo por dia de jogo (24 h). */
export const NIVEIS = [
  { id: 'detesta', nome: 'Detesta', de: 0, presentes: 0 }, { id: 'indiferente', nome: 'Indiferente', de: 20, presentes: 0 },
  { id: 'gosta', nome: 'Gosta', de: 50, presentes: 1 }, { id: 'adora', nome: 'Adora', de: 80, presentes: 2 },
];
export const nivelDaOpiniao = (pop) => NIVEIS.findLast((n) => pop >= n.de) || NIVEIS[0];
/** Opinião ao entrar na arena: só o carisma da entrevista conta. */
export const opiniaoInicial = (carisma = 0) => Math.round(20 + 25 * Math.max(0, Math.min(1, carisma)));
export const comSinal = (q) => (q > 0 ? '+' : '−') + Math.abs(q);
/** O placar da opinião: soma ações da lista, respeita a espera e guarda as últimas. Mora em estado.publico. */
export class Opiniao {
  constructor(pop) { this.d = { pop, historico: [] }; this.ult = {}; }
  get pop() { return this.d.pop; }
  set pop(v) { this.d.pop = Math.max(0, Math.min(100, v)); }
  /** Devolve a ação contada, ou null (id fora da lista ou ainda na espera). */
  somar(id, agora, quando = {}) {
    const a = Object.hasOwn(ACOES, id) ? ACOES[id] : null; if (!a || (id in this.ult && agora - this.ult[id] < a.espera)) return null;
    this.ult[id] = agora; this.pop += a.q; this.d.historico.unshift({ acao: id, q: a.q, ...quando }); this.d.historico.length = Math.min(8, this.d.historico.length); return a;
  }
  esquecer(dias) { this.pop -= ESQUECE * dias; }
}
