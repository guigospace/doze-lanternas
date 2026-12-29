// As 12 habilidades. Nível 1 a 10. `efeito` descreve o que ela muda na arena; use nivel01(hab, id) nos cálculos.
export const HABILIDADES = {
  laminas:      { nome: 'Lâminas', icone: '🗡️', efeito: 'Mais dano e golpes mais rápidos com adagas e espadas.' },
  hastes:       { nome: 'Hastes', icone: '🔱', efeito: 'Mais dano e alcance com lanças e bastões; bloqueio melhor.' },
  pontaria:     { nome: 'Pontaria', icone: '🏹', efeito: 'Mira firme e mais dano com arco e besta.' },
  forca:        { nome: 'Força', icone: '💪', efeito: 'Mais dano e golpes mais rápidos com machados, espadões e punhos; empurra mais.' },
  agilidade:    { nome: 'Agilidade', icone: '🤸', efeito: 'Esquiva mais longa e barata; corre e escala melhor.' },
  furtividade:  { nome: 'Furtividade', icone: '🌑', efeito: 'Visto e ouvido de mais perto; golpe surpresa mais forte.' },
  folego:       { nome: 'Fôlego', icone: '🫁', efeito: 'Mais fôlego; nada melhor; a sede avança devagar.' },
  tempera:      { nome: 'Têmpera', icone: '❄️', efeito: 'Aguenta frio, calor e veneno; mais vida.' },
  forrageio:    { nome: 'Forrageio', icone: '🍄', efeito: 'Colhe mais, reconhece o que é venenoso; a fome avança devagar.' },
  medicina:     { nome: 'Medicina', icone: '🌿', efeito: 'Curas mais fortes e rápidas; estanca sangramentos.' },
  armadilhas:   { nome: 'Armadilhas', icone: '🪤', efeito: 'Arma laços melhores e percebe armadilhas a tempo.' },
  oficio:       { nome: 'Ofício', icone: '🔨', efeito: 'Fabrica com menos material e com qualidade maior.' },
};
export const IDS_HABILIDADES = Object.keys(HABILIDADES);
export const NIVEL_PRIMARIA = 6, NIVEL_SECUNDARIA = 4, NIVEL_BASE = 1, NIVEL_MAX = 10;
export function habilidadesDoDistrito(d) {
  const h = Object.fromEntries(IDS_HABILIDADES.map((i) => [i, NIVEL_BASE]));
  for (const s of d.secundarias) h[s] = NIVEL_SECUNDARIA; h[d.primaria] = NIVEL_PRIMARIA; return h;
}
/** Nível (pode ser fracionário) → 0..1 */
export const nivel01 = (hab, id) => ((hab?.[id] ?? 1) - 1) / 9;
/** Soma treino; devolve o novo nível. */
export function treinar(hab, id, quanto) { hab[id] = Math.min(NIVEL_MAX, Math.round((hab[id] + quanto) * 100) / 100); return hab[id]; }

/** Quanto uma atividade rende, pela nota 0..1: de 1 a 2,5 níveis. Vale para o distrito e para a Sala de Exibição. */
export const ganhoDaAtividade = (nota) => Math.round((1 + 1.5 * Math.min(1, Math.max(0, nota))) * 10) / 10;
