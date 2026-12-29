// opcoes.js — escolhas de uma luta no ringue: armas, personalidade, quantidade e dificuldade. Só dados, usados pela Sala de Exibição e pela página de teste.
import { ITENS } from '../dados/itens.js';
import { ESTILOS, IDS_ESTILOS } from '../dados/estilos.js';
import { IDS_HABILIDADES } from '../dados/habilidades.js';
export const ARMAS = ['punhos', 'faca', 'espada', 'lanca', 'bastao', 'machado', 'espadao', 'arco', 'besta'];
export const COM_ESCUDO = ['punhos', 'faca', 'espada'];
export const levaEscudo = (arma) => COM_ESCUDO.includes(arma);
/** O que cada personalidade costuma empunhar no ringue. */
const PREFERE = { carismatico: ['espada'], sobrevivente: ['lanca', 'bastao'], furtivo: ['faca'], cacador: ['lanca', 'bastao'], lutador: ['espada', 'machado', 'espadao'], camper: ['arco', 'besta'],
  ladrao: ['faca'], vingativo: ['machado', 'espada'], traidor: ['faca', 'espada'], incendiario: ['bastao', 'lanca'], protetor: ['espada'] };
/** base: nível das habilidades; forte: nível das duas do estilo; juntos: quantos atacam ao mesmo tempo; nota: também decide a velocidade de ataque (arena/luta/ritmo.js); alivio: parte do dano que o jogador não sente. */
export const DIFICULDADES = {
  facil: { nome: 'Fácil', base: 2, forte: 3, vida: 70, nota: 2, juntos: 1, alivio: .4 },
  normal: { nome: 'Normal', base: 4, forte: 6, vida: 105, nota: 6, juntos: 2 },
  dificil: { nome: 'Difícil', base: 8, forte: 10, vida: 140, nota: 11, juntos: 2 },
};
export const PADRAO = { arma: 'espada', escudo: false, estilo: 'variado', quantos: 1, dificuldade: 'normal' };
const de = (l) => l[Math.floor(Math.random() * l.length)];
/** Personalidades desta luta: a escolhida, ou uma diferente para cada um. */
export function sortearEstilos(estilo, n) { if (ESTILOS[estilo]) return Array(n).fill(estilo); const l = [...IDS_ESTILOS].sort(() => Math.random() - .5); return Array.from({ length: n }, (_, i) => l[i % l.length]); }
/** Ficha de um holograma. Não vem do elenco: nada que aconteça aqui chega ao jogo salvo. */
export function fichaDoHolograma(estilo, dificuldade, nome) {
  const d = DIFICULDADES[dificuldade] || DIFICULDADES.normal, habilidades = Object.fromEntries(IDS_HABILIDADES.map((h) => [h, d.base])); for (const h of ESTILOS[estilo].habs) habilidades[h] = d.forte;
  return { nome, nomeCompleto: nome, distrito: 1 + Math.floor(Math.random() * 12), personalidade: 'cacador', estilo, nota: d.nota, habilidades, vivo: true, ehJogador: false };
}
export const armaDoEstilo = (estilo) => de(PREFERE[estilo] || ['espada']);
export { ITENS, ESTILOS, IDS_ESTILOS };
