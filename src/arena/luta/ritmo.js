// ritmo.js — duas contas do combate: a velocidade de ataque dos rivais e quanto um aparo segura. Só números, sem corpos.
import { ITENS } from '../../dados/itens.js';
import { limitar } from '../../core/util.js';
/** Peso da arma na mão: 0 punhos, 1 leve, 2 média, 3 pesada. Fera grande bate como arma pesada; as outras, como média. */
export const pesoDaArma = (id) => ITENS[id]?.peso ?? 0;
export const pesoDe = (c) => (c.ehCriatura ? (c.pesada ? 3 : 2) : pesoDaArma(c.arma));
export const NOMES_PESO = ['sem arma', 'leve', 'média', 'pesada'];
/** Quanto do golpe ainda passa quando o aparo é feito com arma, pela diferença de peso (quem ataca menos quem apara). */
export const PASSA = { menor: .1, igual: .25, maior: .45, muito: .6 };
export function danoNoAparo(ataca, apara, escudo = false) { if (escudo) return 0; const d = ataca - apara; return d < 0 ? PASSA.menor : d === 0 ? PASSA.igual : d === 1 ? PASSA.maior : PASSA.muito; }
/** Cada vitória com a mesma arma deixa o rival 6% mais rápido com ela, até 30%. */
const COSTUME = .06, COSTUME_MAX = .3, LEVEZA = [1.2, 1.15, 1, .72];
/** nota: 2 a 12, a dificuldade do rival. 1 = ritmo comum; maior ataca mais vezes e prepara o golpe mais depressa. */
export function velocidadeDeAtaque({ nota = 5, lutador = false, peso = 0, vitorias = 0 }) {
  return limitar((.62 + .66 * limitar((nota - 2) / 10, 0, 1)) * (lutador ? 1.15 : 1) * LEVEZA[peso] * (1 + Math.min(COSTUME_MAX, COSTUME * vitorias)), .42, 1.9);
}
/** Golpes seguidos do jogador, cada um logo depois do anterior (1 s mais o tempo da arma, para valer também com as lentas): quanto mais o rival apanha, mais chance de aparar o próximo. */
export const folgaDaSequencia = (c) => 1 + (c.dadosArma.cadencia || .5);
const CHANCE_APARO = [0, .15, .35, .55, .75, .9];
export const chanceDeAparar = (seguidos) => CHANCE_APARO[limitar(seguidos, 0, CHANCE_APARO.length - 1)];
/** Tranco de cada golpe seguido: o primeiro trava por inteiro, os outros cada vez menos. */
const TRANCO = [1, .8, .6, .45, .3];
export const trancoDoGolpe = (seguidos) => TRANCO[limitar(seguidos, 0, TRANCO.length - 1)];
/** Quem já está descendo uma arma mais pesada que a de quem acertou não perde o golpe. O golpe forte vale um peso a mais. */
export const seguraOGolpe = (dele, meu, forte = false) => dele > meu + (forte ? 1 : 0);
/** Insistência do jogador: depois de FOLGADOS golpes sem PAUSA segundos de respiro, os próximos saem mais lentos. Não gasta fôlego. */
export const FOLGADOS = 5, PAUSA = .5, LENTIDAO = 1.4;
export const velDe = (c) => velocidadeDeAtaque({ nota: c.ficha.nota || 5, lutador: c.ficha.estilo === 'lutador', peso: ITENS[c.arma]?.distancia ? 2 : pesoDaArma(c.arma), vitorias: c.vitoriasCom?.[c.arma] || 0 });
/** Guarda a vitória na arma usada. Armadilha, fogo e perigo não contam. */
export function contarVitoria(c, origem) { if (!c || c.ehCriatura || !['golpe', 'flecha'].includes(origem?.tipo)) return; (c.vitoriasCom ||= {})[c.arma] = (c.vitoriasCom[c.arma] || 0) + 1; }
