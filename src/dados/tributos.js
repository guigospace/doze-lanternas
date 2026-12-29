// Gera os 24 tributos (2 por distrito): nome, aparência, personalidade e habilidades, sempre iguais para a mesma semente.
import { randomNpc } from 'guigo-voxel-character-creator';
import { DISTRITOS, distrito } from './distritos.js';
import { habilidadesDoDistrito, IDS_HABILIDADES, treinar } from './habilidades.js';
import { distribuirEstilos, ESTILOS } from './estilos.js';
import { sorteador } from '../core/util.js';
import { cabeloDeGente, roupaDoDistrito, uniformeArena } from './guardaroupa.js';
export { roupaDoDistrito, uniformeArena };
/** Temperamento: como a pessoa fala e reage. Como ela luta está em estilos.js. */
export const PERSONALIDADES = {
  cacador:     { nome: 'Caçador', agressividade: .9, cautela: .2, lealdade: .3, frase: 'procura briga' },
  sobrevivente:{ nome: 'Sobrevivente', agressividade: .25, cautela: .9, lealdade: .4, frase: 'some no mato e espera' },
  oportunista: { nome: 'Oportunista', agressividade: .6, cautela: .6, lealdade: .1, frase: 'ataca quem já está ferido' },
  leal:        { nome: 'Leal', agressividade: .45, cautela: .5, lealdade: .95, frase: 'cumpre a palavra' },
  impulsivo:   { nome: 'Impulsivo', agressividade: .75, cautela: .1, lealdade: .6, frase: 'age antes de pensar' },
  estrategista:{ nome: 'Estrategista', agressividade: .5, cautela: .75, lealdade: .5, frase: 'prefere armadilhas a duelos' },
};
const SOBRENOMES = ['Vale', 'Duarte', 'Rocha', 'Teles', 'Pires', 'Amaro', 'Brandão', 'Nunes', 'Falcão', 'Leme', 'Porto', 'Serpa', 'Quintal', 'Farias', 'Moura', 'Bastos'];
export function criarTributo(d, semente, indice, nomeUsado = null) {
  const r = sorteador(`${semente}-${d.id}-${indice}`), cfg = randomNpc('human', `${semente}-${d.id}-${indice}`, { role: 'peasant' });
  const nome = r.de(d.nomes.filter((n) => n !== nomeUsado)), hab = habilidadesDoDistrito(d);
  for (let i = 0; i < 4; i++) treinar(hab, r.de(IDS_HABILIDADES), r.entre(.5, 2));
  const id = r.de(Object.keys(PERSONALIDADES));
  return { id: `d${d.id}-${indice}`, nome, nomeCompleto: `${nome} ${r.de(SOBRENOMES)}`, distrito: d.id, idade: r.int(16, 19), personalidade: id, nota: 0, habilidades: hab,
    config: { ...cfg, bust: 'small', name: nome, hair: cabeloDeGente(r, cfg.breasts), ...roupaDoDistrito(d, r, { ela: cfg.breasts }) }, vivo: true, ehJogador: false };
}
/** Todos os 24, com o jogador no lugar do primeiro do distrito dele. Nota 1–12 dada pelos avaliadores. */
export function gerarElenco(semente, jogador) {
  const l = [];
  for (const d of DISTRITOS) for (const i of [0, 1]) {
    if (jogador && d.id === jogador.distrito && i === 0) { l.push(jogador); continue; }
    l.push(criarTributo(d, semente, i, i ? (l.at(-1).distrito === d.id ? l.at(-1).nome : null) : null));
  }
  distribuirEstilos(l); const r = sorteador(semente + 'nota');
  for (const t of l) if (!t.ehJogador) t.nota = Math.round(Math.min(12, Math.max(2, Object.values(t.habilidades).reduce((s, x) => s + Math.max(0, x - 1), 0) / 2.2 + ESTILOS[t.estilo].agressividade * 3 + r.entre(-2, 2) - 2)));
  return l;
}
export { distrito };
