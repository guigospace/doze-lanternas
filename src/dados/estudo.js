// estudo.js — estudar rivais (gravações do trem, conversa na Capital) e ser estudado por eles. Fica na ficha: t.estudado (por você) e t.estudouVoce.
import { sorteador, limitar } from '../core/util.js';
/** Quanto conhecer a pessoa soma à chance de aliança. */
export const ESTUDO_ALIANCA = .12;
export const DANO_ESTUDO = 1.15, DANO_DELES = 1.1;   // seu contra quem você estudou; o de quem estudou você
/** Quantos dos 23 estudam o jogador: 2 sem carisma nenhum, até 12 com o máximo. */
export const quantosEstudam = (carisma = 0) => Math.round(2 + 10 * limitar(carisma || 0, 0, 1));
/** Marca quem estudou o jogador, conforme o carisma de agora. Sempre os mesmos na mesma partida; mais carisma só acrescenta gente. */
export function quemEstudou(e) {
  const l = sorteador(e.semente + 'olheiros').embaralhar(e.elenco.filter((t) => !t.ehJogador).slice()), n = quantosEstudam(e.entrevista?.carisma); l.forEach((t, i) => { t.estudouVoce = i < n; }); return l.slice(0, n);
}
/** Prêmio da aposta: quanto maior a nota do alvo, melhor. */
export function premioDaAposta(t) { const n = t.nota || 5; return n >= 9 ? { nome: 'grande', itens: [['colete', 1], ['unguento', 2], ['espadao', 1]] } : n >= 6 ? { nome: 'bom', itens: [['espada', 1], ['unguento', 1], ['racao', 2]] } : { nome: 'pequeno', itens: [['atadura', 2], ['racao', 1]] }; }
/** Marca um rival estudado como alvo e aposta nele. Um por vez; false se não puder. */
export function apostar(e, t) { if (!t?.estudado || t.ehJogador || t.vivo === false || e.aliancas?.jogador.membros.includes(t.id)) return false; e.aposta = e.aposta?.id === t.id ? null : { id: t.id }; return true; }
