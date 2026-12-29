// assuntos.js — o que cada tributo quer ouvir e as pistas que ele dá. Na conversa, o jogador lê a pergunta e escolhe a resposta certa.
// Os textos das perguntas, respostas e humores ficam em dados/conversas.js; reações e motivos, em dados/falas/exibicao.js.
import { sorteador } from '../../core/util.js';
import { FALAS, falar } from '../../dados/falas.js';
import { PERGUNTAS_TRIBUTO, HUMORES, NEUTROS } from '../../dados/conversas.js';
export { HUMORES };
/** gosta/odeia: assuntos. dicas: o que se percebe vendo a apresentação dele. opina: acordo que prefere no fim. pistas: o que o tributo diz. */
const J = (gosta, odeia, opina, id, dicas) => ({ gosta, odeia, opina, dicas, dica: dicas[0], pistas: PERGUNTAS_TRIBUTO[id].map((p) => p[0]), porques: FALAS[`exibicao.porque.${id}`], porque: FALAS[`exibicao.porque.${id}`][0] });
export const JEITOS = {
  cacador: J('luta', 'abrigo', 'batalha', 'cacador', ['respeita quem sabe lutar', 'não gosta de quem foge', 'quer alguém que tope uma briga']),
  sobrevivente: J('abrigo', 'luta', 'cacada', 'sobrevivente', ['só pensa em ficar em segurança', 'não gosta de briga', 'quer água, abrigo e silêncio']),
  oportunista: J('vantagem', 'palavra', 'cacada', 'oportunista', ['sempre quer saber o que vai ganhar', 'não acredita em promessa', 'gosta de quem divide o que acha']),
  leal: J('palavra', 'vantagem', 'batalha', 'leal', ['precisa confiar na pessoa', 'dá valor a quem cumpre o que promete', 'não gosta de quem só pensa em lucro']),
  impulsivo: J('ousadia', 'plano', 'batalha', 'impulsivo', ['não gosta de esperar', 'faz primeiro e pensa depois', 'se irrita com quem planeja demais']),
  estrategista: J('plano', 'ousadia', 'cacada', 'estrategista', ['gosta de combinar tudo antes', 'repara em cada detalhe', 'não confia em quem age sem pensar']),
};
/** O jeito do tributo. `dica` e `porque` mudam de pessoa para pessoa e de partida para partida, mas são sempre os mesmos para ela. */
export const jeito = (t) => { const j = JEITOS[t.personalidade] || JEITOS.sobrevivente, r = sorteador(`${t.id}-${t.nomeCompleto ?? t.nome}`); return { ...j, dica: r.de(j.dicas), porque: r.de(j.porques) }; };
/** Falas do jogador, por assunto: o que agrada a quem gosta dele e o que incomoda quem não gosta. */
export const ASSUNTOS = {}; for (const [id, j] of Object.entries(JEITOS)) for (const [, boa, , ruim] of PERGUNTAS_TRIBUTO[id]) { (ASSUNTOS[j.gosta] ??= []).push(boa); (ASSUNTOS[j.odeia] ??= []).push(ruim); }
/** Lugar do tributo entre os outros 23 (por exemplo, entre os de mesma personalidade). Sem elenco, usa o número do distrito. */
const lugar = (t, lista) => { const i = lista ? lista.findIndex((x) => x.id === t.id) : -1; if (i >= 0) return i; const [, d = 0, k = 0] = String(t.id).match(/(\d+)-(\d+)/) ?? []; return Math.max(0, d * 2 - 2 + +k); };
/** Tudo o que a conversa com `t` vai usar, sempre igual para a mesma partida. viu: já observou a apresentação (some a pior fala).
 *  Com o elenco, ninguém repete a pergunta de outro tributo (são 12 por personalidade). */
export function prepararConversa(semente, t, viu = false, elenco = null) {
  const r = sorteador(`${semente}-conversa-${t.id}`), id = PERGUNTAS_TRIBUTO[t.personalidade] ? t.personalidade : 'sobrevivente', outros = elenco?.filter((x) => !x.ehJogador);
  const vez = (chave, lista, n) => sorteador(`${semente}-${chave}`).embaralhar(lista)[n % lista.length], n = lugar(t, outros);
  const [pista, boa, morna, ruim] = vez(`pistas-${id}`, PERGUNTAS_TRIBUTO[id], lugar(t, outros?.filter((x) => x.personalidade === t.personalidade))), h = vez('humores', HUMORES, n);
  const falas = r.embaralhar([{ texto: boa, v: 1 }, { texto: morna, v: 0 }, { texto: ruim, v: -1 }]).filter((x) => !viu || x.v >= 0);
  const gestos = r.embaralhar([{ texto: h.certo, v: 1 }, { texto: vez('neutros', NEUTROS, n), v: 0 }, { texto: h.ruim, v: -1 }]);
  return { pista, falas, gestos, humor: h, corpo: `${t.nome} ${h.pista}` };
}
const NIVEL = ['boa', 'morna', 'ruim'], solto = { estado: { falas: {} } };
/** Reações sem repetir até acabarem. v: 1 agradou, 0 tanto faz, -1 desagradou. */
export const reacaoFala = (jogo, v) => falar(jogo ?? solto, `exibicao.reacao.${NIVEL[1 - v]}`);
export const reacaoGesto = (jogo, v, nome) => falar(jogo ?? solto, `exibicao.gesto.${NIVEL[1 - v]}`, { nome });
/** O tempo acabou sem resposta. */
export const semResposta = (jogo) => falar(jogo ?? solto, 'exibicao.calado');
export const porque = (jogo, t) => falar(jogo ?? solto, `exibicao.porque.${JEITOS[t.personalidade] ? t.personalidade : 'sobrevivente'}`);
export const obrigado = (t, jogo = solto) => falar(jogo, 'exibicao.valeu');
/** Formato antigo: respostas curtas depois de cada escolha, [boa, morna, ruim]. */
export const REACAO = { fala: NIVEL.map((k) => FALAS[`exibicao.reacao.${k}`]), gesto: ['sorri para você.', 'não parece ligar.', 'não gostou nada disso.'] };
/** Reservas, caso a categoria de falas esteja vazia. */
export const RESERVA = {
  saudacao: { cacador: 'Você tem um minuto. Fala.', sobrevivente: 'Oi. Eu não quero confusão, tá?', oportunista: 'Oi! Veio falar de negócios?', leal: 'Oi. Senta aqui, vamos conversar.', impulsivo: 'E aí! Fala rápido!', estrategista: 'Oi. Eu já tinha reparado em você.' },
  aceita: { cacador: 'Fechado. Mas não me atrasa.', sobrevivente: 'Tá bom. Com você eu fico com menos medo.', oportunista: 'Fechado! É bom para nós dois.', leal: 'Fechado. Pode contar comigo.', impulsivo: 'Fechado! Vai ser demais!', estrategista: 'Aceito. Faz sentido para nós dois.' },
  recusa: { cacador: 'Não. Eu me viro melhor só.', sobrevivente: 'Desculpa, mas não. Eu tenho medo de confiar em alguém.', oportunista: 'Hoje não. Achei propostas melhores.', leal: 'Não. Ainda não sinto que posso confiar em você.', impulsivo: 'Ah, não. Não gostei muito da conversa.', estrategista: 'Pensei bem e a resposta é não.' },
};
