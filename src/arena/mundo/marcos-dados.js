// marcos-dados.js — marcos da arena: tamanho, biomas preferidos, caixas [x,z,y] e colisões [tipo, x, z, …] no espaço do marco (antes de girar).
// col: ['c', x, z, r, base, topo] cilindro · ['q', x, z, w, d, base, topo, rot?] caixa. Alturas relativas ao chão do marco. abrigo: [x, z, raio] protegido do tempo.
const anel = (n, raio, r, topo, a0 = 0) => Array.from({ length: n }, (_, k) => ['c', Math.cos(a0 + k / n * 6.28318) * raio, Math.sin(a0 + k / n * 6.28318) * raio, r, 0, topo]);
const faixa = (n, f) => Array.from({ length: n }, (_, k) => f(k));
export const MARCOS = {
  torre: { nome: 'Torre Inclinada', raio: 8, caixas: [[4.6, 2]], col: [['c', 0, 0, 2.9, 0, 15], ['q', -4.5, 3.6, 2, 1.4, 0, 1], ['q', 4, -4, 1.4, 2, 0, .8]] },
  arvoreGigante: { nome: 'Árvore Avó', raio: 9, biomas: ['floresta', 'pantano', 'ilhas', 'ruinas'], caixas: [[0, 4.6]], col: [['c', 0, 0, 2.6, 0, 20], ...anel(6, 3.6, .7, 1.4, .3)] },
  ossada: { nome: 'Ossada do Colosso', raio: 10, biomas: ['deserto', 'gelo', 'pantano'], caixas: [[0, 0]], col: [...faixa(6, (k) => ['c', -2.6, -5 + k * 2, .32, 0, 3.4]), ...faixa(6, (k) => ['c', 2.6, -5 + k * 2, .32, 0, 3.4]), ['q', 0, 8, 2.6, 3, 0, 2.2]] },
  estufa: { nome: 'Estufa Quebrada', raio: 9, biomas: ['ruinas', 'floresta', 'gelo'], caixas: [[0, -3.4], [1.2, 3]], abrigo: [0, 0, 4], col: [['q', -3.5, 0, .3, 12, 0, 3], ['q', 3.5, 0, .3, 12, 0, 3], ['q', -2.3, 6, 2.4, .3, 0, 3], ['q', 2.3, 6, 2.4, .3, 0, 3], ['q', -2.3, -6, 2.4, .3, 0, 3], ['q', 2.3, -6, 2.4, .3, 0, 3], ['q', -1.7, 0, 1, 7, 0, .8]] },
  ponte: { nome: 'Ponte Sem Rumo', raio: 11, gira: false, biomas: ['floresta', 'pantano', 'ilhas', 'ruinas'], caixas: [[0, 1.05, 1.6]],   // encostada na mureta, para sobrar passagem
    // fosso com água sob a ponte
    terreno: (m, por) => { for (let x = -11; x <= 11; x++) for (let z = -11; z <= 11; z++) if (Math.hypot(x, z) < 11.5) { const d = Math.abs(x); if (d < 7) por(m.x + x + .5, m.z + z + .5, Math.max(-m.y - 1.2, -(7 - d) * .4)); } },
    col: [...faixa(4, (k) => ['q', -8.75 + k * .9, 0, 1, 3.2, -4, .4 * (k + 1)]), ...faixa(4, (k) => ['q', 8.75 - k * .9, 0, 1, 3.2, -4, .4 * (k + 1)]), ['q', 0, 0, 11.4, 3.2, .9, 1.6], ['q', 0, -1.75, 11.4, .3, .9, 2.5], ['q', 0, 1.75, 11.4, .3, .9, 2.5]] },
  aqueduto: { nome: 'Aqueduto Seco', raio: 13, biomas: ['deserto', 'ruinas', 'floresta'], caixas: [[0, 0]], col: [-12, -6, 6, 12].flatMap((x) => [['q', x, 0, 1.6, 2.2, 0, 9]]).concat([['q', 1.5, 3.4, 2, 1.4, 0, .9]]) },
  torreSino: { nome: 'Torre do Sino', raio: 8, biomas: ['ilhas', 'gelo'], caixas: [[3.8, 0]], col: [['c', 0, 0, 2.3, 0, 16], ['c', 0, 0, 3.1, 0, .4]] },
  caverna: { nome: 'Gruta Rasa', raio: 9, biomas: ['gelo', 'deserto', 'floresta', 'ilhas'], caixas: [[0, -2.6]], abrigo: [0, 0, 3.4], col: [['q', -4.6, -1, 3, 9.5, 0, 4.4], ['q', 4.6, -1, 3, 9.5, 0, 4.4], ['q', 0, -5.2, 9, 2.4, 0, 4.4], ['q', 0, -1, 7, 9, 3, 5]] },
  circulo: { nome: 'Círculo Surdo', raio: 9, caixas: [[0, 0, .6]], col: [...anel(9, 6.4, .7, 3.4), ['c', 0, 0, 1.6, 0, .4]] },
  moinho: { nome: 'Moinho Parado', raio: 8, biomas: ['floresta', 'ruinas', 'deserto'], caixas: [[-4, 1.5]], col: [['c', 0, 0, 2.7, 0, 9]] },
  balao: { nome: 'Balão Caído', raio: 8, caixas: [[3.4, 3.2], [-3.6, 2.6]], abrigo: [0, 0, 2], col: [['q', 4.4, -1, 1.8, 1.8, 0, 1.2], ['c', -2.6, -1.6, 1.2, 0, 2.2]] },
  antena: { nome: 'Antena Muda', raio: 8, biomas: ['ruinas', 'gelo', 'deserto'], caixas: [[2.8, 2.8]], col: [[-1.8, -1.8], [1.8, -1.8], [-1.8, 1.8], [1.8, 1.8]].map(([x, z]) => ['c', x, z, .35, 0, 14]).concat([['q', -4.4, 0, 2, 2.6, 0, 2.2]]) },
};
/** Paredes dos prédios em ruína: [x, z, w, d, altura]. Planta de 9 × 9 m, com vãos de porta. */
export const PREDIOS = [
  [[-4.4, 0, .4, 9.2, 5], [-2.8, -4.4, 3.4, .4, 5], [2.8, -4.4, 3.4, .4, 3.4], [4.4, -1.6, .4, 6, 3], [-3.2, 4.4, 2.8, .4, 2.6], [1, 1, 3.6, .4, 2.4]],
  [[-4.4, -2.4, .4, 4.4, 7], [0, -4.4, 9.2, .4, 7], [4.4, -2.4, .4, 4.4, 4.6], [-2.9, 4.4, 3.2, .4, 1.6], [4.4, 3, .4, 3.2, 1.4]],
  [[-4.4, 0, .4, 9.2, 3], [4.4, 0, .4, 9.2, 4], [-2.9, 4.4, 3.4, .4, 3], [2.9, 4.4, 3.4, .4, 4], [-2.9, -4.4, 3.4, .4, 2], [2.9, -4.4, 3.4, .4, 2.6], [0, -1.4, .4, 2.4, 2]],
];
